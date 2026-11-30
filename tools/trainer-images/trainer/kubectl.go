package main

import (
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"sort"
	"strings"
	"text/tabwriter"
	"time"
)

// kubectl is the in-cluster subset of kubectl that kube-lite runs inside a
// pod (web/src/engine/kube-lite/pod-api.ts): `kubectl get <resource> [name]
// [-n ns | -A] [-o name|json|wide]` and `kubectl auth can-i <verb>
// <resource> [-n ns]`, as the pod's service account (its token and CA under
// /var/run/secrets/kubernetes.io/serviceaccount), against
// $KUBERNETES_SERVICE_HOST. The real kubectl is ~50 MB; this is enough for
// a status page that lists pods with its own account.

const saDir = "/var/run/secrets/kubernetes.io/serviceaccount"

type resourceInfo struct{ group, version, plural string }

var resources = map[string]resourceInfo{}

func init() {
	add := func(group, version, plural string, names ...string) {
		for _, n := range append(names, plural) {
			resources[n] = resourceInfo{group, version, plural}
		}
	}
	add("", "v1", "pods", "pod", "po")
	add("", "v1", "services", "service", "svc")
	add("", "v1", "configmaps", "configmap", "cm")
	add("", "v1", "secrets", "secret")
	add("", "v1", "serviceaccounts", "serviceaccount", "sa")
	add("", "v1", "namespaces", "namespace", "ns")
	add("", "v1", "nodes", "node", "no")
	add("", "v1", "events", "event", "ev")
	add("", "v1", "endpoints", "ep")
	add("apps", "v1", "deployments", "deployment", "deploy")
	add("apps", "v1", "replicasets", "replicaset", "rs")
	add("apps", "v1", "statefulsets", "statefulset", "sts")
	add("apps", "v1", "daemonsets", "daemonset", "ds")
	add("batch", "v1", "jobs", "job")
	add("batch", "v1", "cronjobs", "cronjob", "cj")
}

var clusterScoped = map[string]bool{"namespaces": true, "nodes": true}

type apiClient struct {
	base, token string
	http        *http.Client
}

func newAPIClient() (*apiClient, error) {
	host, port := os.Getenv("KUBERNETES_SERVICE_HOST"), os.Getenv("KUBERNETES_SERVICE_PORT")
	if host == "" {
		return nil, fmt.Errorf("unable to load in-cluster configuration, KUBERNETES_SERVICE_HOST and KUBERNETES_SERVICE_PORT must be defined")
	}
	if port == "" {
		port = "443"
	}
	token, err := os.ReadFile(saDir + "/token")
	if err != nil {
		return nil, fmt.Errorf("open %s/token: no such file or directory", saDir)
	}
	pool := x509.NewCertPool()
	if ca, err := os.ReadFile(saDir + "/ca.crt"); err == nil {
		pool.AppendCertsFromPEM(ca)
	}
	// The chain is checked against the cluster CA; the name is not, since
	// the serving certificate need not list the Service address.
	tlsConfig := &tls.Config{
		InsecureSkipVerify: true,
		VerifyConnection: func(cs tls.ConnectionState) error {
			if len(cs.PeerCertificates) == 0 {
				return fmt.Errorf("no server certificate")
			}
			inter := x509.NewCertPool()
			for _, c := range cs.PeerCertificates[1:] {
				inter.AddCert(c)
			}
			_, err := cs.PeerCertificates[0].Verify(x509.VerifyOptions{Roots: pool, Intermediates: inter})
			return err
		},
	}
	return &apiClient{
		base:  "https://" + net.JoinHostPort(host, port),
		token: strings.TrimSpace(string(token)),
		http:  &http.Client{Timeout: 60 * time.Second, Transport: &http.Transport{TLSClientConfig: tlsConfig}},
	}, nil
}

// do sends a request and decodes the answer; a Status error comes back as
// kubectl prints it.
func (c *apiClient) do(method, path string, body io.Reader, out any) error {
	req, err := http.NewRequest(method, c.base+path, body)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return fmt.Errorf("Unable to connect to the server: %v", err)
	}
	defer resp.Body.Close()
	data, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}
	if resp.StatusCode >= 300 {
		var st struct{ Reason, Message string }
		if json.Unmarshal(data, &st) == nil && st.Message != "" {
			return fmt.Errorf("Error from server (%s): %s", st.Reason, st.Message)
		}
		return fmt.Errorf("Error from server: %s", strings.TrimSpace(string(data)))
	}
	if out != nil {
		return json.Unmarshal(data, out)
	}
	return nil
}

func currentNamespace() string {
	if b, err := os.ReadFile(saDir + "/namespace"); err == nil {
		return strings.TrimSpace(string(b))
	}
	return "default"
}

func kubectlMain(args []string) int {
	ns, all, output := "", false, ""
	var rest []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		next := func() string {
			if i+1 < len(args) {
				i++
				return args[i]
			}
			return ""
		}
		switch {
		case a == "-n" || a == "--namespace":
			ns = next()
		case strings.HasPrefix(a, "--namespace="):
			ns = strings.TrimPrefix(a, "--namespace=")
		case a == "-A" || a == "--all-namespaces":
			all = true
		case a == "-o" || a == "--output":
			output = next()
		case strings.HasPrefix(a, "-o"):
			output = strings.TrimPrefix(strings.TrimPrefix(a, "-o"), "=")
		case strings.HasPrefix(a, "--output="):
			output = strings.TrimPrefix(a, "--output=")
		case strings.HasPrefix(a, "--as") || strings.HasPrefix(a, "--context") || strings.HasPrefix(a, "--kubeconfig"):
			fmt.Fprintln(os.Stderr, "error: this in-pod kubectl acts only as the pod's service account")
			return 1
		default:
			rest = append(rest, a)
		}
	}
	if ns == "" {
		ns = currentNamespace()
	}
	if len(rest) == 0 {
		fmt.Fprintln(os.Stderr, "in-pod kubectl: get and auth can-i only")
		return 1
	}
	c, err := newAPIClient()
	if err != nil {
		fmt.Fprintf(os.Stderr, "error: %v\n", err)
		return 1
	}
	switch rest[0] {
	case "get":
		return kubectlGet(c, rest[1:], ns, all, output)
	case "auth":
		if len(rest) >= 4 && rest[1] == "can-i" {
			return kubectlCanI(c, rest[2], rest[3], ns, all)
		}
	case "version":
		var v struct{ GitVersion string }
		if err := c.do("GET", "/version", nil, &v); err != nil {
			fmt.Fprintln(os.Stderr, err)
			return 1
		}
		fmt.Printf("Server Version: %s\n", v.GitVersion)
		return 0
	}
	fmt.Fprintf(os.Stderr, "error: unsupported in-pod kubectl command %q (get, auth can-i, version)\n", rest[0])
	return 1
}

func resourcePath(info resourceInfo, ns string, all bool) string {
	p := "/api/" + info.version
	if info.group != "" {
		p = "/apis/" + info.group + "/" + info.version
	}
	if !clusterScoped[info.plural] && !all {
		p += "/namespaces/" + ns
	}
	return p + "/" + info.plural
}

type object struct {
	Metadata struct {
		Name, Namespace   string
		CreationTimestamp time.Time
	}
	Spec struct {
		Replicas *int
		NodeName string
	}
	Status struct {
		Phase, PodIP      string
		Replicas          int
		ReadyReplicas     int
		ContainerStatuses []struct {
			Ready        bool
			RestartCount int
			State        map[string]struct{ Reason string }
		}
	}
}

func kubectlGet(c *apiClient, args []string, ns string, all bool, output string) int {
	if len(args) == 0 {
		fmt.Fprintln(os.Stderr, "error: you must specify the type of resource to get")
		return 1
	}
	kind, name, _ := strings.Cut(args[0], "/")
	if name == "" && len(args) > 1 {
		name = args[1]
	}
	info, ok := resources[strings.ToLower(kind)]
	if !ok {
		fmt.Fprintf(os.Stderr, "error: the server doesn't have a resource type %q\n", kind)
		return 1
	}
	path := resourcePath(info, ns, all && name == "")
	var raw json.RawMessage
	if name != "" {
		path += "/" + name
	}
	if err := c.do("GET", path, nil, &raw); err != nil {
		fmt.Fprintln(os.Stderr, err)
		return 1
	}
	if output == "json" {
		os.Stdout.Write(raw)
		fmt.Println()
		return 0
	}
	var items []object
	if name != "" {
		var o object
		json.Unmarshal(raw, &o)
		items = []object{o}
	} else {
		var list struct{ Items []object }
		json.Unmarshal(raw, &list)
		items = list.Items
	}
	if len(items) == 0 {
		if all || clusterScoped[info.plural] {
			fmt.Fprintln(os.Stderr, "No resources found")
		} else {
			fmt.Fprintf(os.Stderr, "No resources found in %s namespace.\n", ns)
		}
		return 0
	}
	sort.Slice(items, func(i, j int) bool {
		if items[i].Metadata.Namespace != items[j].Metadata.Namespace {
			return items[i].Metadata.Namespace < items[j].Metadata.Namespace
		}
		return items[i].Metadata.Name < items[j].Metadata.Name
	})
	if output == "name" {
		prefix := strings.TrimSuffix(info.plural, "s")
		if info.group != "" {
			prefix += "." + info.group
		}
		for _, o := range items {
			fmt.Printf("%s/%s\n", prefix, o.Metadata.Name)
		}
		return 0
	}
	w := tabwriter.NewWriter(os.Stdout, 0, 8, 3, ' ', 0)
	defer w.Flush()
	head := []string{"NAME"}
	if all && name == "" {
		head = append([]string{"NAMESPACE"}, head...)
	}
	switch info.plural {
	case "pods":
		head = append(head, "READY", "STATUS", "RESTARTS", "AGE")
		if output == "wide" {
			head = append(head, "IP", "NODE")
		}
	case "deployments":
		head = append(head, "READY", "UP-TO-DATE", "AVAILABLE", "AGE")
	default:
		head = append(head, "AGE")
	}
	fmt.Fprintln(w, strings.Join(head, "\t"))
	for _, o := range items {
		row := []string{o.Metadata.Name}
		if all && name == "" {
			row = append([]string{o.Metadata.Namespace}, row...)
		}
		age := shortAge(time.Since(o.Metadata.CreationTimestamp))
		switch info.plural {
		case "pods":
			ready, restarts, status := 0, 0, o.Status.Phase
			for _, cs := range o.Status.ContainerStatuses {
				if cs.Ready {
					ready++
				}
				restarts += cs.RestartCount
				for _, s := range cs.State {
					if s.Reason != "" {
						status = s.Reason
					}
				}
			}
			row = append(row, fmt.Sprintf("%d/%d", ready, len(o.Status.ContainerStatuses)), status, fmt.Sprint(restarts), age)
			if output == "wide" {
				row = append(row, o.Status.PodIP, o.Spec.NodeName)
			}
		case "deployments":
			want := 1
			if o.Spec.Replicas != nil {
				want = *o.Spec.Replicas
			}
			row = append(row, fmt.Sprintf("%d/%d", o.Status.ReadyReplicas, want), fmt.Sprint(o.Status.Replicas), fmt.Sprint(o.Status.ReadyReplicas), age)
		default:
			row = append(row, age)
		}
		fmt.Fprintln(w, strings.Join(row, "\t"))
	}
	return 0
}

func shortAge(d time.Duration) string {
	switch {
	case d < 2*time.Minute:
		return fmt.Sprintf("%ds", int(d.Seconds()))
	case d < 3*time.Hour:
		return fmt.Sprintf("%dm", int(d.Minutes()))
	case d < 48*time.Hour:
		return fmt.Sprintf("%dh", int(d.Hours()))
	}
	return fmt.Sprintf("%dd", int(d.Hours()/24))
}

func kubectlCanI(c *apiClient, verb, resource string, ns string, all bool) int {
	kind, _, _ := strings.Cut(resource, "/")
	info, ok := resources[strings.ToLower(kind)]
	if !ok {
		info = resourceInfo{plural: kind}
	}
	attrs := map[string]string{"verb": verb, "resource": info.plural, "group": info.group}
	if !all && !clusterScoped[info.plural] {
		attrs["namespace"] = ns
	}
	review := map[string]any{"apiVersion": "authorization.k8s.io/v1", "kind": "SelfSubjectAccessReview", "spec": map[string]any{"resourceAttributes": attrs}}
	body, _ := json.Marshal(review)
	var out struct{ Status struct{ Allowed bool } }
	if err := c.do("POST", "/apis/authorization.k8s.io/v1/selfsubjectaccessreviews", strings.NewReader(string(body)), &out); err != nil {
		fmt.Fprintln(os.Stderr, err)
		return 1
	}
	if out.Status.Allowed {
		fmt.Println("yes")
		return 0
	}
	fmt.Println("no")
	return 1
}
