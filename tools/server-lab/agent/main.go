// server-lab-agent lends a company's own Linux server to the server lab
// (design/13-lab-contract.md, the byo provider). It dials the lab's gateway,
// says the machine's name and OS class, and serves what a lesson needs from
// a machine: root commands (facts are collected with them) and terminals.
// It opens no port: every connection goes out to the gateway.
//
//	server-lab-agent --gateway https://lab.example.com --token-file /etc/server-lab-agent/token \
//	    [--name web-01] [--os alpine|ubuntu] [--reset /usr/local/sbin/lab-reset]
//
// Run it as root, on a machine reserved for learners: they are root there.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"

	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"strings"
	"sync"
	"time"

	"github.com/creack/pty"
	"github.com/gorilla/websocket"
)

// The learner's shell rc: the prompt carries the trainer's invisible OSC 777
// marker (web/src/engine/v86/protocol.ts), as on every lab machine.
const bashrc = `[ -r /etc/profile ] && . /etc/profile
PS1='\[\e]777;dt;$?;$PWD\a\]\u@\h:\w\$ '
`

// The state a space may change on a lent server, saved when the space takes
// the server and put back when it lets it go: configuration and accounts
// (/etc), the lessons' places (/srv, /home, /root, /opt, /usr/local, cron),
// and which services run. The agent's own files and the files the container
// or the host manages are left alone.
const ckDir = "/var/lib/server-lab"

const ckPaths = "etc srv home root opt usr/local var/spool/cron var/www"

const ckKeep = "etc/hostname etc/hosts etc/resolv.conf etc/server-lab-agent etc/dt usr/local/bin/server-lab-agent usr/local/sbin/server-lab-agent-run var/lib/server-lab"

var ckExclude = "--exclude=" + strings.ReplaceAll(ckKeep, " ", " --exclude=")

var checkpointScript = `set -e
mkdir -p ` + ckDir + `
cd /
# A server has only some of these (no /var/www without a web server): list those it has.
{ ls -d ` + ckPaths + ` 2>/dev/null || true; } > ` + ckDir + `/paths
tar -czf ` + ckDir + `/checkpoint.tgz ` + ckExclude + ` $(cat ` + ckDir + `/paths)
if command -v systemctl >/dev/null; then systemctl list-units --type=service --state=running --no-legend | awk '{print $1}' | sort > ` + ckDir + `/services
else ls /run/openrc/started 2>/dev/null | sort > ` + ckDir + `/services; fi
`

var restoreScript = `set -e
[ -f ` + ckDir + `/checkpoint.tgz ] || exit 0
# Services the lesson started are stopped first, so their files can go.
if command -v systemctl >/dev/null; then now=$(systemctl list-units --type=service --state=running --no-legend | awk '{print $1}' | sort)
else now=$(ls /run/openrc/started 2>/dev/null | sort); fi
for svc in $(echo "$now" | comm -23 - ` + ckDir + `/services); do
  case $svc in server-lab-agent*) continue;; esac
  if command -v systemctl >/dev/null; then systemctl stop "$svc" || true; else rc-service "$svc" stop || true; fi
done
rm -rf ` + ckDir + `/ck && mkdir -p ` + ckDir + `/ck && tar -xzf ` + ckDir + `/checkpoint.tgz -C ` + ckDir + `/ck
for p in $(cat ` + ckDir + `/paths); do
  # The kept files, relative to this tree, so --delete leaves them alone.
  ex=""; for k in ` + ckKeep + `; do case $k in $p/*) ex="$ex --exclude=/${k#$p/}";; esac; done
  if command -v rsync >/dev/null; then rsync -a --delete $ex ` + ckDir + `/ck/$p/ /$p/ || echo "restore: $p: rsync $?" >&2
  else cp -a ` + ckDir + `/ck/$p/. /$p/ || true; fi
done
# Processes of accounts the lesson made, which are gone now.
for u in $(ps -eo user= | sort -u); do id "$u" >/dev/null 2>&1 || pkill -KILL -u "$u" 2>/dev/null || true; done
rm -rf ` + ckDir + `/ck ` + ckDir + `/checkpoint.tgz
`

type msg struct {
	Op    string `json:"op,omitempty"`
	ID    string `json:"id,omitempty"`
	Cmd   string `json:"cmd,omitempty"`
	Stdin string `json:"stdin,omitempty"`
	Out   string `json:"out,omitempty"`
	Err   string `json:"err,omitempty"`
	Exit  int    `json:"exit"`
	Name  string `json:"name,omitempty"`
	OS    string `json:"os,omitempty"`
	Addr  string `json:"addr,omitempty"`
	// SelfUpdate tells the gateway this agent replaces itself (update.go), so
	// the gateway does not do it for it.
	SelfUpdate bool `json:"selfUpdate,omitempty"`
}

type agent struct {
	base, token, name, os, reset string
	selfUpdating                 bool
	wm                           sync.Mutex
	ws                           *websocket.Conn
}

func main() {
	gw := flag.String("gateway", "", "the server lab's address, e.g. https://lab.example.com")
	tokenFile := flag.String("token-file", "", "file with the agent token (or SL_AGENT_TOKEN)")
	name := flag.String("name", "", "the machine's name in the lab (default: the host name)")
	class := flag.String("os", "", "the OS class: alpine or ubuntu (default: from /etc/os-release)")
	reset := flag.String("reset", "", "command run when a space gives the machine back")
	mirror := flag.String("mirror", "", "serve this OCI image layout as a read-only registry at /v2/ instead of dialling a gateway")
	files := flag.String("files", "", "with --mirror: serve this directory's files at every other path")
	listen := flag.String("listen", ":5000", "with --mirror: the address to listen on")
	charts := flag.String("charts", "", "with --mirror: serve <dir>/<host>/... over HTTPS as those hosts (Helm repositories without internet)")
	caOut := flag.String("ca-out", "", "with --charts: write the CA that signs the hosts' certificate here")
	forgeDir := flag.String("forge", "", "with --mirror: serve the bare repositories under this directory as https://forge.edu/<group>/<name>.git, creating them on first push")
	pushRegistry := flag.String("push-registry", "", "with --mirror: take pushed images named <this host>/... (e.g. registry.forge.edu) and serve that host over HTTPS")
	pushDir := flag.String("push-dir", "/tmp/pushed", "with --push-registry: where pushed images are kept")
	update := flag.Bool("self-update", true, "replace this binary with the gateway's agent when they differ")
	flag.Parse()
	if *mirror != "" {
		mux := http.NewServeMux()
		var push *PushStore
		var extra []string
		if *pushRegistry != "" {
			push = &PushStore{Dir: *pushDir, Prefix: *pushRegistry}
			extra = append(extra, *pushRegistry)
		}
		mux.Handle("/v2/", &Registry{Dir: *mirror, Push: push})
		if *files != "" {
			mux.Handle("/", http.FileServer(http.Dir(*files)))
		}
		var forge http.Handler
		if *forgeDir != "" {
			forge = &Forge{Dir: *forgeDir}
			extra = append(extra, ForgeHost)
		}
		var tlsRegistry http.Handler
		if push != nil {
			tlsRegistry = &Registry{Dir: *mirror, Push: push, HostScoped: true}
		}
		if *charts != "" || len(extra) > 0 {
			go func() { log.Fatal(serveSpace(*charts, *caOut, extra, spaceTLS(*charts, forge, tlsRegistry))) }()
		}
		log.Printf("mirror %s on %s", *mirror, *listen)
		log.Fatal(http.ListenAndServe(*listen, mux))
	}
	a := &agent{base: strings.TrimRight(*gw, "/"), name: *name, os: *class, reset: *reset, token: os.Getenv("SL_AGENT_TOKEN"), selfUpdating: *update}
	if *tokenFile != "" {
		b, err := os.ReadFile(*tokenFile)
		if err != nil {
			log.Fatal(err)
		}
		a.token = strings.TrimSpace(string(b))
	}
	if a.base == "" || a.token == "" {
		log.Fatal("--gateway and a token are required")
	}
	if a.name == "" {
		h, _ := os.Hostname()
		a.name = strings.ToLower(strings.SplitN(h, ".", 2)[0])
	}
	if a.os == "" {
		a.os = detectOS()
	}
	if err := os.MkdirAll("/etc/dt", 0o755); err == nil {
		_ = os.WriteFile("/etc/dt/bashrc", []byte(bashrc), 0o644)
	}
	for wait := time.Second; ; {
		if *update {
			a.selfUpdate()
		}
		err := a.run()
		log.Printf("disconnected: %v; again in %s", err, wait)
		time.Sleep(wait)
		if wait < 30*time.Second {
			wait *= 2
		}
	}
}

// detectOS reads the class of this system from /etc/os-release.
func detectOS() string {
	b, _ := os.ReadFile("/etc/os-release")
	for _, l := range strings.Split(string(b), "\n") {
		if strings.HasPrefix(l, "ID=") {
			id := strings.Trim(strings.TrimPrefix(l, "ID="), `"`)
			if id == "debian" {
				return "ubuntu"
			}
			return id
		}
	}
	return "linux"
}

// address is this machine's first IPv4 address that is not loopback: the
// other machines of a space reach it there by the spec's names.
func address() string {
	addrs, _ := net.InterfaceAddrs()
	for _, a := range addrs {
		if n, ok := a.(*net.IPNet); ok && !n.IP.IsLoopback() && n.IP.To4() != nil {
			return n.IP.String()
		}
	}
	return ""
}

func (a *agent) dial(path string) (*websocket.Conn, error) {
	u, err := url.Parse(a.base + path)
	if err != nil {
		return nil, err
	}
	u.Scheme = map[string]string{"https": "wss", "http": "ws"}[u.Scheme]
	h := http.Header{}
	h.Set("Authorization", "Bearer "+a.token)
	ws, resp, err := websocket.DefaultDialer.Dial(u.String(), h)
	if err != nil && resp != nil {
		return nil, fmt.Errorf("%s: %s", path, resp.Status)
	}
	return ws, err
}

func (a *agent) send(m msg) {
	a.wm.Lock()
	defer a.wm.Unlock()
	_ = a.ws.WriteJSON(m)
}

func (a *agent) run() error {
	ws, err := a.dial("/agent/connect")
	if err != nil {
		return err
	}
	defer ws.Close()
	a.ws = ws
	a.send(msg{Name: a.name, OS: a.os, Addr: address(), SelfUpdate: a.selfUpdating})
	log.Printf("connected to %s as %s (%s)", a.base, a.name, a.os)
	for {
		var m msg
		if err := ws.ReadJSON(&m); err != nil {
			return err
		}
		switch m.Op {
		case "exec":
			go func() { a.send(execute(m)) }()
		case "term":
			go func() {
				if err := a.terminal(m); err != nil {
					log.Printf("terminal: %v", err)
				}
			}()
		case "checkpoint":
			go func() { a.send(execute(msg{ID: m.ID, Cmd: checkpointScript})) }()
		case "release":
			go func() {
				// Put back what the lesson changed, then the company's own reset.
				if out, err := exec.Command("/bin/sh", "-c", restoreScript).CombinedOutput(); err != nil {
					log.Printf("restore: %v: %s", err, out)
				}
				if a.reset != "" {
					if out, err := exec.Command("/bin/sh", "-c", a.reset).CombinedOutput(); err != nil {
						log.Printf("reset: %v: %s", err, out)
					}
				}
			}()
		}
	}
}

// execute runs one root command with its standard input, at most five minutes.
func execute(m msg) msg {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()
	c := exec.CommandContext(ctx, "/bin/sh", "-c", m.Cmd)
	c.Stdin = strings.NewReader(m.Stdin)
	var so, se bytes.Buffer
	c.Stdout, c.Stderr = &so, &se
	err := c.Run()
	code := 0
	var ee *exec.ExitError
	if errors.As(err, &ee) {
		code = ee.ExitCode()
	} else if err != nil {
		code, se = -1, *bytes.NewBufferString(err.Error())
	}
	return msg{ID: m.ID, Out: so.String(), Err: se.String(), Exit: code}
}

// terminal dials the stream the gateway asked for and joins it to a shell on a pty.
func (a *agent) terminal(m msg) error {
	ws, err := a.dial("/agent/stream/" + url.PathEscape(m.ID))
	if err != nil {
		return err
	}
	defer ws.Close()
	c := exec.Command("/bin/sh", "-c", m.Cmd)
	c.Env = append(os.Environ(), "TERM=xterm-256color")
	f, err := pty.Start(c)
	if err != nil {
		return err
	}
	defer func() {
		_ = f.Close()
		_ = c.Process.Kill()
		_ = c.Wait()
	}()
	var wm sync.Mutex
	go func() {
		buf := make([]byte, 32<<10)
		for {
			n, err := f.Read(buf)
			if n > 0 {
				wm.Lock()
				werr := ws.WriteMessage(websocket.BinaryMessage, buf[:n])
				wm.Unlock()
				if werr != nil {
					return
				}
			}
			if err != nil {
				_ = ws.Close()
				return
			}
		}
	}()
	for {
		t, p, err := ws.ReadMessage()
		if err != nil {
			return nil
		}
		switch t {
		case websocket.BinaryMessage:
			if _, err := f.Write(p); err != nil {
				return err
			}
		case websocket.TextMessage:
			var sz struct{ Cols, Rows int }
			if json.Unmarshal(p, &sz) == nil && sz.Cols > 0 && sz.Rows > 0 {
				_ = pty.Setsize(f, &pty.Winsize{Cols: uint16(sz.Cols), Rows: uint16(sz.Rows)})
			}
		}
	}
}
