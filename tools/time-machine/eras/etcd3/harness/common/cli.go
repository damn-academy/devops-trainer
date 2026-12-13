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
	"flag"
	"fmt"
	"io/ioutil"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
)

// cliMu serialises CLI calls: kubectl keeps process-wide state (the fatal
// error handler, global flags, the KUBECONFIG variable).
var cliMu sync.Mutex

// CLI runs one kubectl command line against the in-process apiserver.
// args may start with "kubectl".
func CLI(kubeconfig string, args []string, stdin string) (stdout, stderr string, code int) {
	cliMu.Lock()
	defer cliMu.Unlock()
	if len(args) > 0 && args[0] == "kubectl" {
		args = args[1:]
	}
	var out, errOut bytes.Buffer
	os.Setenv("KUBECONFIG", kubeconfig)
	// kubectl reads "-f -" from os.Stdin rather than from its streams in
	// most releases: hand the input over as a file.
	if stdin != "" {
		path, cleanup, err := stdinFile(stdin)
		if err != nil {
			return "", err.Error() + "\n", 1
		}
		defer cleanup()
		args = replaceStdinArg(args, path)
	}
	// -v sets the process-wide log verbosity that every component shares;
	// put it back afterwards.
	if v := flag.Lookup("v"); v != nil {
		saved := v.Value.String()
		defer v.Value.Set(saved)
	}
	atomic.StoreInt64(&cliGoroutine, goid())
	defer atomic.StoreInt64(&cliGoroutine, 0)
	func() {
		defer func() {
			if r := recover(); r != nil {
				if e, ok := r.(cliExit); ok {
					code = e.code
					return
				}
				fmt.Fprintf(&errOut, "kubectl panic: %v\n", r)
				code = 2
			}
		}()
		code = runKubectl(args, strings.NewReader(stdin), &out, &errOut)
	}()
	return out.String(), errOut.String(), code
}

func stdinFile(data string) (string, func(), error) {
	dir := filepath.Join(os.TempDir(), "kubectl-stdin")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return "", nil, err
	}
	f, err := ioutil.TempFile(dir, "stdin-*.yaml")
	if err != nil {
		return "", nil, err
	}
	defer f.Close()
	if _, err := f.WriteString(data); err != nil {
		return "", nil, err
	}
	return f.Name(), func() { _ = os.Remove(f.Name()) }, nil
}

// replaceStdinArg points -f - / --filename=- at path.
func replaceStdinArg(args []string, path string) []string {
	out := make([]string, 0, len(args))
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case (a == "-f" || a == "--filename") && i+1 < len(args) && args[i+1] == "-":
			out = append(out, a, path)
			i++
		case a == "-f=-" || a == "--filename=-":
			out = append(out, "--filename="+path)
		default:
			out = append(out, a)
		}
	}
	return out
}
