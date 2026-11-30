package main

import (
	"testing"

	"github.com/google/go-containerregistry/pkg/name"
)

func TestSplitAlias(t *testing.T) {
	dst, src := splitAlias("docker.io/trainer/web:1.0=ghcr.io/damn-academy/trainer/web:1.0")
	if dst != "docker.io/trainer/web:1.0" || src != "ghcr.io/damn-academy/trainer/web:1.0" {
		t.Fatalf("got %q %q", dst, src)
	}
	if dst, src := splitAlias("registry.k8s.io/pause:3.10.2"); dst != "" || src != "registry.k8s.io/pause:3.10.2" {
		t.Fatalf("got %q %q", dst, src)
	}
	d, err := name.NewTag("trainer/client:latest")
	if err != nil {
		t.Fatal(err)
	}
	if got := mirrorName(d); got != "docker.io/trainer/client:latest" {
		t.Fatalf("mirror name %q", got)
	}
}
