#!/usr/bin/env bash
# Builds the Time Machine runtime of one Kubernetes minor release of the etcd
# v2 era (v0.2 to v1.5): the release's own apiserver, controller-manager,
# scheduler and CLIs (kubecfg, kubectl) plus memetcd2, an in-memory etcd v2,
# in one GOOS=js GOARCH=wasm binary, with today's Go (1.27) in GOPATH mode.
#
# Usage (on a Linux build host, from a checkout of this repository):
#   tools/time-machine/eras/etcd2/build.sh v0.4          # -> $OUT/tm-v0.4.wasm
#   tools/time-machine/eras/etcd2/build.sh v0.4 native   # -> $OUT/tm-v0.4-native (test driver)
#
# Environment:
#   WORK       build root (/work/tm): the tree in $WORK/<version>/gopath/src/<import path>
#   OUT        output directory ($WORK/out): tm-<version>.wasm, wasm_exec.js, SHA256SUMS
#   K8S_GIT    where to clone from (https://github.com/kubernetes/kubernetes)
#   GO, NODE   toolchain binaries (from PATH)
#   GOFLAGS_P  parallel package builds (default 4)
set -euo pipefail

VERSION=${1:?usage: build.sh vMAJOR.MINOR [wasm|native]}
MODE=${2:-wasm}
VERSION=v${VERSION#v}
HERE=$(cd "$(dirname "$0")" && pwd)
TM=$(cd "$HERE/../.." && pwd)
WORK=${WORK:-/work/tm}
OUT=${OUT:-$WORK/out}
GO=${GO:-go}
NODE=${NODE:-node}
K8S_GIT=${K8S_GIT:-https://github.com/kubernetes/kubernetes}

line=$(awk -v v="$VERSION" '$1 == v' "$HERE/versions.tsv")
[ -n "$line" ] || { echo "build.sh: $VERSION is not in versions.tsv" >&2; exit 2; }
read -r _ TAG IMPORT <<<"$line"

GOPATH_DIR=$WORK/$VERSION/gopath
SRC=$GOPATH_DIR/src/$IMPORT
mkdir -p "$(dirname "$SRC")" "$WORK/gocache" "$WORK/tmp" "$OUT"
if [ ! -d "$SRC/.git" ]; then
	git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$TAG" "$K8S_GIT" "$SRC"
fi

# js variants of platform files, then the patches shared by all releases
# and the release's own.
python3 "$HERE/jsfix.py" "$SRC"
for p in "$HERE"/patches/common/*.patch "$HERE/patches/$VERSION"/*.patch; do
	[ -e "$p" ] || continue
	if git -C "$SRC" apply --reverse --check "$p" 2>/dev/null; then
		continue # already applied
	fi
	if ! git -C "$SRC" apply --check "$p" 2>/dev/null; then
		case $p in */common/*) continue ;; esac # a shared patch for other trees
	fi
	echo "patch: ${p#$HERE/}"
	git -C "$SRC" apply "$p"
done

# The runtime: harness, memetcd2 and the glue of this release.
GLUE=$(python3 "$HERE/gen.py" "$SRC" "$IMPORT" "$HERE/harness" "$TM/memetcd2")
echo "glue: $GLUE"

export GOCACHE=${GOCACHE:-$WORK/gocache} GOTMPDIR=$WORK/tmp TMPDIR=$WORK/tmp GOTOOLCHAIN=local
export GOMAXPROCS=${GOMAXPROCS:-6} GOGC=${GOGC:-50} GOMEMLIMIT=${GOMEMLIMIT:-6000MiB}
export GO111MODULE=off GOFLAGS=
GOPATH=$GOPATH_DIR
[ -d "$SRC/Godeps/_workspace" ] && GOPATH=$GOPATH:$SRC/Godeps/_workspace
export GOPATH
cd "$SRC"

OVERLAY=$(python3 "$HERE/overlay.py" "$("$GO" env GOROOT)" "$SRC" "$WORK/$VERSION/overlay")
LDFLAGS="-checklinkname=0 -X main.tmVersion=$VERSION -X main.tmTag=$TAG -X main.tmGlue=$GLUE"
# What hack/lib/version.sh would stamp (kubectl version, kubecfg -version).
MAJOR=${TAG#v}; MAJOR=${MAJOR%%.*}; MINOR=${VERSION#v*.}
COMMIT=$(git -C "$SRC" rev-parse HEAD)
for pkg in "$IMPORT/pkg/version" "$IMPORT/vendor/k8s.io/client-go/pkg/version"; do
	LDFLAGS="$LDFLAGS -X $pkg.gitMajor=$MAJOR -X $pkg.gitMinor=$MINOR -X $pkg.gitVersion=$TAG -X $pkg.gitCommit=$COMMIT -X $pkg.gitTreeState=clean -X $pkg.buildDate=1970-01-01T00:00:00Z"
done
P=${GOFLAGS_P:-4}

if [ "$MODE" = native ]; then
	nice "$GO" build -p "$P" -trimpath -overlay="$OVERLAY" -ldflags="$LDFLAGS" -o "$OUT/tm-$VERSION-native" ./cmd/time-machine
	ls -l "$OUT/tm-$VERSION-native"
	exit 0
fi

start=$(date +%s)
GOOS=js GOARCH=wasm nice "$GO" build -p "$P" -trimpath -overlay="$OVERLAY" -ldflags="${STRIP--s -w} $LDFLAGS" \
	-o "$OUT/tm-$VERSION.wasm" ./cmd/time-machine
echo "go build: $(($(date +%s) - start))s"
cp "$("$GO" env GOROOT)/lib/wasm/wasm_exec.js" "$OUT/wasm_exec.js"
f=$OUT/tm-$VERSION.wasm
gzip -9 -c "$f" > "$f.gz"
printf 'tm-%s.wasm raw=%d gzip=%d\n' "$VERSION" "$(stat -c %s "$f")" "$(stat -c %s "$f.gz")"
rm -f "$f.gz"
(cd "$OUT" && sha256sum tm-*.wasm wasm_exec.js > SHA256SUMS)
