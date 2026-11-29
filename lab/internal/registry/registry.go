// Package registry serves an image archive as a read-only OCI registry,
// the mirror a kuberoot node pulls its images and packages from when it
// has no internet (kuberoot.registry-mirror).
//
// The archive is an OCI image layout: blobs/sha256/<hex> and index.json,
// whose entries name their place in the mirror in the
// org.opencontainers.image.ref.name annotation, registry included:
//
//	docker.io/library/nginx:alpine
//	registry.k8s.io/pause:3.10
//	kuberoot-dev.github.io/kubepkg-recipes:index
//
// That is the layout kubepkg bundle import fills and kuberoot's containerd
// asks for (/v2/<registry>/<repository>/...). Manifests and blobs are
// served by digest whatever repository asks, as everything in the archive
// was put there on purpose; an index may lack the manifests of platforms
// the archive was not made for. Only GET and HEAD are answered.
package registry

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

// RefAnnotation names an index.json entry's place in the mirror.
const RefAnnotation = "org.opencontainers.image.ref.name"

// Registry serves one OCI image layout directory.
type Registry struct {
	Dir string

	mu     sync.Mutex
	loaded time.Time             // index.json's modification time when it was read
	tags   map[string]descriptor // "<repository>:<tag>"
}

type descriptor struct {
	MediaType   string            `json:"mediaType"`
	Digest      string            `json:"digest"`
	Size        int64             `json:"size"`
	Annotations map[string]string `json:"annotations,omitempty"`
}

// Present reports whether dir holds an archive.
func Present(dir string) bool {
	_, err := os.Stat(filepath.Join(dir, "index.json"))
	return dir != "" && err == nil
}

// Refs lists the references the archive names, sorted.
func (r *Registry) Refs() ([]string, error) {
	if err := r.load(); err != nil {
		return nil, err
	}
	refs := make([]string, 0, len(r.tags))
	for k := range r.tags {
		refs = append(refs, k)
	}
	sort.Strings(refs)
	return refs, nil
}

func (r *Registry) load() error {
	r.mu.Lock()
	defer r.mu.Unlock()
	// An archive replaced while the lab runs is read again.
	st, err := os.Stat(filepath.Join(r.Dir, "index.json"))
	if err != nil {
		return err
	}
	if st.ModTime().Equal(r.loaded) {
		return nil
	}
	raw, err := os.ReadFile(filepath.Join(r.Dir, "index.json"))
	if err != nil {
		return err
	}
	var idx struct {
		Manifests []descriptor `json:"manifests"`
	}
	if err := json.Unmarshal(raw, &idx); err != nil {
		return fmt.Errorf("%s: %w", filepath.Join(r.Dir, "index.json"), err)
	}
	r.tags = map[string]descriptor{}
	for _, d := range idx.Manifests {
		if name := d.Annotations[RefAnnotation]; name != "" && digestRE.MatchString(d.Digest) {
			r.tags[name] = d
		}
	}
	r.loaded = st.ModTime()
	return nil
}

var (
	digestRE = regexp.MustCompile(`^sha256:[a-f0-9]{64}$`)
	nameRE   = regexp.MustCompile(`^[a-z0-9]+([._-][a-z0-9]+)*(:[0-9]+)?(/[a-z0-9]+([._-]+[a-z0-9]+)*)*$`)
	tagRE    = regexp.MustCompile(`^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$`)
)

// ServeHTTP answers the read side of the distribution API under /v2/.
func (r *Registry) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	w.Header().Set("Docker-Distribution-API-Version", "registry/2.0")
	if req.Method != http.MethodGet && req.Method != http.MethodHead {
		apiError(w, http.StatusMethodNotAllowed, "UNSUPPORTED", "this mirror is read-only")
		return
	}
	p := strings.TrimPrefix(req.URL.Path, "/v2")
	if p == "" || p == "/" {
		w.WriteHeader(http.StatusOK)
		return
	}
	if err := r.load(); err != nil {
		apiError(w, http.StatusServiceUnavailable, "UNAVAILABLE", "no image archive: "+err.Error())
		return
	}
	p = strings.TrimPrefix(p, "/")
	var name, kind, ref string
	for _, k := range []string{"/manifests/", "/blobs/", "/tags/"} {
		if i := strings.LastIndex(p, k); i > 0 {
			name, kind, ref = p[:i], strings.Trim(k, "/"), p[i+len(k):]
			break
		}
	}
	if !nameRE.MatchString(name) {
		apiError(w, http.StatusNotFound, "NAME_UNKNOWN", "no such repository")
		return
	}
	// containerd asking a mirror for another registry's image names that
	// registry in ns and the repository alone in the path.
	if ns := req.URL.Query().Get("ns"); ns != "" && !strings.HasPrefix(name, ns+"/") {
		if ns == "docker.io" && !strings.Contains(name, "/") {
			name = "library/" + name
		}
		name = ns + "/" + name
	}
	switch kind {
	case "manifests":
		r.manifest(w, req, name, ref)
	case "blobs":
		if !digestRE.MatchString(ref) || !r.serveBlob(w, req, ref, "application/octet-stream") {
			apiError(w, http.StatusNotFound, "BLOB_UNKNOWN", "blob unknown to the mirror")
		}
	case "tags":
		if ref != "list" {
			apiError(w, http.StatusNotFound, "NAME_UNKNOWN", "no such repository")
			return
		}
		var tags []string
		for k := range r.tags {
			if repo, tag, ok := strings.Cut(k, ":"); ok && repo == name {
				tags = append(tags, tag)
			}
		}
		sort.Strings(tags)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"name": name, "tags": tags})
	}
}

func (r *Registry) manifest(w http.ResponseWriter, req *http.Request, name, ref string) {
	var d descriptor
	switch {
	case digestRE.MatchString(ref):
		d.Digest = ref
	case tagRE.MatchString(ref):
		var ok bool
		if d, ok = r.tags[name+":"+ref]; !ok {
			apiError(w, http.StatusNotFound, "MANIFEST_UNKNOWN", name+":"+ref+" is not in the mirror")
			return
		}
	default:
		apiError(w, http.StatusBadRequest, "MANIFEST_INVALID", "bad reference")
		return
	}
	mt := d.MediaType
	if mt == "" {
		mt = mediaTypeOf(filepath.Join(r.Dir, "blobs", "sha256", strings.TrimPrefix(d.Digest, "sha256:")))
	}
	if !r.serveBlob(w, req, d.Digest, mt) {
		apiError(w, http.StatusNotFound, "MANIFEST_UNKNOWN", "manifest unknown to the mirror")
	}
}

// mediaTypeOf reads a manifest's own mediaType field.
func mediaTypeOf(path string) string {
	raw, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	var m struct {
		MediaType string `json:"mediaType"`
	}
	if json.Unmarshal(raw, &m) == nil && m.MediaType != "" {
		return m.MediaType
	}
	return "application/vnd.oci.image.manifest.v1+json"
}

func (r *Registry) serveBlob(w http.ResponseWriter, req *http.Request, digest, mediaType string) bool {
	f, err := os.Open(filepath.Join(r.Dir, "blobs", "sha256", strings.TrimPrefix(digest, "sha256:")))
	if err != nil {
		return false
	}
	defer f.Close()
	st, err := f.Stat()
	if err != nil || !st.Mode().IsRegular() {
		return false
	}
	w.Header().Set("Content-Type", mediaType)
	w.Header().Set("Docker-Content-Digest", digest)
	w.Header().Set("Etag", `"`+digest+`"`)
	http.ServeContent(w, req, "", st.ModTime(), f)
	return true
}

func apiError(w http.ResponseWriter, code int, kind, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(map[string]any{"errors": []map[string]string{{"code": kind, "message": msg}}})
}
