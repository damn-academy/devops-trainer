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
	"strings"

	"github.com/spf13/pflag"
)

// knownArgs drops the flags fs does not define, so that one list of flags
// serves releases that added, renamed or removed some of them. Each dropped
// flag is logged.
func knownArgs(component string, fs *pflag.FlagSet, args []string) []string {
	out := make([]string, 0, len(args))
	for _, a := range args {
		name := strings.TrimLeft(a, "-")
		if i := strings.IndexByte(name, '='); i >= 0 {
			name = name[:i]
		}
		if fs.Lookup(name) == nil {
			logf("%s has no flag --%s; left out", component, name)
			continue
		}
		out = append(out, a)
	}
	return out
}

// apiserverArgs are the kube-apiserver flags of every release; knownArgs
// keeps those the release has. insecure selects the insecure port (up to
// v1.19) for plainAddr.
func apiserverArgs(o *Options, insecure bool) []string {
	args := []string{
		"--etcd-servers=http://" + etcdAddr,
		"--storage-backend=etcd3",
		"--bind-address=127.0.0.1",
		"--secure-port=" + securePort,
		"--advertise-address=" + advertiseAddr,
		"--tls-cert-file=" + o.pki("apiserver.crt"),
		"--tls-private-key-file=" + o.pki("apiserver.key"),
		"--client-ca-file=" + o.pki("ca.crt"),
		"--service-account-issuer=https://kubernetes.default.svc.cluster.local",
		"--service-account-key-file=" + o.pki("sa.pub"),
		"--service-account-signing-key-file=" + o.pki("sa.key"),
		// TokenRequest wants an audience with an issuer: the flag is
		// --service-account-api-audiences in v1.12, --api-audiences later.
		"--service-account-api-audiences=https://kubernetes.default.svc.cluster.local",
		"--api-audiences=https://kubernetes.default.svc.cluster.local",
		"--service-cluster-ip-range=" + serviceCIDR,
		"--token-auth-file=" + o.pki("tokens.csv"),
		"--kubelet-preferred-address-types=InternalIP",
		"--kubelet-client-certificate=" + o.pki("apiserver-kubelet-client.crt"),
		"--kubelet-client-key=" + o.pki("apiserver-kubelet-client.key"),
		"--allow-privileged=true",
		"--profiling=false",
		// As in tools/kube-wasm: one tab, one user; priority and fairness
		// only costs time here.
		"--enable-priority-and-fairness=false",
	}
	if insecure {
		args = append(args, "--insecure-bind-address=127.0.0.1", "--insecure-port=8080")
	}
	return args
}

// controllerManagerArgs are the kube-controller-manager flags of every release.
func controllerManagerArgs(o *Options) []string {
	return []string{
		"--kubeconfig=" + o.kubeconfig,
		"--leader-elect=false",
		// No serving certificate to generate (RSA keys are slow in wasm).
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
}

// schedulerArgs are the kube-scheduler flags of every release.
func schedulerArgs(o *Options) []string {
	return []string{"--kubeconfig=" + o.kubeconfig, "--leader-elect=false", "--secure-port=0"}
}

func parseFlags(component string, fs *pflag.FlagSet, args []string) error {
	return fs.Parse(knownArgs(component, fs, args))
}

// withoutFlags drops the flags named in names from args.
func withoutFlags(args []string, names ...string) []string {
	drop := make(map[string]bool, len(names))
	for _, n := range names {
		drop[n] = true
	}
	out := make([]string, 0, len(args))
	for _, a := range args {
		name := strings.TrimLeft(a, "-")
		if i := strings.IndexByte(name, '='); i >= 0 {
			name = name[:i]
		}
		if !drop[name] {
			out = append(out, a)
		}
	}
	return out
}

// tokenRequestFlags configure the TokenRequest API. Before v1.12 it is an
// alpha feature, off by default, and kube-apiserver refuses to start when
// they are given without it, so those releases start without them, as their
// clusters did.
var tokenRequestFlags = []string{
	"service-account-signing-key-file", "service-account-issuer",
	"service-account-api-audiences", "api-audiences",
}
