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
	goflag "flag"
	"fmt"
	"io/ioutil"
	"os"
	"path/filepath"
	"sync"
	"sync/atomic"
)

// cliMu serialises CLI calls: the CLIs of the time keep process-wide state
// (package-level flags, os.Args, the fatal handlers of glog).
var cliMu sync.Mutex

// The output of the running CLI call. The CLIs of 2014 and 2015 print to
// os.Stdout and os.Stderr directly (and through glog), so the build overlay
// gives os.(*File).Write a hook (os.TMWriteHook, overlay.py) that routes the
// writes of the CLI goroutine here.
var (
	cliOut, cliErr bytes.Buffer
	cliOutMu       sync.Mutex
)

// tmVerbose lets components' informational log lines through.
var tmVerbose bool

func init() {
	os.TMWriteHook = func(stderr bool, b []byte) (int, bool) {
		if g := atomic.LoadInt64(&cliGoroutine); g != 0 && g == goid() {
			cliOutMu.Lock()
			defer cliOutMu.Unlock()
			if stderr {
				cliErr.Write(b)
			} else {
				cliOut.Write(b)
			}
			return len(b), true
		}
		// Components log through glog to stderr. Informational lines
		// (I0102 15:04:05...) are dropped unless start({v}) asked for them.
		if stderr && !tmVerbose && len(b) > 5 && b[0] == 'I' && b[1] >= '0' && b[1] <= '9' && b[4] >= '0' && b[4] <= '9' {
			return len(b), true
		}
		return 0, false
	}
}

// CLI runs one command line of tool ("kubectl" or "kubecfg") against the
// in-process apiserver. args may start with the tool's name.
func CLI(tool string, args []string, stdin string) (stdout, stderr string, code int) {
	cliMu.Lock()
	defer cliMu.Unlock()
	run := tmCLIs[tool]
	if run == nil {
		if tool == "" {
			for _, name := range []string{"kubectl", "kubecfg"} {
				if tmCLIs[name] != nil {
					tool, run = name, tmCLIs[name]
					break
				}
			}
		}
		if run == nil {
			return "", fmt.Sprintf("%s: this release (%s) has no %s\n", tool, tmTag, tool), 127
		}
	}
	if len(args) > 0 && args[0] == tool {
		args = args[1:]
	}
	if stdin != "" {
		path, cleanup, err := stdinFile(stdin)
		if err != nil {
			return "", err.Error() + "\n", 1
		}
		defer cleanup()
		args = replaceStdinArg(args, path)
	}
	// -v changes the process-wide glog verbosity; put it back afterwards.
	if v := goflag.CommandLine.Lookup("v"); v != nil {
		saved := v.Value.String()
		defer v.Value.Set(saved)
	}
	savedArgs := os.Args
	defer func() { os.Args = savedArgs }()

	cliOutMu.Lock()
	cliOut.Reset()
	cliErr.Reset()
	cliOutMu.Unlock()
	atomic.StoreInt64(&cliGoroutine, goid())
	func() {
		defer func() {
			if r := recover(); r != nil {
				if e, ok := r.(cliExit); ok {
					code = e.code
					return
				}
				cliOutMu.Lock()
				fmt.Fprintf(&cliErr, "%s panic: %v\n", tool, r)
				cliOutMu.Unlock()
				code = 2
			}
		}()
		run(args)
	}()
	atomic.StoreInt64(&cliGoroutine, 0)
	cliOutMu.Lock()
	defer cliOutMu.Unlock()
	return cliOut.String(), cliErr.String(), code
}

func stdinFile(data string) (string, func(), error) {
	dir := filepath.Join(os.TempDir(), "cli-stdin")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return "", nil, err
	}
	f, err := ioutil.TempFile(dir, "stdin-*.json")
	if err != nil {
		return "", nil, err
	}
	defer f.Close()
	if _, err := f.WriteString(data); err != nil {
		return "", nil, err
	}
	return f.Name(), func() { _ = os.Remove(f.Name()) }, nil
}

// replaceStdinArg points "-f -" (kubectl) and "-c -" (kubecfg) at path.
func replaceStdinArg(args []string, path string) []string {
	out := make([]string, 0, len(args))
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case (a == "-f" || a == "--filename" || a == "-c") && i+1 < len(args) && args[i+1] == "-":
			out = append(out, a, path)
			i++
		case a == "-f=-" || a == "--filename=-" || a == "-c=-":
			out = append(out, a[:len(a)-1]+path)
		default:
			out = append(out, a)
		}
	}
	return out
}
