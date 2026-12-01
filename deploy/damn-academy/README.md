# damn.academy on your own Kubernetes

English · [Русский](README.ru.md)

This Helm chart installs the whole damn.academy platform in a company's, school's or person's own cluster with one command, and keeps it up to date with another. It runs the course site, the feedback service that collects learners' reports and, when you turn it on, the server lab that runs lesson machines on the same cluster. Learners' progress stays in their browsers, as on damn.academy, so an upgrade never touches it.

## What it installs

| Part | What it is | Kubernetes objects |
|---|---|---|
| Course site | `ghcr.io/damn-academy/site`: nginx with the built course, the v86 machines and the same headers as damn.academy | Deployment and Service `<release>-web`, ConfigMap `<release>-web` with `site-config.json` |
| Feedback service | `ghcr.io/damn-academy/feedback`: learners' reports, threads, transfer links and the review page `/admin`, on SQLite | Deployment, Service and PersistentVolumeClaim `<release>-feedback`, Secret `<release>-feedback` with the admin token |
| Backups (optional) | copies of the feedback database on a schedule, to an S3-compatible bucket or a second volume | CronJob `<release>-feedback-backup`, a Secret or a PersistentVolumeClaim for the target |
| Ingress | `https://<host>/` for the site, `/api/feedback` and `/admin` for the service (its access log is off: thread links carry a token) | Ingresses `<release>-web` and `<release>-feedback` |
| Server lab (optional) | lesson machines in learners' spaces on this cluster: [deploy/server-lab](../server-lab/README.md), as a dependency | everything that chart creates; the site mounts its `server-lab.json` by itself |

The images are built for linux/amd64 and linux/arm64. The chart's version and the images' version are the platform's version (`appVersion`), and a release tag `v<version>` publishes all of them together.

## Install

You need Kubernetes 1.27 or newer with an ingress controller and a default StorageClass (or `feedback.persistence.storageClass`), and Helm 3.8 or newer.

```sh
helm install academy oci://ghcr.io/damn-academy/charts/damn-academy \
  -n academy --create-namespace \
  --set host=academy.example.com \
  --set ingress.className=nginx \
  --set ingress.tlsSecret=academy-tls \
  --set-json 'ingress.annotations={"cert-manager.io/cluster-issuer":"letsencrypt"}'
```

Open `https://academy.example.com/`. The review page of learners' reports is `https://academy.example.com/admin`: sign in as the user `token` with the admin token, which the chart generated and keeps across upgrades:

```sh
kubectl -n academy get secret academy-feedback -o jsonpath='{.data.ADMIN_TOKEN}' | base64 -d
```

Without an ingress controller, set `ingress.enabled=false` and open the site with `kubectl -n academy port-forward svc/academy-web 8080:80`.

### Settings that matter most

| Value | Default | Meaning |
|---|---|---|
| `host` | (required) | the address learners open |
| `ingress.className`, `ingress.tlsSecret`, `ingress.annotations` | empty | the ingress class, the TLS Secret and annotations such as cert-manager's issuer |
| `web.replicas` | 2 | site replicas |
| `web.updateCheck` | `true` | whether the page tells learners a newer release is out (see [Updates](#updates)) |
| `feedback.enabled` | `true` | the feedback service; off: reports stay in learners' browsers |
| `feedback.adminToken`, `feedback.existingSecret` | generated | the admin token, or a Secret of yours with `ADMIN_TOKEN` and any other variables of the service |
| `feedback.env` | empty | notifications and forwarding: `TELEGRAM_BOT_TOKEN`, `GITHUB_REPO`, `SMTP_ADDR` and others ([service/feedback](../../service/feedback/README.md)); secrets belong in `feedback.existingSecret` |
| `feedback.persistence.size`, `.storageClass`, `.existingClaim` | 1Gi | the database volume; it is kept when the release is uninstalled |
| `feedback.backup.*` | off | see [Backups](#backups) |
| `server-lab.enabled` and `server-lab.*` | off | the server lab, with the values of [deploy/server-lab](../server-lab/README.md) under this key |

The page reads `site-config.json`, rendered from these values, every time it starts, so changing them needs no new image: `helm upgrade --reset-then-reuse-values --set …` rolls the site.

### The server lab on the same cluster

```sh
helm upgrade academy oci://ghcr.io/damn-academy/charts/damn-academy -n academy --reset-then-reuse-values \
  --set server-lab.enabled=true \
  --set 'server-lab.courseOrigins={https://academy.example.com}' \
  --set server-lab.site.url=https://lab.academy.example.com \
  --set server-lab.ingress.enabled=true --set server-lab.ingress.host=lab.academy.example.com \
  --set server-lab.ingress.tlsSecret=lab-tls
```

The lab needs its own host name, because its terminals are WebSockets with their own sign-in. Its other settings (SSO, invitations, KubeVirt, kuberoot, registered servers) are described in [deploy/server-lab/README.md](../server-lab/README.md); here they go under the `server-lab:` key.

## Updates

Every kind of installation updates with one command.

| Installation | Command | What happens |
|---|---|---|
| Kubernetes (this chart) | `helm upgrade academy oci://ghcr.io/damn-academy/charts/damn-academy -n academy --reset-then-reuse-values` | new images roll out; the feedback service migrates its database on start; progress stays in browsers |
| A learner's laptop | `dtlab self-update` | dtlab downloads the newest release's binary, checks its SHA-256, replaces itself and updates the installed courses |
| Company servers lent to the lab | nothing | after the upgrade each `server-lab-agent` reconnects, sees that the gateway carries a different agent, replaces itself and restarts; an agent set up from release 0.3.0 cannot do this yet, so replace it once by hand (see below) |
| A closed network | `python3 mirror.py registry.corp.example/academy`, then `helm upgrade … -f values-mirror.yaml` | the new images and chart are copied into the company registry first |

**Agents from release 0.3.0.** The agent learned to update itself after release 0.3.0, so an agent downloaded from its gateway keeps working after the upgrade but stays the old program. Replace it once on each server, as root: `curl -fo /usr/local/bin/server-lab-agent.new https://lab.example.com/agent/download/amd64` (`arm64` on ARM servers), then `mv` it over the agent's file and restart the agent's service. From then on it updates itself.

`--reset-then-reuse-values` (Helm 3.14 or newer) keeps your settings and takes everything else from the new chart. Plain `--reuse-values` also reuses the old chart's defaults, so the server lab would stay on its old images while Helm reports a successful upgrade.

**The page.** A release image serves `version.json` with its version. Once a day the page compares it with the newest platform release on GitHub and, when a newer one is out, says so in the footer with a link to the release notes. damn.academy itself serves no `version.json` and never asks. Without a network nothing is shown. `web.updateCheck=false` turns the check off, and on a closed network `web.updateCheck=https://files.corp.example/academy/latest.json` makes the page ask that address instead; the file is `{"version": "1.2.3", "url": "<release notes>"}` or a copy of GitHub's releases API answer.

**The feedback database.** The service keeps a schema version in the table `schema_migrations` and applies the migrations it carries on start, forward only, each in a transaction (`service/feedback/migrate.go`). Before migrating a SQLite database that holds data it writes a copy next to it, `feedback.sqlite.before-v<N>`. A database written by a newer version is refused instead of used, so `helm rollback` across a migration stops the old pod with a clear message in its log; restore the copy or move forward instead. The Deployment uses the Recreate strategy, so the old pod has stopped before the new one migrates.

**Learners' progress** lives in each learner's browser (IndexedDB and localStorage). Releases keep its storage names and format; `web/tests/storage-compat.test.ts` fails when a change would lose it, and replays a progress file written by the first platform release.

## Backups

The production database of damn.academy was lost once when nodes were replaced, so turn backups on. The CronJob asks the running service for a consistent copy (`/admin/backup`, made with SQLite's `VACUUM INTO`), checks that it opens and passes SQLite's integrity check, stores it as `feedback-<time>.sqlite` and removes the copies beyond `feedback.backup.keep`.

To an S3-compatible bucket (AWS S3, MinIO, Ceph, SeaweedFS, cloud object stores; path-style addressing):

```sh
kubectl -n academy create secret generic academy-backup-s3 \
  --from-literal=AWS_ACCESS_KEY_ID=… --from-literal=AWS_SECRET_ACCESS_KEY=…
helm upgrade academy oci://ghcr.io/damn-academy/charts/damn-academy -n academy --reset-then-reuse-values \
  --set feedback.backup.enabled=true \
  --set feedback.backup.s3.bucket=academy-backups \
  --set feedback.backup.s3.endpoint=https://minio.example.com \
  --set feedback.backup.s3.existingSecret=academy-backup-s3 \
  --set feedback.backup.restoreWhenEmpty=true
```

Without `s3.bucket` the copies go to a second volume, `<release>-feedback-backup`; put it on storage that survives losing the nodes (`feedback.backup.volume.storageClass`). Run a backup now with `kubectl -n academy create job --from=cronjob/academy-feedback-backup backup-now`.

**Restore.** With `feedback.backup.restoreWhenEmpty=true`, a feedback pod that starts on an empty volume (a new cluster, a lost volume) first restores the newest copy from the backup target; a volume that already has a database is left alone. To restore a particular copy over a live database, stop the service and restore with `--force`, which keeps the old file aside as `feedback.sqlite.replaced-<time>`:

```sh
kubectl -n academy scale deploy/academy-feedback --replicas=0
kubectl -n academy run restore --rm -it --restart=Never --image=ghcr.io/damn-academy/feedback:<version> \
  --overrides='{"spec":{"securityContext":{"runAsUser":65532,"fsGroup":65532},"containers":[{"name":"restore","image":"ghcr.io/damn-academy/feedback:<version>","args":["restore","--force","--from","/backup/feedback-20261130T032300Z.sqlite","--to","/data/feedback.sqlite"],"volumeMounts":[{"name":"data","mountPath":"/data"},{"name":"backup","mountPath":"/backup"}]}],"volumes":[{"name":"data","persistentVolumeClaim":{"claimName":"academy-feedback"}},{"name":"backup","persistentVolumeClaim":{"claimName":"academy-feedback-backup"}}]}}'
kubectl -n academy scale deploy/academy-feedback --replicas=1
```

With S3, `--from s3://bucket/prefix/feedback-….sqlite` and the variables `S3_ENDPOINT`, `S3_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` do the same; `--from` with a directory or a prefix takes the newest copy there.

## Without internet

`mirror.py` copies every image the chart and its dependencies name, and the chart itself, into your registry, and writes `values-mirror.yaml` that points the chart at the copies. The list of images is not kept in the script: it reads the `values.yaml` files, so it always matches the chart. It needs Python 3, Helm, and crane or skopeo logged in to your registry, on a machine that reaches both ghcr.io and the registry:

```sh
helm pull oci://ghcr.io/damn-academy/charts/damn-academy --version 0.4.0 --untar
python3 damn-academy/scripts/mirror.py registry.corp.example/academy --chart damn-academy
helm install academy oci://registry.corp.example/academy/charts/damn-academy --version 0.4.0 \
  -n academy --create-namespace -f values-mirror.yaml --set host=academy.corp.example \
  --set web.updateCheck=false
```

`--list` prints the images, `--dry-run` prints what would be copied, `--exclude` skips images you do not need (for example `--exclude ubuntu` without KubeVirt). For an update, run the same with the new version and `helm upgrade … -f values-mirror.yaml`. For dtlab on learners' laptops, put the release's files (`dtlab-*`, `SHA256SUMS`, `release.json`, `catalog.json`, the course packages) on an internal web server or share and set `DTLAB_RELEASE_URL` to it: `dtlab self-update` and `dtlab course update` then use it.

## Releases

The platform has one semver version. A tag `v<version>` on a commit whose `deploy/damn-academy/Chart.yaml` carries that `version` and `appVersion` runs `.github/workflows/release.yml`:

1. it builds the course (`deploy/release/build-site.sh`) and the images `site` and `feedback` for amd64 and arm64 with crane (`deploy/release/images.sh`), and pushes them to `ghcr.io/damn-academy`;
2. it packs the course packages (`lab/release-courses.sh`) and dtlab with its installers (`lab/release.sh`, version from `lab/VERSION`);
3. it pushes the chart to `oci://ghcr.io/damn-academy/charts`;
4. it creates the GitHub release with dtlab, the course packages, `mirror.py`, `release.json` (the versions of everything in the release) and `SHA256SUMS` (`deploy/release/assemble.sh`).

The site image includes the kube-wasm node and the node's image registry, which are not in git: `deploy/kube-node.ref` and `deploy/kube-registry.ref` name them by digest, and `deploy/release/publish-layers.sh` copies them to `ghcr.io/damn-academy/site-node` and `site-registry` whenever those files change. damn.academy itself is deployed from `main` by `deploy/deploy.sh`, independently of releases.

## Tests

CI (`.github/workflows/checks.yml`) runs `helm lint` and `helm template` on this chart with the default values, with backups to a volume and to S3, and with the server lab, and checks that `scripts/mirror.py --list` finds every image. `go test ./...` in `service/feedback` covers the migrations (a new database, a database of an older build, a partial upgrade, a database from a newer build) and backup and restore; `npm test` in `web` covers the update notice, `site-config.json` and the storage contract.

## License

Apache License 2.0, see [LICENSE](../../LICENSE).
