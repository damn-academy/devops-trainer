# Lab c1.change-app «Изменить работающее приложение» / “Change a running application” (draft, phase 1)

Lesson: `cozystack-app-teams.lab-change-app` (module 2). Phase 2 turns this draft into `c1/labs/change-app.ts` against the engine's facts and removes the id from `PENDING_C1_LABS` in `web/tests/cozystack-c1-m2.test.ts`.

Sources: goldens/1.8.0 transcript 10 (patch, `Running 'upgrade' action`, rolling pods), transcript 03 (services `-rw`, `-ro`, `-r`, PVC names), CloudNativePG docs on rolling updates (replicas first, then the primary; `primaryUpdateMethod: restart` by default) and storage (in-place PVC expansion, `resizeInUseVolumes: true` by default), the CloudNativePG webhook text `can't shrink existing storage from <old> to <new>` (as `engine/cozystack-kw/helm-render.ts` already renders it).

## Identity and prepare

- Identity: `academy-admin` (level `admin`).
- `prepare` (idempotent, keeps what earlier labs made):
  - tenant `academy` with `cpu: "8"`, `memory: 16Gi`, `storage: 60Gi`; child `teama` with `cpu: "2"`, `memory: 4Gi` (so `tenant-quota-allocated` has `limits.cpu: …/6`);
  - Postgres `orders` in `tenant-academy`: `replicas: 2`, `size: 2Gi`, `resourcesPreset: t1.micro`, users `web` (minted) and `report`, database `orders` (admin `web`, readonly `report`), Ready; a table `orders(id serial primary key, item text, at timestamptz default now())` with 3 rows;
  - if Postgres `reports` from lab c1.own-tenant exists, keep it (its CPU is within the quota in either case: 5 CPUs free before it; the step texts below assume up to 2 CPUs of it).
- Files in the home folder: `orders-change.yaml` (blank below); the password of `web` is in the environment variable `PGPASSWORD` of the terminal (the engine mints it in `prepare`).
- The terminal command `writer` (engine-provided): `writer postgres-orders-rw orders` runs `INSERT INTO orders(item) VALUES ('tick')` once a second as `web` and prints one line per try, `ok <n>` or the client error (`connection refused`, `the database system is shutting down`). It runs in the background of the terminal until `writer stop`.

### Blank `orders-change.yaml`

```yaml
# RU: База заказов. Впишите больший размер экземпляра и новый размер тома.
# EN: The orders database. Fill in a larger instance size and the new volume size.
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size:               # 4Gi
  resourcesPreset:    # t1.small
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin: [web]
        readonly: [report]
```

## Parts

### 1. Запись идёт / Writes are running (0–5 min)

RU. Команде нужно видеть, отвечает ли база во время правки, поэтому сначала запустите проверку, которая пишет в неё каждую секунду: `writer postgres-orders-rw orders`. Убедитесь, что она печатает `ok` с растущим номером, и оставьте её работать.

EN. The team needs to see whether the database answers during the change, so first start a check that writes to it every second: `writer postgres-orders-rw orders`. Make sure it prints `ok` with a growing number, and leave it running.

Goal `writer-on`: «Запись в базу идёт каждую секунду» / “Writes to the database run every second”. Fact: `c.clients` has a running writer on Postgres `orders` through `-rw` with at least 3 `ok` results.

### 2. Больше процессора и места / More CPU and space (5–20 min)

RU. Откройте `orders-change.yaml`, впишите размер экземпляра `t1.small` и том `4Gi`, примените файл и следите за подами базы: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -w`. Отметьте, в каком порядке пересоздаются поды и какой из них основной (`kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, столбец PRIMARY). Дождитесь, пока приложение снова станет Ready.

EN. Open `orders-change.yaml`, fill in the instance size `t1.small` and the volume `4Gi`, apply the file and watch the database pods: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -w`. Note the order in which the pods are recreated and which one is the primary (`kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, the PRIMARY column). Wait until the application is Ready again.

Goal `changed`: «База orders на t1.small с томом 4Gi и готова» / “The database orders on t1.small with a 4Gi volume, ready”. Fact: `c.apps` Postgres `orders` `spec.resourcesPreset === 't1.small'`, `spec.size === '4Gi'`, Ready True and WorkloadsReady True; both pods `postgres-orders-1`, `-2` have `limits.cpu=1`; both PVCs have capacity `4Gi`; the pods were recreated (new uid) one at a time: at no moment were both instance pods missing (engine records the pod timeline).

Goal `rolled-order` (a question goal in the steps panel): «Какой экземпляр пересоздан последним?» / “Which instance was recreated last?”. Options: the primary (right), the replica, both at once. Fact: the answer matches the engine's timeline (the primary pod is replaced last).

### 3. Сколько записей прошло / How many writes went through (20–25 min)

RU. Остановите проверку командой `writer stop` и посмотрите, сколько ошибок она напечатала. Затем посчитайте строки в таблице: `psql -h postgres-orders-rw -U web orders -c 'select count(*) from orders'`. Сравните число строк с числом строк `ok`.

EN. Stop the check with `writer stop` and see how many errors it printed. Then count the rows in the table: `psql -h postgres-orders-rw -U web orders -c 'select count(*) from orders'`. Compare the row count with the number of `ok` lines.

Goal `counted`: «Посчитать строки после обновления» / “Count the rows after the upgrade”. Fact: a typed `psql … select count(*) from orders` as `web` through `-rw`, exit 0, after `changed`; the count equals 3 + the writer's `ok` count (no acknowledged write is lost: the primary restart in place keeps committed rows).

### 4. Том нельзя уменьшить / A volume cannot shrink (25–35 min)

RU. Цель без готовой команды: попробуйте уменьшить том базы `orders` до `2Gi` и найдите, кто отклонил эту правку и каким сообщением. Потом верните базу в рабочее состояние.

EN. A goal with no ready command: try to shrink the volume of the database `orders` to `2Gi` and find who refused the change and with what message. Then bring the database back to a working state.

Goal `shrink-refused`: «Найти отказ при уменьшении тома» / “Find the refusal of a volume shrink”. Fact: `c.apps` Postgres `orders` had `spec.size === '2Gi'` at some point after `changed`; the HelmRelease `postgres-orders` got Ready False with a message containing `can't shrink existing storage from 4Gi to 2Gi`; a typed command whose output contains that text (`kubectl get hr`, `describe hr`, `get events`, or the conditions of the application) as `academy-admin`.

Goal `restored`: «База снова Ready с томом 4Gi» / “The database is Ready again with a 4Gi volume”. Fact: after `shrink-refused`, Postgres `orders` has `spec.size === '4Gi'` (or larger) and Ready True; the PVCs never went below 4Gi. Hint after a failed try: «Отказ пришёл от проверки объекта Cluster. Чего она ждёт от поля size?» / “The refusal came from the check of the Cluster object. What does it expect of the size field?”.

## Engine needs (for phase 2)

- A writer client on `-rw` with one line per second and the CloudNativePG rolling update: replicas first, then the primary restarted in place (`primaryUpdateMethod: restart`), with a write gap of a few seconds while the primary restarts; no acknowledged write lost.
- In-place PVC growth with no pod restart; the webhook refusal on a smaller `storage.size` in the HelmRelease condition (already in `helm-render.ts`).
- The quota: `t1.small` × 2 plus the preflight and collation repair jobs (1 CPU each) must fit; with `prepare` as above, 5 CPUs are free before `reports`.
