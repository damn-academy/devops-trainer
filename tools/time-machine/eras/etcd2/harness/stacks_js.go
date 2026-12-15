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
	"os"
	"runtime"
	"strconv"
	"time"
)

// TM_STACKS=<seconds> in the program's environment prints the stacks of all
// goroutines to stderr after that many seconds, and every ten seconds
// after: the way to see where a release hangs in the page (smoke.mjs
// --stacks).
func init() {
	n, err := strconv.Atoi(os.Getenv("TM_STACKS"))
	if err != nil || n <= 0 {
		return
	}
	go func() {
		time.Sleep(time.Duration(n) * time.Second)
		for {
			buf := make([]byte, 4<<20)
			buf = buf[:runtime.Stack(buf, true)]
			os.Stderr.Write([]byte("=== TM_STACKS ===\n"))
			os.Stderr.Write(buf)
			time.Sleep(10 * time.Second)
		}
	}()
}
