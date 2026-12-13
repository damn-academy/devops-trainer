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

// Glue for v1.16: the components are built from their options as their
// cobra commands do (Complete/Validate/Run, Config/Run), without the
// commands' signal handlers, which may be set up only once per process. The
// apiserver's insecure port (deprecated, still present) serves plainAddr.

import (
	"context"
	goflag "flag"
	"fmt"
	"io"
	"sync"

	"github.com/spf13/pflag"
	cliflag "k8s.io/component-base/cli/flag"
	"k8s.io/klog"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	apiserveroptions "k8s.io/kubernetes/cmd/kube-apiserver/app/options"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	kcmoptions "k8s.io/kubernetes/cmd/kube-controller-manager/app/options"
	schedapp "k8s.io/kubernetes/cmd/kube-scheduler/app"
	schedoptions "k8s.io/kubernetes/cmd/kube-scheduler/app/options"
	cmdutil "k8s.io/kubectl/pkg/cmd/util"
	kubectlcmd "k8s.io/kubernetes/pkg/kubectl/cmd"
)

const readyPath = "/readyz"

var klogFlags = goflag.NewFlagSet("klog", goflag.ContinueOnError)

func setVerbosity(v int) {
	klog.InitFlags(klogFlags)
	klogFlags.Set("logtostderr", "true")
	klogFlags.Set("v", fmt.Sprint(v))
	// kubectl -v (cli.go saves and restores the global "v" flag).
	if goflag.Lookup("v") == nil {
		goflag.CommandLine.Var(klogFlags.Lookup("v").Value, "v", "number for the log level verbosity")
	} else {
		goflag.Set("v", fmt.Sprint(v))
	}
}

func parseNamed(name string, nfs cliflag.NamedFlagSets, args []string) error {
	fs := pflag.NewFlagSet(name, pflag.ContinueOnError)
	for _, f := range nfs.FlagSets {
		fs.AddFlagSet(f)
	}
	return fs.Parse(args)
}

func startAPIServer(ctx context.Context, o *Options) error {
	s := apiserveroptions.NewServerRunOptions()
	args := []string{
		"--etcd-servers=http://" + etcdAddr,
		"--insecure-bind-address=127.0.0.1",
		"--insecure-port=8080",
		"--bind-address=127.0.0.1",
		"--secure-port=" + securePort,
		"--advertise-address=" + advertiseAddr,
		"--tls-cert-file=" + o.pki("apiserver.crt"),
		"--tls-private-key-file=" + o.pki("apiserver.key"),
		"--client-ca-file=" + o.pki("ca.crt"),
		"--service-account-issuer=https://kubernetes.default.svc.cluster.local",
		"--service-account-key-file=" + o.pki("sa.pub"),
		"--service-account-signing-key-file=" + o.pki("sa.key"),
		"--service-cluster-ip-range=" + serviceCIDR,
		"--token-auth-file=" + o.pki("tokens.csv"),
		"--authorization-mode=Node,RBAC",
		"--enable-bootstrap-token-auth=true",
		"--kubelet-preferred-address-types=InternalIP",
		"--kubelet-client-certificate=" + o.pki("apiserver-kubelet-client.crt"),
		"--kubelet-client-key=" + o.pki("apiserver-kubelet-client.key"),
		"--allow-privileged=true",
		"--profiling=false",
	}
	if err := parseNamed("kube-apiserver", s.Flags(), append(args, o.APIServerArgs...)); err != nil {
		return err
	}
	completed, err := apiserverapp.Complete(s)
	if err != nil {
		return err
	}
	if errs := completed.Validate(); len(errs) != 0 {
		return fmt.Errorf("%v", errs)
	}
	go func() {
		if err := apiserverapp.Run(completed, ctx.Done()); err != nil {
			logf("kube-apiserver exited: %v", err)
		}
	}()
	return nil
}

func startControllerManager(ctx context.Context, o *Options) error {
	s, err := kcmoptions.NewKubeControllerManagerOptions()
	if err != nil {
		return err
	}
	args := []string{
		"--kubeconfig=" + o.kubeconfig,
		"--leader-elect=false",
		"--secure-port=0",
		"--use-service-account-credentials=false",
		"--service-account-private-key-file=" + o.pki("sa.key"),
		"--root-ca-file=" + o.pki("ca.crt"),
		"--cluster-signing-cert-file=" + o.pki("ca.crt"),
		"--cluster-signing-key-file=" + o.pki("ca.key"),
		"--cluster-cidr=" + podCIDR,
		"--allocate-node-cidrs=true",
		"--service-cluster-ip-range=" + serviceCIDR,
	}
	nfs := s.Flags(kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err := parseNamed("kube-controller-manager", nfs, append(args, o.ControllerManagerArgs...)); err != nil {
		return err
	}
	c, err := s.Config(kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List())
	if err != nil {
		return err
	}
	go func() {
		if err := kcmapp.Run(c.Complete(), ctx.Done()); err != nil {
			logf("kube-controller-manager exited: %v", err)
		}
	}()
	return nil
}

func startScheduler(ctx context.Context, o *Options) error {
	opts, err := schedoptions.NewOptions()
	if err != nil {
		return err
	}
	args := []string{"--kubeconfig=" + o.kubeconfig, "--leader-elect=false", "--secure-port=0"}
	if err := parseNamed("kube-scheduler", opts.Flags(), append(args, o.SchedulerArgs...)); err != nil {
		return err
	}
	if errs := opts.Validate(); len(errs) > 0 {
		return fmt.Errorf("%v", errs)
	}
	c, err := opts.Config()
	if err != nil {
		return err
	}
	go func() {
		if err := schedapp.Run(c.Complete(), ctx.Done()); err != nil {
			logf("kube-scheduler exited: %v", err)
		}
	}()
	return nil
}

var kubectlFlagsOnce sync.Once

// runKubectl runs kubectl as cmd/kubectl of v1.16 does; fatal errors come
// back as a cliExit panic.
func runKubectl(args []string, in io.Reader, out, errOut io.Writer) int {
	kubectlFlagsOnce.Do(func() {
		pflag.CommandLine.SetNormalizeFunc(cliflag.WordSepNormalizeFunc)
		pflag.CommandLine.AddGoFlagSet(goflag.CommandLine)
	})
	cmdutil.BehaviorOnFatal(func(msg string, code int) {
		if msg != "" {
			io.WriteString(errOut, msg)
			if msg[len(msg)-1] != '\n' {
				io.WriteString(errOut, "\n")
			}
		}
		panic(cliExit{code: code})
	})
	defer cmdutil.DefaultBehaviorOnFatal()
	cmd := kubectlcmd.NewKubectlCommand(in, out, errOut)
	cmd.SetArgs(args)
	cmd.SetOutput(errOut)
	if err := cmd.Execute(); err != nil {
		return 1
	}
	return 0
}
