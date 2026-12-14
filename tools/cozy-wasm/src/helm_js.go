package main

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"sort"
	"strings"
	"syscall/js"

	"github.com/Masterminds/semver/v3"
	"helm.sh/helm/v3/pkg/chart/loader"
	"helm.sh/helm/v3/pkg/chartutil"
	"helm.sh/helm/v3/pkg/engine"
	"k8s.io/client-go/discovery"
	"k8s.io/client-go/rest"
)

// Helm 3.20.1, matching the platform bundle build tool. Files are base64
// so packaged dependencies and text templates use the same lossless wire format.
type renderRequest struct {
	Files map[string]string `json:"files"`
	Values map[string]interface{} `json:"values"`
	Name string `json:"name"`
	Namespace string `json:"namespace"`
	Revision int `json:"revision"`
	Upgrade bool `json:"upgrade"`
	Capabilities *chartutil.Capabilities `json:"capabilities"`
}

func installHelm(api js.Value) {
	api.Set("renderChart", js.FuncOf(func(_ js.Value, args []js.Value) any {
		if len(args) != 1 { return promise(func() (any, error) { return nil, fmt.Errorf("renderChart requires one JSON request") }) }
		input := args[0].String()
		return promise(func() (any, error) {
			var req renderRequest
			if err := json.Unmarshal([]byte(input), &req); err != nil { return nil, err }
			files := make([]*loader.BufferedFile, 0, len(req.Files))
			for name, encoded := range req.Files {
				data, err := base64.StdEncoding.DecodeString(encoded)
				if err != nil { return nil, fmt.Errorf("chart file %s: %w", name, err) }
				files = append(files, &loader.BufferedFile{Name: name, Data: data})
			}
			chart, err := loader.LoadFiles(files)
			if err != nil { return nil, err }
			if err := chartutil.ProcessDependencies(chart, req.Values); err != nil { return nil, err }
			caps := req.Capabilities
			if caps == nil {
				caps = chartutil.DefaultCapabilities.Copy()
				client, err := discovery.NewDiscoveryClientForConfig(&rest.Config{Host: "http://127.0.0.1:6080"})
				if err != nil { return nil, err }
				version, err := client.ServerVersion()
				if err != nil { return nil, err }
				caps.KubeVersion = chartutil.KubeVersion{Version: version.GitVersion, Major: version.Major, Minor: version.Minor}
				// kube.wasm is built without version ldflags (v0.0.0-master+$Format:%H$),
				// which semverCompare rejects. Report the release it is built from
				// (tools/kube-wasm/build.sh K8S_VERSION).
				if _, err := semver.NewVersion(version.GitVersion); err != nil || strings.HasPrefix(version.GitVersion, "v0.0.0") {
					caps.KubeVersion = chartutil.KubeVersion{Version: "v1.37.2", Major: "1", Minor: "37"}
				}
				groups, resources, err := client.ServerGroupsAndResources()
				if err != nil && !discovery.IsGroupDiscoveryFailedError(err) { return nil, err }
				for _, group := range groups {
					for _, version := range group.Versions { caps.APIVersions = append(caps.APIVersions, version.GroupVersion) }
				}
				for _, list := range resources {
					for _, resource := range list.APIResources { caps.APIVersions = append(caps.APIVersions, list.GroupVersion+"/"+resource.Kind) }
				}
			}
			if req.Revision < 1 { req.Revision = 1 }
			values, err := chartutil.ToRenderValues(chart, req.Values, chartutil.ReleaseOptions{
				Name: req.Name, Namespace: req.Namespace, Revision: req.Revision,
				IsInstall: !req.Upgrade, IsUpgrade: req.Upgrade,
			}, caps)
			if err != nil { return nil, err }
			// lookup uses the tab's real API through the existing byte bridge.
			// No fixed cluster answers: VM profiles, Secrets and existing clusters
			// are read from the same API that the learner's kubectl uses.
			e := engine.New(&rest.Config{Host: "http://127.0.0.1:6080"})
			rendered, err := e.Render(chart, values)
			if err != nil { return nil, err }
			names := make([]string, 0, len(rendered))
			for name := range rendered { names = append(names, name) }
			sort.Strings(names)
			var out strings.Builder
			for _, name := range names {
				body := strings.TrimSpace(rendered[name])
				if body == "" || strings.HasSuffix(name, "/NOTES.txt") { continue }
				fmt.Fprintf(&out, "---\n# Source: %s\n%s\n", name, body)
			}
			return out.String(), nil
		})
	}))
}
