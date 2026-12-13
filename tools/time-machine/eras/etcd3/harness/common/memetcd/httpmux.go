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

package memetcd

import (
	"bufio"
	"net"
	"net/http"
	"sync"
)

// The etcd client speaks gRPC (HTTP/2) to the client port, while
// kube-apiserver's component status check (kubectl get componentstatuses)
// sends a plain HTTP/1.1 GET /health there, as etcd answers both on one
// port. splitListener hands each accepted connection to the gRPC server or
// to a small HTTP/1.1 handler by its first bytes.

type splitListener struct {
	net.Listener
	conns chan net.Conn
	once  sync.Once
	done  chan struct{}
}

type peekedConn struct {
	net.Conn
	r *bufio.Reader
}

func (c *peekedConn) Read(b []byte) (int, error) { return c.r.Read(b) }

// split returns the listener for gRPC; HTTP/1.1 connections go to h.
func split(lis net.Listener, h http.Handler) net.Listener {
	grpcL := &splitListener{Listener: lis, conns: make(chan net.Conn), done: make(chan struct{})}
	httpL := &splitListener{Listener: lis, conns: make(chan net.Conn), done: make(chan struct{})}
	go func() {
		for {
			c, err := lis.Accept()
			if err != nil {
				grpcL.close()
				httpL.close()
				return
			}
			go func(c net.Conn) {
				r := bufio.NewReader(c)
				head, err := r.Peek(3)
				if err != nil {
					c.Close()
					return
				}
				pc := &peekedConn{Conn: c, r: r}
				target := grpcL
				if string(head) != "PRI" { // the HTTP/2 client preface
					target = httpL
				}
				select {
				case target.conns <- pc:
				case <-target.done:
					c.Close()
				}
			}(c)
		}
	}()
	go http.Serve(httpL, h) //nolint:errcheck // returns when the listener closes
	return grpcL
}

func (l *splitListener) close() { l.once.Do(func() { close(l.done) }) }

func (l *splitListener) Accept() (net.Conn, error) {
	select {
	case c := <-l.conns:
		return c, nil
	case <-l.done:
		return nil, net.ErrClosed
	}
}

func (l *splitListener) Close() error { l.close(); return nil }

// healthHandler answers like etcd's /health and /version.
func healthHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"health":"true","reason":""}`))
	})
	mux.HandleFunc("/version", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"etcdserver":"` + etcdVersion + `","etcdcluster":"3.0.0"}`))
	})
	return mux
}
