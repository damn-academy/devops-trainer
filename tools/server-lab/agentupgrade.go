package main

// Agents older than the self-update protocol (gateway 0.3.0 and before)
// never ask /agent/version, so they would keep running the old program after
// the lab is upgraded. The gateway upgrades them itself, with the root
// commands every agent already serves: when a registered server connects
// without saying that it updates itself, the gateway reads which file the
// agent runs and how it was started, and when that file differs from the
// agent the gateway carries, the server downloads /agent/download/<arch>,
// checks it against the SHA-256 the gateway serves at /agent/version, puts
// it in place atomically and restarts the agent the way it was started:
// through its systemd unit or OpenRC service, or, when it was started by
// hand, as a new process with the same arguments. Every failure before the
// switch leaves the old agent running; every step is logged here.

import (
	"context"
	"encoding/base64"
	"fmt"
	"strings"
	"sync"
	"time"
)

// agentProbe is what the probe command reports about a connected agent.
type agentProbe struct {
	PID    string   // the agent's process, as the server sees it
	Exe    string   // the file it runs
	Arch   string   // uname -m
	Sum    string   // SHA-256 of Exe
	Args   []string // its command line
	Unit   string   // the systemd service it runs in, if any
	OpenRC string   // the OpenRC service whose pidfile names it, if any
	Out    string   // where its standard output goes
	Fetch  string   // curl or wget
	Setsid bool
	Sha256 bool   // sha256sum is there
	UID    string // the user the agent's commands run as
}

// probeCmd runs as a child of the agent, so $PPID is the agent itself.
const probeCmd = `P=$PPID
echo "pid=$P"
echo "uid=$(id -u)"
exe=$(readlink /proc/$P/exe 2>/dev/null)
echo "exe=$exe"
echo "arch=$(uname -m)"
if command -v sha256sum >/dev/null 2>&1; then echo "sha256=1"; [ -n "$exe" ] && echo "sum=$(sha256sum "$exe" 2>/dev/null | cut -d' ' -f1)"; fi
echo "cmdline=$(base64 < /proc/$P/cmdline 2>/dev/null | tr -d '\n')"
if command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ]; then
  echo "unit=$(sed -n 's|.*/\([^/]*\.service\)$|\1|p' /proc/$P/cgroup 2>/dev/null | head -n 1)"
fi
if command -v rc-service >/dev/null 2>&1; then
  for f in /run/*.pid; do
    [ -f "$f" ] || continue
    n=$(basename "$f" .pid)
    if [ "$(cat "$f" 2>/dev/null)" = "$P" ] && [ -x "/etc/init.d/$n" ]; then echo "openrc=$n"; break; fi
  done
fi
echo "out=$(readlink /proc/$P/fd/1 2>/dev/null)"
echo "fetch=$(command -v curl >/dev/null 2>&1 && echo curl || { command -v wget >/dev/null 2>&1 && echo wget; })"
command -v setsid >/dev/null 2>&1 && echo "setsid=1"
true
`

func parseProbe(out string) agentProbe {
	var p agentProbe
	for _, l := range strings.Split(out, "\n") {
		k, v, ok := strings.Cut(strings.TrimSpace(l), "=")
		if !ok {
			continue
		}
		switch k {
		case "pid":
			p.PID = v
		case "uid":
			p.UID = v
		case "exe":
			p.Exe = v
		case "arch":
			p.Arch = v
		case "sum":
			p.Sum = v
		case "sha256":
			p.Sha256 = v == "1"
		case "cmdline":
			if b, err := base64.StdEncoding.DecodeString(v); err == nil {
				for _, a := range strings.Split(strings.TrimRight(string(b), "\x00"), "\x00") {
					if a != "" || len(p.Args) > 0 {
						p.Args = append(p.Args, a)
					}
				}
			}
		case "unit":
			p.Unit = v
		case "openrc":
			p.OpenRC = v
		case "out":
			p.Out = v
		case "fetch":
			p.Fetch = v
		case "setsid":
			p.Setsid = v == "1"
		}
	}
	return p
}

// goArch is the agent binary's architecture for uname -m.
func goArch(m string) string {
	switch m {
	case "x86_64", "amd64":
		return "amd64"
	case "aarch64", "arm64":
		return "arm64"
	}
	return ""
}

// flagValue reads --name value, --name=value, -name value or -name=value.
func flagValue(args []string, name string) (string, bool) {
	for i, a := range args {
		f := strings.TrimLeft(a, "-")
		if f == a || len(a)-len(f) > 2 {
			continue
		}
		if f == name {
			if i+1 < len(args) {
				return args[i+1], true
			}
			return "", true
		}
		if v, ok := strings.CutPrefix(f, name+"="); ok {
			return v, true
		}
	}
	return "", false
}

// upgradePlan is what the gateway does with a connected agent.
type upgradePlan struct {
	Action string // current, skip or replace
	Why    string
	Arch   string
	Want   string
	URL    string
	Script string
}

// planUpgrade decides, from the probe and the gateway's own agents, whether
// and how to replace an agent. sums maps an architecture to the SHA-256 of
// the agent the gateway serves.
func planUpgrade(p agentProbe, sums map[string]string) upgradePlan {
	arch := goArch(p.Arch)
	switch {
	case p.Exe == "" || len(p.Args) == 0 || !digits(p.PID):
		return upgradePlan{Action: "skip", Why: "cannot read the agent's process in /proc"}
	case arch == "":
		return upgradePlan{Action: "skip", Why: "architecture " + p.Arch + " has no agent"}
	case sums[arch] == "":
		return upgradePlan{Action: "skip", Why: "the gateway carries no " + arch + " agent"}
	case !p.Sha256 || p.Sum == "":
		return upgradePlan{Action: "skip", Why: "no sha256sum on the server"}
	}
	want := sums[arch]
	if p.Sum == want {
		return upgradePlan{Action: "current", Arch: arch, Want: want}
	}
	if v, ok := flagValue(p.Args, "self-update"); ok && (v == "false" || v == "0") {
		return upgradePlan{Action: "skip", Why: "the agent runs with --self-update=false"}
	}
	if p.UID != "" && p.UID != "0" {
		return upgradePlan{Action: "skip", Why: "the agent does not run as root"}
	}
	gw, _ := flagValue(p.Args, "gateway")
	gw = strings.TrimRight(gw, "/")
	if !strings.HasPrefix(gw, "http://") && !strings.HasPrefix(gw, "https://") {
		return upgradePlan{Action: "skip", Why: "no --gateway address on the agent's command line"}
	}
	if p.Fetch != "curl" && p.Fetch != "wget" {
		return upgradePlan{Action: "skip", Why: "neither curl nor wget on the server"}
	}
	restart := ""
	switch {
	case p.Unit != "":
		restart = "systemd unit " + p.Unit
	case p.OpenRC != "":
		restart = "OpenRC service " + p.OpenRC
	case p.PID == "1":
		// Killing it ends the container, which starts again from its image.
		return upgradePlan{Action: "skip", Why: "the agent is the first process of a container: update the container's image"}
	case !p.Setsid:
		return upgradePlan{Action: "skip", Why: "no setsid to start the new agent apart from the old"}
	default:
		restart = "a new process with the same arguments"
	}
	url := gw + "/agent/download/" + arch
	return upgradePlan{Action: "replace", Why: "restart through " + restart, Arch: arch, Want: want, URL: url, Script: upgradeScript(p, want, url)}
}

func digits(s string) bool {
	for _, c := range s {
		if c < '0' || c > '9' {
			return false
		}
	}
	return s != ""
}

func shq(s string) string { return shellWords([]string{s}) }

// upgradeScript downloads, checks and puts the new agent in place, then
// restarts the agent a second later, after this command has answered.
func upgradeScript(p agentProbe, want, url string) string {
	exe := shq(p.Exe)
	fetch := `curl -fsSL --max-time 300 -o "$tmp" ` + shq(url)
	if p.Fetch == "wget" {
		fetch = `wget -q -T 300 -O "$tmp" ` + shq(url)
	}
	var b strings.Builder
	b.WriteString(`exe=` + exe + `
want=` + shq(want) + `
tmp=$(mktemp "$(dirname "$exe")/.server-lab-agent-XXXXXX") || { echo "cannot write next to $exe"; exit 3; }
` + fetch + ` || { rm -f "$tmp"; echo "download failed"; exit 4; }
got=$(sha256sum "$tmp" | cut -d' ' -f1)
[ "$got" = "$want" ] || { rm -f "$tmp"; echo "checksum $got, want $want"; exit 5; }
chmod 755 "$tmp"
"$tmp" -h 2>&1 | grep -q -e -gateway || { rm -f "$tmp"; echo "the downloaded agent does not run here"; exit 6; }
bak="$exe.server-lab-prev"
ln -f "$exe" "$bak" 2>/dev/null || cp -p "$exe" "$bak" 2>/dev/null || bak=""
mv -f "$tmp" "$exe" || { rm -f "$tmp"; echo "cannot replace $exe"; exit 7; }
`)
	quiet := " </dev/null >/dev/null 2>&1 &\n"
	switch {
	case p.Unit != "":
		b.WriteString(`[ -n "$bak" ] && rm -f "$bak"
setsid sh -c ` + shq("sleep 1; systemctl --no-block restart "+shq(p.Unit)) + quiet)
	case p.OpenRC != "":
		b.WriteString(`[ -n "$bak" ] && rm -f "$bak"
setsid sh -c ` + shq("sleep 1; rc-service "+shq(p.OpenRC)+" restart") + quiet)
	default:
		// Started by hand: stop the old agent, start the new one with the same
		// arguments, environment and directory, and go back to the old file if
		// the new one does not stay up.
		out := "/dev/null"
		if strings.HasPrefix(p.Out, "/") && !strings.HasPrefix(p.Out, "/dev/") && !strings.HasPrefix(p.Out, "/proc/") {
			out = p.Out
		}
		run := shellWords(append([]string{p.Exe}, p.Args[1:]...)) + " </dev/null >>" + shq(out) + " 2>&1 &"
		helper := `sleep 1; kill ` + p.PID + `; i=0; while kill -0 ` + p.PID + ` 2>/dev/null && [ $i -lt 10 ]; do sleep 1; i=$((i+1)); done
` + run + `
n=$!; sleep 3
if ! kill -0 $n 2>/dev/null && [ -n "$1" ] && [ -e "$1" ]; then mv -f "$1" ` + exe + `; ` + run + `
else [ -n "$1" ] && rm -f "$1"; fi`
		b.WriteString(`setsid sh -c ` + shq(helper) + ` sh "$bak"` + quiet)
	}
	b.WriteString("echo replaced\n")
	return b.String()
}

// agentUpgrades remembers recent attempts, so an agent that cannot be
// upgraded is not asked again at every reconnection.
type agentUpgrades struct {
	mu   sync.Mutex
	last map[string]time.Time
}

var upgradeRetry = 10 * time.Minute

// afterRelease is how long after a space lets a server go its agent is upgraded:
// the agent first puts back the server's state and runs the company's reset.
var afterRelease = 2 * time.Minute

func (u *agentUpgrades) due(name string) bool {
	u.mu.Lock()
	defer u.mu.Unlock()
	if u.last == nil {
		u.last = map[string]time.Time{}
	}
	if t, ok := u.last[name]; ok && time.Since(t) < upgradeRetry {
		return false
	}
	u.last[name] = time.Now()
	return true
}

func (u *agentUpgrades) forget(name string) {
	u.mu.Lock()
	defer u.mu.Unlock()
	delete(u.last, name)
}

// upgradeAgent brings a connected registered server's agent to the agent
// this gateway carries, when the agent does not do it itself.
func (s *Server) upgradeAgent(name string) {
	g := s.agents
	ctx, cancel := context.WithTimeout(context.Background(), 6*time.Minute)
	defer cancel()
	if s.agentBusy != nil {
		busy, err := s.agentBusy(ctx)
		if err != nil {
			s.log("agent %s: upgrade check postponed: %v", name, err)
			return
		}
		if busy[name] {
			s.log("agent %s: lent to a space; its agent is checked when the space lets it go", name)
			return
		}
	}
	if !g.upgrades.due(name) {
		return
	}
	r, err := g.call(ctx, name, agentMsg{Op: "exec", Cmd: probeCmd})
	if err != nil {
		s.log("agent %s: upgrade check: %v", name, err)
		return
	}
	p := parseProbe(r.Out)
	sums := map[string]string{}
	for _, a := range []string{"amd64", "arm64"} {
		sums[a] = s.agentSum(a)
	}
	plan := planUpgrade(p, sums)
	switch plan.Action {
	case "current":
		g.upgrades.forget(name)
		s.log("agent %s: runs the gateway's agent %s (%s)", name, version, short(plan.Want))
		return
	case "skip":
		s.log("agent %s: not upgraded: %s", name, plan.Why)
		return
	}
	s.log("agent %s: runs %s (%s), the gateway carries %s; replacing it from %s, %s", name, p.Exe, short(p.Sum), short(plan.Want), plan.URL, plan.Why)
	r, err = g.call(ctx, name, agentMsg{Op: "exec", Cmd: plan.Script})
	switch {
	case err != nil:
		s.log("agent %s: upgrade: %v", name, err)
	case r.Exit != 0:
		s.log("agent %s: upgrade failed, the old agent keeps running: %s", name, strings.TrimSpace(r.Out+" "+r.Err))
	default:
		s.log("agent %s: replaced with %s; it restarts and reconnects", name, short(plan.Want))
	}
}

func short(sum string) string {
	if len(sum) > 12 {
		return sum[:12]
	}
	return sum
}

// String makes plans readable in test failures.
func (p upgradePlan) String() string { return fmt.Sprintf("%s (%s)", p.Action, p.Why) }

// upgradeAfterRelease checks a server's agent once the space that borrowed
// it has let it go and the agent has put the server back.
func (s *Server) upgradeAfterRelease(name string) {
	time.AfterFunc(afterRelease, func() {
		if a, err := s.agents.conn(name); err == nil && !a.selfUpdate {
			s.upgradeAgent(name)
		}
	})
}
