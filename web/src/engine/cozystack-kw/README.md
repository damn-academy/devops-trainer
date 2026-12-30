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
  instead of Keycloak: the cluster administrator (`platform-admin`), the super-admin,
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
  same uid). `virtctl console -n <ns> <vmi>` opens a real Alpine Linux guest
  in v86 after the API allowed `virtualmachineinstances/console`. The VM
  Console tab uses the same guest. Missing v86 assets select an explicitly
  labeled CirrOS compatibility shell. See [the C1 VM contract](vm/README.md)
  for cloud-init, external ports, lab facts and guest storage boundaries.

## The lab stage

A lab's `prepare` list (lab-types.ts) holds manifests, created when their
object is missing, and idempotent steps: `kubectl` (change an object that
exists, as the platform administrator), `sql` (seed a Postgres cluster once
its primary is ready) and `wait` (poll a `kubectl get` until it matches).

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
| `packages.ts` | The cozystack-operator emulator (package_reconciler.go, v1.8.0): Packages and PackageSources served by kube-apiserver become HelmReleases with dependsOn, owner references and DependenciesNotReady; a fresh tab writes the healthy platform at once (`bootPackages`), then the operator works on events |
| `platform-components.ts` | The platform's own components the tab models beyond conditions: the ApplicationDefinition of every `*-rd` release, the Keycloak objects and pods (a StatefulSet that stalls while keycloak-db has no volume), the start state of the stuck-package lab and the no-delete deletion guardrail |
| `keycloak.ts` | The keycloak-operator (EDP 1.32.0) and realm `cozy`: ClusterKeycloakRealm, KeycloakClient, KeycloakRealmGroup (four per tenant, from the tenant chart) and KeycloakRealmUser; `kcadm.sh` in the Keycloak pod; every realm user becomes an identity whose groups RBAC answers for. The CRDs are in `keycloak-crds.ts` (`scripts/keycloak-crds.mjs`) |
| `cozy-restart.ts` | The ApplicationDefinition controller of cozystack-controller: a changed set of definitions restarts the cozystack-api program, as the real controller rolls its Deployment |
| `platform-chart.json` | The platform chart (packages/core/platform at v1.8.0, `tools/cozy-wasm/platform-chart.mjs`), loaded on the first upgrade of the platform release; the tab applies its Packages and PackageSources, so `bundles.enabledPackages`/`disabledPackages` and `authentication.oidc` work as on a stand |
| `guest.ts` | CirrOS compatibility console when v86 assets are unavailable |
| `vm/` | C1 disk/chart adaptation, default image metadata, real Alpine guest, cloud-config, network routes and VM facts |
| `psql.ts` | psql prompt on PGlite, table facts |
| `console.ts` | The console frame and the fetch host the console shim calls |
| `shell.ts` | The terminal: kubectl as the chosen identity, psql, virtctl console, node controls, home files with `nano` and `cp`, pipes, watch |
| `record.ts`, `facts.ts`, `prepare.ts` | What the stage saw, the lab facts, a lab's starting state |
| `stage.ts`, `stage.css`, `lab.ts` | The lab stage and the widget `cozystack.lab` |
| `lab-types.ts` | The contract between the stage and the labs |
| `widget.ts`, `module.ts` | The widget `cozystack.kw` for the Sandbox route |

## Limits

Every application of the C1 catalog installs: its chart is rendered in the
tab and an emulated operator brings its objects to Ready (see the E1 section
below). Pods run no containers. Platform-admin `kubectl logs` reads the
simulated log buffers; tenant identities receive the real API refusal.
`exec` is unsupported except `kubectl exec <instance> -- psql` and, inside a
tenant cluster, the commands listed in the E4 section. The KubeVirt and CDI
CRDs are written by hand with the real printer columns, and a migration
starts when the VMI's node is cordoned rather than from the eviction
webhook. kubectl runs one command at a time in the tab, so a `kubectl drain`
without its own `--timeout` gets `--timeout=240s`, and `kubectl get -w` is a
poll every 1.5 s, and `kubectl wait` checks its condition once a second
(`--timeout=0s`) until its own `--timeout`. The VM console boots a real Alpine Linux guest in v86;
without the v86 files it falls back to a CirrOS shell that knows a few
commands (`help` lists them). The lab state survives a reload (see «Saved
lab state» below). A tab can hold one management kube.wasm, so the labs and
the real-cluster lesson terminals cannot run in the same tab.

## Tests

`web/tests/cozystack-kw.test.ts` and `web/tests/cozystack-lab.test.ts` (unit
tests always; the end-to-end parts with `COZYSTACK_KW=<dir>`),
`web/tests/cozystack-lab-e2e.test.ts` (every C0 lab's reference solution
under Node), `web/scripts/cozystack-lab-check.mjs` (a lab lesson in headless
Chromium, served by `scripts/cozystack-lab.vite.config.ts`) and
`web/scripts/cozystack-kw-measure.mjs` (timings and memory).

## C1 E1: Helm rendering, catalog emulators and clients

The helm-controller emulator (`helm.ts`, `helm-render.ts`) renders every
HelmRelease with the real chart files from the bundle through
`cozyWasm.renderChart` (Helm 3.20.1 in cozy.wasm), merges `valuesFrom`,
applies with server-side apply as `helm-controller`, runs pre/post hooks,
prunes what the previous manifest had and the new one lacks, and keeps the
inventory in the saved state (`helm-inventories`). `lookup` reads the tab's
API. HelmReleases rendered by a chart (bucket's `<name>-system`, the tenant's
parts) do not get the application labels, as on the real platform.

Operators, one file each in `apps/`: MariaDB (`mariadb.ts`), ClickHouse
(`clickhouse.ts`), Redis failover (`redis.ts`), Strimzi Kafka (`kafka.ts`,
`kafka-hooks.ts`), RabbitMQ with the topology operator (`rabbitmq.ts`),
Percona MongoDB (`mongodb.ts`) and COSI buckets on the tenant's SeaweedFS
(`bucket.ts`, objects in `s3store.ts`). CloudNativePG (`cnpg.ts`) also
expands PVCs, recreates pods one by one with the primary last, and the
release fails on a smaller `size` with the CNPG admission error.

Clients, in `clients/`, connect by Service name (`<svc>.<namespace>`) and
check passwords through `checkPassword` of `credentials.ts`: `mysql`,
`clickhouse-client` (PGlite with a small dialect layer), `redis-cli`,
`kafka-console-producer.sh`, `kafka-console-consumer.sh`, `kafka-topics.sh`,
`rabbitmqadmin` (management API: only users with a management tag, which the
chart's users lack), `amqp-declare-queue`, `amqp-publish` and `amqp-get` of
rabbitmq-c (AMQP with the broker's vhost and permission refusals), `aws s3`
and `date`. Every attempt goes to `credentialConnections`;
the data goes to the `clients` facts (`ClientsFact` in `lab-types.ts`) and the
saved state.

```bash
# In the work pod, with the published platform of the branch:
COZYSTACK_KW=/w/e1/web/public/cozystack-kw nice -n 10 npx vitest run tests/cozystack-c1-catalog.test.ts --maxWorkers=1
node scripts/cozystack-c1-check.mjs http://127.0.0.1:5181/   # Chromium, one order per kind
```

## C1 E2: credentials, networking and observability

The 1.8.0 `postgres/templates/credentials.yaml` chart emits CredentialTemplates.
The MariaDB, ClickHouse, RabbitMQ, Redis, Bucket and MongoDB charts still use
Secrets; they must not get invented Credential objects. The real console has
`CredentialsTab.tsx`: list, mint and revoke use the real API unchanged. The
`state/tenantsecrets.ts` controller applies the owning ApplicationDefinition's
`spec.secrets` include/exclude selectors to the real TenantSecret projection,
including `kubernetes-<name>-admin-kubeconfig` and Bucket user keys. It does not
manufacture secret contents; the application/tenant-cluster emulator owns them.

Clients should call `checkPassword(kube, { ns, app, kind, user, password, error })`
from `credentials.ts`, with the unprefixed application name and the native
server refusal text. It checks the current account/legacy Secret, records the
attempt and emits a PostgreSQL authentication failure log for Postgres. Other
clients can emit their native failure format through `obs/logs.ts`. An optional
`secret: { name, key, format?, usernameKey? }` supports an operator-specific
reference. `recordConnection({ ns, app, kind, user, result })` records other
connection outcomes. Neither API stores the supplied password. The legacy C0
unmanaged bootstrap role `app` remains passwordless only when no template
exists and the role has never been managed; declaring `spec.users.app` enables normal credential authentication.

`credentials` facts contain `{ns, app, kind, user, state, mints, revokes,
connections}` for real Credential objects. `credentialConnections` also includes
attempts for Secret-based applications. Counters observe account updates and
survive the API's ten-entry history limit; account/connection bookkeeping is
registered with `registerState('credentials', ...)`. The account Secret is
removed when its template disappears, even before Kubernetes GC catches up.

Examples for lessons (namespace `tenant-academy`, Postgres `orders`, user `web`):

```sh
kubectl get credentials.core.cozystack.io -n tenant-academy
kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json
kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/revoke -f credential-request.json
kubectl get tenantsecrets.core.cozystack.io -n tenant-academy
PGPASSWORD=<issued-password> psql -h postgres-orders-rw.tenant-academy -U web orders
```

`credential-request.json` contains
`{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}`.
Origins are `NotIssued`, `Minted`, `Revoked`; a revoke returns no password and
an old password receives PostgreSQL's `password authentication failed for user`.
Wait for the new origin before the next mutation: the real API rejects stale
resource-version preconditions while the controller mirrors the account.

The network model is described in [net/README.md](net/README.md). It allocates
LoadBalancer addresses from `192.168.100.100–192.168.100.250`, resolves declared
Ingress hosts (including `web.academy.example.org`), serves known web images
and ConfigMap-mounted nginx pages, and connects psql to Postgres LoadBalancers.
Keep `example.org` as the platform host: changing it would change existing
chart values and C0 expectations. Explicit dotted/dashed `sslip.io` addresses
also resolve within the tab. No HTTP request leaves the simulated network.

```sh
curl -v https://web.academy.example.org
curl -kI -H 'Host: web.academy.example.org' https://192.168.100.100
curl -s -o /dev/null -w '%{http_code}' https://web.academy.example.org
curl --resolve web.academy.example.org:443:192.168.100.100 https://web.academy.example.org
psql -h <loadbalancer-address> -p 5432 -U web orders
load postgres orders --for 60s
load http https://web.academy.example.org --for 60s
```

`obs/logs.ts` exports `appendLog(ns, pod, container, line, at?)` and bounded,
persisted per-pod buffers. The real console's VictoriaLogs proxy requests are
answered by `obs/proxy.ts`, scoped by the same SubjectAccessReview attributes
as Cozystack 1.8. Tenant `kubectl logs` remains forbidden; platform-admin reads
the buffer (`-c`, `--tail`, `--timestamps`, and `-f` are supported).
The console supports text/quoted filters, AND/OR, `level:error`,
`error_severity:FATAL`, app scoping, pod/container pickers and live tail.
LogsQL pipelines are outside this model and return HTTP 400.
`emitActivity(ns, pod, container, kind, details)` produces source-format activity
records for other application clients; `appendLog` accepts their own lines.
`logs` facts record `{ns, app?, query, who, at}`. The source console
contains no Grafana link; use the stage's Monitoring tab for the tenant charts.
The panel uses the selected identity's metrics permission, with SVG charts per
application/pod, a waiting-backends chart for Postgres primaries and the
alert states of the tenant's own rules. Only CloudNativePG's rules run in a
tenant's monitoring (1.8.0 cnpg-default-alerts.yaml); the tab evaluates
BackendsWaiting (`cnpg_backends_waiting_total > 300` for 1m). General
Kubernetes rules (CPU throttling, filling volumes) belong to the root
tenant's monitoring and are not modelled. `load postgres <app> --clients N`
(N up to the app's `max_connections`, 100 by default) makes N backends wait
while a psql session holds `LOCK TABLE load_requests` in an open
transaction; `load … &` runs in the background. `fillVolume` (metrics.ts)
keeps a pod volume full until its claim grows; psql then refuses writes with
PostgreSQL's `No space left on device`. A tenant-cluster pod with PGHOST,
PGUSER and PGPASSWORD connects to the platform's Postgres every 10 s through
`checkPassword` (tenantk8s/dbclient.ts) and is Ready only while that works.
`monitoring` facts record `{app, who, at}` when the Monitoring tab shows an
application.

`metrics` facts use `{ns, app, peakCPU, peakMemory, peakDisk}`: cores, bytes,
and fraction of disk capacity. CPU/memory sum simultaneous pod samples; disk
is the fullest pod volume ratio. Peaks remain after pod deletion. `alerts` use
`{rule, ns, app, pod, state, since, firedAt?, resolvedAt?}`, with `pending`,
`firing` and `resolved` states. `firedAt` keeps evidence that a rule fired after
the load stops. The load command writes real PGlite `load_requests` rows or HTTP
requests through the same routing registry, until its duration or Ctrl+C.
SQL batches pause while the primary is unavailable and resume on its replacement.
The resource series are a bounded simulation, not measurements of containers
running inside the tab. `net` contains `services`, `ingresses` and `requests`;
`services` and `ingress` are also top-level facts for course goal checks.

Run E2 tests in the work pod with `COZYSTACK_KW` set (otherwise WASM tests skip):

```sh
cd /w/e2/web
COZYSTACK_KW=/w/e2/web/public/cozystack-kw nice -n 10 npx vitest run tests/cozystack-credentials.test.ts tests/cozystack-tenantsecrets.test.ts tests/cozystack-network.test.ts tests/cozystack-obs.test.ts tests/cozystack-e2.test.ts --maxWorkers=1
nice -n 10 npx tsc --noEmit
nice -n 10 npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port 5182
# In another pod shell:
nice -n 10 node scripts/cozystack-e2-check.mjs --url http://127.0.0.1:5182/ --shots /w/e2/browser-e2
```

E2 changes only TypeScript and the browser acceptance script. No WASM, bundle,
or console rebuild is required; the existing 1.8.0 published platform is used.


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

Saving runs 2 s after every command that changes the platform (and again
20 s later, when a deletion or a rollout has gone further), 2 s after every
goal reached, after all lab goals, when the learner leaves the lab, every
minute, on document hiding, before an update of the offline course reloads
the page (`core/before-reload.ts`), and on `pagehide`. Closing a browser can interrupt asynchronous work: only a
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

## C1 E4: the tenant's own Kubernetes cluster and GitOps

`tenantk8s/controller.ts` reconciles the objects the 1.8.0 `kubernetes` and
`kubernetes-nodes` charts render (KamajiControlPlane, Cluster,
KubevirtMachineTemplate, MachineDeployment named `<cluster>-<pool>`,
EtcdCluster `<release>-etcd`). It does what Kamaji, CAP Kamaji, Cluster API,
capk and the etcd-operator do: a control plane Deployment with the
kube-apiserver, controller-manager, scheduler and konnectivity containers and
the chart's requests (so the tenant ResourceQuota admits or refuses its pods),
the TenantControlPlane, EtcdMembers with `data-<member>` PVCs and pods,
Machines/KubevirtMachines/VirtualMachines per pool replica (rolling with
maxSurge 1, maxUnavailable 0), and phases on all of them. A control plane whose
pods the quota refuses stays `Provisioning` until the quota is raised.

When the control plane and its datastore are ready, the controller starts a
second kube.wasm in a dedicated Worker (`tenantk8s/runtime.ts`): a real,
separate kube-apiserver with its own etcd, controller-manager and scheduler.
The compiled WebAssembly module is shared with the management instance; the
Go globals, filesystem and fake network are per Worker (`tools/kube-wasm`
keeps registries process-global, so a second `start()` in one instance is not
possible). Worker VMs become Nodes through `tenantk8s/kubelet.ts`, Ready once
their VMI is Ready; pods the tenant scheduler places get IPs and run. The
Secret `kubernetes-<name>-admin-kubeconfig` (keys `admin.conf`,
`super-admin.conf`, `admin.svc`, `super-admin.svc`) and `kubernetes-<name>-kubeconfig`
(key `value`) hold a kubeconfig whose token is a capability for that API;
tenantsecrets projects the admin one.

The shell follows client-go: `--kubeconfig`, `--context`, `KUBECONFIG=` (per
command or with `export`), `kubectl config get-contexts|current-context|use-context|view`.
`| base64 -d`, `> file` and `>> file` work. `kubectl logs` (`-c`, `--tail`,
`--timestamps`) and `kubectl exec <pod> -- cat /usr/share/nginx/html/index.html`
or `-- echo` work inside a tenant cluster; logs come from `obs/logs.ts` under
the namespace key `<tenant-ns>/<release>/<ns>`. The stage bar shows the
current context.

The ingress-nginx addon (`addons.ingressNginx.enabled`) creates the
`ingress-nginx-controller` DaemonSet and Service in `cozy-ingress-nginx` of the
tenant cluster. With `exposeMethod: Proxied` the listed `hosts` route through
the tenant's management ingress address; with `LoadBalancer` the Service is
mirrored into the management namespace like cloud-provider-kubevirt and gets
an E2 MetalLB address. Matching Ingress rules serve the pod's page; no ready
pod gives nginx's `503 Service Temporarily Unavailable` from
`ingress-nginx <tenant-ns>/<release>`.

GitOps reuses `cloudlab/gitops`: the in-tab server `http://git.lab/team.git`
(seeded with README.md), `git clone/add/rm/commit/push/pull/log/status`,
`cd`, `pwd`, `mkdir`, `rm` on home files, saved with registerState. In a tenant
cluster `flux install [--components=source-controller,kustomize-controller]`
installs the 1.8.0 Flux CRDs and controllers; GitRepository and Kustomization
are reconciled (server-side apply, prune, drift correction on the interval,
`lastAppliedRevision`, Ready conditions); `flux get sources git`,
`flux get kustomizations`, `flux reconcile kustomization <name> --with-source`.
A Kustomization with `spec.kubeConfig.secretRef` applies into the API the
kubeconfig names. The lab gives the tenant-admin kubeconfig of tenant academy
as `tab.managementKubeconfig` (server `https://management.tenant-academy.tab.invalid`);
requests through it are impersonated as the academy admin, so cozystack-api
and RBAC decide.

```sh
kubectl get tenantsecret kubernetes-front-admin-kubeconfig -o jsonpath='{.data.super-admin\.conf}' | base64 -d > front.kubeconfig
export KUBECONFIG=front.kubeconfig
kubectl get nodes
kubectl create deployment web --image=nginx:1.27 --replicas=2
kubectl rollout status deployment/web
flux install --components=source-controller,kustomize-controller
git clone http://git.lab/team.git
flux create source git team --url=http://git.lab/team.git --branch=main --interval=1m
flux create kustomization team --source=GitRepository/team --path=./apps --prune --interval=1m
```

Facts: `clusters` = `[{name, ns, controlPlane: 'Ready'|'Pending', nodes:
[{name, ready}], inside: {namespaces, deployments: [{name, ns, replicas,
ready}], pods: [{name, ns, phase, ready}], services: [{name, ns, type,
clusterIP}], ingresses: [{name, ns, hosts}], flux: [{name, ns, kind, ready,
revision}]}}]`; `git` = `{commits: [{repo, sha, message, files}], applied:
[{cluster, ns, name, revision, ready}]}`.

Until E1's runtime helm rendering merges, the charts are rendered for tests by
`node tools/cozy-wasm/tenant-fixture.mjs /w/cozy-wasm/cozystack <dir>`;
`tools/cozy-wasm/tenant-bundle.mjs` adds the CAPI (v1beta1 only: the v1beta2
conversion webhook does not run in the tab), CAP Kamaji, capk, Kamaji and
etcd-operator CRDs to the bundle. Checks:

```sh
cd /w/e4/web
npx vitest run tests/cozystack-e4.test.ts
E4_FIXTURES=/w/e4/fixtures flock /w/heavy.lock node scripts/cozystack-e4-check.mjs   # vite on :5184
```
