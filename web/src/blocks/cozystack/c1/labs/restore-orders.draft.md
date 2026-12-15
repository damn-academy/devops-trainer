# Lab draft: c1.restore-orders — «Восстановление после ошибки» / "Restoring after a mistake"

Lesson: `cozystack-app-teams.lab-restore-orders` (module 7). Phase 2 turns this draft into code in `c1/labs/` against the engine's backup facts.

Sources: `examples/backups/postgres/30-postgres-target.yaml` (the empty target app is created first), `40-restorejob-to-copy.yaml` (`backupRef`, `targetApplicationRef`), the PITR example with `options.recoveryTime` (RFC 3339), `api/backups/v1alpha1/restorejob_types.go` (phases Pending/Running/Succeeded/Failed; reason `RecoveryTargetUnreachable` for a time outside the archive), the CNPG strategy driver (it sets `bootstrap.enabled`, `backupID`, `serverName`/`oldName` on the target, deletes the target's Cluster and PVCs with the reason `ClusterPurged`, waits for `RecoveryConverged`, then clears `bootstrap.enabled`), `packages/apps/postgres/values.yaml` (section `bootstrap`).

## Prepare

- Everything from `c1.backup-orders` prepare, plus: Postgres `orders` with `backup.enabled: true`, `useSystemBucket: true`; Backup `orders-adhoc` Ready, taken when the table `orders` had 5 rows; the WAL archive running.
- If the learner opens the lab by a direct link, the tab creates this state itself.
- The learner acts as `admin` of tenant `academy`.
- Files in the editor: `orders-restored.yaml` (blank below), `restorejob-orders.yaml` (blank below).

## Steps

### 1. One more row and the time / Ещё одна строка и время

RU. Подключитесь к базе `orders`, добавьте в таблицу строку с товаром `after-backup` и выполните в терминале `date -u +%Y-%m-%dT%H:%M:%SZ`. Запишите это время: на него вы будете восстанавливать базу.

EN. Connect to the database `orders`, insert a row with the item `after-backup`, and run `date -u +%Y-%m-%dT%H:%M:%SZ` in the terminal. Note this time: you will restore the database to it.

Goal `time-noted`: the row `after-backup` exists in `orders` and the learner ran `date -u` after inserting it. Fact: SQL state, command log (the engine records the time of the `date` command as `noteTime`).

### 2. Repeat the bug / Повторить ошибку сервиса

RU. Ошибка в новой версии сервиса удалила заказы, созданные до сегодняшнего дня. Повторите её запросом `DELETE FROM orders WHERE item <> 'after-backup';`.

EN. The bug in the new version of the service deleted the orders created before today. Repeat it with the query `DELETE FROM orders WHERE item <> 'after-backup';`.

Goal `rows-deleted`: the table `orders` in the working database has only the row `after-backup`. Fact: SQL state.

### 3. Order the target database / Заказать базу для восстановления

RU. Допишите `orders-restored.yaml`: пустой Postgres с тем же размером и той же версией, что у `orders`, и примените его. Дождитесь, пока приложение станет Ready.

EN. Complete `orders-restored.yaml`: an empty Postgres with the same size and version as `orders`, and apply it. Wait until the application is Ready.

Blank:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ___
  namespace: tenant-academy
spec:
  replicas: 1
  size: ___
```

Goal `target-ready`: Postgres `orders-restored` exists and is Ready, with `size` equal to that of `orders`. Fact: app object and its conditions.

### 4. Restore to the noted time / Восстановить на записанное время

RU. Допишите `restorejob-orders.yaml`: копия `orders-adhoc`, цель `orders-restored` и время, которое вы записали на первом шаге. Примените файл и следите за фазой задания. Пока оно в фазе `Running`, посмотрите на поды `orders-restored`: они пропадут и появятся снова.

EN. Complete `restorejob-orders.yaml`: the backup `orders-adhoc`, the target `orders-restored` and the time you noted in the first step. Apply the file and watch the job's phase. While it is `Running`, look at the pods of `orders-restored`: they disappear and come back.

Blank:

```yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-to-restored
  namespace: tenant-academy
spec:
  backupRef:
    name: ___
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ___
  options:
    recoveryTime: "___"
```

Goals:
- `restore-created`: RestoreJob `orders-to-restored` with `backupRef.name: orders-adhoc`, target `orders-restored`, and `recoveryTime` between the time of the backup and the time of the `DELETE`. A target equal to `orders` fails the goal with a hint that it would overwrite the working database. A time after the `DELETE` is accepted by the platform but fails the goal later (step 5 finds no deleted rows).
- `restore-succeeded`: RestoreJob in phase `Succeeded`. Fact: RestoreJob status; the engine also shows the `ClusterPurged` event on the target while `Running`.

### 5. Check the rows / Проверить строки

RU. Подключитесь к `orders-restored` и выведите все строки таблицы `orders`. Найдите строки из копии и строку `after-backup`.

EN. Connect to `orders-restored` and print every row of the table `orders`. Find the rows from the backup and the row `after-backup`.

Goal `rows-back`: the learner ran a `SELECT` on `orders-restored`, and its table `orders` holds the 5 rows from before the backup plus `after-backup`. Fact: SQL state of `orders-restored`, command log.

### 6. Final goal: a restore to the latest moment / Итоговая цель: восстановление на последний момент

RU. Без подсказки восстановите ту же копию ещё раз, в новую базу `orders-latest` и без времени восстановления. Сравните строки в ней со строками `orders-restored` и объясните себе разницу.

EN. With no hint, restore the same backup once more, into a new database `orders-latest` and without a recovery time. Compare its rows with those of `orders-restored` and work out the difference.

Goal `latest-restored`: Postgres `orders-latest` exists, a RestoreJob from `orders-adhoc` into it without `options.recoveryTime` is `Succeeded`, and the learner ran a `SELECT` on `orders-latest` (which holds only `after-backup`). Fact: objects, statuses, SQL state, command log.

Cleanup note for the learner (in the lab's last message, not a goal): delete `orders-restored` and `orders-latest` so they do not take up the tenant's quota.
