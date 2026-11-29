#!/bin/sh
# Builds the server lab's images for linux/amd64 and linux/arm64 and pushes
# them as multi-arch indexes, on an amd64 Alpine host without Docker,
# BuildKit or emulation:
#
#   server-lab     the controller and gateway (tools/server-lab) on distroless
#   lab-node       a lab machine: Alpine, OpenRC as PID 1 and the lesson
#                  packages of web/scripts/build-lab-image.mjs (NODE_WORLD),
#                  so a machine starts in seconds and needs no Alpine mirror
#   kuberoot-host  the kr-1 pod: QEMU, UEFI firmware, dtlab, a kuberoot
#                  release and kubectl in dtlab's cache, so dtlab up --offline
#                  boots a node with no network at all
#
# Packages of the other architecture are unpacked by the host's apk; while
# their install scripts run in the new root, the host's static busybox stands
# in for the target's, and the target's busybox is put back afterwards.
#
# Needs apk, busybox-static, curl, jq, tar, go and crane logged in to $REG.
# Usage: tools/server-lab/images/build.sh [server-lab|lab-node|kuberoot-host ...]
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
KUBEROOT=${KUBEROOT:-latest}
OUT=${OUT:-/tmp/server-lab-images}
ARCHES=${ARCHES:-amd64 arm64}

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

# release: the kuberoot release's manifest and where its assets are.
release() {
	[ -f "$OUT/kuberoot-edge.json" ] && return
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
		(cd "$src" && CGO_ENABLED=0 GOOS=linux GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$d/server-lab" .)
		layer "$d" "$d.tar"
		push server-lab "$arch" "$d.tar" /server-lab gcr.io/distroless/static-debian12:nonroot
	done
	index server-lab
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
		sed -i -e 's/^#\{0,1\}rc_sys=.*/rc_sys="docker"/' -e 's/^#\{0,1\}rc_controller_cgroups=.*/rc_controller_cgroups="NO"/' "$r/etc/rc.conf"
		printf '{"profile":"lab-node","engine":"server-lab","release":"%s","arch":"%s"}\n' "$ALPINE" "$arch" >"$r/etc/dt/image"
		layer "$r" "$r.tar"
		push lab-node "$arch" "$r.tar" /usr/local/sbin/dt-init
	done
	index lab-node
}

kuberoot_host() {
	release
	base=$(cat "$OUT/kuberoot-base")
	manifest="$OUT/kuberoot-edge.json"
	for arch in $ARCHES; do
		r="$OUT/kuberoot-host-$arch"
		case $arch in amd64) qemu="qemu-system-x86_64 ovmf" ;; arm64) qemu="qemu-system-aarch64 aavmf" ;; esac
		# shellcheck disable=SC2086
		rootfs "$arch" "$r" bash socat curl ca-certificates qemu-img $qemu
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
		layer "$r" "$r.tar"
		push kuberoot-host "$arch" "$r.tar" /usr/local/sbin/kr-init
	done
	index kuberoot-host
}

mkdir -p "$OUT"
rm -f "$OUT/kuberoot-edge.json" "$OUT/kuberoot-base"
targets=${*:-server-lab lab-node kuberoot-host}
for t in $targets; do
	case $t in
	server-lab) server_lab ;;
	lab-node) lab_node ;;
	kuberoot-host) kuberoot_host ;;
	*) echo "unknown image $t" >&2; exit 2 ;;
	esac
done
