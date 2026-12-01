package main

// The byo backend (design/13-lab-contract.md): a company's own Linux
// servers. Each runs server-lab-agent, which dials the gateway, says its
// name and OS class, and serves root commands and terminals over that
// connection. A space borrows servers of the classes its spec asks for; a
// server belongs to one space at a time, and the agent's reset command
// runs when the space lets it go.
//
//	agent ──WS /agent/connect (Bearer agent token)──▶ gateway   hello {name, os}
//	gateway ──{op: exec, id, cmd, stdin}──▶ agent ──{id, out, err, exit}──▶
//	gateway ──{op: term, id}──▶ agent ──WS /agent/stream/{id}──▶ gateway (pty bytes)
//	gateway ──{op: release}──▶ agent (runs its reset command)

import (
	"bufio"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// agentMsg is one message on an agent's control connection.
type agentMsg struct {
	Op    string `json:"op,omitempty"`
	ID    string `json:"id,omitempty"`
	Cmd   string `json:"cmd,omitempty"`
	Stdin string `json:"stdin,omitempty"`
	// Replies.
	Out  string `json:"out,omitempty"`
	Err  string `json:"err,omitempty"`
	Exit int    `json:"exit"`
	// Hello.
	Name string `json:"name,omitempty"`
	OS   string `json:"os,omitempty"`
	Addr string `json:"addr,omitempty"`
	// SelfUpdate: the agent replaces itself from /agent/version (agentupgrade.go
	// upgrades those that do not say so).
	SelfUpdate bool `json:"selfUpdate,omitempty"`
}

type agentConn struct {
	name, os, addr string
	selfUpdate     bool
	ws             *websocket.Conn
	wm             sync.Mutex
	pending        map[string]chan agentMsg
	pm             sync.Mutex
}

func (a *agentConn) send(m agentMsg) error {
	a.wm.Lock()
	defer a.wm.Unlock()
	_ = a.ws.SetWriteDeadline(time.Now().Add(15 * time.Second))
	return a.ws.WriteJSON(m)
}

// Agents is the registry of connected servers and who borrowed them.
type Agents struct {
	tokensFile string
	mu         sync.Mutex
	conns      map[string]*agentConn
	lent       map[string]string // agent name → space
	streams    map[string]chan *agentTerm
	seq        int
	upgrades   agentUpgrades
	// onRelease runs for each server a space lets go.
	onRelease func(name string)
}

// NewAgents is the registry; tokens are "token pool-note" lines in a mounted Secret.
func NewAgents(tokensFile string) *Agents {
	return &Agents{tokensFile: tokensFile, conns: map[string]*agentConn{}, lent: map[string]string{}, streams: map[string]chan *agentTerm{}}
}

func (g *Agents) tokenOK(tok string) bool {
	if g.tokensFile == "" {
		return false
	}
	f, err := os.Open(g.tokensFile)
	if err != nil || tok == "" {
		return false
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		t, _, _ := strings.Cut(strings.TrimSpace(sc.Text()), " ")
		if len(t) >= 16 && subtle.ConstantTimeCompare([]byte(t), []byte(tok)) == 1 {
			return true
		}
	}
	return false
}

var agentUpgrader = websocket.Upgrader{CheckOrigin: func(*http.Request) bool { return true }}

// connect is an agent's control connection.
func (s *Server) agentConnect(w http.ResponseWriter, r *http.Request) {
	g := s.agents
	tok := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	// A registered server's token, or a space's own, given to its VMs.
	space := ""
	if !g.tokenOK(tok) {
		var err error
		if space, err = s.spaceOfToken(r.Context(), tok); err != nil {
			writeErr(w, http.StatusUnauthorized, errors.New("unknown agent token"))
			return
		}
	}
	ws, err := agentUpgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer ws.Close()
	var hello agentMsg
	if err := ws.ReadJSON(&hello); err != nil || !machineName.MatchString(hello.Name) {
		return
	}
	name := hello.Name
	if space != "" {
		name = vmAgentName(space, hello.Name)
	}
	a := &agentConn{name: name, os: hello.OS, addr: hello.Addr, selfUpdate: hello.SelfUpdate, ws: ws, pending: map[string]chan agentMsg{}}
	g.mu.Lock()
	if old := g.conns[a.name]; old != nil {
		_ = old.ws.Close()
	}
	g.conns[a.name] = a
	g.mu.Unlock()
	s.log("agent %s (%s) connected", a.name, a.os)
	// A registered server's agent that does not update itself is upgraded by
	// the gateway; a space's VMs go away with their space.
	if space == "" && !a.selfUpdate {
		go s.upgradeAgent(a.name)
	}
	defer func() {
		g.mu.Lock()
		if g.conns[a.name] == a {
			delete(g.conns, a.name)
		}
		g.mu.Unlock()
		s.log("agent %s gone", a.name)
	}()
	for {
		var m agentMsg
		if err := ws.ReadJSON(&m); err != nil {
			return
		}
		a.pm.Lock()
		ch := a.pending[m.ID]
		delete(a.pending, m.ID)
		a.pm.Unlock()
		if ch != nil {
			ch <- m
		}
	}
}

// agentStream is the agent's side of one terminal, dialled back on request.
func (s *Server) agentStream(w http.ResponseWriter, r *http.Request) {
	g := s.agents
	tok := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	if _, err := s.spaceOfToken(r.Context(), tok); !g.tokenOK(tok) && err != nil {
		writeErr(w, http.StatusUnauthorized, errors.New("unknown agent token"))
		return
	}
	g.mu.Lock()
	ch := g.streams[r.PathValue("sid")]
	delete(g.streams, r.PathValue("sid"))
	g.mu.Unlock()
	if ch == nil {
		writeErr(w, http.StatusNotFound, errors.New("no such terminal"))
		return
	}
	ws, err := agentUpgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	t := &agentTerm{ws: ws, done: make(chan struct{})}
	ch <- t
	// The terminal's handler owns the connection now and reads it alone;
	// this request lives until that handler closes it.
	<-t.done
}

func (g *Agents) conn(name string) (*agentConn, error) {
	g.mu.Lock()
	defer g.mu.Unlock()
	a := g.conns[name]
	if a == nil {
		return nil, fmt.Errorf("the server %s is not connected", name)
	}
	return a, nil
}

func (g *Agents) nextID() string {
	g.mu.Lock()
	defer g.mu.Unlock()
	g.seq++
	return fmt.Sprintf("r%d-%d", time.Now().UnixNano(), g.seq)
}

// call sends a request to an agent and waits for its reply.
func (g *Agents) call(ctx context.Context, name string, m agentMsg) (agentMsg, error) {
	a, err := g.conn(name)
	if err != nil {
		return agentMsg{}, err
	}
	m.ID = g.nextID()
	ch := make(chan agentMsg, 1)
	a.pm.Lock()
	a.pending[m.ID] = ch
	a.pm.Unlock()
	if err := a.send(m); err != nil {
		return agentMsg{}, err
	}
	select {
	case r := <-ch:
		return r, nil
	case <-ctx.Done():
		a.pm.Lock()
		delete(a.pending, m.ID)
		a.pm.Unlock()
		return agentMsg{}, ctx.Err()
	}
}

// openTerm asks the agent for a terminal and returns its stream.
func (g *Agents) openTerm(ctx context.Context, name string) (*agentTerm, error) {
	a, err := g.conn(name)
	if err != nil {
		return nil, err
	}
	sid := g.nextID()
	ch := make(chan *agentTerm, 1)
	g.mu.Lock()
	g.streams[sid] = ch
	g.mu.Unlock()
	if err := a.send(agentMsg{Op: "term", ID: sid, Cmd: shellCmd}); err != nil {
		return nil, err
	}
	select {
	case t := <-ch:
		return t, nil
	case <-ctx.Done():
		g.mu.Lock()
		delete(g.streams, sid)
		g.mu.Unlock()
		return nil, ctx.Err()
	case <-time.After(15 * time.Second):
		return nil, fmt.Errorf("the server %s did not open a terminal", name)
	}
}

// lease lends a space connected servers of the spec's OS classes, one per machine.
func (g *Agents) lease(space string, spec LabSpec, busy map[string]bool) (map[string]string, error) {
	g.mu.Lock()
	defer g.mu.Unlock()
	names := make([]string, 0, len(g.conns))
	for n := range g.conns {
		names = append(names, n)
	}
	sort.Strings(names)
	out := map[string]string{}
	taken := map[string]bool{}
	for _, m := range spec.Machines {
		found := ""
		for _, n := range names {
			if strings.Contains(n, "/") {
				continue // a space's own VM, never lent
			}
			if busy[n] || taken[n] || (g.lent[n] != "" && g.lent[n] != space) || g.conns[n].os != m.OS {
				continue
			}
			found = n
			break
		}
		if found == "" {
			return nil, fmt.Errorf("no free %s server for machine %s: all registered servers of that class are in use", m.OS, m.Name)
		}
		taken[found] = true
		out[m.Name] = found
	}
	for _, n := range out {
		g.lent[n] = space
	}
	return out, nil
}

// release gives a space's servers back and asks each agent to reset its machine.
func (g *Agents) release(space string) {
	g.mu.Lock()
	var names []string
	for n, sp := range g.lent {
		if sp == space {
			names = append(names, n)
			delete(g.lent, n)
		}
	}
	g.mu.Unlock()
	for _, n := range names {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		_, _ = g.call(ctx, n, agentMsg{Op: "exec", Cmd: unhosts})
		cancel()
		if a, err := g.conn(n); err == nil {
			_ = a.send(agentMsg{Op: "release"})
		}
		if g.onRelease != nil {
			g.onRelease(n)
		}
	}
}

// hostsMark ends the /etc/hosts lines a space adds to its servers.
const hostsMark = "# server-lab"

// Rewritten in place, not by sed -i: in a container /etc/hosts is a mount that cannot be replaced.
var unhosts = `h=$(grep -v '` + hostsMark + `$' /etc/hosts); printf '%s\n' "$h" > /etc/hosts`

// nameServers lets the machines of a byo space find each other by the spec's
// names, as in every other provider: each server gets /etc/hosts lines that
// point the machine names at the servers playing them.
func (g *Agents) nameServers(ctx context.Context, assigned map[string]string) error {
	var lines []string
	for m, n := range assigned {
		a, err := g.conn(n)
		if err != nil {
			return err
		}
		if a.addr != "" {
			lines = append(lines, a.addr+" "+m+" "+hostsMark)
		}
	}
	sort.Strings(lines)
	cmd := unhosts + "; printf '%s\\n' " + shellWords(lines) + " >> /etc/hosts"
	for _, n := range assigned {
		r, err := g.call(ctx, n, agentMsg{Op: "exec", Cmd: cmd})
		if err != nil {
			return err
		}
		if r.Exit != 0 {
			return fmt.Errorf("server %s: /etc/hosts: %s", n, r.Err)
		}
		// What the space changes from here on is undone when it lets the server go.
		// An agent older than 0.3 does not answer it: the bounded wait says so.
		cctx, cancel := context.WithTimeout(ctx, time.Minute)
		r, err = g.call(cctx, n, agentMsg{Op: "checkpoint"})
		cancel()
		if err != nil || r.Exit != 0 {
			return fmt.Errorf("server %s: saving its state (server-lab-agent 0.3 or newer): %v %s", n, err, r.Err)
		}
	}
	return nil
}

// status is the machines of a byo space: ready while their agents are connected.
func (g *Agents) status(assigned map[string]string) ([]MachineStatus, bool) {
	ready := len(assigned) > 0
	var out []MachineStatus
	for m, n := range assigned {
		_, err := g.conn(n)
		st := MachineStatus{Name: m, Ready: err == nil, Phase: "Running", Note: "server " + n}
		if err != nil {
			st.Phase, st.Note, ready = "Pending", err.Error(), false
		}
		out = append(out, st)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Name < out[j].Name })
	return out, ready
}

// connected lists the servers and their classes, for whoami.
func (g *Agents) count() int {
	if g == nil {
		return 0
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	n := 0
	for name := range g.conns {
		if !strings.Contains(name, "/") {
			n++
		}
	}
	return n
}

// spaceOfToken is the live space whose VMs were given this agent token.
func (s *Server) spaceOfToken(ctx context.Context, tok string) (string, error) {
	if len(tok) < 32 {
		return "", errors.New("no such token")
	}
	var l struct{ Items []namespace }
	sel := labelManaged + "=" + managedBy + "," + labelAgent + "=" + tokenLabel(tok)
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces?labelSelector="+urlq(sel), nil, &l); err != nil {
		return "", err
	}
	for _, ns := range l.Items {
		if ns.Metadata.Deletion == nil {
			return ns.Metadata.Name, nil
		}
	}
	return "", errors.New("no such token")
}

// agentDownload serves the agent binary for VMs and for companies' servers.
func (s *Server) agentDownload(w http.ResponseWriter, r *http.Request) {
	arch := r.PathValue("arch")
	if arch != "amd64" && arch != "arm64" {
		writeErr(w, http.StatusNotFound, errors.New("amd64 or arm64"))
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	http.ServeFile(w, r, s.cfg.AgentDir+"/server-lab-agent-"+arch)
}

// assignedOf reads which server plays which machine of a byo space.
func assignedOf(ns namespace) map[string]string {
	out := map[string]string{}
	_ = json.Unmarshal([]byte(ns.Metadata.Annotations[annAssigned]), &out)
	return out
}

// busyAgents are servers lent to any live byo space (the registry forgets
// its leases when the gateway restarts; the namespaces remember).
func (s *Server) busyAgents(ctx context.Context) (map[string]bool, error) {
	var l struct{ Items []namespace }
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces?labelSelector="+urlq(labelManaged+"="+managedBy), nil, &l); err != nil {
		return nil, err
	}
	busy := map[string]bool{}
	for _, ns := range l.Items {
		if ns.Metadata.Deletion != nil || ns.Metadata.Annotations[annProvider] != "byo" {
			continue
		}
		for _, n := range assignedOf(ns) {
			busy[n] = true
		}
	}
	return busy, nil
}
