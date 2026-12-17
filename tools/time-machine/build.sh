#!/usr/bin/env bash
# Builds the Time Machine runtime of one Kubernetes release by handing it to
# the builder of its era: eras A to C (v0.2 to v1.5, etcd v2) are
# eras/etcd2, era D (v1.6 to v1.36 and v1.38, etcd v3) is eras/etcd3.
# v1.37 is the site's own engine, tools/kube-wasm.
#
# Usage: tools/time-machine/build.sh vX.Y [wasm|native]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
VERSION=${1:?usage: build.sh vX.Y [wasm|native]}
case "$VERSION" in
	v0.[0-9]|v0.[0-9][0-9]|v1.[0-5]) exec "$HERE/eras/etcd2/build.sh" "$@" ;;
esac
minor=${VERSION#v1.}
case "$minor" in
	''|*[!0-9]*) echo "build.sh: $VERSION is not a v1.N release" >&2; exit 2 ;;
esac
if { [ "$minor" -ge 6 ] && [ "$minor" -le 36 ]; } || [ "$minor" -eq 38 ]; then
	exec "$HERE/eras/etcd3/build.sh" "$@"
fi
echo "build.sh: no builder for $VERSION here (eras A to C cover v0.2 to v1.5, era D v1.6 to v1.36 and v1.38; v1.37 is tools/kube-wasm)" >&2
exit 2
