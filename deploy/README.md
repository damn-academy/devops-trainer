# Deployment

This page describes how damn.academy itself is deployed from `main`. To run your own copy of the platform, install the Helm chart [deploy/damn-academy](damn-academy/README.md), which uses the released images and updates with `helm upgrade`. Without Kubernetes, on one Ubuntu server and even without internet, use [deploy/compose](compose/README.md): one script installs Docker and starts the same images.

The course and the feedback service run on the Sankofa stand (the `museum`
cluster in the workshop Cozystack) at
<https://damn.academy>.

| Path | Served by |
|---|---|
| `/` | `web`: nginx-unprivileged with the built course and the v86 images |
| `/api/feedback` | `feedback`: the Go service from `service/feedback`, SQLite on the node's disk |
| `/admin` | `feedback`: the review UI, HTTP Basic auth |

nginx sends `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp` on every response (v86 workers and
`SharedArrayBuffer` need cross-origin isolation). Hashed Vite assets,
content-addressed lab files and boot snapshots are cached for a year;
`index.html`, `sw.js`, manifests and the kernel are revalidated by ETag. Text
files are precompressed with gzip; the stock nginx image has no brotli module.
`/rv64/node/` serves the published kube-wasm node (content-addressed objects
the page decodes itself, immutable; `node.json` revalidated) and `/rv64/` the
RV64 core it was captured on. They are not in git: `deploy/kube-node.ref`
names a one-layer image in the stand registry and the build appends that
layer to the site image; see "Publishing a node" in `tools/kube-wasm/README.md`.
`/cozystack-kw/` serves the in-tab Cozystack of the Cozystack course labs
(cozy.wasm, kube.wasm, the bundle and the console, with `.gz` copies). It is
optional in the same way: when `deploy/cozystack-kw.ref` names a one-layer
image `sankofa/devops-trainer-cozystack@sha256:…` (built by
`tools/cozy-wasm/pack.sh`, see "Publishing on the site" in
`tools/cozy-wasm/README.md`), the build appends that layer; without the file
the labs say they are not published on this site yet.
`/rv64/time-machine/` serves the Kubernetes Time Machine builds: one
control plane per minor version as content-addressed objects and the
manifest `time-machine.json`. They are optional in the same way: when
`deploy/time-machine.ref` names a one-layer image
`sankofa/devops-trainer-time-machine@sha256:…` (`tools/time-machine/publish.mjs`
writes the directory, `tools/time-machine/pack.sh` packs it), the build
appends that layer; without the file the sandboxes say the version is not
published on this site yet.

## Requirements

- A checkout of the Sankofa stand at `~/projects/sankofa-media/sankofa` (or `SANKOFA_ROOT`):
  `hack/stand/env.sh` defines `km`, which is `kubectl` with the museum
  kubeconfig and an explicit `--context`. The node-local registry runs in the
  `sankofa-registry` namespace.
- git, `kubectl`, `curl` and `openssl` on the workstation. Nothing is built
  there: no Docker, no VMs, no large uploads.

The public host also has to be listed in the outer ingress of the stand: the
workshop cluster lets through only the hosts in
`spec.addons.ingressNginx.hosts` of the Cozystack application
`kubernetes.apps.cozystack.io/museum` (namespace `tenant-sankofa`, kubeconfig
`~/workshop.txt`, context `admin@workshop`). `damn.academy` and `www.damn.academy` were added there, next to
`dormer.sankofa.workshop.aenix.io`. DNS for `damn.academy` (GoDaddy) points the
apex `A` record at the workshop ingress, `95.217.172.133`, and `www` is a `CNAME`
to the apex; `www` and the old stand address
`devops-trainer.sankofa.workshop.aenix.io` permanently redirect to
`https://damn.academy`. Without the hosts entry the
host answers `default backend - 404` and cert-manager cannot pass HTTP-01.

## Redeploy

Commit and push the branch you want to deploy, then:

```sh
deploy/deploy.sh            # build the pushed HEAD in the cluster, roll it out, check
deploy/deploy.sh --smoke    # the same, then the browser smoke check
deploy/smoke.sh             # only the smoke check
```

`deploy.sh` starts the Job `build-<commit>-<time>` (`deploy/build/job.yaml`,
script `deploy/build/build.sh`). A Go stage clones the commit from GitHub and
builds the feedback binary, the OpenTofu provider of the lab image and `crane`.
A Playwright stage runs `npm ci`, fetches the stock v86 assets, builds the
Alpine lab image and the boot snapshots (v86 in headless Chromium), builds the
course with `VITE_FEEDBACK_URL=https://<host>/api/feedback`, assembles the
nginx image with `crane append` and pushes both images to the registry of
every node. The script then applies `devops-trainer.yaml` with the image
digests, waits for both rollouts and checks the public `index.html`, the
isolation headers and that `/admin` asks for credentials. A build takes about
15–25 minutes; follow it with
`km -n devops-trainer logs -f job/<name> -c images`. Finished Jobs are removed
after a day.

The lab image and the boot snapshots (`web/public/v86/lab/`) are kept in the
node registries as `sankofa/devops-trainer-lab-cache:<key>`. The key
(`deploy/build/lab-cache-key.mjs`) is a SHA-256 over everything the two
scripts read: the lab image and snapshot scripts with their locks and overlay
directories, the machine code the snapshots run (`machine.ts` and what it
imports), the v86 version pinned in `package-lock.json` and the OpenTofu
provider binary. While the key is unchanged, the build pulls that layer,
checks every file against the checksums stored with it and skips both steps;
the log says `lab cache: reused <key>` or `lab cache: building <key>`. To
force a rebuild for an input the key does not see, change `SCHEMA` in the key
script.

`smoke.sh` runs `web/scripts/smoke-public.mjs` as a Job, also in the cluster:
the home page (and that it is cross-origin isolated), an explainer, a goal in
the simulated terminal, a real-Linux v86 lab started from its boot snapshot,
the first goal of the in-tab cloud lab, a feedback report sent through the
course and found in the admin UI. The admin token reaches the Job from the
Secret and is not printed. Each smoke run sends one report marked
"Deployment smoke check" and then closes it as "wontfix", so the admin UI
keeps only learners' messages under "new".

Only the manifest changed? Reuse the images of a finished build Job (they are
kept for a day) instead of building again:

```sh
km -n devops-trainer get jobs -l app.kubernetes.io/name=build
BUILD_JOB=build-<commit>-<time> deploy/deploy.sh
```

Settings of your workstation go to `deploy/local.env`, which git ignores and
`deploy.sh` reads when it exists. `DT_EXTRA_ORIGINS` lists more origins the
feedback service accepts reports from, comma-separated, for another site that
forwards learners' reports here. `DT_POST_DEPLOY` names a command that runs
after a successful rollout (and after the smoke check with `--smoke`), for
example one that updates a copy of the site; when it fails, `deploy.sh` prints
a warning and still reports the deployment as done.

```sh
DT_EXTRA_ORIGINS=https://copy.example,https://www.copy.example
DT_POST_DEPLOY="$HOME/bin/update-copy.sh"
```

## Storage of the reports

SQLite lives on the volume `feedback-data` (2 GiB, storage class `replicated`),
so the learners' reports, the certificates and the key that signs them survive
reboots and the replacement of nodes in the museum cluster. The database used to
live on one node's disk (`hostPath`) and was lost when that node was replaced,
on 04.12 and 23.12.2026.

## Admin UI

Open <https://damn.academy/admin>. User name
`token`, password: the admin token from the Secret, which `deploy.sh`
generates once and never prints:

```sh
source ~/projects/sankofa-media/sankofa/hack/stand/env.sh
km -n devops-trainer get secret feedback-secrets -o jsonpath='{.data.ADMIN_TOKEN}' | base64 -d; echo
```

Scripts can send `Authorization: Bearer <token>`, for example to
`/admin/export?format=jsonl`. To rotate the token, delete the Secret and run
`deploy/deploy.sh` again, or replace its value and run
`km -n devops-trainer rollout restart deploy/feedback`.

Notifications (SMTP, Telegram, GitHub) are off: none of their variables are set.
Rate limits are on. The ingress controller uses SSL passthrough, so the service
sees every client as the same address; `REPORT_LIMIT_PER_HOUR=300` and
`FOLLOW_LIMIT_PER_HOUR=3000` in `devops-trainer.yaml` are therefore shared by
all learners.

## Roll back

Every rollout keeps its image digest in the ReplicaSet history, and the
registry keeps the old images:

```sh
source ~/projects/sankofa-media/sankofa/hack/stand/env.sh
km -n devops-trainer rollout history deploy/web
km -n devops-trainer rollout undo deploy/web                 # previous course build
km -n devops-trainer rollout undo deploy/web --to-revision=N
km -n devops-trainer rollout undo deploy/feedback            # previous service build
```

Learners whose service worker already cached the newer build get the older one
on their next visit (`sw.js` is never cached by the browser). The SQLite data
is not rolled back.

## Back up the reports

A CronJob `feedback-backup` runs every night (03:23 in the cluster's schedule).
Through the admin API it saves a copy of the SQLite database (`/admin/backup`,
which includes the certificates and their key) and a JSON export of the reports
(`/admin/export`). Both go to a volume of their own, `feedback-backup`, which
keeps the last 14 copies of each. Copies off the cluster are pulled from
`/admin/backup` by the operator's machine. Check the schedule and the runs:

```sh
source ~/projects/sankofa-media/sankofa/hack/stand/env.sh
km -n devops-trainer get cronjob feedback-backup
km -n devops-trainer get jobs -l app.kubernetes.io/name=feedback-backup
```

Download a copy of the database by hand:

```sh
token=$(km -n devops-trainer get secret feedback-secrets -o jsonpath='{.data.ADMIN_TOKEN}' | base64 -d)
curl -fsS -H "Authorization: Bearer $token" https://damn.academy/admin/backup > feedback.sqlite
```

## Delete everything

Deleting the namespace removes the Deployments, Services, Ingresses, the
Secret with the admin token and the TLS certificate:

```sh
km delete namespace devops-trainer
```

Deleting the namespace also deletes the volumes `feedback-data` and
`feedback-backup`, that is, every report and certificate. Download a copy of the
database first.

Images stay in the node-local registry (`sankofa/devops-trainer-web`,
`sankofa/devops-trainer-feedback`) until the stand's registry is cleaned.

## Objects

Namespace `devops-trainer`: build and smoke Jobs (kept for a day), ConfigMap
`build-script`, Deployments `web` (2 replicas) and `feedback`
(1 replica, `Recreate`), Services `web` and `feedback`, CronJob
`feedback-backup` (nightly export of the reports to the node disk), Secret `feedback-secrets`, Ingresses `web` and
`feedback` (the latter with the access log off, because thread URLs carry a
token), Certificate and Secret `devops-trainer-tls` from the `letsencrypt`
ClusterIssuer.
