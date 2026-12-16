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

// Glue for v1.7 and v1.8: the components are constructed from their option structs
// and run with app.Run, as cmd/hyperkube of the same tree does. The
// apiserver's insecure port serves plainAddr.

import (
	"context"

	"github.com/spf13/pflag"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	apiserveroptions "k8s.io/kubernetes/cmd/kube-apiserver/app/options"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	kcmoptions "k8s.io/kubernetes/cmd/kube-controller-manager/app/options"
	schedapp "k8s.io/kubernetes/plugin/cmd/kube-scheduler/app"
	schedoptions "k8s.io/kubernetes/plugin/cmd/kube-scheduler/app/options"
)

const readyPath = "/healthz"

func startAPIServer(ctx context.Context, o *Options) error {
	s := apiserveroptions.NewServerRunOptions()
	fs := pflag.NewFlagSet("kube-apiserver", pflag.ContinueOnError)
	s.AddFlags(fs)
	args := append(apiserverArgs(o, true),
		"--authorization-mode=Node,RBAC",
		// The admission plugins the documentation of these releases recommends.
		"--admission-control=NamespaceLifecycle,LimitRanger,ServiceAccount,DefaultStorageClass,DefaultTolerationSeconds,NodeRestriction,ResourceQuota",
		"--experimental-bootstrap-token-auth=true", "--enable-bootstrap-token-auth=true")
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
	s := kcmoptions.NewCMServer()
	fs := pflag.NewFlagSet("kube-controller-manager", pflag.ContinueOnError)
	s.AddFlags(fs, kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err := parseFlags("kube-controller-manager", fs, append(controllerManagerArgs(o), o.ControllerManagerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := kcmapp.Run(s); err != nil {
			componentExited("kube-controller-manager", err)
		}
	}()
	return nil
}

func startScheduler(ctx context.Context, o *Options) error {
	s := schedoptions.NewSchedulerServer()
	fs := pflag.NewFlagSet("kube-scheduler", pflag.ContinueOnError)
	s.AddFlags(fs)
	if err := parseFlags("kube-scheduler", fs, append(schedulerArgs(o), o.SchedulerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := schedapp.Run(s); err != nil {
			componentExited("kube-scheduler", err)
		}
	}()
	return nil
}
