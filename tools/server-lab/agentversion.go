package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"sync"
	"time"
)

// version is set at build time (-ldflags "-X main.version=1.2.3").
var version = "dev"

// agentSums caches the SHA-256 of the agent binaries the gateway serves,
// keyed by architecture and invalidated when a file changes.
var agentSums = struct {
	sync.Mutex
	m map[string]agentSum
}{m: map[string]agentSum{}}

type agentSum struct {
	mod  time.Time
	size int64
	sum  string
}

func (s *Server) agentSum(arch string) string {
	file := s.cfg.AgentDir + "/server-lab-agent-" + arch
	st, err := os.Stat(file)
	if err != nil {
		return ""
	}
	agentSums.Lock()
	defer agentSums.Unlock()
	if c, ok := agentSums.m[arch]; ok && c.mod.Equal(st.ModTime()) && c.size == st.Size() {
		return c.sum
	}
	f, err := os.Open(file)
	if err != nil {
		return ""
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return ""
	}
	sum := hex.EncodeToString(h.Sum(nil))
	agentSums.m[arch] = agentSum{st.ModTime(), st.Size(), sum}
	return sum
}

// agentVersion tells registered servers which agent the gateway carries, so
// that an agent whose binary differs replaces itself (server-lab-agent
// --self-update, on by default).
func (s *Server) agentVersion(w http.ResponseWriter, r *http.Request) {
	sums := map[string]string{}
	for _, arch := range []string{"amd64", "arm64"} {
		if sum := s.agentSum(arch); sum != "" {
			sums[arch] = sum
		}
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{"version": version, "sha256": sums})
}
