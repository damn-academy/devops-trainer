// Package selfupdate replaces the running dtlab with the one of the newest
// platform release (dtlab self-update).
//
// A release keeps its files side by side: dtlab-<os>-<arch>[.exe],
// SHA256SUMS and release.json, whose "dtlab" field is the version of the
// binaries (deploy/release/release.yml). Releases made before release.json
// existed (tags dtlab-vX.Y.Z) are still understood by their tag. The base
// is GitHub's "latest release" download address, or DTLAB_RELEASE_URL: an
// HTTP(S) address or a directory with the same files, for closed networks.
package selfupdate

import (
	"bufio"
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"time"
)

// DefaultBase is where GitHub serves the files of the latest release.
const DefaultBase = "https://github.com/damn-academy/devops-trainer/releases/latest/download/"

// Release is what a release offers this computer.
type Release struct {
	Version string // dtlab's version in it
	Base    string // where its files are
	Asset   string // the binary for this OS and architecture
}

// Updater finds and installs releases. Zero values mean the defaults.
type Updater struct {
	Base   string
	Client *http.Client
	GOOS   string
	GOARCH string
}

func New() *Updater {
	base := os.Getenv("DTLAB_RELEASE_URL")
	if base == "" {
		base = DefaultBase
	}
	return &Updater{Base: base, Client: &http.Client{Timeout: 20 * time.Minute}, GOOS: runtime.GOOS, GOARCH: runtime.GOARCH}
}

func (u *Updater) base() string {
	if strings.HasSuffix(u.Base, "/") {
		return u.Base
	}
	return u.Base + "/"
}

func (u *Updater) asset() string {
	name := "dtlab-" + u.GOOS + "-" + u.GOARCH
	if u.GOOS == "windows" {
		name += ".exe"
	}
	return name
}

func remote(base string) bool {
	return strings.HasPrefix(base, "http://") || strings.HasPrefix(base, "https://")
}

// fetch reads a file of the release; found is false when it does not exist.
func (u *Updater) fetch(ctx context.Context, name string, limit int64) (data []byte, found bool, err error) {
	if !remote(u.Base) {
		f, err := os.Open(filepath.Join(u.Base, name))
		if errors.Is(err, os.ErrNotExist) {
			return nil, false, nil
		}
		if err != nil {
			return nil, false, err
		}
		defer f.Close()
		data, err = io.ReadAll(io.LimitReader(f, limit))
		return data, true, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.base()+name, nil)
	if err != nil {
		return nil, false, err
	}
	res, err := u.Client.Do(req)
	if err != nil {
		return nil, false, err
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusNotFound {
		return nil, false, nil
	}
	if res.StatusCode != http.StatusOK {
		return nil, false, fmt.Errorf("%s: %s", u.base()+name, res.Status)
	}
	data, err = io.ReadAll(io.LimitReader(res.Body, limit))
	return data, true, err
}

var tagVersion = regexp.MustCompile(`/releases/(?:tag|download)/dtlab-v(\d+\.\d+\.\d+)(?:/|$)`)

// Latest tells which dtlab the newest release carries.
func (u *Updater) Latest(ctx context.Context) (Release, error) {
	r := Release{Base: u.base(), Asset: u.asset()}
	data, found, err := u.fetch(ctx, "release.json", 1<<20)
	if err != nil {
		return r, err
	}
	if found {
		var m struct {
			DTLab string `json:"dtlab"`
		}
		if err := json.Unmarshal(data, &m); err != nil || !Valid(m.DTLab) {
			return r, fmt.Errorf("release.json has no dtlab version")
		}
		r.Version = m.DTLab
		return r, nil
	}
	// A release from before release.json: its tag (dtlab-v1.2.3) names the version.
	if remote(u.Base) {
		req, err := http.NewRequestWithContext(ctx, http.MethodHead, u.base()+r.Asset, nil)
		if err != nil {
			return r, err
		}
		// GitHub answers with a redirect to the tagged release's file.
		c := *u.Client
		c.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
		res, err := c.Do(req)
		if err != nil {
			return r, err
		}
		res.Body.Close()
		if m := tagVersion.FindStringSubmatch(res.Header.Get("Location")); m != nil {
			r.Version = m[1]
			return r, nil
		}
	}
	return r, fmt.Errorf("%s has no release.json", u.base())
}

// Valid tells whether s is a release version (1.2.3).
func Valid(s string) bool { return parse(s) != nil }

func parse(s string) []int {
	parts := strings.Split(strings.TrimPrefix(s, "v"), ".")
	if len(parts) != 3 {
		return nil
	}
	out := make([]int, 3)
	for i, p := range parts {
		n, err := strconv.Atoi(p)
		if err != nil || n < 0 {
			return nil
		}
		out[i] = n
	}
	return out
}

// Newer tells whether version b is newer than a.
func Newer(a, b string) bool {
	x, y := parse(a), parse(b)
	if x == nil || y == nil {
		return false
	}
	for i := range x {
		if x[i] != y[i] {
			return y[i] > x[i]
		}
	}
	return false
}

// Download fetches the release's binary for this computer and checks it against SHA256SUMS.
func (u *Updater) Download(ctx context.Context, r Release) ([]byte, error) {
	sums, found, err := u.fetch(ctx, "SHA256SUMS", 1<<20)
	if err != nil {
		return nil, err
	}
	if !found {
		return nil, fmt.Errorf("the release has no SHA256SUMS")
	}
	want := ""
	sc := bufio.NewScanner(bytes.NewReader(sums))
	for sc.Scan() {
		f := strings.Fields(sc.Text())
		if len(f) == 2 && strings.TrimPrefix(f[1], "*") == r.Asset {
			if want != "" {
				return nil, fmt.Errorf("SHA256SUMS lists %s twice", r.Asset)
			}
			want = strings.ToLower(f[0])
		}
	}
	if len(want) != 64 {
		return nil, fmt.Errorf("SHA256SUMS has no checksum for %s", r.Asset)
	}
	bin, found, err := u.fetch(ctx, r.Asset, 512<<20)
	if err != nil {
		return nil, err
	}
	if !found {
		return nil, fmt.Errorf("the release has no %s", r.Asset)
	}
	sum := sha256.Sum256(bin)
	if got := hex.EncodeToString(sum[:]); got != want {
		return nil, fmt.Errorf("%s: SHA-256 %s, SHA256SUMS says %s; nothing was changed", r.Asset, got, want)
	}
	return bin, nil
}

// Replace puts bin in place of the executable at exe, after checking that
// it runs and reports the expected version. On Windows the running file
// cannot be overwritten, so it is moved aside to <exe>.old first (removed
// by Cleanup on the next run).
func Replace(exe string, bin []byte, version string) error {
	dir := filepath.Dir(exe)
	tmp, err := os.CreateTemp(dir, ".dtlab-update-*")
	if err != nil {
		return fmt.Errorf("cannot write next to %s (%w): run the update with the rights that installed dtlab, e.g. sudo dtlab self-update, or update through the package manager", exe, err)
	}
	name := tmp.Name()
	defer os.Remove(name)
	if _, err = tmp.Write(bin); err == nil {
		err = tmp.Close()
	}
	if err != nil {
		return err
	}
	if err = os.Chmod(name, 0o755); err != nil {
		return err
	}
	out, err := exec.Command(name, "version").Output()
	if err != nil || !strings.Contains(string(out), version) {
		return fmt.Errorf("the downloaded dtlab does not run here or is not %s (%v: %q)", version, err, strings.TrimSpace(string(out)))
	}
	if runtime.GOOS == "windows" {
		old := exe + ".old"
		os.Remove(old)
		if err = os.Rename(exe, old); err != nil {
			return err
		}
		if err = os.Rename(name, exe); err != nil {
			os.Rename(old, exe)
			return err
		}
		return nil
	}
	return os.Rename(name, exe)
}

// Cleanup removes what a previous update left behind on Windows.
func Cleanup(exe string) { os.Remove(exe + ".old") }
