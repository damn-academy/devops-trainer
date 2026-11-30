package main

// Learners' spaces. A space is a namespace of its own with a quota, a
// network policy and the machines of a lab spec (design/13-lab-contract.md);
// the namespace's labels and annotations are the whole record, so there is
// no CRD and no database. On the Kubernetes backend the machines are pods
// in the namespace; on the byo backend they are registered servers, and the
// namespace only records the space.

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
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
	annProvider   = "server-lab.damn.academy/provider"
	annSpec       = "server-lab.damn.academy/spec"
	annNetwork    = "server-lab.damn.academy/network"
	annAssigned   = "server-lab.damn.academy/machines"
	annLastActive = "server-lab.damn.academy/last-active"
	container     = "machine"
	kuberootVM    = "kr-1"
	learnerVM     = "learner"
)

var errBadMachine = errors.New("bad machine name")

var machineName = regexp.MustCompile(`^[a-z]([a-z0-9-]{0,14}[a-z0-9])?$`)

// SpaceRequest is the body of POST /api/v1/spaces.
type SpaceRequest struct {
	// Key names the lesson section or exam; the same key gives the same space back.
	Key  string  `json:"key"`
	Spec LabSpec `json:"spec"`
	// Provider is the backend: kubernetes (default) or byo, the company's registered servers.
	Provider string `json:"provider,omitempty"`
}

// MachineStatus is one machine of a space as the page sees it.
type MachineStatus struct {
	Name  string `json:"name"`
	Ready bool   `json:"ready"`
	IP    string `json:"ip,omitempty"`
	Phase string `json:"phase"`
	Note  string `json:"note,omitempty"`
	// BootFrom is set for an installer machine: "image" on its live media, "disk" once it runs the installed system.
	BootFrom string `json:"bootFrom,omitempty"`
}

// Space is the answer about a space.
type Space struct {
	ID       string          `json:"id"`
	Key      string          `json:"key"`
	Provider string          `json:"provider"`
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

// validate checks a request and decides how each machine runs, refusing
// what this lab's backend cannot do with a reason the page can show.
func (s *Server) validate(r *SpaceRequest) error {
	if r.Key == "" || len(r.Key) > 200 {
		return fmt.Errorf("key must be 1–200 characters")
	}
	if r.Provider == "" {
		r.Provider = "kubernetes"
	}
	if err := r.Spec.check(s.cfg.MaxMachines); err != nil {
		return err
	}
	switch r.Provider {
	case "kubernetes":
		if c := r.Spec.Cluster; c != nil {
			switch {
			case c.Flavour == "kuberoot" && c.Nodes > krMaxNodes:
				return fmt.Errorf("the lab gives a kuberoot cluster of at most %d nodes", krMaxNodes)
			case c.Flavour == "kuberoot" && !s.cfg.Kuberoot:
				return fmt.Errorf("this lab has no kuberoot cluster")
			case c.Flavour == "kubeadm" && (c.Nodes < 1 || c.Nodes > 4):
				return fmt.Errorf("a kubeadm cluster here has 1–4 nodes")
			case c.Flavour == "kubeadm":
				// The nodes are ordinary machines of the spec: Ubuntu VMs on the lessons' network.
				if !hasNetwork(r.Spec, kubeadmNet) {
					r.Spec.Networks = append(r.Spec.Networks, SpecNetwork{Name: kubeadmNet, CIDR: "10.10.1.0/24"})
				}
				for _, n := range kubeadmMachines(c) {
					if !hasMachine(r.Spec, n.Name) {
						r.Spec.Machines = append(r.Spec.Machines, n)
					}
				}
			}
		}
		for _, m := range r.Spec.Machines {
			if !m.container() && !s.cfg.KubeVirt {
				return fmt.Errorf("machine %s needs a virtual machine (%s with its own kernel or disks), and this lab's Kubernetes has no KubeVirt", m.Name, m.OS)
			}
			if m.OS == "installer" && s.cfg.InstallerDisk == "" {
				return fmt.Errorf("machine %s boots installer media, and this lab has none (kubevirt.installerDisk)", m.Name)
			}
		}
		if s.cfg.Kuberoot && r.Spec.Cluster != nil && r.Spec.Cluster.Flavour == "kuberoot" && !s.cfg.KubeVirt {
			return fmt.Errorf("a kuberoot node is a virtual machine, and this lab's Kubernetes has no KubeVirt")
		}
	case "byo":
		if s.agents.count() == 0 {
			return fmt.Errorf("this lab has no registered servers")
		}
		if r.Spec.Cluster != nil {
			return fmt.Errorf("a cluster runs in the lab's Kubernetes, not on registered servers")
		}
		if len(r.Spec.Networks) > 0 && hasPorts(r.Spec) {
			return fmt.Errorf("switch ports and VLANs need the lab's Kubernetes: registered servers keep their own network")
		}
	default:
		return fmt.Errorf("unknown provider %q", r.Provider)
	}
	return nil
}

// hasPorts reports whether a spec asks for VLANs on its switch.
func hasPorts(sp LabSpec) bool {
	for _, m := range sp.Machines {
		for _, n := range m.NICs {
			if v := n.vlans(); len(v) > 1 || v[0] != 1 {
				return true
			}
		}
	}
	return false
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
	specJSON, _ := json.Marshal(r.Spec)
	ann := map[string]string{annKey: r.Key, annProvider: r.Provider, annSpec: string(specJSON), annLastActive: now, annUserID: user.ID, annUserName: user.Name}
	labels := s.namespaceLabels(user, r.Spec)
	token := ""
	if vms := vmMachines(r.Spec); r.Provider == "kubernetes" && len(vms) > 0 {
		// The space's VMs dial the gateway with this token; the label finds the space by it.
		token = spaceToken()
		labels[labelAgent] = tokenLabel(token)
		assigned := map[string]string{}
		for _, m := range vms {
			assigned[m.Name] = vmAgentName(id, m.Name)
		}
		b, _ := json.Marshal(assigned)
		ann[annAssigned] = string(b)
	}
	if r.Provider == "byo" {
		busy, err := s.busyAgents(ctx)
		if err != nil {
			return "", err
		}
		assigned, err := s.agents.lease(id, r.Spec, busy)
		if err != nil {
			return "", err
		}
		b, _ := json.Marshal(assigned)
		ann[annAssigned] = string(b)
	}
	err = s.kube.Create(ctx, "/api/v1/namespaces", map[string]any{
		"apiVersion": "v1", "kind": "Namespace",
		"metadata": map[string]any{
			"name":        id,
			"labels":      labels,
			"annotations": ann,
		},
	})
	if err != nil {
		if r.Provider == "byo" {
			s.agents.release(id)
		}
		return "", err
	}
	if r.Provider == "byo" {
		if err := s.agents.nameServers(ctx, assignedOf(namespace{Metadata: objMeta{Annotations: ann}})); err != nil {
			_ = s.remove(context.Background(), id)
			return "", err
		}
		return id, nil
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
	for _, o := range s.spaceObjects(id, r, token) {
		if err := s.createBound(ctx, o); err != nil {
			// A half-made space is no use to anyone: remove it with what it holds.
			_ = s.remove(context.Background(), id)
			return "", fmt.Errorf("create %s: %w", o.path, err)
		}
	}
	return id, nil
}

// namespaceLabels are a space's labels. A space with lab networks runs pods
// that add NET_ADMIN (network.go), which Pod Security's baseline level
// refuses, so such a namespace is marked privileged; the controller still
// adds no other capability and never runs a privileged container there.
func (s *Server) namespaceLabels(user Identity, sp LabSpec) map[string]string {
	l := map[string]string{labelManaged: managedBy, labelOwner: ownerLabel(user)}
	for _, m := range sp.Machines {
		if len(m.NICs) > 0 {
			l["pod-security.kubernetes.io/enforce"] = "privileged"
			break
		}
	}
	return l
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

// spaceObjects are the policy, per machine a pod or a VM and a headless
// Service, the kuberoot node when the spec asks for one, and the quota.
func (s *Server) spaceObjects(ns string, r SpaceRequest, token string) []object {
	base := "/api/v1/namespaces/" + ns
	quota := s.cfg.LinuxQuota
	if r.Spec.Cluster != nil || len(vmMachines(r.Spec)) > 0 {
		// VMs and CDI's importer pods carry no limits of their own: count them instead.
		quota = s.cfg.VMQuota
	}
	// The policy comes first, so no machine runs unfenced; the quota comes last,
	// because a quota whose usage is not counted yet makes the API refuse pods.
	objs := []object{{"/apis/networking.k8s.io/v1/namespaces/" + ns + "/networkpolicies", s.spacePolicy()}}
	service := func(name string) object {
		return object{base + "/services", map[string]any{
			"apiVersion": "v1", "kind": "Service",
			"metadata": map[string]any{"name": name},
			"spec":     map[string]any{"clusterIP": "None", "selector": map[string]string{labelMachine: name}},
		}}
	}
	for _, m := range r.Spec.Machines {
		if m.container() {
			objs = append(objs, object{base + "/pods", s.linuxPod(m.Name, len(m.NICs) > 0)}, service(m.Name))
		} else {
			if m.OS == "installer" {
				objs = append(append(objs, s.installerObjects(ns, m, token)...), service(m.Name))
				continue
			}
			objs = append(append(objs, s.vmObjects(ns, m, token)...), service(m.Name))
		}
	}
	if c := r.Spec.Cluster; c != nil && c.Flavour == "kuberoot" {
		if !hasMachine(r.Spec, learnerVM) {
			objs = append(objs, object{base + "/pods", s.linuxPod(learnerVM, false)}, service(learnerVM))
		}
		objs = append(objs, s.krObjects(ns, krNodes(c))...)
	}
	return append(objs, object{base + "/resourcequotas", map[string]any{
		"apiVersion": "v1", "kind": "ResourceQuota",
		"metadata": map[string]any{"name": "space"},
		"spec":     map[string]any{"hard": quota},
	}})
}

// vmMachines are the spec's machines that run as virtual machines.
func vmMachines(sp LabSpec) []SpecMachine {
	var out []SpecMachine
	for _, m := range sp.Machines {
		if !m.container() {
			out = append(out, m)
		}
	}
	return out
}

func osOf(sp LabSpec, name string) string {
	for _, m := range sp.Machines {
		if m.Name == name {
			return m.OS
		}
	}
	return ""
}

func hasNetwork(sp LabSpec, name string) bool {
	for _, n := range sp.Networks {
		if n.Name == name {
			return true
		}
	}
	return false
}

func hasMachine(sp LabSpec, name string) bool {
	for _, m := range sp.Machines {
		if m.Name == name {
			return true
		}
	}
	return false
}

// spacePolicy lets machines of the space talk to each other, to DNS and, when
// the lab allows it, to the internet, but never to other namespaces or the
// cluster's own networks.
func (s *Server) spacePolicy() map[string]any {
	gateway := map[string]any{
		"namespaceSelector": map[string]any{"matchLabels": map[string]string{"kubernetes.io/metadata.name": s.cfg.Namespace}},
		"podSelector":       map[string]any{"matchLabels": map[string]string{"app.kubernetes.io/name": "server-lab"}},
	}
	internet := s.cfg.Internet
	egress := []any{
		// VMs fetch the agent from the gateway and dial it back.
		map[string]any{"to": []any{gateway}},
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
			// The gateway reaches a kuberoot node's API to install it.
			"ingress": []any{map[string]any{"from": []any{map[string]any{"podSelector": map[string]any{}}, gateway}}},
			"egress":  egress,
		},
	}
}

func (s *Server) podMeta(name string) map[string]any {
	return map[string]any{"name": name, "labels": map[string]string{labelMachine: name, labelManaged: managedBy}}
}

// linuxPod is a machine of the linux template: the lab-node image, Alpine
// with the lesson packages and OpenRC as PID 1, as the machines in the browser.
func (s *Server) linuxPod(name string, netAdmin bool) map[string]any {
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
	if netAdmin {
		// Lab networks: the controller builds the VXLAN cards, and the learner
		// configures them (addresses, VLANs, bridges, nftables) as root of the machine.
		spec["containers"].([]any)[0].(map[string]any)["securityContext"] = map[string]any{"capabilities": map[string]any{"add": []string{"NET_ADMIN"}}}
	}
	if s.cfg.UserNamespaces {
		spec["hostUsers"] = false
	}
	if s.cfg.NodeSelector != nil {
		spec["nodeSelector"] = s.cfg.NodeSelector
	}
	return map[string]any{"apiVersion": "v1", "kind": "Pod", "metadata": s.podMeta(name), "spec": spec}
}

// specOf reads the spec a space was made from.
func specOf(ns namespace) LabSpec {
	var sp LabSpec
	_ = json.Unmarshal([]byte(ns.Metadata.Annotations[annSpec]), &sp)
	return sp
}

// status reads a space's machines; on Kubernetes, once every pod is ready,
// it builds the lab networks and links the kuberoot cluster's kubeconfig.
func (s *Server) status(ctx context.Context, id string) (*Space, error) {
	var ns namespace
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id, nil, &ns); err != nil {
		return nil, err
	}
	sp := &Space{ID: id, Key: ns.Metadata.Annotations[annKey], Provider: ns.Metadata.Annotations[annProvider], Created: ns.Metadata.Created}
	if t, err := time.Parse(time.RFC3339, ns.Metadata.Annotations[annLastActive]); err == nil {
		sp.IdleEnds = t.Add(s.cfg.Idle)
	}
	if sp.Provider == "byo" {
		sp.Machines, sp.Ready = s.agents.status(assignedOf(ns))
		return sp, nil
	}
	var pods podList
	if err := s.kube.Do(ctx, http.MethodGet, "/api/v1/namespaces/"+id+"/pods", nil, &pods); err != nil {
		return nil, err
	}
	sp.Ready = len(pods.Items) > 0
	ips := map[string]string{}
	assigned := assignedOf(ns)
	for _, p := range pods.Items {
		name := p.Metadata.Labels[labelMachine]
		if name == "" || name == krMedia || p.Status.Phase == "Succeeded" || p.Status.Phase == "Failed" {
			continue // CDI's importer, the media server, a launcher that ended
		}
		m := MachineStatus{Name: name, IP: p.Status.PodIP, Phase: p.Status.Phase}
		ips[m.Name] = p.Status.PodIP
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
		if os := osOf(specOf(ns), name); os == "installer" && m.Ready {
			// Its console is read from the start, so a reboot and the installed system's login are seen.
			s.hub(id, name)
			m.BootFrom = s.installerState(ctx, ns, name, assigned[name])
			if m.BootFrom == "" {
				m.Ready, m.Note = false, "booting the installer media"
			}
		} else if agent := assigned[name]; agent != "" && m.Ready {
			// A VM is ready for the lesson once its agent has dialled in.
			if _, err := s.agents.conn(agent); err != nil {
				m.Ready, m.Note = false, "booting: the machine's agent has not connected yet"
			}
		}
		if !m.Ready {
			sp.Ready = false
		}
		sp.Machines = append(sp.Machines, m)
	}
	sort.Slice(sp.Machines, func(i, j int) bool { return sp.Machines[i].Name < sp.Machines[j].Name })
	spec := specOf(ns)
	if sp.Ready && len(spec.Networks) > 0 && ns.Metadata.Annotations[annNetwork] != "done" {
		if err := s.buildNetworks(ctx, id, &spec, ips); err != nil {
			sp.Ready = false
			sp.Machines = append(sp.Machines, MachineStatus{Name: "network", Phase: "Pending", Note: err.Error()})
		}
	}
	if sp.Ready && spec.Cluster != nil && spec.Cluster.Flavour == "kuberoot" {
		if err := s.linkKubeconfig(ctx, id, ips, krNodes(spec.Cluster)); err != nil {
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

// buildNetworks runs each machine's network script once (network.go) and
// marks the space; a machine that already has its cards is left alone.
func (s *Server) buildNetworks(ctx context.Context, id string, spec *LabSpec, ips map[string]string) error {
	// A machine whose agent dropped mid-way must not hold the status call: the next poll tries again.
	ctx, cancel := context.WithTimeout(ctx, 90*time.Second)
	defer cancel()
	for _, m := range spec.Machines {
		if len(m.NICs) == 0 {
			continue
		}
		if _, _, code, err := s.runOn(ctx, id, m.Name, "test -e /etc/dt/network-done", ""); err == nil && code == 0 {
			continue
		}
		_, se, code, err := s.runOn(ctx, id, m.Name, networkScript(spec, m, ips), "")
		if err != nil {
			return fmt.Errorf("%s: %w", m.Name, err)
		}
		if code != 0 {
			return fmt.Errorf("%s: network: %s", m.Name, strings.TrimSpace(se))
		}
	}
	return s.kube.Do(ctx, http.MethodPatch, "/api/v1/namespaces/"+id, map[string]any{"metadata": map[string]any{"annotations": map[string]string{annNetwork: "done"}}}, nil)
}

// linkKubeconfig installs the kuberoot nodes when they are new (krnode.go),
// joins the further ones to kr-1's cluster, and copies kr-1's admin
// kubeconfig into the learner machine once, pointed at the kr-1 Service;
// the API server's certificate names "kubernetes".
func (s *Server) linkKubeconfig(ctx context.Context, id string, ips map[string]string, nodes int) error {
	if _, _, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"test", "-s", "/root/.kube/config"}, nil); err == nil && code == 0 {
		return nil
	}
	nodeIP := ips[kuberootVM]
	if nodeIP == "" {
		return fmt.Errorf("the kuberoot node has no address yet")
	}
	cfg, err := s.krInstall(ctx, id, nodeIP)
	if err != nil {
		return err
	}
	if cfg == "" {
		return fmt.Errorf("the kuberoot node is installing")
	}
	if nodes > 1 {
		cp, err := s.krClient(ctx, id, nodeIP)
		if err != nil {
			return err
		}
		for n := 2; n <= nodes; n++ {
			ip := ips[krVM(n)]
			if ip == "" {
				return fmt.Errorf("%s has no address yet", krVM(n))
			}
			c, err := s.krClient(ctx, id, ip)
			if err != nil {
				return err
			}
			joined, err := krJoin(ctx, cp, c, n)
			if err != nil {
				return err
			}
			if !joined {
				return fmt.Errorf("%s is joining the cluster", krVM(n))
			}
		}
	}
	// The course's own repository (charts.example.test) is served in every
	// space; with no internet, the copies of the public ones too.
	if err := s.offlineCharts(ctx, id, !s.cfg.Internet); err != nil {
		return err
	}
	cfg = regexp.MustCompile(`(?m)^\s*tls-server-name:.*\n`).ReplaceAllString(cfg, "")
	cfg = regexp.MustCompile(`(?m)^(\s*)server: https://\S+`).ReplaceAllString(cfg, "${1}server: https://"+kuberootVM+":6443\n${1}tls-server-name: kubernetes")
	_, se, code, err := s.kube.Run(ctx, id, learnerVM, container, []string{"/bin/sh", "-c", "mkdir -p /root/.kube && cat > /root/.kube/config && chmod 600 /root/.kube/config"}, []byte(cfg))
	if err != nil {
		return err
	}
	if code != 0 {
		return fmt.Errorf("write kubeconfig: %s", se)
	}
	return nil
}

// runOn runs a root command on a machine of a space: through its agent for a
// VM or a registered server, through the API server's exec for a pod.
func (s *Server) runOn(ctx context.Context, id, machine, cmd, stdin string) (string, string, int, error) {
	agent, err := s.agentFor(ctx, id, machine)
	if err != nil {
		return "", "", -1, err
	}
	if agent != "" {
		r, err := s.agents.call(ctx, agent, agentMsg{Op: "exec", Cmd: cmd, Stdin: stdin})
		return r.Out, r.Err, r.Exit, err
	}
	if stdin != "" {
		cmd = fmt.Sprintf("head -c %d | { %s\n}", len(stdin), cmd)
	}
	return s.kube.Run(ctx, id, machine, container, []string{"/bin/sh", "-c", cmd}, []byte(stdin))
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
	s.agents.release(id)
	s.dropHubs(id)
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
