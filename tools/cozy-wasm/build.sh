#!/usr/bin/env bash
# Builds cozy.wasm (the real cozystack-api for GOOS=js), the platform bundle
# and the Cozystack console for the in-tab Cozystack (#/sandbox/cozystack).
#
# Usage (on a Linux build host, from a checkout of this repository):
#   tools/cozy-wasm/build.sh            # -> $WORK/out/{cozy.wasm,cozystack-bundle.json}, $WORK/console/apps/console/dist
#
# Environment:
#   WORK              build root (/work/cozy-wasm)
#   COZYSTACK_VERSION release tag (v1.8.0)
#   GO, HELM, PNPM    tools (from PATH)
#   CONSOLE=0         skip the console build
#   METHOD_DCE=0      disable the method dead-code-elimination overlay
set -euo pipefail

COZYSTACK_VERSION=${COZYSTACK_VERSION:-v1.8.0}
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/work/cozy-wasm}
GO=${GO:-go}
HELM=${HELM:-helm}
PNPM=${PNPM:-pnpm}
SRC=$WORK/cozystack
OUT=$WORK/out
mkdir -p "$WORK/gopath" "$WORK/gocache" "$WORK/tmp" "$OUT"
export GOPATH=$WORK/gopath GOCACHE=$WORK/gocache GOTMPDIR=$WORK/tmp GOTOOLCHAIN=local
export GOMAXPROCS=${GOMAXPROCS:-4}

if [ ! -d "$SRC/.git" ]; then
	git clone --quiet --depth 1 --branch "$COZYSTACK_VERSION" https://github.com/cozystack/cozystack "$SRC"
fi
cd "$SRC"

# The platform bundle reads the release's charts as they are, before any change.
node "$HERE/bundle.mjs" --cozystack "$SRC" --helm "$HELM" --out "$OUT"

# Vendor the modules, then give three of them the js variants kube.wasm uses
# (tools/kube-wasm/patches/0001, retargeted from the Kubernetes tree to vendor/).
mkdir -p cmd/cozy-wasm
cp "$HERE"/src/*.go cmd/cozy-wasm/
cp "$HERE/../kube-wasm/src/bridge_js.go" cmd/cozy-wasm/
# The release workflow installs Helm 3; pin the version of the recorded build.
if [ ! -d vendor/helm.sh/helm/v3/pkg/engine ]; then
	GOFLAGS=-mod=mod "$GO" get helm.sh/helm/v3@v3.20.1
	GOFLAGS=-mod=mod "$GO" mod tidy
	"$GO" mod vendor
fi
[ -d vendor ] || "$GO" mod vendor
python3 - "$HERE/../kube-wasm/patches/0001-build-for-js-wasm.patch" "$WORK/js.patch" <<'EOF'
import re, sys
src = open(sys.argv[1]).read()
keep = []
for p in re.split(r'(?=^diff --git )', src, flags=re.M):
    m = re.match(r'diff --git a/(\S+)', p)
    if m and m.group(1).startswith(('vendor/github.com/coreos/go-systemd', 'vendor/go.etcd.io/etcd/client/pkg', 'staging/src/k8s.io/apiserver/pkg/server/options')):
        keep.append(p.replace('staging/src/k8s.io/', 'vendor/k8s.io/'))
open(sys.argv[2], 'w').write(''.join(keep))
EOF
if ! git apply --reverse --check "$WORK/js.patch" 2>/dev/null; then git apply "$WORK/js.patch"; fi
# Tap is a computed resource, but advertises delete and is watched by GC.
# Its one-shot Watch must terminate the initial events for WatchList clients.
for patch in "$HERE"/patches/*.patch; do
  if ! git apply --reverse --check "$patch" 2>/dev/null; then git apply "$patch"; fi
done
build_overlay=()
if [ "${METHOD_DCE:-1}" = 1 ]; then
  patch="$HERE/../kube-wasm/patches/0002-go-cmp-no-reflect-method.patch"
  if ! git apply --reverse --check "$patch" 2>/dev/null; then git apply "$patch"; fi
  # Keep the template methods the release's charts call through Helm.
  overlay=$(OVERLAY_TEMPLATE_DIRS="$SRC/packages" python3 "$HERE/../kube-wasm/overlay.py" "$("$GO" env GOROOT)" "$SRC" "$WORK/overlay")
  build_overlay=(-overlay "$overlay")
fi
mkdir -p cmd/cozy-wasm
cp "$HERE"/src/*.go cmd/cozy-wasm/
cp "$HERE/../kube-wasm/src/bridge_js.go" cmd/cozy-wasm/
start=$(date +%s)
GOOS=js GOARCH=wasm "$GO" build "${build_overlay[@]}" -mod=vendor -p 2 -trimpath -ldflags='-s -w' -o "$OUT/cozy.wasm" ./cmd/cozy-wasm
echo "go build: $(($(date +%s) - start))s"
ls -l "$OUT/cozy.wasm"

[ "${CONSOLE:-1}" = 1 ] || exit 0
# The console with base /cozystack-kw/console/: the router gets the same base.
rm -rf "$WORK/console"
cp -R packages/system/dashboard/images/console "$WORK/console"
cd "$WORK/console"
sed -i 's#<BrowserRouter>#<BrowserRouter basename={import.meta.env.BASE_URL.replace(/\\/$/, "")}>#' apps/console/src/main.tsx
grep -q 'BrowserRouter basename=' apps/console/src/main.tsx
"$PNPM" install --frozen-lockfile
(cd apps/console && VITE_APP_VERSION="$COZYSTACK_VERSION" npx vite build --base /cozystack-kw/console/)
du -sh apps/console/dist
