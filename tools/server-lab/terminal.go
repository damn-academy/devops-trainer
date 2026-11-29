package main

// The terminal: a WebSocket from the lesson page, joined to an interactive
// shell in the machine's pod through the API server's exec. Binary frames
// carry the bytes both ways; a text frame {"cols":..,"rows":..} resizes.

import (
	"context"
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// shellCmd records the shell's pid where the facts script looks for it
// (/tmp/.dt-shell, as in web/src/engine/v86/machine.ts) and starts bash
// with the trainer's prompt.
const shellCmd = `echo $$ > /tmp/.dt-shell; cd /root 2>/dev/null || cd /; export TERM=xterm-256color; exec bash --rcfile /etc/dt/bashrc -i`

func (s *Server) terminal(w http.ResponseWriter, r *http.Request) {
	id, machine := r.PathValue("id"), r.URL.Query().Get("machine")
	if !machineName.MatchString(machine) {
		writeErr(w, http.StatusBadRequest, errBadMachine)
		return
	}
	up := websocket.Upgrader{CheckOrigin: func(r *http.Request) bool {
		o := r.Header.Get("Origin")
		return o == "" || s.allowed(o)
	}}
	page, err := up.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer page.Close()
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	var ex termConn
	agent, err := s.agentFor(ctx, id, machine)
	if err == nil && s.isInstaller(ctx, id, machine) {
		// An installer machine's terminal is its serial console, in both its lives.
		ex = s.hub(id, machine).open()
	} else if err == nil && agent != "" {
		var t *agentTerm
		if t, err = s.agents.openTerm(ctx, agent); err == nil {
			ex = t
		}
	} else if err == nil {
		ex, err = s.kube.Exec(ctx, id, machine, container, []string{"/bin/sh", "-c", shellCmd}, true, true)
	}
	if err != nil {
		_ = page.WriteMessage(websocket.TextMessage, mustJSON(map[string]string{"error": err.Error()}))
		return
	}
	defer ex.Close()
	s.mu.Lock()
	s.terms[id]++
	s.mu.Unlock()
	defer func() {
		s.mu.Lock()
		s.terms[id]--
		s.mu.Unlock()
	}()
	var wm = make(chan struct{}, 1)
	wm <- struct{}{}
	send := func(t int, b []byte) error {
		<-wm
		defer func() { wm <- struct{}{} }()
		_ = page.SetWriteDeadline(time.Now().Add(30 * time.Second))
		return page.WriteMessage(t, b)
	}
	done := make(chan struct{})
	go func() {
		defer close(done)
		code, err := ex.Pump(func(_ byte, p []byte) { _ = send(websocket.BinaryMessage, p) })
		msg := map[string]any{"exit": code}
		if err != nil {
			msg["error"] = err.Error()
		}
		_ = send(websocket.TextMessage, mustJSON(msg))
		_ = page.Close()
	}()
	go func() {
		t := time.NewTicker(30 * time.Second)
		defer t.Stop()
		for {
			select {
			case <-done:
				return
			case <-t.C:
				_ = send(websocket.PingMessage, nil)
				s.touch(id)
			}
		}
	}()
	for {
		t, msg, err := page.ReadMessage()
		if err != nil {
			return
		}
		switch t {
		case websocket.BinaryMessage:
			if _, err := ex.Write(msg); err != nil {
				return
			}
		case websocket.TextMessage:
			var sz struct{ Cols, Rows int }
			if json.Unmarshal(msg, &sz) == nil && sz.Cols > 0 && sz.Rows > 0 {
				_ = ex.Resize(sz.Cols, sz.Rows)
			}
		}
	}
}

func mustJSON(v any) []byte {
	b, _ := json.Marshal(v)
	return b
}

// termConn is a terminal's far end: an exec in a pod, or an agent's pty stream.
type termConn interface {
	Write(p []byte) (int, error)
	Resize(cols, rows int) error
	Pump(out func(ch byte, p []byte)) (int, error)
	Close() error
}

// agentTerm is a registered server's terminal: binary frames are pty bytes,
// a text frame resizes it.
type agentTerm struct {
	ws   *websocket.Conn
	wm   sync.Mutex
	once sync.Once
	done chan struct{}
}

func (a *agentTerm) Write(p []byte) (int, error) {
	a.wm.Lock()
	defer a.wm.Unlock()
	return len(p), a.ws.WriteMessage(websocket.BinaryMessage, p)
}

func (a *agentTerm) Resize(cols, rows int) error {
	a.wm.Lock()
	defer a.wm.Unlock()
	return a.ws.WriteMessage(websocket.TextMessage, mustJSON(map[string]int{"cols": cols, "rows": rows}))
}

func (a *agentTerm) Pump(out func(byte, []byte)) (int, error) {
	for {
		t, msg, err := a.ws.ReadMessage()
		if err != nil {
			return 0, nil
		}
		if t == websocket.BinaryMessage {
			out(chStdout, msg)
		}
	}
}

func (a *agentTerm) Close() error {
	a.once.Do(func() { close(a.done) })
	return a.ws.Close()
}
