// Module 7, the lab lessons «Копия базы заказов» (lab c1.backup-orders) and
// «Восстановление после ошибки» (lab c1.restore-orders). The labs themselves
// are ../labs/backup-orders.ts and ../labs/restore-orders.ts, on the engine's
// backup facts (stream E3).
// The first backup rolls the database instances (barman-cloud attached,
// condition PluginRolledOut/WaitingForPluginRollout); a restore reaches only WAL
// already shipped to the bucket (examples/backups/postgres/45-restorejob-pitr.yaml).
// Facts: examples/backups/postgres (BackupJob, RestoreJob to a copy, PITR),
// api/backups/v1alpha1 (phases), the CNPG strategy driver (Backup named after
// the BackupJob, bootstrap purge and re-bootstrap), barman-cloud's layout of
// base backups and WAL segments in a bucket.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, S, VERIFIED, after, figure, lab, src, text } from './shared';

const JOB_DONE = `$ kubectl get backupjobs -n tenant-academy
NAME           PHASE
orders-adhoc   Succeeded`;

export const labBackupOrders: Lesson = {
  id: 'cozystack-app-teams.lab-backup-orders',
  block: BLOCK,
  title: bi('Лабораторная работа «Резервная копия базы заказов»', 'Lab: a backup of the orders database'),
  summary: bi(
    'От имени администратора тенанта `academy` вы находите класс резервного копирования, разрешаете Postgres `orders` копии в системный бакет, заказываете разовую копию объектом BackupJob, следите за её фазами и находите в объекте Backup, где лежит копия, а затем сами заводите ежедневное расписание копий.',
    'As the administrator of the `academy` tenant you find the backup class, allow backups of Postgres `orders` to the system bucket, order a one-off backup with a BackupJob, follow its phases and find in the Backup object where the backup is stored, and then set up a daily backup schedule on your own.',
  ),
  introduces: [],
  uses: ['cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.wal-archive', 'cozy.bucket', 'cozy.cloudnative-pg', 'cozy.tenant', 'cozy.access-level'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi, S.cnpgBackup]),
  sections: [
    text(
      'why',
      'Завтра команда «Заказы» выкладывает новую версию сервиса, которая меняет таблицу `orders`. Перед таким изменением нужна свежая резервная копия базы, а после него копии должны делаться каждую ночь без участия людей. В этой лабораторной вы сделаете первую копию базы `orders` и выясните, где платформа её хранит.',
      'Tomorrow the Orders team ships a new version of its service that changes the `orders` table. Before such a change the team needs a fresh backup of the database, and after it backups must be taken every night with no one involved. In this lab you will take the first backup of the `orders` database and find out where the platform stores it.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете как администратор тенанта `academy`. В модуле 6 хранилище было только у тенанта academy, а с тех пор администраторы платформы включили SeaweedFS и в корневом тенанте, чтобы у системного бакета копий `cozy-backups` появилось хранилище. Сначала вы найдёте класс резервного копирования, который администратор платформы настроил для тенанта, и стратегию, которую он назначает Postgres. Потом впишете в заготовку манифеста базы `orders` значения `backup`, добавите в таблицу `orders` несколько строк, закажете разовую копию объектом BackupJob и проследите её фазы до `Succeeded`. Пока задание ждёт, вы увидите, как поды базы по очереди перезапускаются: контроллер подключает к ним плагин barman-cloud. Готовая копия описана объектом Backup, и в нём вы найдёте ссылку на копию и её адрес в системном бакете. В последней части вы без подсказки заведёте Plan, который будет копировать базу каждую ночь в два часа по UTC. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the `academy` tenant. In module 6 only the academy tenant had storage, and since then the platform administrators have turned on SeaweedFS in the root tenant as well, so that the system backup bucket `cozy-backups` has storage. First you will find the backup class the platform administrator set up for the tenant and the strategy it assigns to Postgres. Then you will add the `backup` values to the draft manifest of the `orders` database, insert a few rows into the `orders` table, order a one-off backup with a BackupJob and follow its phases to `Succeeded`. While the job waits, you will see the database pods restart one by one: the controller is attaching the barman-cloud plugin to them. The finished backup is described by a Backup object, and there you will find the reference to the backup and its address in the system bucket. In the last part you will set up, on your own, a Plan that backs up the database every night at 02:00 UTC. You will find the steps and goals in the lab panel on the left; goals are checked off automatically.',
    ),
    lab('c1.backup-orders'),
    ...after(
      text(
        'saw',
        'Перед резервной копией поды базы перезапустились по одному, потому что контроллер подключил к ним плагин barman-cloud, и только потом задание перешло в `Running`. Это происходит один раз, при первой копии. Дальше копия прошла через те же фазы, что у любого BackupJob, а когда она завершилась, контроллер создал объект Backup с тем же именем `orders-adhoc`. На него сошлётся восстановление в следующей лабораторной:',
        'Before the backup, the database pods restarted one at a time, because the controller attached the barman-cloud plugin to them, and only then did the job move to `Running`. That happens once, at the first backup. After that the backup went through the same phases as any BackupJob, and when it finished, the controller created a Backup object of the same name, `orders-adhoc`. The restore in the next lab will refer to it:',
        'review',
      ),
      figure('saw-job', JOB_DONE),
      text(
        'saw-files',
        'Объект Backup появляется только после того, как CloudNativePG отметил свою резервную копию завершённой, поэтому фаза `Ready` уже означает, что файлы базовой копии записаны в бакет. Ссылка `cnpg://…` в поле `status.artifact.uri` называет сервер архива и объект Backup CloudNativePG, а путь в бакете записан в `spec.driverMetadata`. Под этим путём, в папке с именем сервера архива, файлы базовой копии лежат в папке `base`, а сегменты журнала рядом, в папке `wals`. Сегменты продолжают появляться и после копии, пока база работает, поэтому строки, которые вы добавите позже, тоже окажутся в архиве. Plan, который вы завели в конце, каждую ночь создаёт новый BackupJob, а файлы, которые уже не нужны для восстановления в пределах срока хранения, стратегия удаляет.',
        'The Backup object appears only after CloudNativePG has marked its own backup completed, so the `Ready` phase already means the base backup’s files are written to the bucket. The reference `cnpg://…` in the `status.artifact.uri` field names the archive server and the CloudNativePG Backup object, and the path in the bucket is written in `spec.driverMetadata`. Under that path, in the directory named after the archive server, the base backup’s files sit in the `base` directory, and the log segments next to them, in the `wals` directory. Segments keep arriving after the backup as long as the database runs, so the rows you add later also end up in the archive. The Plan you set up at the end creates a new BackupJob every night, and the strategy deletes the files no longer needed to restore within the retention period.',
        'review',
      ),
    ),
  ],
};

export const labRestoreOrders: Lesson = {
  id: 'cozystack-app-teams.lab-restore-orders',
  block: BLOCK,
  title: bi('Лабораторная работа «Восстановление после ошибки»', 'Lab: restoring after a mistake'),
  summary: bi(
    'Сервис с ошибкой удаляет строки из таблицы `orders`. От имени администратора тенанта `academy` вы заказываете пустой Postgres `orders-restored`, восстанавливаете в него резервную копию базы на момент до ошибки объектом RestoreJob и находите в нём удалённые строки, а затем сравниваете с восстановлением на последний момент архива.',
    'A buggy service deletes rows from the `orders` table. As the administrator of the `academy` tenant you order an empty Postgres `orders-restored`, restore the database backup into it as of a moment before the mistake with a RestoreJob and find the deleted rows there, and then compare it with a restore to the latest moment of the archive.',
  ),
  introduces: [],
  uses: ['cozy.restore-job', 'cozy.pitr', 'cozy.wal-archive', 'cozy.backup-job', 'cozy.cloudnative-pg', 'cozy.tenant'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi, S.cnpgRecovery]),
  sections: [
    text(
      'why',
      'Новая версия сервиса заказов вышла с ошибкой и удалила из таблицы `orders` часть строк. Откатить сервис легко, а вернуть строки можно только из резервной копии. Восстанавливать копию поверх рабочей базы опасно: в ней уже есть заказы, пришедшие после ошибки, и они пропадут. Поэтому команда восстанавливает копию в отдельную базу, находит там удалённые строки и только потом переносит их в рабочую, например выгрузив найденные строки из восстановленной базы и вставив их в рабочую.',
      'A new version of the order service shipped with a bug and deleted part of the rows in the `orders` table. Rolling the service back is easy, but the rows can only come back from a backup. Restoring the backup over the working database is risky: it already holds orders that arrived after the mistake, and they would be lost. So the team restores the backup into a separate database, finds the deleted rows there, and only then moves them to the original one, for example by exporting the rows it found from the restored database and inserting them into the original one.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете как администратор тенанта `academy`, и она продолжает предыдущую: у базы `orders` есть резервная копия `orders-adhoc`, а если вы открыли лабораторную по прямой ссылке, лабораторная сама сделает такую копию. Сначала вы добавите в таблицу ещё одну строку, запишете точное время командой `date -u` и выполните запрос, который повторяет ошибку сервиса и удаляет строки. Затем закажете по заготовке пустой Postgres `orders-restored`, допишете заготовку RestoreJob со ссылкой на копию, на эту базу и на записанное время и проследите фазы восстановления. Ждать отдельно, пока сегмент журнала с записанным временем уйдёт в бакет, не нужно: задание само остаётся в фазе `Running`, пока архив не догонит это время, и тогда в его статусе появляется условие `WALArchiveReady`. Когда восстановление завершится, вы подключитесь к `orders-restored` и найдёте в ней и строки из копии, и строку, добавленную после неё. В последней части вы без подсказки восстановите ту же копию ещё раз, уже без времени, и объясните себе, почему строк стало меньше. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as the administrator of the `academy` tenant, and it continues the previous one: the `orders` database has the backup `orders-adhoc`, and if you opened the lab by a direct link, the lab takes such a backup itself. First you will add one more row to the table, note the exact time with `date -u`, and run a query that repeats the service’s mistake and deletes rows. Next you will order an empty Postgres `orders-restored` from a draft, finish the draft RestoreJob with references to the backup, to this database and to the noted time, and follow the restore’s phases. You do not need to wait separately until the log segment with the noted time reaches the bucket: the job itself stays `Running` until the archive has caught up with that time, and then its status shows the `WALArchiveReady` condition. When the restore is done, you will connect to `orders-restored` and find there both the rows from the backup and the row added after it. In the last part you will restore the same backup once more, on your own and without a time, and work out why there are fewer rows now. You will find the steps and goals in the lab panel on the left; goals are checked off automatically.',
    ),
    lab('c1.restore-orders'),
    ...after(
      text(
        'saw',
        'Пока RestoreJob был в фазе `Running`, база `orders-restored` пропала и появилась снова. Так работает восстановление Postgres: контроллер вписывает в значения приложения раздел `bootstrap`, удаляет пустую базу вместе с томами, и CloudNativePG создаёт её заново, загружая базовую копию и проигрывая журнал до заданного времени. Поэтому восстанавливать стоит в новое приложение, а не в рабочее: рабочая база `orders` всё это время принимала заказы.',
        'While the RestoreJob was `Running`, the `orders-restored` database disappeared and came back. That is how a Postgres restore works: the controller writes a `bootstrap` section into the application’s values, deletes the empty database with its volumes, and CloudNativePG creates it again, loading the base backup and replaying the log up to the given time. That is why you restore into a new application rather than the original one: the working database `orders` kept taking orders all the while.',
        'review',
      ),
      text(
        'saw-pitr',
        'Строка, которую вы добавили после резервной копии, нашлась в восстановленной базе, хотя в базовой копии её не было: её принёс архив журнала. Она нашлась потому, что перед восстановлением вы дождались, пока сегмент с ней уйдёт в бакет; без этого RestoreJob завершился бы с причиной `RecoveryTargetUnreachable`. Второе восстановление без времени дошло до конца архива, а конец архива наступил уже после удаления, поэтому удалённых строк там снова нет. Восстановление на последний момент годится, когда пропал сервер или приложение, а при ошибке в данных нужно время до ошибки.',
        'The row you added after the backup was there in the restored database, although the base backup did not have it: the WAL archive brought it. It was there because you waited for its segment to reach the bucket before the restore; without that, the RestoreJob would have failed with the reason `RecoveryTargetUnreachable`. The second restore, without a time, went to the end of the archive, and the end of the archive came after the deletion, so the deleted rows are gone there again. A restore to the latest moment suits a lost server or application, while a mistake in the data needs a time before the mistake.',
        'review',
      ),
    ),
  ],
};
