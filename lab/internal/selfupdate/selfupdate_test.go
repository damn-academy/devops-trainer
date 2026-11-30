package selfupdate

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// fakeBinary is a "dtlab" that prints its version, so Replace can run it.
func fakeBinary(version string) []byte {
	return []byte("#!/bin/sh\necho dtlab " + version + "\n")
}

func sums(files map[string][]byte) []byte {
	var b strings.Builder
	for name, data := range files {
		s := sha256.Sum256(data)
		b.WriteString(hex.EncodeToString(s[:]) + "  " + name + "\n")
	}
	return []byte(b.String())
}

func release(t *testing.T, files map[string][]byte) *httptest.Server {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		data, ok := files[strings.TrimPrefix(r.URL.Path, "/latest/")]
		if !ok {
			http.NotFound(w, r)
			return
		}
		w.Write(data)
	}))
	t.Cleanup(srv.Close)
	return srv
}

func TestNewer(t *testing.T) {
	for _, c := range []struct {
		a, b string
		want bool
	}{{"0.2.1", "0.3.0", true}, {"0.3.0", "0.3.0", false}, {"0.10.0", "0.9.9", false}, {"0.1.0-dev", "0.3.0", false}, {"1.0.0", "v1.0.1", true}} {
		if got := Newer(c.a, c.b); got != c.want {
			t.Errorf("Newer(%s, %s) = %v", c.a, c.b, got)
		}
	}
}

func TestUpdateFromARelease(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("the fake binary is a shell script")
	}
	bin := fakeBinary("0.3.0")
	files := map[string][]byte{"dtlab-linux-amd64": bin, "release.json": []byte(`{"platform":"0.1.0","dtlab":"0.3.0"}`)}
	files["SHA256SUMS"] = sums(map[string][]byte{"dtlab-linux-amd64": bin, "install.sh": []byte("x")})
	srv := release(t, files)
	u := &Updater{Base: srv.URL + "/latest", Client: srv.Client(), GOOS: "linux", GOARCH: "amd64"}
	r, err := u.Latest(context.Background())
	if err != nil || r.Version != "0.3.0" || r.Asset != "dtlab-linux-amd64" {
		t.Fatalf("Latest: %+v %v", r, err)
	}
	got, err := u.Download(context.Background(), r)
	if err != nil || string(got) != string(bin) {
		t.Fatalf("Download: %v", err)
	}
	exe := filepath.Join(t.TempDir(), "dtlab")
	os.WriteFile(exe, fakeBinary("0.2.1"), 0o755)
	if err := Replace(exe, got, "0.3.0"); err != nil {
		t.Fatal(err)
	}
	if now, _ := os.ReadFile(exe); string(now) != string(bin) {
		t.Fatal("the binary was not replaced")
	}
	// A binary that is not the promised version is not installed.
	if err := Replace(exe, fakeBinary("0.0.1"), "0.4.0"); err == nil {
		t.Fatal("installed a binary of the wrong version")
	}
}

func TestChecksumMismatchChangesNothing(t *testing.T) {
	files := map[string][]byte{"dtlab-linux-arm64": []byte("tampered"), "release.json": []byte(`{"dtlab":"0.3.0"}`)}
	files["SHA256SUMS"] = sums(map[string][]byte{"dtlab-linux-arm64": []byte("original")})
	srv := release(t, files)
	u := &Updater{Base: srv.URL + "/latest/", Client: srv.Client(), GOOS: "linux", GOARCH: "arm64"}
	r, _ := u.Latest(context.Background())
	if _, err := u.Download(context.Background(), r); err == nil || !strings.Contains(err.Error(), "SHA-256") {
		t.Fatalf("a tampered binary passed: %v", err)
	}
}

func TestLegacyReleaseIsKnownByItsTag(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/releases/latest/download/dtlab-darwin-arm64" {
			http.Redirect(w, r, "/releases/download/dtlab-v0.2.1/dtlab-darwin-arm64", http.StatusFound)
			return
		}
		http.NotFound(w, r)
	}))
	defer srv.Close()
	u := &Updater{Base: srv.URL + "/releases/latest/download/", Client: srv.Client(), GOOS: "darwin", GOARCH: "arm64"}
	r, err := u.Latest(context.Background())
	if err != nil || r.Version != "0.2.1" {
		t.Fatalf("Latest: %+v %v", r, err)
	}
}

func TestMirrorDirectory(t *testing.T) {
	dir := t.TempDir()
	bin := []byte("windows binary")
	os.WriteFile(filepath.Join(dir, "dtlab-windows-amd64.exe"), bin, 0o644)
	os.WriteFile(filepath.Join(dir, "release.json"), []byte(`{"dtlab":"0.3.0"}`), 0o644)
	os.WriteFile(filepath.Join(dir, "SHA256SUMS"), sums(map[string][]byte{"dtlab-windows-amd64.exe": bin}), 0o644)
	u := &Updater{Base: dir, GOOS: "windows", GOARCH: "amd64"}
	r, err := u.Latest(context.Background())
	if err != nil || r.Version != "0.3.0" {
		t.Fatalf("Latest: %+v %v", r, err)
	}
	if got, err := u.Download(context.Background(), r); err != nil || string(got) != string(bin) {
		t.Fatalf("Download: %v", err)
	}
}
