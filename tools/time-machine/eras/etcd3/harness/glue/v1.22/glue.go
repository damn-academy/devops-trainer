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

// Glue for v1.22, as v1.20 plus the scheduler options Complete: the components are built from their options as their
// cobra commands do (Complete/Validate/Run, Config/Run), without the
// commands' signal handlers, which may be set up only once per process. The
// apiserver has no insecure port any more: proxy.go serves plainAddr.

import (
	"context"
	"fmt"

	"github.com/spf13/pflag"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	apiserveroptions "k8s.io/kubernetes/cmd/kube-apiserver/app/options"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	kcmoptions "k8s.io/kubernetes/cmd/kube-controller-manager/app/options"
	schedapp "k8s.io/kubernetes/cmd/kube-scheduler/app"
	schedoptions "k8s.io/kubernetes/cmd/kube-scheduler/app/options"
)

const readyPath = "/readyz"

func startAPIServer(ctx context.Context, o *Options) error {
	s := apiserveroptions.NewServerRunOptions()
	fs := pflag.NewFlagSet("kube-apiserver", pflag.ContinueOnError)
	for _, f := range s.Flags().FlagSets {
		fs.AddFlagSet(f)
	}
	args := append(apiserverArgs(o, false), "--authorization-mode=Node,RBAC", "--enable-bootstrap-token-auth=true")
	if err := parseFlags("kube-apiserver", fs, append(args, o.APIServerArgs...)); err != nil {
		return err
	}
	completed, err := apiserverapp.Complete(s)
	if err != nil {
		return err
	}
	if errs := completed.Validate(); len(errs) != 0 {
		return fmt.Errorf("%v", errs)
	}
	if err := servePlainProxy(o); err != nil {
		return err
	}
	go func() {
		if err := apiserverapp.Run(completed, ctx.Done()); err != nil {
			componentExited("kube-apiserver", err)
		}
	}()
	return nil
}

func startControllerManager(ctx context.Context, o *Options) error {
	s, err := kcmoptions.NewKubeControllerManagerOptions()
	if err != nil {
		return err
	}
	fs := pflag.NewFlagSet("kube-controller-manager", pflag.ContinueOnError)
	for _, f := range s.Flags(kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List()).FlagSets {
		fs.AddFlagSet(f)
	}
	if err := parseFlags("kube-controller-manager", fs, append(controllerManagerArgs(o), o.ControllerManagerArgs...)); err != nil {
		return err
	}
	c, err := s.Config(kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err != nil {
		return err
	}
	go func() {
		if err := kcmapp.Run(c.Complete(), ctx.Done()); err != nil {
			componentExited("kube-controller-manager", err)
		}
	}()
	return nil
}

func startScheduler(ctx context.Context, o *Options) error {
	opts, err := schedoptions.NewOptions()
	if err != nil {
		return err
	}
	fs := pflag.NewFlagSet("kube-scheduler", pflag.ContinueOnError)
	nfs := opts.Flags()
	for _, f := range nfs.FlagSets {
		fs.AddFlagSet(f)
	}
	if err := parseFlags("kube-scheduler", fs, append(schedulerArgs(o), o.SchedulerArgs...)); err != nil {
		return err
	}
	// v1.22 fills the component configuration from the flags in Complete,
	// which the command calls before Setup.
	if err := opts.Complete(&nfs); err != nil {
		return err
	}
	cc, sched, err := schedapp.Setup(ctx, opts)
	if err != nil {
		return err
	}
	go func() {
		if err := schedapp.Run(ctx, cc, sched); err != nil {
			componentExited("kube-scheduler", err)
		}
	}()
	return nil
}
