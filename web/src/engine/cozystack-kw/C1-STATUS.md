# C1 engine status

This file checks the in-tab engine against the section «Среда лабораторных»
of the course design (`cozystack/C1-DESIGN.ru.md` in the project folder).
Every row names the requirement, its state, the test or browser check that
proves it, and the measured number where the design gives one. Tests live in
`web/tests/`; browser checks in `web/scripts/` run in the work pod with
`scripts/cozystack-lab.vite.config.ts`. Heavy tests (kube.wasm and cozy.wasm
runs) need the published platform: `COZYSTACK_KW=<dir> npx vitest run …`.

Branch `c1/engine`, Cozystack 1.8.0 bundle built from this branch with
`tools/cozy-wasm/bundle.mjs`, cozy.wasm from `tools/cozy-wasm/build.sh`,
kube.wasm of the published node (`/rv64/node`, the same build as `/w/kw`).
Checked on 2026-12-17.

## Requirements

### Saved state, memory and garbage collection

| Requirement | State | Proof | Measured |
|---|---|---|---|
| The lab state (native API objects, PGlite rows, S3 objects, home files, recorder, powered-off node) survives a reload | done | `cozystack-state.test.ts`; browser `cozystack-state-check.mjs` (Chromium, CPU throttled 2×) | PASS on the dev server and on the production build |
| The platform comes up from the saved state in less than 10 s | **not met, accepted for this release** | `cozystack-state-check.mjs`, `readyMs` after `page.reload()`, CPU throttled 2× | 44 s on the production build (76 s before this work); see «Memory and reload» |
| «Начать с чистой платформы» erases the saved state | done | `cozystack-state.test.ts` («reset wins against pending saves»); `cozystack-state-check.mjs` (the reset reboots without the Postgres and the powered-off node) | |
| A lab opened by a direct link prepares what it needs | done | `prepare.ts`; `cozystack-lab-e2e.test.ts` (every C0 lab from an empty platform) | |
| One tab with a lab takes at most 1.6 GB | **not met, about 1.8 GB accepted** | `cozystack-kw-measure.mjs`: boot, a Postgres ordered in the real console, psql, a running VM; renderer RSS and PSS | production build: PSS 1726–1907 MB at the end, RSS peak 1838–1845 MB at psql (2381 / 2630 MB before this work); module 9 peak 2365 MB (2557 before); about 1.8 GB accepted; see «Memory and reload» |
| The garbage collector removes the children of a deleted application in the same cycle | done | `cozystack-gc.test.ts` (real Postgres and VM children before the next reconciliation) | 2/2 |

### Memory and reload

**Decision for this release (coordinator):** the reload of 44–47 s is
accepted; the 10 s design is recorded in `cozystack/C1-NEXT.ru.md`
«После C1». A tab of about 1.8 GB is accepted for an 8 GB laptop as long as
the module 9 peak does not grow. After the second round (46bf5e0e) the
module 9 peak is 2.37 GB RSS, down from 2.56 GB:

| Module 9 peak (`E4_ORDER=1 cozystack-e4-check.mjs`, dev server) | Commit | After boot | With the tenant cluster |
|---|---|---|---|
| Before | fe5e2694 | 1 678 MB | 2 557 MB |
| wasm-opt'ed binaries, idle PGlite closed | 46bf5e0e | 1 699 MB | 2 365 MB |

The second round: `tools/cozy-wasm/wasm-opt.sh` (binaryen 124, `-Oz`, run
in a pod of its own: kube.wasm needs 9.2 GB) shrinks cozy.wasm from 137 to
115 MB and kube.wasm from 230 to 189 MB; compiled code fell from 203 to
176 MB. The tab loads the platform's own kube.wasm when the site has it
(the shrunk one, streamed) and the published node's otherwise. PGlite
databases without a statement for 60 s are dumped and closed and reopen on
the next statement (`cozystack-pglite-idle.test.ts`); the measurement has
one database, so this shows in labs with several Postgres applications and
restored copies, about 100 MB per database that is not in use.


Both limits of the design (one lab tab ≤ 1.6 GB, platform back from the
saved state in < 10 s) are **not met**. The work below brought the tab
from 2.4 GB to 1.8 GB and the reload from 76 s to 47 s; the rest of the gap
and its measured causes follow.

How it is measured: headless Chromium in the work pod. Memory with
`scripts/cozystack-kw-measure.mjs` (sandbox route: boot, a Postgres ordered
in the real console, psql, a running VM; renderer RSS and PSS from
`/proc`, the kube.wasm, cozy.wasm and JS heap sizes at each stage). Reload
with `scripts/cozystack-state-check.mjs` (lab `c0.first-look`, a Postgres
with two instances, SQL rows, an S3 object, a powered-off node; time from
`page.reload()` to the ready stage, CPU throttled 2× as in SPIKE.md;
`PROFILE=` records a CPU profile of the restore). «dev» is the Vite dev
server, «prod» a `vite build` served by `vite preview` with the same config.

| Step | Commit | Server | Boot RSS | Peak RSS (psql) | End RSS / PSS | API ready | Reload |
|---|---|---|---|---|---|---|---|
| Before (GO_MEMORY.kube 950MiB/GOGC 30, 70 CRDs) | 2f4cea6b | dev | 2004 | 2630 | 2498 / 2381 | 68 s | 76 s |
| GOMEMLIMIT 400MiB (the merged E3 value) | 2f4cea6b | dev | — | — | — | never (stalls at 1.75 GB) | never |
| Operator CRDs registered on first use | d2067a2a | dev | 1658 | 2165 | 2014 / 1897 | 37 s | 48 s |
| + embedded core types trimmed from operator CRD schemas | 999ebb6c | dev | 1642 | 2132 | 1940 / 1822 | 36 s | 53 s |
| + PGlite with 16 MB shared buffers | a462de22 | prod | 1552 | 1921 | 1889 / 1771 | 35 s | — |
| same, second run | 0c0942e1 | prod | 1551 | 1944 | 1970 / 1852 | 35 s | 47 s |
| + wasm-opt'ed kube.wasm and cozy.wasm, idle PGlite closed | 46bf5e0e | prod | 1461–1465 | 1838–1845 | 1844 / 1726, 2024 / 1907 | 34 s | 44 s |
| experiment: `--watch-cache=false` | 0c0942e1 | prod | 1557 | 1872 | 1893 / 1779 | 33 s | 52 s |
| experiment: cozy.wasm GOGC 50 | 0c0942e1 | prod | 1516 | 1929 | 2053 / 1936 | 37 s | 50 s |
| experiment: kube GOGC off, GOMEMLIMIT 500MiB | 0aafe0a5 | dev | 1892 | 2081 | 2094 / 1979 | 27 s | 38 s |
| experiment: kube GOGC 100, GOMEMLIMIT 600MiB | 0aafe0a5 | dev | 1766 | 2160 | 2148 / 2032 | 28 s | 37 s |
| experiment: kube GOMEMLIMIT 700MiB, GOGC 50 | 2f4cea6b | dev | — | — | 2388 | 59 s, console never drew | fresh boot timed out |

Runs of the same build differ by about ±60 MB. GO_MEMORY.kube stays
950MiB/GOGC 30 (feat b0f5eb6c): 400MiB never boots and 700MiB/GOGC 50
starves the page's thread; the lower limits with GOGC 30 (500MiB: end RSS
1959 MB, 400MiB: 1931 MB on the dev server) do not lower the tab, because
kube.wasm's memory is set by its peak during boot and its growth while the
controllers settle, not by the limit.

Where the memory goes (prod, end of the measurement, MB): the page without
the platform 330 (of it 116 the shared Chromium binary), kube.wasm linear
memory 580–630 (Go live heap about 250 after GC; the rest is GC headroom,
fragmentation and 7 500 goroutine stacks), cozy.wasm 160–185, the
WebAssembly modules' bytes that V8 keeps (kube.wasm 230 + cozy.wasm 137)
and their compiled code 203, the JS heap 116, one PGlite database about
100–160 at psql. The kube.wasm heap is mostly CRD schemas and OpenAPI
models (`go tool pprof` of the settled heap) and the informers of
kube-controller-manager's garbage collector and quota monitor, one per
resource type.

Where the reload goes (prod, CPU 2×): bundle and checkpoint read 2.2 s,
kube.wasm and cozy.wasm compiled 4.6 s, kube-apiserver ready at 16.5 s,
cozystack-api at 27.3 s, platform booted at 30.8 s, stage ready at 46.9 s
(the controllers' resync after the restore holds the page's thread for
16 s). A CPU profile of the restore with a kube.wasm built with symbols
(`/w/eng-kw/out`, Node, no throttling): 14.7 s to booted, of 30 s of
samples the Go runtime takes 11.8 s (garbage collection about 9 s), OpenAPI
v2/v3 building about 3–4 s, RSA in TLS 0.7 s. With GOGC off the same restore
takes 10.0 s (kube-apiserver ready at 4.9 s, cozystack-api at 9.5 s): that
is the floor of restarting kube-apiserver, kube-controller-manager and
cozystack-api from the saved store, about 20 s at the check's 2× throttle.

What is left to try, by expected effect: for memory, `wasm-opt -Oz` of
kube.wasm and cozy.wasm (230 → ~190 MB measured for kube.wasm in
`tools/kube-wasm/README.md`; module bytes and compiled code shrink
together), `--watch-cache=false` (−70 MB PSS, +5 s reload), PGlite
databases closed when idle (each further database costs ~100 MB); for the
reload, GOGC raised only during the restore (needs `debug.SetGCPercent`
exported by kube.wasm), and beyond the 20 s floor a restore that does not
restart the control plane at all (a snapshot of the Go programs' memory),
which is a different design.

### Helm rendering

| Requirement | State | Proof | Measured |
|---|---|---|---|
| Every chart renders in the tab with the real Helm 3.20.1 engine and any values | done | `helm.ts`, `helm-render.ts`, `cozyWasm.renderChart`; `cozystack-helm-render.test.ts` (values merge, `valuesFrom`, hooks), `cozystack-c1-catalog.test.ts` (every catalog kind rendered from the bundle) | 9/9 with lazy CRDs and trimmed schemas, 169 s |
| Pre and post hooks run, including the kubectl scripts of hook Jobs | done | `hook-scripts.ts`; `cozystack-hook-scripts.test.ts`, `cozystack-lab.test.ts` («fails a release whose hook Job failed») | |
| Pruning of what the new manifest no longer has, deletion of a release | done | `cozystack-helm-delete.test.ts`; `cozystack-backups-e2e.test.ts` («disabling backup removes chart archive configuration») | |
| A failing release does not starve the tab | done | per-generation backoff 10 s to 5 min; `cozystack-helm-delete.test.ts` («backs off instead of re-rendering») | |

### Catalog applications

Each emulator takes its objects from the rendered 1.8.0 chart; status lines,
columns and names cite the goldens or the pinned operator sources next to the
code (`apps/*.ts`, `cnpg.ts`, `vm/`, `tenantk8s/`).

| Application | State | Proof |
|---|---|---|
| Postgres: users and databases from `spec.users` and `spec.databases`, version, preset and volume size (growth; shrink refused with the CNPG admission error), external address, backups to a bucket and restore with PGlite data | done | `cozystack-c1-catalog.test.ts` («Postgres users, growth, refused shrink, rolling resources and external Service»), `cozystack-cnpg-resources.test.ts`, `cozystack-e2.test.ts`, `cozystack-backups-e2e.test.ts`, `cozystack-kw.test.ts` (failover) |
| MariaDB: instances, primary, users, databases and grants, `mysql` | done | `cozystack-catalog-emulators.test.ts` (mariadb-operator 25.10.2 shapes), `cozystack-c1-catalog.test.ts`, `cozystack-clients.test.ts` |
| ClickHouse: shards and replicas, users, `clickhouse-client` | done | `cozystack-catalog-emulators.test.ts` (Altinity 0.25.2), `cozystack-c1-catalog.test.ts`, `cozystack-clients.test.ts` |
| Redis: two data instances and three sentinels, password, `redis-cli`, failover when the master pod is deleted | done | `cozystack-catalog-emulators.test.ts` (golden `05-redis.txt`), `cozystack-c1-catalog.test.ts`, `cozystack-client-auth.test.ts`, `cozystack-clients.test.ts` |
| Kafka: KRaft brokers, topics from `spec.topics` with partitions and replicas, console producer and consumer | done | `cozystack-catalog-emulators.test.ts` (Strimzi node pools), `cozystack-c1-catalog.test.ts`, `cozystack-clients.test.ts` (chart pre-hook pools), `cozystack-client-auth.test.ts` (offsets) |
| RabbitMQ: instances, users, vhosts and permissions, `rabbitmqadmin` | done | `cozystack-catalog-emulators.test.ts` (cluster-operator 2.9.0), `cozystack-c1-catalog.test.ts`, `cozystack-client-auth.test.ts` (vhost permission refusal) |
| Bucket: bucket on the tenant's SeaweedFS, users, read-only user, `aws s3`; without SeaweedFS the refusal of golden `06-bucket.txt` | done | `cozystack-catalog-emulators.test.ts`, `cozystack-c1-catalog.test.ts` (both paths), `cozystack-client-auth.test.ts` (read-only upload refused) |
| MongoDB (not in the design table, in the bundle) | done | `cozystack-catalog-emulators.test.ts` (Percona 1.22.0), `cozystack-c1-catalog.test.ts` |
| VMDisk and VMInstance: `image` source from the image collection, blank disk, several disks, cloud-init, instance type change, external address with `externalPorts`, Linux guest in v86 | done | `cozystack-vm-models.test.ts`, `cozystack-vm-guest.test.ts`, `cozystack-vm-facts.test.ts`, `cozystack-vm-curl.test.ts`, `cozystack-vm-e5.test.ts`; browser `cozystack-vm-check.mjs` (login to the real guest, HTTP through the external port, live migration, restart) |
| Kubernetes and KubernetesNodes: tenant control plane, worker VMs, kubeconfig in `kubernetes-<name>-admin-kubeconfig`, a second API server for the learner's application, ingress-nginx addon | done | `tenantk8s/`; `cozystack-e4.test.ts`; browser `cozystack-e4-check.mjs` with `E4_ORDER=1` (tenant academy, Kubernetes `front` and pool `front-workers` ordered through `apps.cozystack.io`) | 

Browser check `E4_ORDER=1 node scripts/cozystack-e4-check.mjs` (fe5e2694,
dev server): tenant academy, Kubernetes `front` (2 control plane replicas)
and pool `front-workers` (2× u1.medium) ordered through the API; the
control plane, three etcd members and both workers Ready, the admin
kubeconfig read from tenantsecrets into a home file, a Deployment rolled
out inside, Flux drift correction and pruning, the Postgres `flux-db`
created through cozystack-api by a Kustomization with the tenant
kubeconfig, and the `clusters` and `git` facts. Time from the order to the
tenant API: 59 s. The tab grows from 1.68 GB RSS after boot to 2.56 GB with
the tenant cluster (a second kube.wasm in a Worker; the management
kube.wasm at 782 MB): module 9 is the heaviest point for the memory limit.
With the tenant quota cpu 24 the tenant chart admits 2.4 cores of requests
(allocation ratio 10) and the second worker and the etcd members are
refused; the check uses cpu 100, the course raises academy to cpu 48 in
module 9.

### Credentials and tenantsecrets

| Requirement | State | Proof |
|---|---|---|
| `Credential` per Postgres user with `NotIssued`, `Minted`, `Revoked`; mint, revoke (client refused as by the real server), re-mint gives a new password | done | `cozystack-credentials.test.ts` (encodings of `pkg/credentials/format`), `cozystack-e2.test.ts` («console lists, mints, revokes and remints … match golden 04») |
| A user added to `spec.users` gets a Credential, a removed one loses it | done | `cozystack-e2.test.ts` («adding and removing users reconciles Credentials and account Secrets») |
| Other catalog apps keep passwords in Secrets, no invented Credentials | done | `cozystack-tenantsecrets.test.ts`, `cozystack-client-auth.test.ts` |
| Credentials tab of the real console with mint and revoke buttons | done | browser `cozystack-e2-check.mjs` («real Credentials UI minted password», «revoked and reminted a different password») |
| `tenantsecrets` shows the secrets the tenant may read, including the cluster kubeconfig and bucket keys | done | `cozystack-tenantsecrets.test.ts` (1.8.0 selectors), `cozystack-e2.test.ts` («projects only allowed tenant Secrets, including an E4 kubeconfig») |

### Network

| Requirement | State | Proof |
|---|---|---|
| Ingress controller of tenant `academy` with a MetalLB address, `<app>.academy.<domain>` names, cert-manager certificate | done | `net/`; `cozystack-network.test.ts` («reconciles inherited ingress, TLS …») |
| LoadBalancer Services take addresses from the same pool | done | `cozystack-network.test.ts` (allocation, collisions, release), `cozystack-vm-e5.test.ts`, `cozystack-e4.test.ts` (tenant LoadBalancer mirrored) |
| `curl` by name or address: the learner's web server answers, a database answers on its external address, no ready pods gives ingress 503 | done | `cozystack-network.test.ts` («curl uses Host, --resolve …»), `cozystack-e4.test.ts` («returns controller 503 at zero replicas»), `cozystack-e2.test.ts` (psql to the external address), `cozystack-vm-curl.test.ts` |

### Logs, metrics and load

| Requirement | State | Proof |
|---|---|---|
| Log lines in each program's own format, failure lines the labs model | done | `obs/logs.ts`; `cozystack-obs.test.ts` («generates source-shaped activity for each C1 server», «pinned program timestamp formats») |
| Logs in the console's tenant log view as in 1.8; `kubectl logs` refused to every tenant level as in golden `09-access-levels.txt`; allowed inside the learner's own cluster | done | `cozystack-obs.test.ts` («denies a tenant without the source-defined logs authorization», NDJSON to the real views), `cozystack-e2.test.ts` («exposes scoped console logs»), browser `cozystack-e2-check.mjs` (console Logs tab), `cozystack-e4.test.ts` |
| `load` raises CPU, memory and disk; the Grafana-style tenant dashboard shows charts per application and a firing alert rule | done | `cozystack-obs.test.ts` («raises CPU, waits one minute before firing, then resolves»), browser `cozystack-e2-check.mjs` («tenant monitoring charts visible at 1366x768 and 900x768») |

### Backups

| Requirement | State | Proof |
|---|---|---|
| Postgres `backup` values: ScheduledBackup and Backup with progress, backup files in the emulated bucket | done | `state/backups.ts`, `state/BACKUPS.md`; `cozystack-backups-e2e.test.ts` («stores an actual base backup plus WAL»), `cozystack-backups.test.ts` |
| A new Postgres restores through `bootstrap`, the check reads the rows inserted before the backup | done | `cozystack-backups-e2e.test.ts` («bootstraps a new Postgres with backup-time rows»), `cozystack-backups.test.ts` (PITR) |
| BackupJob, Plan and RestoreJob of `backups.cozystack.io` with a backup class on the tenant's bucket | done | `cozystack-backups-e2e.test.ts` («runs CNPG BackupClass/BackupJob and restores through RestoreJob», «a Plan creates a BackupJob», golden `11-backup.txt`) |
| A VM is saved through Velero and restored in place or into a child tenant as 1.8.0 does | done | `cozystack-velero.test.ts`, `cozystack-backups-e2e.test.ts` («backs up a VMInstance with Velero and restores it into a child tenant and in place») |

### GitOps

| Requirement | State | Proof |
|---|---|---|
| Git server with the team repository; `git clone`, `commit`, `push` in the terminal | done | `gitops/repository.ts`; `cozystack-e4.test.ts` («E4 Git persistence») |
| `flux install` in the learner's cluster; GitRepository and Kustomization read the repository; a change in Git reaches the cluster within a minute; a manual change is reverted | done | `gitops/flux.ts`; browser `cozystack-e4-check.mjs` (scale to 1 reverted to 3, removal from Git pruned) |
| The same Flux with the tenant's kubeconfig applies a catalog Postgres into the tenant namespace | done | `cozystack-e4.test.ts` (`--kubeconfig-secret-ref`), browser `cozystack-e4-check.mjs` (Postgres `flux-db` created through cozystack-api) |

### Facts for checks

| Fact | State | Proof |
|---|---|---|
| `apps` for every C1 kind with full `spec`, conditions, who and how ordered | done | `facts.ts`; `cozystack-lab.test.ts` («tells console orders from kubectl orders»), the C1 lab tests |
| `credentials` and `credentialConnections` | done | `cozystack-credentials.test.ts`, `cozystack-e2.test.ts`, `cozystack-client-auth.test.ts` |
| `clients` (SQL tables and rows, Redis keys, Kafka messages, RabbitMQ queues, bucket objects) | done | `clients/facts.ts`; `cozystack-clients.test.ts`, `cozystack-client-auth.test.ts` |
| `backups` and `restores` | done | `cozystack-backups-e2e.test.ts` |
| `ingress`, `services` and `net.requests` (address, code, who answered) | done | `net/controller.ts`, `net/curl.ts`; `cozystack-network.test.ts` |
| `clusters` with control plane phase, nodes, objects inside and Flux objects | done | `tenantk8s/facts.ts`; browser `cozystack-e4-check.mjs` asserts the cluster `front` in the facts |
| `git` commits and what was applied | done | `gitops/repository.ts`; browser `cozystack-e4-check.mjs` asserts the commits |
| `metrics`, `alerts`, `logs` | done | `cozystack-obs.test.ts` |
| `vms` with disks, instance type, external address and the v86 guest | done | `vm/facts.ts`; `cozystack-vm-facts.test.ts`, browser `cozystack-vm-check.mjs` |

## Test runs

All in the work pod, branch `c1/engine`.

| What | Revision | Result |
|---|---|---|
| `npx tsc --noEmit` | 36fdadf6 | green |
| Unit `tests/cozystack-*.test.ts` without the module, lab and heavy files (25 files) | 3f0a45f4 | 151/151 |
| `cozystack-kubectl-wait.test.ts`, `cozystack-lab.test.ts` | 075203d9 | 3/3, 27/27 |
| `cozystack-backups.test.ts` | 59d5c90f | 12/12 |
| Heavy `cozystack-kw` | 0c0942e1 | 13/13 |
| Heavy `cozystack-gc` | 0c0942e1 | 2/2 |
| Heavy `cozystack-lab-e2e` (every C0 lab) | 0c0942e1 | 8/8 |
| Heavy `cozystack-c1-catalog` | 0c0942e1 | 9/9 (169 s) |
| Heavy `cozystack-e2` | 0c0942e1 | 5/5 |
| Heavy `cozystack-e4` | 0c0942e1 | 12/12 |
| Heavy `cozystack-backups-e2e` | 59d5c90f | 11/11 |
| Heavy `cozystack-vm-e5` | 0c0942e1 | 4/4 |
| Browser `cozystack-e2-check.mjs` | 0c0942e1 | PASS |
| Browser `cozystack-e4-check.mjs` with `E4_ORDER=1` | fe5e2694 | PASS |
| Browser `cozystack-state-check.mjs` (dev and prod) | 0c0942e1 | PASS, reload 47 s (prod) |
| Browser `cozystack-kw-measure.mjs` (prod) | 0c0942e1 | PSS 1771–1852 MB |
| Browser `cozystack-c1-check.mjs` (one order per catalog kind, every client) | 075203d9 | PASS (failed before 5e2503d8 and 075203d9: kubectl wait held kubectl) |
| Browser `cozystack-vm-check.mjs` (v86 login, cloud-init, disks, HTTP, migration, restart) | 36fdadf6 | PASS (failed at its last step before 45ff9cd5 and 36fdadf6) |
| Round 2 heavy suite on the wasm-opt'ed binaries: kw, gc, lab-e2e, c1-catalog, e2, e4, backups-e2e, vm-e5 | 46bf5e0e | 13/13, 2/2, 8/8, 9/9, 6/6, 12/12, 11/11, 4/4 |
| Round 2 unit `tests/cozystack-*.test.ts` without module and heavy files (34 files), tsc | 46bf5e0e | 177 passed, 9 skipped; tsc green |
| Round 2 browser: measure ×2, reload check, E4 ordered check | 46bf5e0e | PASS; numbers above |

## Fixed while integrating

- `fix(cozystack-kw): run the kubectl scripts of Helm hook Jobs`. With
  real Helm rendering the TypeScript expansion of the VM charts no longer
  ran, so a grown disk kept its PVC size and a VM switched to external kept
  its headless Service. `hook-scripts.ts` now runs a hook Job's script when
  it is a list of kubectl commands, with the Job's environment, namespace
  and service account, and fails the hook as Helm reports a failed Job.
- `test(cozystack): kill a heavy test that runs past its hard limit`.
  Vitest timeouts are timers on the event loop and never fire while a Go
  wasm program holds it, so the catalog run once waited 44 hours. Every
  heavy test file imports `tests/heavy-timeout.ts`, a watchdog thread that
  ends the process after `HEAVY_TEST_TIMEOUT_MS` (30 minutes by default).
- `fix(cozy-wasm): keep the template methods the release's charts call`.
  The method dead-code-elimination overlay of E3 kept only the methods of
  kubectl's templates, so every chart failed with `.Files.Get is not a
  method but has arguments`; the overlay now scans the release's charts.
- `fix(cozy-wasm): carry the image tags charts read with .Files.Get`.
  `bundle.mjs` dropped `images/*.tag`, so charts rendered empty images; the
  bucket chart's s3manager Deployment was rejected with `image: Required
  value`.
- `fix(cozystack-kw): back off when a HelmRelease keeps failing`. The root
  cause of the 44-hour hang of the catalog test: the broken bucket release
  was rendered and applied every 10 s (9746 times), the tab's thread
  starved and `v1alpha1.core.cozystack.io` timed out. Failed attempts now
  wait 10 s doubling to 5 min, like controller-runtime's per-item backoff.
- `fix(cozystack-kw): stop restarting CNPG instances whose resources match`.
  Pod resources were compared as text with the canonical form the API
  server stores, so a Postgres restarted its replica for ever after a size
  change. Application facts no longer list a catalog application twice.
- `fix(cozystack-kw): let the Postgres chart own its backup objects`. The
  E3 controller wrote the barman objects the 1.8.0 chart already renders,
  so a plugin it had merged stayed after `backup.enabled` was switched off.
- `fix(cozystack-kw): close configurePostgres after the E3 merge`, test
  updates after the E2 merge (external psql to the `app` database, the VM's
  external address from the MetalLB model).
- `perf(cozystack-kw): register catalog operator CRDs on first use`
  (crd-families.ts) and `fix(cozystack-kw): register a chart's operator
  CRDs before it renders`: the boot registers 38 platform CRDs; the 32 of
  the catalog operators (Percona, Strimzi, RabbitMQ, MariaDB, Altinity,
  spotahome, Cluster API/Kamaji/etcd-operator) are registered before the
  first release that needs them renders. Until the first application of a
  kind is ordered its operator's resources are not in discovery. Tests:
  `cozystack-crd-families.test.ts`, the catalog run.
- `perf(cozy-wasm): open the core types operators embed in their CRD
  schemas` (trim-schemas.mjs): the API server no longer validates or
  explains fields below containers, volumes, affinity, probes and the like
  in operator CRDs; values are kept. Test: `cozystack-trim-schemas.test.ts`.
- PGlite with 16 MB of shared buffers (pglite-options.ts). Test:
  `cozystack-pglite-options.test.ts`.
- GO_MEMORY.kube back to 950MiB/GOGC 30 (feat b0f5eb6c): the merged E3
  value 400MiB never booted the catalog bundle.
- `fix(cozystack-kw): let kubectl wait in the terminal poll instead of
  holding kubectl`: kubectl in kube.wasm runs one command at a time, so a
  learner's `kubectl wait` for a HelmRelease held it and Helm's own apply of
  that release queued behind it until the wait timed out. The terminal
  checks the condition with `--timeout=0s` once a second. Test:
  `cozystack-kubectl-wait.test.ts`; found by the C1 browser check.
- `fix(cozystack-kw): forget a resumed guest's listening ports until it has
  rebooted` and `give the guest port probe a deadline`: after a restart the
  v86 guest kept reporting its old nginx port, because the probe's command
  sent while the guest went down never answered and every later probe was
  skipped; HTTP to the restarted guest was reset.
- `fix(cozystack-kw): a chart bootstrap without recoveryTime replays the
  archive to its end`, with the RestoreJob fix of labs-b (660fec05)
  cherry-picked: CloudNativePG without a recovery target replays the WAL
  archive to its end.
- The README section «Limits» lost a duplicated merge fragment that still
  said catalog charts were missing and the state was lost on reload.

## How to build and run the heavy tests

Everything runs in the pod `work` of namespace `cozystack-c1` on the
workshops cluster, never on the laptop:

```bash
kubectl --kubeconfig ~/workshop.txt --context admin@workshop -n cozystack-c1 exec work -- bash -lc '…'
export PATH=/w/tools/go/bin:/w/tools/bin:$PATH
```

**The published platform.** The tests and the Vite server load
`web/public/cozystack-kw/` (cozy.wasm, the bundle, kube.wasm,
`wasm_exec.js`, the console). Its files are not in git. When
`tools/cozy-wasm` and the Go sources of the branch have not changed, copy
the published directory of `c1/engine` instead of building:

```bash
cp -a /w/eng/web/public/cozystack-kw /w/<tag>/web/public/
```

Otherwise rebuild (about 80 s for cozy.wasm with a warm cache) and publish:

```bash
cd /w/<tag>
WORK=/w/<tag>-cozy tools/cozy-wasm/build.sh
node tools/cozy-wasm/publish.mjs --cozy-wasm /w/<tag>-cozy/out/cozy.wasm \
  --bundle /w/<tag>-cozy/out/cozystack-bundle.json \
  --kube-wasm /w/kw/out/kube.wasm --wasm-exec /w/kw/out/wasm_exec.js \
  --console /w/<tag>-cozy/console/apps/console/dist --out web/public/cozystack-kw
```

A new bundle changes the checkpoint key, so saved lab states in a browser
are discarded with a notice.

**Heavy tests.** One file at a time, under the shared lock, with an outer
`timeout` as well as the watchdog of `tests/heavy-timeout.ts`:

```bash
cd /w/<tag>/web
COZYSTACK_KW=/w/<tag>/web/public/cozystack-kw HEAVY_TEST_TIMEOUT_MS=1500000 \
  timeout -k 30 1800 flock /w/heavy.lock nice -n 10 \
  npx vitest run tests/cozystack-c1-catalog.test.ts --maxWorkers=1 > /w/<tag>/catalog.log 2>&1
```

The heavy files are `cozystack-kw`, `cozystack-gc`, `cozystack-lab-e2e`,
`cozystack-c1-catalog`, `cozystack-e2`, `cozystack-e4`,
`cozystack-backups-e2e` and `cozystack-vm-e5`. Without `COZYSTACK_KW` their
WASM parts are skipped; the other `tests/cozystack-*.test.ts` are unit tests
and run without the lock.

**Browser checks.** Check `free -g` first: a tab takes up to 1.6 GB and
Chromium more. Start Vite on a free port, run one check at a time under the
lock, then stop Vite:

```bash
cd /w/<tag>/web
npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port <port> --strictPort &
flock /w/heavy.lock timeout -k 20 1500 node scripts/cozystack-kw-measure.mjs --url http://127.0.0.1:<port>/
URL=http://127.0.0.1:<port>/ flock /w/heavy.lock timeout -k 20 1200 node scripts/cozystack-state-check.mjs
node scripts/cozystack-c1-check.mjs http://127.0.0.1:<port>/
node scripts/cozystack-e2-check.mjs --url http://127.0.0.1:<port>/ --shots <dir>
E4_URL=http://127.0.0.1:<port>/ E4_ORDER=1 node scripts/cozystack-e4-check.mjs
node scripts/cozystack-vm-check.mjs --url http://127.0.0.1:<port>/ --shots <dir>
kill %1
```

`cozystack-kw-measure.mjs --goenv '{"kube":{…}}'` and `GOENV='…'` for the
state check override `GO_MEMORY` for an experiment.
