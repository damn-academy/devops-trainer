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

// Glue for v1.6: the components are constructed from their option structs
// and run with app.Run, as cmd/hyperkube of the same tree does. The
// apiserver's insecure port serves plainAddr.

import (
	"context"
	goflag "flag"
	"fmt"
	"io"

	"github.com/spf13/pflag"

	apiserverapp "k8s.io/kubernetes/cmd/kube-apiserver/app"
	apiserveroptions "k8s.io/kubernetes/cmd/kube-apiserver/app/options"
	kcmapp "k8s.io/kubernetes/cmd/kube-controller-manager/app"
	kcmoptions "k8s.io/kubernetes/cmd/kube-controller-manager/app/options"
	kubectlcmd "k8s.io/kubernetes/pkg/kubectl/cmd"
	cmdutil "k8s.io/kubernetes/pkg/kubectl/cmd/util"
	schedapp "k8s.io/kubernetes/plugin/cmd/kube-scheduler/app"
	schedoptions "k8s.io/kubernetes/plugin/cmd/kube-scheduler/app/options"
)

const readyPath = "/healthz"

func setVerbosity(v int) {
	goflag.Set("logtostderr", "true")
	goflag.Set("v", fmt.Sprint(v))
}

func parse(name string, add func(*pflag.FlagSet), args []string) error {
	fs := pflag.NewFlagSet(name, pflag.ContinueOnError)
	add(fs)
	return fs.Parse(args)
}

func startAPIServer(ctx context.Context, o *Options) error {
	s := apiserveroptions.NewServerRunOptions()
	args := []string{
		"--etcd-servers=http://" + etcdAddr,
		"--storage-backend=etcd3",
		"--insecure-bind-address=127.0.0.1",
		"--insecure-port=8080",
		"--bind-address=127.0.0.1",
		"--secure-port=" + securePort,
		"--advertise-address=" + advertiseAddr,
		"--tls-cert-file=" + o.pki("apiserver.crt"),
		"--tls-private-key-file=" + o.pki("apiserver.key"),
		"--client-ca-file=" + o.pki("ca.crt"),
		"--service-account-key-file=" + o.pki("sa.pub"),
		"--service-cluster-ip-range=" + serviceCIDR,
		"--token-auth-file=" + o.pki("tokens.csv"),
		"--authorization-mode=RBAC",
		// The admission plugins the v1.6 documentation recommends.
		"--admission-control=NamespaceLifecycle,LimitRanger,ServiceAccount,DefaultStorageClass,ResourceQuota,DefaultTolerationSeconds",
		"--kubelet-preferred-address-types=InternalIP",
		"--kubelet-client-certificate=" + o.pki("apiserver-kubelet-client.crt"),
		"--kubelet-client-key=" + o.pki("apiserver-kubelet-client.key"),
		"--allow-privileged=true",
		"--profiling=false",
	}
	if err := parse("kube-apiserver", s.AddFlags, append(args, o.APIServerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := apiserverapp.Run(s); err != nil {
			logf("kube-apiserver exited: %v", err)
		}
	}()
	return nil
}

func startControllerManager(ctx context.Context, o *Options) error {
	s := kcmoptions.NewCMServer()
	args := []string{
		"--kubeconfig=" + o.kubeconfig,
		"--leader-elect=false",
		"--use-service-account-credentials=false",
		"--service-account-private-key-file=" + o.pki("sa.key"),
		"--root-ca-file=" + o.pki("ca.crt"),
		"--cluster-signing-cert-file=" + o.pki("ca.crt"),
		"--cluster-signing-key-file=" + o.pki("ca.key"),
		"--cluster-cidr=" + podCIDR,
		"--allocate-node-cidrs=true",
		"--service-cluster-ip-range=" + serviceCIDR,
	}
	add := func(fs *pflag.FlagSet) { s.AddFlags(fs, kcmapp.KnownControllers(), kcmapp.ControllersDisabledByDefault.List()) }
	if err := parse("kube-controller-manager", add, append(args, o.ControllerManagerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := kcmapp.Run(s); err != nil {
			logf("kube-controller-manager exited: %v", err)
		}
	}()
	return nil
}

func startScheduler(ctx context.Context, o *Options) error {
	s := schedoptions.NewSchedulerServer()
	args := []string{"--kubeconfig=" + o.kubeconfig, "--leader-elect=false"}
	if err := parse("kube-scheduler", s.AddFlags, append(args, o.SchedulerArgs...)); err != nil {
		return err
	}
	go func() {
		if err := schedapp.Run(s); err != nil {
			logf("kube-scheduler exited: %v", err)
		}
	}()
	return nil
}

// runKubectl runs kubectl as cmd/kubectl of v1.6 does; fatal errors come
// back as a cliExit panic.
func runKubectl(args []string, in io.Reader, out, errOut io.Writer) int {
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
	cmd := kubectlcmd.NewKubectlCommand(cmdutil.NewFactory(nil), in, out, errOut)
	cmd.SetArgs(args)
	cmd.SetOutput(errOut)
	if err := cmd.Execute(); err != nil {
		return 1
	}
	return 0
}
