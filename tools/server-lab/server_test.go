package main

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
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
	a, b := s.spaceID("maria", "linux.web/lab"), s.spaceID("maria", "linux.web/lab")
	if a != b || len(a) > 63 || !strings.HasPrefix(a, "dsl-maria-") {
		t.Fatalf("spaceID: %q %q", a, b)
	}
	if s.spaceID("maria", "other") == a || s.spaceID("ivan", "linux.web/lab") == a {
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
	a := &invites{file: f}
	if u, err := a.User(context.Background(), "0123456789abcdef"); err != nil || u != "maria" {
		t.Fatal(u, err)
	}
	if _, err := a.User(context.Background(), "short"); err == nil {
		t.Fatal("a short token was accepted")
	}
	if _, err := a.User(context.Background(), ""); err == nil {
		t.Fatal("an empty token was accepted")
	}
}
