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

// Command tm-runtime runs an in-memory etcd v3 and the real kube-apiserver,
// kube-controller-manager, kube-scheduler and kubectl of one Kubernetes
// release in one process. Built with GOOS=js it exposes the Time Machine
// JavaScript API (main_js.go); built natively it is a test driver
// (main_other.go).
//
// The code in this directory is shared by every release of era D (v1.6 to
// v1.36). What differs between releases - how each component is
// constructed from its options and how kubectl is invoked - lives in one
// glue.go per group of releases (../glue/<group>/), which build.sh copies
// next to these files.
//
// All components talk over TCP addresses on 127.0.0.1. Under GOOS=js these
// connections stay inside the process: Go's js/wasm port implements
// net.Listen and net.Dial with an in-memory fake network.
package main

import (
	"context"
	"fmt"
	"io/ioutil"
	"net"
	"net/http"
	"os"
	"sync"
	"time"

	"k8s.io/kubernetes/cmd/tm-runtime/memetcd"
)

const (
	etcdAddr = "127.0.0.1:2379"
	// securePort is the apiserver's TLS port.
	securePort = "6443"
	// plainAddr serves the API without TLS and without authentication, as
	// the admin user: the apiserver's own insecure port up to v1.19, a
	// proxy to the TLS port from v1.20 on (proxy.go). kubectl, the
	// controller-manager, the scheduler and the page's emulated nodes use it.
	plainAddr = "127.0.0.1:8080"
	// advertiseAddr is the lab host's address on the page's emulated
	// network; a node there reaches the apiserver at advertiseAddr:6443.
	advertiseAddr = "10.0.0.1"

	podCIDR     = "10.244.0.0/16"
	serviceCIDR = "10.96.0.0/12"
)

// Set by build.sh with -ldflags -X.
var (
	tmVersion = "v0.0"   // minor version, e.g. v1.6
	tmTag     = "v0.0.0" // the Kubernetes tag that was built
	tmGlue    = ""       // the glue group
)

// Options select what Start runs.
type Options struct {
	PKIDir      string
	Verbosity   int
	Controllers bool
	Scheduler   bool
	// Extra flags appended to each component's flags.
	APIServerArgs         []string
	ControllerManagerArgs []string
	SchedulerArgs         []string

	kubeconfig string
	token      string
}

func (o *Options) pki(f string) string { return o.PKIDir + "/" + f }

// Cluster is one in-process control plane.
type Cluster struct {
	mu      sync.Mutex
	started bool
	ready   chan struct{}
	err     error
	opts    Options
	store   *memetcd.Store
	// Kubeconfig is the admin kubeconfig written at start.
	Kubeconfig string
	Timings    map[string]time.Duration
	t0         time.Time
	// apiVersions is filled from discovery once the apiserver is ready.
	apiVersions []string
}

func NewCluster() *Cluster {
	return &Cluster{ready: make(chan struct{}), Timings: map[string]time.Duration{}}
}

func (c *Cluster) mark(phase string) {
	c.mu.Lock()
	c.Timings[phase] = time.Since(c.t0)
	c.mu.Unlock()
	logf("phase %s at %v", phase, time.Since(c.t0))
}

func logf(format string, args ...interface{}) {
	fmt.Fprintf(os.Stderr, "tm-runtime: "+format+"\n", args...)
}

// TimingsMillis returns a copy of the phase timings in milliseconds.
func (c *Cluster) TimingsMillis() map[string]interface{} {
	c.mu.Lock()
	defer c.mu.Unlock()
	out := map[string]interface{}{}
	for k, v := range c.Timings {
		out[k] = v.Milliseconds()
	}
	return out
}

// APIVersions returns the group versions the apiserver serves (empty
// before it is ready).
func (c *Cluster) APIVersions() []string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return append([]string(nil), c.apiVersions...)
}

// Ready blocks until the apiserver reports healthy or start failed.
func (c *Cluster) Ready(ctx context.Context) error {
	select {
	case <-c.ready:
		return c.err
	case <-ctx.Done():
		return ctx.Err()
	}
}

// Start launches all components in the background.
func (c *Cluster) Start(ctx context.Context, o Options) error {
	c.mu.Lock()
	if c.started {
		c.mu.Unlock()
		return nil
	}
	c.started = true
	c.t0 = time.Now()
	c.mu.Unlock()

	fail := func(err error) error {
		c.err = err
		close(c.ready)
		return err
	}

	lis, err := net.Listen("tcp", etcdAddr)
	if err != nil {
		return fail(fmt.Errorf("etcd listen: %v", err))
	}
	c.store = memetcd.NewStore()
	memetcd.Serve(c.store, lis)
	c.mark("etcd")

	if err := writePKI(o.PKIDir, []net.IP{net.ParseIP("127.0.0.1"), net.ParseIP("10.96.0.1"), net.ParseIP(advertiseAddr)}); err != nil {
		return fail(fmt.Errorf("pki: %v", err))
	}
	kubeconfig, token, err := writeAuth(o.PKIDir, "http://"+plainAddr)
	if err != nil {
		return fail(fmt.Errorf("auth: %v", err))
	}
	o.kubeconfig, o.token = kubeconfig, token
	c.Kubeconfig = kubeconfig
	c.opts = o
	c.mark("pki")

	setVerbosity(o.Verbosity)
	if err := startAPIServer(ctx, &o); err != nil {
		return fail(fmt.Errorf("kube-apiserver: %v", err))
	}
	c.mark("apiserver-started")

	go func() {
		if err := waitHealthy(ctx); err != nil {
			fail(err)
			return
		}
		c.mark("apiserver-ready")
		c.discover()
		close(c.ready)
		if o.Controllers {
			if err := startControllerManager(ctx, &o); err != nil {
				logf("kube-controller-manager failed: %v", err)
			} else {
				c.mark("controller-manager-started")
			}
		}
		if o.Scheduler {
			if err := startScheduler(ctx, &o); err != nil {
				logf("kube-scheduler failed: %v", err)
			} else {
				c.mark("scheduler-started")
			}
		}
	}()
	return nil
}

// plainHTTPClient dials explicitly so that GOOS=js uses Go's own transport
// (and thus the in-process fake network) instead of the browser fetch API.
func plainHTTPClient() *http.Client {
	return &http.Client{Transport: &http.Transport{DialContext: (&net.Dialer{}).DialContext}, Timeout: 10 * time.Second}
}

// waitHealthy polls the apiserver's health endpoint (readyPath, set by
// the glue: /healthz before v1.16, /readyz after) on the plain address.
func waitHealthy(ctx context.Context) error {
	client := plainHTTPClient()
	var last string
	for i := 0; ; i++ {
		resp, err := client.Get("http://" + plainAddr + readyPath)
		if err == nil {
			body, _ := ioutil.ReadAll(resp.Body)
			resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				return nil
			}
			last = fmt.Sprintf("%d %s", resp.StatusCode, body)
		} else {
			last = err.Error()
		}
		if i%50 == 49 {
			logf("waiting for %s: %s", readyPath, last)
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("apiserver not ready: %s", last)
		case err := <-apiserverExited:
			return fmt.Errorf("kube-apiserver exited before it was ready: %v", err)
		case <-time.After(100 * time.Millisecond):
		}
	}
}

// apiserverExited receives the error of a kube-apiserver that returned.
var apiserverExited = make(chan error, 1)

// componentExited is called by the glue when a component's Run returns.
func componentExited(name string, err error) {
	logf("%s exited: %v", name, err)
	if name == "kube-apiserver" {
		select {
		case apiserverExited <- err:
		default:
		}
	}
}
