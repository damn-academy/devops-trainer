# Lab c1.own-tenant «Свой тенант» / “Your own tenant” (draft, phase 1)

Lesson: `cozystack-app-teams.lab-own-tenant` (module 1). Phase 2 turns this draft into `c1/labs/own-tenant.ts` against the engine's facts and removes the id from `PENDING_C1_LABS` in `web/tests/cozystack-c1-m1.test.ts`.

Sources of every fact below: goldens/1.8.0 transcripts 02 (tenant academy), 04 (tenantsecrets), 08 (quota refusals), 09 (access matrix); the tenant chart `packages/apps/tenant/templates/quota.yaml`; presets from `cozy-lib/_resourcepresets.tpl`.

## Identity and prepare

- Identity: `academy-admin` (group `tenant-academy-admin`, level `admin`). The identity list keeps `academy-view` and `academy-super-admin` for comparison, but no goal needs them.
- `prepare` (idempotent, keeps what earlier labs made):
  - tenant `academy` in `tenant-root` with `resourceQuotas: {cpu: "8", memory: 16Gi, storage: 60Gi}`;
  - child tenant `teama` in `tenant-academy` with `resourceQuotas: {cpu: "2", memory: 4Gi}` (transcript 08), so that academy has `tenant-quota-allocated` with `limits.cpu: …/6`;
  - Postgres `orders` in `tenant-academy`: `replicas: 2`, `size: 2Gi`, `resourcesPreset: t1.micro`, users `web` and `report`, database `orders` with roles (admin `web`, readonly `report`), Ready; this puts `limits.cpu: 1/6` in use and gives the tenantsecret `postgres-orders.tenant-ca`;
  - no Postgres `reports`.
- Expected starting quota (engine computes it): `tenant-quota-allocated` `limits.cpu: 1/6`, so 5 CPUs of limits are left for academy's own pods.
- Files in the home folder: `postgres-reports.yaml` (blank below), `tenant-sandbox.yaml` (a child tenant `sandbox` with `cpu: "1"`, `memory: 1Gi`, complete).

### Blank `postgres-reports.yaml`

```yaml
# RU comment: База отчётов. Впишите число экземпляров и размер экземпляра.
# EN comment: The reports database. Fill in the number of instances and the instance size.
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas:            # 1
  size: 2Gi
  resourcesPreset:     # t1.xlarge in step 4, then a size that fits
```

## Parts

### 1. Квота тенанта / The tenant's quota (0–8 min)

RU. Команде нужно знать, сколько ещё можно заказать, до того как заказ упрётся в квоту. Выведите квоты тенанта командой `kubectl get resourcequota -n tenant-academy`. Строк две: `tenant-quota` — вся квота academy, `tenant-quota-allocated` — квота без того, что выдано дочернему тенанту teama. Найдите в меньшей из них, сколько лимитов процессора ещё свободно для новых подов academy.

EN. A team needs to know how much more it can order before an order hits the quota. List the tenant's quotas with `kubectl get resourcequota -n tenant-academy`. There are two lines: `tenant-quota` is all of academy's quota, `tenant-quota-allocated` is the quota without what was given to the child tenant teama. In the smaller one, find how much CPU limit is still free for new pods of academy.

Goal `quota-read`: «Вывести квоты тенанта academy» / “List the quotas of tenant academy”. Fact: a typed command whose line matches `kubectl get resourcequota` (or `quota`, `describe resourcequota`) in `tenant-academy`, exit 0, run as `academy-admin`.

Goal `quota-left` (a question goal, answered in the steps panel): «Сколько процессора свободно для новых подов academy?» / “How much CPU is free for academy's new pods?”. Options: `5` (right: 6 − 1), `7` (the `tenant-quota` remainder, wrong: teama's 2 CPUs are not academy's), `500m` (the requests remainder, wrong). Fact: the answer, checked only after `quota-read`.

### 2. Чего команде нельзя / What the team may not do (8–15 min)

RU. Попробуйте две вещи, которые в своём кластере вы делали бы не задумываясь. Создайте дочерний тенант из готового файла: `kubectl apply -f tenant-sandbox.yaml`. Потом попробуйте прочитать секреты пространства имён: `kubectl get secrets -n tenant-academy`. Обе команды получат Forbidden: создавать тенанты может только `super-admin`, а объекты Secret не читает никто из тенанта.

EN. Try two things you would do without thinking in your own cluster. Create a child tenant from the ready file: `kubectl apply -f tenant-sandbox.yaml`. Then try to read the namespace's secrets: `kubectl get secrets -n tenant-academy`. Both commands get Forbidden: only `super-admin` may create tenants, and nobody in the tenant reads Secret objects.

Goal `no-tenant`: «Получить отказ при создании дочернего тенанта» / “Get refused when creating a child tenant”. Fact: a typed `kubectl apply|create` of a Tenant in `tenant-academy` as `academy-admin`, exit ≠ 0, output contains `Forbidden` (the RBAC message of the in-tab cozystack-api); and `c.tenants` has no `sandbox`.

Goal `no-secret`: «Получить отказ при чтении Secret» / “Get refused when reading a Secret”. Fact: a typed `kubectl get secret(s)` in `tenant-academy` as `academy-admin`, exit ≠ 0, output contains `Forbidden`.

### 3. Секреты тенанта / The tenant's secrets (15–20 min)

RU. Секреты, которые тенанту положено видеть, отдаёт ресурс `tenantsecrets`. Выведите их список и найдите среди них kubeconfig тенанта и сертификат базы `orders`.

EN. The secrets the tenant is meant to see are served by the `tenantsecrets` resource. List them and find the tenant kubeconfig and the certificate of the database `orders` among them.

Goal `tenantsecrets`: «Найти секреты тенанта через tenantsecrets» / “Find the tenant's secrets through tenantsecrets”. Fact: a typed `kubectl get tenantsecrets…` in `tenant-academy` as `academy-admin`, exit 0, output lists `kubeconfig-tenant-academy` and `postgres-orders.tenant-ca` (transcript 04 lines).

### 4. Заказ больше квоты / An order larger than the quota (20–30 min)

RU. Откройте заготовку `postgres-reports.yaml` и впишите один экземпляр размера `t1.xlarge`: такому экземпляру нужно 8 процессоров, а свободно 5. Закажите базу и убедитесь, что объект `reports` создан. Затем найдите, почему у него нет подов: посмотрите на объект Cluster и на события пространства имён.

EN. Open the draft `postgres-reports.yaml` and fill in one instance of size `t1.xlarge`: such an instance needs 8 CPUs, while 5 are free. Order the database and make sure the object `reports` is created. Then find why it has no pods: look at the Cluster object and at the namespace's events.

Goal `big-accepted`: «База reports больше квоты принята API» / “The database reports, larger than the quota, is accepted by the API”. Fact: `c.apps` has Postgres `reports` in `tenant-academy` with `spec.resourcesPreset` of a preset whose CPU is above the free 5 (or `spec.resources.cpu` above it), created by `academy-admin`; at that moment `c.pods` has no running pod `postgres-reports-*`.

Goal `big-event`: «Найти событие exceeded quota» / “Find the exceeded quota event”. Fact: a typed `kubectl get events` (or `describe` of the job, Cluster or namespace) in `tenant-academy` whose output contains `exceeded quota: tenant-quota-allocated` for a pod `postgres-reports-1-initdb-…`. The engine writes the event in the words of transcript 08, naming only the exceeded resources.

### 5. Вернуть заказ в квоту / Bring the order back within the quota (30–35 min)

RU. Цель без готовой команды: сделайте так, чтобы база `reports` стала Ready и WorkloadsReady, не удаляя её и не трогая квоту тенанта.

EN. A goal with no ready command: make the database `reports` Ready and WorkloadsReady without deleting it and without touching the tenant's quota.

Goal `fixed`: «База reports в квоте и готова» / “The database reports fits the quota and is ready”. Fact: Postgres `reports` in `tenant-academy` with `ready.status === 'True'` and `workloadsReady.status === 'True'`; the app was not deleted and created again since step 4 (same uid, or no delete request in `c.console.requests`/`typed`); the tenant's `quotas` are unchanged; the preset's CPU × replicas fits in 5. Hint (shown only after a failed try): «Квота пропускает экземпляр, если его лимит процессора не больше свободного остатка» / “The quota lets an instance in if its CPU limit is no more than what is free”.

## Engine needs (for phase 2)

- `exceeded quota` events for job pods `postgres-<name>-1-initdb-<suffix>` in the words of transcript 08, with `tenant-quota-allocated` named when the tenant has children.
- An application whose spec changes while its install is still waiting must reach a working Cluster with the new values (real Flux behaviour on a pending install: the next reconcile upgrades; the engine may model it as an immediate upgrade).
- RBAC answers for `academy-admin`: Forbidden on `create tenants.apps.cozystack.io` and on `get secrets`, allowed on `get tenantsecrets`.
