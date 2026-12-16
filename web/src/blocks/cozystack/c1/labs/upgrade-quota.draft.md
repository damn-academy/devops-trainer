# Lab c1.upgrade-quota «Обновление, которое упёрлось в квоту» / “An upgrade that ran into the quota” (draft, phase 1)

Lesson: `cozystack-app-teams.lab-upgrade-quota` (module 2). Phase 2 turns this draft into `c1/labs/upgrade-quota.ts` and removes the id from `PENDING_C1_LABS` in `web/tests/cozystack-c1-m2.test.ts`.

Source: goldens/1.8.0 transcript 10 line by line (patch, `Running 'upgrade' action`, jobs list, preflight `FailedCreate` with `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1`, the conditions with `UpgradeFailed … pre-upgrade hooks failed`, the retry on its own, `Helm upgrade succeeded … .v5`); the chart hooks `templates/hooks/preflight-job.yaml` (pre-upgrade, delete policy `before-hook-creation,hook-succeeded`) and `collation-repair.yaml` (post-upgrade); screenshot `02-postgres-orders-progressing-quota.png` for the console.

## Identity and prepare

- Identities: `academy-admin` (level `admin`) for steps 1–4; `root-admin` (administrator of `tenant-root`) available in the Act as bar for the parent's fix in step 5.
- `prepare` (idempotent): tenant `academy` (`cpu: "8"`, `memory: 16Gi`, `storage: 60Gi`); child `teama` (`cpu: "2"`, `memory: 4Gi`); Postgres `orders` (`replicas: 2`, `t1.micro`, Ready); Redis `cache` (two data pods of `250m+1` CPU limits, three sentinels of `250m`, transcript 10); VMInstance `billing` (`u1.small`, launcher limit 1 CPU). Used limits: 1 + 3.25 + 1 = 5.25 CPUs of `tenant-quota-allocated` 6, so 750m is left and the preflight job's 1 CPU is refused. Reset Postgres `orders` to `t1.micro` if an earlier lab changed it; delete Postgres `reports` if present (it would change the numbers).
- No blank file: the change is one field, made with `kubectl patch` (the transcript's command) or in the console.

## Parts

### 1. Смена пресета / The preset change (0–5 min)

RU. Команде нужен более быстрый экземпляр базы заказов. Поменяйте пресет базы `orders` на `t1.small` командой `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'` и посмотрите на HelmRelease `postgres-orders`.

EN. The team needs a faster instance for the orders database. Change the preset of the database `orders` to `t1.small` with `kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'` and look at the HelmRelease `postgres-orders`.

Goal `patched`: «Пресет базы orders сменён на t1.small» / “The preset of orders is changed to t1.small”. Fact: `c.apps` Postgres `orders` `spec.resourcesPreset === 't1.small'`, changed by `academy-admin`; the HelmRelease shows `Running 'upgrade' action with timeout of 10m0s`.

### 2. Обновление стоит / The upgrade is stuck (5–12 min)

RU. Через несколько минут HelmRelease всё ещё в состоянии Unknown, а поды базы те же, что были. Найдите, на чём стоит обновление: посмотрите задания тенанта и найдите то, у которого нет ни одного завершения.

EN. A few minutes later the HelmRelease is still Unknown, and the database pods are the same as before. Find what the upgrade is stuck on: look at the tenant's jobs and find the one with no completions.

Goal `found-job`: «Найти задание, на котором стоит обновление» / “Find the job the upgrade is stuck on”. Fact: a typed `kubectl get jobs` (or `get pods`, `describe job`) in `tenant-academy` whose output lists `postgres-orders-preflight` with `0/1`.

### 3. Причина в событиях / The cause in the events (12–20 min)

RU. Прочитайте события задания `postgres-orders-preflight` и найдите, какая квота не пропускает его под и сколько он просит. Затем выведите квоты тенанта и сравните запрос с остатком в обеих строках.

EN. Read the events of the job `postgres-orders-preflight` and find which quota keeps its pod out and how much it asks for. Then list the tenant's quotas and compare the request with what is left in both lines.

Goal `read-event`: «Прочитать отказ задания preflight» / “Read the refusal of the preflight job”. Fact: a typed command whose output contains `exceeded quota: tenant-quota-allocated, requested: limits.cpu=1`.

Goal `read-quota` (a question goal): «Сколько лимитов процессора осталось для подов academy?» / “How much CPU limit is left for academy's pods?”. Options: `750m` (right), `2750m` (the `tenant-quota` remainder, wrong), `75m` (requests, wrong). Fact: the answer, after a typed `kubectl get resourcequota -n tenant-academy`.

### 4. Освободить квоту / Free the quota (20–32 min)

RU. Цель без готовой команды: сделайте так, чтобы обновление прошло и база `orders` стала Ready на `t1.small`. Квоту academy может поднять администратор родительского тенанта (он есть в строке «Работать как»), а свою квоту academy может перераспределить сама. Помните, что после обновления запускается ещё одно задание, и ему тоже нужен процессор.

EN. A goal with no ready command: make the upgrade go through so that the database `orders` becomes Ready on `t1.small`. The parent tenant's administrator (in the Act as bar) can raise academy's quota, and academy can redistribute its own quota. Remember that another job runs after the upgrade, and it needs a CPU too.

Goal `upgraded`: «База orders обновлена и Ready» / “The database orders is upgraded and Ready”. Fact: Postgres `orders` Ready True, WorkloadsReady True, HelmRelease Ready True with `Helm upgrade succeeded`; both instance pods have `limits.cpu=1`; the app was not deleted; its spec still says `t1.small`. Accepted fixes (any): academy's `cpu` quota raised by `root-admin` to ≥ 10; teama's quota cut and another app of academy removed or shrunk so that ≥ 1 CPU is left after the instances grow. Hint after a failed try: «Посчитайте: выросшие экземпляры займут ещё один процессор, и заданию после обновления нужен ещё один» / “Count: the grown instances take one more CPU, and the job after the upgrade needs one more”.

Goal `no-manual-retry` (recorded, not required): the HelmRelease retried without a typed `flux reconcile` or a second patch; the “Что вы увидели” block explains it either way.

## Engine needs (for phase 2)

- The preflight hook Job (pre-upgrade, 1 CPU limit) and the collation repair start Job (post-upgrade, 1 CPU limit) with `FailedCreate` events in the words of transcript 10, naming only the exceeded resource.
- HelmRelease remediation: `UpgradeFailed` with `pre-upgrade hooks failed: failed early due to stalled resources: [Job/…/postgres-orders-preflight status: 'Failed']`, then a retry on its own every 30 s (RetryOnFailure), until success.
- CloudNativePG rolling the instances to the new limits between the two hooks, as in the transcript's middle part.
