# Time Machine runtime, era D (v1.6 to v1.38)

Era D of the Kubernetes Time Machine (design: `design/k8s-time-machine/DESIGN.ru.md`)
covers every minor release from v1.6, the first one whose apiserver stores
objects in etcd v3 by default, to v1.36, and also v1.38. For each release, `build.sh` compiles
the real kube-apiserver, kube-controller-manager, kube-scheduler and kubectl of
that release, together with an in-memory etcd v3, into one
`GOOS=js GOARCH=wasm` binary `tm-<version>.wasm`, using today's Go (1.27). The
binary runs the whole control plane in one browser tab. v1.37 is
`tools/kube-wasm`, on which this runtime is modelled; v1.38 is built here
again, with the glue of v1.28 and later.

## Layout

| Path | What |
|---|---|
| `build.sh` | Clones the release's tag, makes it build for js, adds the runtime, builds `tm-<version>.wasm` |
| `versions.tsv` | Release → tag, glue group, extra build tags |
| `jsfix.py` | js variants of platform files and fixes for today's Go, applied by rule wherever the files exist |
| `jsfix/stubs/` | Files that `jsfix.py` copies into vendored packages |
| `patches/<version>/` | Release-specific patches that no rule covers |
| `gen-openapi.sh` | Generates `pkg/generated/openapi` in trees that do not commit it |
| `overlay.py` | The `go build -overlay` for the standard library (`os.Exit` hook, method dead-code elimination) |
| `harness/common/` | Code shared by all releases: cluster start, CLI calls, JavaScript API, bridges, PKI |
| `harness/common/memetcd/` | In-memory etcd v3 gRPC server that compiles against every vendored etcd API from 3.1 to 3.6 |
| `harness/glue/<group>/glue.go` | How a group of releases constructs its components and runs kubectl |
| `smoke.mjs` | Node.js smoke test of one built binary |

## Build and test

On a Linux build host (the workshop pod `build-modern` was used), with Go 1.27
and Node.js 22.18 or newer on `PATH`:

```bash
WORK=/work/tm tools/time-machine/eras/etcd3/build.sh v1.16          # -> $WORK/out/tm-v1.16.wasm, wasm_exec.js
WORK=/work/tm tools/time-machine/eras/etcd3/build.sh v1.16 native   # -> $WORK/out/tm-v1.16-native (test driver)
node tools/time-machine/eras/etcd3/smoke.mjs --wasm $WORK/out/tm-v1.16.wasm --exec $WORK/out/wasm_exec.js
```

The native driver runs each argument as one kubectl command line
(`"sleep 3s"` waits): `tm-v1.16-native "get ns" "create deployment web --image=nginx" "sleep 3s" "get pods"`.

The smoke test loads the binary with the page's in-memory file system
(`web/src/engine/kube-wasm/memfs.ts`), starts the control plane, waits until
it is ready, lists namespaces, creates a Node object that reports itself Ready,
creates a Deployment (`kubectl create deployment`, else `kubectl run`, else a
ReplicationController) and waits until the release's scheduler binds the pod to
that node. It prints the timings, the binary's size and `RESULT {json}`.

## How a tree is turned into the runtime

1. **Clone.** The tag from `versions.tsv` goes to
   `$WORK/<version>/gopath/src/k8s.io/kubernetes`. Trees before Go modules
   (v1.14 and older) build in GOPATH mode (`GO111MODULE=off`) from there; module
   trees build with `-mod=vendor`.
2. **js variants (`jsfix.py`).** The same kind of change as
   `tools/kube-wasm/patches/0001`: no terminal under js (howeyc/gopass,
   docker/docker/pkg/term, x/crypto/ssh/terminal, logrus), no `SIGHUP`,
   `SIGUSR2` or `syscall.Exec`, no Unix-socket rights for journald, no `flock`
   (etcd fileutil), no system root store (certificate-transparency x509), no
   file watching (fsnotify), no hard links (kubectl's schema cache renames),
   Windows behaviour where a Windows twin needs no Windows API (terminal
   resize events, umask). Each rule applies only where its files exist, so the
   one script serves 31 trees; every other platform builds the same code.
3. **Fixes for today's Go**, also in `jsfix.py`: ugorji/go's codec used a
   base64 alphabet with a repeated symbol, which Go 1.20+ rejects at start.
4. **Start-up delay.** Before the controller-manager allocates node CIDRs it
   lists nodes with `wait.Poll(10*time.Second, ...)`, which sleeps 10 s before
   the first try while the controllers started after it wait. `jsfix.py` makes
   it `wait.PollImmediate`. Nothing else in the control plane is changed.
5. **OpenAPI.** Trees that do not commit `pkg/generated/openapi` (v1.15 to
   about v1.2x) get it from `gen-openapi.sh`, which runs the tree's own
   openapi-gen as `make gen_openapi` would. The tree's gengo is made to resolve
   type aliases first, because go/types reports them as `*types.Alias` since
   Go 1.23.
6. **Runtime.** `harness/common`, `memetcd` and the release's glue go to
   `cmd/tm-runtime`. `build.sh` points memetcd at the etcd API package the tree
   vendors (`github.com/coreos/etcd/...`, `go.etcd.io/etcd/...` or
   `go.etcd.io/etcd/api/v3/...`), at `golang.org/x/net/context` where the
   generated etcd code still uses it, and drops gRPC keepalive enforcement
   where gRPC is older than 1.3.
7. **Build.** `GOOS=js GOARCH=wasm go build -overlay=... -ldflags='-s -w
   -checklinkname=0 -X ...'`: `-checklinkname=0` admits the `go:linkname`
   uses of old dependencies; `-X` stamps the version variables that
   `hack/lib/version.sh` of the tree names, so `kubectl version` shows the
   release.

## The runtime

`globalThis.kubeTM` (and `globalThis.kubeWasm`, the same object with
`kubectl` as an alias of `cli`, for `web/src/engine/kube-wasm/loader.ts`):

```ts
kubeTM.version                      // 'v1.16'
kubeTM.tag                          // 'v1.16.0'
kubeTM.info()                       // {cli: 'kubectl', storage: 'etcd3', era: 'D', apiVersions, glue}
await kubeTM.start({v, controllers, scheduler, nodes, apiserverArgs, controllerManagerArgs, schedulerArgs});
await kubeTM.ready()                // phase timings in ms
await kubeTM.cli(['get', 'ns'])     // {stdout, stderr, code}; args may start with 'kubectl'
await kubeTM.cli(['apply', '-f', '-'], yaml)
kubeTM.connect(addr, onData, onClose); kubeTM.listen(addr, onConn)   // as in kube-wasm
```

`info().apiVersions` is read from discovery once `ready()` has resolved.
`nodes` is accepted for the common API; the page's emulated nodes register
themselves. Addresses inside the tab: etcd `127.0.0.1:2379` (gRPC, plus
HTTP `/health` for `kubectl get componentstatuses`), the apiserver's TLS port
`127.0.0.1:6443` and `127.0.0.1:8080`, plain HTTP as the admin user. Up to
v1.19 that is the apiserver's own insecure port; from v1.20 on, where the
insecure port is gone, it is a reverse proxy to the TLS port that adds the
admin token (`harness/common/proxy.go`). kubectl, the controller-manager and
the scheduler use it.

**`os.Exit`.** The overlay adds `os.TMExitHook`, which `os.Exit` calls first.
Inside a kubectl call (the goroutine that runs it) the exit becomes a
recovered panic carrying the exit code; from any other goroutine, for example
a component's fatal log, only that goroutine stops, and the page keeps the
other components. kubectl's own fatal handler (`cmdutil.BehaviorOnFatal`) is
set for each call as well. CLI calls are serialised, `KUBECONFIG` points at
the admin kubeconfig, input for `-f -` is handed over as a file, and the
global log verbosity that `-v` changes is restored after each call.

**memetcd** is `tools/kube-wasm/src/memetcd` made portable: a sorted slice
instead of google/btree (old trees do not vendor the generic btree), errors
built from the messages the etcd client matches instead of `rpctypes`,
fields that only newer etcd releases have (`IgnoreValue`, `Compare.RangeEnd`,
watch ids and filters, progress requests, `DbSizeInUse`, `CancelReason`)
reached by reflection, enum values by wire number, and services that embed
their interface so that methods added by later etcd releases need no code.
Nested transactions (etcd 3.3) are refused; kube-apiserver does not send them.

## Glue groups

| Group | Releases | How the components start |
|---|---|---|
| `v1.6` | v1.6 | option structs + `app.Run`, as cmd/hyperkube does; glog |
| `v1.16` | v1.16 | `Complete`/`Validate`/`Run`, `Config().Complete()`/`Run` without the commands' signal handlers; klog |

## Releases

Measured with `smoke.mjs` under Node.js 24 on the workshop pod (wasm, the
page's memfs). Ready: `start()` to the apiserver answering its health check.
Scheduled: from creating the workload to the pod bound to the node.

| Release | Tag | Builds | Smoke | raw MB | gzip MB | Ready | Scheduled | Notes |
|---|---|---|---|---|---|---|---|---|
| v1.6 | v1.6.0 | yes | passes | 125.7 | 21.8 | 2.8–3.1 s | (10.5 s before the PollImmediate fix) | |
| v1.16 | v1.16.0 | yes | passes | 239.1 | 35.0 | 8.9 s | 2.6 s | OpenAPI spec built at start (~4 s) |
