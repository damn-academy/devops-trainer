package main

import (
	"context"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestSlug(t *testing.T) {
	for in, want := range map[string]string{"Maria Ivanova": "maria-ivanova", "--": "x", "a_b.c": "a-b-c", "ЖЖ": "x"} {
		if got := slug(in, 20); got != want {
			t.Errorf("slug(%q) = %q, want %q", in, got, want)
		}
	}
	if got := slug(strings.Repeat("a", 40), 20); len(got) != 20 {
		t.Errorf("slug is %d long", len(got))
	}
}

func TestSpaceIDIsStableAndValid(t *testing.T) {
	s := &Server{cfg: Config{Prefix: "dsl"}}
	maria := Identity{ID: "oidc:https://sso#123", Name: "Maria"}
	a, b := s.spaceID(maria, "linux.web/lab"), s.spaceID(maria, "linux.web/lab")
	if a != b || len(a) > 63 || !strings.HasPrefix(a, "dsl-maria-") {
		t.Fatalf("spaceID: %q %q", a, b)
	}
	if s.spaceID(maria, "other") == a || s.spaceID(Identity{ID: "oidc:https://sso#124", Name: "Maria"}, "linux.web/lab") == a {
		t.Fatal("spaceID collides")
	}
}

func TestValidateSpec(t *testing.T) {
	s := &Server{cfg: Config{MaxMachines: 3}}
	alpine := func(n string) SpecMachine { return SpecMachine{Name: n, OS: "alpine"} }
	ok := SpaceRequest{Key: "k", Spec: LabSpec{ID: "x", Machines: []SpecMachine{alpine("web"), alpine("client")}}}
	if err := s.validate(&ok); err != nil || ok.Provider != "kubernetes" {
		t.Fatal(err, ok.Provider)
	}
	disk := alpine("d")
	disk.Needs.Disks = append(disk.Needs.Disks, struct {
		SizeMB int `json:"sizeMB"`
	}{2048})
	for name, bad := range map[string]SpaceRequest{
		"empty":      {Key: "k"},
		"name":       {Key: "k", Spec: LabSpec{Machines: []SpecMachine{alpine("Web")}}},
		"twice":      {Key: "k", Spec: LabSpec{Machines: []SpecMachine{alpine("a"), alpine("a")}}},
		"no key":     {Spec: LabSpec{Machines: []SpecMachine{alpine("a")}}},
		"disks":      {Key: "k", Spec: LabSpec{Machines: []SpecMachine{disk}}},
		"ubuntu":     {Key: "k", Spec: LabSpec{Machines: []SpecMachine{{Name: "u", OS: "ubuntu"}}}},
		"kubeadm":    {Key: "k", Spec: LabSpec{Cluster: &SpecCluster{Flavour: "kubeadm", Nodes: 3}}},
		"no network": {Key: "k", Spec: LabSpec{Machines: []SpecMachine{{Name: "a", OS: "alpine", NICs: []SpecNIC{{Network: "lan"}}}}}},
		"byo":        {Key: "k", Provider: "byo", Spec: LabSpec{Machines: []SpecMachine{alpine("a")}}},
	} {
		if err := s.validate(&bad); err == nil {
			t.Errorf("%s: passed", name)
		}
	}
	s.cfg.Kuberoot, s.cfg.KubeVirt = true, true
	kr := SpaceRequest{Key: "k", Spec: LabSpec{Cluster: &SpecCluster{Flavour: "kuberoot", Nodes: 1}}}
	if err := s.validate(&kr); err != nil {
		t.Fatal(err)
	}
	kr3 := SpaceRequest{Key: "k", Spec: LabSpec{Cluster: &SpecCluster{Flavour: "kuberoot", Nodes: 3}}}
	if err := s.validate(&kr3); err != nil {
		t.Fatal("three kuberoot nodes:", err)
	}
	kr4 := SpaceRequest{Key: "k", Spec: LabSpec{Cluster: &SpecCluster{Flavour: "kuberoot", Nodes: 4}}}
	if err := s.validate(&kr4); err == nil {
		t.Fatal("four kuberoot nodes are refused")
	}
	if err := (&LabSpec{Machines: []SpecMachine{{Name: "kr-2", OS: "alpine"}}}).check(4); err == nil {
		t.Fatal("a machine may not take a kuberoot node's name")
	}
	s.cfg.MaxMachines = 4
	ka := SpaceRequest{Key: "k", Spec: LabSpec{Cluster: &SpecCluster{Flavour: "kubeadm", Nodes: 3}}}
	if err := s.validate(&ka); err != nil || len(ka.Spec.Machines) != 3 || ka.Spec.Machines[0].Name != "cp-1" {
		t.Fatalf("kubeadm: %v %+v", err, ka.Spec.Machines)
	}
	d := SpaceRequest{Key: "k", Spec: LabSpec{Machines: []SpecMachine{disk}}}
	if err := s.validate(&d); err != nil {
		t.Fatal("disks with KubeVirt:", err)
	}
}

func TestNetworkScript(t *testing.T) {
	sp := &LabSpec{
		Networks: []SpecNetwork{{Name: "lan", CIDR: "10.0.0.0/24"}},
		Machines: []SpecMachine{
			{Name: "a", OS: "alpine", NICs: []SpecNIC{{Network: "lan", Address: "10.0.0.21/24", MAC: "02:64:74:00:00:01", Port: &SpecPort{Mode: "access", VLAN: 10}}}},
			{Name: "b", OS: "alpine", NICs: []SpecNIC{{Network: "lan", Address: "10.0.0.22/24", Port: &SpecPort{Mode: "access", VLAN: 20}}}},
			{Name: "sw", OS: "alpine", NICs: []SpecNIC{{Network: "lan", Address: "10.0.0.23/24", Port: &SpecPort{Mode: "trunk", VLAN: 1, VLANs: []int{10, 20}}}}},
		},
	}
	ips := map[string]string{"a": "10.244.0.1", "b": "10.244.0.2", "sw": "10.244.0.3"}
	a := networkScript(sp, sp.Machines[0], ips)
	for _, want := range []string{"ip link add eth0 mtu $mtu type vxlan id 4106", "dst 10.244.0.3", "address 02:64:74:00:00:01", "ip addr add 10.0.0.21/24 dev eth0", "'10.0.0.22 b'"} {
		if !strings.Contains(a, want) {
			t.Errorf("a lacks %q:\n%s", want, a)
		}
	}
	if strings.Contains(a, "10.244.0.2") {
		t.Error("a floods VLAN 10 to b, whose port is VLAN 20")
	}
	sw := networkScript(sp, sp.Machines[2], ips)
	for _, want := range []string{"type bridge vlan_filtering 1", "vx0-10 mtu $mtu type vxlan id 4106", "vx0-20 mtu $mtu type vxlan id 4116", "bridge vlan add dev eth0 vid 10 self", "bridge vlan add dev eth0 vid 1 pvid untagged self"} {
		if !strings.Contains(sw, want) {
			t.Errorf("sw lacks %q:\n%s", want, sw)
		}
	}
}

func TestExitCode(t *testing.T) {
	if n, err := exitCode([]byte(`{"status":"Success"}`)); n != 0 || err != nil {
		t.Fatal(n, err)
	}
	n, err := exitCode([]byte(`{"status":"Failure","reason":"NonZeroExitCode","details":{"causes":[{"reason":"ExitCode","message":"3"}]}}`))
	if n != 3 || err != nil {
		t.Fatal(n, err)
	}
	if _, err := exitCode([]byte(`{"status":"Failure","message":"no such container"}`)); err == nil {
		t.Fatal("no error")
	}
}

func TestInvites(t *testing.T) {
	f := filepath.Join(t.TempDir(), "invites")
	_ = os.WriteFile(f, []byte("# comment\n0123456789abcdef maria\nshort ivan\n"), 0o600)
	a := &Auth{key: []byte("k"), ttl: time.Hour, invites: &invites{file: f}}
	if u, err := a.User(context.Background(), "0123456789abcdef"); err != nil || u.Name != "maria" || u.ID != "invite:maria" {
		t.Fatal(u, err)
	}
	if _, err := a.User(context.Background(), "short"); err == nil {
		t.Fatal("a short token was accepted")
	}
	if _, err := a.User(context.Background(), ""); err == nil {
		t.Fatal("an empty token was accepted")
	}
}

func TestSessions(t *testing.T) {
	a := &Auth{key: []byte("0123456789abcdef0123456789abcdef"), ttl: time.Hour, invites: &invites{}}
	id := Identity{ID: "oidc:x#1", Name: "maria"}
	tok := a.Session(id)
	if got, err := a.User(context.Background(), tok); err != nil || got != id {
		t.Fatal(got, err)
	}
	if _, err := a.User(context.Background(), tok[:len(tok)-2]+"xx"); err == nil {
		t.Fatal("a forged session was accepted")
	}
	a.ttl = -time.Minute
	if _, err := a.User(context.Background(), a.Session(id)); err == nil {
		t.Fatal("an expired session was accepted")
	}
}

// An issuer in a test server: discovery and JWKS; tokens are signed here.
func TestVerifyIDToken(t *testing.T) {
	key, _ := rsa.GenerateKey(rand.Reader, 2048)
	var srv *httptest.Server
	srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/.well-known/openid-configuration":
			_ = json.NewEncoder(w).Encode(map[string]string{"issuer": srv.URL, "authorization_endpoint": srv.URL + "/auth", "token_endpoint": srv.URL + "/token", "jwks_uri": srv.URL + "/keys"})
		case "/keys":
			e := big.NewInt(int64(key.E)).Bytes()
			_ = json.NewEncoder(w).Encode(map[string]any{"keys": []map[string]string{{"kty": "RSA", "kid": "k1", "use": "sig", "n": base64.RawURLEncoding.EncodeToString(key.N.Bytes()), "e": base64.RawURLEncoding.EncodeToString(e)}}})
		}
	}))
	defer srv.Close()
	o, err := NewOIDC(Config{OIDCIssuer: srv.URL, OIDCClientID: "lab", PublicURL: "https://lab", OIDCClaim: "preferred_username"})
	if err != nil {
		t.Fatal(err)
	}
	sign := func(claims map[string]any) string {
		h, _ := json.Marshal(map[string]string{"alg": "RS256", "kid": "k1"})
		c, _ := json.Marshal(claims)
		in := base64.RawURLEncoding.EncodeToString(h) + "." + base64.RawURLEncoding.EncodeToString(c)
		sum := sha256.Sum256([]byte(in))
		sig, _ := rsa.SignPKCS1v15(rand.Reader, key, crypto.SHA256, sum[:])
		return in + "." + base64.RawURLEncoding.EncodeToString(sig)
	}
	good := map[string]any{"iss": srv.URL, "aud": "lab", "sub": "42", "exp": time.Now().Add(time.Hour).Unix(), "nonce": "n"}
	if c, err := o.verify(context.Background(), sign(good)); err != nil || c["sub"] != "42" {
		t.Fatal(c, err)
	}
	for name, change := range map[string]map[string]any{
		"issuer":   {"iss": "https://evil"},
		"audience": {"aud": "other"},
		"expired":  {"exp": time.Now().Add(-time.Hour).Unix()},
	} {
		bad := map[string]any{}
		for k, v := range good {
			bad[k] = v
		}
		for k, v := range change {
			bad[k] = v
		}
		if _, err := o.verify(context.Background(), sign(bad)); err == nil {
			t.Errorf("%s: a bad token passed", name)
		}
	}
	tok := sign(good)
	if _, err := o.verify(context.Background(), tok[:len(tok)-4]+"AAAA"); err == nil {
		t.Error("a bad signature passed")
	}
}

func TestSpacePolicyInternet(t *testing.T) {
	t.Setenv("SL_INTERNET", "")
	if !loadConfig().Internet {
		t.Fatal("internet is on by default")
	}
	t.Setenv("SL_INTERNET", "false")
	if loadConfig().Internet {
		t.Fatal("SL_INTERNET=false is ignored")
	}
	rules := func(internet bool) int {
		s := &Server{cfg: Config{Internet: internet, Namespace: "lab"}}
		return len(s.spacePolicy()["spec"].(map[string]any)["egress"].([]any))
	}
	if rules(true) != 4 || rules(false) != 3 {
		t.Fatalf("egress rules: %d with internet, %d without", rules(true), rules(false))
	}
}

func TestVMI(t *testing.T) {
	s := &Server{cfg: Config{UbuntuDisk: "u", AlpineDisk: "a", VMMemoryMB: 1024, GatewayURL: "http://gw"}}
	m := SpecMachine{Name: "app-01", OS: "alpine"}
	m.Needs.Disks = append(m.Needs.Disks, struct {
		SizeMB int `json:"sizeMB"`
	}{2048})
	var objs []any
	for _, o := range s.vmObjects("dsl-x", m, "tok") {
		objs = append(objs, o.obj)
	}
	b, _ := json.Marshal(objs)
	for _, want := range []string{`"image":"a"`, `"capacity":"2048Mi"`, `"guest":"1024Mi"`, `/agent/download/`, `--name app-01`, `"masquerade":{}`, `app-01-cloudinit`} {
		if !strings.Contains(string(b), want) {
			t.Errorf("VMI lacks %s: %s", want, b)
		}
	}
}

func TestKuberootNodes(t *testing.T) {
	s := &Server{cfg: Config{KuberootMemoryMB: 2560, KuberootImage: "k"}}
	vmis := func(nodes int) []map[string]any {
		var out []map[string]any
		for _, o := range s.krObjects("ns", nodes) {
			if strings.HasSuffix(o.path, "/virtualmachineinstances") {
				out = append(out, o.obj.(map[string]any))
			}
		}
		return out
	}
	nic := func(vmi map[string]any) map[string]any {
		return vmi["spec"].(map[string]any)["domain"].(map[string]any)["devices"].(map[string]any)["interfaces"].([]any)[0].(map[string]any)
	}
	one := vmis(1)
	if len(one) != 1 || nic(one[0])["macAddress"] != "02:6b:72:00:00:01" || nic(one[0])["masquerade"] == nil {
		t.Fatalf("one node: %v", one)
	}
	three := vmis(3)
	if len(three) != 3 {
		t.Fatalf("three nodes: %d VMIs", len(three))
	}
	for i, v := range three {
		n := i + 1
		if v["metadata"].(map[string]any)["name"] != krVM(n) || nic(v)["macAddress"] != krMAC(n) || nic(v)["bridge"] == nil {
			t.Fatalf("node %d: %v", n, nic(v))
		}
	}
	// kuberoot names a node after its MAC's last three bytes: the checks' worker-N.
	if krNodeName(2) != "kuberoot-000002" || krMAC(2) != "02:6b:72:00:00:02" {
		t.Fatal(krNodeName(2), krMAC(2))
	}
	if krNodes(nil) != 1 || krNodes(&SpecCluster{Nodes: 2}) != 2 {
		t.Fatal("krNodes")
	}
}

func TestServedChartHosts(t *testing.T) {
	ls := "charts.example.test\ngithub.com\ntraefik.github.io\n"
	if got := servedHosts(ls, false); len(got) != 1 || got[0] != "charts.example.test" {
		t.Fatalf("online: %v", got)
	}
	if got := servedHosts(ls, true); len(got) != 3 {
		t.Fatalf("offline: %v", got)
	}
}

func TestSpecRejectsRiscv64(t *testing.T) {
	sp := LabSpec{Machines: []SpecMachine{{Name: "rv", OS: "alpine", Arch: "riscv64"}}}
	if err := sp.check(4); err == nil || !strings.Contains(err.Error(), "x86") {
		t.Fatalf("riscv64 machine: %v", err)
	}
	if err := (&LabSpec{Machines: []SpecMachine{{Name: "asm", OS: "alpine", Arch: "x86"}}}).check(4); err != nil {
		t.Fatalf("x86 machine: %v", err)
	}
}
