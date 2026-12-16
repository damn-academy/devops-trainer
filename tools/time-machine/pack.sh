#!/usr/bin/env bash
# Packs the published Time Machine builds (publish.mjs: objects/ and
# time-machine.json) into one image layer for the site:
# usr/share/nginx/html/rv64/time-machine/.
#
#   tools/time-machine/pack.sh <published dir> <out.tar>
#
# The objects are already compressed and named by content, so the layer is
# packed as it is. The tar is reproducible: same input, same bytes, so an
# unchanged set of builds is stored once in the registry. Push it as a
# one-layer image and name it in deploy/time-machine.ref (deploy/README.md);
# deploy/build/build.sh appends it.
set -euo pipefail
[[ $# == 2 ]] || { echo "usage: $0 <published dir> <out.tar>" >&2; exit 2; }
pub=$(cd "$1" && pwd)
out=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")

[[ -f $pub/time-machine.json && -d $pub/objects ]] || { echo "no time-machine.json or objects/ in $pub (run publish.mjs first)" >&2; exit 1; }
# Every object the manifest names must be there: a missing one would show up
# only when a learner opens that version.
node -e '
  const fs = require("fs"), path = require("path");
  const dir = process.argv[1];
  const m = JSON.parse(fs.readFileSync(path.join(dir, "time-machine.json"), "utf8"));
  const names = new Set(fs.readdirSync(path.join(dir, "objects")));
  let missing = 0;
  for (const [v, e] of Object.entries(m.versions ?? {})) {
    for (const o of [e.wasm, e.wasmExec ?? e.wasm_exec]) {
      if (!o) continue;
      const ok = [...names].some((n) => n.startsWith(o.sha256 + "."));
      if (!ok) { console.error(`${v}: object ${o.sha256} is missing`); missing++; }
    }
  }
  if (missing) process.exit(1);
' "$pub"
(cd "$pub" && [[ ! -f SHA256SUMS ]] || sha256sum --quiet -c SHA256SUMS)

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
html=$stage/usr/share/nginx/html/rv64/time-machine
mkdir -p "$html"
cp -R "$pub/." "$html/"
cd "$stage"
find . -type d -exec chmod 755 {} +
find . -type f -exec chmod 644 {} +
find . -exec touch -h -d '2020-01-01T00:00:00Z' {} +
find . -mindepth 1 | LC_ALL=C sort | tar --owner=0 --group=0 --numeric-owner --no-recursion -cf "$out.part" -T -
mv "$out.part" "$out"
echo "LAYER $(sha256sum "$out" | cut -d' ' -f1) $(stat -c %s "$out" 2>/dev/null || stat -f %z "$out")"
