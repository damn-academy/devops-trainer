#!/bin/sh
# Builds the server lab's images for linux/amd64 and linux/arm64 and pushes
# them as multi-arch indexes, on an amd64 Alpine host without Docker,
# BuildKit or emulation:
#
#   server-lab     the controller and gateway (tools/server-lab) on distroless
#   lab-node       a lab machine: Alpine, OpenRC as PID 1 and the lesson
#                  packages of web/scripts/build-lab-image.mjs (NODE_WORLD),
#                  so a machine starts in seconds and needs no Alpine mirror
#   lab-netpol     the NetworkPolicy agent of the server's kuberoot clusters
#                  (tools/server-lab/netpol): Alpine with nft and the agent
#   kuberoot-host  the kr-1 pod: QEMU, UEFI firmware, dtlab, git for the
#                  space's forge, a kuberoot release, kubectl in dtlab's
#                  cache and an image archive
#                  (mirror-pack) that dtlab's agent serves as the node's
#                  registry mirror, so dtlab up --offline boots a node with no
#                  network at all and its pods start
#
# Packages of the other architecture are unpacked by the host's apk; while
# their install scripts run in the new root, the host's static busybox stands
# in for the target's, and the target's busybox is put back afterwards.
#
# Needs apk, busybox-static, curl, jq, tar, go and crane logged in to $REG.
# Usage: tools/server-lab/images/build.sh [server-lab|server-lab-agent|alpine-disk|lab-node|lab-netpol|kuberoot-host ...]
set -eu
here=$(cd "$(dirname "$0")" && pwd)
src=$(cd "$here/.." && pwd)
REG=${REG:-ghcr.io/damn-academy}
VERSION=${VERSION:-0.1.1}
ALPINE=${ALPINE:-v3.24}
MIRROR=${MIRROR:-https://dl-cdn.alpinelinux.org/alpine}
DTLAB=${DTLAB:-0.2.1}
# A checkout's lab/ to build dtlab from instead of the release DTLAB (needed
# until a release has `up --offline`).
DTLAB_SRC=${DTLAB_SRC:-}
KUBEROOT=${KUBEROOT:-0.2.0}
# The kubepkg the archive's bundle is made with; default: the one the
# kuberoot release pins.
KUBEPKG=${KUBEPKG:-}
# The images of the cluster add-ons the Kubernetes lessons install on the
# company's server (web/src/engine/serverlab/addons.ts): the CSI hostpath
# driver and the NetworkPolicy agent (target lab-netpol below).
ADDON_IMAGES=${ADDON_IMAGES:-"registry.k8s.io/sig-storage/hostpathplugin:v1.19.0
registry.k8s.io/sig-storage/csi-provisioner:v6.4.1 registry.k8s.io/sig-storage/csi-node-driver-registrar:v2.18.1
ghcr.io/damn-academy/lab-netpol:0.4.0"}
# Argo CD of the GitOps lessons, as its core install (ARGOCD_INSTALL below)
# names its images; web/src/engine/serverlab/gitops.ts installs it.
ARGOCD_VERSION=${ARGOCD_VERSION:-v3.1.9}
ARGOCD_IMAGES=${ARGOCD_IMAGES:-"quay.io/argoproj/argocd:$ARGOCD_VERSION public.ecr.aws/docker/library/redis:7.2.11-alpine"}
ARGOCD_INSTALL=https://raw.githubusercontent.com/argoproj/argo-cd/$ARGOCD_VERSION/manifests/core-install.yaml
# Docker Hub's images are copied from this mirror of it (Docker Hub limits
# anonymous pulls); they keep their docker.io names in the archive.
HUB=${HUB:-mirror.gcr.io}
# Images the kuberoot node's archive carries besides the packages of its
# distribution: the pause image of the release's containerd (2.4 takes
# registry.k8s.io/pause:3.10.2) and what the course's cluster lessons run.
# NAME=REF puts REF in the archive as NAME: the lessons' trainer/web:1.0 is
# docker.io/trainer/web:1.0 to the node, built as ghcr.io/damn-academy/trainer
# (tools/trainer-images), and the Kubernetes lessons' Docker Hub tags are those
# the tab's node has (web/src/engine/kube-lite/real-facts.ts, NODE_IMAGES).
TRAINER=${TRAINER:-ghcr.io/damn-academy}
ARCHIVE_IMAGES=${ARCHIVE_IMAGES:-"registry.k8s.io/pause:3.10.2
$TRAINER/trainer/web:1.0 $TRAINER/trainer/web:1.1
$TRAINER/trainer/web:2.0 $TRAINER/trainer/web:2.1
$TRAINER/trainer/client:1.0 $TRAINER/trainer/hog:1.0 $TRAINER/trainer/job:1.0
docker.io/trainer/web:1.0=$TRAINER/trainer/web:1.0 docker.io/trainer/web:1.1=$TRAINER/trainer/web:1.1
docker.io/trainer/web:2.0=$TRAINER/trainer/web:2.0 docker.io/trainer/web:2.1=$TRAINER/trainer/web:2.1
docker.io/trainer/web:8080=$TRAINER/trainer/web:8080
docker.io/trainer/client:1.0=$TRAINER/trainer/client:1.0 docker.io/trainer/client:latest=$TRAINER/trainer/client:latest
docker.io/trainer/hog:1.0=$TRAINER/trainer/hog:1.0 docker.io/trainer/hog:latest=$TRAINER/trainer/hog:latest
docker.io/trainer/job:1.0=$TRAINER/trainer/job:1.0 docker.io/trainer/job:latest=$TRAINER/trainer/job:latest
docker.io/library/busybox:1.37=$HUB/library/busybox:1.37 docker.io/library/busybox:latest=$HUB/library/busybox:latest
docker.io/library/nginx:1.29=$HUB/library/nginx:1.29 docker.io/library/nginx:1.27=$HUB/library/nginx:1.27
docker.io/library/nginx:latest=$HUB/library/nginx:latest docker.io/library/redis:latest=$HUB/library/redis:latest
docker.io/library/nginx:alpine=$HUB/library/nginx:alpine docker.io/library/redis:8-alpine=$HUB/library/redis:8-alpine
docker.io/library/redis:8=$HUB/library/redis:8
docker.io/library/traefik:v3.8.0=$HUB/library/traefik:v3.8.0 ghcr.io/stefanprodan/podinfo:6.17.0
$ARGOCD_IMAGES
$ADDON_IMAGES"}
# The Helm charts the cluster lessons install by their public repositories
# (k8s-2.single-node: Traefik with the Gateway API, podinfo), kept for a
# space without internet: repository URL, chart, version. Their images are
# in ARCHIVE_IMAGES above.
OFFLINE_CHARTS=${OFFLINE_CHARTS:-"https://traefik.github.io/charts traefik 43.0.0
https://stefanprodan.github.io/podinfo podinfo 6.17.0"}
# Other files the lessons fetch by URL, kept the same way (k8s-2.single-node:
# the Gateway API definitions Traefik's chart no longer carries; the GitOps
# lessons: Argo CD's core install).
OFFLINE_FILES=${OFFLINE_FILES:-"https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.7.0/standard-install.yaml
$ARGOCD_INSTALL"}
# Helm on the lab-node machines, as the learner has it on a laptop.
HELM=${HELM:-v3.19.0}
OUT=${OUT:-/tmp/server-lab-images}
# INSECURE=1: $REG speaks plain HTTP (a test registry inside the cluster).
if [ -n "${INSECURE:-}" ]; then crane() { command crane --insecure "$@"; }; fi
ARCHES=${ARCHES:-amd64 arm64}

# offline_charts DEST: each chart of OFFLINE_CHARTS under DEST/<host>/<path>,
# with an index.yaml of that one version, where the upstream index puts it.
offline_charts() {
	echo "$OFFLINE_CHARTS" | while read -r repo name ver; do
		[ -n "$repo" ] || continue
		curl -fsSL -o "$OUT/index-$name.yaml" "$repo/index.yaml"
		url=$(grep -o "https://[^ ]*/$name-$ver\.tgz" "$OUT/index-$name.yaml" | head -1)
		[ -n "$url" ] || { echo "$repo: no $name $ver" >&2; exit 1; }
		app=$(awk -v v="$ver" '$1=="appVersion:"{a=$2} $1=="version:" && $2==v {print a; exit}' "$OUT/index-$name.yaml")
		d="$1/${repo#https://}"
		f="$1/${url#https://}"
		mkdir -p "$d" "$(dirname "$f")"
		curl -fsSL -o "$f" "$url"
		printf 'apiVersion: v1\nentries:\n  %s:\n  - apiVersion: v2\n    name: %s\n    version: %s\n    appVersion: %s\n    urls:\n    - %s\n    digest: %s\n    created: "2026-01-01T00:00:00Z"\ngenerated: "2026-01-01T00:00:00Z"\n' \
			"$name" "$name" "$ver" "$app" "$url" "$(sha256sum "$f" | cut -d' ' -f1)" >"$d/index.yaml"
	done
}

# training_charts DEST: the course's own chart repository (the simulator's
# "training" repository, tools/trainer-charts) at DEST/charts.example.test,
# packaged with the host's Helm. Its host is reserved (.test), so the lab
# serves it whether the space has internet or not.
training_charts() {
	h="$OUT/bin/helm"
	[ -x "$h" ] || fetch_helm "$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')" "$h"
	d="$1/charts.example.test"
	mkdir -p "$d"
	for c in "$src"/../trainer-charts/*/; do "$h" package "$c" -d "$d" >/dev/null; done
	"$h" repo index "$d" --url https://charts.example.test
}

# offline_files DEST: each URL of OFFLINE_FILES at DEST/<host>/<path>.
offline_files() {
	for u in $OFFLINE_FILES; do
		f="$1/${u#https://}"
		mkdir -p "$(dirname "$f")"
		curl -fsSL -o "$f" "$u"
	done
}

# fetch_helm ARCH DEST: Helm, checked against its published sha256.
fetch_helm() {
	t="$OUT/helm-$1.tgz"
	curl -fsSL -o "$t" "https://get.helm.sh/helm-$HELM-linux-$1.tar.gz"
	echo "$(curl -fsSL "https://get.helm.sh/helm-$HELM-linux-$1.tar.gz.sha256sum" | cut -d' ' -f1)  $t" | sha256sum -c - >/dev/null
	mkdir -p "$(dirname "$2")"
	tar -xzOf "$t" "linux-$1/helm" >"$2"
	chmod 0755 "$2"
}

# The lab-node package set: NODE_WORLD without the kernel and the boot
# loaders, which a container does not use. kubectl comes from upstream in
# the version of the kuberoot release's Kubernetes (see fetch_kubectl).
NODE_PACKAGES="openrc bash bash-completion coreutils util-linux util-linux-misc findutils grep sed gawk
diffutils procps-ng psmisc shadow sudo less nano vim file tar gzip xz tzdata
sfdisk lsblk blkid parted gptfdisk sgdisk lvm2 e2fsprogs e2fsprogs-extra dosfstools
openssh openssh-server openssh-keygen nginx curl wget ca-certificates openssl
iproute2 bridge-utils iptables ip6tables nftables dnsmasq tcpdump bind-tools iputils ethtool socat
netcat-openbsd iperf3 lsof strace rsync git git-daemon jq man-pages mandoc mandoc-apropos docs"

# elf_machine ARCH: the e_machine byte of the architecture's ELF binaries.
elf_machine() { case $1 in x86_64) echo 3e ;; aarch64) echo b7 ;; esac; }

# release: the kuberoot release's manifest and where its assets are. A
# directory in KUBEROOT holds a release's assets (hack/release/lab-assets.sh)
# for an image made before the release is published.
release() {
	[ -f "$OUT/kuberoot-edge.json" ] && return
	if [ -d "$KUBEROOT" ]; then
		echo "file://$(cd "$KUBEROOT" && pwd)" >"$OUT/kuberoot-base"
		cp "$KUBEROOT/kuberoot-edge.json" "$OUT/kuberoot-edge.json"
		return
	fi
	base=https://github.com/kuberoot-dev/kuberoot/releases/latest/download
	[ "$KUBEROOT" = latest ] || base="https://github.com/kuberoot-dev/kuberoot/releases/download/v${KUBEROOT#v}"
	echo "$base" >"$OUT/kuberoot-base"
	curl -fsSL -o "$OUT/kuberoot-edge.json" "$base/kuberoot-edge.json"
}

# fetch_kubectl ARCH DEST: upstream kubectl of the release's Kubernetes version, checked.
fetch_kubectl() {
	release
	v=$(jq -r .kubernetes "$OUT/kuberoot-edge.json")
	url="https://dl.k8s.io/release/$v/bin/linux/$1/kubectl"
	mkdir -p "$(dirname "$2")"
	curl -fsSL -o "$2" "$url"
	echo "$(curl -fsSL "$url.sha256")  $2" | sha256sum -c - >/dev/null
	chmod 0755 "$2"
}

# get_dtlab ARCH DEST: dtlab built from DTLAB_SRC, or the release's binary.
get_dtlab() {
	if [ -n "$DTLAB_SRC" ]; then
		(cd "$DTLAB_SRC" && CGO_ENABLED=0 GOOS=linux GOARCH="$1" go build -trimpath -ldflags="-s -w -X main.version=$VERSION-server-lab" -o "$2" ./cmd/dtlab)
	else
		curl -fsSL -o "$2" "https://github.com/damn-academy/devops-trainer/releases/download/dtlab-v$DTLAB/dtlab-linux-$1"
	fi
	chmod 0755 "$2"
}

apkarch() { case $1 in amd64) echo x86_64 ;; arm64) echo aarch64 ;; *) echo "unknown arch $1" >&2; exit 1 ;; esac; }

# rootfs ARCH DIR PACKAGES...: an Alpine root with these packages.
rootfs() {
	a=$(apkarch "$1")
	r=$2
	shift 2
	rm -rf "$r"
	mkdir -p "$r/etc/apk/keys"
	cp /usr/share/apk/keys/"$a"/* "$r/etc/apk/keys/"
	printf '%s/%s/main\n%s/%s/community\n' "$MIRROR" "$ALPINE" "$MIRROR" "$ALPINE" >"$r/etc/apk/repositories"
	if [ "$a" = "$(apk --print-arch)" ]; then
		apk --root "$r" --arch "$a" --initdb --no-cache add alpine-base "$@"
	else
		# apk runs each install script in the new root, where the host's static
		# busybox stands in for the target's; scripts that call another binary
		# of the target fail there and are replayed with busybox applets first.
		apk --root "$r" --arch "$a" --initdb --no-cache add --no-scripts alpine-baselayout busybox
		cp /bin/busybox.static "$r/bin/busybox"
		chroot "$r" /bin/busybox --install -s
		apk --root "$r" --arch "$a" --no-cache add alpine-base "$@" >/dev/null 2>&1 || true
		run_scripts "$r"
		# apk counts the scripts that failed in the first pass as errors from now
		# on; what matters is that the target's busybox is back.
		apk --root "$r" --arch "$a" --no-cache fix --no-scripts busybox || true
		[ "$(od -An -tx1 -j18 -N1 "$r/bin/busybox" | tr -d ' ')" = "$(elf_machine "$a")" ] || { echo "rootfs $a: busybox is not for $a" >&2; exit 1; }
	fi
	for p in "$@"; do apk --root "$r" --arch "$a" info -e "$p" >/dev/null || { echo "rootfs $a: $p is missing" >&2; exit 1; }; done
	rm -rf "$r"/dev/* "$r"/var/cache/apk/* "$r"/tmp/*
}

# run_scripts DIR: the packages' install scripts, replayed in a root of
# another architecture with the host's static busybox and its applets first
# on PATH, so no binary of the target runs (the scripts are idempotent).
# Triggers are left out: they rebuild caches (man index, setuid wrappers)
# a lab machine does without.
run_scripts() {
	r=$1
	bb=/tmp/.dt-bb
	mkdir -p "$r$bb/applets" "$r$bb/scripts"
	cp /bin/busybox.static "$r$bb/busybox"
	chroot "$r" $bb/busybox --install -s $bb/applets
	# apk 3 keeps the scripts in scripts.tar.gz, apk 2 in scripts.tar.
	for t in "$r"/lib/apk/db/scripts.tar*; do tar -xf "$t" -C "$r$bb/scripts"; done
	# apk's own order: packages as installed, each pre- then post-install.
	for phase in pre-install post-install; do
		awk '/^P:/{p=$0; sub(/^P:/,"",p)} /^V:/{v=$0; sub(/^V:/,"",v); print p "-" v}' "$r/lib/apk/db/installed" | while read -r pv; do
			for f in "$r$bb/scripts/$pv".*"$phase"; do
				[ -f "$f" ] || continue
				chroot "$r" $bb/busybox env PATH="$bb/applets:/usr/sbin:/usr/bin:/sbin:/bin" $bb/busybox sh "${f#"$r"}" >/dev/null 2>&1 || echo "rootfs: ${f##*/} failed" >&2
			done
		done
	done
	rm -rf "$r$bb"
}

# push NAME ARCH TAR ENTRYPOINT [BASE]: one platform's image, tagged NAME:VERSION-ARCH.
push() {
	ref="$REG/$1:$VERSION-$2"
	if [ -n "${5:-}" ]; then
		crane append --platform "linux/$2" -b "$5" -f "$3" -t "$ref" >/dev/null
	else
		crane append --oci-empty-base -f "$3" -t "$ref" >/dev/null
	fi
	crane mutate "$ref" --set-platform "linux/$2" --entrypoint "$4" -t "$ref" >/dev/null
}

# index NAME: the multi-arch index NAME:VERSION over the platform images.
index() {
	ms=""
	for arch in $ARCHES; do ms="$ms -m $REG/$1:$VERSION-$arch"; done
	# shellcheck disable=SC2086
	crane index append $ms -t "$REG/$1:$VERSION" >/dev/null
	echo "$REG/$1:$VERSION@$(crane digest "$REG/$1:$VERSION")"
}

layer() { tar -C "$1" --numeric-owner --owner=0 --group=0 -cf "$2" . 2>/dev/null || tar -C "$1" -cf "$2" .; }

server_lab() {
	for arch in $ARCHES; do
		d="$OUT/server-lab-$arch"
		rm -rf "$d" && mkdir -p "$d"
		(cd "$src" && CGO_ENABLED=0 GOOS=linux GOARCH="$arch" go build -trimpath -ldflags="-s -w -X main.version=$VERSION" -o "$d/server-lab" .)
		# The agent for both architectures: the gateway hands it to the space's
		# VMs and to companies' servers (/agent/download/<arch>).
		mkdir -p "$d/opt/server-lab/agent"
		for a in amd64 arm64; do
			(cd "$src" && CGO_ENABLED=0 GOOS=linux GOARCH="$a" go build -trimpath -ldflags="-s -w" -o "$d/opt/server-lab/agent/server-lab-agent-$a" ./agent)
		done
		# The Kubernetes node kit (kit.go): the guest files of the browser's
		# lab-kube image, which machines fetch from /agent/kit/lab-kube/.
		mkdir -p "$d/opt/server-lab/kits"
		cp -R "$src/../../web/scripts/lab-kube" "$d/opt/server-lab/kits/lab-kube"
		rm -f "$d/opt/server-lab/kits/lab-kube/"*.md "$d/opt/server-lab/kits/lab-kube/noshell/server.c"
		layer "$d" "$d.tar"
		push server-lab "$arch" "$d.tar" /server-lab gcr.io/distroless/static-debian12:nonroot
	done
	index server-lab
}

# The agent a company runs on its own Linux servers (the byo provider): a
# static binary, in an image for hosts that run containers and as a file to copy.
server_lab_agent() {
	for arch in $ARCHES; do
		d="$OUT/server-lab-agent-$arch"
		rm -rf "$d" && mkdir -p "$d"
		(cd "$src" && CGO_ENABLED=0 GOOS=linux GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$d/server-lab-agent" ./agent)
		layer "$d" "$d.tar"
		push server-lab-agent "$arch" "$d.tar" /server-lab-agent gcr.io/distroless/static-debian12
	done
	index server-lab-agent
}

# A KubeVirt containerDisk of Alpine's cloud image, for machines of the
# alpine class that need their own kernel or disks; cloud-init installs the
# lesson packages and the agent at the first boot (tools/server-lab/vm.go).
ALPINE_CLOUD=${ALPINE_CLOUD:-3.24.2}
alpine_disk() {
	for arch in $ARCHES; do
		a=$(apkarch "$arch")
		d="$OUT/alpine-disk-$arch"
		rm -rf "$d" && mkdir -p "$d/disk"
		f="alpine-$ALPINE_CLOUD-$a-cloudinit-r2.qcow2"
		curl -fsSL -o "$d/disk/alpine.qcow2" "$MIRROR/$ALPINE/releases/cloud/$f"
		echo "$(curl -fsSL "$MIRROR/$ALPINE/releases/cloud/$f.sha512" | cut -d' ' -f1)  $d/disk/alpine.qcow2" | sha512sum -c - >/dev/null
		tar -C "$d" --numeric-owner --owner=107 --group=107 -cf "$d.tar" disk
		ref="$REG/alpine-disk:$VERSION-$arch"
		crane append --oci-empty-base -f "$d.tar" -t "$ref" >/dev/null
		crane mutate "$ref" --set-platform "linux/$arch" -t "$ref" >/dev/null
	done
	index alpine-disk
}

# installer_disk: the media of the lesson on installing an OS, as a KubeVirt
# containerDisk (amd64: the lesson writes a BIOS GRUB). It is Alpine's virt
# ISO, its own boot and package repository untouched, with the course's
# repository added at /apks/main and /apks/community: the packages the
# browser's lab-installer has (web/scripts/build-lab-image.mjs
# INSTALLER_WORLD) and those setup-disk puts on the new system, with their
# dependencies, next to Alpine's signed indexes, as in the browser's media.
INSTALLER_PACKAGES="bash less nano sfdisk lsblk blkid parted gptfdisk lvm2 e2fsprogs dosfstools
util-linux-misc syslinux grub grub-bios openssh curl iproute2 man-pages mandoc
alpine-base linux-virt linux-firmware-none mkinitfs"
installer_disk() {
	arch=amd64
	a=$(apkarch "$arch")
	d="$OUT/installer-disk"
	rm -rf "$d" && mkdir -p "$d/disk" "$d/all" "$d/main/$a" "$d/community/$a"
	iso="alpine-virt-$ALPINE_CLOUD-$a.iso"
	curl -fsSL -o "$d/virt.iso" "$MIRROR/$ALPINE/releases/$a/$iso"
	echo "$(curl -fsSL "$MIRROR/$ALPINE/releases/$a/$iso.sha256" | cut -d' ' -f1)  $d/virt.iso" | sha256sum -c - >/dev/null
	for r in main community; do curl -fsSL -o "$d/$r/$a/APKINDEX.tar.gz" "$MIRROR/$ALPINE/$r/$a/APKINDEX.tar.gz"; done
	# shellcheck disable=SC2086
	apk fetch --arch "$a" --allow-untrusted --no-cache -R -o "$d/all" \
		-X "$MIRROR/$ALPINE/main" -X "$MIRROR/$ALPINE/community" $INSTALLER_PACKAGES >/dev/null
	tar -xzOf "$d/main/$a/APKINDEX.tar.gz" APKINDEX | awk -F: '/^P:/{p=$2} /^V:/{print p"-"$2".apk"}' >"$d/main.list"
	for f in "$d"/all/*.apk; do
		if grep -qxF "$(basename "$f")" "$d/main.list"; then mv "$f" "$d/main/$a/"; else mv "$f" "$d/community/$a/"; fi
	done
	xorriso -indev "$d/virt.iso" -outdev "$d/disk/installer.iso" -boot_image any replay \
		-map "$d/main" /apks/main -map "$d/community" /apks/community >/dev/null 2>&1
	tar -C "$d" --numeric-owner --owner=107 --group=107 -cf "$d.tar" disk
	ref="$REG/installer-disk:$VERSION-$arch"
	crane append --oci-empty-base -f "$d.tar" -t "$ref" >/dev/null
	crane mutate "$ref" --set-platform "linux/$arch" -t "$ref" >/dev/null
	ARCHES=$arch index installer-disk
}

lab_node() {
	for arch in $ARCHES; do
		r="$OUT/lab-node-$arch"
		# shellcheck disable=SC2086
		rootfs "$arch" "$r" $NODE_PACKAGES
		install -m 0644 "$here/lab-node/inittab" "$r/etc/inittab"
		install -D -m 0644 "$here/lab-node/bashrc" "$r/etc/dt/bashrc"
		install -D -m 0755 "$here/lab-node/dt-init" "$r/usr/local/sbin/dt-init"
		fetch_kubectl "$arch" "$r/usr/bin/kubectl"
		fetch_helm "$arch" "$r/usr/bin/helm"
		sed -i -e 's/^#\{0,1\}rc_sys=.*/rc_sys="docker"/' -e 's/^#\{0,1\}rc_controller_cgroups=.*/rc_controller_cgroups="NO"/' "$r/etc/rc.conf"
		printf '{"profile":"lab-node","engine":"server-lab","release":"%s","arch":"%s"}\n' "$ALPINE" "$arch" >"$r/etc/dt/image"
		layer "$r" "$r.tar"
		push lab-node "$arch" "$r.tar" /usr/local/sbin/dt-init
	done
	index lab-node
}

# The NetworkPolicy agent the server's kuberoot clusters run as a DaemonSet:
# kuberoot's kernel has nftables but no NFQUEUE, which the usual agents need.
lab_netpol() {
	for arch in $ARCHES; do
		r="$OUT/lab-netpol-$arch"
		rootfs "$arch" "$r" nftables
		(cd "$src" && CGO_ENABLED=0 GOOS=linux GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$r/usr/local/bin/lab-netpol" ./netpol)
		layer "$r" "$r.tar"
		push lab-netpol "$arch" "$r.tar" /usr/local/bin/lab-netpol
	done
	index lab-netpol
}

# kubepkg_bundle: the packages of the release's distribution in a kubepkg
# bundle, made with the kubepkg the release pins, and that kubepkg and
# mirror-pack for this host.
kubepkg_bundle() {
	[ -f "$OUT/edge-packages.tar" ] && return
	v=$(jq -r .version "$OUT/kuberoot-edge.json")
	pin=${KUBEPKG:-$(curl -fsSL "https://raw.githubusercontent.com/kuberoot-dev/kuberoot/v${v#v}/build/kubepkg/go.mod" | awk '$1 == "require" && $2 == "github.com/kuberoot-dev/kubepkg" {print $3}')}
	[ -n "$pin" ] || { echo "kuberoot $v: no kubepkg pin" >&2; exit 1; }
	mkdir -p "$OUT/bin"
	GOBIN="$OUT/bin" CGO_ENABLED=0 go install "github.com/kuberoot-dev/kubepkg/cmd/kubepkg@$pin"
	(cd "$here/mirror-pack" && CGO_ENABLED=0 go build -trimpath -o "$OUT/bin/mirror-pack" .)
	curl -fsSL -o "$OUT/kubepkg-recipes.pub" https://raw.githubusercontent.com/kuberoot-dev/kubepkg-recipes/main/keys/index.pub
	"$OUT/bin/kubepkg" bundle create "kuberoot-$(jq -r .distro "$OUT/kuberoot-edge.json")" \
		--repo https://kuberoot-dev.github.io/kubepkg-recipes/index.yaml --public-key "$OUT/kubepkg-recipes.pub" \
		-o "$OUT/edge-packages.tar"
}

kuberoot_host() {
	release
	kubepkg_bundle
	base=$(cat "$OUT/kuberoot-base")
	manifest="$OUT/kuberoot-edge.json"
	for arch in $ARCHES; do
		r="$OUT/kuberoot-host-$arch"
		case $arch in amd64) qemu="qemu-system-x86_64 ovmf" ;; arm64) qemu="qemu-system-aarch64 aavmf" ;; esac
		# shellcheck disable=SC2086
		# git: the space's training forge (server-lab-agent --forge runs git http-backend).
		rootfs "$arch" "$r" bash socat curl ca-certificates qemu-img git git-daemon $qemu
		get_dtlab "$arch" "$r/usr/local/bin/dtlab"
		# What dtlab up would download besides the release: the learner VM's
		# kubectl, under the name dtlab caches it by (kr-init copies it in).
		fetch_kubectl "$arch" "$r/opt/dtlab-cache/files/kubectl-linux-$arch"
		install -D -m 0755 "$here/kuberoot-host/kr-init" "$r/usr/local/sbin/kr-init"
		# The release's files for this architecture, by asset name beside the manifest:
		# dtlab up --kuberoot reads such a directory as it reads a download.
		mkdir -p "$r/opt/kuberoot"
		cp "$manifest" "$r/opt/kuberoot/"
		jq -r --arg a "$arch" '.files[] | select(.arch == $a and ((.os // "linux") == "linux")) | "\(.name) \(.sha256)"' "$manifest" | while read -r name sum; do
			curl -fsSL -o "$r/opt/kuberoot/$name" "$base/$name"
			echo "$sum  $r/opt/kuberoot/$name" | sha256sum -c - >/dev/null
		done
		# The node's registry mirror: the distribution's packages and the
		# images above, for this architecture only (kr-init links it to
		# <root>/mirror, where dtlab serves it).
		# shellcheck disable=SC2086
		"$OUT/bin/mirror-pack" ${INSECURE:+-insecure} -o "$r/opt/dtlab-mirror" -platform "linux/$arch" -kubepkg "$OUT/bin/kubepkg" \
			-bundle "$OUT/edge-packages.tar" -public-key "$OUT/kubepkg-recipes.pub" $ARCHIVE_IMAGES
		# The lessons' chart repositories, served over HTTPS as their own hosts in
		# a space without internet (server-lab-agent --charts).
		offline_charts "$r/opt/dtlab-charts"
		training_charts "$r/opt/dtlab-charts"
		offline_files "$r/opt/dtlab-charts"
		layer "$r" "$r.tar"
		push kuberoot-host "$arch" "$r.tar" /usr/local/sbin/kr-init
	done
	index kuberoot-host
}

mkdir -p "$OUT"
rm -f "$OUT/kuberoot-edge.json" "$OUT/kuberoot-base" "$OUT/edge-packages.tar"
targets=${*:-server-lab lab-node kuberoot-host}
for t in $targets; do
	case $t in
	server-lab) server_lab ;;
	server-lab-agent) server_lab_agent ;;
	alpine-disk) alpine_disk ;;
	installer-disk) installer_disk ;;
	lab-node) lab_node ;;
	lab-netpol) lab_netpol ;;
	kuberoot-host) kuberoot_host ;;
	*) echo "unknown image $t" >&2; exit 2 ;;
	esac
done
