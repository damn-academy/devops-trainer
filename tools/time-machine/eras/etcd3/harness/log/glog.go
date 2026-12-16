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

// Logging for trees that use glog (v1.6 to v1.12); build.sh picks this file.

import (
	goflag "flag"
	"fmt"
)

// setVerbosity sets the log level of every component (glog's flags live on
// the global flag set) and sends logs to stderr instead of files in /tmp.
func setVerbosity(v int) {
	goflag.Set("logtostderr", "true")
	goflag.Set("v", fmt.Sprint(v))
}
