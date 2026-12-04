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
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
	_ "unsafe" // go:linkname

	"github.com/spf13/cobra"
	"github.com/spf13/pflag"
	"k8s.io/cli-runtime/pkg/genericclioptions"
	"k8s.io/cli-runtime/pkg/genericiooptions"
	"k8s.io/client-go/rest"
	kubectlcmd "k8s.io/kubectl/pkg/cmd"
	cmdutil "k8s.io/kubectl/pkg/cmd/util"
)

// kubectlMu serialises invocations: kubectl keeps process-wide state
// (the fatal error handler, the default warning handler).
var kubectlMu sync.Mutex

type kubectlExit struct{ code int }

// cobra keeps every flag that has a completion function in a process-wide
// map, never cleared. A kubectl binary exits after one command; here every
// call built a new command tree, and the map kept all of them alive, with
// the factory and REST mapper their completion functions capture.
//
//go:linkname cobraFlagCompletions github.com/spf13/cobra.flagCompletionFunctions
var cobraFlagCompletions map[*pflag.Flag]cobra.CompletionFunc

//go:linkname cobraFlagCompletionMu github.com/spf13/cobra.flagCompletionMutex
var cobraFlagCompletionMu *sync.RWMutex

func forgetFlagCompletions() {
	cobraFlagCompletionMu.Lock()
	clear(cobraFlagCompletions)
	cobraFlagCompletionMu.Unlock()
}

// Kubectl runs one kubectl command line against the in-process apiserver.
func Kubectl(kubeconfig string, args []string, stdin string) (stdout, stderr string, code int) {
	kubectlMu.Lock()
	defer kubectlMu.Unlock()

	var out, errOut bytes.Buffer
	// kubectl's -v sets the process-wide klog verbosity, which the
	// apiserver and the controllers in this process share, and klog writes
	// to the process's stderr rather than to kubectl's streams. Take the flag
	// here and print kubectl's own request log the way klog prints it.
	args, verbosity := takeVerbosity(args)
	streams := genericiooptions.IOStreams{In: strings.NewReader(stdin), Out: &out, ErrOut: &errOut}
	// kubectl reads "-f -" from os.Stdin, not from its IOStreams: hand it the
	// input as a file instead.
	if stdin != "" {
		path, cleanup, err := stdinFile(stdin)
		if err != nil {
			return "", err.Error() + "\n", 1
		}
		defer cleanup()
		args = replaceStdinArg(args, path)
	}

	// kubectl reports fatal errors through os.Exit; turn that into a
	// panic carrying the exit code and recover it below.
	cmdutil.BehaviorOnFatal(func(msg string, c int) {
		if msg != "" {
			errOut.WriteString(msg)
			if !strings.HasSuffix(msg, "\n") {
				errOut.WriteString("\n")
			}
		}
		panic(kubectlExit{code: c})
	})
	defer cmdutil.DefaultBehaviorOnFatal()
	// kubectl installs its warning printer as the process-wide default,
	// which the controller-manager and scheduler clients share. Silence it
	// again afterwards, as those components do at start.
	defer rest.SetDefaultWarningHandler(rest.NoWarnings{})
	defer forgetFlagCompletions()

	func() {
		defer func() {
			if r := recover(); r != nil {
				if e, ok := r.(kubectlExit); ok {
					code = e.code
					return
				}
				fmt.Fprintf(&errOut, "kubectl panic: %v\n", r)
				code = 2
			}
		}()
		flags := genericclioptions.NewConfigFlags(true).
			WithDeprecatedPasswordFlag().
			WithDiscoveryBurst(300).
			WithDiscoveryQPS(50.0).
			WithWarningPrinter(streams)
		flags.KubeConfig = &kubeconfig
		if verbosity >= 6 {
			fmt.Fprintf(&errOut, "%s loader.go:405] Config loaded from file:  %s\n", klogHeader(time.Now()), kubeconfig)
			flags.WrapConfigFn = func(c *rest.Config) *rest.Config {
				c.Wrap(func(rt http.RoundTripper) http.RoundTripper { return &verboseRoundTripper{next: rt, out: &errOut} })
				return c
			}
		}
		cmd := kubectlcmd.NewKubectlCommand(kubectlcmd.KubectlOptions{
			Arguments:   append([]string{"kubectl"}, args...),
			ConfigFlags: flags,
			IOStreams:   streams,
		})
		cmd.SetArgs(args)
		cmd.SetIn(streams.In)
		cmd.SetOut(streams.Out)
		cmd.SetErr(streams.ErrOut)
		if err := cmd.Execute(); err != nil {
			cmdutil.CheckErr(err)
		}
	}()
	return out.String(), errOut.String(), code
}

func stdinFile(data string) (string, func(), error) {
	dir := filepath.Join(os.TempDir(), "kubectl-stdin")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return "", nil, err
	}
	f, err := os.CreateTemp(dir, "stdin-*.yaml")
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

// takeVerbosity removes -v / --v (as "-v=N" or "-v N") from args and returns
// the level asked for.
func takeVerbosity(args []string) ([]string, int) {
	out := make([]string, 0, len(args))
	level := 0
	for i := 0; i < len(args); i++ {
		a := args[i]
		if a == "--" {
			out = append(out, args[i:]...)
			break
		}
		name, val, hasVal := strings.Cut(a, "=")
		if name != "-v" && name != "--v" {
			out = append(out, a)
			continue
		}
		if !hasVal && i+1 < len(args) {
			val = args[i+1]
			i++
		}
		if n, err := strconv.Atoi(val); err == nil {
			level = n
		}
	}
	return out, level
}

// klogHeader is the prefix klog puts before an info line: severity, date,
// time and thread id.
func klogHeader(t time.Time) string {
	return fmt.Sprintf("I%02d%02d %02d:%02d:%02d.%06d   %5d", int(t.Month()), t.Day(), t.Hour(), t.Minute(), t.Second(), t.Nanosecond()/1000, os.Getpid())
}

// verboseRoundTripper prints a line for every response, as client-go's
// debugging round tripper does at -v=6.
type verboseRoundTripper struct {
	next http.RoundTripper
	out  io.Writer
}

// verboseMu serialises the lines of requests that discovery sends in parallel.
var verboseMu sync.Mutex

func (v *verboseRoundTripper) RoundTrip(req *http.Request) (*http.Response, error) {
	start := time.Now()
	resp, err := v.next.RoundTrip(req)
	status := ""
	if resp != nil {
		status = resp.Status
	}
	verboseMu.Lock()
	defer verboseMu.Unlock()
	fmt.Fprintf(v.out, "%s round_trippers.go:632] \"Response\" verb=%q url=%q status=%q milliseconds=%d\n", klogHeader(time.Now()), req.Method, req.URL.String(), status, time.Since(start).Milliseconds())
	return resp, err
}
