# kube-wasm

The real Kubernetes v1.37.2 control plane (kube-apiserver,
kube-controller-manager, kube-scheduler), an in-memory etcd and kubectl,
compiled into one `GOOS=js GOARCH=wasm` binary that runs inside a browser
tab. It replaces running the control plane inside an emulated RISC-V
machine, which is ~100x slower than native and never gets to Ready.

Status: prototype. Dev pages live in `web/src/engine/kube-wasm/`
(`demo.html`: control plane and kubectl; `node.html`: plus a kuberoot worker
node in the RV64 emulator, see "A node in the tab"). The Kubernetes lesson
terminals of the site can run on the same engine instead of the simulator,
see "In lesson pages".

## Layout

| Path | What |
|---|---|
| `src/memetcd/` | In-memory etcd v3 gRPC server (KV, Txn, Watch, Lease, Status) |
| `src/cluster.go` | Starts etcd, apiserver, controller-manager, scheduler from upstream option code |
| `src/kubectl.go` | Runs kubectl's real command tree in-process |
| `src/pki.go` | Generates the CA, serving cert, service-account key, token file, kubeconfig |
| `src/main_js.go` | JavaScript API (`globalThis.kubeWasm`) |
| `src/main_other.go` | Native test driver for the same code |
| `src/join.go` | Bootstrap token and kuberoot worker Membership for a node |
| `src/bridge_js.go` | TCP streams between JavaScript and listeners in the process |
| `node/node-media.py` | Derives the worker boot medium from the RV64 R16 medium |
| `patches/` | Patches to the Kubernetes tree: js/wasm build (0001), size (0002, 0003), `auth can-i` without `os.Exit` (0004) |
| `overlay.py` | Writes the `go build -overlay` that re-enables method dead-code elimination |
| `build.sh` | Build script (Linux build host) |

## How it works

**Build inside the Kubernetes tree.** `build.sh` shallow-clones
kubernetes v1.37.2, applies `patches/`, copies `src/` to
`cmd/kube-wasm/` and builds there. The tree already vendors every
dependency and wires the `k8s.io/*` staging modules through `go.work`, so
there is no `replace` block to maintain, no module download, and the build
cache is shared with upstream packages. A separate module requiring
`k8s.io/kubernetes` would need ~30 `replace` lines and a full module
download for no gain.

**Networking.** All components use ordinary TCP addresses on 127.0.0.1
(etcd `:2379`, apiserver TLS `:6443`, plain `:8080`). Go's js/wasm port
implements `net.Listen`/`net.Dial` with an in-process fake network
(`net/net_fake.go`), so these connections never leave the process and no
component needs a custom dialer. One catch: on js, `net/http` sends
requests through the browser `fetch` API unless the transport has a
dialer, and client-go uses the bare `http.DefaultTransport` for plain-HTTP
configs. `main_js.go` therefore sets a `DialContext` on
`http.DefaultTransport`, which keeps all clients on Go's HTTP stack and the
fake network.

**Storage.** `memetcd` serves the etcd v3 gRPC API over that fake
network; the apiserver uses its normal etcd3 storage with
`--etcd-servers=http://127.0.0.1:2379`. It keeps a full MVCC history until
the apiserver compacts it (every 5 minutes), so paginated lists and
resource-version pinned reads and watches behave as on etcd. Leases expire
keys (events use a 1 h TTL). It reports version 3.6.5, so the apiserver
uses `RequestProgress` for consistent reads from the watch cache;
`RangeStream` is answered with Unimplemented and the apiserver falls back
to paginated lists. kine was not used: it is not in the Kubernetes vendor
tree, and adding it would put SQL drivers into the module graph.

**kube-apiserver** is built with `cmd/kube-apiserver/app` exactly as the
binary does (`NewServerRunOptions` → flags → `Complete` → `Validate` →
`NewConfig` → `CreateServerChain` → `PrepareRun` → `Run`), with the
aggregator, apiextensions and all built-in APIs. Flags of note:
`--authorization-mode=Node,RBAC`, `--token-auth-file` (one admin token in
`system:masters`), `--endpoint-reconciler-type=none` (no reachable
advertise address yet), `--enable-priority-and-fairness=false`. Certificates
and the service-account key are ECDSA P-256, generated at start and written
to `/etc/kubernetes/pki` in the tab's in-memory file system.

The aggregated handler is additionally served without TLS on
`127.0.0.1:8080`. Requests there that carry no `Authorization` header are
given the admin token, like the insecure port of old releases. Reason:
client-go only sends credentials over TLS, and TLS between goroutines of
one process only costs time. kubectl, the controller-manager and the
scheduler use this listener; the apiserver's own loopback clients use the
TLS port.

**kube-controller-manager and kube-scheduler** run in the same process via
`cmd/kube-controller-manager/app` (`Config` → `Run`, all default
controllers, `--leader-elect=false --secure-port=0`) and
`cmd/kube-scheduler/app` (`Setup` → `Run`). They share the admin kubeconfig.

**kubectl** is `k8s.io/kubectl/pkg/cmd.NewKubectlCommand` invoked per
call with in-memory stdin/stdout/stderr. Its fatal-error path (`os.Exit`)
is turned into a recovered panic carrying the exit code. Calls are
serialised because kubectl keeps process-wide state. Plugins are not
supported (no `execve`).

**File system.** In a browser `wasm_exec.js` answers every file call with
ENOSYS. `web/src/engine/kube-wasm/memfs.ts` installs an in-memory
`globalThis.fs` with the Node callback API that `syscall/fs_js.go` uses
before `wasm_exec.js` loads, so PKI files, the kubeconfig and kubectl's
discovery cache work.

## What was patched or stubbed

`patches/0001-build-for-js-wasm.patch` only adds js variants of
platform files and excludes js from the Unix ones; other platforms build
the same code as before.

| Package | Problem on js | js variant |
|---|---|---|
| `vendor/github.com/coreos/go-systemd/v22/journal` | Unix sockets for journald | journald disabled (Windows stub) |
| `vendor/go.etcd.io/etcd/client/pkg/v3/fileutil` | `flock` | lock = plain open |
| `vendor/github.com/moby/term` | termios ioctls | never a terminal |
| `staging/src/k8s.io/mount-utils` | `access(2)`, `uname(2)` | no mount points |
| `staging/src/k8s.io/apiserver/pkg/server/options` | `SO_REUSEPORT`/`SO_REUSEADDR` | no-op |
| `staging/src/k8s.io/kubectl/pkg/cmd` | `syscall.Exec` for plugins | `ErrUnsupported` |
| `staging/src/k8s.io/kubectl/pkg/util` (umask), `util/interrupt` (SIGHUP), `util/term` (SIGWINCH) | missing syscalls/signals | Windows behaviour (polling, no umask, no SIGHUP) |
| `pkg/probe` | `SO_LINGER` | plain dialer |
| `pkg/securitycontext` | CPU topology | none |
| `pkg/scheduler/backend/cache/debugger` | SIGUSR2 | os.Interrupt |
| `pkg/util/filesystem` | file had no js build tag | reuse the Unix code (pure Go) |

Size patches (only for this build):

- `patches/0002-go-cmp-no-reflect-method.patch`: go-cmp prints `interface{ ... }`
  instead of interface method names (see "Linker method DCE").
- `patches/0003-kcm-lite-controllers.patch`: with `-tags kubewasm_lite` the
  controller-manager registers only deployment, replicaset, statefulset,
  daemonset, job, cronjob, replicationcontroller, endpoints, endpointslice
  (+ mirroring), service-cidrs, namespace, serviceaccount,
  serviceaccount-token, garbage-collector, pod-gc, resourcequota,
  node-lifecycle, taint-eviction, node-ipam, ttl, ttl-after-finished,
  csr signing/approving/cleaning, bootstrap-signer, token-cleaner,
  clusterrole-aggregation, root-ca-cert-publisher and the persistent volume
  controllers persistentvolume-binder, persistentvolume-expander,
  pvc-protection and pv-protection. Left out: horizontal-pod-autoscaler,
  disruption (PodDisruptionBudget status), attach-detach, ephemeral
  volumes, VolumeAttributesClass protection, DRA controllers,
  storage-version GC and migrator, SELinux warning, admission policy
  status, legacy token cleaner, pod group protection, pod certificate
  request cleaner, ClusterTrustBundle publisher. Consequence: PDBs get no
  status and HPAs do nothing; static PersistentVolumes are bound to claims,
  released and protected as upstream (dynamic provisioning needs a CSI
  driver, which the node does not have).
- `overlay.py`: build overlay for `text/template` and `reflect`, see
  "Linker method DCE".

Nothing in the control plane itself was patched.

## Build

On the build host (the workshop pod `rv64-dev-b` was used), with Go 1.27.4
(1.26.11 works too; 1.26.0 corrupts the heap of kube.wasm, see "The crash"):

```bash
WORK=/work/kube-wasm PATH=/work/tools/go-1.27.4/go/bin:/work/tools/node-r17/bin:$PATH \
  tools/kube-wasm/build.sh          # -> $WORK/out/kube.wasm{,.gz,.br}, wasm_exec.js
tools/kube-wasm/build.sh native     # -> $WORK/out/kube-wasm-native (test driver)
```

`build.sh` sets `GOMAXPROCS=3`, `-p 2`, `GOGC=50`, `GOMEMLIMIT=4000MiB`
and keeps sources, `GOPATH`, `GOCACHE` and `GOTMPDIR` under `$WORK`.
`GOTAGS` defaults to `kubewasm_lite` (trimmed controller-manager, patch
0003); `GOTAGS=` builds every upstream controller. The wasm build always
applies the overlay from `overlay.py`. `WASM_OPT=1` additionally runs
`wasm-opt -Oz`; it needs ~9 GB of memory, so on the 5 GiB pod it stalls
(run it on a bigger machine: `wasm-opt -Oz --enable-bulk-memory
--enable-sign-ext --enable-nontrapping-float-to-int --enable-mutable-globals`).

Native driver: each argument is one kubectl command line,
`"sleep 3s"` waits, `"GET /path"` does a raw request:

```bash
$WORK/out/kube-wasm-native "get ns" "create deployment web --image=nginx" "sleep 3s" "get deploy,rs,pods"
```

Browser: copy `kube.wasm` and `wasm_exec.js` into
`web/src/engine/kube-wasm/dist/` (git-ignored), run `npm run dev` in `web/`
and open `/src/engine/kube-wasm/demo.html` (`?logs` shows component logs,
`?v=2` raises verbosity).

## JavaScript API

```ts
const { api } = await loadKubeWasm({ wasmUrl, wasmExecUrl });
await api.start({ v: 0, controllers: true, scheduler: true });
const phases = await api.ready();            // ms since start() per phase
const { stdout, stderr, code } = await api.kubectl(['get', 'ns']);
await api.kubectl(['apply', '-f', '-'], yaml); // stdin
const membership = await api.joinMembership('kuberoot-000001', '10.0.0.10');
const conn = api.connect('127.0.0.1:6443', onData, onClose); // {write, end, close}
api.listen('10.0.0.10:10250', (c) => { /* open the far side, then */ c.start(onData, onClose); });
api.memStats(); // Go heap numbers
```

`start()` also takes `apiserverArgs` and `controllerManagerArgs`, appended
to the components' flags.

## Measurements

Build host: workshop pod (3 CPU, 5 GiB). Browser: headless Chromium
(Playwright 1.65) and Google Chrome 158 on an Apple Silicon Mac (16 GB),
page served by `vite` from localhost, so network time is not included.
Memory is the renderer's macOS *footprint* (what Activity Monitor shows;
`footprint <pid>`), taken after the scenario below; the renderer pid comes
from the browser itself over CDP (`SystemInfo.getProcessInfo`).

Scenario (`web/kube-wasm-measure.mjs`, untracked): load, `start()`, wait
for `/readyz`, then `get ns`, `create deployment web --image=nginx
--replicas=3`, `get deploy,rs,pods`, `api-resources | wc -l` (each repeated
4 more times), `--help`, `get --help`, `explain deployment.spec.strategy`,
a go-template, then wait 5 s and check that 3 pods exist with
`FailedScheduling` events.

### Current build (lite, default)

| What | Result |
|---|---|
| `kube.wasm` raw / gzip -9 / brotli q11 | 233.2 MB / 38.1 MB / 22.2 MB before the persistent volume controllers came back (+1.26 / +0.25 / +0.13 MB, see below); the other rows were measured with that build |
| Build from a clean cache | ~4.5 min; relink after a change in `src/` ~10 s |
| Compile (`compileStreaming`, also from a brotli-served file) | 0.2–0.4 s |
| Go runtime init | ~0.25 s |
| `start()` → apiserver `/readyz` | 3.0–3.3 s |
| Page start → ready | 3.8–4.2 s (Chromium), 4.2 s (Chrome) |
| `kubectl get ns` | ~42 ms first, then 14–15 ms |
| `kubectl create deployment ... --replicas=3` | 135–145 ms (first write) |
| `kubectl get deploy,rs,pods` | 29–34 ms |
| `kubectl api-resources \| wc -l` | 10–12 ms (72 lines) |
| Go linear memory | 355–370 MiB |
| Renderer footprint | 825–836 MB (Chromium and Chrome) |

An occasional single command takes 110–150 ms instead of 15–30 ms: a Go
garbage collection stops the only thread.

### Effect of each step

| Step | raw MB | brotli MB | footprint | ready | Notes |
|---|---|---|---|---|---|
| Round 1 build | 290.7 | 25.4 | 0.90–0.91 GB | 4.2–4.7 s | the "3.3 GiB RSS" reported in round 1 was wrong: it summed every Chrome process on the machine |
| Linker method DCE (`overlay.py`, patch 0002) | 238.9 | 22.8 | 0.83 GB | ~4 s | see below |
| Lite controller-manager (patch 0003) | 233.2 | 22.1 | 0.83 GB | 3.8–4.2 s | default |
| + persistent volume controllers back (patch 0003, CI) | +1.26 | +0.13 | not measured | not measured | default; measured in CI (`.github/workflows/kube-wasm.yml`) against the previous patch: 228.58 → 229.83 MB raw, 37.81 → 38.06 MB gzip, 22.21 → 22.34 MB brotli on ubuntu-latest with Go 1.27.4 (the absolute numbers differ from the pod's) |
| + `wasm-opt -Oz` (binaryen 133, on the Mac) | 190.5 | 22.2 | 0.76 GB | 4.1 s | 220 s, 9.2 GB peak; smaller in memory, not on the wire; not in the default build |
| `-gcflags=all=-l` (no inlining) | 220.4 | – | 0.83 GB | 6.8 s | rejected: commands ~30 % slower, ready over 5 s |
| `GOGC=50` / `GOMEMLIMIT=256MiB` | – | – | 0.90 / 0.90 GB | – | no effect: wasm memory never shrinks and its peak is reached during start |
| V8 `--no-wasm-tier-up` / eager compilation | – | – | 0.90 / 0.91 GB | – | compiled code is not what fills the footprint |
| `--watch-cache=false` | – | – | −12 MB | +0.05 s | not worth changing |
| `--runtime-config=api/beta=false,api/alpha=false` | – | – | 0 | −0.3 s | small; betas stay on for the course |

**Linker method DCE.** The Go linker keeps every exported method of
every reachable type as soon as one reachable function looks methods up
by a name or index unknown at compile time. In kube-wasm that was
`text/template` (cobra and kubectl help), the Go 1.26 `reflect`
`Methods` iterators (reachable because a vendored JSON package embeds
`reflect.Value` in an interface value) and go-cmp's type printer
(`go build -ldflags=-dumpdep | grep '<ReflectMethod>'` lists them).
`overlay.py` writes a `go build -overlay` in which `text/template`
looks methods up with constant names: the 47 identifiers that follow a
`.` in the templates compiled into the binary. The `reflect`
iterators panic; patch 0002 stops go-cmp from printing interface method
names. Help, `explain` and go-template output still work.

**Where the bytes are.** Code is 131.7 MB (brotli ~14.4 MB), data
101.0 MB (brotli ~11.6 MB). The data is pclntab, type descriptors and
strings, with zeros spread in short runs; Go already emits the maximum of
100 000 data segments, so packing data segments gains nothing (tried). By
subsystem, code is split as: non-GA API versions (`v1beta*`, `v1alpha*`)
19.5 MB, Go standard library 13.4 MB, GA API types 12.6 MB, apiserver
libraries 10.2 MB, OpenAPI (generated definitions and libraries) 9.0 MB,
internal API types and conversions 8.9 MB, kubectl and CLI 7.3 MB, CEL
5.5 MB, etcd/gRPC/protobuf 5.2 MB, registry 4.6 MB, scheduler 3.6 MB,
controllers 3.1 MB, the rest 25 MB. Of the non-GA 19.5 MB, 11.9 MB are the
`k8s.io/api` types themselves.

**What it would take to reach ~12 MB brotli.** Roughly halving the
linked code. Leaving out the non-GA API versions is the largest single cut
(estimated ~3 MB brotli) but means regenerating client-go's clientset,
informers and scheme for GA versions only and removing those versions from
the apiserver's API installs, REST storage and generated OpenAPI. CEL
(~1 MB brotli) is wired into admission policies, CRD validation and
authorization. Neither fits a patch-level change.

### Native, for comparison

The native linux/amd64 driver on the build pod is ready in ~2.0 s
(apiserver built in 0.7 s) and answers `kubectl get ns` in a few ms after
the first call.

Known noise in the browser console: about 100 warnings
`retrying of unary invoker failed ... the client connection is closing`
right after start. They come from a storage client the apiserver closes
while constructing its storage, retrying a read until it gives up; it
does not happen natively, where the read finishes first, and has no
effect.

## In lesson pages

`node-engine.ts` is the engine of `node.html` as a module: kube.wasm, the
lab host bridges, the emulator workers and the node maintenance (serving CSR
approval, the Ready and heartbeat marks). `tab-cluster.ts` starts it once
per tab from the published node (`/rv64/node/node.json`) when a learner
switches a lesson terminal to the real cluster, with an audit log of the API
server in the tab's memory (`AUDIT_ARGS` in `kube-lite/real-facts.ts`). One
terminal owns the cluster at a time: taking it over deletes what earlier
exercises created (namespaces, objects in default, cluster-wide roles and
bindings added since the start) and applies the exercise's manifests and
kubectl commands. The learner's kubeconfig (`/root/.kube/config` in memfs)
has the contexts of the simulator: default (admin), developer and deployer
(impersonated with `as:`).

In the terminal the shell, files and pipes stay the simulator's; only
`kubectl` goes to kube.wasm, with the files it names copied into memfs at
the path Go resolves from `/`. After every command the page reads
`kubectl get <every kind the checks use> -A -o json` and the new audit
events, and `real-facts.ts` maps them to the facts the kube-lite checks
use, so the same checks judge both engines (tests:
`web/tests/kube-real-facts.test.ts`, fixtures recorded with
`test/record-facts.mjs`; end to end: `web/scripts/k8s-real-engine-e2e.mjs`).

### What the lesson terminals add on the real cluster

- **k8s.timeline**: the object lists taken after successive commands are
  compared (`RealTimeline` in `kube-lite/real-facts.ts`), giving ADDED,
  MODIFIED and DELETED in the simulator's shape.
- **k8s.reach**: for terminals whose checks read it, each running pod named
  `client` curls every Service by its full DNS name, one `kubectl exec` per
  client (`TabCluster.reach`).
- **Cluster DNS**: CoreDNS's image (21 MB) takes many minutes to unpack on
  the emulated node, so a Deployment `coredns` in kube-system runs busybox's
  `dnsd` from the image already on the node, behind Service `kube-dns` at
  10.96.0.10; the page writes the Services' names into ConfigMap
  `coredns-hosts` after every command and the pod watches it
  (`kube-lite/real-dns.ts`). dnsd answers A queries only (AAAA gets
  NOTIMP).
- **More nodes**: a setup with `workers: N` gets N worker nodes
  (`extra-node.ts`): the restored first node and further ones booted from
  the medium with MAC 02:44:54:00:00:0N, so kinit names them
  kuberoot-00000N, a fixed lease 10.0.0.(9+N) and a Membership of their
  own. Measured with a second tab running beside it: the second node Ready
  12 minutes after it was started, a pod scheduled there Running 10 minutes
  later, pod-to-pod traffic across the nodes through kuberoot-node's
  routes; the tab's renderer at 5.4 GB with two nodes (about 3 GB with one).
  Lesson prompts and chips name the real nodes (`withRealNodeNames`), and
  checks name nodes through `nodeNamed()`.
- The sweep of every lesson terminal on both engines:
  `web/scripts/k8s-sweep.mjs` with the steps in
  `web/scripts/k8s-sweep/catalog.mjs` (proven on the simulator by
  `web/tests/k8s-sweep-catalog.test.ts`); `web/scripts/k8s-tab-repl.mjs`
  keeps a cluster in a headless tab for exploration.

## Known limitations

- One tab, one cluster; state is lost on reload.
- `kubectl exec/logs/attach` work only with a node and the kubelet client
  certificate (see "A node in the tab"); `port-forward` is untested.
- kubectl plugins and `kubectl edit` (no editor) do not work.
- `kubectl auth can-i VERB TYPE` upstream answers "no" with `os.Exit(1)`
  (`staging/src/k8s.io/kubectl/pkg/cmd/auth/cani.go`), which in one process
  would end the whole control plane. Patch 0004 sends that exit through the
  fatal handler instead, so the command returns exit code 1 like any other
  failure.
- kubectl's warning printer is process-wide while a command runs, so a
  controller warning could appear in that command's stderr.
- The plain listener makes every in-process client an admin.
- The lite build has no HPA, PDB or attach-detach controllers (see patch 0003),
  and the node has no CSI driver: only static PersistentVolumes (hostPath,
  local) are bound.
- Go's js/wasm runtime is single-threaded: all components share one core,
  and a long CPU-bound step (for example building the OpenAPI spec) blocks
  everything else until it finishes.

## A node in the tab

`node.html` runs kube.wasm on the main thread and a kuberoot worker node
in the RV64 emulator (`web/src/engine/rv64`, merged from `feat/rv64-r0`) in
its workers, in one tab.

```
 RV64 workers                    main thread
 ┌──────────────────────┐ frames ┌────────────────────────────────────────┐
 │ kuberoot worker      │───────▶│ L2 switch ─ lab host 10.0.0.1          │
 │ 10.0.0.10            │◀───────│   DHCP, DNS, HTTP, TCP :6443 listener   │
 │ kubelet, containerd, │        │        │ bridge (connect)               │
 │ kube-proxy,          │        │        ▼                                │
 │ kuberoot-node        │        │ kube.wasm: 127.0.0.1:6443 (TLS)         │
 └──────────────────────┘        │   apiserver ─▶ 10.0.0.10:10250 listener │
                                 │        │ bridge (listen) ─▶ lab host    │
                                 │        ▼   connect to the node          │
                                 └────────────────────────────────────────┘
```

**Joining.** kuberoot's kinit runs a node as a worker when
`/var/lib/kuberoot/membership.json` holds a Membership (role, API server,
cluster CA, bootstrap token, node API certificate, pod and service
ranges). `node/node-media.py` derives the medium
`r18-kubewasm-worker` from the pinned R16 medium with two changes: a
32 KiB placeholder file `/kuberoot/join.json` on the boot partition, and
a stage-two wrapper (`/usr/sbin/kinit`) that copies it to
`membership.json` when it holds a Membership, skips the standalone probe
and loads the medium's offline images (busybox, coredns, local-path)
into containerd. The page asks kube.wasm for a Membership
(`joinMembership`: a bootstrap token Secret, the kubeadm-style RBAC
bindings for node client certificate auto-approval and kube-proxy, a node
API certificate signed by the cluster CA) and lays it over the
placeholder's bytes through `HTTPDisk.overlay` in the RV64 block device,
so one medium serves every tab.

**Network.** The apiserver advertises 10.0.0.1, the lab host of the
emulated network, with a serving certificate for that address. The lab
host listens on TCP 6443; each connection is bridged into the process
(`connect`) to the apiserver's TLS port, so TLS is end to end between the
kubelet and the apiserver. For logs and exec the apiserver dials the
kubelet at its InternalIP (`--kubelet-preferred-address-types=InternalIP`);
kube.wasm listens on 10.0.0.10:10250 in its fake network (`listen`) and
the page opens the real connection to the node through the lab host.

**Certificates.** The kubelet bootstraps with the token; the
controller-manager approves and signs its client certificate with the
cluster CA. Kubelet serving certificates are not auto-approved upstream;
the page approves them. The controller-manager runs with
`--node-monitor-grace-period=5m`: the emulated kubelet sometimes posts its
status minutes late, and with the default 50 s the node turned `Unknown`
and its pods were evicted.

### Measurements (headless Chromium, 2 harts, 1 GiB guest RAM)

Times are seconds after page load. Each run boots the node from cold; no
checkpoint is restored.

| Run | Variant | Node registered | Node Ready | Pod Running (created when Ready) | logs / exec | Tab footprint at the end |
|---|---|---|---|---|---|---|
| 4 | default | 243 | 264 | 552 (waited for the image import) | not tried (no kubelet client cert) | 3.75 GB |
| 5 | `?kubeletClient=1` | 388 | 419 | 770 | 785 / 851 (`uname -m` = riscv64) | 3.9 GB |
| 9 | default, grace 5 m, busybox imported first | 347 | 985 | 1156 | – | 4.2–4.3 GB |
| 2 | default, grace 50 s | 492 | not within 15 min (node `Unknown`) | – | – | 3.9 GB |
| 8 | default | ~370 | 439 | not within 18 min: busybox import never finished (`ErrImageNeverPull`) | – | 4.3 GB |

Constant parts: kube.wasm is ready 3.8–4.1 s after load; the guest reads
its Membership at 15–19 s; the kubelet gets its client certificate
through the bootstrap token about 5 minutes in; the pod receives
10.244.0.2 from the node's bridge CNI. In every run the Go linear memory
ends at ~1.1 GiB (from ~380 MiB without a node).

What the numbers show: the slow, variable part is the emulated node, not
the control plane. Between registration and the first Ready status
the kubelet took 20 s in two runs and ~10 minutes in another, and
importing the offline images competes with the kubelet for the two
emulated harts.

### Round 4: memory, checkpoints, the crash

**Memory** (renderer footprint, headless Chromium; boot from cold unless noted):

| Run | Settings | Footprint | Go linear memory | Node |
|---|---|---|---|---|
| run9 (round 3) | defaults, guest 1 GiB | 3.7 GB at Ready, 4.2–4.5 GB later | 1.5 GiB (HeapAlloc 1.25 GB) | Ready 985 s |
| m1 | guest 768 MiB, `GOMEMLIMIT=600MiB`, `GOGC=50`, `--watch-cache=false` | 3.0–3.3 GB | 0.71 GiB (Sys 608 MB, HeapAlloc 492 MB) | registered 269 s, not Ready by 755 s; at 12.5 min the page stopped answering (GC at the limit, the single thread starved) |
| cap1 | defaults, checkpoint taken | 3.7–3.8 GB before, 5.2 GB while saving RAM | 1.3 GiB | Ready 929 s, pod 1074 s |
| res3 | restore of cap1 | 2.35–2.6 GB first minutes, 3.25 GB at 10 min | 1.2 GiB after 10 min (HeapAlloc 1.0 GB) | see below |

Where it goes: the guest's RAM is touched almost entirely (937 of 1024
MiB chunks nonzero in the checkpoint); kube.wasm is ~0.45 GB of compiled
code plus a Go heap that grows with node traffic (0.4 GiB without a
node, 1–1.5 GiB with one); the rest (~0.5–1 GB) is the emulator's JIT and
workers. `GOMEMLIMIT` holds the Go heap but below its live size the
single-threaded runtime spends its time collecting and the tab freezes;
600 MiB is too low, the live heap with a node is 0.5–1 GB. A 1.5 GB tab is
not reachable by settings alone: it needs a smaller guest that still boots
fast, and finding what keeps the Go heap at ~1 GB (bridged connections
alive at the time: up to 58 after a restore).

**Checkpoint of a ready node.** `node.html?capture=1` waits for the pod to
run, stops all harts at the emulator's snapshot barrier, saves the
control plane (`saveState`: PKI files and a memetcd snapshot) and the
guest (`dt.rv64.smp/v1`: CPU and device blobs, nonzero RAM in 1 MiB
objects, ~0.96 GB for a 1 GiB guest) through POST
`/snapshot-upload/<name>`, and lets the node run on.
`node.html?restore=<dir>/` loads both: kube.wasm starts from the saved
store and certificates (same CA, tokens, node and pod objects) and the
harts resume from the barrier.

| Restore run | Clock | kube.wasm ready | Guest running | Node heartbeat after restore |
|---|---|---|---|---|
| res2 | elapsed (guest clock jumps forward) | 4.1 s | 6.0 s | none in 10 min; PLEG unhealthy, "container runtime is down" |
| res3 | continuous | 3.7 s | 5.7 s | none in 10 min |

After the restore the guest runs, its TCP reaches the lab host (HTTP to
10.0.0.1:80 answers; 58 connections to 6443 were bridged in 10 min), but
it runs very slowly at first (kubelet housekeeping 50 s instead of 1 s;
every emulated block is compiled again) and the kubelet's TLS handshakes
to the apiserver hit their 10 s timeout (`net/http: TLS handshake
timeout`), so it never posts status and the node turns `Unknown`. The
next steps: give the kubelet the same long handshake timeout the medium
already gives kubectl and kuberoot-node (`KUBEROOT_TLS_HANDSHAKE_TIMEOUT`,
which needs a kubelet built with that client overlay), and find why the
restored guest is so much slower than a booted one.

**The crash** (`found pointer to free object` with the kubelet client
certificate). `test/run-node.mjs` reproduces it without a browser, under
Node.js on the build host, with Node's real file system as well as with
memfs, so neither the page nor memfs is involved:

| Variant (20–24 starts each with the two flags) | Crashes |
|---|---|
| as built | 4/12 (real fs), 2/12 (memfs) |
| kube-openapi's go-json-experiment marshalling off (`UseOptimizedJSON*=false`) | 4/15 |
| kubelet client certificate loaded once (no file reloading) | 11/24 |
| `GODEBUG=gcstoptheworld=1` | 1/20, but a different error: `invalid runtime symbol table` |
| `-gcflags=all=-d=checkptr` | crashed, no checkptr report |
| without the two flags | 0/20 (plus 0/20 in the browser) |

A runtime overlay that prints the type of the freed object named an
anonymous struct of kube-openapi's `spec.Schema` marshalling
(`struct { ArbitraryKeys; SchemaProps schemaPropsOmitZero; ... }`, 576
bytes) in the one crash it caught. Turning that marshalling path off did
not remove the crash, and the second error under a stop-the-world GC
points to memory corruption beyond a missed write barrier. The likely next
step is a newer Go: the build uses go1.26.0 and go1.26.11/go1.27.4 are
out; downloading a toolchain was not allowed in this round.

### Round 5: restore to a working node

Three things kept a restored node silent; all are fixed:

1. **No JIT after a restore** (`web/src/engine/rv64/smp-cpu.worker.ts`).
   A hart restored at worker start kept its pre-restore JIT runtime and
   never compiled a block: 6 MIPS per hart, all interpreted (a booted node
   runs 85–95 % of its instructions from compiled blocks). The worker now
   starts a fresh JIT runtime after `smp_restore`, as the barrier restore
   did; the node page shows MIPS and JIT share per hart.
2. **Stale TCP connections.** The restored guest keeps its connections to
   10.0.0.1:6443 (`netstat` on the node: ESTABLISHED, idle); the new tab's
   lab host has none, and an idle kubelet never sends anything that would
   reveal it. The checkpoint now records the lab host's connections and
   the restored page resets them (`LabHost.resetPeer`: a reset plus a bare
   ACK, so that a peer expecting another sequence number answers and gets
   an exact reset). The clients reconnect at once.
3. **Ten-minute heartbeats.** Under the emulator profile kinit scales the
   kubelet's periods by 60: node lease 2400 s, status every 10 minutes,
   report every 5 hours, which also explains the node turning `Unknown`
   between updates in rounds 3–4. The r19 medium wraps the kubelet to
   renew its lease every 30 s (lease 120 s, status 30 s, report 5 min).

The kubelet needed no rebuild for its TLS handshake: it is the combined
slim binary, and its environment (read on the node console) has
`KUBEROOT_TIMESCALE=60`, which scales client-go's handshake deadline to
600 s.

Restore of a checkpoint taken from an r19 boot (node Ready 396 s, pod
580 s, checkpoint saved at 662 s, 1 bridged connection recorded); times in
seconds after page load:

| Run | kube.wasm ready | Harts running | Fresh lease renewal | New deployment's pod Running | Tab footprint | Go linear memory at the end |
|---|---|---|---|---|---|---|
| r19b | 3.6 | 5.5 | 67 | – (kube.wasm died at 127 s: `invalid runtime symbol table`) | – | – |
| r19c | 3.6 | 5.4 | 31 | 212 | 1.94 → 3.23 GB | 0.64 GiB |
| r19d | 4.1 | 6.0 | 47 | 255 | 2.15 → 3.28 GB | 0.66 GiB |

The node is back within 30–70 s of the page load; a new pod then takes
another 3–3.5 minutes (sandbox and container creation in the emulated
guest). The tab starts at ~2 GB and grows with the emulator's JIT. The
Go runtime crash now also occurs without the kubelet client certificate
under node traffic (r19b), so a newer Go remains the next step.

### Round 6: memory in the restore scenario

**The crash.** `GODEBUG=gcstoptheworld=1,gcshrinkstackoff=1` (set by the
loader) removed it: 0 crashes in 60 starts under Node.js, 20 of them with
the kubelet client certificate built in (each setting alone: 1/20 and
3/50). The apiserver gets its kubelet client certificate by default
again, so `logs` and `exec` work after a restore. The price is
responsiveness under node traffic (below). Downloading a newer Go was not
permitted from this session.

**The Go heap.** Heap profiles (`heapProfile()`, `?heapAt=` on the node
page) after a restore show 106–115 MB live; the Go linear memory is now
0.36–0.45 GiB, down from 0.64–1.5 GiB. Two retention sources were found:
bridged connections were never freed (their JavaScript functions were
never released; fixed: `close` releases them), and every kubectl call
keeps ~0.67 MiB (its command tree's flags and REST mapper; measured with
`run-node.mjs --kubectl-loop`; not fixed yet). The ~4300 goroutines are
the informers of the controller-manager and the apiserver, not a leak.

**Restores** (seconds after page load):

| Run | Guest RAM | GODEBUG | JIT budget | Node heartbeat | New pod Running | logs / exec | Footprint | Go linear memory |
|---|---|---|---|---|---|---|---|---|
| r19c (round 5) | 1 GiB | none, no kubelet client cert | 256 MiB | 31 | 212 | – | 1.94 → 3.23 GB | 0.64 GiB |
| m19g | 1 GiB | stop-the-world, no shrinking | 256 MiB | 387 | – | 402 / 382 | 2.45 → 3.01 GB | 0.40 GiB |
| m19t | 1 GiB | same, `GOGC=300` | 256 MiB | 147 | – | – / 142 | 2.72 → 2.98 GB | 0.42 GiB |
| m19s | 1 GiB | no shrinking only | 256 MiB | 146 | – | 155 / 141 | 2.70 → 2.99 GB | 0.36 GiB |
| m768a | 768 MiB | stop-the-world, no shrinking | 256 MiB | none in 7 min (kubelet: TLS handshake timeouts, 214 connections) | – | – | 2.36 → 2.93 GB | 0.40 GiB |
| j64 | 768 MiB | stop-the-world, no shrinking | 64 MiB | none in 9 min (JIT share 0.7, 5–7 MIPS) | – | – | 1.79 → 2.70 GB | 0.40 GiB |

**Guest RAM in the checkpoint.** A 768 MiB guest still had 755 nonzero
MiB chunks, because freed pages keep old data. Before capturing, the
page now drops the guest's page cache and fills its free memory once
with zeros (a tmpfs file, removed again): the next capture had ~426
nonzero MiB, and zero chunks are never written on restore. That capture
did not finish, because the Mac ran out of disk space while saving it.

Where this leaves the 1.5–2 GB goal: the control plane is now ~0.4 GiB
of Go memory plus ~0.45 GB of compiled code; the rest is the emulator
(guest RAM touched, its JIT, its workers). A 768 MiB guest and a small
JIT budget lower the footprint by 0.3–0.6 GB but, with the
stop-the-world collector, the restored kubelet then misses its TLS
deadlines and the node does not come back. The next steps: the zeroed
768 MiB checkpoint (needs disk space), a newer Go so that the
concurrent collector can return, and fixing the per-call kubectl
retention.

### Round 7: Go 1.26.11

Built with Go 1.26.11 and no GODEBUG settings, kube.wasm did not crash in
80 starts under Node.js (all with the kubelet client certificate) nor in a
100-call kubectl loop; the same tests crashed about a third of the time
with Go 1.26.0. The loader no longer sets the stop-the-world collector.

kubectl calls no longer accumulate memory: cobra kept every flag with a
completion function in a global map, which retained each call's command
tree, factory and REST mapper. Over 100 calls the live heap now stays at
107 MiB (it grew from 115 to 175 MiB before).

Restores (seconds after page load, JIT budget 256 MiB):

| Run | Guest RAM | Node heartbeat | exec | logs | New pod Running | Footprint | Go linear memory |
|---|---|---|---|---|---|---|---|
| r7a | 1 GiB | 66 | 61 | 32 | 201 | 2.71 → 3.24 GB | 0.36 GiB |
| r7b | 1 GiB | 77 | 72 | 84 | 265 | 2.68 → 3.09 GB | 0.35 GiB |
| r7za | 768 MiB (zeroed) | 105 | 100 | 116 | 395 | 2.50 → 3.08 GB | 0.37 GiB |
| r7zb | 768 MiB (zeroed) | 121 | 116 | 133 | 317 | 2.44 → 3.05 GB | 0.37 GiB |

The zeroed 768 MiB checkpoint has 673 nonzero MiB chunks (684 MB on
disk). Most of the footprint is the emulator, its JIT and its workers,
not the control plane.

### Round 8: where the restored tab's memory goes

Measured with `footprint -v` of the renderer process (headless Chromium
on macOS, 16 KiB pages), grouping dirty memory by address range and VM
tag (V8 = tag 255, PartitionAlloc = tag 253), and comparing with a
control-plane-only run (`?emulator=0`, 0.77 GB). The page's own V8 heap
(`Runtime.getHeapUsage`) holds only 16–39 MB, ArrayBuffers included.
`performance.measureUserAgentSpecificMemory` is not available in the
headless shell.

Restored 1 GiB node, after the new pod runs (2.99 GB):

| Part | MiB | Notes |
|---|---|---|
| Guest RAM (shared memory) and its tables | ~980 | every nonzero checkpoint chunk is written, so ~950 MiB is touched at once |
| kube.wasm linear memory | 367 | Go heap 0.16–0.24 GiB live; the memory never shrinks |
| WebAssembly code | 326 | kube.wasm ~116, the rest the emulator's JIT blocks; grows with the block count |
| Large malloc (module bytes etc.) | 467 | kube.wasm's 223 MiB module bytes; the rest the JIT modules, kernel and initrd copies |
| Small malloc (Blink, messages, V8 off-heap) | 294 | 84 without the emulator |
| JS heaps of the workers and the page | ~305 | 116 without the emulator; grows with the JIT block count |
| Other | ~250 | thread stacks, fixed V8 reservations |

The checkpoint is not held twice: RAM chunks were fetched all at once
but each was freed after it was written.

Steps (1 GiB guest unless noted; footprint at the end / peak, seconds
after page load):

| Step | Footprint | Heartbeat | New pod Running | Notes |
|---|---|---|---|---|
| baseline (round 7) | 2.99 / 3.10 GB | 72 | 242 | |
| RAM restored 4 chunks at a time | 2.98 / 3.07 GB | 68 | 234 | kept |
| + no kernel/initrd on restore | 2.91 / 2.96 GB | 68 | 243 | kept |
| JIT total 128 MiB (`jitBudgetMb=64`) | 2.74 / 2.90 GB | none in 9 min | – | blocks evicted and recompiled in a loop (1.5 M compilations) |
| JIT total 256 MiB (`jitBudgetMb=128`) | 2.76 / 2.83 GB | none in 9 min | – | same |
| V8 `--liftoff-only` | 2.93 / 2.94 GB | 278 | – | slower; a browser flag, not available to a page |
| + 1 compile worker, `GOGC=50`, `GOMEMLIMIT=300MiB` | 2.80 / 2.95 GB | 84 | 281 | Go memory 325 instead of 390 MB; the Go limit is kept |
| + `wasm-opt -Oz` kube.wasm | 2.71–2.81 / 2.84–2.98 GB | 69–78 | 246–268 | module bytes −40 MiB; one Go crash (`invalid runtime symbol table`) in 4 browser runs, none in 30 starts under Node.js; not in the default build |
| same, zeroed 768 MiB guest | 2.81 / 3.01 GB | 116 | 336 | guest RAM 720 instead of 930 MiB, but small malloc grew by 200 MiB in that run |

Where this leaves the 2 GB goal: the guest (0.7–0.95 GiB), the Go
memory (0.3), kube.wasm's code and module bytes (0.35) and the JIT the
node needs (a shared cache of 512 MiB accounted; less does not keep the
node alive) already come to ~2.2 GB before the workers' heaps and
Blink. Reaching 2 GB needs a smaller JIT working set (fewer, larger
blocks or cheaper per-block bookkeeping in the workers), a smaller
kube.wasm, or a smaller guest.

### Round 9: guest, kube.wasm and JIT

**Guest RAM.** A restore wrote whole 1 MiB checkpoint chunks, committing
the zero pages in them; it now writes only nonzero 4 KiB pages (the
768 MiB checkpoint: 668 chunks, 463 MiB of nonzero 16 KiB host pages).
What the guest holds after Ready (`?guestInfo=1`, 1 GiB guest): 727 MB
page cache, 112 MB anonymous memory, 15 MB slab. The page cache is
mostly the 473 MB squashfs root file system, cached twice (as a file on
the medium and as the files decompressed from it). containerd's content
store holds 7 MB and the tmpfs mounts 11 MB, so there were no image
blobs worth removing. A restored guest fills its RAM again with page
cache within minutes.

| Run | Footprint start / end / peak | Heartbeat | New pod Running | Notes |
|---|---|---|---|---|
| 1 GiB, nonzero pages only | 2.47 / 2.78 / 2.90 GB | 78 | 242 | |
| 768 MiB zeroed, nonzero pages only | 1.98 / 2.76 / 2.92 GB | 88 | 285 | was 2.30 at the start |
| same, disk without Cache Storage | 2.07 / 2.66 / 2.82 GB | 83 | 285 | small malloc unchanged (456 MiB) |
| 640 MiB zeroed (2 runs) | 2.12–2.20 / 2.71–2.72 / 2.78 GB | none in 11 min | – | boots and runs a pod (Ready 412 s, pod 678 s), but after a restore ~200 reconnections and no heartbeat |

With a smaller guest the renderer's small malloc is ~150–190 MiB larger
(456–502 against 290–305 MiB with 1 GiB); not Cache Storage, cause
unknown. The two effects cancel: 768 MiB ends about where 1 GiB does.

**kube.wasm.** Code 131 MB (137 052 functions), data 101 MB (copied into
the linear memory at start). The code is spread over generated API code
(`pkg/apis` 12 MiB, `api/core/v1` 5.3, generated OpenAPI 5.2, registry
4.7, apiextensions 3.6, CEL 3.6, scheduler 3.4, controllers 2.9,
kubectl 2.7 MiB, every API group version under 1.1 MiB). `-s -w` is
already set, and 1.37 has no `providerless` tag. Removing API versions
would take patches to the API installation of every group, for a few
MiB each.

**JIT.** Blocks are formed by the Rust core, one WebAssembly function
per block, each installed into a table through a JS export wrapper on
each hart. Larger blocks (traces) or installation without wrappers
need changes in the core and the code generator; not done in this
round.

### Round 10: root cache, JIT installation, zero file

**The zero file.** Captures since round 6 fill the guest's free memory
with a zero file in `/run` and then remove it, but the console shell has
no applet links: `rm` failed, and the file stayed in that tmpfs, up to
half of the guest's RAM (Shmem 508 MB on a 1 GiB guest). Captures now
use `busybox rm`, and a restore removes the file from older checkpoints.

**Root cached once (r20 medium).** The root is a squashfs file on FAT,
mounted through a loop device by the initramfs (`kuberoot/cmd/kinit`).
The r20 worker medium switches that loop device to direct I/O from the
stage-two wrapper (`node/loop-direct-io`) and drops the page cache. The
guest then holds 487 instead of ~890 MiB, but the reads move to the
emulator's disk chunk cache (+100 MiB) and the renderer's small malloc
(+90 MiB), and the node gets much slower (every page-in of a binary
goes through the HTTP disk). The node page keeps the r19 medium.

**JIT installation with `table.init`** (one `install(base)` export per
module instead of one export per block): the workers' heaps did not
shrink noticeably and the restored node got slower (new pod after 397
instead of 242 s); reverted. Traces in the Rust core were not tried: a
core change changes `rv64_core_bg.wasm`, which every checkpoint is
bound to.

| Run | Footprint start / end / peak | Heartbeat | New pod | Notes |
|---|---|---|---|---|
| r20, 1 GiB | 2.29 / 2.77 / 2.83 GB | 276 | none in 10 min | guest 487 MiB, device memory 162 MiB |
| r19, 768 MiB, zero file removed | 1.98 / 2.80 / 2.90 GB | 146 | 477 | small malloc still 485 MiB |
| r19, 1 GiB, `table.init` JIT | 2.41 / 2.85 / 2.96 GB | 69 | 397 | reverted |
| r19, 768 MiB, `table.init` JIT, Go limit | 1.95 / 2.88 / 2.93 GB | 226 | – | Go crashed: invalid runtime symbol table |

Go 1.26.11 still crashes now and then in the browser: 2 of 12 runs with
`GOGC=50 GOMEMLIMIT=300MiB`, 0 of 10 without (and 0 of 170 starts under
Node.js). The limit is no longer the node page's default.

Removing API groups and versions from kube.wasm was not attempted: it
needs patches to the API installation of each group and a test suite
for the course's kubectl scenarios, for ~10 % of the code.

### Round 11: Go 1.27.4, a fresh 768 MiB checkpoint

Built with Go 1.27.4, kube.wasm is 228.6 MB (5 MB smaller). Under
Node.js: 60 of 60 starts (30 with `GOGC=50 GOMEMLIMIT=300MiB`) and a
200-call kubectl loop without a crash. In the browser it crashed once
in 12 restores (without the Go limit), with the same error as Go
1.26.11: `invalid runtime symbol table`. A newer Go does not remove the
crash; it shows only with the emulated node running, which points to
the page's calls into Go (the bridge's callbacks arrive while Go is
inside a JavaScript call) rather than to the Go runtime alone.

A fresh 768 MiB checkpoint without the zero file (`kube-node-cp768f`,
704 MB; Shmem 11 MB after capture): footprint 2.54–2.82 GB at the end,
heartbeat after 144–410 s in the runs where the node came back. The
Mac swapped 7.2 of 8 GB during the 12 runs, and the later ones did not
bring the node back at all, so these timings are not comparable with
earlier rounds.

### Rounds 12–13: the crash's cause, browser runs in pods

**The crash** (`invalid runtime symbol table`, about 1 in 12 browser
restores with Go 1.26.11 and 1.27.4) is a Go runtime problem on wasm:
when the allocation picked for the heap profile is made on the system
stack (g0), the profiler unwinds g0, which cannot be unwound past
`mcall` on wasm. The scheduler's `beforeIdle` (runtime/lock_js.go)
allocates a timeout event exactly there whenever the program goes
idle, which in a browser tab is all the time. The failing stack in the
browser shows that path (`mcall → park_m → schedule → findRunnable →
beforeIdle → newobject → profilealloc → mProf_Malloc → callers`).
`GODEBUG=memprofilerate=1` (every allocation sampled) makes it
deterministic: 5 of 5 starts crash under Node.js. The overlay
(`overlay.py`) now leaves allocations made on g0 out of the heap
profile on wasm. After that: 10 of 10 starts with
`memprofilerate=1` under Node.js, and 0 crashes in 28 browser restores
(4 with `memprofilerate=1`, 12 with `GOGC=50 GOMEMLIMIT=300MiB`); the
same 24-restore series before the fix: 2 crashes.

Not the cause: synchronous memfs callbacks (40 of 40 starts with the
synchronous memfs under Node.js), and stale views of the Go memory
(memfs copies data in and out within each call). memfs now answers in a
microtask and the page defers the bridge's callbacks anyway, as Node.js
does.

**Browser runs in pods.** Headless Chromium runs in the workshop pods
(`web/kube-wasm-node-measure.mjs` measures the renderer's private dirty
plus swapped memory from `/proc/<pid>/smaps_rollup` on Linux). In
rv64-dev-b (3 CPUs) and rv64-bench (4 CPUs, 8 GiB, AMD EPYC 9454P) the
restored node mostly does not come back: 3 of 24 and 0 of 3 runs. In
rv64-bench the pod is not throttled (1 of 600 periods), the page's main
thread is idle 97.7 % of a 40 s profile (kube.wasm 1.6 %), and the two
emulator workers run at ~100 %: the guest is too slow (8–12 MIPS per
hart against 15–25 on an Apple M4), its kubelet reports housekeeping
taking 23–59 s instead of 1 s and its TLS handshakes to the apiserver
time out. Renderer memory there: 2.6–2.8 GB after 6–10 minutes.

### Round 14: the faster emulator

feat/rv64-perf (core `rv64_core_bg.wasm` f583d5c2…) is merged. The node
page sizes its granule table with `granuleTableBytes()`, which leaves
room for the core's per-hart store locks. tsc, vitest (1764 passed; one
add-on scenario timed out under the full run and passes alone), the
rv64 tests against the built core (`RV64_SMP_JIT=1`, 80 passed) and the
browser gates (`--jit-gates`, `--smp-substrate`) pass.

24 restores of `kube-node-perf` (1 GiB guest) on rv64-bench (4 CPUs,
8 GiB), 12 with `GOGC=50 GOMEMLIMIT=300MiB` (the default) and 12 with
Go's defaults; seconds after page load, min / median / max:

| | Crashes | Heartbeat | logs | exec | New pod Running | Deployment → pod | Renderer memory at the end / peak |
|---|---|---|---|---|---|---|---|
| Go limit | 0 / 12 | 52 / 54 / 56 | 19 / 21 / 57 | 47 / 49 / 50 | 161 / 168 / 177 | 107 / 112 / 123 | 2.63–2.86 / 2.67–3.02 GB |
| Go defaults | 0 / 12 | 51 / 54 / 56 | 18 / 21 / 23 | 45 / 49 / 51 | 162 / 168 / 173 | 107 / 117 / 117 | 2.66–2.80 / 2.75–2.92 GB |

The node came back and ran the new pod in all 24 runs (19–25 MIPS per
hart). The ~110 s from the deployment to the running pod are the
guest's own work, not a timer: in the guest's log the kubelet takes
about 4 s to the sandbox request, the sandbox 67 s (CNI setup with the
bridge, host-local, loopback and portmap plugins, 37 s; containerd's
shim and the pause container, 30 s), creating the container 4 s and
starting it 26 s. The one kernel step that looked like a timer (the
veth port's blocking → forwarding) takes 3.3–5.7 s from run to run.

### Round 15: what a student downloads

Bytes the server sent (counted in the dev server for every response,
`web/kube-wasm-node-measure-net.mjs`, untracked), restores on rv64-bench,
up to the node's fresh heartbeat, the new pod Running and the end of a
5-minute session:

| | Heartbeat | New pod | 5 minutes |
|---|---|---|---|
| Before: `?restore=` raw files (kube.wasm counted gzip -9, 38.2 MB) | 801 MB | 874 MB | 880 MB |
| Published, gzip, first visit | 216.5 MB | 236.4 MB | 246.5 MB |
| Published, zstd, first visit | 176.2 MB | 198.5 MB | 208.3 MB |
| Published, second visit (same browser profile), gzip / zstd | 1.3 / 0.2 MB | 2.3 / 1.2 MB | 7.9 / 2.7 MB |

One session each. Over the 24 first visits of each series below: gzip
214.9–222.1 MB by the heartbeat (median 217.5) and 239.1–254.6 MB by the new
pod (248.3); zstd 176.4–184.5 MB (179.4) and 197.7–213.0 MB (206.5). The
rest of a second visit is medium chunks the first session had not read.
The counts are bodies as the dev server sent them: in production nginx also
compresses the JSON manifests (0.6 MB), and the bundled page code is
smaller than Vite's dev modules (1.2 MB).

Before: the checkpoint is read whole (710.8 MB: 672 objects of 1 MiB,
cpu and device state), the medium by 256 KiB byte ranges (190 chunks,
49.8 MB, by the heartbeat; 494 chunks, 129.5 MB of 630 MB, in 5 minutes),
kube.wasm 228.6 MB uncompressed by the dev server. The guest RAM in the
checkpoint is 697 MB in nonzero MiB chunks, of which 38.6 % are zero 4 KiB
pages and 1.9 % duplicates of another page; only 2.5 % of the nonzero pages
(10 MB) also occur in the medium. The device state is 12.9 MB, almost all
of it disk chunks the guest wrote (they do not compress).

Compression, each object on its own (Node.js zlib): guest RAM gzip -9
137 MB, brotli q9 119 MB, zstd -19 114 MB; the medium gzip -9 278 MB, zstd
-19 248 MB; kube.wasm gzip -9 38.2 MB, zstd -19 24.2 MB, brotli q11 22.2 MB.
Chromium's `DecompressionStream` decodes gzip and deflate only, so zstd
needs a decoder in the page (`web/src/engine/rv64/zstd.ts`, RFC 8878 without
dictionaries; checked against libzstd on 826 inputs and settings; ~360 MB/s
on an Apple M4, ~195 MB/s on the workshop's EPYC in Node.js; native gunzip
is 3–4 times faster). Not done, by the numbers: lazy guest RAM (the JIT
reads and writes the shared memory directly, without a fault path, and a
core change would invalidate every checkpoint), page deduplication (2 %),
loading RAM pages from the medium (2.5 %).

What the published node does:

- Every object is named by the SHA-256 of its decoded bytes and stored
  encoded, `<sha256>.zstd` (zstd -19) or `<sha256>.gzip` (gzip -9; not `.gz`,
  which Vite's static server sends with `Content-Encoding: gzip`); the page
  decodes it and checks the checksum (`web/src/engine/rv64/objects.ts`).
- The medium is one object per 256 KiB chunk, listed in its manifest
  (`HTTPDisk.chunks`), and still read only when the guest asks for it.
- Cache Storage (`dt-rv64-objects-v1`) keeps the encoded objects and
  kube.wasm; the names are the content, so an entry never goes stale and a
  new checkpoint or medium shares whatever did not change. Objects that go
  there skip the HTTP cache (`cache: 'no-store'`), otherwise the profile
  held each of them twice (481 MB after one gzip visit; 213 MB now with
  zstd).
- Three workers (`object-pool.ts`) fetch, decode and hash the checkpoint
  and kube.wasm from page load on, so the guest RAM is restored while
  kube.wasm downloads and starts, not after the apiserver is ready.
- gzip kube.wasm is decoded while it compiles (`compileStreaming`); zstd
  kube.wasm is decoded whole in a worker, checked and then compiled.

Restores on rv64-bench, 12 with `GOGC=50 GOMEMLIMIT=300MiB` and 12 with Go's
defaults each, every run a first visit (empty profile); seconds after page
load, min / median / max:

| | Crashes | Checkpoint loaded | Heartbeat | logs | exec | New pod Running | Renderer memory at the end / peak |
|---|---|---|---|---|---|---|---|
| Round 14, raw files, Go limit | 0 / 12 | – | 52 / 54 / 56 | 19 / 21 / 57 | 47 / 49 / 50 | 161 / 168 / 177 | 2.63–2.86 / 2.67–3.02 GB |
| same, Go defaults | 0 / 12 | – | 51 / 54 / 56 | 18 / 21 / 23 | 45 / 49 / 51 | 162 / 168 / 173 | 2.66–2.80 / 2.75–2.92 GB |
| gzip, RAM read after the apiserver is ready, Go limit | 0 / 12 | 11.4 / 11.8 / 12.6 | 53.2 / 56.2 / 59.7 | 19.0 / 21.2 / 23.7 | 48.0 / 50.9 / 54.5 | 161.3 / 170.9 / 188.1 | 2.57–2.79 / 2.62–2.81 GB |
| same, Go defaults | 0 / 12 | 11.0 / 11.6 / 12.3 | 52.2 / 55.0 / 60.8 | 17.6 / 21.3 / 23.9 | 47.1 / 49.8 / 55.6 | 163.3 / 172.0 / 186.4 | 2.60–3.03 / 2.70–3.03 GB |
| zstd, RAM in workers from page load (the default now), Go limit | 0 / 12 | 9.4 / 9.8 / 10.4 | 51.5 / 53.4 / 54.7 | 18.3 / 21.4 / 56.5 | 46.2 / 48.2 / 49.5 | 158.3 / 166.9 / 172.0 | 2.34–2.52 / 2.46–2.66 GB |
| same, Go defaults | 0 / 12 | 8.8 / 9.4 / 10.0 | 50.9 / 53.2 / 54.5 | 17.8 / 20.3 / 56.0 | 45.7 / 48.0 / 49.4 | 157.8 / 165.2 / 175.7 | 2.38–2.63 / 2.48–2.77 GB |

The node came back and ran the new pod in all 48 runs. With zstd the
apiserver is ready ~1 s later (7.5–8.0 s instead of 6.4–6.8 s: kube.wasm is
decoded whole before it compiles), but the guest RAM is in place before
that, so the harts start ~2 s earlier and the node is a little sooner.
`logs` took 56 s in 2 of the 24 zstd runs: the page's first `kubectl logs`,
sent as soon as the restored pod is listed, waited for its 30 s timeout
while the just-resumed guest did not answer yet; the next try worked.
The renderer's memory at the end is ~0.2 GB lower in the zstd runs; where
the difference comes from was not measured.

### Round 16: a quiet node, crun, a small checkpoint (r22)

**Where the time of a new pod went.** On the restored r21 node a busybox pod
took ~95 s from creation to Running (guest clock, containerd's log):
~28 s until the sandbox's shim ran, ~28 s more for the pause container and
the pod network, ~31 s to start the container. A single Go program starts
in ~0.6 s in the guest, so the steps themselves were not the problem: the
idle node was ~92 % busy (per-process ticks from `/proc/<pid>/stat` over
30 s, two harts), and every step waited for CPU. A CPU profile of the
kubelet (`/debug/pprof/profile` from inside the guest) and switching
settings one at a time in the running guest showed who used it:

| Idle node, share of both harts | Before | After |
|---|---|---|
| containerd-shim, each pod | ~12 % | <1 % |
| containerd | ~24 % | ~15 % |
| kubelet | ~38 % | ~24 % |
| whole node | ~92 % | ~46 % |

- containerd's CRI plugin collects stats of every container from its shim
  every second (`stats_collect_period` of `io.containerd.cri.v1.runtime`,
  empty = 1 s); every running pod cost ~12 % of the node. r22 sets it to
  10 minutes, the snapshot usage scan (`cri.v1.images`) to 600 s and the
  restart monitor, unused by CRI, to 10 minutes.
- The kubelet listed the pod cgroups every 2 s (17 % of its profile, readdir
  in the guest's cgroupfs is slow), ran cAdvisor housekeeping every 10 s
  (13 %) and eviction summaries every 10 s. r22 runs it with
  `cgroupsPerQOS: false` (the container's own cgroup still has its
  `memory.max`), no eviction thresholds, `--housekeeping-interval=1m` and
  `GOMAXPROCS=1`. `EventedPLEG` changed nothing measurable and is not used.
- runc, a Go program, starts three times for every container (create, its
  init, start) and twice more to stop it. r22 runs crun (Alpine's riscv64
  build; the root is musl already), which made the container start ~4 s
  instead of ~14 s, and drops portmap from the pod network (no lesson uses
  hostPort).

The same pod on the restored r22 node: ~13 s for the sandbox, ~4 s for the
container, ~20 s from RunPodSandbox to Running.

**OOM.** The hog of `health/oom` (300 MiB in a 256 MiB limit) never got
OOMKilled: the kuberoot emulator profile adds a 485 MiB zram swap, and the
kubelet configures no swap limit for containers when it finds no swap
controller in its own cgroup (`/kuberoot/kubelet` has no `memory.swap.max`),
so the hog's mostly-zero pages went into compressed swap; the eviction
manager (`memory.available: 20Mi`) could also evict it instead. The r22
worker turns swap off at boot and has no eviction thresholds; the kernel
kills the hog about a minute after it starts.

**Size.** The r21 checkpoint was 262 MB of objects against r19's 127 MB:

- The device state was 71 MB of random bytes: the device engine queued 4 KiB
  of host entropy every 100 ms whether or not the guest read it
  (`smp-cpu.worker.ts`), and r21's boot to the capture was 5.5 times longer
  in guest ticks than r19's. The worker now seeds 64 KiB and then adds
  4 KiB every 30 s; r22's device state is 0.14 MB.
- Guest RAM held 172 MB more data that was neither zero nor a file of the
  root: coredns and local-path, unpacked in `/var` (a tmpfs) with their
  layer blobs. r19 had been captured before their import finished, r21
  waited for it. No lesson runs them; r22 imports only busybox and
  trainer/web and removes every layer blob once unpacked.

| Checkpoint | Nonzero RAM | Device state | Objects (zstd) |
|---|---|---|---|
| r19 (kube-node-2743ecf6…) | 408 MB | 12.9 MB | 127 MB |
| r21 (kube-node-499726ae…) | 584 MB | 71.2 MB | 262 MB |
| r22 (kube-node-401b696d…) | ~380 MB | 0.13 MB | 108 MB |

From a cold boot the r22 node is Ready 137 s after page load and has
imported its images at 244 s; the capture is saved at ~310 s. Counted at the web server for one first visit (empty
browser profile) until node.html's new pod runs: r21 312 MB, the new pod
Running at 143 s; r22 152 MB (checkpoint 108 MB, kube.wasm 24 MB, the
medium chunks the node read and the page), the new pod Running at 69 s. The
kernel and initrd that further nodes boot (43 MB) are fetched only when a
lesson starts a second node.

**Deleting pods.** containerd's CRI plugin handles each task or sandbox exit
event within 10 s and otherwise retries it with back-off; on the emulated node
under load, stopping a container takes longer, and deleted pods stayed
Terminating for minutes ("failed to handle container TaskExit event: context
deadline exceeded"). r22 runs containerd v2.4.2 rebuilt with a 2-minute limit
(`node/containerd/`). Deleting six pods at once on a restored node: 16 such
failures with the stock build, none with the patched one. The kubelet keeps
two dead containers per container, so `kubectl logs --previous` still finds
the last run while a crashing container waits out its back-off (the pod
status names that run as current until the next restart).

**kube.wasm.** `kubectl auth can-i` no longer ends the process (patch 0004).

**The full sweep** (`web/scripts/k8s-sweep.mjs`, ENGINES=real): 139 tasks,
83 run on the real cluster and pass, 56 marked simulator-only; median 69 s
per task, 50 under two minutes, the slowest the exam's rollout tasks with
several replicas (5–12 minutes). Fixes it led to: the kernel and initrd of
further nodes in the site's node layer, custom resources in the facts,
uncordoning and powering on nodes when an exercise takes the cluster, nodes
joined before the exercise's manifests are applied.

End to end (`web/scripts/k8s-real-images-e2e.mjs`, the tab engine, seconds):

| Step | r21 | r22 |
|---|---|---|
| config/early: CreateContainerConfigError after apply | 178 | 24 |
| config: web Running after the ConfigMap | 41 | 21 |
| health: crash restarted once | – | 91 |
| health/ready: the fixed probe rolled out (2 pods) | 421 | 115 |
| health/oom: hog OOMKilled after apply | not within 15 min | 59 |
| access: rollout to trainer/web:1.1 (2 pods) | 385 | 122 |
| access: the same rollout as ci-deployer | – | 52 |
| access: rollout back to 1.0 | 162 | 46 |
| access: status-page Running | 218 | 51 |
| whole run, 8 tasks | 1420 (7 passed) | 754–830 (8 passed) |

The first rollout starts while the lab's own two prod/web pods are still
coming up and waits for them as well; the later rollouts of the same two
pods take 45–55 s. A run with every trainer/* tag imported at boot (122 MB
of checkpoint objects) was not faster: pulling a trainer image's own layer
costs only seconds now.

### Publishing a node

```bash
node tools/kube-wasm/publish-node.mjs --checkpoint web/public/rv64/kube-node-perf \
  --media web/public/rv64/r19-kubewasm-worker.json --image web/public/rv64/r19-kubewasm-worker.img \
  --kube-wasm web/src/engine/kube-wasm/dist/kube.wasm --wasm-exec web/src/engine/kube-wasm/dist/wasm_exec.js \
  --core web/public/rv64/rv64_core_bg.wasm --out <dir>
```

It refuses a checkpoint taken with another core or medium, checks every
object against its recorded checksum and the medium against its version,
and writes:

| File | What | Cache |
|---|---|---|
| `objects/<sha256>.zstd` | checkpoint objects, medium chunks, kube.wasm (zstd -19; `--encoding gzip`: `.gzip`, gzip -9) | immutable |
| `objects/<sha256>.js` | wasm_exec.js of the same Go build | immutable |
| `kube-node-<id>/smp.json`, `kube-state.json` | the checkpoint; `<id>` is the start of the SHA-256 of the captured smp.json | immutable |
| `disk-<version>.json` | the medium's identity, join placeholder and chunk index | immutable |
| `node.json` | what `node.html?node=<url>` loads: the names above and the core's SHA-256 | revalidated |
| `NOTICE`, `LICENSES/` | the upstream licences and what the build changed (`tools/licenses/notice.mjs`) | revalidated |
| `SHA256SUMS` | every file except node.json (`sha256sum -c SHA256SUMS`) | – |

The checkpoint of round 14 (`kube-node-perf`, core f583d5c2…) gives 389 MB:
checkpoint 127.2 MB, medium 248.3 MB (2404 chunks), kube.wasm 24.2 MB (with
gzip 453 MB: 150.1, 278.4 and 38.2 MB). Publishing again into the same
directory keeps the objects that are already there (a new checkpoint on the
same medium adds ~130 MB). With `--jobs 3` in rv64-perf it takes 3.5
minutes (gzip: 42 s). zstd needs Node.js 22.15 or newer.

**Deployment.** The site serves the directory at `/rv64/node/`
(`deploy/nginx.conf`: objects and versioned manifests immutable, node.json
revalidated, `.zstd` and `.gzip` sent as they are) and the core at `/rv64/`;
the page is `src/engine/kube-wasm/node.html?node=/rv64/node/node.json`. The
files are not in git. `pack-node.sh` packs the published directory and the
core into one reproducible image layer, refusing a core other than the one
named in node.json:

```bash
tools/kube-wasm/pack-node.sh <published dir> web/public/rv64 kube-node-layer.tar
crane append --insecure -f kube-node-layer.tar -t <registry>:5000/sankofa/devops-trainer-node:<checkpoint id>
```

Push the image to every replica of the stand registry and write
`sankofa/devops-trainer-node@<digest>` to `deploy/kube-node.ref`. The build
Job (`deploy/build/build.sh`) appends that layer to the site image between
`v86` and `site`, so an unchanged node is stored once; without the file the
site is built without a node.

### Open problems

- **Go runtime crash with the kubelet client certificate.** With
  `--kubelet-client-certificate/--kubelet-client-key`, kube.wasm dies in
  a quarter to a third of starts within the first 30 s with `fatal error:
  found pointer to free object` (also with `GOEXPERIMENT=nogreenteagc`,
  and also with the endpoint reconciler and bootstrap token auth turned
  off). Without the two flags it did not happen in 20 starts. The default
  leaves them out, so logs and exec need `?kubeletClient=1` and a start
  that survives. The cause is not found yet.
- **Go heap.** During a node run the Go linear memory grows from ~380 MiB
  to 1.1–1.5 GiB and, wasm memory never shrinking, stays there (run 9 at
  the end: HeapAlloc 1.25 GB after 23 collections); together with the
  emulator's 1 GiB guest and its JIT the tab reaches 3.7–4.5 GB. Not yet
  tried: `GOMEMLIMIT`/`GOGC` for this case (`loadKubeWasm({env})`), and
  finding what holds the heap (watch caches, memetcd history until the
  5-minute compaction, kubelet traffic).
- **Speed.** The emulated node registers 4–8 minutes after page load and
  becomes Ready 20 s to 10 minutes after that; importing the offline images
  takes several minutes more, so the first pod ran 9–19 minutes after page
  load in the runs that got there. In one run the busybox import did not
  finish within 18 minutes. Restoring a checkpoint of a booted node (the
  RV64 track has SMP checkpoints) is the obvious next step.
- Node name and address are fixed (`kuberoot-000001`, 10.0.0.10: the
  emulator's MAC and the first DHCP lease); one node per tab.
- No CoreDNS addon is installed and no route leads out of the tab, so
  pods have no DNS and no network beyond the node. Images come from the
  site's own registry only (see "Images").
- **Large images.** Pulling is slow in the emulator, and not for the
  network: see "Images".

### Images

The node pulls `docker.io` images from the site's static registry
(`tools/trainer-images`): containerd's hosts directory sends docker.io
(and with it `trainer/*`) to `http://10.0.0.1`, the lab host, which answers
`/v2/` from `/registry/` on the site (`web/src/engine/labhost/registry.ts`).
The r21 medium writes that configuration itself (a wrapper in place of
`/usr/bin/containerd`, `node/node-media.py`).

Pulling in the emulator is slow, and not for the network: the browser
fetches every blob of redis from the site in under 20 s, while containerd
unpacks them on two emulated harts that the kubelet also keeps busy, into
`/var`, a tmpfs of half the guest's RAM (485 MiB). Measured on a restored r19
node (rv64-perf, 3 CPUs), seconds:

| Step | Time |
|---|---|
| a 2.8 MB blob from registry.lab to the guest (`wget`) | 5 (~0.55 MB/s) |
| first trainer image (`trainer/client:1.0`, 2.8 MB to fetch: busybox's layer is already on the node), kubelet's pull | 154 |
| next trainer image (`trainer/web:1.0`: only its own 171-byte layer is new) | 16 |
| `redis:8` (24 MB: 8-alpine) | blobs in the guest within a minute; unpacking unfinished after 20 minutes of guest time |
| `trainer/web:typo` | `ErrImagePull`: `docker.io/trainer/web:typo: not found`, then `ImagePullBackOff` |

So the published node (r21 and r22) imports `trainer/web:1.0` at boot (`--offline-image`,
a docker-archive from `tools/trainer-images/offline-image.py`): busybox's
and the trainer binary's layers are then unpacked in the checkpoint, and every
trainer image pulls only its own few hundred bytes. The node drops the layer
blobs once they are unpacked (`/var` is guest RAM), and the capture waits for
the last import (`capture=1` waits for `images loaded`).

nginx and redis are not imported: a medium with `nginx.tar` and `redis.tar`
as well (made the same way, gzip layers: the FAT partition has ~130 MB to
spare) was captured once, and its checkpoint objects grew to 422 MB
compressed (guest RAM with the unpacked layers, and a 176 MB device blob).
Why the lean r21 still had 262 MB, and how r22 got to 108 MB, is in
"Round 16". nginx and redis come from registry.lab instead, with the slow
unpack above.
