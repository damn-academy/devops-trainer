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

// Command cozy-wasm runs the real cozystack-api (github.com/cozystack/cozystack,
// cmd/cozystack-api) built for GOOS=js. It is a second Go program in the tab
// beside kube.wasm (tools/kube-wasm): each has its own in-process fake
// network, and the page joins them with byte pipes (bridge_js.go, the same
// file as kube.wasm's). kube-apiserver's aggregator reaches cozystack-api at
// the Service address of cozy-system/cozystack-api, and cozystack-api reaches
// kube-apiserver at 127.0.0.1:8080, the plain listener of kube.wasm.
package main

import (
	"context"
	"crypto/tls"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"runtime"
	"sync"
	"syscall/js"
	"time"

	"github.com/cozystack/cozystack/pkg/cmd/server"
	"k8s.io/component-base/cli"
)

func init() {
	// As in kube.wasm: with a dialer set, net/http uses Go's HTTP stack over
	// the fake network instead of the browser fetch API.
	http.DefaultTransport.(*http.Transport).DialContext = (&net.Dialer{}).DialContext
}

const securePort = "127.0.0.1:443"

// The JavaScript API, installed as globalThis.cozyWasm:
//
//	writePKI(dir: string): Promise<void>   // front-proxy CA and client, serving cert
//	start(args: string[]): Promise<void>   // cozystack-api flags; resolves once it listens
//	ready(): Promise<{[phase]: ms}>        // /readyz of cozystack-api answers 200
//	exitCode(): number | null              // set if the server returned
//	connect(addr, onData, onClose) / listen(addr, onConn)   // as in kube.wasm
//	memStats(): {heapAlloc, heapSys, sys, numGC, goroutines}
func main() {
	api := js.Global().Get("Object").New()
	installHelm(api)
	var (
		mu      sync.Mutex
		t0      time.Time
		timings = map[string]any{}
		exit    = -1
	)
	mark := func(p string) {
		mu.Lock()
		timings[p] = time.Since(t0).Milliseconds()
		mu.Unlock()
	}

	api.Set("writePKI", js.FuncOf(func(_ js.Value, args []js.Value) any {
		dir := args[0].String()
		return promise(func() (any, error) { return nil, writePKI(dir) })
	}))

	api.Set("start", js.FuncOf(func(_ js.Value, args []js.Value) any {
		argv := jsStrings(args[0])
		return promise(func() (any, error) {
			t0 = time.Now()
			go func() {
				opts := server.NewCozyServerOptions(os.Stdout, os.Stderr)
				cmd := server.NewCommandStartCozyServer(context.Background(), opts)
				cmd.SetArgs(argv)
				code := cli.Run(cmd)
				mu.Lock()
				exit = code
				mu.Unlock()
				fmt.Fprintf(os.Stderr, "cozystack-api exited with code %d\n", code)
			}()
			return nil, nil
		})
	}))

	api.Set("ready", js.FuncOf(func(js.Value, []js.Value) any {
		return promise(func() (any, error) {
			c := &http.Client{Timeout: 5 * time.Second, Transport: &http.Transport{
				DialContext:     (&net.Dialer{}).DialContext,
				TLSClientConfig: &tls.Config{InsecureSkipVerify: true},
			}}
			var last string
			for {
				mu.Lock()
				code := exit
				mu.Unlock()
				if code >= 0 {
					return nil, fmt.Errorf("cozystack-api exited with code %d: %s", code, last)
				}
				resp, err := c.Get("https://" + securePort + "/readyz")
				if err == nil {
					body, _ := io.ReadAll(resp.Body)
					resp.Body.Close()
					if resp.StatusCode == http.StatusOK {
						mark("cozystack-api-ready")
						mu.Lock()
						out := map[string]any{}
						for k, v := range timings {
							out[k] = v
						}
						mu.Unlock()
						return out, nil
					}
					last = string(body)
				} else {
					last = err.Error()
				}
				time.Sleep(100 * time.Millisecond)
			}
		})
	}))

	api.Set("exitCode", js.FuncOf(func(js.Value, []js.Value) any {
		mu.Lock()
		defer mu.Unlock()
		if exit < 0 {
			return nil
		}
		return exit
	}))

	api.Set("connect", js.FuncOf(func(_ js.Value, args []js.Value) any {
		return newBridge(args[0].String(), args[1], args[2])
	}))

	api.Set("listen", js.FuncOf(func(_ js.Value, args []js.Value) any {
		if err := listenBridge(args[0].String(), args[1]); err != nil {
			return err.Error()
		}
		return nil
	}))

	api.Set("memStats", js.FuncOf(func(js.Value, []js.Value) any {
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		return map[string]any{"heapAlloc": float64(m.HeapAlloc), "heapSys": float64(m.HeapSys), "sys": float64(m.Sys), "numGC": int(m.NumGC), "goroutines": runtime.NumGoroutine()}
	}))

	js.Global().Set("cozyWasm", api)
	if cb := js.Global().Get("__cozyWasmLoaded"); cb.Type() == js.TypeFunction {
		cb.Invoke()
	}
	select {}
}

func jsStrings(v js.Value) []string {
	if v.Type() != js.TypeObject {
		return nil
	}
	out := make([]string, v.Length())
	for i := range out {
		out[i] = v.Index(i).String()
	}
	return out
}

// promise runs fn on a new goroutine (JS callbacks must not block) and
// settles a JavaScript Promise with its result.
func promise(fn func() (any, error)) js.Value {
	return js.Global().Get("Promise").New(js.FuncOf(func(_ js.Value, args []js.Value) any {
		resolve, reject := args[0], args[1]
		go func() {
			v, err := fn()
			if err != nil {
				reject.Invoke(js.Global().Get("Error").New(err.Error()))
				return
			}
			resolve.Invoke(v)
		}()
		return nil
	}))
}
