# Time Machine runtime, eras A to C (v0.2 to v1.5, etcd v2)

This directory builds `tm-<version>.wasm` for every minor release of
Kubernetes that kept its data in etcd v2: v0.2 to v0.21, v1.0, v1.1 (tag
v1.1.1) and v1.2 to v1.5. Each binary is the release's own apiserver,
controller-manager, scheduler and CLI (kubecfg, kubectl or both), compiled
with today's Go 1.27 for js/wasm and started in one process on top of
`memetcd2`, an in-memory etcd v2 server (`tools/time-machine/memetcd2`). The
page talks to it through `globalThis.kubeTM`, the same API as era D
(`tools/time-machine/eras/etcd3`) and the UI in `web/src/engine/time-machine/`.

`tools/time-machine/build.sh <version>` dispatches here for v0.2 to v1.5; the
CI workflow `.github/workflows/time-machine.yml` builds and smoke-tests every
release listed in `versions.tsv`.

## Layout

| Path | What |
|---|---|
| `build.sh` | Clones the release's tag into a GOPATH, makes it build for js, writes the runtime into it, builds `tm-<version>.wasm` |
| `versions.tsv` | Release → tag and import path |
| `jsfix.py` | js variants of platform files and fixes for today's Go, applied by rule wherever the files exist |
| `jsfix/stubs/` | Files that `jsfix.py` copies into vendored packages |
| `gen.py` | Writes `cmd/time-machine`: the harness, memetcd2 and the glue for the release's components |
| `overlay.py` | The `go build -overlay` for the standard library (`os.Exit` and stdout hooks, socket options of the in-process network, template method elimination) |
| `harness/` | Cluster start, CLI calls, the JavaScript API, bridges to the page's network |
| `smoke.mjs` | Node.js smoke test of one built binary |

## Build and test

On a Linux build host (the workshop pod `build-legacy` was used), with Go 1.27
and Node.js 22.18 or newer on `PATH`:

```bash
WORK=/work/tm tools/time-machine/eras/etcd2/build.sh v0.4          # -> $WORK/out/tm-v0.4.wasm, wasm_exec.js
WORK=/work/tm tools/time-machine/eras/etcd2/build.sh v0.4 native   # -> $WORK/out/tm-v0.4-native (test driver)
node tools/time-machine/eras/etcd2/smoke.mjs --wasm $WORK/out/tm-v0.4.wasm --exec $WORK/out/wasm_exec.js
```

`STRIP=" "` keeps the symbol names in the binary (for `node --prof`). The smoke
test's `--stacks N` sets `TM_STACKS=N`: the runtime then prints the stacks of
all goroutines after N seconds and every ten seconds after, which shows where
a release hangs.

The smoke test loads the binary with the page's in-memory file system
(`web/src/engine/kube-wasm/memfs.ts`) and serves a minimal kubelet endpoint
for node-1 to node-3 through `listen()` on `node-N:10250` and
`10.240.0.(10+N):10250`. It starts the control plane, waits until it is ready,
lists the nodes with the release's CLI (`kubecfg list minions`, `kubectl get
nodes` or `kubectl get minions`) and registers them where the release has no
`-machines` flag, creates a pod and waits until the release's scheduler binds
it, then creates a replication controller with two replicas and waits until
the controller-manager has made both pods and the scheduler has bound them.
It prints the timings, the binary's size and `RESULT {json}`.

## How a tree is turned into the runtime

How a release's components are reached depends on how its tree is built;
`gen.py` picks the glue group from what the tree contains:

| Group | Releases | How the components start |
|---|---|---|
| `mainify` | v0.2 to v0.9 | The components are main packages with package-level flags; each becomes a library package with its own flag set (`harness/tmflag`) and a `TMMain(args)` |
| `hk-pkg` | v0.10, v0.11 | The components' packages export `NewHyperkubeServer()` |
| `hk-cmd` | v0.12 to v1.5 | The tree's own `cmd/hyperkube` server definitions are compiled into the runtime; each component is a hyperkube server with a pflag set and `Run` |

The CLIs (kubecfg until v0.10, kubectl from v0.5) always go through
`mainify`, and their flags are reset before each call.

Fixes that every release of the era needs:

- glog logs to stderr from the start (`-logtostderr` defaults to true): the
  packages of v0.2 and v0.3 log in their init functions, before the runtime
  sets the flag, and glog exits when it cannot create its files in `/tmp`.
- The socket options of Go's in-process network (GOOS=js) succeed as no-ops.
  go-etcd sets keepalive on every connection and took the error for an
  unreachable etcd.
- The apiserver gets its public address (`--advertise-address`,
  `--public-address-override` or `--public_address_override`, 10.240.0.1):
  it looks for one among the network interfaces, of which GOOS=js has none,
  and retries every five seconds.
- `listen()` never waits for the event loop: it maps `localhost` and `node-N`
  to their addresses without the resolver, and answers a second listen on a
  taken address itself, because `net.Listen` on GOOS=js closes its half-made
  socket through the event loop, which a JavaScript call cannot reach.

## Releases

Measured with `smoke.mjs` under Node.js 24 in the workshop pod `build-legacy`
(Go 1.27.5). Ready is the time from `start()` to `ready()`; Scheduled is the
time from creating the pod with the CLI until the scheduler has bound it.

<!-- results -->
