#!/usr/bin/env bash
# Builds the trainer/* images (images.txt) for linux/amd64, linux/arm64 and
# linux/riscv64 and pushes them as multi-arch indexes:
#
#   tools/trainer-images/build.sh <prefix>     e.g. ghcr.io/damn-academy
#                                              -> ghcr.io/damn-academy/trainer/web:1.0
#
# Every image is busybox:1.37 (pinned below: the shell and tools of
# `kubectl exec`), one layer with the trainer binary and its curl, dig and
# kubectl links (the same bytes in every image, so it is stored once), and one tiny
# layer with /etc/trainer-image (the role and tag). Same sources, same Go,
# same images: the layers are reproducible tars and Go builds with
# -trimpath and no build ID.
#
# Needs go and crane on PATH. The per-architecture images are assembled in a
# throwaway in-memory registry (crane registry serve), so the target only
# gets the indexes and their manifests, no per-architecture tags.
# Env: WORK (scratch dir, default mktemp), ARCHES (default below),
# TARGET_FLAGS (crane flags for the target, e.g. --insecure for a local registry),
# HUB (where to read Docker Hub images: docker.io, or a mirror such as
# mirror.gcr.io when Docker Hub's anonymous pull limit is reached).
set -euo pipefail
[[ $# == 1 ]] || { echo "usage: $0 <registry prefix>" >&2; exit 2; }
prefix=${1%/}
here=$(cd "$(dirname "$0")" && pwd)
BUSYBOX=${HUB:-docker.io}/library/busybox@sha256:a7dbc319b1438115a207e11930dc4bb3e643dcb3ec0bdd694bb36cd8fad289ec # 1.37
ARCHES=${ARCHES:-amd64 arm64 riscv64}
SOURCE=https://github.com/damn-academy/devops-trainer
work=${WORK:-$(mktemp -d)}
read -r -a target <<<"${TARGET_FLAGS:-}"
mkdir -p "$work"
# crane logs every blob; keep that out of the output (see $work/crane.log).
crane() { command crane "$@" 2>>"$work/crane.log"; }

# A reproducible tar of a directory: sorted, root-owned, fixed mtimes.
reprotar() {
  (
    cd "$1"
    find . -mindepth 1 -exec touch -h -d '2020-01-01T00:00:00Z' {} +
    find . -mindepth 1 | LC_ALL=C sort | tar --owner=0 --group=0 --numeric-owner --no-recursion -cf "$2" -T -
  )
}

port=$((20000 + RANDOM % 20000))
command crane registry serve --address "127.0.0.1:$port" >"$work/registry.log" 2>&1 &
stage_pid=$!
trap 'kill $stage_pid 2>/dev/null || true' EXIT
stage=127.0.0.1:$port
for _ in $(seq 50); do crane catalog --insecure "$stage" >/dev/null 2>&1 && break; sleep 0.2; done

# The base of each architecture, read once.
for arch in $ARCHES; do
  crane copy --insecure "${BUSYBOX%@*}@$(crane digest --platform "linux/$arch" "$BUSYBOX")" "$stage/busybox:$arch" >/dev/null
done

for arch in $ARCHES; do
  root=$work/bin-$arch
  rm -rf "$root"
  mkdir -p "$root/usr/local/bin"
  (cd "$here/trainer" && CGO_ENABLED=0 GOOS=linux GOARCH=$arch GOFLAGS=-mod=mod go build -trimpath -buildvcs=false \
    -ldflags='-s -w -buildid=' -o "$root/usr/local/bin/trainer" .)
  ln -s trainer "$root/usr/local/bin/curl"
  ln -s trainer "$root/usr/local/bin/dig"
  ln -s trainer "$root/usr/local/bin/kubectl"
  chmod 755 "$root/usr/local/bin/trainer"
  reprotar "$root" "$work/bin-$arch.tar"
  echo "BINARY $arch $(stat -c %s "$root/usr/local/bin/trainer") bytes"
done

grep -v '^\s*\(#\|$\)' "$here/images.txt" | while read -r repo tags conf; do
  tag=${tags%%,*}
  etc=$work/etc-${repo//\//-}-$tag
  rm -rf "$etc"
  mkdir -p "$etc/etc"
  tr ' ' '\n' <<<"$conf" >"$etc/etc/trainer-image"
  chmod 644 "$etc/etc/trainer-image"
  reprotar "$etc" "$etc.tar"
  ports=()
  if [[ $conf == *role=web* ]]; then
    p=$(tr ' ' '\n' <<<"$conf" | sed -n 's/^port=//p')
    ports=(--exposed-ports "${p:-80}/tcp")
  fi
  manifests=()
  for arch in $ARCHES; do
    ref=$stage/$repo:$tag-$arch
    crane append --insecure -b "$stage/busybox:$arch" -f "$work/bin-$arch.tar" -f "$etc.tar" -t "$ref" >/dev/null
    crane mutate --insecure "$ref" --cmd /usr/local/bin/trainer "${ports[@]}" \
      -l "org.opencontainers.image.source=$SOURCE" \
      -l "org.opencontainers.image.title=$repo:$tag" \
      -l "org.opencontainers.image.description=damn.academy course image $repo:$tag" -t "$ref" >/dev/null
    manifests+=(-m "$(crane digest --insecure "$ref" | sed "s|^|$stage/$repo@|")")
  done
  crane index append --insecure "${manifests[@]}" -t "$stage/$repo:$tag" >/dev/null
  # ghcr.io creates a package on its first push and refuses manifests
  # pushed alongside meanwhile (DENIED); a second try goes through.
  for try in 1 2 3; do
    crane copy --insecure "$stage/$repo:$tag" "$prefix/$repo:$tag" >/dev/null && break
    [[ $try == 3 ]] && exit 1
    sleep 5
  done
  for alias in ${tags//,/ }; do
    [[ $alias == "$tag" ]] || crane tag "${target[@]}" "$prefix/$repo:$tag" "$alias" >/dev/null
  done
  echo "IMAGE $prefix/$repo:$tags $(crane digest "${target[@]}" "$prefix/$repo:$tag")"
done
