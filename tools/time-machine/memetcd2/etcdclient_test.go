//go:build etcdclient
// +build etcdclient

// Run inside a Kubernetes tree that vendors github.com/coreos/etcd/client
// (v1.2 to v1.5), GOPATH mode: go test -tags etcdclient ./cmd/time-machine/memetcd2

package memetcd2

import (
	"testing"
	"time"

	"github.com/coreos/etcd/client"
	"golang.org/x/net/context"
)

func TestEtcdClientV2(t *testing.T) {
	srv := newTestServer(t)
	c, err := client.New(client.Config{Endpoints: []string{srv.URL}})
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	if err := c.Sync(ctx); err != nil {
		t.Fatalf("sync: %v", err)
	}
	k := client.NewKeysAPI(c)
	if _, err := k.Set(ctx, "/registry/pods/default/a", "1", &client.SetOptions{PrevExist: client.PrevNoExist}); err != nil {
		t.Fatal(err)
	}
	_, err = k.Set(ctx, "/registry/pods/default/a", "1", &client.SetOptions{PrevExist: client.PrevNoExist})
	if e, ok := err.(client.Error); !ok || e.Code != client.ErrorCodeNodeExist {
		t.Fatalf("create existing: %v", err)
	}
	r, err := k.Get(ctx, "/registry/pods", &client.GetOptions{Recursive: true, Sort: true, Quorum: true})
	if err != nil || len(r.Node.Nodes) != 1 || len(r.Node.Nodes[0].Nodes) != 1 || r.Index != 1 {
		t.Fatalf("get: %+v %v", r, err)
	}
	if _, err := k.Set(ctx, "/registry/pods/default/a", "2", &client.SetOptions{PrevIndex: 7}); !client.IsKeyNotFound(err) {
		if e, ok := err.(client.Error); !ok || e.Code != client.ErrorCodeTestFailed {
			t.Fatalf("cas: %v", err)
		}
	}
	w := k.Watcher("/registry/pods", &client.WatcherOptions{AfterIndex: r.Index, Recursive: true})
	done := make(chan *client.Response, 1)
	go func() { ev, _ := w.Next(ctx); done <- ev }()
	time.Sleep(100 * time.Millisecond)
	k.Delete(ctx, "/registry/pods/default/a", &client.DeleteOptions{PrevIndex: 1})
	select {
	case ev := <-done:
		if ev == nil || ev.Action != "compareAndDelete" || ev.PrevNode == nil || ev.PrevNode.Value != "1" {
			t.Fatalf("watch: %+v", ev)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("watch did not return")
	}
	// An index older than the history is reported as cleared (Kubernetes relists).
	for i := 0; i < historySize+2; i++ {
		k.Set(ctx, "/x", "1", nil)
	}
	_, err = k.Watcher("/x", &client.WatcherOptions{AfterIndex: 1}).Next(ctx)
	if e, ok := err.(client.Error); !ok || e.Code != client.ErrorCodeEventIndexCleared {
		t.Fatalf("cleared: %v", err)
	}
	if _, err := k.Get(ctx, "/nope", nil); !client.IsKeyNotFound(err) {
		t.Fatalf("missing: %v", err)
	}
}
