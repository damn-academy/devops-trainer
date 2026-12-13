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

// kubectl for v1.23 to v1.36 (KubectlOptions); build.sh picks this file (versions.tsv, column kubectl).

import (
	goflag "flag"
	"io"
	"os"
	"sync"
	"sync/atomic"

	"github.com/spf13/pflag"
	"k8s.io/cli-runtime/pkg/genericclioptions"
	kubectlcmd "k8s.io/kubectl/pkg/cmd"
	cmdutil "k8s.io/kubectl/pkg/cmd/util"
)

var kubectlFlagsOnce sync.Once

// runKubectl runs one kubectl command line as cmd/kubectl of these releases
// does; fatal errors come back as a cliExit panic.
func runKubectl(args []string, in io.Reader, out, errOut io.Writer) int {
	// cmd/kubectl adds the global Go flags (the log level -v) to kubectl's.
	kubectlFlagsOnce.Do(func() { pflag.CommandLine.AddGoFlagSet(goflag.CommandLine) })
	// The handler is global: a component of the same tree (the v1.9
	// scheduler uses kubectl's CheckErr) may call it during this command.
	// os.Exit tells the two apart (exit.go).
	cmdutil.BehaviorOnFatal(func(msg string, code int) {
		w := errOut
		if atomic.LoadInt64(&cliGoroutine) != goid() {
			w = os.Stderr
		}
		if msg != "" {
			io.WriteString(w, msg)
			if msg[len(msg)-1] != '\n' {
				io.WriteString(w, "\n")
			}
		}
		os.Exit(code)
	})
	defer cmdutil.DefaultBehaviorOnFatal()
	cmd := kubectlcmd.NewKubectlCommand(kubectlcmd.KubectlOptions{
		Arguments:   append([]string{"kubectl"}, args...),
		ConfigFlags: genericclioptions.NewConfigFlags(true).WithDeprecatedPasswordFlag(),
		IOStreams:   genericclioptions.IOStreams{In: in, Out: out, ErrOut: errOut},
	})
	cmd.SetArgs(args)
	cmd.SetOutput(errOut)
	if err := cmd.Execute(); err != nil {
		return 1
	}
	return 0
}
