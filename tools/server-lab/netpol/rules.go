package main

// The rules: from the cluster's pods, namespaces and NetworkPolicies to one
// nftables table. Everything here is pure, so the tests can feed it objects
// and read the ruleset.

import (
	"fmt"
	"net/netip"
	"sort"
	"strconv"
	"strings"
)

// Table is the nftables table the agent owns.
const Table = "dt_netpol"

type meta struct {
	Name      string            `json:"name"`
	Namespace string            `json:"namespace"`
	Labels    map[string]string `json:"labels"`
	Deleting  *string           `json:"deletionTimestamp"`
}

type selector struct {
	MatchLabels      map[string]string `json:"matchLabels"`
	MatchExpressions []struct {
		Key      string   `json:"key"`
		Operator string   `json:"operator"`
		Values   []string `json:"values"`
	} `json:"matchExpressions"`
}

// matches reports whether labels satisfy the selector; an empty selector selects everything.
func (s *selector) matches(labels map[string]string) bool {
	if s == nil {
		return true
	}
	for k, v := range s.MatchLabels {
		if labels[k] != v {
			return false
		}
	}
	for _, e := range s.MatchExpressions {
		v, ok := labels[e.Key]
		in := false
		for _, x := range e.Values {
			in = in || (ok && v == x)
		}
		switch e.Operator {
		case "In":
			if !in {
				return false
			}
		case "NotIn":
			if in {
				return false
			}
		case "Exists":
			if !ok {
				return false
			}
		case "DoesNotExist":
			if ok {
				return false
			}
		default:
			return false
		}
	}
	return true
}

// Pod is what the rules need of a pod.
type Pod struct {
	Metadata meta `json:"metadata"`
	Spec     struct {
		HostNetwork bool `json:"hostNetwork"`
		Containers  []struct {
			Ports []struct {
				Name          string `json:"name"`
				ContainerPort int    `json:"containerPort"`
				Protocol      string `json:"protocol"`
			} `json:"ports"`
		} `json:"containers"`
	} `json:"spec"`
	Status struct {
		PodIP string `json:"podIP"`
		Phase string `json:"phase"`
	} `json:"status"`
}

// Namespace is what the rules need of a namespace.
type Namespace struct {
	Metadata meta `json:"metadata"`
}

type peer struct {
	PodSelector       *selector `json:"podSelector"`
	NamespaceSelector *selector `json:"namespaceSelector"`
	IPBlock           *struct {
		CIDR   string   `json:"cidr"`
		Except []string `json:"except"`
	} `json:"ipBlock"`
}

type port struct {
	Protocol string `json:"protocol"`
	Port     any    `json:"port"`
	EndPort  int    `json:"endPort"`
}

type rule struct {
	From  []peer `json:"from"`
	To    []peer `json:"to"`
	Ports []port `json:"ports"`
}

// Policy is a NetworkPolicy.
type Policy struct {
	Metadata meta `json:"metadata"`
	Spec     struct {
		PodSelector selector `json:"podSelector"`
		PolicyTypes []string `json:"policyTypes"`
		Ingress     []rule   `json:"ingress"`
		Egress      []rule   `json:"egress"`
	} `json:"spec"`
}

// types are the policy's directions: as given, or Ingress, plus Egress when it has egress rules.
func (p *Policy) types() (in, out bool) {
	if len(p.Spec.PolicyTypes) == 0 {
		return true, len(p.Spec.Egress) > 0
	}
	for _, t := range p.Spec.PolicyTypes {
		in = in || t == "Ingress"
		out = out || t == "Egress"
	}
	return in, out
}

// State is the cluster as the agent read it.
type State struct {
	Pods       []Pod
	Namespaces []Namespace
	Policies   []Policy
}

func (st *State) nsLabels(name string) map[string]string {
	for _, n := range st.Namespaces {
		if n.Metadata.Name == name {
			return n.Metadata.Labels
		}
	}
	return map[string]string{"kubernetes.io/metadata.name": name}
}

// live are the pods a policy applies to: running in the pod network.
func (st *State) live() []Pod {
	var out []Pod
	for _, p := range st.Pods {
		if p.Spec.HostNetwork || p.Status.PodIP == "" || p.Metadata.Deleting != nil || p.Status.Phase == "Succeeded" || p.Status.Phase == "Failed" {
			continue
		}
		if _, err := netip.ParseAddr(p.Status.PodIP); err != nil || strings.Contains(p.Status.PodIP, ":") {
			continue
		}
		out = append(out, p)
	}
	return out
}

// peerMatch is a peer as nftables address matches: pod addresses, or a CIDR without its exceptions.
type peerMatch struct {
	addrs  []string
	cidr   string
	except []string
}

// peers resolves a rule's peers in the policy's namespace.
func (st *State) peers(pol *Policy, ps []peer, pods []Pod) []peerMatch {
	var out []peerMatch
	for _, p := range ps {
		if p.IPBlock != nil {
			out = append(out, peerMatch{cidr: p.IPBlock.CIDR, except: p.IPBlock.Except})
			continue
		}
		var addrs []string
		for _, q := range pods {
			ns := q.Metadata.Namespace
			if p.NamespaceSelector == nil {
				if ns != pol.Metadata.Namespace {
					continue
				}
			} else if !p.NamespaceSelector.matches(st.nsLabels(ns)) {
				continue
			}
			if p.PodSelector != nil && !p.PodSelector.matches(q.Metadata.Labels) {
				continue
			}
			addrs = append(addrs, q.Status.PodIP)
		}
		// A peer that selects no pod still counts: it allows nothing.
		out = append(out, peerMatch{addrs: addrs})
	}
	return out
}

// portMatches are a rule's ports as nftables matches for the pod they lead to; nil for any port.
func portMatches(ports []port, target Pod) []string {
	if len(ports) == 0 {
		return nil
	}
	var out []string
	for _, p := range ports {
		proto := strings.ToLower(p.Protocol)
		if proto == "" {
			proto = "tcp"
		}
		switch v := p.Port.(type) {
		case nil:
			out = append(out, fmt.Sprintf("meta l4proto %s", proto))
		case float64:
			if p.EndPort > 0 {
				out = append(out, fmt.Sprintf("meta l4proto %s th dport %d-%d", proto, int(v), p.EndPort))
			} else {
				out = append(out, fmt.Sprintf("meta l4proto %s th dport %d", proto, int(v)))
			}
		case string:
			if n, err := strconv.Atoi(v); err == nil {
				out = append(out, fmt.Sprintf("meta l4proto %s th dport %d", proto, n))
				continue
			}
			// A named port: the target's container port of that name.
			for _, c := range target.Spec.Containers {
				for _, cp := range c.Ports {
					cproto := strings.ToLower(cp.Protocol)
					if cproto == "" {
						cproto = "tcp"
					}
					if cp.Name == v && cproto == proto {
						out = append(out, fmt.Sprintf("meta l4proto %s th dport %d", proto, cp.ContainerPort))
					}
				}
			}
		}
	}
	if out == nil {
		out = []string{"meta l4proto 255 th dport 0"} // named ports that resolve to nothing allow nothing
	}
	return out
}

// Ruleset is the whole table for the state: for every pod a policy
// isolates in a direction, the traffic its policies allow returns and the
// rest is dropped; replies of allowed connections pass.
func Ruleset(st State) string {
	pods := st.live()
	var in, out []string
	for _, target := range pods {
		ip := target.Status.PodIP
		isoIn, isoOut := false, false
		var allowIn, allowOut []string
		for i := range st.Policies {
			pol := &st.Policies[i]
			if pol.Metadata.Namespace != target.Metadata.Namespace || !pol.Spec.PodSelector.matches(target.Metadata.Labels) {
				continue
			}
			ti, to := pol.types()
			if ti {
				isoIn = true
				for _, r := range pol.Spec.Ingress {
					allowIn = append(allowIn, allows("ip daddr "+ip, "ip saddr", st.peers(pol, r.From, pods), r.From == nil, portMatches(r.Ports, target))...)
				}
			}
			if to {
				isoOut = true
				for _, r := range pol.Spec.Egress {
					// Egress ports are those of the destination; a named port is resolved per destination pod.
					peers := st.peers(pol, r.To, pods)
					allowOut = append(allowOut, egressAllows(ip, peers, r.To == nil, r.Ports, pods)...)
				}
			}
		}
		if isoIn {
			in = append(in, allowIn...)
			in = append(in, fmt.Sprintf("ip daddr %s drop", ip))
		}
		if isoOut {
			out = append(out, allowOut...)
			out = append(out, fmt.Sprintf("ip saddr %s drop", ip))
		}
	}
	var b strings.Builder
	fmt.Fprintf(&b, "table inet %s {\n", Table)
	b.WriteString("\tchain ingress {\n")
	for _, r := range in {
		fmt.Fprintf(&b, "\t\t%s\n", r)
	}
	b.WriteString("\t}\n\tchain egress {\n")
	for _, r := range out {
		fmt.Fprintf(&b, "\t\t%s\n", r)
	}
	b.WriteString("\t}\n\tchain forward {\n\t\ttype filter hook forward priority filter + 5; policy accept;\n\t\tct state established,related accept\n\t\tjump egress\n\t\tjump ingress\n\t}\n}\n")
	return b.String()
}

// allows are the rules that let traffic through: own matches the pod the
// policy isolates, peers the other side (any when anyPeer).
func allows(own, field string, peers []peerMatch, anyPeer bool, ports []string) []string {
	var sides []string
	if anyPeer {
		sides = []string{""}
	}
	for _, p := range peers {
		switch {
		case p.cidr != "":
			s := fmt.Sprintf(" %s %s", field, p.cidr)
			if len(p.except) > 0 {
				s += fmt.Sprintf(" %s != { %s }", field, strings.Join(p.except, ", "))
			}
			sides = append(sides, s)
		case len(p.addrs) > 0:
			a := append([]string(nil), p.addrs...)
			sort.Strings(a)
			sides = append(sides, fmt.Sprintf(" %s { %s }", field, strings.Join(a, ", ")))
		}
	}
	var out []string
	for _, s := range sides {
		if ports == nil {
			out = append(out, own+s+" return")
			continue
		}
		for _, pm := range ports {
			out = append(out, own+s+" "+pm+" return")
		}
	}
	return out
}

// egressAllows are allows for egress, with ports resolved against each destination pod.
func egressAllows(ip string, peers []peerMatch, anyPeer bool, ports []port, pods []Pod) []string {
	own := "ip saddr " + ip
	named := false
	for _, p := range ports {
		if s, ok := p.Port.(string); ok {
			if _, err := strconv.Atoi(s); err != nil {
				named = true
			}
		}
	}
	if !named {
		return allows(own, "ip daddr", peers, anyPeer, portMatches(ports, Pod{}))
	}
	// Named ports: one peer per destination pod, with that pod's port numbers.
	var out []string
	for _, p := range peers {
		if p.cidr != "" {
			out = append(out, allows(own, "ip daddr", []peerMatch{p}, false, portMatches(ports, Pod{}))...)
			continue
		}
		for _, a := range p.addrs {
			for _, q := range pods {
				if q.Status.PodIP == a {
					out = append(out, allows(own, "ip daddr", []peerMatch{{addrs: []string{a}}}, false, portMatches(ports, q))...)
				}
			}
		}
	}
	if anyPeer {
		for _, q := range pods {
			out = append(out, allows(own, "ip daddr", []peerMatch{{addrs: []string{q.Status.PodIP}}}, false, portMatches(ports, q))...)
		}
	}
	return out
}
