package main

// The space's training Git server: https://forge.edu/<group>/<name>.git,
// the address the lessons' repositories have in the simulator's forge. The
// course page pushes the learner's commits here, the lesson's pipeline jobs
// fetch their sources from here and Argo CD in the space's cluster follows
// these repositories. Git's own smart HTTP server (git http-backend) does
// the work; a repository is created on its first push, as on a forge where
// the project already exists.

import (
	"net/http"
	"net/http/cgi"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
)

// ForgeHost is the training forge's host name.
const ForgeHost = "forge.edu"

// Forge serves the bare repositories under Dir.
type Forge struct {
	Dir string
	// Git is the git binary; empty looks it up on PATH.
	Git string

	mu sync.Mutex
}

var repoPathRE = regexp.MustCompile(`^/([a-z0-9][a-z0-9._-]*/[a-z0-9][a-z0-9._-]*\.git)(/.*)?$`)

// Repo is the repository a request path names ("" when it names none).
func Repo(path string) string {
	m := repoPathRE.FindStringSubmatch(path)
	if m == nil || strings.Contains(m[1], "..") {
		return ""
	}
	return m[1]
}

func (f *Forge) git() string {
	if f.Git != "" {
		return f.Git
	}
	p, _ := exec.LookPath("git")
	return p
}

// ensure creates the bare repository repo when it does not exist yet.
func (f *Forge) ensure(repo string) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	dir := filepath.Join(f.Dir, repo)
	if _, err := os.Stat(filepath.Join(dir, "HEAD")); err == nil {
		return nil
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	for _, args := range [][]string{{"init", "--bare", "-q", "-b", "main", dir}, {"-C", dir, "config", "http.receivepack", "true"}} {
		if out, err := exec.Command(f.git(), args...).CombinedOutput(); err != nil {
			return &forgeError{strings.TrimSpace(string(out))}
		}
	}
	return nil
}

type forgeError struct{ msg string }

func (e *forgeError) Error() string { return e.msg }

func (f *Forge) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	repo := Repo(req.URL.Path)
	if repo == "" {
		http.NotFound(w, req)
		return
	}
	git := f.git()
	if git == "" {
		http.Error(w, "this image has no git", http.StatusServiceUnavailable)
		return
	}
	// A push creates the project; a fetch of a missing one answers 404, as a forge does.
	if req.URL.Query().Get("service") == "git-receive-pack" || strings.HasSuffix(req.URL.Path, "/git-receive-pack") {
		if err := f.ensure(repo); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
	}
	h := &cgi.Handler{
		Path: git,
		Args: []string{"http-backend"},
		Dir:  f.Dir,
		Env: []string{
			"GIT_PROJECT_ROOT=" + f.Dir,
			"GIT_HTTP_EXPORT_ALL=1",
			// The space has one user; receive-pack wants an authenticated one.
			"REMOTE_USER=learner",
			"PATH=" + os.Getenv("PATH"),
		},
	}
	h.ServeHTTP(w, req)
}
