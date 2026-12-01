package main

// A copy of lab/internal/registry (a separate module, so not importable):
// serves an OCI image layout read-only as a registry. The server lab's
// kuberoot media pod runs the agent with --mirror, so a kuberoot node in a
// space without internet pulls its images from the archive kuberoot-host
// carries, as dtlab's agent serves it on a laptop.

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

// Registry serves one OCI image layout directory and, with Push, takes
// images pushed under one registry's name (pushed.go).
type Registry struct {
	Dir string
	// Push keeps the images pushed to it; nil makes the registry read-only.
	Push *PushStore
	// HostScoped names a repository after the request's host: on the
	// space's HTTPS listener https://registry.forge.edu/v2/team/site is
	// registry.forge.edu/team/site, as the mirror's ns parameter would say.
	HostScoped bool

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

// ServeHTTP answers the distribution API under /v2/: the read side for the
// archive and the pushed images, the write side for the pushed ones.
func (r *Registry) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	w.Header().Set("Docker-Distribution-API-Version", "registry/2.0")
	write := req.Method != http.MethodGet && req.Method != http.MethodHead
	if write && r.Push == nil {
		apiError(w, http.StatusMethodNotAllowed, "UNSUPPORTED", "this mirror is read-only")
		return
	}
	p := strings.TrimPrefix(req.URL.Path, "/v2")
	if p == "" || p == "/" {
		w.WriteHeader(http.StatusOK)
		return
	}
	archived := r.load() == nil
	if !archived && r.Push == nil {
		apiError(w, http.StatusServiceUnavailable, "UNAVAILABLE", "no image archive: "+r.load().Error())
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
	if kind == "" && strings.HasSuffix(p, "/blobs/uploads/") {
		name, kind, ref = strings.TrimSuffix(p, "/blobs/uploads/"), "blobs", "uploads/"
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
	} else if host := hostOnly(req.Host); r.HostScoped && host != "" && !strings.HasPrefix(name, host+"/") {
		name = host + "/" + name
	}
	if write {
		if !r.Push.Owns(name) {
			apiError(w, http.StatusForbidden, "DENIED", "only "+r.Push.Prefix+" images can be pushed here")
			return
		}
		r.Push.ServeWrite(w, req, name, kind, ref)
		return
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
		for k := range r.tagMap() {
			if repo, tag, ok := strings.Cut(k, ":"); ok && repo == name {
				tags = append(tags, tag)
			}
		}
		sort.Strings(tags)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"name": name, "tags": tags})
	}
}

// hostOnly is a Host header without its port.
func hostOnly(h string) string {
	if i := strings.LastIndex(h, ":"); i > 0 && !strings.Contains(h[i:], "]") {
		return h[:i]
	}
	return h
}

// tagMap is every "<repository>:<tag>" the registry knows: the archive's
// and the pushed ones (a pushed tag wins).
func (r *Registry) tagMap() map[string]descriptor {
	r.mu.Lock()
	out := make(map[string]descriptor, len(r.tags))
	for k, v := range r.tags {
		out[k] = v
	}
	r.mu.Unlock()
	if r.Push != nil {
		for k, v := range r.Push.Tags() {
			out[k] = v
		}
	}
	return out
}

func (r *Registry) manifest(w http.ResponseWriter, req *http.Request, name, ref string) {
	var d descriptor
	switch {
	case digestRE.MatchString(ref):
		d.Digest = ref
	case tagRE.MatchString(ref):
		var ok bool
		if d, ok = r.tagMap()[name+":"+ref]; !ok {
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
	if mt == "" && r.Push != nil {
		mt = mediaTypeOf(r.Push.blobPath(d.Digest))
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
	if err != nil && r.Push != nil {
		f, err = os.Open(r.Push.blobPath(digest))
	}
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
