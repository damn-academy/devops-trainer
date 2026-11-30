#!/usr/bin/env bash
# Builds the worker medium's containerd: upstream v2.4.2 (the version of the
# R16 medium) with the patches here, for linux/riscv64, without cgo (the
# release build links statically with cgo; only the btrfs snapshotter needs
# it, and the node's /var is a tmpfs).
#
#   tools/kube-wasm/node/containerd/build.sh <work dir>   # → <work dir>/containerd
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=${1:?work dir}
mkdir -p "$work"
src=$work/containerd-src
[ -d "$src/.git" ] || git clone --quiet --depth 1 --branch v2.4.2 https://github.com/containerd/containerd "$src"
cd "$src"
for p in "$here"/*.patch; do git apply --reverse --check "$p" 2>/dev/null || git apply "$p"; done
CGO_ENABLED=0 GOOS=linux GOARCH=riscv64 GORISCV64=rva20u64 go build -trimpath \
  -tags urfave_cli_no_docs,osusergo,netgo,static_build,no_btrfs \
  -ldflags "-X github.com/containerd/containerd/v2/version.Version=v2.4.2-kubewasm1 -X github.com/containerd/containerd/v2/version.Revision=b7a25261e029d68978bbf290df0a62fc819b3c51 -X github.com/containerd/containerd/v2/version.Package=github.com/containerd/containerd/v2 -s -w" \
  -o "$work/containerd" ./cmd/containerd
sha256sum "$work/containerd"
