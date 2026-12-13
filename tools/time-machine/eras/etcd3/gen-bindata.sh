#!/usr/bin/env bash
# Generates kubectl's translations package (bindata.go) in a Kubernetes tree
# that does not commit it (v1.11, v1.13 to v1.15), as hack/generate-bindata.sh
# does: the vendored go-bindata over translations/. Runs in GOPATH mode, with
# the tree at $GOPATH/src/k8s.io/kubernetes (the layout build.sh uses).
#
# usage: gen-bindata.sh KUBERNETES_SRC GOPATH
set -euo pipefail
SRC=$1
export GOPATH=$2 GO111MODULE=off GOFLAGS= GOOS= GOARCH=
cd "$SRC"
[ -f hack/generate-bindata.sh ] || exit 0
OUT=$(sed -n 's/^BINDATA_OUTPUT="\(.*kubectl.*\|pkg\/generated\/bindata.go\)"$/\1/p' hack/generate-bindata.sh | tail -1)
[ -n "$OUT" ] && [ ! -f "$OUT" ] || exit 0
GEN=$(ls -d vendor/github.com/*/go-bindata/go-bindata | head -1)
BIN=$GOPATH/bin/go-bindata
go build -o "$BIN" "./$GEN"
# The arguments of hack/generate-bindata.sh for this file.
"$BIN" -nometadata -nocompress -o "$OUT" -pkg generated \
	-ignore .jpg -ignore .png -ignore .md -ignore 'BUILD(\.bazel)?' "translations/..."
gofmt -s -w "$OUT"
ls -l "$OUT"
