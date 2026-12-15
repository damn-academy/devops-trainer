# cozystack-kw: Cozystack in the browser tab

This engine runs a Cozystack 1.8 platform inside one browser tab. The
Kubernetes control plane is kube.wasm (`tools/kube-wasm`), the Cozystack API
is the real `cozystack-api` built for WebAssembly (`tools/cozy-wasm`), and the
console is the real Cozystack console in a frame. The operators, Helm and
the servers are emulated in JavaScript, and Postgres answers SQL through
PGlite. The labs of the course «Cozystack Fundamentals» (C0) run on it
through the widget `cozystack.lab`; the hidden Sandbox route
`#/sandbox/cozystack` shows the bare platform. The go/no-go with
measurements is in the course plan's `SPIKE.md`.

## What the learner gets

- The real `apps.cozystack.io` and `core.cozystack.io` APIs: the 31
  ApplicationDefinitions of the release, the order form generated from their
  OpenAPI schemas, validation, defaults and the RBAC decisions of
  cozystack-api, which creates Flux HelmReleases as on a real platform.
- The real console and the terminal, acting as one of seven identities
  instead of Keycloak: the platform administrator, the super-admin,
  administrator and viewer of tenant `root`, and the super-admin,
  administrator and viewer of tenant `academy` of the course labs. The groups
  are those the tenant chart binds.
- Three servers `srv1`–`srv3` with the identity and capacity of Talos nodes.
  `kubectl cordon`, `drain` and `uncordon` work against the real API. A
  server can be powered off with the button on the servers panel or with
  `node fail srv2` (and on with `node recover srv2`): it stops renewing its
  Lease, the real node lifecycle controller marks it NotReady, and the
  Postgres primary on it fails over to a replica.
- Tenants as on 1.8.0: the namespace `tenant-<name>` (`<parent>-<name>`
  deeper down) with the labels of the inherited services, taken from the
  parent's `cozystack-values`, and the ResourceQuota `tenant-quota` and
  LimitRange built from `spec.resourceQuotas` the way the tenant chart does.
- Postgres from the catalog: the helm-controller emulator installs the chart
  rendered by real helm, the CloudNativePG emulator creates the instance
  pods, Services, Secrets, claims, jobs and the primary's disruption budget,
  walks the Cluster through its phases, switches the primary over when its
  node is cordoned, recreates evicted instances and fails over when a node
  is lost. `psql -h postgres-<name>-rw.<namespace> app` opens a psql prompt
  on a PGlite database of that cluster.
- Virtual machines: VMDisk and VMInstance install their real charts. The CDI
  emulator imports a DataVolume with progress up to `Succeeded 100.0%` onto
  an RWX volume of the class `replicated` (a copy on each of the three
  nodes, `autoPlace: "3"` as in the v1.8 docs). The KubeVirt emulator
  creates the VirtualMachineInstance with the cores and memory of the
  instance type, the `virt-launcher-…` pod the real scheduler places, and
  its disruption budget; when the VMI's node is cordoned it live-migrates the
  machine (a VirtualMachineInstanceMigration, a target pod on another node,
  same uid). `virtctl console -n <ns> <vmi>` opens the serial console of a
  CirrOS guest after the API allowed `virtualmachineinstances/console`.

## The lab stage

`lab.ts` exports `mountCozyLab(el, { lab, mode }, ctx, labs)`, the widget
`cozystack.lab`. In a lesson it shows a card with the lab's title, intro and
a Start button; Start opens a full-screen workspace with the lab's steps on
the left (the workshop shell, `engine/workshop`) and the stage on the right
(`stage.ts`): the servers panel, the identity selector, the console and a
terminal pane of `engine/cloudlab/panes.ts`, side by side on a wide screen
and as tabs below 1500 px. "Back to the lesson" hides the workspace without
stopping anything. When every goal is reached, the widget calls
`ctx.complete()` once. Below 700 px the card shows the lab's key command
with the output of the real platform (`CozyLab.sample`) instead of the
Start button. In `mode: 'exam'` the widget shows the stage alone and
reports `{ cozystack: Facts }` with the scope `cozy: CozyFacts` to
`ctx.reportFacts` every few seconds.

The platform boots once per page visit and stays in a module-level
singleton while the learner moves between lessons. Before a lab starts,
`prepare.ts` creates its `prepare` manifests as the platform administrator
when their objects are missing, puts its `files` in the home directory and
switches to its identity. `facts.ts` gathers `CozyFacts` (lab-types.ts) from
the API, the emulators' bookkeeping (migrations, failovers, switchovers),
the PGlite databases and what `record.ts` saw: typed commands with output
and identity, the console's requests, serial consoles, and whether an
application was ordered through the console or kubectl.

## Files

| File | What |
|---|---|
| `platform.ts` | Boots both Go programs, applies the bundle, the KubeVirt/CDI CRDs and instance types, wires the aggregated API, starts the emulators |
| `gowasm.ts` | Loads cozy.wasm beside kube.wasm; pipes between the two fake networks |
| `http.ts` | HTTP/1.1 over a Go program's byte stream, as a streaming `Response` |
| `client.ts` | A small REST client and informer for the emulators |
| `nodes.ts` | Virtual kubelet for three nodes, node Leases, LINSTOR volumes |
| `helm.ts` | helm-controller emulator: pre-rendered charts, token substitution, conditions |
| `tenant.ts` | The tenant namespace, labels, quota and limits of the tenant chart |
| `cnpg.ts` | CloudNativePG emulator and the WorkloadMonitor status |
| `kubevirt.ts` | CDI and KubeVirt emulators, live migration |
| `quota.ts` | The tenant quota controller of cozystack-controller: pools of hierarchical quota and `tenant-quota-allocated` (the admission refusal itself comes from the real cozystack-api) |
| `credentials.ts` | The credential controller of cozystack-controller: a seeded account Secret for every user of an application, its record mirrored into the CredentialTemplate status (mint and revoke themselves are served by the real cozystack-api); SCRAM-SHA-256 verifiers that the tab's `psql` checks a password against |
| `platform-pods.ts` | The platform's own DaemonSets and Deployments with resource requests, so the nodes show what the platform takes before any order |
| `packages.ts` | The status of the platform's Packages and PackageSources, written once at boot as the package operator writes it |
| `guest.ts` | The serial console of a CirrOS guest |
| `psql.ts` | psql prompt on PGlite, table facts |
| `console.ts` | The console frame and the fetch host the console shim calls |
| `shell.ts` | The terminal: kubectl as the chosen identity, psql, virtctl console, node controls, home files with `nano` and `cp`, pipes, watch |
| `record.ts`, `facts.ts`, `prepare.ts` | What the stage saw, the lab facts, a lab's starting state |
| `stage.ts`, `stage.css`, `lab.ts` | The lab stage and the widget `cozystack.lab` |
| `lab-types.ts` | The contract between the stage and the labs |
| `widget.ts`, `module.ts` | The widget `cozystack.kw` for the Sandbox route |

## Limits

The root tenant, child tenants, Postgres, VMDisk, VMInstance and Info
install; the other applications get a HelmRelease that stays `Ready=False`
with a message that their chart is not part of the in-tab platform. Pods run
no containers, so `kubectl logs` and `exec` answer that, except
`kubectl exec <instance> -- psql`. VMDisk takes an HTTP source and
VMInstance its first disk. The KubeVirt and CDI CRDs are written by hand
with the real printer columns, and a migration starts when the VMI's node is
cordoned rather than from the eviction webhook. kubectl runs one command at
a time in the tab, so a `kubectl drain` without its own `--timeout` gets
`--timeout=240s`, and `kubectl get -w` is a poll every 1.5 s. The CirrOS shell
knows a few commands (`help` lists them). A tab can hold one kube.wasm, so the labs and the real-cluster lesson
terminals cannot run in the same tab.

## Tests

`web/tests/cozystack-kw.test.ts` and `web/tests/cozystack-lab.test.ts` (unit
tests always; the end-to-end parts with `COZYSTACK_KW=<dir>`),
`web/tests/cozystack-lab-e2e.test.ts` (every C0 lab's reference solution
under Node), `web/scripts/cozystack-lab-check.mjs` (a lab lesson in headless
Chromium, served by `scripts/cozystack-lab.vite.config.ts`) and
`web/scripts/cozystack-kw-measure.mjs` (timings and memory).


## Saved lab state (E3)

The lab stage stores one checkpoint in IndexedDB (`damn-academy-cozystack`,
object store `checkpoints`), under a key containing schema version 1,
Cozystack version and SHA-256 of the complete bundle bytes. A different
version or bundle discards the old checkpoint with a notice. The checkpoint
contains `kube.saveState()` (the actual memetcd live keys/revision and PKI),
plus every `registerState` part. No API objects are recreated from YAML.
`bootCozystack({ restore })` passes the native store to `kube.start` and skips
fresh CRD/platform installation. Extension states load before controllers
start. PGlite archives load lazily on first use; saved table counts remain
available to lab checks without starting every database.

Saving runs after all lab goals, every minute, on document hiding, and on
`pagehide`. Closing a browser can interrupt asynchronous work: only a
committed IndexedDB transaction is durable, so pagehide is best effort.
The last periodic/goal checkpoint remains intact if a later write fails.
The stage displays save failures. The clean-platform button asks for
confirmation, waits for an active save, deletes the checkpoint and reloads.
It is also available on the lab card if a broken snapshot prevents boot.
Lab preparation still creates missing objects and files; existing home
files are preserved. Reached goals and recorder history resume together.

State extensions must register on import through `extensions.ts`. Their
`save()` values must be structured-cloneable. Async database and backup
transactions share `state/barrier.ts` with checkpoint capture; do not
recursively acquire this gate. PGlite is dumped first, then synchronous
S3/archive/bookkeeping parts are captured together. Native Kubernetes
controllers continue reconciling; transitional emulator operations must
therefore resume idempotently from their saved API status.

No kube.wasm patch or rebuild is needed for persistence: the existing
`tools/kube-wasm/src/state.go` and `memetcd/store.go` implement save/restore.
The native snapshot intentionally omits historical MVCC revisions, watchers
and etcd TTL leases; restored watchers relist at the saved revision. Node
Lease objects and the emulator's powered-off node set are retained.

Run the browser reload/reset check in the work pod with the platform files
published and Vite on port 5183:

```sh
cd /w/e3/web
nice -n 10 node scripts/cozystack-state-check.mjs
```

It uses Chromium with CPU throttling 2x and checks native pod UIDs, SQL rows,
S3 objects, home files, command history and a powered-off node across reload.
