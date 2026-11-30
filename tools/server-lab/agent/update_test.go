package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func gateway(t *testing.T, bin []byte, advertised string) *httptest.Server {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/agent/version":
			json.NewEncoder(w).Encode(map[string]any{"version": "0.4.0", "sha256": map[string]string{"amd64": advertised}})
		case "/agent/download/amd64":
			w.Write(bin)
		default:
			http.NotFound(w, r)
		}
	}))
	t.Cleanup(srv.Close)
	return srv
}

func sum(b []byte) string { s := sha256.Sum256(b); return hex.EncodeToString(s[:]) }

func TestNewerAgent(t *testing.T) {
	exe := filepath.Join(t.TempDir(), "server-lab-agent")
	os.WriteFile(exe, []byte("old agent"), 0o755)
	next := []byte("new agent")

	got, err := newerAgent(gateway(t, next, sum(next)).URL, exe, "amd64")
	if err != nil || string(got) != "new agent" {
		t.Fatalf("newerAgent: %q %v", got, err)
	}
	if err := replaceExe(exe, got); err != nil {
		t.Fatal(err)
	}
	if b, _ := os.ReadFile(exe); string(b) != "new agent" {
		t.Fatal("not replaced")
	}
	// The same binary: nothing to do.
	if got, err := newerAgent(gateway(t, next, sum(next)).URL, exe, "amd64"); err != nil || got != nil {
		t.Fatalf("updated an up-to-date agent: %q %v", got, err)
	}
	// A download that does not match the advertised checksum is refused.
	if _, err := newerAgent(gateway(t, []byte("tampered"), sum([]byte("other"))).URL, exe, "amd64"); err == nil {
		t.Fatal("accepted a binary that does not match")
	}
	// No agent for this architecture, or an old gateway: nothing to do.
	if got, err := newerAgent(gateway(t, next, sum(next)).URL, exe, "arm64"); err != nil || got != nil {
		t.Fatalf("arm64: %q %v", got, err)
	}
	old := httptest.NewServer(http.NotFoundHandler())
	defer old.Close()
	if got, err := newerAgent(old.URL, exe, "amd64"); err != nil || got != nil {
		t.Fatalf("old gateway: %q %v", got, err)
	}
}
