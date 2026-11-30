package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"syscall"
	"time"
)

var httpClient = &http.Client{Timeout: 5 * time.Minute}

// newerAgent asks the gateway which agent it carries and returns that
// binary when it differs from the file at exe; nil when they are the same
// or the gateway has none for this architecture.
func newerAgent(base, exe, arch string) ([]byte, error) {
	res, err := httpClient.Get(base + "/agent/version")
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusNotFound {
		return nil, nil // a gateway from before /agent/version
	}
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("/agent/version: %s", res.Status)
	}
	var v struct {
		Version string            `json:"version"`
		SHA256  map[string]string `json:"sha256"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 1<<16)).Decode(&v); err != nil {
		return nil, err
	}
	want := v.SHA256[arch]
	if want == "" {
		return nil, nil
	}
	own, err := os.ReadFile(exe)
	if err != nil {
		return nil, err
	}
	if sum := sha256.Sum256(own); hex.EncodeToString(sum[:]) == want {
		return nil, nil
	}
	res2, err := httpClient.Get(base + "/agent/download/" + arch)
	if err != nil {
		return nil, err
	}
	defer res2.Body.Close()
	if res2.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("/agent/download/%s: %s", arch, res2.Status)
	}
	bin, err := io.ReadAll(io.LimitReader(res2.Body, 256<<20))
	if err != nil {
		return nil, err
	}
	if sum := sha256.Sum256(bin); hex.EncodeToString(sum[:]) != want {
		return nil, fmt.Errorf("the downloaded agent does not match the gateway's SHA-256")
	}
	log.Printf("the gateway carries agent %s; updating", v.Version)
	return bin, nil
}

// replaceExe writes bin in place of exe atomically.
func replaceExe(exe string, bin []byte) error {
	tmp, err := os.CreateTemp(filepath.Dir(exe), ".server-lab-agent-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	if _, err = tmp.Write(bin); err == nil {
		err = tmp.Close()
	}
	if err == nil {
		err = os.Chmod(tmp.Name(), 0o755)
	}
	if err != nil {
		return err
	}
	return os.Rename(tmp.Name(), exe)
}

// selfUpdate replaces this agent with the gateway's when they differ and
// starts the new one in its place, with the same arguments. It runs before
// every connection: upgrading the lab restarts the gateway, every agent
// reconnects and so picks up the new binary. A failure only logs: the old
// agent keeps working.
func (a *agent) selfUpdate() {
	exe, err := os.Executable()
	if err == nil {
		exe, err = filepath.EvalSymlinks(exe)
	}
	if err != nil {
		log.Printf("self-update: %v", err)
		return
	}
	bin, err := newerAgent(a.base, exe, runtime.GOARCH)
	if err != nil {
		log.Printf("self-update: %v", err)
		return
	}
	if bin == nil {
		return
	}
	if err := replaceExe(exe, bin); err != nil {
		log.Printf("self-update: %v (run the agent from a writable place, or --self-update=false)", err)
		return
	}
	log.Printf("self-update: restarting as the new agent")
	if err := syscall.Exec(exe, os.Args, os.Environ()); err != nil {
		log.Printf("self-update: restart failed: %v", err)
	}
}
