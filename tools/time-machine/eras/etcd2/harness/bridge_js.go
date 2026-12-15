//go:build js
// +build js

/*
Copyright 2026 The damn.academy Authors.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

package main

import (
	"net"
	"strconv"
	"strings"
	"sync"
	"syscall/js"
)

// bridge carries one TCP stream between JavaScript and a listener inside
// this process. The page accepts a node's connection on its emulated
// network (for example to 10.0.0.1:6443) and hands the bytes here; they
// reach the apiserver's TLS port unchanged, so TLS stays end to end between
// the kubelet and kube-apiserver.
//
// JS API: connect(addr, onData(Uint8Array), onClose(error?)) returns
// {write(Uint8Array), end(), close()}. listen(addr, onConn) accepts
// connections made inside the process (for example the apiserver dialing a
// kubelet at 10.0.0.10:10250) and calls onConn with the same object plus
// start(onData, onClose), which the page calls once it has connected the
// other side.
type bridge struct {
	out     chan []byte
	once    sync.Once
	onData  js.Value
	onClose js.Value
	closed  chan struct{}
	conn    net.Conn
	mu      sync.Mutex
}

func newBridge(addr string, onData, onClose js.Value) js.Value {
	b := &bridge{out: make(chan []byte, 1024), onData: onData, onClose: onClose, closed: make(chan struct{})}
	go func() {
		conn, err := net.Dial("tcp", addr)
		if err != nil {
			b.finish(err.Error())
			return
		}
		b.run(conn)
	}()
	return b.object()
}

// listenBridge serves addr inside the process and hands every accepted
// connection to onConn.
func listenBridge(addr string, onConn js.Value) error {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		return err
	}
	// listen() runs inside a JavaScript call, so it must not wait for the
	// event loop. Resolving a name does (Go reads /etc/hosts and
	// /etc/resolv.conf through the page's asynchronous file system), and
	// the tab would hang. The names the page listens on are fixed:
	// localhost and node-N, which /etc/hosts maps the same way (writeHosts).
	if net.ParseIP(host) == nil {
		switch {
		case host == "localhost":
			host = "127.0.0.1"
		case strings.HasPrefix(host, "node-"):
			k, err := strconv.Atoi(strings.TrimPrefix(host, "node-"))
			if err != nil || k <= 0 {
				return &net.AddrError{Err: "unknown node name", Addr: addr}
			}
			host = nodeIP(k)
		default:
			// Any other name: listen once the resolver has answered.
			go func() {
				if err := listenAddr(addr, onConn); err != nil {
					logf("listen %s: %v", addr, err)
				}
			}()
			return nil
		}
	}
	return listenAddr(net.JoinHostPort(host, port), onConn)
}

// listening holds the addresses listen() serves. A second listen on one of
// them is answered here: net.Listen on GOOS=js closes its half-made socket
// when the address is taken, and that close waits for the event loop, which
// a JavaScript call must not do.
var listening sync.Map

func listenAddr(addr string, onConn js.Value) error {
	if _, dup := listening.LoadOrStore(addr, true); dup {
		return &net.OpError{Op: "listen", Net: "tcp", Err: &net.AddrError{Err: "address already in use", Addr: addr}}
	}
	lis, err := net.Listen("tcp", addr)
	if err != nil {
		listening.Delete(addr)
		return err
	}
	go func() {
		for {
			conn, err := lis.Accept()
			if err != nil {
				return
			}
			b := &bridge{out: make(chan []byte, 1024), closed: make(chan struct{}), conn: conn}
			obj := b.object()
			started := false
			obj.Set("start", js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
				if !started {
					started = true
					b.onData, b.onClose = args[0], args[1]
					go b.run(conn)
				}
				return nil
			}))
			onConn.Invoke(obj)
		}
	}()
	return nil
}

func (b *bridge) object() js.Value {
	obj := js.Global().Get("Object").New()
	var funcs []js.Func
	set := func(name string, f js.Func) {
		funcs = append(funcs, f)
		obj.Set(name, f)
	}
	set("write", js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
		buf := make([]byte, args[0].Length())
		js.CopyBytesToGo(buf, args[0])
		select {
		case b.out <- buf:
		case <-b.closed:
		}
		return nil
	}))
	set("end", js.FuncOf(func(js.Value, []js.Value) interface{} {
		select {
		case b.out <- nil: // nil marks the end of the stream
		case <-b.closed:
		}
		return nil
	}))
	// close is the page's last call on this object: release the functions,
	// which otherwise keep the bridge and its buffers alive for good.
	set("close", js.FuncOf(func(js.Value, []js.Value) interface{} {
		b.finish("")
		for _, f := range funcs {
			f.Release()
		}
		return nil
	}))
	return obj
}

func (b *bridge) finish(reason string) {
	b.once.Do(func() {
		close(b.closed)
		b.mu.Lock()
		if b.conn != nil {
			b.conn.Close()
		}
		b.mu.Unlock()
		switch {
		case b.onClose.IsUndefined():
		case reason == "":
			b.onClose.Invoke()
		default:
			b.onClose.Invoke(reason)
		}
	})
}

func (b *bridge) run(conn net.Conn) {
	b.mu.Lock()
	b.conn = conn
	b.mu.Unlock()
	go func() {
		buf := make([]byte, 64*1024)
		for {
			n, err := conn.Read(buf)
			if n > 0 {
				chunk := js.Global().Get("Uint8Array").New(n)
				js.CopyBytesToJS(chunk, buf[:n])
				b.onData.Invoke(chunk)
			}
			if err != nil {
				b.finish("")
				return
			}
		}
	}()
	for {
		select {
		case data := <-b.out:
			if data == nil {
				if tc, ok := conn.(interface{ CloseWrite() error }); ok {
					_ = tc.CloseWrite()
				}
				continue
			}
			if _, err := conn.Write(data); err != nil {
				b.finish(err.Error())
				return
			}
		case <-b.closed:
			return
		}
	}
}
