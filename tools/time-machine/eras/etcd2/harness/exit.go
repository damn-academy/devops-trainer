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
	"bytes"
	"os"
	"runtime"
	"strconv"
	"sync/atomic"
)

// cliExit is the panic value that carries a CLI's exit code out of os.Exit.
type cliExit struct{ code int }

// cliGoroutine is the id of the goroutine running a CLI command (0: none).
var cliGoroutine int64

// componentExits counts os.Exit calls from components (not the CLI).
var componentExits int64

func init() {
	// os.TMExitHook is added to the standard library by the build overlay
	// (overlay.py): os.Exit calls it first. In one process an os.Exit from
	// kubectl or from a component's fatal log would end every component and
	// the page's runtime with it.
	os.TMExitHook = func(code int) {
		if g := atomic.LoadInt64(&cliGoroutine); g != 0 && g == goid() {
			panic(cliExit{code: code})
		}
		atomic.AddInt64(&componentExits, 1)
		logf("a component called os.Exit(%d); only its goroutine stops", code)
		runtime.Goexit()
	}
}

// goid returns the id of the calling goroutine.
func goid() int64 {
	var buf [64]byte
	b := buf[:runtime.Stack(buf[:], false)]
	b = bytes.TrimPrefix(b, []byte("goroutine "))
	if i := bytes.IndexByte(b, ' '); i > 0 {
		b = b[:i]
	}
	n, _ := strconv.ParseInt(string(b), 10, 64)
	return n
}
