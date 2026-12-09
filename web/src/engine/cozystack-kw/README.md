# cozystack-kw: Cozystack in the browser tab

This engine runs a Cozystack 1.8 platform inside one browser tab. The
Kubernetes control plane is kube.wasm (`tools/kube-wasm`), the Cozystack API
is the real `cozystack-api` built for WebAssembly (`tools/cozy-wasm`), and the
console is the real Cozystack console in a frame. The operators, Helm and
the servers are emulated in JavaScript, and Postgres answers SQL through
PGlite. It is an experiment behind the hidden Sandbox route
`#/sandbox/cozystack`; the go/no-go with measurements is in the course
plan's `SPIKE.md`.

## What the learner gets

- The real `apps.cozystack.io` and `core.cozystack.io` APIs: the 31
  ApplicationDefinitions of the release, the order form generated from their
  OpenAPI schemas, validation, defaults and the RBAC decisions of
  cozystack-api, which creates Flux HelmReleases as on a real platform.
- The real console, signed in as one of three identities (platform
  administrator, administrator and viewer of tenant `root`) instead of
  Keycloak. The groups are those the tenant chart binds.
- Three servers `srv1`–`srv3` with the identity and capacity of Talos nodes.
  A server can be powered off from the page or with `node fail srv2`: it stops
  renewing its Lease, the real node lifecycle controller marks it NotReady,
  and the Postgres primary on it fails over to a replica.
- Postgres from the marketplace: the helm-controller emulator installs the
  chart rendered by real helm, the CloudNativePG emulator creates the
  instance pods, Services, Secrets, claims and jobs and walks the Cluster
  through its phases, and the real scheduler spreads the instances over the
  servers. `psql -h postgres-db-rw app` opens a psql prompt on PGlite.

## Files

| File | What |
|---|---|
| `platform.ts` | Boots both Go programs, applies the bundle, wires the aggregated API, starts the emulators |
| `gowasm.ts` | Loads cozy.wasm beside kube.wasm; pipes between the two fake networks |
| `http.ts` | HTTP/1.1 over a Go program's byte stream, as a streaming `Response` |
| `client.ts` | A small REST client and informer for the emulators |
| `nodes.ts` | Virtual kubelet for three nodes, node Leases, LINSTOR volumes |
| `helm.ts` | helm-controller emulator: pre-rendered charts, token substitution, conditions |
| `cnpg.ts` | CloudNativePG emulator and the WorkloadMonitor status |
| `psql.ts` | psql prompt on PGlite |
| `console.ts` | The console frame and the fetch host the console shim calls |
| `shell.ts` | The terminal: kubectl as the chosen identity, psql, node controls |
| `widget.ts`, `module.ts` | The widget `cozystack.kw` for the Sandbox route |

## Limits

Only the root tenant, child tenants and Postgres install; the other
applications get a HelmRelease that stays `Ready=False` with a message that
their chart is not part of the in-tab platform. Pods run no containers, the
state is lost on reload, and a tab can hold one kube.wasm, so this route and
the real-cluster lesson terminals cannot run in the same tab.

## Tests

`web/tests/cozystack-kw.test.ts` (unit tests always; the end-to-end part with
`COZYSTACK_KW=<dir>`) and `web/scripts/cozystack-kw-measure.mjs` (headless
Chromium).
