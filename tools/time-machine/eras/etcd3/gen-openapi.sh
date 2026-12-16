#!/usr/bin/env bash
# Generates pkg/generated/openapi/zz_generated.openapi.go in a Kubernetes tree
# that does not commit it (v1.7 to v1.23), as `make gen_openapi` does: the
# tree's own openapi-gen over every package tagged +k8s:openapi-gen. Runs in GOPATH mode, with the tree at
# $GOPATH/src/k8s.io/kubernetes (the layout build.sh uses).
#
# usage: gen-openapi.sh KUBERNETES_SRC GOPATH
set -euo pipefail
SRC=$1
export GOPATH=$2 GO111MODULE=off GOFLAGS= GOOS= GOARCH=
OUT=pkg/generated/openapi/zz_generated.openapi.go
cd "$SRC"
[ -f "$OUT" ] && exit 0
BIN=$GOPATH/bin/openapi-gen
# go/types reports type aliases as *types.Alias since Go 1.23 (and only so
# since 1.27); the gengo of these trees predates that and would emit
# "unsupported type" entries for aliased API types. Resolve aliases first,
# which is what go/types did when gengo was written.
for f in vendor/k8s.io/gengo/parser/parse.go vendor/k8s.io/gengo/v2/parser/parse.go; do
	[ -f "$f" ] || continue
	grep -q 'in = tc.Unalias(in)' "$f" || sed -i 's/^func (b \*Builder) walkType(u types.Universe, useName \*types.Name, in tc.Type) \*types.Type {$/&\n\tin = tc.Unalias(in)/' "$f"
	grep -q 'in = tc.Unalias(in)' "$f" || { echo "gen-openapi.sh: cannot patch $f" >&2; exit 1; }
done
# Where build/root/Makefile.generated_files of the tree takes openapi-gen from.
for GEN in ./vendor/k8s.io/kube-openapi/cmd/openapi-gen ./vendor/k8s.io/code-generator/cmd/openapi-gen \
	./cmd/libs/go2idl/openapi-gen; do
	[ -d "$GEN" ] && break
done
go build -o "$BIN" "$GEN"
# The Makefile's ALL_K8S_TAG_FILES / KUBE_OPENAPI_TAG_FILES.
dirs=$({ find . -path ./_output -prune -o -path ./.git -prune -o -path ./vendor -prune -o -path ./staging -prune \
		-o -path ./cmd/tm-runtime -prune -o -name '*.go' -print
	find -L vendor/k8s.io -path vendor/k8s.io/code-generator -prune -o -path vendor/k8s.io/sample-apiserver -prune \
		-o -name '*.go' -print; } | tr '\n' '\0' |
	# grep exits 1 for a batch of files without a tag, which xargs reports
	# as 123 and pipefail would take for a failure.
	xargs -0 sh -c 'grep -l --color=never "^// *+k8s:openapi-gen=" "$@" || [ $? = 1 ]' grep |
	xargs -n1 dirname | sed 's#^\./##' | LC_ALL=C sort -u)
inputs=$(for d in $dirs; do printf 'k8s.io/kubernetes/%s,' "$d"; done)
BOILER=vendor/k8s.io/code-generator/hack/boilerplate.go.txt
[ -f "$BOILER" ] || BOILER=hack/boilerplate/boilerplate.generatego.txt
[ -f "$BOILER" ] || BOILER=hack/boilerplate/boilerplate.go.txt
# The API rule violation report (-r) exists from v1.12 on. Without it the
# linter prints the violations to stdout and fails the generation; with a file
# it only records them (the Makefile compares the file with
# api/api-rules/violation_exceptions.list, which is not our concern). The help
# is read into a variable first: --help exits with status 2, and under
# pipefail a pipe into grep would then never see the flag.
report=()
help=$("$BIN" --help 2>&1 || true)
case $help in *--report-filename*) report=(-r "$GOPATH/openapi-violations.report") ;; esac
"$BIN" --logtostderr -i "${inputs%,}" -p k8s.io/kubernetes/pkg/generated/openapi -O zz_generated.openapi \
	-h "$BOILER" "${report[@]}" >/dev/null
ls -l "$OUT"
