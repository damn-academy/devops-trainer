#!/usr/bin/env bash
# Copy the two site layers that are not in git (the kube-wasm node and the
# node's image registry, deploy/kube-node.ref and deploy/kube-registry.ref)
# from the registry the damn.academy build uses to $LAYERS_REG, where the
# release workflow (deploy/release/images.sh) reads them. The manifest
# digest stays the same, so the .ref files name them in both places. Run
# it where both registries are reachable and crane is logged in to
# $LAYERS_REG, after the .ref files change.
#
#   SRC=<build registry>:5000 deploy/release/publish-layers.sh
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
SRC=${SRC:?SRC is the registry the .ref files point into, e.g. 10.0.0.5:5000}
LAYERS_REG=${LAYERS_REG:-ghcr.io/damn-academy}
for part in node registry; do
  ref=$(tr -d '[:space:]' < "$root/deploy/kube-$part.ref")
  digest=${ref#*@}
  crane copy ${INSECURE_SRC:+--insecure} "$SRC/$ref" "$LAYERS_REG/site-$part:${digest:7:12}"
  [[ $(crane digest "$LAYERS_REG/site-$part:${digest:7:12}") == "$digest" ]] || { echo "digest changed for $part" >&2; exit 1; }
  echo "$LAYERS_REG/site-$part@$digest"
done
