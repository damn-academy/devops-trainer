# Lab draft: c1.backup-orders — «Копия базы заказов» / "A backup of the orders database"

Lesson: `cozystack-app-teams.lab-backup-orders` (module 7). Phase 2 turns this draft into code in `c1/labs/` against the engine's backup facts.

Sources: `packages/apps/postgres/README.md` (two layers, `useSystemBucket`, the first BackupJob attaches the barman-cloud plugin), `examples/backups/postgres/25-backupjob-adhoc.yaml`, `api/backups/v1alpha1` (BackupJob phases Pending/Running/Succeeded/Failed, Backup phases Pending/Ready/Failed, `status.artifact.uri`, `status.artifact.sizeBytes` measured from the base backup files in the bucket), `packages/system/backupstrategy-controller` (BackupClass `cozy-default`, strategy `cozy-default-cnpg`, retention `30d`), golden `11-backup.txt` (the output of `kubectl get backupclasses ... strategies`), golden `09-access-levels.txt` (admin creates backupjobs; view and use do not).

## Prepare

- Platform 1.8.0 with a working system bucket `cozy-backups` in `tenant-root` (SeaweedFS on, the secret `bucket-cozy-backups-system-credentials` present), so that BackupJobs succeed. This differs from golden 11, where the bucket had no storage: lesson `backup-check` uses golden 11 to show that failure.
- BackupClass `cozy-default` with the strategies of golden 11.
- Tenant `academy` (namespace `tenant-academy`) with Postgres `orders` Ready (replicas 2, size 2Gi, user `app`, database `orders` with a table `orders(id serial, item text, created_at timestamptz default now())` and 3 rows), without `backup` values.
- The learner acts as `admin` of tenant `academy`.
- Files in the editor: `orders.yaml` (the current Postgres manifest), `backupjob-orders.yaml` (blank below), `plan-orders.yaml` (empty).

## Steps

### 1. Find the backup class / Найти класс резервного копирования

RU. Команда «Заказы» готовится выложить новую версию сервиса и хочет сначала сделать копию базы. Кто и куда будет её сохранять, решает класс резервного копирования, который настроил администратор платформы. Выведите классы и посмотрите, какую стратегию класс `cozy-default` назначает приложениям вида Postgres.

EN. The Orders team is about to ship a new version of its service and wants a backup of the database first. Who saves it and where is decided by the backup class the platform administrator set up. List the classes and see which strategy the class `cozy-default` assigns to applications of kind Postgres.

Goal `class-seen`: the learner ran `kubectl get backupclasses` (any form, including `-o yaml` or the jsonpath of golden 11). Fact: the command log contains a successful `get` of `backupclasses`.

### 2. Turn on the WAL archive / Включить архив журнала

RU. Допишите в `orders.yaml` раздел `backup`, который включает архив журнала и использует системный бакет платформы, и примените файл. Адрес бакета и ключи вписывать не нужно.

EN. Add to `orders.yaml` a `backup` section that turns on the WAL archive and uses the platform's system bucket, and apply the file. There is no need to enter the bucket's address or keys.

Blank:

```yaml
spec:
  backup:
    enabled: ___
    useSystemBucket: ___
```

Goal `backup-enabled`: Postgres `orders` has `spec.backup.enabled: true` and `spec.backup.useSystemBucket: true`, and the HelmRelease `postgres-orders` is Ready after the change. Fact: the app's spec and its Ready condition.

### 3. Add rows / Добавить строки

RU. Подключитесь к базе `orders` (как в модуле 3: пароль из Credentials API, `psql` в поде клиента) и добавьте в таблицу `orders` две строки. Эти строки должны оказаться в копии.

EN. Connect to the database `orders` (as in module 3: the password from the Credentials API, `psql` in the client pod) and insert two rows into the table `orders`. These rows must end up in the backup.

Goal `rows-added`: the table `orders` has at least 5 rows. Fact: the engine's SQL state of database `orders`.

### 4. Order a one-off backup / Заказать разовую копию

RU. Допишите `backupjob-orders.yaml` и примените его. Копия должна называться `orders-adhoc`.

EN. Complete `backupjob-orders.yaml` and apply it. The backup must be named `orders-adhoc`.

Blank:

```yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-adhoc
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: ___
    name: ___
  backupClassName: ___
```

Goal `job-created`: BackupJob `orders-adhoc` exists with `applicationRef` Postgres `orders` and `backupClassName: cozy-default`. Fact: the BackupJob object.

### 5. Follow the phases / Проследить фазы

RU. Следите за заданием, пока его фаза не станет `Succeeded`, и найдите объект Backup, который контроллер создал после этого.

EN. Watch the job until its phase is `Succeeded`, and find the Backup object the controller created after that.

Goal `job-succeeded`: BackupJob `orders-adhoc` in phase `Succeeded` and the learner ran `kubectl get backupjobs` (or `-w`) at least once after that; Backup `orders-adhoc` exists in phase `Ready`. Fact: BackupJob status, Backup status, command log.

### 6. Prove the files are in the bucket / Убедиться, что файлы в бакете

RU. Объект Backup описывает копию. Выведите его адрес копии (`status.artifact.uri`) и размер (`status.artifact.sizeBytes`): размер контроллер измерил, перечислив файлы базовой копии в бакете.

EN. The Backup object describes the backup. Print its address (`status.artifact.uri`) and size (`status.artifact.sizeBytes`): the controller measured the size by listing the base backup's files in the bucket.

Goal `files-seen`: the learner printed the Backup's `status.artifact` (jsonpath, `-o yaml` or `describe`), and the engine's bucket model holds files under `<namespace>/<app>/<serverName>/base/` and `.../wals/` for this backup with a non-zero total size. Fact: command log plus the bucket's object list.

Open point for phase 2: the design says the files must be "visible in the tenant's bucket". With `cozy-default` the files go to the system bucket `cozy-backups` in `tenant-root`, whose keys the tenant cannot read, so the learner cannot list them with an S3 client. The draft proves the files through `sizeBytes`. If the engine can model a BackupClass that writes to a tenant bucket, step 6 can list the files with the bucket's keys from `tenantsecrets` instead.

### 7. Final goal: a nightly schedule / Итоговая цель: копия каждую ночь

RU. Без подсказки заведите расписание, которое каждую ночь в 02:00 делает копию базы `orders` по классу `cozy-default`. Имя расписания — `orders-daily`.

EN. With no hint, set up a schedule that backs up the database `orders` every night at 02:00 with the class `cozy-default`. Name the schedule `orders-daily`.

Goal `plan-daily`: Plan `orders-daily` in `tenant-academy` with `applicationRef` Postgres `orders`, `backupClassName: cozy-default`, `schedule.type: cron` and a cron expression that fires once a day at 02:00 (`0 2 * * *`; accept equivalent forms). Fact: the Plan object.
