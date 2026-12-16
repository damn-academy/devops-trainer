#!/usr/bin/env bash
# Downloads the published Kubernetes Time Machine builds from a site that
# serves them (by default https://damn.academy) into <out>, laid out as the
# site serves them:
#
#   <out>/rv64/time-machine/time-machine.json   version → wasm and wasm_exec objects
#   <out>/rv64/time-machine/objects/<sha256>.zstd|.js
#   <out>/rv64/node/node.json                    only the v1.37 control plane
#                                                (kube.wasm of the published node)
#
#   tools/time-machine/standalone/fetch-builds.sh <out> [version ...]
#
# Without versions it takes every version of the manifest and v1.37. Every
# object is named by the SHA-256 of its decoded bytes (publish.mjs), and the
# script decodes each one and checks that sum, so a damaged or substituted
# object fails the build. Env: TM_SITE (default https://damn.academy),
# JOBS (parallel downloads, default 4). Needs curl, jq, zstd, sha256sum.
set -euo pipefail
out=${1:?usage: fetch-builds.sh <out> [version ...]}
shift
want=("$@")
site=${TM_SITE:-https://damn.academy}
jobs=${JOBS:-4}
tm=$out/rv64/time-machine
mkdir -p "$tm/objects" "$out/rv64/node"

curl -fsSL --retry 5 "$site/rv64/time-machine/time-machine.json" -o "$tm/time-machine.full.json"
[[ $(jq -r .format "$tm/time-machine.full.json") == dt.time-machine/v1 ]] || { echo "unknown manifest format" >&2; exit 1; }
[[ $(jq -r .encoding "$tm/time-machine.full.json") == zstd ]] || { echo "the manifest is not zstd-encoded" >&2; exit 1; }

if ((${#want[@]})); then
  sel=$(printf '%s\n' "${want[@]}" | grep -v '^v1\.37$' | jq -R . | jq -sc . || true)
  jq --argjson v "${sel:-[]}" '.versions |= with_entries(select(.key as $k | $v | index($k)))' "$tm/time-machine.full.json" > "$tm/time-machine.json"
else
  cp "$tm/time-machine.full.json" "$tm/time-machine.json"
fi
rm "$tm/time-machine.full.json"

# One line per object: sha256, extension.
list=$(mktemp)
jq -r '.versions[] | "\(.wasm.sha256) zstd\n\(.wasmExec.sha256) js"' "$tm/time-machine.json" > "$list"

with_137=1
if ((${#want[@]})) && ! printf '%s\n' "${want[@]}" | grep -qx v1.37; then with_137=0; fi
if ((with_137)); then
  # Only the control plane of the published node: its worker images are not
  # used by the Time Machine. node.json points at the Time Machine's objects.
  node=$(curl -fsSL --retry 5 "$site/rv64/node/node.json")
  [[ $(jq -r '.encoding // "zstd"' <<<"$node") == zstd ]] || { echo "the node is not zstd-encoded" >&2; exit 1; }
  jq '{format, objects: "../time-machine/objects/", encoding: "zstd", kubeWasm, wasmExec}' <<<"$node" > "$out/rv64/node/node.json"
  jq -r '"\(.kubeWasm.sha256) zstd node\n\(.wasmExec.sha256) js node"' <<<"$node" >> "$list"
fi

fetch_one() { # sha256 ext [node]
  local sha=$1 ext=$2 from=$site/rv64/time-machine/objects
  [[ ${3:-} == node ]] && from=$site/rv64/node/objects
  local file=$tm/objects/$sha.$ext
  if [[ ! -s $file ]]; then
    curl -fsSL --retry 5 "$from/$sha.$ext" -o "$file.part"
    mv "$file.part" "$file"
  fi
  local got
  if [[ $ext == zstd ]]; then got=$(zstd -dc "$file" | sha256sum | cut -d' ' -f1)
  else got=$(sha256sum "$file" | cut -d' ' -f1); fi
  [[ $got == "$sha" ]] || { echo "object $sha.$ext: sha256 $got" >&2; rm -f "$file"; return 1; }
  echo "ok $sha.$ext"
}
export -f fetch_one
export site tm
awk '!seen[$1]++' "$list" | xargs -P "$jobs" -L 1 bash -c 'fetch_one "$@"' _ | sort | uniq -c | awk '{n += $1} END {print n " objects verified"}'
rm "$list"
echo "versions: $(jq -r '.versions | keys | join(" ")' "$tm/time-machine.json")$( ((with_137)) && echo ' v1.37')"
