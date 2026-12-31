# C1 backup and restore contract

The emulator reads the actual Cozystack 1.8.0 `Postgres.spec.backup` and
`spec.bootstrap` values from the application's HelmRelease. It creates the
chart's `postgresql.cnpg.io/v1` ScheduledBackup, `barmancloud.cnpg.io/v1`
ObjectStore, credential Secret and Cluster plugin/recovery configuration.
The bundle includes the release's CNPG Backup/ScheduledBackup, Barman
ObjectStore, the CNPG and Velero backup strategies, and Velero
Backup/Restore/BackupStorageLocation CRDs (their descriptions stripped, like
every CRD in the bundle). Rebuild it with:

```sh
nice -n 10 node tools/cozy-wasm/bundle.mjs \
  --cozystack /w/cozy-wasm/cozystack --out /w/e3/cozy-wasm/out
```

Copy the resulting `cozystack-bundle.json` into the published platform
alongside the current binaries. This feature does not change cozy.wasm.
The platform snapshot version/hash changes with that bundle.

## Bucket setup

The object store learns a bucket's keys in one of two ways. E1's Bucket
emulator writes them only into the BucketAccess Secret (the COSI
`BucketInfo` JSON, `spec.bucketName` and `spec.secretS3.accessKeyID` /
`accessSecretKey`); when a backup first touches a bucket whose keys the store
does not know, the backup controller reads them from that Secret. Tests
without the Bucket emulator record them directly:

```ts
s3store.ensureBucket('tenant-backups');
s3store.setCredentials('tenant-backups', 'access', 'secret');
```

The backup controller checks the keys a backup is configured with against
these. It fails a CNPG Backup with `phase: failed` and a botocore-shaped
`NoSuchBucket`, `InvalidAccessKeyId` or `SignatureDoesNotMatch` error.
Keys are stored in their own StatePart, never in facts or archive metadata.

## A lesson's Postgres path

The following fields can be used when ordering `Postgres/orders` in the
learner's tenant:

```yaml
spec:
  replicas: 1
  size: 1Gi
  backup:
    enabled: true
    schedule: "0 2 * * *"
    destinationPath: s3://tenant-backups/orders/
    endpointURL: https://seaweedfs-s3.tenant-root.svc
    s3AccessKey: access
    s3SecretKey: secret
    retentionPolicy: 30d
```

Alternatively use `backup.s3CredentialsSecret.name` with the Secret's
`AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` data keys; the optional
`accessKeyIDKey` and `secretAccessKeyKey` choose other keys. The chart's
five-field schedule becomes the six-field CNPG `0 0 2 * * *`. A lesson can
trigger an immediate backup explicitly without waiting for a cron boundary:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Backup
metadata:
  name: orders-copy
  namespace: tenant-academy
spec:
  cluster:
    name: postgres-orders
  method: plugin
  pluginConfiguration:
    name: barman-cloud.cloudnative-pg.io
```

`kubectl get backups.postgresql.cnpg.io -n tenant-academy` reaches the real
CNPG lowercase `completed` phase. The bucket contains
`orders/postgres-orders/base/<backupId>/data.tar.gz`, `backup.info` and
`orders/postgres-orders/wals/<16 hex>/<24 hex>.gz`. `status.backupId` is the
base-backup identifier. `backup.enabled: true` with an empty schedule enables
archiving without creating a ScheduledBackup. `backup.useSystemBucket: true`
is driven by a BackupClass, as in the real chart.

For a new `Postgres/orders-restored`, reuse the bucket credentials and set:

```yaml
spec:
  bootstrap:
    enabled: true
    oldName: postgres-orders
    backupID: "<status.backupId>"
```

Without `bootstrap.recoveryTime` CloudNativePG has no recovery target: it
restores the base backup and replays the archived WAL to its end, so the new
database has the source's rows as the archive last saw them, including
changes made after the backup. `bootstrap.recoveryTime` is an RFC3339
point-in-time target; a time before a change restores the rows as they were
then. The tab restores the last committed checkpoint at or
before it, including actual values produced by `random()` and other volatile
expressions. The PGlite backend's transaction state and WAL position determine when a
committed change needs archiving, including writes inside SELECT functions
and EXPLAIN ANALYZE. Open transactions do not expose uncommitted checkpoint
rows. A CNPG Backup waits until the current SQL transaction ends before
taking its physical base snapshot.

Base payloads use PGlite `dumpDataDir('gzip')`/`loadDataDir`. WAL objects
contain gzip-compressed differences between physical data-directory archives
in 4 KiB blocks, not binary Barman/PostgreSQL WAL. Unchanged blocks are not
repeated on every commit; the full recovery chain remains available. The
current raw archive cache is released when the database is parked. The object names and API states reproduce the platform;
the portable payload is specific to the in-tab database engine. These blobs
cannot be restored into a real CloudNativePG server. The requested recovery bucket and server prefix must match the selected
archive; valid keys for a different empty bucket cannot restore data. CNPG
keeps the target NotReady until recovery succeeds. SHA-256 over actual
user-table contents verifies a restored database before `dataMatched: true`.
The Barman recovery-window retention keeps the base immediately before the
cutoff, newer bases and the checkpoints they require.

## BackupClass and jobs

`cozy-default` reproduces golden `11-backup.txt`. Without the system bucket's
Secret, a BackupJob has no phase and reports:

```text
Ready=False
Reason: CredentialsProjectionPending
Message: source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found
```

For a working tenant-bucket path, `lab.prepare` (as platform administrator)
or the test fixture configures a cluster-scoped
CNPG strategy and BackupClass. On a real platform this is an operator task;
a tenant does not acquire permission to configure cluster-scoped strategies.

```yaml
apiVersion: strategy.backups.cozystack.io/v1alpha1
kind: CNPG
metadata:
  name: tenant-cnpg
spec:
  template:
    barmanObjectStore:
      destinationPath: s3://tenant-backups/orders/
      endpointURL: https://seaweedfs-s3.tenant-root.svc
      s3Credentials:
        secretRef:
          name: postgres-orders-s3-creds
---
apiVersion: backups.cozystack.io/v1alpha1
kind: BackupClass
metadata:
  name: tenant-backups
spec:
  strategies:
    - application:
        kind: Postgres
      strategyRef:
        apiGroup: strategy.backups.cozystack.io
        kind: CNPG
        name: tenant-cnpg
```

Tenant commands operate on these resources:

```yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-copy
  namespace: tenant-academy
spec:
  applicationRef:
    kind: Postgres
    name: orders
  backupClassName: tenant-backups
---
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-restore
  namespace: tenant-academy
spec:
  backupRef:
    name: orders-copy
  targetApplicationRef:
    kind: Postgres
    name: orders-restored
```

The BackupJob goes through `Running` to `Succeeded`; its `backupRef` refers
to a `backups.cozystack.io/Backup` with phase `Ready`. A BackupClass without
a strategy for the application's kind fails the BackupJob with `BackupClass
"<class>" does not bind a strategy for Kind "<kind>"; see …` and Ready=False
reason `BackupFailed` (backupclass_resolver.go). The target application of
a RestoreJob must exist: it is ordered first as an empty app with the
source's values, and a missing one fails the job at once with `target
Postgres application not found: <ns>/<name> (deploy it before requesting a
copy restore)` and Ready=False reason `RestoreFailed`
(cnpgstrategy_controller.go:1913, golden 03). The RestoreJob reaches
`Succeeded` after the target Cluster becomes healthy.

Every Backup carries the finalizer `backups.cozystack.io/cleanup`
(backup_controller.go). Deleting the Backup, which deleting its tenant's
namespace does, deletes the cnpg.io Backup named in its driver metadata, or
the Velero backup and its archive in the bucket; the real controller files a
DeleteBackupRequest for that, which the bundle has no CRD for (golden 12:
no Velero backup of a deleted tenant is left). A Plan uses the same
`applicationRef` and `backupClassName`, plus `schedule: {type: cron,
cron: "* * * * *"}`. It creates owned BackupJobs at schedule boundaries,
named `<plan>-<scheduled time in Unix minutes>` (factory/backupjob.go).
Schedules use UTC, support field ranges, steps, lists, month/weekday names
and standard hourly/daily/weekly/monthly/yearly descriptors. Invalid Plan
schedules are rejected by the same parser rules. The 1.8.0 controller writes
space-containing Error-condition reasons that its own CRD forbids; reproducing
that path logs an API validation error. An invalid Plan does not stop other
backup reconciliations. Time-zone prefixes and
`@every` duration schedules are not implemented.

## VM strategy and extension contract

`velero.ts` reproduces the Velero strategy of Cozystack 1.8.0
(`internal/backupcontroller/velerostrategy_controller.go`) and the part of
Velero 1.18.4 it drives. Once the system bucket is ready, the default
strategies `cozy-default-velero-vminstance` and `cozy-default-velero-vmdisk`
and the BackupStorageLocation `cozy-velero/cozy-default` (bucket prefix
`velero`) appear as the backupstrategy-controller chart renders them.

A BackupJob of a VMInstance or VMDisk gets `startedAt`, then the controller
creates a Velero Backup with `generateName: <namespace>.<job>-`, the labels
`backups.cozystack.io/owned-by.BackupJobName/Namespace`, the strategy's
templated spec, extra `orLabelSelectors` for a VMInstance's disks and the
annotation `backups.cozystack.io/underlying-resources` (disks, and the OVN
address of the launcher pod). The Normal event `VeleroBackupCreated` says
`Created Velero Backup cozy-velero/<namespace>.<job>-` (the controller prints
the generateName). The job turns `Running`; when Velero reports `Completed`,
the controller creates the Backup `<job>` with `driverMetadata`
`velero.io/backup-name` and `velero.io/backup-namespace`, the artifact
`velero://cozy-velero/<velero backup>` and the underlying resources, and the
job turns `Succeeded`. Failures use the controller's messages: a missing
application, `Velero Backup failed with phase …`, `StrategyNotReady`.

The emulated Velero server validates the BackupStorageLocation (Available
when its bucket exists), collects the label-selected objects and the
additional items (a VirtualMachine brings its DataVolumes and PVCs), and
writes a gzip tar to `<prefix>/backups/<name>/<name>.tar.gz` with
`resources/<group-resource>/namespaces/<ns>/<name>.json`. A restore reads that
archive back: a damaged object ends the Velero Restore `PartiallyFailed`.

A RestoreJob carries the finalizer `backups.cozystack.io/cleanup`. Without
`options.targetNamespace` it restores in place: condition `PreparationStarted`,
the HelmReleases `vm-instance-<name>` and `vm-disk-<disk>` suspended, the
VirtualMachine set to `runStrategy: Halted`, each disk's PV switched to
`Retain` and its claim kept as `<claim>-orig-<first 4 hex of sha256(job
name)>`, the DataVolumes deleted, then a Velero Restore
(`existingResourcePolicy: update`) that recreates the claims and returns the
HelmReleases to their backed-up spec, which resumes them; Flux recreates the
DataVolume and CDI adopts the restored claim. Every step is a
`PrepareForRestore` event with the controller's text. With
`options.targetNamespace` it restores a copy through `namespaceMapping` into a
namespace that exists and carries `tenant.cozystack.io/<source namespace>`
(a child tenant), and refuses an existing target application unless
`failIfTargetExists: false`. A new application name in the same namespace is
refused with the controller's message, as are a VMDisk in use by a running
VM and an `-orig-` claim that another RestoreJob made. A failure after
preparation names the suspended HelmReleases and kept claims it left.

The base CirrOS console has no writable guest block storage, so a restored
claim is a new claim and no disk bytes are invented. A guest engine providing
writable files or disks registers `registerVMBackupData({save, load,
matches})` from `backups.ts`; its state travels with the Velero backup and is
loaded into the restored machine.

## Facts and persistence

The `backups` collector contributes:

```ts
backups: { kind: string; namespace: string; name: string; app: string;
  phase: string; bucket: string; prefix: string }[];
restores: { source: string; target: string; dataMatched: boolean; at?: number }[];
```

Kinds distinguish `Backup.postgresql.cnpg.io` and
`Backup.backups.cozystack.io`. Sources/targets for Postgres use
`<namespace>/postgres-<name>`. VM sources and targets are `<namespace>/<application>`; a copy names the target tenant's namespace.
An explicit `\q` rolls back an open transaction, compresses the data directory
and closes that PGlite instance; reconnect restores it lazily. SQL table facts
remain available while the database is parked.

PGlite, S3 payloads/keys, backup indexes, archive sequence counters, schedules,
restore provenance and completed bootstrap markers register StateParts.
Platform snapshot capture and backup/database mutations share a barrier;
checkpoint capture saves PGlite first, then clones synchronous object stores.

No Russian UI strings are added by the backup implementation. Kubernetes,
CNPG, Barman and Velero output remains English in either UI language.
