package main

// The space's own registry for images built by the lesson's pipelines. A CI
// job pushes registry.forge.edu/team/site:<commit> to the kuberoot media
// pod, and the node pulls it back through its registry mirror, the same
// server: containerd asks the mirror for registries it does not know by
// name (the ns parameter). Only repositories under one registry's name are
// writable, so the archive the node depends on cannot be overwritten. The
// pushed images live in their own directory, blobs by digest and tags in
// tags.json, and their layers may be the archive's own (a build adds a layer
// to a base image from the archive).

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

// PushStore keeps pushed images under Dir for repositories named Prefix/...
type PushStore struct {
	Dir    string
	Prefix string

	mu   sync.Mutex
	tags map[string]descriptor
}

// maxManifest bounds a manifest's size, as registries do.
const maxManifest = 4 << 20

var uploadRE = regexp.MustCompile(`^uploads/([a-f0-9]{32})?$`)

// Owns reports whether name may be pushed to this store.
func (p *PushStore) Owns(name string) bool {
	return strings.HasPrefix(name, strings.TrimSuffix(p.Prefix, "/")+"/")
}

func (p *PushStore) blobPath(digest string) string {
	return filepath.Join(p.Dir, "blobs", "sha256", strings.TrimPrefix(digest, "sha256:"))
}

// Tags are the pushed "<repository>:<tag>" references.
func (p *PushStore) Tags() map[string]descriptor {
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.tags == nil {
		p.tags = map[string]descriptor{}
		if raw, err := os.ReadFile(filepath.Join(p.Dir, "tags.json")); err == nil {
			_ = json.Unmarshal(raw, &p.tags)
		}
	}
	out := make(map[string]descriptor, len(p.tags))
	for k, v := range p.tags {
		out[k] = v
	}
	return out
}

func (p *PushStore) setTag(ref string, d descriptor) error {
	p.Tags()
	p.mu.Lock()
	defer p.mu.Unlock()
	p.tags[ref] = d
	raw, err := json.Marshal(p.tags)
	if err != nil {
		return err
	}
	tmp := filepath.Join(p.Dir, "tags.json.tmp")
	if err := os.WriteFile(tmp, raw, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, filepath.Join(p.Dir, "tags.json"))
}

// store moves the file at tmp into the blobs if its digest is want ("" takes any) and returns the digest.
func (p *PushStore) store(tmp, want string) (string, error) {
	f, err := os.Open(tmp)
	if err != nil {
		return "", err
	}
	h := sha256.New()
	_, err = io.Copy(h, f)
	f.Close()
	if err != nil {
		return "", err
	}
	got := "sha256:" + hex.EncodeToString(h.Sum(nil))
	if want != "" && want != got {
		os.Remove(tmp)
		return "", fmt.Errorf("digest %s does not match the content (%s)", want, got)
	}
	dst := p.blobPath(got)
	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return "", err
	}
	return got, os.Rename(tmp, dst)
}

func (p *PushStore) uploads() string { return filepath.Join(p.Dir, "uploads") }

// ServeWrite answers blob uploads (monolithic, or POST then PATCH and PUT)
// and manifest puts for name.
func (p *PushStore) ServeWrite(w http.ResponseWriter, req *http.Request, name, kind, ref string) {
	if err := os.MkdirAll(p.uploads(), 0o755); err != nil {
		apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
		return
	}
	switch {
	case kind == "manifests" && req.Method == http.MethodPut:
		p.putManifest(w, req, name, ref)
	case kind == "blobs" && uploadRE.MatchString(ref):
		p.upload(w, req, name, uploadRE.FindStringSubmatch(ref)[1])
	default:
		apiError(w, http.StatusMethodNotAllowed, "UNSUPPORTED", req.Method+" is not supported here")
	}
}

func (p *PushStore) upload(w http.ResponseWriter, req *http.Request, name, id string) {
	digest := req.URL.Query().Get("digest")
	if digest != "" && !digestRE.MatchString(digest) {
		apiError(w, http.StatusBadRequest, "DIGEST_INVALID", "bad digest")
		return
	}
	if id == "" {
		if req.Method != http.MethodPost {
			apiError(w, http.StatusMethodNotAllowed, "UNSUPPORTED", "start an upload with POST")
			return
		}
		var b [16]byte
		_, _ = rand.Read(b[:])
		id = hex.EncodeToString(b[:])
		if err := os.WriteFile(filepath.Join(p.uploads(), id), nil, 0o644); err != nil {
			apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
			return
		}
	} else if req.Method != http.MethodPatch && req.Method != http.MethodPut {
		apiError(w, http.StatusMethodNotAllowed, "UNSUPPORTED", req.Method+" is not supported for an upload")
		return
	}
	tmp := filepath.Join(p.uploads(), id)
	f, err := os.OpenFile(tmp, os.O_WRONLY|os.O_APPEND, 0)
	if err != nil {
		apiError(w, http.StatusNotFound, "BLOB_UPLOAD_UNKNOWN", "no such upload")
		return
	}
	_, err = io.Copy(f, req.Body)
	f.Close()
	if err != nil {
		apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
		return
	}
	// POST with a digest is a monolithic upload, PUT finishes one.
	if digest != "" && (req.Method == http.MethodPost || req.Method == http.MethodPut) {
		got, err := p.store(tmp, digest)
		if err != nil {
			apiError(w, http.StatusBadRequest, "DIGEST_INVALID", err.Error())
			return
		}
		w.Header().Set("Location", "/v2/"+name+"/blobs/"+got)
		w.Header().Set("Docker-Content-Digest", got)
		w.WriteHeader(http.StatusCreated)
		return
	}
	if req.Method == http.MethodPut {
		apiError(w, http.StatusBadRequest, "DIGEST_INVALID", "PUT needs the digest")
		return
	}
	size := int64(0)
	if st, err := os.Stat(tmp); err == nil {
		size = st.Size()
	}
	w.Header().Set("Location", "/v2/"+name+"/blobs/uploads/"+id)
	w.Header().Set("Docker-Upload-UUID", id)
	w.Header().Set("Range", "0-"+strconv.FormatInt(max(size-1, 0), 10))
	w.WriteHeader(http.StatusAccepted)
}

func (p *PushStore) putManifest(w http.ResponseWriter, req *http.Request, name, ref string) {
	raw, err := io.ReadAll(io.LimitReader(req.Body, maxManifest+1))
	if err != nil || len(raw) > maxManifest {
		apiError(w, http.StatusBadRequest, "MANIFEST_INVALID", "manifest too large or unreadable")
		return
	}
	var m struct {
		MediaType string `json:"mediaType"`
		Config    struct {
			Digest string `json:"digest"`
		} `json:"config"`
		Layers []struct {
			Digest string `json:"digest"`
		} `json:"layers"`
	}
	if json.Unmarshal(raw, &m) != nil {
		apiError(w, http.StatusBadRequest, "MANIFEST_INVALID", "not JSON")
		return
	}
	mt := req.Header.Get("Content-Type")
	if mt == "" {
		mt = m.MediaType
	}
	var b [16]byte
	_, _ = rand.Read(b[:])
	tmp := filepath.Join(p.uploads(), "manifest-"+hex.EncodeToString(b[:]))
	if err := os.WriteFile(tmp, raw, 0o644); err != nil {
		apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
		return
	}
	digest, err := p.store(tmp, "")
	if err != nil {
		apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
		return
	}
	if digestRE.MatchString(ref) && ref != digest {
		apiError(w, http.StatusBadRequest, "DIGEST_INVALID", "the reference does not match the manifest's digest")
		return
	}
	if !digestRE.MatchString(ref) {
		if !tagRE.MatchString(ref) {
			apiError(w, http.StatusBadRequest, "TAG_INVALID", "bad tag")
			return
		}
		if err := p.setTag(name+":"+ref, descriptor{MediaType: mt, Digest: digest, Size: int64(len(raw))}); err != nil {
			apiError(w, http.StatusInternalServerError, "UNKNOWN", err.Error())
			return
		}
	}
	w.Header().Set("Location", "/v2/"+name+"/manifests/"+digest)
	w.Header().Set("Docker-Content-Digest", digest)
	w.WriteHeader(http.StatusCreated)
}
