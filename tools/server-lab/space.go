package main

// Learners' spaces. A space is a namespace of its own with a quota, a
// network policy and the machines of one template; the namespace's labels
// and annotations are the whole record, so there is no CRD and no database.

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"sort"
	"strings"
	"time"
)

const (
	labelManaged  = "app.kubernetes.io/managed-by"
	managedBy     = "damn-server-lab"
	labelOwner    = "server-lab.damn.academy/owner"
	annUserID     = "server-lab.damn.academy/user-id"
	annUserName   = "server-lab.damn.academy/user-name"
	labelMachine  = "server-lab.damn.academy/machine"
	annKey        = "server-lab.damn.academy/key"
	annTemplate   = "server-lab.damn.academy/template"
	annLastActive = "server-lab.damn.academy/last-active"
	container     = "machine"
	kuberootVM    = "kr-1"
	learnerVM     = "learner"
)

var errBadMachine = errors.New("bad machine name")

var machineName = regexp.MustCompile(`^[a-z]([a-z0-9-]{0,14}[a-z0-9])?$`)

// MachineSpec is one machine a page asks for.
type MachineSpec struct {
	Name string `json:"name"`
}

// SpaceRequest is the body of POST /api/v1/spaces.
type SpaceRequest struct {
	// Key names the lesson section or exam; the same key gives the same space back.
	Key      string        `json:"key"`
	Template string        `json:"template"`
	Machines []MachineSpec `json:"machines"`
}

// MachineStatus is one machine of a space as the page sees it.
type MachineStatus struct {
	Name  string `json:"name"`
	Ready bool   `json:"ready"`
	IP    string `json:"ip,omitempty"`
	Phase string `json:"phase"`
	Note  string `json:"note,omitempty"`
}

// Space is the answer about a space.
type Space struct {
	ID       string          `json:"id"`
	Key      string          `json:"key"`
	Template string          `json:"template"`
	Ready    bool            `json:"ready"`
	Machines []MachineStatus `json:"machines"`
	Created  time.Time       `json:"created"`
	IdleEnds time.Time       `json:"idleEnds"`
}

// slug turns a learner's name into a part of a namespace name.
func slug(s string, max int) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(s) {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			dash = false
		case !dash && b.Len() > 0:
			b.WriteByte('-')
			dash = true
		}
		if b.Len() >= max {
			break
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = "x"
	}
	return out
}

// spaceID is the namespace of a learner's space for a key.
func (s *Server) spaceID(user Identity, key string) string {
	h := sha256.Sum256([]byte(user.ID + "\x00" + key))
	return fmt.Sprintf("%s-%s-%s", s.cfg.Prefix, slug(user.Name, 20), hex.EncodeToString(h[:])[:8])
}

// ownerLabel is a label value for a learner's identity, which may hold any characters.
func ownerLabel(user Identity) string {
	h := sha256.Sum256([]byte(user.ID))
	return hex.EncodeToString(h[:])[:32]
}

// validate checks a request against the templates this lab offers.
func (s *Server) validate(r *SpaceRequest) error {
	if r.Key == "" || len(r.Key) > 200 {
		return fmt.Errorf("key must be 1–200 characters")
	}
	switch r.Template {
	case "linux":
		if len(r.Machines) == 0 || len(r.Machines) > s.cfg.MaxMachines {
			return fmt.Errorf("a linux space has 1–%d machines", s.cfg.MaxMachines)
		}
	case "kuberoot":
		if !s.cfg.Kuberoot {
			return fmt.Errorf("this lab has no kuberoot template: its nodes have no KVM")
		}
		r.Machines = []MachineSpec{{Name: learnerVM}, {Name: kuberootVM}}
	default:
		return fmt.Errorf("unknown template %q", r.Template)
	}
	seen := map[string]bool{}
	for _, m := range r.Machines {
		if !machineName.MatchString(m.Name) || seen[m.Name] {
			return fmt.Errorf("bad or repeated machine name %q", m.Name)
		}
		seen[m.Name] = true
	}
	return nil
}

type objMeta struct {
	Name        string            `json:"name"`
	Namespace   string            `json:"namespace,omitempty"`
	Labels      map[string]string `json:"labels,omitempty"`
	Annotations map[string]string `json:"annotations,omitempty"`
	Created     time.Time         `json:"creationTimestamp,omitempty"`
	Deletion    *time.Time        `json:"deletionTimestamp,omitempty"`
}

type namespace struct {
	Metadata objMeta `json:"metadata"`
}

type podList struct {
	Items []struct {
		Metadata objMeta `json:"metadata"`
		Status   struct {
			Phase      string                          `json:"phase"`
			PodIP      string                          `json:"podIP"`
			Conditions []struct{ Type, Status string } `json:"conditions"`
			Containers []struct {
				State struct {
					Waiting *struct{ Reason, Message string } `json:"waiting"`
				} `json:"state"`
			} `json:"containerStatuses"`
		} `json:"status"`
	} `json:"items"`
}

// ensure creates the space (or finds it) and returns its namespace.
func (s *Server) ensure(ctx context.Context, user Identity, r SpaceRequest) (string, error) {
	id := s.spaceID(user, r.Key)
	var ns namespace
	err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id, nil, &ns)
	if err == nil {
		if ns.Metadata.Annotations[annUserID] != user.ID {
			return "", fmt.Errorf("space %s belongs to someone else", id)
		}
		if ns.Metadata.Deletion != nil {
			return "", fmt.Errorf("the previous space is still being removed; try again in a minute")
		}
		return id, nil
	}
	if err != ErrNotFound {
		return "", err
	}
	if n, err := s.countSpaces(ctx, user); err != nil {
		return "", err
	} else if n >= s.cfg.MaxSpaces {
		return "", fmt.Errorf("you already have %d spaces; close one first", n)
	}
	now := time.Now().UTC().Format(time.RFC3339)
	err = s.kube.Create(ctx, "/api/v1/namespaces", map[string]any{
		"apiVersion": "v1", "kind": "Namespace",
		"metadata": map[string]any{
			"name":        id,
			"labels":      map[string]string{labelManaged: managedBy, labelOwner: ownerLabel(user)},
			"annotations": map[string]string{annKey: r.Key, annTemplate: r.Template, annLastActive: now, annUserID: user.ID, annUserName: user.Name},
		},
	})
	if err != nil {
		return "", err
	}
	// The controller may act inside a space only through this binding: its
	// ClusterRole gives it no pods, exec or services anywhere else.
	err = s.kube.Create(ctx, "/apis/rbac.authorization.k8s.io/v1/namespaces/"+id+"/rolebindings", map[string]any{
		"apiVersion": "rbac.authorization.k8s.io/v1", "kind": "RoleBinding",
		"metadata": map[string]any{"name": "server-lab"},
		"roleRef":  map[string]string{"apiGroup": "rbac.authorization.k8s.io", "kind": "ClusterRole", "name": s.cfg.SpaceRole},
		"subjects": []map[string]string{{"kind": "ServiceAccount", "name": s.cfg.ServiceAccount, "namespace": s.cfg.Namespace}},
	})
	if err != nil {
		return "", fmt.Errorf("bind the space role: %w", err)
	}
	for _, o := range s.spaceObjects(id, r) {
		if err := s.createBound(ctx, o); err != nil {
			return "", fmt.Errorf("create %s: %w", o.path, err)
		}
	}
	return id, nil
}

// createBound creates an object in a new space, waiting for the API server's
// authorizer to see the space's RoleBinding (it does within a second or two).
func (s *Server) createBound(ctx context.Context, o object) error {
	for i := 0; ; i++ {
		err := s.kube.Create(ctx, o.path, o.obj)
		if !IsForbidden(err) || i == 20 {
			return err
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(250 * time.Millisecond):
		}
	}
}

func (s *Server) countSpaces(ctx context.Context, user Identity) (int, error) {
	var l struct{ Items []namespace }
	sel := labelManaged + "=" + managedBy + "," + labelOwner + "=" + ownerLabel(user)
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces?labelSelector="+urlq(sel), nil, &l); err != nil {
		return 0, err
	}
	return len(l.Items), nil
}

type object struct {
	path string
	obj  any
}

// spaceObjects are the quota, the policy, and per machine a pod and a headless Service.
func (s *Server) spaceObjects(ns string, r SpaceRequest) []object {
	base := "/api/v1/namespaces/" + ns
	quota := s.cfg.LinuxQuota
	if r.Template == "kuberoot" {
		quota = s.cfg.KuberootQuota
	}
	// The policy comes first, so no machine runs unfenced; the quota comes last,
	// because a quota whose usage is not counted yet makes the API refuse pods.
	objs := []object{{"/apis/networking.k8s.io/v1/namespaces/" + ns + "/networkpolicies", spacePolicy(s.cfg.Internet)}}
	for _, m := range r.Machines {
		pod := s.linuxPod(m.Name)
		if m.Name == kuberootVM {
			pod = s.kuberootPod()
		}
		objs = append(objs,
			object{base + "/pods", pod},
			object{base + "/services", map[string]any{
				"apiVersion": "v1", "kind": "Service",
				"metadata": map[string]any{"name": m.Name},
				"spec":     map[string]any{"clusterIP": "None", "selector": map[string]string{labelMachine: m.Name}},
			}},
		)
	}
	return append(objs, object{base + "/resourcequotas", map[string]any{
		"apiVersion": "v1", "kind": "ResourceQuota",
		"metadata": map[string]any{"name": "space"},
		"spec":     map[string]any{"hard": quota},
	}})
}

// spacePolicy lets machines of the space talk to each other, to DNS and, when
// the lab allows it, to the internet, but never to other namespaces or the
// cluster's own networks.
func spacePolicy(internet bool) map[string]any {
	egress := []any{
		map[string]any{"to": []any{map[string]any{"podSelector": map[string]any{}}}},
		map[string]any{
			"to":    []any{map[string]any{"namespaceSelector": map[string]any{}, "podSelector": map[string]any{"matchLabels": map[string]string{"k8s-app": "kube-dns"}}}},
			"ports": []any{map[string]any{"protocol": "UDP", "port": 53}, map[string]any{"protocol": "TCP", "port": 53}},
		},
	}
	if internet {
		egress = append(egress, map[string]any{"to": []any{map[string]any{"ipBlock": map[string]any{"cidr": "0.0.0.0/0", "except": []string{"10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10", "169.254.0.0/16"}}}}})
	}
	return map[string]any{
		"apiVersion": "networking.k8s.io/v1", "kind": "NetworkPolicy",
		"metadata": map[string]any{"name": "space"},
		"spec": map[string]any{
			"podSelector": map[string]any{},
			"policyTypes": []string{"Ingress", "Egress"},
			"ingress":     []any{map[string]any{"from": []any{map[string]any{"podSelector": map[string]any{}}}}},
			"egress":      egress,
		},
	}
}

func (s *Server) podMeta(name string) map[string]any {
	return map[string]any{"name": name, "labels": map[string]string{labelMachine: name, labelManaged: managedBy}}
}

// linuxPod is a machine of the linux template: the lab-node image, Alpine
// with the lesson packages and OpenRC as PID 1, as the machines in the browser.
func (s *Server) linuxPod(name string) map[string]any {
	spec := map[string]any{
		"hostname":                      name,
		"enableServiceLinks":            false,
		"automountServiceAccountToken":  false,
		"terminationGracePeriodSeconds": 3,
		"volumes":                       []any{map[string]any{"name": "run", "emptyDir": map[string]any{"medium": "Memory", "sizeLimit": "64Mi"}}},
		"containers": []any{map[string]any{
			"name":           container,
			"image":          s.cfg.MachineImage,
			"volumeMounts":   []any{map[string]any{"name": "run", "mountPath": "/run"}},
			"readinessProbe": map[string]any{"exec": map[string]any{"command": []string{"test", "-e", "/etc/dt/ready"}}, "periodSeconds": 1},
			"resources":      s.cfg.LinuxResources,
		}},
	}
	if s.cfg.UserNamespaces {
		spec["hostUsers"] = false
	}
	if s.cfg.NodeSelector != nil {
		spec["nodeSelector"] = s.cfg.NodeSelector
	}
	return map[string]any{"apiVersion": "v1", "kind": "Pod", "metadata": s.podMeta(name), "spec": spec}
}

// kuberootPod runs the kuberoot-host image: dtlab boots a real kuberoot node in QEMU with KVM
// and publishes its API server on the pod's address.
func (s *Server) kuberootPod() map[string]any {
	spec := map[string]any{
		"hostname":                      kuberootVM,
		"enableServiceLinks":            false,
		"automountServiceAccountToken":  false,
		"terminationGracePeriodSeconds": 5,
		"volumes":                       []any{map[string]any{"name": "lab", "emptyDir": map[string]any{"sizeLimit": "8Gi"}}},
		"containers": []any{map[string]any{
			"name":           container,
			"image":          s.cfg.KuberootImage,
			"env":            []map[string]string{{"name": "DT_KUBEROOT_ARGS", "value": s.cfg.KuberootArgs}},
			"volumeMounts":   []any{map[string]any{"name": "lab", "mountPath": "/lab"}},
			"readinessProbe": map[string]any{"exec": map[string]any{"command": []string{"test", "-e", "/lab/ready"}}, "periodSeconds": 5},
			"resources":      s.cfg.KuberootResources,
		}},
	}
	if s.cfg.NodeSelector != nil {
		spec["nodeSelector"] = s.cfg.NodeSelector
	}
	return map[string]any{"apiVersion": "v1", "kind": "Pod", "metadata": s.podMeta(kuberootVM), "spec": spec}
}

// status reads a space's machines.
func (s *Server) status(ctx context.Context, id string) (*Space, error) {
	var ns namespace
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id, nil, &ns); err != nil {
		return nil, err
	}
	var pods podList
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id+"/pods", nil, &pods); err != nil {
		return nil, err
	}
	sp := &Space{ID: id, Key: ns.Metadata.Annotations[annKey], Template: ns.Metadata.Annotations[annTemplate], Created: ns.Metadata.Created, Ready: len(pods.Items) > 0}
	if t, err := time.Parse(time.RFC3339, ns.Metadata.Annotations[annLastActive]); err == nil {
		sp.IdleEnds = t.Add(s.cfg.Idle)
	}
	for _, p := range pods.Items {
		m := MachineStatus{Name: p.Metadata.Labels[labelMachine], IP: p.Status.PodIP, Phase: p.Status.Phase}
		for _, c := range p.Status.Conditions {
			if c.Type == "Ready" && c.Status == "True" {
				m.Ready = true
			}
		}
		for _, c := range p.Status.Containers {
			if w := c.State.Waiting; w != nil {
				m.Note = strings.TrimSpace(w.Reason + " " + w.Message)
			}
		}
		if !m.Ready {
			sp.Ready = false
		}
		sp.Machines = append(sp.Machines, m)
	}
	sort.Slice(sp.Machines, func(i, j int) bool { return sp.Machines[i].Name < sp.Machines[j].Name })
	if sp.Ready && sp.Template == "kuberoot" {
		if err := s.linkKubeconfig(ctx, id); err != nil {
			sp.Ready = false
			for i := range sp.Machines {
				if sp.Machines[i].Name == learnerVM {
					sp.Machines[i].Note = "kubeconfig: " + err.Error()
				}
			}
		}
	}
	return sp, nil
}

// linkKubeconfig copies the kuberoot node's admin kubeconfig into the
// learner machine once, pointed at the kr-1 Service.
func (s *Server) linkKubeconfig(ctx context.Context, id string) error {
	if _, _, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"test", "-s", "/root/.kube/config"}, nil); err == nil && code == 0 {
		return nil
	}
	cfg, _, code, err := s.kube.Run(ctx, id, kuberootVM, container, []string{"cat", "/lab/config/kuberoot.kubeconfig"}, nil)
	if err != nil {
		return err
	}
	if code != 0 || !strings.Contains(cfg, "server:") {
		return fmt.Errorf("the kuberoot node has no kubeconfig yet")
	}
	cfg = regexp.MustCompile(`server: https://[^\s]+`).ReplaceAllString(cfg, "server: https://"+kuberootVM+":6443")
	_, se, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"/bin/sh", "-c", "mkdir -p /root/.kube && cat > /root/.kube/config && chmod 600 /root/.kube/config"}, []byte(cfg))
	if err != nil {
		return err
	}
	if code != 0 {
		return fmt.Errorf("write kubeconfig: %s", se)
	}
	return nil
}

// touch moves a space's idle deadline forward (at most once a minute).
func (s *Server) touch(id string) {
	s.mu.Lock()
	last := s.touched[id]
	if time.Since(last) < time.Minute {
		s.mu.Unlock()
		return
	}
	s.touched[id] = time.Now()
	s.mu.Unlock()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = s.kube.Do(ctx, http.MethodPatch, "/api/v1/namespaces/"+id, map[string]any{"metadata": map[string]any{"annotations": map[string]string{annLastActive: time.Now().UTC().Format(time.RFC3339)}}}, nil)
}

// remove deletes a space: the namespace and everything in it.
func (s *Server) remove(ctx context.Context, id string) error {
	err := s.kube.Do(ctx, http.MethodDelete, "/api/v1/namespaces/"+id, map[string]any{"propagationPolicy": "Background"}, nil)
	if err == ErrNotFound {
		return nil
	}
	return err
}

// reap removes spaces idle for longer than the idle time; open terminals keep a space alive.
func (s *Server) reap(ctx context.Context) {
	var l struct{ Items []namespace }
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces?labelSelector="+urlq(labelManaged+"="+managedBy), nil, &l); err != nil {
		s.log("reap: %v", err)
		return
	}
	for _, ns := range l.Items {
		if ns.Metadata.Deletion != nil {
			continue
		}
		id := ns.Metadata.Name
		if s.openTerminals(id) > 0 {
			s.touch(id)
			continue
		}
		t, err := time.Parse(time.RFC3339, ns.Metadata.Annotations[annLastActive])
		if err != nil {
			t = ns.Metadata.Created
		}
		if time.Since(t) > s.cfg.Idle {
			s.log("reap: %s idle since %s", id, t.Format(time.RFC3339))
			if err := s.remove(ctx, id); err != nil {
				s.log("reap %s: %v", id, err)
			}
		}
	}
}
