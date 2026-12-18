#!/usr/bin/env bash
# Shrinks the in-tab Go programs (kube.wasm, cozy.wasm) with binaryen's
# wasm-opt -Oz. V8 keeps a module's bytes for as long as the page lives and
# compiles code in proportion to them, so a smaller module is a smaller tab
# (web/src/engine/cozystack-kw/C1-STATUS.md, memory).
#
#   tools/cozy-wasm/wasm-opt.sh <in.wasm> <out.wasm> [...more pairs]
#
# Needs wasm-opt (binaryen version_124 or newer) on PATH or in $WASM_OPT.
# wasm-opt holds the whole module in memory several times: cozy.wasm takes
# about 4 GB and 3 minutes, kube.wasm about 9 GB. Do not run it in the shared
# work pod; use a pod of its own and delete it afterwards:
#
#   kubectl --context admin@workshop create namespace cozystack-c1-wasmopt
#   (a pod with node:24-bookworm, limits memory 12Gi, an emptyDir for /work)
#   curl -fsSL https://github.com/WebAssembly/binaryen/releases/download/version_124/binaryen-version_124-x86_64-linux.tar.gz | tar xz
#   kubectl exec ... -- cat kube.wasm | kubectl exec -i <wasmopt pod> -- sh -c 'cat > /work/kube.wasm'
#   WASM_OPT=./binaryen-version_124/bin/wasm-opt tools/cozy-wasm/wasm-opt.sh kube.wasm kube.opt.wasm
#   kubectl --context admin@workshop delete namespace cozystack-c1-wasmopt
set -euo pipefail
OPT=${WASM_OPT:-wasm-opt}
[ $(( $# % 2 )) -eq 0 ] && [ $# -gt 0 ] || { echo "usage: $0 <in.wasm> <out.wasm> [...]" >&2; exit 2; }
while [ $# -gt 0 ]; do
	in=$1 out=$2; shift 2
	start=$(date +%s)
	# The features Go's wasm port emits (tools/kube-wasm/build.sh uses the same).
	"$OPT" -Oz --enable-bulk-memory --enable-sign-ext --enable-nontrapping-float-to-int "$in" -o "$out"
	printf '%s: %d -> %d bytes in %ds\n' "$(basename "$in")" "$(stat -c %s "$in")" "$(stat -c %s "$out")" $(( $(date +%s) - start ))
done
