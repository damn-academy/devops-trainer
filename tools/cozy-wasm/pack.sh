#!/usr/bin/env bash
# Packs the published in-tab Cozystack (publish.mjs: cozy.wasm, the bundle,
# kube.wasm, wasm_exec.js, their .gz copies and the console) into one image
# layer for the site: usr/share/nginx/html/cozystack-kw/.
#
#   tools/cozy-wasm/pack.sh <published dir> <out.tar>
#
# The console's text files get .gz copies as well (gzip_static). The tar is
# reproducible: same input, same bytes, so an unchanged platform is stored
# once in the registry. Push it as a one-layer image and name it in
# deploy/cozystack-kw.ref (deploy/README.md); deploy/build/build.sh appends it.
set -euo pipefail
[[ $# == 2 ]] || { echo "usage: $0 <published dir> <out.tar>" >&2; exit 2; }
pub=$(cd "$1" && pwd)
out=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
here=$(cd "$(dirname "$0")" && pwd)

for f in cozy.wasm cozy.wasm.gz cozystack-bundle.json cozystack-bundle.json.gz kube.wasm kube.wasm.gz wasm_exec.js console/index.html console/kw-shim.js; do
  [[ -f $pub/$f ]] || { echo "no $f in $pub (run publish.mjs first)" >&2; exit 1; }
done
grep -q 'kw-shim.js' "$pub/console/index.html" || { echo "console/index.html does not load kw-shim.js" >&2; exit 1; }

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
html=$stage/usr/share/nginx/html/cozystack-kw
mkdir -p "$html"
cp -R "$pub/." "$html/"
find "$html/console" -type f \( -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.svg' -o -name '*.txt' \) \
  -size +1k ! -name '*.gz' -exec gzip -9 -n -kf {} +
[[ -f $html/wasm_exec.js.gz ]] || gzip -9 -n -k "$html/wasm_exec.js"
node "$here/../../deploy/stamp.mjs" "$stage"
cd "$stage"
find . -type d -exec chmod 755 {} +
find . -type f -exec chmod 644 {} +
find . -type d -exec touch -h -d '2020-01-01T00:00:00Z' {} +
find . -mindepth 1 | LC_ALL=C sort | tar --owner=0 --group=0 --numeric-owner --no-recursion -cf "$out.part" -T -
mv "$out.part" "$out"
echo "LAYER $(sha256sum "$out" | cut -d' ' -f1) $(stat -c %s "$out" 2>/dev/null || stat -f %z "$out")"
