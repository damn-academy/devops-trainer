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

// Glue for v1.28 to v1.36: each component runs its own cobra command with
// the flags it defines, so the component-globals registry, feature gates and
// logging are set up exactly as in the binaries. jsfix.py makes the signal
// handler of k8s.io/apiserver return the same context on every call, which
// the binaries may set up only once per process. The apiserver has no
// insecure port: proxy.go serves plainAddr.

import (
	"context"
	"fmt"

	"github.com/spf13/cobra"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	schedapp "k8s.io/kubernetes/cmd/kube-scheduler/app"
)

const readyPath = "/readyz"

func runCommand(ctx context.Context, name string, cmd *cobra.Command, args []string, o *Options) {
	args = append(args, fmt.Sprintf("--v=%d", o.Verbosity))
	cmd.SetArgs(knownArgs(name, cmd.Flags(), args))
	cmd.SilenceUsage = true
	go func() {
		if err := cmd.ExecuteContext(ctx); err != nil {
			logf("%s exited: %v", name, err)
		}
	}()
}

func startAPIServer(ctx context.Context, o *Options) error {
	if err := servePlainProxy(o); err != nil {
		return err
	}
	args := append(apiserverArgs(o, false), "--authorization-mode=Node,RBAC", "--enable-bootstrap-token-auth=true")
	runCommand(ctx, "kube-apiserver", apiserverapp.NewAPIServerCommand(), append(args, o.APIServerArgs...), o)
	return nil
}

func startControllerManager(ctx context.Context, o *Options) error {
	runCommand(ctx, "kube-controller-manager", kcmapp.NewControllerManagerCommand(), append(controllerManagerArgs(o), o.ControllerManagerArgs...), o)
	return nil
}

func startScheduler(ctx context.Context, o *Options) error {
	runCommand(ctx, "kube-scheduler", schedapp.NewSchedulerCommand(), append(schedulerArgs(o), o.SchedulerArgs...), o)
	return nil
}
