package main

// The Kubernetes node kit (`needs.kubelet`, the browser's v86 profiles
// lab-kube and lab-kube-api, web/scripts/lab-kube): containerd with crun,
// the kubelet in standalone mode, crictl, the CNI plugins, local images and
// `lab-api` for etcd and kube-apiserver on the same machine. The browser's
// image carries it from its build; here an Alpine machine gets the same
// packages and the same files at the same paths when it is new: a space's
// virtual machine from its cloud-init, a company's Alpine server from the
// page before the lesson's setup. The files come from the gateway
// (images/build.sh puts web/scripts/lab-kube into its image), so both get
// the version the gateway was built with.
//
//	GET /agent/kit/lab-kube/install.sh       the install script (`sh -s api` also starts the control plane at boot)
//	GET /agent/kit/lab-kube/<file>           a file of web/scripts/lab-kube

import (
	"errors"
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
)

// kitFile is a file of the kit: its path in web/scripts/lab-kube and where it goes.
type kitFile struct {
	src, dst string
	mode     string
}

const kubeLib = "/usr/libexec/dt/lab-kube"

// kubeKitFiles are the files build-lab-image.mjs's kubeOverlay puts into the
// browser's image. The application of lab/noshell:1 is a static binary per
// architecture: `$a` is the machine's (amd64, arm64 or i386).
var kubeKitFiles = []kitFile{
	{"lab-kube.initd", "/etc/init.d/lab-kube", "755"},
	{"lab-kube-api.initd", "/etc/init.d/lab-kube-api", "755"},
	{"setup.sh", "/usr/libexec/dt/lab-kube-setup", "755"},
	{"containerd.toml", kubeLib + "/containerd.toml", "644"},
	{"10-lab.conflist", kubeLib + "/10-lab.conflist", "644"},
	{"99-loopback.conf", kubeLib + "/99-loopback.conf", "644"},
	{"crictl.yaml", kubeLib + "/crictl.yaml", "644"},
	{"kubelet.yaml", kubeLib + "/kubelet.yaml", "644"},
	{"images", kubeLib + "/images", "755"},
	{"kubelet-start", kubeLib + "/kubelet-start", "755"},
	{"noshell/server.$a", kubeLib + "/noshell-server", "755"},
	{"lab-api", "/usr/local/bin/lab-api", "755"},
	{"lab-pods", "/usr/local/bin/lab-pods", "755"},
	{"lab-break", "/usr/local/bin/lab-break", "755"},
}

// kubeKitServed are the names the gateway serves: the kit's files, the
// noshell binary of each architecture.
func kubeKitServed(name string) bool {
	for _, f := range kubeKitFiles {
		if f.src == name {
			return true
		}
	}
	switch name {
	case "noshell/server.amd64", "noshell/server.arm64", "noshell/server.i386":
		return true
	}
	return false
}

// kubeKitPackages is KUBE_WORLD of build-lab-image.mjs beyond the lab-node
// packages, with what the kit's scripts call.
const kubeKitPackages = "containerd containerd-ctr crun kubelet kubectl kube-apiserver etcd cri-tools cni-plugins catatonit busybox-static openssl iproute2 util-linux-misc curl ca-certificates"

// Exit codes of the install script.
const (
	// kitNeedsReboot: the machine runs cgroup v1 or hybrid; the kit switched
	// OpenRC to cgroup v2 (rc_cgroup_mode), which takes effect at the next boot.
	kitNeedsReboot = 3
)

// kubeKitScript installs the kit on an Alpine machine from the gateway gw and
// starts the node; its first argument `api` also starts etcd and
// kube-apiserver at boot, as the browser's lab-kube-api. It is idempotent.
func kubeKitScript(gw, packages string) string {
	var b strings.Builder
	fmt.Fprintf(&b, `#!/bin/sh
# The lab Kubernetes node kit (web/scripts/lab-kube) from the server lab at %s.
set -eu
# LAB_KIT_GW: the address this machine reaches the gateway at, when it differs.
GW=${LAB_KIT_GW:-%s}
API=${1:-}
command -v apk >/dev/null || { echo "lab-kube: the node kit needs Alpine Linux (apk)" >&2; exit 2; }
case $(uname -m) in
  x86_64) a=amd64 ;;
  aarch64) a=arm64 ;;
  i?86) a=i386 ;;
  *) echo "lab-kube: no node kit for $(uname -m)" >&2; exit 2 ;;
esac
# The kit's packages live in the community repository.
grep -q '/community/\?$' /etc/apk/repositories || sed -n 's#/main/\?$#/community#p' /etc/apk/repositories >> /etc/apk/repositories
apk add --no-cache %s >/dev/null || apk add --no-cache %s >/dev/null
fetch() {
  for i in 1 2 3 4 5 6; do
    if command -v curl >/dev/null; then curl -fsSL -o "$2.new" "$GW/agent/kit/lab-kube/$1" && break
    else wget -qO "$2.new" "$GW/agent/kit/lab-kube/$1" && break; fi
    [ "$i" = 6 ] && { echo "lab-kube: cannot fetch $1 from $GW" >&2; rm -f "$2.new"; exit 1; }
    sleep 3
  done
  chmod "$3" "$2.new" && mv -f "$2.new" "$2"
}
mkdir -p %s /usr/local/bin /etc/init.d
`, gw, shq(gw), packages, packages, kubeLib)
	for _, f := range kubeKitFiles {
		fmt.Fprintf(&b, "fetch \"%s\" %s %s\n", f.src, f.dst, f.mode)
	}
	fmt.Fprintf(&b, `# setup.sh enables the cgroup v2 controllers for the kubelet's pods: OpenRC
# must mount cgroup v2 alone.
grep -q '^rc_cgroup_mode="unified"' /etc/rc.conf 2>/dev/null || echo 'rc_cgroup_mode="unified"' >> /etc/rc.conf
rc-update add lab-kube default >/dev/null
[ "$API" = api ] && rc-update add lab-kube-api default >/dev/null
if awk '$3 == "cgroup" { found = 1 } END { exit !found }' /proc/mounts; then
  echo "lab-kube: the machine mounts cgroup v1; reboot it to run the node on cgroup v2" >&2
  exit %d
fi
rc-service lab-kube start >/dev/null
[ "$API" = api ] && rc-service lab-kube-api start >/dev/null
exit 0
`, kitNeedsReboot)
	return b.String()
}

// serveKit serves the kit: its install script and its files.
func (s *Server) serveKit(w http.ResponseWriter, r *http.Request) {
	if r.PathValue("kit") != "lab-kube" {
		writeErr(w, http.StatusNotFound, errors.New("no such kit"))
		return
	}
	name := r.PathValue("file")
	if name == "install.sh" {
		w.Header().Set("Content-Type", "text/x-shellscript")
		_, _ = w.Write([]byte(kubeKitScript(s.gatewayURL(r), s.kubePackages())))
		return
	}
	if !kubeKitServed(name) {
		writeErr(w, http.StatusNotFound, errors.New("no such file in the kit"))
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	http.ServeFile(w, r, filepath.Join(s.cfg.KitDir, "lab-kube", filepath.FromSlash(name)))
}

// gatewayURL is the address machines reach the gateway at: the configured
// one, or the one this request came to.
func (s *Server) gatewayURL(r *http.Request) string {
	if s.cfg.GatewayURL != "" {
		return strings.TrimRight(s.cfg.GatewayURL, "/")
	}
	if s.cfg.PublicURL != "" {
		return strings.TrimRight(s.cfg.PublicURL, "/")
	}
	scheme := "http"
	if r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https" {
		scheme = "https"
	}
	return scheme + "://" + r.Host
}
