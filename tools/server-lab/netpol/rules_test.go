package main

import (
	"encoding/json"
	"strings"
	"testing"
)

func pod(ns, name, ip string, labels map[string]string) Pod {
	var p Pod
	p.Metadata = meta{Name: name, Namespace: ns, Labels: labels}
	p.Status.PodIP = ip
	p.Status.Phase = "Running"
	return p
}

func policy(t *testing.T, ns, spec string) Policy {
	t.Helper()
	var p Policy
	if err := json.Unmarshal([]byte(`{"metadata":{"name":"p","namespace":"`+ns+`"},"spec":`+spec+`}`), &p); err != nil {
		t.Fatal(err)
	}
	return p
}

// The lesson's cluster: shop, pay and dev, each with a client; pay serves on 80.
func lessonState(pols ...Policy) State {
	ns := func(n string) Namespace {
		return Namespace{Metadata: meta{Name: n, Labels: map[string]string{"kubernetes.io/metadata.name": n}}}
	}
	return State{
		Namespaces: []Namespace{ns("shop"), ns("pay"), ns("dev"), ns("kube-system")},
		Pods: []Pod{
			pod("shop", "client", "10.200.0.10", map[string]string{"role": "frontend"}),
			pod("pay", "pay-1", "10.200.0.20", map[string]string{"app": "pay"}),
			pod("pay", "client", "10.200.0.21", map[string]string{"role": "frontend"}),
			pod("dev", "client", "10.200.0.30", map[string]string{"role": "frontend"}),
			pod("kube-system", "coredns", "10.200.0.2", map[string]string{"k8s-app": "kube-dns"}),
		},
		Policies: pols,
	}
}

func TestDefaultDenyIngress(t *testing.T) {
	rs := Ruleset(lessonState(policy(t, "pay", `{"podSelector":{},"policyTypes":["Ingress"]}`)))
	for _, want := range []string{"ip daddr 10.200.0.20 drop", "ip daddr 10.200.0.21 drop", "ct state established,related accept", "type filter hook forward"} {
		if !strings.Contains(rs, want) {
			t.Fatalf("missing %q in\n%s", want, rs)
		}
	}
	if strings.Contains(rs, "10.200.0.10 drop") || strings.Contains(rs, "return") {
		t.Fatalf("only pay is isolated, and nothing is allowed:\n%s", rs)
	}
}

func TestAndFormAllowsFrontendFromShopOnly(t *testing.T) {
	rs := Ruleset(lessonState(policy(t, "pay", `{"podSelector":{"matchLabels":{"app":"pay"}},"ingress":[{"from":[{"namespaceSelector":{"matchLabels":{"kubernetes.io/metadata.name":"shop"}},"podSelector":{"matchLabels":{"role":"frontend"}}}],"ports":[{"port":80}]}]}`)))
	want := "ip daddr 10.200.0.20 ip saddr { 10.200.0.10 } meta l4proto tcp th dport 80 return"
	if !strings.Contains(rs, want) {
		t.Fatalf("missing %q in\n%s", want, rs)
	}
	if strings.Contains(rs, "10.200.0.21 }") || strings.Contains(rs, "10.200.0.30") {
		t.Fatalf("the AND form lets in frontends of shop only:\n%s", rs)
	}
}

func TestOrFormAllowsEveryFrontendAndShop(t *testing.T) {
	rs := Ruleset(lessonState(policy(t, "pay", `{"podSelector":{"matchLabels":{"app":"pay"}},"ingress":[{"from":[{"namespaceSelector":{"matchLabels":{"kubernetes.io/metadata.name":"shop"}}},{"podSelector":{"matchLabels":{"role":"frontend"}}}]}]}`)))
	for _, want := range []string{"ip daddr 10.200.0.20 ip saddr { 10.200.0.10 } return", "ip daddr 10.200.0.20 ip saddr { 10.200.0.21 } return"} {
		if !strings.Contains(rs, want) {
			t.Fatalf("missing %q in\n%s", want, rs)
		}
	}
}

func TestEgressWithoutDNSAndWithIt(t *testing.T) {
	noDNS := Ruleset(lessonState(policy(t, "shop", `{"podSelector":{},"policyTypes":["Egress"],"egress":[{"to":[{"namespaceSelector":{"matchLabels":{"kubernetes.io/metadata.name":"pay"}},"podSelector":{"matchLabels":{"app":"pay"}}}],"ports":[{"port":80}]}]}`)))
	if !strings.Contains(noDNS, "ip saddr 10.200.0.10 ip daddr { 10.200.0.20 } meta l4proto tcp th dport 80 return") || !strings.Contains(noDNS, "ip saddr 10.200.0.10 drop") {
		t.Fatalf("egress to pay only:\n%s", noDNS)
	}
	dns := Ruleset(lessonState(policy(t, "shop", `{"podSelector":{},"policyTypes":["Egress"],"egress":[{"to":[{"namespaceSelector":{}}],"ports":[{"port":53,"protocol":"UDP"},{"port":53,"protocol":"TCP"}]}]}`)))
	if !strings.Contains(dns, "meta l4proto udp th dport 53 return") || !strings.Contains(dns, "10.200.0.2") {
		t.Fatalf("DNS to every namespace:\n%s", dns)
	}
}

func TestSelectorsAndBlocks(t *testing.T) {
	var s selector
	_ = json.Unmarshal([]byte(`{"matchExpressions":[{"key":"role","operator":"In","values":["frontend","api"]},{"key":"tier","operator":"DoesNotExist"}]}`), &s)
	if !s.matches(map[string]string{"role": "api"}) || s.matches(map[string]string{"role": "api", "tier": "x"}) || s.matches(map[string]string{}) {
		t.Fatal("matchExpressions")
	}
	rs := Ruleset(lessonState(policy(t, "pay", `{"podSelector":{},"ingress":[{"from":[{"ipBlock":{"cidr":"10.200.0.0/16","except":["10.200.0.30/32"]}}]}]}`)))
	if !strings.Contains(rs, "ip saddr 10.200.0.0/16 ip saddr != { 10.200.0.30/32 } return") {
		t.Fatalf("ipBlock:\n%s", rs)
	}
	// A pod on the host network and a finished pod are never isolated.
	st := lessonState(policy(t, "pay", `{"podSelector":{}}`))
	st.Pods[1].Spec.HostNetwork = true
	st.Pods[2].Status.Phase = "Succeeded"
	if rs := Ruleset(st); strings.Contains(rs, "drop") {
		t.Fatalf("host network and finished pods:\n%s", rs)
	}
}
