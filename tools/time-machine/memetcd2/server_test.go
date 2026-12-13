package memetcd2

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"
)

type resp struct {
	code int
	hdr  http.Header
	ev   map[string]interface{}
}

func do(t *testing.T, srv *httptest.Server, method, path string, form url.Values) resp {
	t.Helper()
	var body io.Reader
	u := srv.URL + path
	if form != nil && (method == "PUT" || method == "POST") {
		body = strings.NewReader(form.Encode())
	} else if form != nil {
		u += "?" + form.Encode()
	}
	req, _ := http.NewRequest(method, u, body)
	if body != nil {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	}
	r, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer r.Body.Close()
	out := resp{code: r.StatusCode, hdr: r.Header}
	b, _ := io.ReadAll(r.Body)
	if len(b) > 0 && b[0] == '{' {
		if err := json.Unmarshal(b, &out.ev); err != nil {
			t.Fatalf("%s %s: %v: %s", method, path, err, b)
		}
	}
	return out
}

func nodeOf(r resp) map[string]interface{} {
	n, _ := r.ev["node"].(map[string]interface{})
	return n
}

func num(v interface{}) int { f, _ := v.(float64); return int(f) }

func newTestServer(t *testing.T) *httptest.Server {
	s := NewServer()
	srv := httptest.NewServer(s)
	s.ClientURLs = []string{srv.URL}
	t.Cleanup(func() { srv.Close(); s.Store.Close() })
	return srv
}

func TestSetGetCreateUpdate(t *testing.T) {
	srv := newTestServer(t)
	r := do(t, srv, "PUT", "/v2/keys/a/b", url.Values{"value": {"1"}})
	if r.code != 201 || r.ev["action"] != "set" || nodeOf(r)["value"] != "1" || num(nodeOf(r)["modifiedIndex"]) != 1 {
		t.Fatalf("set: %d %v", r.code, r.ev)
	}
	if r.hdr.Get("X-Etcd-Index") != "1" || r.hdr.Get("X-Raft-Term") == "" || r.hdr.Get("X-Raft-Index") == "" {
		t.Fatalf("headers: %v", r.hdr)
	}
	r = do(t, srv, "PUT", "/v2/keys/a/b", url.Values{"value": {"2"}})
	if r.code != 200 || r.ev["prevNode"].(map[string]interface{})["value"] != "1" {
		t.Fatalf("replace: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/a/b", url.Values{"value": {"3"}, "prevExist": {"false"}})
	if r.code != 412 || num(r.ev["errorCode"]) != 105 || r.ev["cause"] != "/a/b" || num(r.ev["index"]) != 2 {
		t.Fatalf("create existing: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/a/c", url.Values{"value": {"3"}, "prevExist": {"true"}})
	if r.code != 404 || num(r.ev["errorCode"]) != 100 {
		t.Fatalf("update missing: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/a/b", url.Values{"value": {"4"}, "prevExist": {"true"}})
	if r.code != 200 || r.ev["action"] != "update" {
		t.Fatalf("update: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/a/b/c", url.Values{"value": {"x"}})
	if r.code != 400 || num(r.ev["errorCode"]) != 104 {
		t.Fatalf("file as dir: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/a", url.Values{"value": {"x"}})
	if r.code != 403 || num(r.ev["errorCode"]) != 102 {
		t.Fatalf("set on dir: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "GET", "/v2/keys/nope", nil)
	if r.code != 404 || r.ev["message"] != "Key not found" || r.hdr.Get("X-Etcd-Index") != "3" {
		t.Fatalf("get missing: %d %v %v", r.code, r.ev, r.hdr)
	}
}

func TestDirsListAndDelete(t *testing.T) {
	srv := newTestServer(t)
	for _, k := range []string{"z", "m", "a", "_hidden"} {
		do(t, srv, "PUT", "/v2/keys/d/"+k, url.Values{"value": {k}})
	}
	do(t, srv, "PUT", "/v2/keys/d/sub/x", url.Values{"value": {"x"}})
	r := do(t, srv, "GET", "/v2/keys/d", url.Values{"sorted": {"true"}})
	nodes := nodeOf(r)["nodes"].([]interface{})
	if len(nodes) != 4 {
		t.Fatalf("list: %v", r.ev)
	}
	keys := []string{}
	for _, n := range nodes {
		keys = append(keys, n.(map[string]interface{})["key"].(string))
	}
	if strings.Join(keys, ",") != "/d/a,/d/m,/d/sub,/d/z" {
		t.Fatalf("sorted keys: %v", keys)
	}
	if _, ok := nodes[2].(map[string]interface{})["nodes"]; ok {
		t.Fatalf("non-recursive list shows grandchildren: %v", nodes[2])
	}
	r = do(t, srv, "GET", "/v2/keys/d", url.Values{"recursive": {"true"}, "sorted": {"true"}})
	sub := nodeOf(r)["nodes"].([]interface{})[2].(map[string]interface{})
	if len(sub["nodes"].([]interface{})) != 1 {
		t.Fatalf("recursive: %v", sub)
	}
	r = do(t, srv, "DELETE", "/v2/keys/d", nil)
	if r.code != 403 || num(r.ev["errorCode"]) != 102 {
		t.Fatalf("delete dir without dir: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "DELETE", "/v2/keys/d", url.Values{"dir": {"true"}})
	if r.code != 403 || num(r.ev["errorCode"]) != 108 {
		t.Fatalf("delete non-empty dir: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "DELETE", "/v2/keys/d", url.Values{"recursive": {"true"}})
	if r.code != 200 || r.ev["action"] != "delete" || nodeOf(r)["dir"] != true {
		t.Fatalf("delete recursive: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "DELETE", "/v2/keys/", url.Values{"recursive": {"true"}})
	if num(r.ev["errorCode"]) != 107 {
		t.Fatalf("delete root: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/e", url.Values{"dir": {"true"}})
	if r.code != 201 || nodeOf(r)["dir"] != true {
		t.Fatalf("mkdir: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "GET", "/v2/keys/", nil)
	if nodeOf(r)["dir"] != true || nodeOf(r)["key"] != nil {
		t.Fatalf("root: %v", r.ev)
	}
}

func TestCompareAndSwapDelete(t *testing.T) {
	srv := newTestServer(t)
	do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"v1"}})
	r := do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"v2"}, "prevValue": {"nope"}})
	if r.code != 412 || num(r.ev["errorCode"]) != 101 || r.ev["cause"] != "[nope != v1]" {
		t.Fatalf("cas value: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"v2"}, "prevIndex": {"7"}})
	if r.ev["cause"] != "[7 != 1]" {
		t.Fatalf("cas index: %v", r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"v2"}, "prevIndex": {"1"}})
	if r.code != 200 || r.ev["action"] != "compareAndSwap" || num(nodeOf(r)["modifiedIndex"]) != 2 {
		t.Fatalf("cas: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"v2"}, "prevValue": {""}})
	if r.code != 400 || num(r.ev["errorCode"]) != 201 {
		t.Fatalf("empty prevValue: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "DELETE", "/v2/keys/k", url.Values{"prevIndex": {"1"}})
	if r.code != 412 {
		t.Fatalf("cad mismatch: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "DELETE", "/v2/keys/k", url.Values{"prevValue": {"v2"}})
	if r.code != 200 || r.ev["action"] != "compareAndDelete" {
		t.Fatalf("cad: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/k", url.Values{"value": {"x"}, "ttl": {"abc"}})
	if num(r.ev["errorCode"]) != 202 {
		t.Fatalf("ttl NaN: %v", r.ev)
	}
}

func TestInOrderAndTTL(t *testing.T) {
	srv := newTestServer(t)
	r := do(t, srv, "POST", "/v2/keys/q", url.Values{"value": {"a"}})
	if r.code != 201 || r.ev["action"] != "create" || nodeOf(r)["key"] != "/q/00000000000000000001" {
		t.Fatalf("post: %d %v", r.code, r.ev)
	}
	r = do(t, srv, "PUT", "/v2/keys/t", url.Values{"value": {"x"}, "ttl": {"1"}})
	if num(nodeOf(r)["ttl"]) != 1 || nodeOf(r)["expiration"] == nil {
		t.Fatalf("ttl: %v", r.ev)
	}
	idx := r.hdr.Get("X-Etcd-Index")
	w := make(chan resp, 1)
	go func() { w <- do(t, srv, "GET", "/v2/keys/t", url.Values{"wait": {"true"}, "waitIndex": {fmt.Sprint(num(nodeOf(r)["modifiedIndex"]) + 1)}}) }()
	select {
	case ev := <-w:
		if ev.ev["action"] != "expire" || ev.ev["prevNode"].(map[string]interface{})["value"] != "x" {
			t.Fatalf("expire event: %v", ev.ev)
		}
	case <-time.After(3 * time.Second):
		t.Fatalf("no expire after index %s", idx)
	}
	if r := do(t, srv, "GET", "/v2/keys/t", nil); r.code != 404 {
		t.Fatalf("expired key still there: %v", r.ev)
	}
	// refresh keeps the value and is not delivered to watchers
	do(t, srv, "PUT", "/v2/keys/r", url.Values{"value": {"keep"}, "ttl": {"5"}})
	r = do(t, srv, "PUT", "/v2/keys/r", url.Values{"refresh": {"true"}, "ttl": {"10"}, "prevExist": {"true"}})
	if nodeOf(r)["value"] != "keep" || num(nodeOf(r)["ttl"]) != 10 {
		t.Fatalf("refresh: %v", r.ev)
	}
}

func TestWatch(t *testing.T) {
	srv := newTestServer(t)
	do(t, srv, "PUT", "/v2/keys/w/a", url.Values{"value": {"1"}}) // 1
	do(t, srv, "PUT", "/v2/keys/x", url.Values{"value": {"1"}})   // 2
	do(t, srv, "PUT", "/v2/keys/w/b", url.Values{"value": {"1"}}) // 3
	// history: the first event at or after waitIndex under /w
	r := do(t, srv, "GET", "/v2/keys/w", url.Values{"wait": {"true"}, "recursive": {"true"}, "waitIndex": {"2"}})
	if nodeOf(r)["key"] != "/w/b" || r.hdr.Get("X-Etcd-Index") != "3" {
		t.Fatalf("history watch: %v %v", r.ev, r.hdr)
	}
	// future: blocks until the change
	w := make(chan resp, 1)
	go func() { w <- do(t, srv, "GET", "/v2/keys/w", url.Values{"wait": {"true"}, "recursive": {"true"}}) }()
	time.Sleep(100 * time.Millisecond)
	do(t, srv, "PUT", "/v2/keys/y", url.Values{"value": {"1"}})
	do(t, srv, "PUT", "/v2/keys/w/c/d", url.Values{"value": {"1"}})
	select {
	case ev := <-w:
		if nodeOf(ev)["key"] != "/w/c/d" {
			t.Fatalf("future watch: %v", ev.ev)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("watch did not return")
	}
	// a watch on a key below a deleted directory sees the delete
	go func() { w <- do(t, srv, "GET", "/v2/keys/w/c/d", url.Values{"wait": {"true"}}) }()
	time.Sleep(100 * time.Millisecond)
	do(t, srv, "DELETE", "/v2/keys/w", url.Values{"recursive": {"true"}})
	select {
	case ev := <-w:
		if ev.ev["action"] != "delete" || nodeOf(ev)["key"] != "/w" {
			t.Fatalf("delete watch: %v", ev.ev)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("delete watch did not return")
	}
	// history cleared
	for i := 0; i < historySize+5; i++ {
		do(t, srv, "PUT", "/v2/keys/z", url.Values{"value": {"1"}})
	}
	r = do(t, srv, "GET", "/v2/keys/z", url.Values{"wait": {"true"}, "waitIndex": {"2"}})
	if r.code != 400 || num(r.ev["errorCode"]) != 401 || !strings.HasPrefix(r.ev["cause"].(string), "the requested history has been cleared [") {
		t.Fatalf("cleared: %d %v", r.code, r.ev)
	}
}

func TestClusterEndpoints(t *testing.T) {
	srv := newTestServer(t)
	for _, p := range []string{"/version", "/health", "/v2/members", "/v2/stats/self", "/v2/stats/store", "/v2/stats/leader"} {
		if r := do(t, srv, "GET", p, nil); r.code != 200 || r.ev == nil {
			t.Fatalf("%s: %d %v", p, r.code, r.ev)
		}
	}
	r, _ := http.Get(srv.URL + "/v2/machines")
	b, _ := io.ReadAll(r.Body)
	if string(b) != srv.URL {
		t.Fatalf("machines: %q", b)
	}
}
