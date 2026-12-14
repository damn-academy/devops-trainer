//go:build !js
// +build !js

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
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// The native test driver: starts the cluster with the nodes named in
// $TM_NODES (comma separated; none by default, as real dials to the node
// addresses time out on a host network; $TM_V sets the log verbosity) and
// runs each argument as one CLI command line ("kubecfg list minions",
// "kubectl get pods"); "sleep 3s" waits. It listens on real ports of the
// host (8080, 4001, 2379), so run it where they are free.
func main() {
	exit := func(code int) { os.TMExitHook = nil; os.Exit(code) }
	lines := os.Args[1:]
	c := newCluster()
	verbosity, _ := strconv.Atoi(os.Getenv("TM_V"))
	var nodes []string
	if v := os.Getenv("TM_NODES"); v != "" {
		nodes = strings.Split(v, ",")
	}
	if err := c.Start(tmOptions{Controllers: true, Scheduler: true, Nodes: nodes, Verbosity: verbosity}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		exit(1)
	}
	if err := c.Ready(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		exit(1)
	}
	fmt.Printf("ready %v info %v\n", c.TimingsMillis(), c.tmInfo())
	code := 0
	for _, line := range lines {
		f := strings.Fields(line)
		if len(f) == 2 && f[0] == "sleep" {
			d, _ := time.ParseDuration(f[1])
			time.Sleep(d)
			continue
		}
		out, errOut, rc := CLI(f[0], f[1:], "")
		fmt.Printf("$ %s (exit %d)\n%s%s", line, rc, out, errOut)
		if rc != 0 {
			code = rc
		}
	}
	exit(code)
}
