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

// Glue for v1.10: the apiserver from its option struct and app.Run, the
// controller-manager from its options, Config and Run, the scheduler
// through its command. The
// apiserver's insecure port serves plainAddr.

import (
	"context"

	"github.com/spf13/pflag"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	apiserveroptions "k8s.io/kubernetes/cmd/kube-apiserver/app/options"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	kcmoptions "k8s.io/kubernetes/cmd/kube-controller-manager/app/options"
	schedapp "k8s.io/kubernetes/cmd/kube-scheduler/app"
)

const readyPath = "/healthz"

func startAPIServer(ctx context.Context, o *Options) error {
	s := apiserveroptions.NewServerRunOptions()
	fs := pflag.NewFlagSet("kube-apiserver", pflag.ContinueOnError)
	s.AddFlags(fs)
	args := append(withoutFlags(apiserverArgs(o, true), tokenRequestFlags...),
		// The default admission plugins of v1.10 on are the recommended set.
		"--authorization-mode=Node,RBAC", "--enable-bootstrap-token-auth=true")
	if err := parseFlags("kube-apiserver", fs, append(args, o.APIServerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := apiserverapp.Run(s, ctx.Done()); err != nil {
			componentExited("kube-apiserver", err)
		}
	}()
	return nil
}

func startControllerManager(ctx context.Context, o *Options) error {
	s := kcmoptions.NewKubeControllerManagerOptions()
	fs := pflag.NewFlagSet("kube-controller-manager", pflag.ContinueOnError)
	s.AddFlags(fs, kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err := parseFlags("kube-controller-manager", fs, append(controllerManagerArgs(o), o.ControllerManagerArgs...)); err != nil {
		return err
	}
	c, err := s.Config(kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err != nil {
		return err
	}
	go func() {
		if err := kcmapp.Run(c.Complete()); err != nil {
			componentExited("kube-controller-manager", err)
		}
	}()
	return nil
}

// The v1.10 scheduler has no exported constructor besides its command; the
// command's Run blocks in Options.Run.
func startScheduler(ctx context.Context, o *Options) error {
	cmd := schedapp.NewSchedulerCommand()
	cmd.SetArgs(knownArgs("kube-scheduler", cmd.Flags(), append(schedulerArgs(o), o.SchedulerArgs...)))
	go func() {
		if err := cmd.Execute(); err != nil {
			componentExited("kube-scheduler", err)
		}
	}()
	return nil
}
