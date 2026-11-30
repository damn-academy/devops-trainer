#!/usr/bin/env bash
# Packs a registry laid out by site-registry.py into one image layer for the
# site: usr/share/nginx/html/registry/. Hard links stay links, so a blob
# shared by several repositories is stored once. The tar is reproducible:
# same input, same bytes.
#
#   tools/trainer-images/pack-registry.sh <registry dir> <out.tar>
#   crane append --insecure -f <out.tar> -t <registry>:5000/sankofa/devops-trainer-registry:<id>
#
# Then write sankofa/devops-trainer-registry@<digest> to deploy/kube-registry.ref;
# deploy/build/build.sh appends the layer to the site image.
set -euo pipefail
[[ $# == 2 ]] || { echo "usage: $0 <registry dir> <out.tar>" >&2; exit 2; }
src=$(cd "$1" && pwd)
out=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
here=$(cd "$(dirname "$0")" && pwd)
[[ -f $src/catalog.json && -d $src/v2 ]] || { echo "$src is not a site registry (site-registry.py)" >&2; exit 1; }

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
html=$stage/usr/share/nginx/html
mkdir -p "$html"
cp -a "$src" "$html/registry"
node "$here/../../deploy/stamp.mjs" "$stage"
cd "$stage"
find . -type d -exec chmod 755 {} +
find . -type f -exec chmod 644 {} +
find . -type d -exec touch -h -d '2020-01-01T00:00:00Z' {} +
find . -mindepth 1 | LC_ALL=C sort | tar --owner=0 --group=0 --numeric-owner --no-recursion -cf "$out.part" -T -
mv "$out.part" "$out"
echo "LAYER $(sha256sum "$out" | cut -d' ' -f1) $(stat -c %s "$out")"
