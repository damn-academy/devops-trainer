package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

const (
	oldSum = "aed58510360d30d1a01c0d90baa9b51085e3a3a293c2e7b0ca10803832f74dea"
	newSum = "37a71ed7312b66135705fb0c891da89b529a8d9b0f2ed4aa4ef70562944bac1b"
)

func probeOut(sum string, args []string, extra ...string) string {
	cl := base64.StdEncoding.EncodeToString([]byte(strings.Join(args, "\x00") + "\x00"))
	lines := []string{"pid=4242", "uid=0", "exe=/usr/local/bin/server-lab-agent", "arch=x86_64", "sha256=1", "sum=" + sum,
		"cmdline=" + cl, "out=/var/log/server-lab-agent.log", "fetch=curl", "setsid=1"}
	return strings.Join(append(lines, extra...), "\n") + "\n"
}

var agentArgs = []string{"/usr/local/bin/server-lab-agent", "--gateway", "https://lab.example.com/", "--token-file", "/etc/server-lab-agent/token", "--name", "web-01"}

func TestPlanUpgrade(t *testing.T) {
	sums := map[string]string{"amd64": newSum, "arm64": "ee3b"}
	cases := []struct {
		name, out, action, why string
	}{
		{"current", probeOut(newSum, agentArgs), "current", ""},
		{"by hand", probeOut(oldSum, agentArgs), "replace", "same arguments"},
		{"systemd", probeOut(oldSum, agentArgs, "unit=server-lab-agent.service"), "replace", "systemd unit server-lab-agent.service"},
		{"openrc", probeOut(oldSum, agentArgs, "openrc=server-lab-agent"), "replace", "OpenRC service server-lab-agent"},
		{"self-update off", probeOut(oldSum, append(agentArgs[:len(agentArgs):len(agentArgs)], "-self-update=false")), "skip", "--self-update=false"},
		{"pid 1", strings.Replace(probeOut(oldSum, agentArgs), "pid=4242", "pid=1", 1), "skip", "first process of a container"},
		{"not root", strings.Replace(probeOut(oldSum, agentArgs), "uid=0", "uid=1000", 1), "skip", "not run as root"},
		{"no fetch", strings.Replace(probeOut(oldSum, agentArgs), "fetch=curl", "fetch=", 1), "skip", "neither curl nor wget"},
		{"no setsid", strings.Replace(probeOut(oldSum, agentArgs), "setsid=1", "", 1), "skip", "no setsid"},
		{"riscv", strings.Replace(probeOut(oldSum, agentArgs), "arch=x86_64", "arch=riscv64", 1), "skip", "riscv64"},
		{"no proc", "pid=4242\nuid=0\nexe=\n", "skip", "/proc"},
		{"no gateway flag", probeOut(oldSum, []string{"/opt/agent", "--name", "x"}), "skip", "--gateway"},
	}
	for _, c := range cases {
		p := planUpgrade(parseProbe(c.out), sums)
		if p.Action != c.action || !strings.Contains(p.Why, c.why) {
			t.Errorf("%s: got %s", c.name, p)
		}
		if p.Action == "replace" {
			if p.URL != "https://lab.example.com/agent/download/amd64" || p.Want != newSum {
				t.Errorf("%s: url %s want %s", c.name, p.URL, p.Want)
			}
			if !strings.Contains(p.Script, newSum) || !strings.Contains(p.Script, "'https://lab.example.com/agent/download/amd64'") {
				t.Errorf("%s: script lacks the checksum or the address:\n%s", c.name, p.Script)
			}
		}
	}
	if p := planUpgrade(parseProbe(probeOut(oldSum, agentArgs)), map[string]string{}); p.Action != "skip" {
		t.Errorf("a gateway without agents: %s", p)
	}
}

func TestFlagValue(t *testing.T) {
	for _, args := range [][]string{{"x", "--gateway", "http://a"}, {"x", "-gateway", "http://a"}, {"x", "--gateway=http://a"}, {"x", "-gateway=http://a"}} {
		if v, ok := flagValue(args, "gateway"); !ok || v != "http://a" {
			t.Errorf("%q: %q %v", args, v, ok)
		}
	}
	if _, ok := flagValue([]string{"x", "---gateway", "y", "gateway", "z"}, "gateway"); ok {
		t.Error("found a flag that is not one")
	}
}

// fakeAgent dials the gateway as an agent does and answers exec requests
// with canned outputs, recording the commands it got.
type fakeAgent struct {
	mu    sync.Mutex
	cmds  []string
	reply func(cmd string) (string, int)
}

func (f *fakeAgent) run(t *testing.T, url, token string, selfUpdate bool) *websocket.Conn {
	h := http.Header{}
	h.Set("Authorization", "Bearer "+token)
	ws, _, err := websocket.DefaultDialer.Dial("ws"+strings.TrimPrefix(url, "http")+"/agent/connect", h)
	if err != nil {
		t.Fatal(err)
	}
	ws.WriteJSON(agentMsg{Name: "web-01", OS: "alpine", SelfUpdate: selfUpdate})
	go func() {
		for {
			var m agentMsg
			if ws.ReadJSON(&m) != nil {
				return
			}
			f.mu.Lock()
			f.cmds = append(f.cmds, m.Cmd)
			f.mu.Unlock()
			out, code := f.reply(m.Cmd)
			ws.WriteJSON(agentMsg{ID: m.ID, Out: out, Exit: code})
		}
	}()
	return ws
}

func (f *fakeAgent) commands() []string {
	f.mu.Lock()
	defer f.mu.Unlock()
	return append([]string(nil), f.cmds...)
}

func gatewayWithAgent(t *testing.T, bin []byte) (*Server, *httptest.Server, string) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "server-lab-agent-amd64"), bin, 0o755)
	tok := strings.Repeat("t", 32)
	os.WriteFile(filepath.Join(dir, "tokens"), []byte(tok+" test\n"), 0o600)
	s := &Server{cfg: Config{AgentDir: dir}, agents: NewAgents(filepath.Join(dir, "tokens"))}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /agent/connect", s.agentConnect)
	srv := httptest.NewServer(mux)
	t.Cleanup(srv.Close)
	return s, srv, tok
}

func captureLog(t *testing.T) *syncBuf {
	b := &syncBuf{}
	log.SetOutput(b)
	t.Cleanup(func() { log.SetOutput(os.Stderr) })
	return b
}

type syncBuf struct {
	mu sync.Mutex
	b  bytes.Buffer
}

func (s *syncBuf) Write(p []byte) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.Write(p)
}

func (s *syncBuf) String() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.b.String()
}

func waitFor(t *testing.T, what string, ok func() bool) {
	t.Helper()
	for i := 0; i < 200; i++ {
		if ok() {
			return
		}
		time.Sleep(25 * time.Millisecond)
	}
	t.Fatalf("timed out waiting for %s", what)
}

// An old agent (no selfUpdate in its hello) whose file differs is probed and
// then sent the upgrade; a failed upgrade is logged and not retried at once.
func TestGatewayUpgradesOldAgent(t *testing.T) {
	logs := captureLog(t)
	bin := []byte("new agent")
	sum := sha256.Sum256(bin)
	want := hex.EncodeToString(sum[:])
	s, srv, tok := gatewayWithAgent(t, bin)
	f := &fakeAgent{reply: func(cmd string) (string, int) {
		if cmd == probeCmd {
			return probeOut(oldSum, agentArgs), 0
		}
		return "checksum 00, want " + want, 5
	}}
	ws := f.run(t, srv.URL, tok, false)
	waitFor(t, "the upgrade command", func() bool { return len(f.commands()) == 2 })
	up := f.commands()[1]
	for _, s := range []string{want, "/agent/download/amd64", "sha256sum", "mv -f"} {
		if !strings.Contains(up, s) {
			t.Errorf("upgrade command lacks %q", s)
		}
	}
	waitFor(t, "the failure in the log", func() bool { return strings.Contains(logs.String(), "upgrade failed, the old agent keeps running") })
	// It reconnects: not asked again within the retry time.
	ws.Close()
	f.run(t, srv.URL, tok, false)
	time.Sleep(300 * time.Millisecond)
	if n := len(f.commands()); n != 2 {
		t.Fatalf("asked again right after a failure: %d commands", n)
	}
	_ = s
}

func TestGatewayLeavesSelfUpdatingAndCurrentAgents(t *testing.T) {
	logs := captureLog(t)
	bin := []byte("new agent")
	sum := sha256.Sum256(bin)
	_, srv, tok := gatewayWithAgent(t, bin)
	f := &fakeAgent{reply: func(string) (string, int) { return probeOut(hex.EncodeToString(sum[:]), agentArgs), 0 }}
	f.run(t, srv.URL, tok, true)
	time.Sleep(300 * time.Millisecond)
	if n := len(f.commands()); n != 0 {
		t.Fatalf("a self-updating agent got %d commands", n)
	}
	g := &fakeAgent{reply: f.reply}
	g.run(t, srv.URL, tok, false)
	waitFor(t, "the probe", func() bool { return strings.Contains(logs.String(), "runs the gateway's agent") })
	if n := len(g.commands()); n != 1 {
		t.Fatalf("a current agent got %d commands, want only the probe", n)
	}
}

func TestGatewayWaitsForLentServers(t *testing.T) {
	logs := captureLog(t)
	s, srv, tok := gatewayWithAgent(t, []byte("new agent"))
	s.agentBusy = func(context.Context) (map[string]bool, error) { return map[string]bool{"web-01": true}, nil }
	f := &fakeAgent{reply: func(string) (string, int) { return probeOut(oldSum, agentArgs), 0 }}
	f.run(t, srv.URL, tok, false)
	waitFor(t, "the postponement", func() bool { return strings.Contains(logs.String(), "lent to a space") })
	if n := len(f.commands()); n != 0 {
		t.Fatalf("a lent server got %d commands", n)
	}
}

// TestFakeAgentProcess is not a test: the upgrade test below runs this test
// binary as an "old agent" with SL_FAKE_AGENT set.
func TestFakeAgentProcess(t *testing.T) {
	dir := os.Getenv("SL_FAKE_AGENT")
	if dir == "" {
		t.Skip("helper process")
	}
	run := func(script, out string) {
		c := exec.Command("/bin/sh", "-c", script)
		b, err := c.CombinedOutput()
		code := 0
		if err != nil {
			code = 1
			if ee, ok := err.(*exec.ExitError); ok {
				code = ee.ExitCode()
			}
		}
		os.WriteFile(filepath.Join(dir, out), []byte(fmt.Sprintf("%d\n%s", code, b)), 0o644)
	}
	run(probeCmd, "probe.out")
	for {
		if b, err := os.ReadFile(filepath.Join(dir, "upgrade.sh")); err == nil {
			os.Remove(filepath.Join(dir, "upgrade.sh"))
			run(string(b), "upgrade.out")
		}
		time.Sleep(50 * time.Millisecond)
	}
}

// The real scripts on this machine: an old agent started by hand is
// replaced by the new file and started again with the same arguments; a
// download with the wrong checksum leaves it running untouched. Linux only.
func TestUpgradeScriptsReplaceAnAgentStartedByHand(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("needs /proc")
	}
	for _, tool := range []string{"sha256sum", "setsid", "base64", "curl"} {
		if _, err := exec.LookPath(tool); err != nil {
			t.Skip("needs " + tool)
		}
	}
	self, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	for _, good := range []bool{true, false} {
		dir := t.TempDir()
		marker := filepath.Join(dir, "started")
		newBin := []byte("#!/bin/sh\n[ \"$1\" = -h ] && { echo '  -gateway string'; exit 0; }\necho $$ > " + marker + ".pid\necho \"$@\" > " + marker + "\nexec sleep 60\n")
		sum := sha256.Sum256(newBin)
		want := hex.EncodeToString(sum[:])
		served := newBin
		if !good {
			served = []byte("tampered")
		}
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Write(served) }))
		exe := filepath.Join(dir, "server-lab-agent")
		b, _ := os.ReadFile(self)
		os.WriteFile(exe, b, 0o755)
		// "--" ends the test binary's own flags; the rest is the agent's command line.
		old := exec.Command(exe, "-test.run=^TestFakeAgentProcess$", "--", "--gateway", srv.URL, "--name", "web 01")
		old.Env = append(os.Environ(), "SL_FAKE_AGENT="+dir)
		if err := old.Start(); err != nil {
			t.Fatal(err)
		}
		// Reaped as soon as it ends, as init or a service manager would.
		exited := make(chan struct{})
		go func() { old.Wait(); close(exited) }()
		t.Cleanup(func() { old.Process.Kill(); <-exited })
		var out []byte
		waitFor(t, "the probe", func() bool { out, err = os.ReadFile(filepath.Join(dir, "probe.out")); return err == nil })
		p := parseProbe(string(out))
		// This test may run inside a systemd service (a CI runner): never restart it.
		p.Unit, p.OpenRC = "", ""
		if p.UID != "0" {
			p.UID = "0" // the agent runs as root; the script itself does not need it here
		}
		plan := planUpgrade(p, map[string]string{goArch(runtime.GOARCH): want, "amd64": want, "arm64": want})
		if plan.Action != "replace" {
			t.Fatalf("plan: %s (probe %+v)", plan, p)
		}
		os.WriteFile(filepath.Join(dir, "upgrade.sh"), []byte(plan.Script), 0o644)
		var res []byte
		waitFor(t, "the upgrade", func() bool { res, err = os.ReadFile(filepath.Join(dir, "upgrade.out")); return err == nil })
		if !good {
			if !strings.HasPrefix(string(res), "5\n") {
				t.Fatalf("a tampered download: %s", res)
			}
			if cur, _ := os.ReadFile(exe); !bytes.Equal(cur, b) {
				t.Fatal("the agent's file changed after a failed check")
			}
			time.Sleep(1500 * time.Millisecond)
			select {
			case <-exited:
				t.Fatal("the old agent stopped after a failed check")
			default:
			}
			continue
		}
		if !strings.HasPrefix(string(res), "0\n") || !strings.Contains(string(res), "replaced") {
			t.Fatalf("upgrade: %s", res)
		}
		var started []byte
		for i := 0; i < 200 && len(started) == 0; i++ {
			started, _ = os.ReadFile(marker)
			time.Sleep(50 * time.Millisecond)
		}
		if got := strings.TrimSpace(string(started)); got != "-test.run=^TestFakeAgentProcess$ -- --gateway "+srv.URL+" --name web 01" {
			t.Fatalf("the new agent started with %q", got)
		}
		if cur, _ := os.ReadFile(exe); !bytes.Equal(cur, newBin) {
			t.Fatal("the file was not replaced")
		}
		select {
		case <-exited:
		case <-time.After(5 * time.Second):
			t.Fatal("the old agent was not stopped")
		}
		waitFor(t, "the backup removed", func() bool { _, err := os.Stat(exe + ".server-lab-prev"); return os.IsNotExist(err) })
		if pid, err := os.ReadFile(marker + ".pid"); err == nil {
			exec.Command("kill", strings.TrimSpace(string(pid))).Run()
		}
		srv.Close()
	}
}
