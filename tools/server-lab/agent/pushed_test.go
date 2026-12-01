package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func send(t *testing.T, h http.Handler, method, url, host string, body []byte) *httptest.ResponseRecorder {
	t.Helper()
	w := httptest.NewRecorder()
	req := httptest.NewRequest(method, url, bytes.NewReader(body))
	if host != "" {
		req.Host = host
	}
	h.ServeHTTP(w, req)
	return w
}

func digestOf(b []byte) string {
	s := sha256.Sum256(b)
	return "sha256:" + hex.EncodeToString(s[:])
}

func TestPushedImagesAreServedThroughTheMirror(t *testing.T) {
	dir, _, baseLayer := archive(t, "docker.io/trainer/web:1.1")
	push := &PushStore{Dir: t.TempDir(), Prefix: "registry.forge.edu"}
	tlsReg := &Registry{Dir: dir, Push: push, HostScoped: true}
	mirror := &Registry{Dir: dir, Push: push}
	const host = "registry.forge.edu"

	// A monolithic upload of the new layer.
	layer := []byte("the site's pages")
	if w := send(t, tlsReg, "POST", "/v2/team/site/blobs/uploads/?digest="+digestOf(layer), host, layer); w.Code != http.StatusCreated {
		t.Fatalf("monolithic upload: %d %s", w.Code, w.Body)
	}
	// The config in three steps: POST, PATCH, PUT.
	config := []byte(`{"architecture":"amd64","os":"linux","rootfs":{"type":"layers","diff_ids":[]}}`)
	w := send(t, tlsReg, "POST", "/v2/team/site/blobs/uploads/", host, nil)
	if w.Code != http.StatusAccepted {
		t.Fatalf("start upload: %d %s", w.Code, w.Body)
	}
	loc := w.Header().Get("Location")
	if w := send(t, tlsReg, "PATCH", loc, host, config[:10]); w.Code != http.StatusAccepted || w.Header().Get("Range") != "0-9" {
		t.Fatalf("patch: %d %q", w.Code, w.Header().Get("Range"))
	}
	if w := send(t, tlsReg, "PUT", loc+"?digest="+digestOf(config), host, config[10:]); w.Code != http.StatusCreated {
		t.Fatalf("finish upload: %d %s", w.Code, w.Body)
	}
	// A wrong digest is refused.
	if w := send(t, tlsReg, "POST", "/v2/team/site/blobs/uploads/?digest="+digestOf([]byte("x")), host, []byte("y")); w.Code != http.StatusBadRequest {
		t.Fatalf("bad digest: %d", w.Code)
	}
	m, _ := json.Marshal(map[string]any{
		"schemaVersion": 2, "mediaType": "application/vnd.oci.image.manifest.v1+json",
		"config": map[string]any{"digest": digestOf(config), "size": len(config)},
		"layers": []map[string]any{{"digest": baseLayer, "size": 5}, {"digest": digestOf(layer), "size": len(layer)}},
	})
	w = send(t, tlsReg, "PUT", "/v2/team/site/manifests/0123abcd", host, m)
	if w.Code != http.StatusCreated || w.Header().Get("Docker-Content-Digest") != digestOf(m) {
		t.Fatalf("manifest: %d %s", w.Code, w.Body)
	}

	// The node asks its mirror with the registry in ns; the base layer comes from the archive, the new one from the pushed store.
	if w := get(t, mirror, "GET", "/v2/team/site/manifests/0123abcd?ns=registry.forge.edu"); w.Code != 200 || w.Body.String() != string(m) || w.Header().Get("Content-Type") != "application/vnd.oci.image.manifest.v1+json" {
		t.Fatalf("pull manifest: %d %q", w.Code, w.Header().Get("Content-Type"))
	}
	for _, d := range []string{baseLayer, digestOf(layer), digestOf(config)} {
		if w := get(t, mirror, "GET", "/v2/team/site/blobs/"+d+"?ns=registry.forge.edu"); w.Code != 200 {
			t.Fatalf("pull blob %s: %d", d, w.Code)
		}
	}
	if w := get(t, mirror, "GET", "/v2/registry.forge.edu/team/site/tags/list"); !strings.Contains(w.Body.String(), "0123abcd") {
		t.Fatalf("tags: %s", w.Body)
	}
	// The tags survive a restart.
	again := &Registry{Dir: dir, Push: &PushStore{Dir: push.Dir, Prefix: push.Prefix}}
	if w := get(t, again, "GET", "/v2/team/site/manifests/0123abcd?ns=registry.forge.edu"); w.Code != 200 {
		t.Fatalf("after restart: %d", w.Code)
	}
	// Only the registry's own names take pushes, and a store-less mirror none.
	if w := send(t, mirror, "PUT", "/v2/docker.io/trainer/web/manifests/1.1", "", m); w.Code != http.StatusForbidden {
		t.Fatalf("push over the archive: %d", w.Code)
	}
	if w := send(t, &Registry{Dir: dir}, "POST", "/v2/registry.forge.edu/team/site/blobs/uploads/", "", nil); w.Code != http.StatusMethodNotAllowed {
		t.Fatalf("read-only mirror: %d", w.Code)
	}
}

func TestForgeTakesAPushAndServesAClone(t *testing.T) {
	git, err := exec.LookPath("git")
	if err != nil {
		t.Skip("no git")
	}
	f := &Forge{Dir: t.TempDir()}
	srv := httptest.NewServer(spaceTLS("", f, nil))
	defer srv.Close()
	if Repo("/team/site.git/info/refs") != "team/site.git" || Repo("/../x.git/info/refs") != "" || Repo("/a.git") != "" {
		t.Fatal("Repo")
	}
	run := func(dir string, args ...string) string {
		t.Helper()
		cmd := exec.Command(git, args...)
		cmd.Dir = dir
		// The test server's host stands in for forge.edu.
		cmd.Env = append(os.Environ(), "GIT_CONFIG_GLOBAL=/dev/null", "GIT_CONFIG_NOSYSTEM=1", "GIT_AUTHOR_NAME=a", "GIT_AUTHOR_EMAIL=a@b", "GIT_COMMITTER_NAME=a", "GIT_COMMITTER_EMAIL=a@b")
		out, err := cmd.CombinedOutput()
		if err != nil {
			t.Fatalf("git %v: %v\n%s", args, err, out)
		}
		return string(out)
	}
	src := t.TempDir()
	run(src, "init", "-q", "-b", "main")
	if err := os.WriteFile(filepath.Join(src, "a.txt"), []byte("hello\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	run(src, "add", "a.txt")
	run(src, "commit", "-q", "-m", "first")
	url := srv.URL + "/team/site.git"
	// The request goes to the forge only when its host is forge.edu.
	run(src, "-c", "http.extraHeader=Host: forge.edu", "push", "-q", url, "main")
	head := strings.TrimSpace(run(src, "rev-parse", "HEAD"))
	dst := t.TempDir()
	run(dst, "-c", "http.extraHeader=Host: forge.edu", "clone", "-q", url, "c")
	if got := strings.TrimSpace(run(filepath.Join(dst, "c"), "rev-parse", "HEAD")); got != head {
		t.Fatalf("clone HEAD %s, pushed %s", got, head)
	}
	if b, _ := os.ReadFile(filepath.Join(dst, "c", "a.txt")); string(b) != "hello\n" {
		t.Fatalf("clone content %q", b)
	}
}
