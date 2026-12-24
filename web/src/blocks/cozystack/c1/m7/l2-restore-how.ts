// Module 7, lesson 2 «Как восстановить базу из копии», the short lesson
// before the lab c1.restore-orders: RestoreJob into the same or another
// application, recoveryTime and the recoverable window, and what the restore
// does to the target (bootstrap, the Cluster and its volumes purged and
// created again). Facts: examples/backups/postgres (40-restorejob-to-copy,
// 45-restorejob-pitr.yaml: «recoveryTime MUST fall inside the recoverable
// window … (Running with no reason, RecoveryConverged=False with Failed after the 30m deadline, cnpgstrategy_controller.go) fails with condition Ready=False/RecoveryTargetUnreachable»),
// internal/backupcontroller/cnpgstrategy_controller.go (patchPostgresAppForRestore,
// purgeExistingCluster deletes the Cluster and its PVCs with no check of what
// they hold, condition TargetPurged/ClusterPurged), the postgres chart
// README (bootstrap), CloudNativePG documentation (archive_timeout 5min, WAL
// ships closed segments).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from './shared';

export const RESTORE_HOW_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m7-pitr',
    bi(
      'Базовая копия базы `orders` сделана в 02:00, архив журнала WAL пишется непрерывно, а в 14:05 сервис с ошибкой удалил строки. Сейчас 14:30. На какой момент команда может восстановить базу в новое приложение?',
      'A base backup of the `orders` database was taken at 02:00, the WAL archive is written continuously, and at 14:05 the buggy service deleted rows. It is now 14:30. To which moment can the team restore the database into a new application?',
    ),
    options(
      [bi('На любую секунду от 02:00 до последнего сегмента журнала в бакете', 'To any second from 02:00 up to the last log segment in the bucket'), bi('Оператор берёт резервную копию от 02:00 и проигрывает журнал до заданного `recoveryTime`, поэтому база вернётся в состояние за минуту до ошибки. Сегмент с 14:04 давно закрыт и отправлен в бакет.', 'The operator takes the 02:00 backup and replays the log up to the given `recoveryTime`, so the database returns to its state a minute before the bug. The segment with 14:04 was closed and shipped to the bucket long ago.')],
      [bi('Только на 02:00, а изменения после базовой копии потеряны', 'Only to 02:00, and the changes after the base backup are lost'), bi('Так было бы без архива журнала. С архивом базовая копия служит только отправной точкой.', 'That would be the case without the WAL archive. With the archive, the base backup is only the starting point.')],
      [bi('На любую секунду до 14:30, включая последнюю минуту', 'To any second up to 14:30, the last minute included'), bi('В бакет уходят только закрытые сегменты журнала. Если сегмент с заданным временем ещё не отправлен, восстановление не дойдёт до него и завершится с причиной `RecoveryTargetUnreachable`.', 'Only closed log segments go to the bucket. If the segment with the given time has not been shipped yet, the restore cannot reach it and fails with the reason `RecoveryTargetUnreachable`.')],
    ),
    ['cozy.pitr', 'cozy.wal-archive'],
  ),
  mcq(
    'cozy.q.c1-m7-target-data',
    bi(
      'Команда заказала пустой Postgres `orders-restored`, и пока она дописывала RestoreJob, коллега создал в этой базе таблицу `drafts` и записал туда несколько строк. Что станет с таблицей `drafts`, когда восстановление завершится?',
      'The team ordered an empty Postgres `orders-restored`, and while it was finishing the RestoreJob, a colleague created the `drafts` table in that database and wrote a few rows into it. What happens to the `drafts` table once the restore is done?',
    ),
    options(
      [bi('Таблица пропадёт, потому что базу создадут заново из резервной копии на новых томах', 'The table is gone, because the database is created again from the backup on new volumes'), bi('Контроллер не смотрит, что лежит в целевой базе. Он удаляет её Cluster вместе с томами, а чарт создаёт базу заново с загрузкой из резервной копии, поэтому в ней будет только то, что было в исходной базе на заданный момент.', 'The controller does not look at what the target database holds. It deletes its Cluster together with the volumes, and the chart creates the database again, bootstrapped from the backup, so it holds only what the source database had at the given moment.')],
      [bi('Таблица останется рядом с таблицами, пришедшими из резервной копии', 'The table stays next to the tables that came from the backup'), bi('Восстановление не дописывает данные в существующую базу: объект Cluster нельзя перевести на загрузку из резервной копии, поэтому его создают заново на новых томах.', 'A restore does not add data to an existing database: a Cluster object cannot be switched to bootstrapping from a backup, so it is created again on new volumes.')],
      [bi('RestoreJob откажется работать, потому что база уже не пустая', 'The RestoreJob does not run because the database is no longer empty'), bi('Такой проверки у контроллера нет. Поэтому цель восстановления выбирают внимательно, ведь ошибка в имени приложения стоит данных.', 'The controller has no such check. That is why the restore target is chosen with care: a mistake in the application name costs data.')],
    ),
    ['cozy.restore-job'],
  ),
];

const RESTORE = `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-to-restored
  namespace: tenant-academy
spec:
  backupRef:
    name: orders-adhoc
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders-restored
  options:
    recoveryTime: "2026-12-14T14:04:00Z"`;

export const restoreHow: Lesson = {
  id: 'cozystack-app-teams.restore-how',
  block: BLOCK,
  title: bi('Как восстановить базу из резервной копии', 'How to restore a database from a backup'),
  summary: bi(
    'Восстановление заказывают объектом RestoreJob со ссылкой на резервную копию. Безопаснее восстанавливать в новое приложение того же вида, потому что контроллер удаляет базу-цель вместе с томами и создаёт её заново из копии. Поле `recoveryTime` задаёт момент восстановления, и он должен лежать между концом базовой копии и последним сегментом журнала, который уже в бакете.',
    'A restore is ordered with a RestoreJob that refers to a backup. It is safer to restore into a new application of the same kind, because the controller deletes the target database with its volumes and creates it again from the backup. The `recoveryTime` field sets the recovery target time, and it must fall between the end of the base backup and the last log segment already in the bucket.',
  ),
  introduces: ['cozy.restore-job'],
  uses: ['cozy.pitr', 'cozy.wal-archive', 'cozy.backup-job', 'cozy.cloudnative-pg', 'cozy.application', 'cozy.bucket', 'cozy.tenant'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi, S.cnpgRecovery, S.cnpgBackup]),
  sections: [
    text(
      'hook',
      'У базы `orders` теперь есть резервная копия `orders-adhoc`, и архив журнала каждые несколько минут пополняется новыми сегментами. Копия нужна для того, чтобы однажды из неё восстановиться, и делать это приходится в спешке, после ошибки. Урок объясняет, каким объектом заказывают восстановление, на какой момент можно восстановить базу и что восстановление делает с базой, в которую оно пишет. В следующей лабораторной вы восстановите строки, которые удалил сервис с ошибкой.',
      'The `orders` database now has the backup `orders-adhoc`, and the WAL archive gets new segments every few minutes. A backup exists so that you can one day restore from it, and that usually happens in a hurry, after a mistake. This lesson explains which object orders a restore, to which moment a database can be restored and what a restore does to the database it writes into. In the next lab you will restore the rows that a buggy service deleted.',
      'hook',
    ),
    text(
      'restore',
      'Восстановление заказывают объектом [[cozy.restore-job|RestoreJob]] со ссылкой на Backup. Если не указать `targetApplicationRef`, данные вернутся в то же приложение и заменят текущие. Безопаснее восстанавливать в новое приложение того же вида: команда заранее заказывает пустой Postgres `orders-restored`, а RestoreJob наполняет его данными резервной копии, и рабочая база при этом не меняется. Поле `options.recoveryTime` задаёт момент, на который нужно восстановить базу; без него база восстанавливается на последний момент, который есть в архиве:',
      'A restore is ordered with a [[cozy.restore-job|RestoreJob]] that refers to a Backup. Without `targetApplicationRef` the data goes back into the same application and replaces what is there. It is safer to restore into a new application of the same kind: the team first orders an empty Postgres `orders-restored`, and the RestoreJob fills it with the backup’s data, while the working database stays untouched. The `options.recoveryTime` field sets the moment to restore the database to; without it the database is restored to the latest moment the archive holds:',
    ),
    figure('restore-code', RESTORE),
    text(
      'window',
      'Момент восстановления нельзя выбрать произвольно. Раньше конца базовой копии восстановить нельзя, потому что отсчёт идёт от неё. Позже последнего сегмента журнала в бакете тоже нельзя: плагин barman-cloud отправляет в бакет только закрытые сегменты, а сегмент закрывается, когда заполнится или когда пройдёт время `archive_timeout`, у CloudNativePG по умолчанию это пять минут. Поэтому, если пропадёт вся база, в худшем случае потеряются изменения примерно последних пяти минут; такую допустимую потерю данных в планах на случай аварии называют RPO (recovery point objective). Если задать время, до которого архив ещё не дошёл, оператор проиграет весь архив, но до заданного момента не доберётся. RestoreJob при этом остаётся в фазе Running без объяснения причины, а когда истекут 30 минут ожидания или срок из поля `restoreTimeoutSeconds`, завершается фазой Failed, и условие RecoveryConverged называет причину `RecoveryTargetUnreachable`. Целевую базу задание к этому времени уже очистило, и после такой ошибки её удаляют и восстанавливают заново. Поэтому на время «минуту назад» восстанавливают, только когда убедились, что журнал после него уже лежит в бакете.',
      'The restore moment cannot be just any time. It cannot be earlier than the end of the base backup, because the restore counts from it. It cannot be later than the last log segment in the bucket either: the barman-cloud plugin ships only closed segments to the bucket, and a segment closes when it fills up or when `archive_timeout` passes, which is five minutes by default in CloudNativePG. So if the whole database is lost, at worst the changes of roughly the last five minutes are lost with it; disaster plans call this acceptable data loss the RPO (recovery point objective). If you set a time the archive has not reached yet, the operator replays the whole archive without getting to that moment. The RestoreJob then stays in the phase Running with no reason given, and once the 30-minute wait, or the time in the `restoreTimeoutSeconds` field, runs out, it ends with the phase Failed, and the RecoveryConverged condition names the reason `RecoveryTargetUnreachable`. By then the job has already wiped the target database, so after such an error the target is deleted and restored anew. So a restore to “a minute ago” is ordered only after you have made sure the log past that moment is already in the bucket.',
    ),
    quiz('check-pitr', 'cozy.q.c1-m7-pitr'),
    text(
      'bootstrap',
      'Что RestoreJob делает с приложением `orders-restored`? Контроллер вписывает в его значения раздел `bootstrap`: `enabled: true`, имя исходного архива и момент восстановления. Объект Cluster оператора CloudNativePG нельзя перевести с одного способа начальной загрузки на другой, поэтому контроллер удаляет Cluster и тома базы-цели, не проверяя, что в них лежит, а чарт создаёт их заново уже с загрузкой из резервной копии. Пока это происходит, условие `TargetPurged` у самого RestoreJob показывает причину `ClusterPurged`. Когда база догнала журнал до заданного момента, контроллер снимает `bootstrap.enabled`, и чарт выставляет пароли пользователей приложения. Тот же раздел `bootstrap` можно заполнить и вручную, без RestoreJob, указав в `oldName` имя исходной базы, но с RestoreJob ошибиться труднее.',
      'What does the RestoreJob do to the `orders-restored` application? The controller writes a `bootstrap` section into its values: `enabled: true`, the name of the source archive and the recovery target time. A CloudNativePG Cluster object cannot be switched from one bootstrap method to another, so the controller deletes the Cluster and the volumes of the target database without checking what they hold, and the chart creates them again, this time bootstrapped from the backup. While this happens, the RestoreJob’s own `TargetPurged` condition shows the reason `ClusterPurged`. Once the database has replayed the log up to the given moment, the controller clears `bootstrap.enabled`, and the chart sets the passwords of the application’s users. The same `bootstrap` section can be filled in by hand, without a RestoreJob, by naming the source database in `oldName`, but a RestoreJob leaves less room for mistakes.',
    ),
    quiz('check-target', 'cozy.q.c1-m7-target-data'),
    text(
      'return-rows',
      'Восстановленная база служит только источником: сервис продолжает работать с `orders`, и строки, удалённые по ошибке, возвращают в рабочую базу отдельным шагом. Проще всего сделать это командой psql `\\copy`, которая переносит данные через компьютер, где запущен psql. Сначала, подключившись к `orders-restored`, выгружают в файл только нужные строки, например `\\copy (SELECT * FROM orders WHERE id BETWEEN 1001 AND 1050) TO \'lost.csv\' CSV`. Затем подключаются к рабочей базе пользователем с правом записи и загружают их командой `\\copy orders FROM \'lost.csv\' CSV`. Перед загрузкой проверяют, что строк с такими ключами в рабочей базе нет: `\\copy` выполняется одной командой COPY, и если первичный ключ отклонит хотя бы одну строку, не загрузится ни одна. Строки, которые сервис записал после ошибки, такой возврат не затрагивает, и этим он отличается от восстановления в ту же базу, которое их перезаписало бы.',
      'The restored database is only a source: the service keeps working with `orders`, and the rows deleted by mistake go back into the working database as a separate step. The simplest way is the psql `\\copy` command, which moves data through the computer psql runs on. First, connected to `orders-restored`, you export only the rows you need to a file, for example `\\copy (SELECT * FROM orders WHERE id BETWEEN 1001 AND 1050) TO \'lost.csv\' CSV`. Then you connect to the working database as a user who may write and load them with `\\copy orders FROM \'lost.csv\' CSV`. Before loading, check that the working database has no rows with the same keys: `\\copy` runs as one COPY command, and if the primary key rejects even one row, none are loaded. Rows the service wrote after the mistake are not touched by such a return, which is what sets it apart from a restore into the same database, which would overwrite them.',
    ),
    summary(
      'RestoreJob восстанавливает резервную копию из объекта Backup в то же приложение или, что безопаснее, в новое приложение того же вида. Базу-цель контроллер удаляет вместе с томами и создаёт заново из копии, поэтому всё, что в ней было, пропадает. Поле `recoveryTime` задаёт момент восстановления: не раньше конца базовой копии и не позже последнего сегмента журнала в бакете, иначе восстановление завершится с причиной `RecoveryTargetUnreachable`. Без этого поля база восстанавливается на конец архива.',
      'A RestoreJob restores a backup from a Backup object into the same application or, more safely, into a new application of the same kind. The controller deletes the target database with its volumes and creates it again from the backup, so whatever it held is lost. The `recoveryTime` field sets the recovery target time: no earlier than the end of the base backup and no later than the last log segment in the bucket, or the restore fails with the reason `RecoveryTargetUnreachable`. Without that field the database is restored to the end of the archive.',
    ),
  ],
};
