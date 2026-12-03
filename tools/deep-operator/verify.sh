#!/bin/sh
# Builds the operator and runs the perturbation scenario of the lab
# deep.m08.lab-go-operator against a real cluster (KUBECONFIG): converges,
# repairs a deleted child, follows a spec change, survives a restart, and
# after the Website is deleted leaves neither the Deployment nor the DNS record.
# Prints PASS/FAIL per property; exits non-zero on any failure.
set -u
cd "$(dirname "$0")"
K="kubectl"
fail=0
ok() { echo "PASS $1"; }
no() { echo "FAIL $1"; fail=1; }
wait_for() { # seconds, description, command...
  t=$1; d=$2; shift 2
  i=0; while [ $i -lt "$t" ]; do if "$@" >/dev/null 2>&1; then ok "$d"; return 0; fi; sleep 1; i=$((i+1)); done
  no "$d"; return 1
}
[ -f go.mod ] || { go mod init example.com/website-operator >/dev/null 2>&1; }
go mod tidy >/dev/null 2>&1 || { echo "go mod tidy failed"; go mod tidy; exit 2; }
go build -o website-operator . || exit 2
echo "built with: $(grep -E 'controller-runtime |k8s.io/client-go ' go.mod | tr -s ' \t' ' ')"

$K apply -f ../../web/src/blocks/deep/m08/files/website-crd.yaml >/dev/null
$K create namespace dns --dry-run=client -o yaml | $K apply -f - >/dev/null
# A clean start: no Websites and no Deployment blog from an earlier run.
for w in $($K get websites -o name 2>/dev/null); do $K patch "$w" --type=merge -p '{"metadata":{"finalizers":null}}' >/dev/null 2>&1; $K delete "$w" --wait=false >/dev/null 2>&1; done
$K delete deploy blog --ignore-not-found >/dev/null
sleep 2
./website-operator > operator.log 2>&1 &
PID=$!
$K apply -f - >/dev/null <<'EOF'
apiVersion: web.example.com/v1
kind: Website
metadata:
  name: blog
spec:
  image: trainer/web:1.0
  replicas: 2
  domain: blog.example.com
EOF
wait_for 30 "the Deployment is created with the Website as its controlling owner" sh -c "$K get deploy blog -o jsonpath='{.metadata.ownerReferences[0].kind}{.metadata.ownerReferences[0].controller}' | grep -q Websitetrue"
wait_for 30 "the finalizer is set" sh -c "$K get website blog -o jsonpath='{.metadata.finalizers}' | grep -q web.example.com/dns-record"
wait_for 30 "the DNS record is written" sh -c "$K -n dns get configmap zone -o jsonpath='{.data.default\.blog}' | grep -q blog.example.com"
wait_for 30 "status has the Ready condition for the current generation" sh -c "test \"\$($K get website blog -o jsonpath='{.status.conditions[?(@.type==\"Ready\")].observedGeneration}')\" = \"\$($K get website blog -o jsonpath='{.metadata.generation}')\""
$K delete deploy blog --wait=false >/dev/null
wait_for 30 "a deleted Deployment comes back" sh -c "$K get deploy blog -o jsonpath='{.metadata.uid}' | grep -q ."
$K patch website blog --type=merge -p '{"spec":{"replicas":4}}' >/dev/null
wait_for 30 "the Deployment follows spec.replicas" sh -c "$K get deploy blog -o jsonpath='{.spec.replicas}' | grep -qx 4"
wait_for 30 "observedGeneration follows the spec change" sh -c "test \"\$($K get website blog -o jsonpath='{.status.observedGeneration}')\" = \"\$($K get website blog -o jsonpath='{.metadata.generation}')\" && $K get website blog -o jsonpath='{.metadata.generation}' | grep -qvx 1"
kill $PID; wait $PID 2>/dev/null
RV=$($K get deploy blog -o jsonpath='{.metadata.resourceVersion}')
./website-operator >> operator.log 2>&1 &
PID=$!
sleep 8
if [ "$($K get deploy blog -o jsonpath='{.metadata.resourceVersion}')" = "$RV" ]; then ok "a restart with nothing to change writes nothing"; else no "a restart with nothing to change writes nothing"; fi
if [ "$($K get deploy -o name | grep -c '^deployment.apps/blog')" -eq 1 ]; then ok "no duplicate Deployments"; else no "no duplicate Deployments"; fi
$K delete website blog --wait=false >/dev/null
wait_for 30 "the Website is gone after the finalizer is released" sh -c "! $K get website blog"
wait_for 30 "the DNS record is removed" sh -c "! $K -n dns get configmap zone -o jsonpath='{.data}' | grep -q default.blog"
wait_for 30 "the garbage collector removed the Deployment" sh -c "! $K get deploy blog"
kill $PID; wait $PID 2>/dev/null
echo "--- operator log (last lines)"; tail -n 12 operator.log
exit $fail
