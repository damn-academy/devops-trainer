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

func TestValidate(t *testing.T) {
	s := &Server{cfg: Config{MaxMachines: 2}}
	ok := SpaceRequest{Key: "k", Template: "linux", Machines: []MachineSpec{{Name: "web"}, {Name: "client"}}}
	if err := s.validate(&ok); err != nil {
		t.Fatal(err)
	}
	for _, bad := range []SpaceRequest{
		{Key: "k", Template: "linux"},
		{Key: "k", Template: "linux", Machines: []MachineSpec{{Name: "Web"}}},
		{Key: "k", Template: "linux", Machines: []MachineSpec{{Name: "a"}, {Name: "a"}}},
		{Key: "k", Template: "kuberoot"},
		{Key: "", Template: "linux", Machines: []MachineSpec{{Name: "a"}}},
	} {
		if err := s.validate(&bad); err == nil {
			t.Errorf("validate(%+v) passed", bad)
		}
	}
	s.cfg.Kuberoot = true
	kr := SpaceRequest{Key: "k", Template: "kuberoot"}
	if err := s.validate(&kr); err != nil || len(kr.Machines) != 2 {
		t.Fatalf("kuberoot: %v %+v", err, kr.Machines)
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
		return len(spacePolicy(internet)["spec"].(map[string]any)["egress"].([]any))
	}
	if rules(true) != 3 || rules(false) != 2 {
		t.Fatalf("egress rules: %d with internet, %d without", rules(true), rules(false))
	}
}
