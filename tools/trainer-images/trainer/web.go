package main

import (
	"fmt"
	"net"
	"net/http"
	"os"
	"strings"
	"sync/atomic"
	"time"
)

// webMain is trainer/web. /etc/trainer-image sets:
//
//	port     the TCP port (80; 8080 for the 8080 tag)
//	tag      the image tag, printed in the start-up log
//	version  the version in the body of GET / (the tag unless set)
//	mode     normal | crash (2.0: exits with 1 after 3 s) |
//	         warmup (2.1: no answers for the first 40 s)
func webMain(im image) {
	port := im.get("port", "80")
	tag := im.get("tag", "1.0")
	version := im.get("version", tag)
	mode := im.get("mode", "normal")
	greeting := os.Getenv("GREETING")
	pod, _ := os.Hostname()

	switch mode {
	case "crash":
		fmt.Printf("starting version %s\n", tag)
		go func() {
			time.Sleep(3 * time.Second)
			fmt.Fprintln(os.Stderr, "panic: config not found")
			os.Exit(1)
		}()
	case "warmup":
		fmt.Println("loading cache (this takes 40s)")
	default:
		fmt.Printf("listening on :%s\n", port)
		fmt.Printf("version %s, greeting %q\n", tag, greeting)
	}

	var warm atomic.Bool
	warm.Store(mode != "warmup")
	if mode == "warmup" {
		go func() {
			time.Sleep(40 * time.Second)
			warm.Store(true)
		}()
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/healthz", "/ready":
			text(w, "ok")
		case "/":
			body := fmt.Sprintf("Hello from %s (%s), version %s", pod, localIP(r), version)
			if greeting != "" {
				body = greeting + "! " + body
			}
			text(w, body)
		default:
			http.NotFound(w, r)
		}
	})
	srv := &http.Server{
		Handler:           mux,
		ReadHeaderTimeout: 30 * time.Second,
		// While warming up the server accepts a connection and closes it
		// without an answer: curl reports (52) Empty reply from server.
		ConnState: func(c net.Conn, s http.ConnState) {
			if s == http.StateNew && !warm.Load() {
				c.Close()
			}
		},
	}
	ln, err := net.Listen("tcp", ":"+port)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := srv.Serve(ln); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func text(w http.ResponseWriter, body string) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	fmt.Fprintln(w, body)
}

// localIP is the address the request came in on: the pod's IP.
func localIP(r *http.Request) string {
	if a, ok := r.Context().Value(http.LocalAddrContextKey).(net.Addr); ok {
		if host, _, err := net.SplitHostPort(a.String()); err == nil {
			return strings.TrimPrefix(host, "::ffff:")
		}
	}
	return "unknown"
}
