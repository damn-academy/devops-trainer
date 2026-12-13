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
	"context"
	"net"
	"net/http"
	"runtime"
	"syscall/js"
)

func init() {
	// client-go uses http.DefaultTransport for plain-HTTP configs. On
	// GOOS=js that transport goes through the browser fetch API unless a
	// dialer is set; with one it uses Go's HTTP stack over the in-process
	// fake network, where the apiserver listens.
	http.DefaultTransport.(*http.Transport).DialContext = (&net.Dialer{}).DialContext
}

// The JavaScript API, installed as globalThis.kubeTM (the same for every
// era of the Time Machine) and, for era D, also as globalThis.kubeWasm with
// the method names of tools/kube-wasm (kubectl = cli):
//
//	version: string                       // 'v1.6'
//	tag: string                           // 'v1.6.0'
//	info(): {cli: 'kubectl', storage: 'etcd3', era: 'D', apiVersions: string[]}
//	        // apiVersions is filled once ready() resolved
//	start(opts?: {v?: number, controllers?: boolean, scheduler?: boolean,
//	              nodes?: string[], apiserverArgs?: string[],
//	              controllerManagerArgs?: string[], schedulerArgs?: string[]}): Promise<void>
//	ready(): Promise<{[phase: string]: number}>   // phase timings in ms
//	cli(args: string[], stdin?: string): Promise<{stdout, stderr, code}>
//	connect(addr, onData, onClose): {write, end, close}
//	listen(addr, onConn): string | null   // error
//	timings(): {[phase: string]: number}
//	memStats(): {heapAlloc, heapSys, sys, numGC, goroutines}
//
// nodes is accepted for the common API; nodes are emulated by the page and
// register themselves through the API. Addresses: 127.0.0.1:8080 plain HTTP
// as admin, 127.0.0.1:6443 TLS (CA in /etc/kubernetes/pki/ca.crt).
func main() {
	ctx := context.Background()
	cluster := NewCluster()
	api := js.Global().Get("Object").New()

	api.Set("version", tmVersion)
	api.Set("tag", tmTag)
	api.Set("info", js.FuncOf(func(js.Value, []js.Value) interface{} {
		versions := []interface{}{}
		for _, v := range cluster.APIVersions() {
			versions = append(versions, v)
		}
		return map[string]interface{}{"cli": "kubectl", "storage": "etcd3", "era": "D", "apiVersions": versions, "glue": tmGlue}
	}))

	api.Set("start", js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
		o := Options{PKIDir: "/etc/kubernetes/pki", Controllers: true, Scheduler: true}
		if len(args) > 0 && args[0].Type() == js.TypeObject {
			a := args[0]
			if v := a.Get("v"); v.Type() == js.TypeNumber {
				o.Verbosity = v.Int()
			}
			if v := a.Get("controllers"); v.Type() == js.TypeBoolean {
				o.Controllers = v.Bool()
			}
			if v := a.Get("scheduler"); v.Type() == js.TypeBoolean {
				o.Scheduler = v.Bool()
			}
			o.APIServerArgs = jsStrings(a.Get("apiserverArgs"))
			o.ControllerManagerArgs = jsStrings(a.Get("controllerManagerArgs"))
			o.SchedulerArgs = jsStrings(a.Get("schedulerArgs"))
		}
		return promise(func() (interface{}, error) { return nil, cluster.Start(ctx, o) })
	}))

	api.Set("ready", js.FuncOf(func(js.Value, []js.Value) interface{} {
		return promise(func() (interface{}, error) {
			if err := cluster.Ready(ctx); err != nil {
				return nil, err
			}
			return cluster.TimingsMillis(), nil
		})
	}))

	api.Set("timings", js.FuncOf(func(js.Value, []js.Value) interface{} {
		return cluster.TimingsMillis()
	}))

	api.Set("memStats", js.FuncOf(func(js.Value, []js.Value) interface{} {
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		return map[string]interface{}{"heapAlloc": float64(m.HeapAlloc), "heapSys": float64(m.HeapSys), "sys": float64(m.Sys), "numGC": int(m.NumGC), "goroutines": runtime.NumGoroutine()}
	}))

	cli := js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
		var argv []string
		if len(args) > 0 {
			for i := 0; i < args[0].Length(); i++ {
				argv = append(argv, args[0].Index(i).String())
			}
		}
		stdin := ""
		if len(args) > 1 && args[1].Type() == js.TypeString {
			stdin = args[1].String()
		}
		return promise(func() (interface{}, error) {
			out, errOut, code := CLI(cluster.Kubeconfig, argv, stdin)
			return map[string]interface{}{"stdout": out, "stderr": errOut, "code": code}, nil
		})
	})
	api.Set("cli", cli)
	api.Set("kubectl", cli)

	api.Set("connect", js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
		return newBridge(args[0].String(), args[1], args[2])
	}))

	api.Set("listen", js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
		if err := listenBridge(args[0].String(), args[1]); err != nil {
			return err.Error()
		}
		return nil
	}))

	js.Global().Set("kubeTM", api)
	js.Global().Set("kubeWasm", api)
	for _, name := range []string{"__kubeTMLoaded", "__kubeWasmLoaded"} {
		if cb := js.Global().Get(name); cb.Type() == js.TypeFunction {
			cb.Invoke()
		}
	}
	select {}
}

// jsStrings converts a JavaScript array of strings (or undefined) to Go.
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
func promise(fn func() (interface{}, error)) js.Value {
	return js.Global().Get("Promise").New(js.FuncOf(func(_ js.Value, args []js.Value) interface{} {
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
