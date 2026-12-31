# cozy-wasm

The real `cozystack-api` of Cozystack v1.8.0, built for `GOOS=js
GOARCH=wasm`, and the files the in-tab Cozystack needs around it: the
release's CRDs and ApplicationDefinitions, the platform objects, the charts
the helm-controller emulator installs, and the Cozystack console. Together
with kube.wasm (`tools/kube-wasm`) they put a Cozystack API and console into a
browser tab; the page side is `web/src/engine/cozystack-kw`, and the hidden
Sandbox route `#/sandbox/cozystack` shows it.

Status: experiment (layer 2 of the Cozystack course plan). The measurements
and the go/no-go are in the course plan's `SPIKE.md`.

## Layout

| Path | What |
|---|---|
| `src/main_js.go` | JavaScript API of cozy.wasm (`globalThis.cozyWasm`): start cozystack-api with flags, wait for `/readyz`, byte bridges |
| `src/pki.go` | Front-proxy CA, front-proxy client and serving certificates, written into the tab's shared in-memory file system |
| `build.sh` | Clones cozystack at the release tag, builds cozy.wasm, the bundle and the console |
| `bundle.mjs` | Writes `cozystack-bundle.json`: CRDs, ApplicationDefinitions, platform objects, Packages and PackageSources, raw charts and dependencies |
| `publish.mjs` | Lays out `/cozystack-kw/` for the site and prints the sizes |
| `console-shim.js` | First script of the console page: sends its `/api` and `/apis` calls to the parent page |

## How it works

**Two Go programs in one tab.** cozystack-api is not compiled into kube.wasm:
it is its own Go module with its own `go.mod` (`k8s.io/*` v0.37.1,
controller-runtime, Flux APIs), while kube.wasm builds inside the Kubernetes
tree with its vendored dependencies. cozy.wasm is a second Go program on the
same page. It shares kube.wasm's `wasm_exec.js` runtime class and the
in-memory file system, but has its own fake network, so the page joins the
two networks with byte pipes (`bridge_js.go`, copied from kube.wasm at build
time):

| Who dials | Address inside the dialling program | Page forwards to |
|---|---|---|
| kube-apiserver's aggregator | `10.96.100.100:443`, the ClusterIP of `cozy-system/cozystack-api` | cozy.wasm `127.0.0.1:443`, cozystack-api's TLS port |
| cozystack-api (client-go, controller-runtime) | `127.0.0.1:6080`, the server of its kubeconfig | kube.wasm `127.0.0.1:8080`, the plain listener |

Port 6080 because cozystack-api's controller-runtime manager starts its
metrics server on `:8080` inside cozy.wasm.

**Aggregation as on a real cluster.** Before kube.wasm starts, cozy.wasm
writes a front-proxy CA and client certificate, and kube-apiserver gets
`--requestheader-*` and `--proxy-client-*` flags (the `apiserverArgs` of
kube.wasm's `start()`, no change to kube.wasm). The APIServices
`v1alpha1.apps.cozystack.io` and `v1alpha1.core.cozystack.io` point to the
Service, with `insecureSkipTLSVerify`; the Service has a fixed ClusterIP and
a manual Endpoints object. cozystack-api authenticates the forwarded user
from the `X-Remote-User` headers and asks kube-apiserver with
SubjectAccessReview, so the RBAC of the real tenant chart decides what a
user may do.

**What blocked the js/wasm build.** Three vendored packages, the same ones
kube.wasm patches: `github.com/coreos/go-systemd/v22/journal`
(`syscall.UnixRights`), `go.etcd.io/etcd/client/pkg/v3/fileutil`
(`syscall.Flock`) and `k8s.io/apiserver/pkg/server/options` (`SO_REUSEPORT`).
`build.sh` runs `go mod vendor` and applies the matching hunks of
`tools/kube-wasm/patches/0001-build-for-js-wasm.patch`, retargeted from the
Kubernetes tree to `vendor/`. The build also applies the source patch in
`patches/0001-tap-watch-initial-bookmark.patch`: Tap watches emit the requested
initial-events-end bookmark so the Kubernetes garbage collector can finish
synchronizing its dependency graph (see the E3 section below).

**The bundle.** `bundle.mjs` takes every manifest from the release checkout:
the CRDs of `cozystack.io`, `backups.cozystack.io`, Flux (HelmRelease,
ExternalArtifact and the sources) and CloudNativePG; every `*-rd` chart
rendered with helm (31 ApplicationDefinitions); `cozystack-basics` (the root
tenant, its `cozystack-values` Secret, the `cozy:tenant:*` roles) and the
access rules of the `cozystack-api` and `dashboard` charts. The runtime charts and cozy-lib dependencies are carried as base64 files.
`globalThis.cozyWasm.renderChart(JSON.stringify({files, values, name, namespace,
revision, upgrade, capabilities?}))` loads them with Helm 3.20.1 and returns
rendered YAML. This is the Helm version installed in the platform build pod;
Cozystack's release workflow selects Helm 3 without pinning a patch release.
`lookup` reaches the tab's real API at port 6080. Kubernetes version and API
groups are discovered from that API unless capabilities are supplied.
No VM or Secret lookup is replaced with a fixed answer.

**The console.** `build.sh` builds `packages/system/dashboard/images/console`
with `--base /cozystack-kw/console/` and gives its `BrowserRouter` the same
base (one `sed` on `main.tsx`). `publish.mjs` puts `console-shim.js` first in
its `index.html`. The console's licence is the repository's Apache-2.0: the
console directory has no licence file of its own and its `package.json`
declares none.

## Build

On the build host (a workshop-cluster pod with Go 1.27.4, Node 24, helm 3 and pnpm 11):

```bash
WORK=/w/cozy-wasm tools/cozy-wasm/build.sh
WORK=/w/kube-wasm tools/kube-wasm/build.sh
node tools/cozy-wasm/publish.mjs --cozy-wasm /w/cozy-wasm/out/cozy.wasm \
  --bundle /w/cozy-wasm/out/cozystack-bundle.json \
  --kube-wasm /w/kube-wasm/out/kube.wasm --wasm-exec /w/kube-wasm/out/wasm_exec.js \
  --console /w/cozy-wasm/console/apps/console/dist --out web/public/cozystack-kw
```

Before publishing, shrink both Go programs with `tools/cozy-wasm/wasm-opt.sh`
(binaryen version_124, `-Oz`): cozy.wasm 137 156 077 → 115 011 805 bytes in
176 s and 4.7 GB of memory, kube.wasm (the published node's build)
229 844 206 → 189 366 872 bytes in 372 s and 9.2 GB. Run it in a pod of its
own, not in the shared work pod (the script's header has the recipe), and
pass the shrunk files to `publish.mjs`. The page loads the platform's own
`kube.wasm` when the site has it, and the published node's otherwise.

`go build` of cozy.wasm took 11 s with a warm build cache (a native build of the same packages takes 51 s from a clean one), the bundle a few
seconds, the console 6 s. Then `npm run dev` in `web/` and open
`/#/sandbox/cozystack`. The page takes kube.wasm from the published node
(`/rv64/node/node.json`) when the site has one, and from `/cozystack-kw/`
otherwise.

The bundle carries postgres, mariadb, clickhouse, mongodb, redis, kafka,
rabbitmq, bucket, tenant, vm-disk, vm-instance, kubernetes, kubernetes-nodes,
info, and the SeaweedFS application/system/database charts. It also includes
the operator CRDs with their upstream schemas and printer columns. Runtime
charts are not pre-rendered; the only pre-rendered objects are the platform's
bootstrap resources, definitions and packages.

It also carries the platform's PackageSources and Packages: the chart
`packages/core/platform` rendered with `values-isp-full.yaml`, as on the
recorded platform, without its `repository.yaml`, which looks up the
installer's OCIRepository in a live cluster. The platform Package itself is
the installer's object; the bundle carries the one of
`goldens/1.8.0/yaml/live/platform-package.yaml` with the tab's host
`example.org`. The tab writes their status once at boot (`packages.ts`).

## Publishing on the site

The files of `/cozystack-kw/` are not in git. `pack.sh` packs the directory
`publish.mjs` wrote into one reproducible image layer
(`usr/share/nginx/html/cozystack-kw/`, with `.gz` copies of the console's
text files for `gzip_static`):

```bash
tools/cozy-wasm/pack.sh web/public/cozystack-kw /w/tmp/cozystack-kw.tar
# LAYER <sha256> <bytes>
crane append --platform linux/amd64 -f /w/tmp/cozystack-kw.tar \
  -t <registry>:5000/sankofa/devops-trainer-cozystack:<version>
crane digest <registry>:5000/sankofa/devops-trainer-cozystack:<version>
```

Write `sankofa/devops-trainer-cozystack@sha256:<digest>` into
`deploy/cozystack-kw.ref`; `deploy/build/build.sh` appends the layer to the
site image the way it appends the kube-wasm node. Without the file the site
has no `/cozystack-kw/`, and the lab widget says the labs are not published
on this site yet. `deploy/nginx.conf` serves the directory with the
isolation headers, `application/wasm` and the `.gz` copies.

## Original sizes (v1.8.0, Go 1.27.4, before method DCE)

| File | raw MB | gzip -9 MB | brotli q9 MB |
|---|---|---|---|
| cozy.wasm | 178.9 | 27.0 | 19.2 |
| kube.wasm (for comparison) | 229.8 | 38.4 | 27.0 |
| cozystack-bundle.json | 2.3 | 0.36 | 0.24 |
| console (all files, Monaco languages included) | 15.7 | 3.9 | – |

The default cozy build now uses kube.wasm's `overlay.py` and go-cmp patch
for linker method dead-code elimination. The E3 build produced a
131,768,908-byte cozy.wasm (the table above records the earlier build).
`METHOD_DCE=0` leaves the standard-library overlay off for diagnostics.

## Tests

`web/tests/cozystack-kw.test.ts` runs the whole platform under Node from the
built files (`COZYSTACK_KW=<dir with kube.wasm, wasm_exec.js, cozy.wasm,
cozystack-bundle.json>`); `web/scripts/cozystack-kw-measure.mjs` drives the
Sandbox route in headless Chromium and prints the timings and the
renderer's memory.

## License

Apache 2.0, like cozystack and Kubernetes.

Every published directory carries `NOTICE` (what each file is built from and
what the build changed) and `LICENSES/` (the upstream licence texts), written
by `tools/licenses/notice.mjs`; the register of the courses' third-party
material is `web/src/blocks/cozystack/THIRD-PARTY.md`.


## E1 isolated rebuild and verification

```bash
# Run in the work pod, never on the editing Mac.
mkdir -p /w/e1/cozy-wasm
cp -a /w/cozy-wasm/cozystack /w/cozy-wasm/gopath /w/cozy-wasm/gocache /w/e1/cozy-wasm/
WORK=/w/e1/cozy-wasm COZYSTACK_VERSION=v1.8.0 CONSOLE=0 nice -n 10 tools/cozy-wasm/build.sh
# Publish into a real E1 directory; do not copy over the shared symlink.
cp /w/e1/cozy-wasm/out/{cozy.wasm,cozystack-bundle.json} /w/e1/web/public/cozystack-kw/
cd /w/e1/web
COZYSTACK_KW=/w/e1/web/public/cozystack-kw nice -n 10 npx vitest run tests/cozystack-c1-catalog.test.ts --maxWorkers=1
```

Helm release inventory is registered as `helm-inventories` with the state API.
Kafka's migration hook applies the two rendered KafkaNodePool manifests from
its environment. CNPG storage decreases fail with its 1.30.0 admission error;
PVC expansion and primary-last rolling updates are emulated. Network policies
and observability resources whose CRDs are not served retain the existing C0
skip-and-log behavior; API errors for served resources fail the release.

## C1 persistence, garbage collection and memory (E3)

The kube.wasm storage already exposes `saveState()` and `start({restore})`:
`tools/kube-wasm/src/state.go` saves memetcd's current keys and PKI, and
`memetcd.NewStoreFrom` retains object UIDs/resource versions while compacting
old history. No new kube.wasm build is needed for E3 snapshots. The page saves
registered state parts alongside that storage; node power state, pod IP
allocation, CNPG promotion counters and KubeVirt migration/IP history are
registered before emulator startup. Transitional operations resume against
the existing objects rather than replacing their UIDs.

The native garbage collector's graph could not finish synchronizing the
computed `core.cozystack.io/v1alpha1` Tap resource. With `kube.start({v:5})`,
`graph_builder.go:374` repeatedly logged `Resource=taps`, followed by the
60-second dependency-graph timeout. Cozystack v1.8.0
`pkg/registry/core/tap/rest.go` emitted the initial ADDED events and then waited
forever, without the WatchList initial-events-end bookmark. The reproducible
patch in `patches/0001-tap-watch-initial-bookmark.patch` emits the marker only
when both SendInitialEvents and AllowWatchBookmarks request it, using the
release's existing protocol helper. Ordinary watches retain their behavior.
The patch also adds a Go regression test. Kubernetes GC, rather than a new
JavaScript collector, continues to remove application children.

A separate emulator race dropped HelmRelease deletion events received while
an install was running. Helm reconciliation now retains the pending key,
reads its latest state after the current operation and uninstalls it without
waiting for another informer relist. The deletion tests reproduce the old
failure for Postgres, VMInstance and Redis chart identities. The real platform
test covers repeated Postgres/VM orders and deletions. Redis's actual chart
and emulator belong to E1 and are not present in the E3 base bundle.

The Postgres collation starter Job is intentionally retained: the v1.8.0
chart `packages/apps/postgres/templates/collation-repair.yaml` specifies
`helm.sh/hook-delete-policy: before-hook-creation` and
`ttlSecondsAfterFinished: 3600`. Its completed pod still belongs to that live
Job; it is not an orphan of the deleted Cluster. GC tests check this exact
policy/TTL/owner relationship instead of changing Helm's retention behavior.

The cozy build now applies the same method dead-code-elimination overlay as
kube.wasm (including the go-cmp method-printer patch). On the supplied Go
1.27.4 cache, cozy.wasm shrank to 131,768,908 bytes; the build took 81 seconds.
`METHOD_DCE=0` disables the standard-library overlay for diagnostics. The
base checkout and published files are not modified by the build:

```bash
mkdir -p /w/e3/cozy-wasm
cp -a /w/cozy-wasm/cozystack /w/cozy-wasm/gopath /w/cozy-wasm/gocache /w/e3/cozy-wasm/
WORK=/w/e3/cozy-wasm COZYSTACK_VERSION=v1.8.0 CONSOLE=0 nice -n 10 tools/cozy-wasm/build.sh
# Replace a public/cozystack-kw symlink with a real directory before publishing.
node tools/cozy-wasm/publish.mjs \
  --cozy-wasm /w/e3/cozy-wasm/out/cozy.wasm \
  --bundle /w/e3/cozy-wasm/out/cozystack-bundle.json \
  --kube-wasm /w/kw/kube.wasm --wasm-exec /w/kw/wasm_exec.js \
  --console /w/cozy-wasm/console/apps/console/dist \
  --out /w/e3/web/public/cozystack-kw
```

`web/scripts/cozystack-kw-measure.mjs` measures Linux renderer VmRSS/Pss via
CDP, with optional CPU throttling. It orders Postgres through the console,
runs CREATE/INSERT/SELECT in psql and waits for a VM to reach Running. The VM
check polls an awaited `page.evaluate` from Node: the installed Playwright
build's `waitForFunction` does not await an async predicate. Go heap stats
and Wasm linear-memory sizes are reported separately from renderer RSS.
