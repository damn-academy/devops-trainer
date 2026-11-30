package main

import (
	"encoding/json"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestAgentVersion(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "server-lab-agent-amd64"), []byte("agent"), 0o755)
	s := &Server{cfg: Config{AgentDir: dir}}
	w := httptest.NewRecorder()
	s.agentVersion(w, httptest.NewRequest("GET", "/agent/version", nil))
	var v struct {
		Version string
		SHA256  map[string]string
	}
	if err := json.Unmarshal(w.Body.Bytes(), &v); err != nil {
		t.Fatal(err)
	}
	// sha256("agent")
	if v.SHA256["amd64"] != "d4f0bc5a29de06b510f9aa428f1eedba926012b591fef7a518e776a7c9bd1824" {
		t.Fatalf("sha256: %+v", v)
	}
	if _, ok := v.SHA256["arm64"]; ok {
		t.Fatal("no arm64 agent, yet a checksum")
	}
	// A changed file gets a new checksum.
	first := v.SHA256["amd64"]
	os.WriteFile(filepath.Join(dir, "server-lab-agent-amd64"), []byte("agent, new build"), 0o755)
	w = httptest.NewRecorder()
	s.agentVersion(w, httptest.NewRequest("GET", "/agent/version", nil))
	json.Unmarshal(w.Body.Bytes(), &v)
	if v.SHA256["amd64"] == first {
		t.Fatal("the checksum did not follow the file")
	}
}
