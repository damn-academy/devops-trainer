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

// Logging for trees that use k8s.io/klog/v2 (v1.19 on); build.sh picks this file.

import (
	goflag "flag"
	"fmt"

	"k8s.io/klog/v2"
)

var klogFlags = goflag.NewFlagSet("klog", goflag.ContinueOnError)

// setVerbosity sets klog's level for every component and keeps logs on
// stderr. kubectl's -v reaches klog through the global "v" flag, which
// cli.go restores after each call.
func setVerbosity(v int) {
	klog.InitFlags(klogFlags)
	klogFlags.Set("logtostderr", "true")
	klogFlags.Set("v", fmt.Sprint(v))
	if goflag.Lookup("v") == nil {
		goflag.CommandLine.Var(klogFlags.Lookup("v").Value, "v", "number for the log level verbosity")
	} else {
		goflag.Set("v", fmt.Sprint(v))
	}
}
