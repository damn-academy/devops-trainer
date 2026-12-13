//go:build goetcd
// +build goetcd

// Run inside a Kubernetes tree that vendors github.com/coreos/go-etcd
// (v0.2 to v1.1), GOPATH mode: go test -tags goetcd ./cmd/time-machine/memetcd2

package memetcd2

import (
	"net/http/httptest"
	"testing"
	"time"

	"github.com/coreos/go-etcd/etcd"
)

func TestGoEtcdClient(t *testing.T) {
	srv := newTestServer(t)
	c := etcd.NewClient([]string{srv.URL})
	if _, err := c.Set("/registry/pods/a", "1", 0); err != nil {
		t.Fatal(err)
	}
	r, err := c.Get("/registry/pods", true, true)
	if err != nil || len(r.Node.Nodes) != 1 || r.Node.Nodes[0].Value != "1" || r.EtcdIndex != 1 {
		t.Fatalf("get: %+v %v", r, err)
	}
	if _, err := c.Create("/registry/pods/a", "2", 0); err == nil || err.(*etcd.EtcdError).ErrorCode != 105 {
		t.Fatalf("create existing: %v", err)
	}
	if _, err := c.CompareAndSwap("/registry/pods/a", "2", 0, "", 99); err == nil || err.(*etcd.EtcdError).ErrorCode != 101 {
		t.Fatalf("cas: %v", err)
	}
	r, err = c.CompareAndSwap("/registry/pods/a", "2", 0, "1", 1)
	if err != nil || r.Node.ModifiedIndex != 2 {
		t.Fatalf("cas ok: %+v %v", r, err)
	}
	if r, err = c.CreateInOrder("/q", "x", 0); err != nil || r.Node.Key != "/q/00000000000000000003" {
		t.Fatalf("in order: %+v %v", r, err)
	}
	receiver := make(chan *etcd.Response, 4)
	stop := make(chan bool)
	go c.Watch("/registry/pods", 0, true, receiver, stop)
	time.Sleep(100 * time.Millisecond)
	c.Set("/registry/pods/b", "3", 0)
	c.Delete("/registry/pods/a", false)
	for _, want := range []string{"set", "delete"} {
		select {
		case ev := <-receiver:
			if ev.Action != want {
				t.Fatalf("watch: %s, want %s", ev.Action, want)
			}
		case <-time.After(2 * time.Second):
			t.Fatalf("watch: no %s", want)
		}
	}
	close(stop)
	if _, err := c.Get("/nope", false, false); err == nil || err.(*etcd.EtcdError).ErrorCode != 100 {
		t.Fatalf("missing: %v", err)
	}
	if !c.SyncCluster() {
		t.Fatal("sync cluster")
	}
	_ = httptest.NewServer
}
