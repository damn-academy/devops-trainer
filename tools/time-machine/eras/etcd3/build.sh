#!/usr/bin/env bash
# Builds the era D Time Machine runtime for one Kubernetes minor release
# (v1.6 to v1.36, and v1.38): kube-apiserver, kube-controller-manager, kube-scheduler
# and kubectl of that release plus an in-memory etcd v3, in one
# GOOS=js GOARCH=wasm binary, with the Go toolchain on PATH (1.27).
#
# Usage (on a Linux build host, from a checkout of this repository):
#   tools/time-machine/eras/etcd3/build.sh v1.16          # -> $WORK/out/tm-v1.16.wasm
#   tools/time-machine/eras/etcd3/build.sh v1.16 native   # -> $WORK/out/tm-v1.16-native
#
# Environment:
#   WORK      build root (/work/tm): sources in $WORK/<version>, output in $WORK/out
#   GO, NODE  toolchain binaries (from PATH)
#   BROTLI=0  skip the brotli measurement
#   GOFLAGS_P parallel package builds (default 4)
#   STRIP     linker flags that strip the binary (default "-s -w"; empty keeps
#             the function names, for example for node --cpu-prof)
set -euo pipefail

VERSION=${1:?usage: build.sh vMAJOR.MINOR [wasm|native]}
MODE=${2:-wasm}
VERSION=v${VERSION#v}
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/work/tm}
GO=${GO:-go}
NODE=${NODE:-node}
OUT=$WORK/out

line=$(awk -v v="$VERSION" '$1 == v' "$HERE/versions.tsv")
[ -n "$line" ] || { echo "build.sh: $VERSION is not in versions.tsv" >&2; exit 2; }
read -r _ TAG GLUE KUBECTL TAGS <<<"$line"
[ "$TAGS" = - ] && TAGS=

GOPATH_DIR=$WORK/$VERSION/gopath
SRC=$GOPATH_DIR/src/k8s.io/kubernetes
mkdir -p "$GOPATH_DIR/src/k8s.io" "$WORK/gocache" "$WORK/tmp" "$OUT"
if [ ! -d "$SRC/.git" ]; then
	git clone --quiet --depth 1 --branch "$TAG" https://github.com/kubernetes/kubernetes "$SRC"
fi

# js variants of platform files, then the release's own patches.
python3 "$HERE/jsfix.py" "$SRC"
if [ -d "$HERE/patches/$VERSION" ]; then
	for p in "$HERE/patches/$VERSION"/*.patch; do
		[ -e "$p" ] || continue
		if git -C "$SRC" apply --reverse --check "$p" 2>/dev/null; then
			continue # already applied
		fi
		echo "patch: $(basename "$p")"
		git -C "$SRC" apply "$p"
	done
fi

# Trees that do not commit the generated OpenAPI definitions.
"$HERE/gen-openapi.sh" "$SRC" "$GOPATH_DIR"
"$HERE/gen-bindata.sh" "$SRC" "$GOPATH_DIR"

# The runtime: shared code, memetcd and the glue of this release group.
DST=$SRC/cmd/tm-runtime
rm -rf "$DST"
mkdir -p "$DST/memetcd"
cp "$HERE"/harness/common/*.go "$DST/"
cp "$HERE"/harness/common/memetcd/*.go "$DST/memetcd/"
cp "$HERE/harness/glue/$GLUE"/*.go "$DST/"
cp "$HERE/harness/kubectl/$KUBECTL.go" "$DST/kubectl.go"
# Logging: glog until v1.12, k8s.io/klog in v1.13 to v1.18, klog/v2 later.
if [ -d "$SRC/vendor/k8s.io/klog/v2" ] || [ -d "$SRC/staging/src/k8s.io/klog/v2" ] || grep -q 'k8s.io/klog/v2 ' "$SRC/go.mod" 2>/dev/null; then
	cp "$HERE/harness/log/klogv2.go" "$DST/log.go"
elif [ -d "$SRC/vendor/k8s.io/klog" ]; then
	cp "$HERE/harness/log/klog.go" "$DST/log.go"
else
	cp "$HERE/harness/log/glog.go" "$DST/log.go"
fi
# memetcd imports the etcd v3 API packages under the path this tree vendors.
if [ -d "$SRC/vendor/go.etcd.io/etcd/api/v3/etcdserverpb" ]; then
	ETCDPB=go.etcd.io/etcd/api/v3/etcdserverpb MVCCPB=go.etcd.io/etcd/api/v3/mvccpb
elif [ -d "$SRC/vendor/go.etcd.io/etcd/etcdserver/etcdserverpb" ]; then
	ETCDPB=go.etcd.io/etcd/etcdserver/etcdserverpb MVCCPB=go.etcd.io/etcd/mvcc/mvccpb
else
	ETCDPB=github.com/coreos/etcd/etcdserver/etcdserverpb MVCCPB=github.com/coreos/etcd/mvcc/mvccpb
fi
# etcd 3.7 adds KV.RangeStream, which kube-apiserver v1.38 calls for lists.
if grep -qs 'RangeStream(\*RangeRequest' "$SRC/vendor/$ETCDPB"/*.go; then
	cp "$HERE/harness/common/memetcd/rangestream.go.txt" "$DST/memetcd/rangestream.go"
fi
sed -i -e "s#go.etcd.io/etcd/api/v3/etcdserverpb#$ETCDPB#" -e "s#go.etcd.io/etcd/api/v3/mvccpb#$MVCCPB#" "$DST"/memetcd/*.go
# Old etcd API packages take golang.org/x/net/context, not context.
if grep -qs '"golang.org/x/net/context"' "$SRC/vendor/$ETCDPB"/rpc.pb.go; then
	sed -i 's#^\t"context"$#\tcontext "golang.org/x/net/context"#' "$DST"/memetcd/*.go
fi
if ! grep -qs 'type EnforcementPolicy' "$SRC"/vendor/google.golang.org/grpc/keepalive/*.go; then
	rm "$DST/memetcd/keepalive.go"
	cp "$HERE/harness/common/memetcd/keepalive_none.go.txt" "$DST/memetcd/keepalive_none.go"
fi

# In vendor mode the main module may import only packages of modules it
# requires explicitly. Some trees (v1.22) reach the etcd API module only
# through staging modules; memetcd imports it directly, so it becomes an
# explicit requirement here, with the version vendor/modules.txt names.
if [ -f "$SRC/go.mod" ] && [ -f "$SRC/vendor/modules.txt" ]; then
	for pkg in "$ETCDPB" google.golang.org/grpc; do
		python3 - "$SRC" "$pkg" <<'PY'
import re, sys
src, pkg = sys.argv[1], sys.argv[2]
mt = open(src + "/vendor/modules.txt").read().split("\n")
# The module that provides pkg: the longest module path that prefixes it.
best = None
for i, l in enumerate(mt):
    m = re.match(r"^# (\S+) (v\S+)", l)
    if m and (pkg == m.group(1) or pkg.startswith(m.group(1) + "/")):
        if best is None or len(m.group(1)) > len(best[1].group(1)):
            best = (i, m)
if best:
    i, m = best
    mod = m.group(1)
    if i + 1 < len(mt) and mt[i + 1].startswith("## explicit"):
        sys.exit(0)
    mt.insert(i + 1, "## explicit")
    open(src + "/vendor/modules.txt", "w").write("\n".join(mt))
    gm = open(src + "/go.mod").read()
    gm += "\nrequire %s %s // tools/time-machine: memetcd imports it\n" % (mod, m.group(2))
    open(src + "/go.mod", "w").write(gm)
    print("build.sh: %s %s made an explicit requirement" % (mod, m.group(2)))
    sys.exit(0)
PY
	done
fi

export GOCACHE=${GOCACHE:-$WORK/gocache} GOTMPDIR=$WORK/tmp TMPDIR=$WORK/tmp GOTOOLCHAIN=local
export GOMAXPROCS=${GOMAXPROCS:-6}
export GOGC=${GOGC:-50} GOMEMLIMIT=${GOMEMLIMIT:-6000MiB}
cd "$SRC"
if [ -f go.mod ]; then
	export GO111MODULE=on GOFLAGS=-mod=vendor GOPATH=$WORK/gopath-mod
else
	# Trees before Go modules (v1.14 and older) build in GOPATH mode.
	export GO111MODULE=off GOFLAGS= GOPATH=$GOPATH_DIR
fi

OVERLAY=$(python3 "$HERE/overlay.py" "$("$GO" env GOROOT)" "$SRC" "$WORK/$VERSION/overlay")
LDFLAGS="-checklinkname=0 -X main.tmVersion=$VERSION -X main.tmTag=$TAG -X main.tmGlue=$GLUE"
# What hack/lib/version.sh would stamp (kubectl version shows it).
MAJOR=${TAG#v}; MAJOR=${MAJOR%%.*}; MINOR=${VERSION#v*.}
COMMIT=$(git -C "$SRC" rev-parse HEAD)
# The version packages hack/lib/version.sh of this tree stamps, under their
# GOPATH (vendor/) and module paths.
VPKGS=$(grep -oE '(KUBE_GO_PACKAGE\}|k8s\.io)/[A-Za-z0-9_./-]*version\.\$' "$SRC/hack/lib/version.sh" 2>/dev/null |
	sed -e 's#^KUBE_GO_PACKAGE}#k8s.io/kubernetes#' -e 's#\.\$$##' | sort -u)
for pkg in $VPKGS k8s.io/kubernetes/pkg/version k8s.io/component-base/version; do
	for p in "$pkg" "${pkg#k8s.io/kubernetes/vendor/}"; do
		LDFLAGS="$LDFLAGS -X $p.gitMajor=$MAJOR -X $p.gitMinor=$MINOR -X $p.gitVersion=$TAG -X $p.gitCommit=$COMMIT -X $p.gitTreeState=clean -X $p.buildDate=1970-01-01T00:00:00Z"
	done
done
P=${GOFLAGS_P:-4}

if [ "$MODE" = native ]; then
	"$GO" build -p "$P" -trimpath -overlay="$OVERLAY" -ldflags="$LDFLAGS" ${TAGS:+-tags "$TAGS"} \
		-o "$OUT/tm-$VERSION-native" ./cmd/tm-runtime
	ls -l "$OUT/tm-$VERSION-native"
	exit 0
fi

start=$(date +%s)
GOOS=js GOARCH=wasm "$GO" build -p "$P" -trimpath -overlay="$OVERLAY" -ldflags="${STRIP--s -w} $LDFLAGS" \
	${TAGS:+-tags "$TAGS"} -o "$OUT/tm-$VERSION.wasm" ./cmd/tm-runtime
echo "go build: $(($(date +%s) - start))s"
cp "$("$GO" env GOROOT)/lib/wasm/wasm_exec.js" "$OUT/wasm_exec.js"

f=$OUT/tm-$VERSION.wasm
gzip -9 -k -f "$f"
if [ "${BROTLI:-1}" = 1 ] && command -v "$NODE" >/dev/null; then
	"$NODE" -e '
const fs = require("fs"), zlib = require("zlib");
const f = process.argv[1];
fs.writeFileSync(f + ".br", zlib.brotliCompressSync(fs.readFileSync(f), {params: {
  [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
  [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
  [zlib.constants.BROTLI_PARAM_SIZE_HINT]: fs.statSync(f).size}}));' "$f"
	printf 'tm-%s.wasm raw=%d gzip=%d brotli=%d\n' "$VERSION" "$(stat -c %s "$f")" "$(stat -c %s "$f.gz")" "$(stat -c %s "$f.br")"
else
	printf 'tm-%s.wasm raw=%d gzip=%d\n' "$VERSION" "$(stat -c %s "$f")" "$(stat -c %s "$f.gz")"
fi
