# Lab draft: c1.bucket-exports «Бакет для выгрузок» (module 6)

Lesson: `cozystack-app-teams.lab-bucket`. Phase 2 turns this draft into `labs/bucket-exports.ts`.

## Facts this lab relies on (Cozystack 1.8.0)

- Golden `goldens/1.8.0/transcripts/06-bucket.txt` (recorded as cluster admin): the order of Bucket `artifacts` with user `ci`; `kubectl get buckets.apps.cozystack.io` with READY True / WORKLOADS False; conditions `Ready=True InstallSucceeded`, `Released=True InstallSucceeded`, `WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-artifacts of bucket class tenant-root is not provisioned`; HelmRelease Ready; BucketClaim spec `Bucket Class Name: tenant-root`, `Protocols: s3`, event `Warning FailedCreateBucket … cosi-controller-manager bucketclasses.objectstorage.k8s.io "tenant-root" not found`; `kubectl get bucketclasses` → `No resources found`; WorkloadMonitor `bucket-artifacts bucket s3 … 0 0 0 0 false`; namespace label `namespace.cozystack.io/seaweedfs=tenant-root`; root `spec.seaweedfs` false. Screenshot `07-bucket-artifacts-not-provisioned.png` for the console. The lab reproduces the same with the name `exports`.
- Chart `packages/apps/bucket`: BucketClaim `bucket-<name>` with class `<seaweedfs ns>` (`-<pool>`, `-lock`, `-lock-noretention` variants); per user BucketAccess `bucket-<name>-<user>` with class `<seaweedfs ns>` or `<seaweedfs ns>-readonly`, credentials Secret `bucket-<name>-<user>` (COSI BucketInfo JSON). `packages/system/bucket` (release `bucket-<name>-system`) renders `bucket-<name>-<user>-credentials` with `accessKey`, `secretKey`, `endpoint` (scheme stripped), `bucketName`, label `apps.cozystack.io/user-secret: "true"`, only if the COSI Secret exists at render time; otherwise it is skipped permanently (comment in `user-credentials.yaml`). Hence the re-order step.
- Tenant roles: no `objectstorage.k8s.io` rights, no namespaces; events readable by every level; `tenantsecrets` from `use` up. The Tenant `academy` lives in `tenant-root`: only the platform administrator (identity of C0’s first labs) can set `seaweedfs: true` on it; academy’s super-admin (dana) cannot.
- With `seaweedfs: true` on academy, SeaweedFS is deployed in `tenant-academy`, the namespace label becomes `tenant-academy`, classes `tenant-academy` and `tenant-academy-readonly` appear. The emulator must create them and model the COSI driver (bucket name assigned by the driver, keys).
- S3 refusals: an upload with read-only keys must fail like the real AWS CLI against SeaweedFS: `upload failed: ./orders-2026-12-14.csv to s3://<bucketName>/orders-2026-12-14.csv An error occurred (AccessDenied) when calling the PutObject operation: Access Denied` (check the exact SeaweedFS message before coding). Listing with read-only keys works.

## prepare

`TENANT_ACADEMY` without seaweedfs (and root without seaweedfs, as in the golden), identity `academy-admin`; the identity list includes the platform administrator. File `~/orders-2026-12-14.csv` with a few lines. Draft `~/bucket-exports.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: exports
  namespace: tenant-academy
spec:
  users:
    ___: {}            # the user who uploads exports
    auditor:
      readonly: ___    # this user only reads
```

## Part 1. The first order (0–8 min)

RU. Впишите в заготовку пользователя `uploader` и сделайте `auditor` только читающим, отправьте заказ и посмотрите на бакет в консоли и командой `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`.

EN. Fill in the user `uploader` and make `auditor` read-only, send the order and look at the bucket in the console and with `kubectl get buckets.apps.cozystack.io -n tenant-academy exports`.

Goals:
- `ordered`: Bucket `exports` with users `uploader` (no readonly) and `auditor` (`readonly: true`), by erin. Fact: `apps`.
- `not-ready-seen`: a typed get showed READY True and WORKLOADS False.

## Part 2. Find the cause as the tenant (8–14 min)

RU. Прочитайте условия бакета (`-o jsonpath` по `.status.conditions`, как в модуле 2) и события пространства имён: `kubectl get events -n tenant-academy`. Найдите, какого класса хранилища ждёт заявка и что о нём говорит событие. Попробуйте `kubectl get bucketclaims.objectstorage.k8s.io -n tenant-academy` и прочитайте отказ.

EN. Read the bucket’s conditions (`-o jsonpath` over `.status.conditions`, as in module 2) and the namespace events: `kubectl get events -n tenant-academy`. Find which store class the claim waits for and what the event says about it. Try `kubectl get bucketclaims.objectstorage.k8s.io -n tenant-academy` and read the refusal.

Goals:
- `cause`: the learner printed the conditions (output contains `BucketClaimNotReady`) and the events (output contains `FailedCreateBucket` and `"tenant-root" not found`). Fact: `typed`.
- The `get bucketclaims` attempt must give the real Forbidden text of kube-apiserver for erin.

## Part 3. Get a store (14–20 min)

RU. Объект Tenant тенанта academy лежит в `tenant-root`, и менять его может только администратор платформы. Переключитесь на эту роль, включите тенанту academy `seaweedfs: true` (в консоли или `kubectl patch`) и дождитесь, пока тенант снова станет Ready. Вернитесь к роли erin.

EN. The Tenant object of tenant academy lives in `tenant-root`, and only the platform administrator can change it. Switch to that role, turn on `seaweedfs: true` for tenant academy (in the console or with `kubectl patch`) and wait until the tenant is Ready again. Switch back to erin.

Goals:
- `seaweedfs`: Tenant `academy` has `spec.seaweedfs: true`, changed by the platform administrator; SeaweedFS in `tenant-academy` Ready. Fact: `apps` (Tenant, SeaweedFS).

## Part 4. Order again and take the keys (20–28 min)

RU. Бакет, заказанный до появления хранилища, ключей уже не получит. Удалите его и закажите заново из того же файла, дождитесь Ready и WorkloadsReady. Прочитайте ключи `uploader` из `bucket-exports-uploader-credentials` через `tenantsecrets`: `accessKey`, `secretKey`, `endpoint`, `bucketName`.

EN. The bucket ordered before the store existed will not get its keys. Delete it and order it again from the same file, wait for Ready and WorkloadsReady. Read the keys of `uploader` from `bucket-exports-uploader-credentials` through `tenantsecrets`: `accessKey`, `secretKey`, `endpoint`, `bucketName`.

Goals:
- `reordered`: Bucket `exports` recreated after `seaweedfs` was on; Ready and WorkloadsReady True. Fact: `apps` with creation time after the Tenant change.
- `keys`: typed get of tenantsecret `bucket-exports-uploader-credentials`, exit 0.

## Part 5. Upload and list (28–32 min)

RU. Передайте ключи клиенту: `export AWS_ACCESS_KEY_ID=…`, `export AWS_SECRET_ACCESS_KEY=…`, и загрузите выгрузку: `aws s3 cp ~/orders-2026-12-14.csv s3://<bucketName>/ --endpoint-url https://<endpoint>`. Выведите список: `aws s3 ls s3://<bucketName>/ --endpoint-url https://<endpoint>`.

EN. Give the keys to the client: `export AWS_ACCESS_KEY_ID=…`, `export AWS_SECRET_ACCESS_KEY=…`, and upload the export: `aws s3 cp ~/orders-2026-12-14.csv s3://<bucketName>/ --endpoint-url https://<endpoint>`. List it: `aws s3 ls s3://<bucketName>/ --endpoint-url https://<endpoint>`.

Goals:
- `uploaded`: `clients` fact: object `orders-2026-12-14.csv` in the bucket, written with the keys of `uploader`.
- `listed`: a list call returned the object.
- Using `exports` as the bucket name must fail like the real client (`NoSuchBucket`), which teaches `bucketName`.

## Final goal without a ready command (32–35 min)

RU. Сами, без подсказки команды, проверьте, что аудитор может только читать: возьмите его ключи и попробуйте загрузить в бакет любой файл.

EN. On your own, with no command given, check that the auditor can only read: take its keys and try to upload any file to the bucket.

Goal `readonly-refused`: `clients` fact: a PutObject with the keys of `auditor` (read from `bucket-exports-auditor-credentials`) refused with AccessDenied; a list with the same keys is allowed (optional sub-goal).
