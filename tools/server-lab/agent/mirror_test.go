package main

import (
	"crypto/sha256"
	"crypto/x509"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// archive writes an OCI layout with one manifest named name and returns
// its directory, the manifest's digest and the layer's digest.
func archive(t *testing.T, name string) (string, string, string) {
	t.Helper()
	dir := t.TempDir()
	put := func(b []byte) string {
		s := sha256.Sum256(b)
		h := hex.EncodeToString(s[:])
		p := filepath.Join(dir, "blobs", "sha256", h)
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, b, 0o644); err != nil {
			t.Fatal(err)
		}
		return "sha256:" + h
	}
	layer := put([]byte("layer"))
	m, _ := json.Marshal(map[string]any{"schemaVersion": 2, "mediaType": "application/vnd.docker.distribution.manifest.v2+json", "layers": []map[string]any{{"digest": layer, "size": 5}}})
	md := put(m)
	idx, _ := json.Marshal(map[string]any{"schemaVersion": 2, "manifests": []map[string]any{{
		"mediaType": "application/vnd.docker.distribution.manifest.v2+json", "digest": md, "size": len(m),
		"annotations": map[string]string{RefAnnotation: name},
	}}})
	if err := os.WriteFile(filepath.Join(dir, "index.json"), idx, 0o644); err != nil {
		t.Fatal(err)
	}
	return dir, md, layer
}

func get(t *testing.T, h http.Handler, method, url string) *httptest.ResponseRecorder {
	t.Helper()
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest(method, url, nil))
	return w
}

func TestServesTheArchive(t *testing.T) {
	dir, md, layer := archive(t, "docker.io/library/nginx:alpine")
	if !Present(dir) || Present(t.TempDir()) {
		t.Fatal("Present")
	}
	r := &Registry{Dir: dir}
	if w := get(t, r, "GET", "/v2/"); w.Code != 200 || w.Header().Get("Docker-Distribution-API-Version") != "registry/2.0" {
		t.Fatalf("/v2/: %d", w.Code)
	}
	// kuberoot's containerd: the registry in the path (override_path).
	w := get(t, r, "GET", "/v2/docker.io/library/nginx/manifests/alpine")
	if w.Code != 200 || w.Header().Get("Docker-Content-Digest") != md || w.Header().Get("Content-Type") != "application/vnd.docker.distribution.manifest.v2+json" {
		t.Fatalf("manifest by tag: %d %v", w.Code, w.Header())
	}
	if w := get(t, r, "HEAD", "/v2/docker.io/library/nginx/manifests/"+md); w.Code != 200 {
		t.Fatalf("manifest by digest: %d", w.Code)
	}
	// _default: the repository alone, the registry in ns.
	if w := get(t, r, "GET", "/v2/nginx/manifests/alpine?ns=docker.io"); w.Code != 200 {
		t.Fatalf("manifest by ns: %d", w.Code)
	}
	if w := get(t, r, "GET", "/v2/docker.io/library/nginx/blobs/"+layer); w.Code != 200 || w.Body.String() != "layer" {
		t.Fatalf("blob: %d %q", w.Code, w.Body.String())
	}
	w = get(t, r, "GET", "/v2/docker.io/library/nginx/tags/list")
	body, _ := io.ReadAll(w.Body)
	if w.Code != 200 || string(body) != `{"name":"docker.io/library/nginx","tags":["alpine"]}`+"\n" {
		t.Fatalf("tags: %d %s", w.Code, body)
	}
	for _, u := range []string{
		"/v2/docker.io/library/nginx/manifests/latest",
		"/v2/docker.io/library/redis/manifests/alpine",
		"/v2/docker.io/library/nginx/blobs/sha256:" + "00000000000000000000000000000000000000000000000000000000000000ff",
		"/v2/docker.io/library/nginx/blobs/../../index.json",
		"/v2/../etc/manifests/x",
	} {
		if w := get(t, r, "GET", u); w.Code < 400 {
			t.Errorf("%s: %d", u, w.Code)
		}
	}
	if w := get(t, r, "PUT", "/v2/docker.io/library/nginx/manifests/alpine"); w.Code != http.StatusMethodNotAllowed {
		t.Errorf("PUT: %d", w.Code)
	}
}

func TestNoArchive(t *testing.T) {
	r := &Registry{Dir: t.TempDir()}
	if w := get(t, r, "GET", "/v2/docker.io/library/nginx/manifests/alpine"); w.Code != http.StatusServiceUnavailable {
		t.Fatalf("%d", w.Code)
	}
}

func TestReadsAReplacedArchive(t *testing.T) {
	dir, _, _ := archive(t, "docker.io/library/nginx:alpine")
	r := &Registry{Dir: dir}
	if w := get(t, r, "GET", "/v2/docker.io/library/redis/manifests/alpine"); w.Code != http.StatusNotFound {
		t.Fatalf("before: %d", w.Code)
	}
	other, _, _ := archive(t, "docker.io/library/redis:alpine")
	raw, _ := os.ReadFile(filepath.Join(other, "index.json"))
	_ = os.WriteFile(filepath.Join(dir, "index.json"), raw, 0o644)
	_ = os.Chtimes(filepath.Join(dir, "index.json"), time.Now().Add(time.Minute), time.Now().Add(time.Minute))
	if refs, _ := r.Refs(); len(refs) != 1 || refs[0] != "docker.io/library/redis:alpine" {
		t.Fatalf("refs after replacing the archive: %v", refs)
	}
}

func TestChartsTLS(t *testing.T) {
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, "charts.example.org", "charts"), 0o755); err != nil {
		t.Fatal(err)
	}
	cert, caPEM, err := chartCert(chartHosts(dir))
	if err != nil {
		t.Fatal(err)
	}
	pool := x509.NewCertPool()
	if !pool.AppendCertsFromPEM(caPEM) {
		t.Fatal("bad CA")
	}
	leaf, _ := x509.ParseCertificate(cert.Certificate[0])
	if _, err := leaf.Verify(x509.VerifyOptions{DNSName: "charts.example.org", Roots: pool}); err != nil {
		t.Fatal(err)
	}
}
