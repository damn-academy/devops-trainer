#!/usr/bin/env bash
# Builds the Time Machine runtime of one Kubernetes release by handing it to
# the builder of its era. This minimal dispatcher knows era D (v1.6 to v1.36,
# eras/etcd3); the builder of eras A to C adds the earlier releases here.
#
# Usage: tools/time-machine/build.sh vX.Y [wasm|native]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
VERSION=${1:?usage: build.sh vX.Y [wasm|native]}
minor=${VERSION#v1.}
case "$minor" in
	''|*[!0-9]*) echo "build.sh: $VERSION is not a v1.N release" >&2; exit 2 ;;
esac
if [ "$minor" -ge 6 ] && [ "$minor" -le 36 ]; then
	exec "$HERE/eras/etcd3/build.sh" "$@"
fi
echo "build.sh: no builder for $VERSION here (era D covers v1.6 to v1.36; v1.37 is tools/kube-wasm)" >&2
exit 2
