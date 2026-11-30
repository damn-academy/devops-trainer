// mirror-pack writes the image archive dtlab serves as a kuberoot node's
// registry mirror: an OCI image layout whose index.json names each entry's
// place in the mirror, registry included (docker.io/library/nginx:alpine),
// with the blobs of one platform only.
//
// A kubepkg bundle is imported into a registry running in this process,
// with kubepkg's own import, so the archive holds the charts, package
// trees, images and signed repository index exactly where a kubepkg
// operator with --mirror looks for them. Images named on the command line
// are copied from their registries. Image indexes keep their bytes and so
// their digests, which charts pin; only the manifests of the platform
// asked for come along.
//
//	mirror-pack -o DIR -platform linux/amd64 [-bundle B.tar -public-key K.pub] [[name=]ref ...]
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"

	"github.com/google/go-containerregistry/pkg/name"
	"github.com/google/go-containerregistry/pkg/registry"
	v1 "github.com/google/go-containerregistry/pkg/v1"
	"github.com/google/go-containerregistry/pkg/v1/remote"
)

const refAnnotation = "org.opencontainers.image.ref.name"

func main() {
	out := flag.String("o", "", "archive directory to write")
	platform := flag.String("platform", "linux/amd64", "os/arch[/variant] whose images to keep")
	bundle := flag.String("bundle", "", "kubepkg bundle to import")
	key := flag.String("public-key", "", "key the bundle's repositories are signed with")
	kubepkg := flag.String("kubepkg", "kubepkg", "kubepkg CLI")
	insecure := flag.Bool("insecure", false, "read the images named on the command line over plain HTTP too (a test registry)")
	flag.Parse()
	if *out == "" {
		log.Fatal("-o is required")
	}
	p, err := v1.ParsePlatform(*platform)
	if err != nil {
		log.Fatal(err)
	}
	w := &writer{dir: *out, platform: *p, refs: map[string]v1.Descriptor{}, children: map[string]bool{}}
	if *bundle != "" {
		host, pushed, stop := serve(filepath.Join(*out, ".import"))
		cmd := exec.Command(*kubepkg, "bundle", "import", *bundle, "--public-key", *key, "--mirror", "oci://"+host, "--plain-http")
		cmd.Stdout, cmd.Stderr = os.Stderr, os.Stderr
		if err := cmd.Run(); err != nil {
			log.Fatalf("kubepkg bundle import: %v", err)
		}
		// Tags first: an index pushed by tag lists its platforms' manifests,
		// which kubepkg pushed by digest and which stay out unless they are
		// for this platform.
		all := pushed()
		sort.SliceStable(all, func(i, j int) bool {
			return !strings.HasPrefix(all[i].ref, "sha256:") && strings.HasPrefix(all[j].ref, "sha256:")
		})
		for _, p := range all {
			if w.children[p.ref] {
				continue
			}
			src, err := name.ParseReference(host+"/"+p.repo+sep(p.ref)+p.ref, name.Insecure)
			if err != nil {
				log.Fatal(err)
			}
			dst := ""
			if !strings.HasPrefix(p.ref, "sha256:") {
				dst = p.repo + ":" + p.ref
			}
			if err := w.copy(src, dst); err != nil {
				log.Fatalf("%s: %v", src, err)
			}
		}
		stop()
	}
	for _, r := range flag.Args() {
		dst, from := splitAlias(r)
		var opts []name.Option
		if *insecure {
			opts = append(opts, name.Insecure)
		}
		src, err := name.ParseReference(from, opts...)
		if err != nil {
			log.Fatal(err)
		}
		place := mirrorName(src)
		if dst != "" {
			d, err := name.NewTag(dst)
			if err != nil {
				log.Fatalf("%s: %v", r, err)
			}
			place = mirrorName(d)
		}
		if err := w.copy(src, place); err != nil {
			log.Fatalf("%s: %v", r, err)
		}
	}
	if err := w.index(); err != nil {
		log.Fatal(err)
	}
}

func sep(ref string) string {
	if strings.HasPrefix(ref, "sha256:") {
		return "@"
	}
	return ":"
}

// splitAlias reads an image argument: REF, copied to its own place in the
// mirror, or NAME=REF, copied from REF to the place of the tag NAME (the
// course's docker.io/trainer/web:1.0 from ghcr.io/damn-academy/trainer/web:1.0).
func splitAlias(arg string) (dst, src string) {
	if i := strings.Index(arg, "="); i > 0 {
		return arg[:i], arg[i+1:]
	}
	return "", arg
}

// mirrorName is a reference's place in the mirror: registry/repository:tag.
func mirrorName(r name.Reference) string {
	repo := r.Context().RepositoryStr()
	reg := r.Context().RegistryStr()
	if reg == name.DefaultRegistry {
		reg = "docker.io"
	}
	t, ok := r.(name.Tag)
	if !ok {
		return "" // a digest: kept by digest only
	}
	return reg + "/" + repo + ":" + t.TagStr()
}

type push struct{ repo, ref string }

var manifestPath = regexp.MustCompile(`^/v2/(.+)/manifests/([^/]+)$`)

// serve runs a registry on loopback, blobs on disk under dir, and records
// every manifest pushed into it.
func serve(dir string) (host string, pushed func() []push, stop func()) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		log.Fatal(err)
	}
	var mu sync.Mutex
	var seen []push
	reg := registry.New(registry.WithBlobHandler(registry.NewDiskBlobHandler(dir)), registry.Logger(log.New(io.Discard, "", 0)))
	h := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rec := &status{ResponseWriter: w, code: 200}
		reg.ServeHTTP(rec, r)
		if m := manifestPath.FindStringSubmatch(r.URL.Path); m != nil && r.Method == http.MethodPut && rec.code < 300 {
			mu.Lock()
			seen = append(seen, push{m[1], m[2]})
			mu.Unlock()
		}
	})
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		log.Fatal(err)
	}
	srv := &http.Server{Handler: h}
	go func() { _ = srv.Serve(ln) }()
	return ln.Addr().String(), func() []push {
			mu.Lock()
			defer mu.Unlock()
			return append([]push(nil), seen...)
		}, func() {
			_ = srv.Close()
			_ = os.RemoveAll(dir)
		}
}

type status struct {
	http.ResponseWriter
	code int
}

func (s *status) WriteHeader(c int) { s.code = c; s.ResponseWriter.WriteHeader(c) }

// writer fills an OCI image layout.
type writer struct {
	dir      string
	platform v1.Platform
	refs     map[string]v1.Descriptor
	// children are the manifests indexes list, kept or not.
	children map[string]bool
	blobs    int
}

func (w *writer) blob(h v1.Hash, r io.Reader) error {
	p := filepath.Join(w.dir, "blobs", h.Algorithm, h.Hex)
	if _, err := os.Stat(p); err == nil {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		return err
	}
	tmp := p + ".tmp"
	f, err := os.Create(tmp)
	if err != nil {
		return err
	}
	if _, err := io.Copy(f, r); err != nil {
		f.Close()
		return err
	}
	if err := f.Close(); err != nil {
		return err
	}
	w.blobs++
	return os.Rename(tmp, p)
}

func (w *writer) raw(h v1.Hash, b []byte) error {
	return w.blob(h, strings.NewReader(string(b)))
}

// copy writes src and what it refers to, under the name dst (none: by
// digest only).
func (w *writer) copy(src name.Reference, dst string) error {
	desc, err := remote.Get(src)
	if err != nil {
		return err
	}
	if err := w.raw(desc.Digest, desc.Manifest); err != nil {
		return err
	}
	if desc.MediaType.IsIndex() {
		idx, err := desc.ImageIndex()
		if err != nil {
			return err
		}
		im, err := idx.IndexManifest()
		if err != nil {
			return err
		}
		kept := 0
		for _, m := range im.Manifests {
			w.children[m.Digest.String()] = true
			if m.Platform == nil || !m.Platform.Satisfies(w.platform) {
				continue
			}
			child, err := remote.Get(src.Context().Digest(m.Digest.String()))
			if err != nil {
				return err
			}
			if err := w.raw(child.Digest, child.Manifest); err != nil {
				return err
			}
			if err := w.image(src.Context(), child); err != nil {
				return err
			}
			kept++
		}
		if kept == 0 {
			return fmt.Errorf("no manifest for %s", w.platform)
		}
	} else if err := w.image(src.Context(), desc); err != nil {
		return err
	}
	if dst != "" {
		w.refs[dst] = v1.Descriptor{MediaType: desc.MediaType, Digest: desc.Digest, Size: desc.Size}
	}
	if dst != "" {
		log.Printf("%s -> %s", src, dst)
	}
	return nil
}

// image writes a manifest's config and layers.
func (w *writer) image(repo name.Repository, d *remote.Descriptor) error {
	var m v1.Manifest
	if err := json.Unmarshal(d.Manifest, &m); err != nil {
		return err
	}
	for _, b := range append([]v1.Descriptor{m.Config}, m.Layers...) {
		if b.Digest.Hex == "" {
			continue
		}
		l, err := remote.Layer(repo.Digest(b.Digest.String()))
		if err != nil {
			return err
		}
		rc, err := l.Compressed()
		if err != nil {
			return err
		}
		err = w.blob(b.Digest, rc)
		rc.Close()
		if err != nil {
			return fmt.Errorf("blob %s: %w", b.Digest, err)
		}
	}
	return nil
}

func (w *writer) index() error {
	names := make([]string, 0, len(w.refs))
	for n := range w.refs {
		names = append(names, n)
	}
	sort.Strings(names)
	idx := v1.IndexManifest{SchemaVersion: 2, MediaType: "application/vnd.oci.image.index.v1+json"}
	for _, n := range names {
		d := w.refs[n]
		d.Annotations = map[string]string{refAnnotation: n}
		idx.Manifests = append(idx.Manifests, d)
	}
	raw, err := json.MarshalIndent(idx, "", "  ")
	if err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(w.dir, "oci-layout"), []byte(`{"imageLayoutVersion":"1.0.0"}`), 0o644); err != nil {
		return err
	}
	log.Printf("%d references, %d blobs written", len(names), w.blobs)
	return os.WriteFile(filepath.Join(w.dir, "index.json"), raw, 0o644)
}
