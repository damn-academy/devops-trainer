# time-machine: every Kubernetes version in the browser tab

This engine runs the sandbox of the Kubernetes Time Machine
(`#/time-machine/<version>`): the real control plane of one minor version,
v0.2 (2014) to v1.38 (2026), built for WebAssembly, with that version's CLI
in a terminal and three worker nodes emulated in JavaScript that speak the
version's own protocol. The design is `design/k8s-time-machine/DESIGN.ru.md`;
the builds come from `tools/time-machine/`.

## What the learner sees

The version page (`web/src/blocks/time-machine/pages.ts`) shows the version's
date, CLI, API versions and links, then the sandbox:

- a "How to use the sandbox" panel with the era's first commands as buttons
  (`kubecfg list minions` in 2014, `kubectl get nodes` later) and the
  example manifests the sandbox puts in `~`;
- a start button: nothing heavy loads before it is pressed;
- a terminal running the version's CLI, and below it the events pane: what
  each node received, what the apiserver asked it, the cluster's Events;
- the live model: the scheduler's queue and three nodes. A pod chip leaves
  the queue and lands on a node when the version's scheduler writes the
  binding, and turns green when the node reports it running. A click on a
  pod or a node opens a card that explains it in the version's terms
  (`desiredState.host` in v0.4, `spec.nodeName` in v1.x).

## Files

| File | What |
|---|---|
| `types.ts` | `TimeMachineRuntime`, the page's contract, and `KubeTMGlobal`, what a build installs |
| `manifest.ts` | `time-machine.json`: validation, where a version's wasm is, dev overrides |
| `runtime.ts` | Loads one version into the page and adapts `kubeTM` (all eras) or `kubeWasm` (v1.37) |
| `nodes/profile.ts` | What the kubelet of each version did, read from the tags' trees |
| `nodes/shapes.ts` | Paths and objects of v1beta1, v1beta3 and v1; one view of pods and nodes |
| `nodes/etcd2.ts` | A small etcd v2 client: read a key, wait for its change |
| `nodes/kubelet.ts` | `NodeCore` (the logic over an injected HTTP function) and `startNodes()` |
| `examples.ts` | Example manifests in each era's API and the era's first commands |
| `shell.ts` | The terminal interpreter: the CLI, built-ins, pipes, `~`, `< file` |
| `panel.ts` | The live model of the queue and the nodes |
| `sandbox.ts` | The sandbox: howto, start, panes, model |

The terminal panes are `engine/cloudlab/panes.ts`; the HTTP client and
server over the bridges are `engine/cozystack-kw/http.ts` and
`engine/cloudlab/httpserve.ts`.

## The runtime contract

A `tm-<version>.wasm` build installs `globalThis.kubeTM` (and may call
`globalThis.__kubeTMLoaded()`):

```ts
kubeTM.info?(): Partial<RuntimeInfo>         // cli, clis, storage, apiVersions, era, apiserver, etcd, kubeletPort
kubeTM.start({ controllers, scheduler, nodes }) // nodes: names for -machines (eras A–C)
kubeTM.ready(): Promise<Record<string, number>>
kubeTM.cli(args, stdin, tool)                // tool: 'kubectl' | 'kubecfg' where a version ships both
kubeTM.connect(addr, onData, onClose)        // as in kube-wasm
kubeTM.listen(addr, onConn)                  // as in kube-wasm
```

Missing `info()` fields default from the version data: the apiserver's
plain listener at `127.0.0.1:8080`, etcd v2 at `127.0.0.1:4001` (eras A–C),
the kubelet port 10250. The v1.37 engine kube.wasm installs `kubeWasm`; the
adapter writes a kubeconfig for it and maps `cli` to `kubectl`. A page holds
one control plane: the Go program keeps its state in globals, so opening
another version reloads the tab (the sandbox does it for the learner).

## The nodes per era

Every node is a `NodeCore` of the version (`nodes/profile.ts`, sources in its
header):

| Versions | How the node gets its pods | Who reports status |
|---|---|---|
| v0.2–v0.4 | follows `/registry/hosts/<node>/kubelet` (a ContainerManifestList) in etcd | the apiserver polls `GET /podInfo` on `<node>:10250` (a PodInfo map), checks `/healthz` |
| v0.5–v0.12 | follows `/registry/nodes/<node>/boundpods` (BoundPods) in etcd | polled: `/podInfo` (v0.5–v0.6), `/api/v1beta1/podInfo` with PodContainerInfo (v0.7–v0.8) or PodStatusResult (v0.9–v0.12) |
| v0.13 | lists pods through the apiserver | still polled (PodStatusResult) |
| v0.14–v0.17 | lists pods through the apiserver | the node: `PUT pods/<name>/status`, node status by `PUT` on the node (v0.14–v0.15) or `PUT .../status` (v0.16+) |
| v0.18–v1.13 | the same; the node registers its own Node | the node |
| v1.14+ | the same | the node, and it renews a Lease in `kube-node-lease` |

The node picks the API version the kubelet of its time used (v1beta1 until
v0.18, v1 from v0.19) among those `GET /api` reports. Pods run no
containers: a pod becomes Running, a job pod Succeeded two seconds later, a
deleted pod is confirmed with a zero grace period (v1.1+). The node servers
listen on both `<node>:10250` and `<ip>:10250`, so the build may dial either.

## Publishing builds (owner's commands)

Builds are made in the pod `build` of namespace `k8s-time-machine` on the
workshop cluster or in CI (`tools/time-machine/build.sh <version>`), which
leaves `tm-<version>.wasm` and `wasm_exec.js` in a directory. On the machine
that holds the builds:

```sh
node tools/time-machine/publish.mjs --in <builds dir> --out <site dir>/rv64/time-machine
sha256sum -c --quiet <site dir>/rv64/time-machine/SHA256SUMS   # run inside that directory
```

`publish.mjs` writes `objects/<sha256>.zstd` (zstd -19 with its checksum),
`objects/<sha256>.js` (wasm_exec.js), `time-machine.json` (version → wasm,
wasm_exec, bytes, era) and `SHA256SUMS`. Publishing into the same directory
again keeps the other versions and the objects already there, so builds can
be published one at a time (`--only v0.4,v1.5`). Then upload the directory
to the site's `/rv64/time-machine/` the way `/rv64/node/` is uploaded;
`deploy/nginx.conf` serves the objects as immutable and revalidates
`time-machine.json`. Nothing of this goes into git.

## Development

Everything runs in a pod on the workshop cluster, not on a laptop:

```sh
cd web && npm ci
npx vitest run tests/time-machine.test.ts
TM_DEV=/w/tm-dist TM_PUBLISHED=/w/tm-pub node scripts/time-machine-vite.mjs   # http://127.0.0.1:5173
SHOTS=/w/shots TM_DEV=/w/tm-dist node scripts/time-machine-e2e.mjs
```

`scripts/time-machine-vite.mjs` proxies `/rv64/node/` to damn.academy (the
published v1.37 kube.wasm), serves a publish directory at
`/rv64/time-machine/` and raw builds at `/tm-dev/`. A page opened as
`/?tm-dev=/tm-dev/#/time-machine/v0.4` loads `tm-v0.4.wasm` from there;
`?tm=<url>` loads another `time-machine.json`. `RECORD=<dir>` makes the e2e
script save the v1.37 objects the unit tests use as fixtures.

## The standalone image

`ghcr.io/damn-academy/k8s-time-machine` runs only the Time Machine, without
the rest of the site. `web/vite.time-machine.config.ts` builds the entry
`web/time-machine.html` (`web/src/time-machine/`: a top bar with the Time
Machine's pages, language and theme), which reuses the pages of
`web/src/blocks/time-machine/` and this engine. `tools/time-machine/standalone/Dockerfile`
adds every build published on damn.academy (`fetch-builds.sh` checks each
object against the SHA-256 of its decoded bytes) and serves both with nginx
on port 8080. The workflow `.github/workflows/k8s-time-machine-image.yml`
pushes the image from `main` (`:main`, `:sha-<commit>`) and from tags
`k8s-time-machine-v1.2.3` (`:1.2.3`, `:1.2`, `:latest`). Instructions for
running it, the Compose file and the Helm chart are in
<https://github.com/damn-academy/k8s-time-machine>.

```sh
docker build -f tools/time-machine/standalone/Dockerfile -t k8s-time-machine .
docker run --rm -p 8080:8080 k8s-time-machine
BASE=http://localhost:8080/ VERSIONS=v0.2,v1.36,v1.37 node web/scripts/time-machine-e2e.mjs
```
