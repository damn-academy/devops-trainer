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
	"encoding/json"
	"sort"
)

// discover reads the group versions the apiserver serves (/api, /apis).
func (c *Cluster) discover() {
	client := plainHTTPClient()
	var out []string
	var core struct {
		Versions []string `json:"versions"`
	}
	if resp, err := client.Get("http://" + plainAddr + "/api"); err == nil {
		_ = json.NewDecoder(resp.Body).Decode(&core)
		resp.Body.Close()
		out = append(out, core.Versions...)
	}
	var groups struct {
		Groups []struct {
			Versions []struct {
				GroupVersion string `json:"groupVersion"`
			} `json:"versions"`
		} `json:"groups"`
	}
	if resp, err := client.Get("http://" + plainAddr + "/apis"); err == nil {
		_ = json.NewDecoder(resp.Body).Decode(&groups)
		resp.Body.Close()
		for _, g := range groups.Groups {
			for _, v := range g.Versions {
				out = append(out, v.GroupVersion)
			}
		}
	}
	sort.Strings(out)
	c.mu.Lock()
	c.apiVersions = out
	c.mu.Unlock()
}
