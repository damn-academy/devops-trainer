// Module 7, the final lesson: a recap and the module test (the WAL archive
// and the backup objects, a bug hunt in a RestoreJob, reading golden
// 11-backup.txt, point-in-time recovery and the test restore).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from './shared';

export const M7_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m7f-objects',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, что он делает.', 'Match each object with what it does.'),
    pairs: [
      { id: 'class', left: 'BackupClass', right: bi('назначает каждому виду приложения стратегию, которая знает бакет', 'assigns each kind of application a strategy, which knows the bucket') },
      { id: 'job', left: 'BackupJob', right: bi('заказывает одну резервную копию одного приложения', 'orders one backup of one application') },
      { id: 'plan', left: 'Plan', right: bi('создаёт BackupJob по расписанию cron', 'creates BackupJobs on a cron schedule') },
      { id: 'backup', left: 'Backup', right: bi('описывает готовую резервную копию, на которую ссылается восстановление', 'describes a finished backup that a restore refers to') },
      { id: 'restore', left: 'RestoreJob', right: bi('восстанавливает резервную копию в то же или в другое приложение', 'restores a backup into the same or another application') },
    ],
    explain: bi('Команда создаёт BackupJob, Plan и RestoreJob, Backup появляется сам, когда резервная копия готова, а BackupClass заводит администратор платформы.', 'The team creates BackupJobs, Plans and RestoreJobs, a Backup appears by itself once a backup is ready, and the platform administrator sets up the BackupClass.'),
    concepts: ['cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.restore-job'],
  },
  {
    id: 'cozy.q.c1-m7f-bug',
    kind: 'bugfind',
    prompt: bi(
      'Администратор тенанта `academy` хотел восстановить резервную копию `orders-adhoc` в отдельную базу, не трогая рабочую. Найдите строку, из-за которой восстановление перезапишет рабочую базу `orders`.',
      'The administrator of tenant `academy` wanted to restore the backup `orders-adhoc` into a separate database without touching the production database. Find the line that makes the restore overwrite the working database `orders`.',
    ),
    lang: 'yaml',
    code: `apiVersion: backups.cozystack.io/v1alpha1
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
    name: orders`,
    bug: [12],
    why: {
      12: bi('Цель восстановления — та же база `orders`, из которой сделана резервная копия. Контроллер удалит её Cluster и тома и создаст заново из копии, и заказы после копии пропадут. Здесь должно стоять `orders-restored`.', 'The restore target is the same database `orders` the backup was taken from. The controller deletes its Cluster and volumes and creates them again from the backup, and the orders after the backup are lost. It should say `orders-restored` here.'),
      8: bi('Здесь всё верно: RestoreJob ссылается на объект Backup, а он называется так же, как BackupJob.', 'This line is right: a RestoreJob refers to a Backup object, which has the same name as its BackupJob.'),
      11: bi('Здесь всё верно, потому что восстанавливать Postgres можно только в приложение того же вида.', 'This line is right, because Postgres can only be restored into an application of the same kind.'),
    },
    concepts: ['cozy.restore-job'],
  },
  {
    id: 'cozy.q.c1-m7f-describe',
    kind: 'fill-command',
    // The empty PHASE column: goldens/1.8.0/transcripts/11-backup.txt.
    prompt: bi(
      'Утром команда видит, что ночной Plan создал задание, но резервной копии нет, а список заданий выглядит так:\n\n```\n$ kubectl get backupjobs -n tenant-academy\nNAME                      PHASE\norders-daily-29958240\n```\n\nДопишите команду, которая покажет, почему задание не началось.',
      'In the morning the team sees that the nightly Plan created a job but there is no backup, and the list of jobs looks like this:\n\n```\n$ kubectl get backupjobs -n tenant-academy\nNAME                      PHASE\norders-daily-29958240\n```\n\nComplete the command that shows why the job never started.',
    ),
    template: 'kubectl ___ -n tenant-academy orders-daily-29958240',
    answers: ['describe backupjob', 'describe backupjobs', 'describe backupjob.backups.cozystack.io', 'describe backupjobs.backups.cozystack.io', 'get backupjob -o yaml', 'get backupjobs -o yaml', 'get backupjob.backups.cozystack.io -o yaml', 'get backupjobs.backups.cozystack.io -o yaml'],
    misconceptions: [
      { match: '(^|kubectl\\s+)get\\s+backupjobs?(\\.backups\\.cozystack\\.io)?(\\s+-n\\b|\\s*$)', why: bi('`kubectl get` без `-o yaml` покажет только столбец PHASE, а он пустой. Причина записана в условии Ready, его выводит `kubectl describe backupjob`.', '`kubectl get` without `-o yaml` shows only the PHASE column, and it is empty. The cause is in the Ready condition, which `kubectl describe backupjob` prints.') },
      { match: '(^|kubectl\\s+)logs\\b', why: bi('Журналы через API тенанту недоступны, а пода у BackupJob нет, потому что это объект контроллера.', 'Logs are not available to the tenant through the API, and a BackupJob has no pod: it is a controller’s object.') },
    ],
    explain: bi('На эталонной платформе 1.8.0 эта команда показала, что причина `CredentialsProjectionPending` возникла из-за системного бакета без хранилища.', 'On the 1.8.0 reference platform this command showed that the cause `CredentialsProjectionPending` came from a system bucket with no object store behind it.'),
    concepts: ['cozy.backup-job'],
  },
  {
    id: 'cozy.q.c1-m7f-true',
    kind: 'multi',
    prompt: bi('Что верно о резервных копиях Postgres в Cozystack 1.8?', 'Which is true of Postgres backups in Cozystack 1.8? Select all that apply.'),
    options: [
      { id: 'wal', text: bi('значения `backup.enabled` включают архив журнала WAL', 'the values `backup.enabled` turn on the WAL archive'), correct: true, why: bi('Без архива журнала резервная копия даёт только состояние на момент базовой копии.', 'Without the WAL archive a backup gives only the state at the moment of the base backup.') },
      { id: 'first', text: bi('с `useSystemBucket: true` архив журнала начинает работать после первого BackupJob', 'with `useSystemBucket: true` the WAL archive starts working after the first BackupJob'), correct: true, why: bi('Контроллер подключает плагин barman-cloud при первой резервной копии, поэтому разовую копию заказывают сразу, а экземпляры базы при этом перезапускаются.', 'The controller attaches the barman-cloud plugin at the first backup, so a one-off backup is ordered right away, and the database instances restart at that moment.') },
      { id: 'admin', text: bi('BackupJob и RestoreJob может создавать уровень доступа `admin`', 'the `admin` access level may create BackupJobs and RestoreJobs'), correct: true, why: bi('Так показывает матрица доступа эталона 1.8.0; уровни `view` и `use` только читают.', 'That is what the access matrix of the 1.8.0 reference shows; `view` and `use` only read.') },
      { id: 'replica', text: bi('вторая реплика базы заменяет резервную копию', 'a second replica of the database replaces a backup'), why: bi('Реплика повторяет каждое изменение, в том числе ошибочное удаление.', 'A replica repeats every change, a wrong deletion included.') },
      { id: 'class', text: bi('команда сама создаёт BackupClass со своим бакетом', 'the team creates a BackupClass with its own bucket itself'), why: bi('BackupClass — объект на всю платформу, его заводит администратор платформы.', 'A BackupClass is a platform-wide object, and the platform administrator sets it up.') },
    ],
    concepts: ['cozy.wal-archive', 'cozy.backup-job', 'cozy.backup-class'],
  },
  mcq(
    'cozy.q.c1-m7f-latest',
    bi(
      'Сервис удалил строки в 14:05, а команда восстановила резервную копию в `orders-restored` без `recoveryTime`. Будут ли удалённые строки в новой базе?',
      'The service deleted rows at 14:05, and the team restored the backup into `orders-restored` without `recoveryTime`. Will the deleted rows be in the new database?',
    ),
    options(
      [bi('Нет, без времени база восстанавливается на конец архива, а он наступил после удаления', 'No, without a time the database is restored to the end of the archive, which came after the deletion'), bi('Чтобы получить строки, нужно `recoveryTime` раньше 14:05.', 'To get the rows, you need a `recoveryTime` before 14:05.')],
      [bi('Да, восстановление без времени возвращает состояние базы на момент последней базовой копии', 'Yes, a restore without a time returns the database to its state at the moment of the last base backup'), bi('С архивом журнала оператор проигрывает журнал после базовой копии до конца или до заданного времени.', 'With the WAL archive the operator replays the log after the base backup to the end or to the given time.')],
      [bi('Да, если базовая копия была сделана до 14:05', 'Yes, if the base backup was taken before 14:05'), bi('Базовая копия служит отправной точкой, а итоговое состояние определяет, до какого места проигран журнал.', 'The base backup is only the starting point, and the final state depends on how far the log is replayed.')],
    ),
    ['cozy.pitr'],
  ),
  mcq(
    'cozy.q.c1-m7f-vm',
    bi(
      'Команда хочет сохранять и машину `billing` со старой программой расчёта счетов. Что ей нужно сделать?',
      'The team also wants to back up the `billing` machine with the old invoicing program. What should it do?',
    ),
    options(
      [bi('Создать BackupJob или Plan с `kind: VMInstance` и тем же классом', 'Create a BackupJob or a Plan with `kind: VMInstance` and the same class'), bi('Объекты заказа те же, меняется только ссылка на приложение. Класс `cozy-default` сопоставляет VMInstance стратегию Velero.', 'The order objects are the same; only the application reference changes. The `cozy-default` class maps VMInstance to the Velero strategy.')],
      [bi('Установить Velero в тенант своими силами и настроить его на бакет', 'Install Velero into the tenant on its own and point it at the bucket'), bi('Velero работает как стратегия платформы, ставить его команде не нужно и нельзя.', 'Velero runs as a platform strategy; the team need not and cannot install it.')],
      [bi('Включить у VMInstance значения `backup`, как у базы', 'Turn on the `backup` values of the VMInstance, as for the database'), bi('Значения `backup` есть у Postgres для архива журнала, а у чарта машины их нет.', 'Postgres has `backup` values for the WAL archive, and the machine’s chart has none.')],
    ),
    ['cozy.velero', 'cozy.backup-class'],
  ),
  {
    id: 'cozy.q.c1-m7f-drill',
    kind: 'multi',
    prompt: bi('Что показывает проверочное восстановление, чего не покажет список готовых резервных копий?', 'What does a test restore show that a list of finished backups does not? Select all that apply.'),
    options: [
      { id: 'read', text: bi('что резервную копию можно прочитать и восстановить', 'that the backup can be read and restored'), correct: true, why: bi('Объект Backup в фазе Ready говорит, что резервная копия записана, но не то, что из неё удастся восстановить работающую базу.', 'A Backup in phase Ready says the backup was written, not that a working database can be restored from it.') },
      { id: 'time', text: bi('сколько времени займёт восстановление', 'how long a restore takes'), correct: true, why: bi('Это время нужно знать до сбоя, а не во время него.', 'You need to know that time before an outage, not during one.') },
      { id: 'fresh', text: bi('доходят ли до бакета изменения после базовой копии', 'whether the changes after the base backup reach the bucket'), correct: true, why: bi('Время базовой копии видно и в списке резервных копий, а сверка последних заказов с рабочей базой показывает, что архив журнала доходит до бакета.', 'The time of the base backup shows in the list of backups too, while comparing the latest orders with the working database shows that the WAL archive reaches the bucket.') },
      { id: 'quota', text: bi('что резервные копии не занимают квоту тенанта', 'that backups do not take up the tenant’s quota'), why: bi('Проверочное восстановление этого не проверяет, а проверочная база, наоборот, занимает квоту, пока её не удалили.', 'A test restore does not check that, and the test database does take up quota until it is deleted.') },
    ],
    concepts: ['cozy.restore-drill'],
  },
];

export const m7Final: Lesson = {
  id: 'cozystack-app-teams.m7-final',
  block: BLOCK,
  title: finalTitle(7),
  summary: bi('Тест модуля проверяет, как команда заказывает резервные копии и восстановление, читает их состояние и убеждается, что копии работают.', 'The module quiz checks how a team orders backups and restores, reads their state and makes sure the backups work.'),
  introduces: [],
  uses: ['cozy.wal-archive', 'cozy.pitr', 'cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.restore-job', 'cozy.velero', 'cozy.restore-drill'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» научилась сохранять базу `orders` и возвращать из резервной копии удалённые строки. Реплика повторяет ошибку в данных, поэтому от неё спасает только копия. Значения `backup` включают у Postgres архив журнала WAL, BackupJob заказывает разовую копию и оставляет объект Backup, Plan создаёт такие задания по расписанию, а RestoreJob восстанавливает копию в новое приложение, при необходимости на заданную секунду до ошибки, если журнал за эту секунду уже в бакете. Первая копия перезапускает экземпляры базы, а восстановление удаляет базу-цель и создаёт её заново. Куда и как сохранять, решает BackupClass, который заводит администратор платформы: базы сохраняет их оператор, а машины и диски сохраняет Velero. Копии проверяют проверочным восстановлением, а причину, по которой копия не создаётся, читают в условии Ready у BackupJob. Тест ниже проверяет всё это вместе; в следующем модуле команда запустит виртуальную машину со старой программой расчёта счетов.',
      'In this module the Orders team learned to back up the `orders` database and to bring deleted rows back from a backup. A replica repeats a mistake in the data, so only a backup saves you from it. The `backup` values turn on the WAL archive of Postgres, a BackupJob orders a one-off backup and leaves a Backup object, a Plan creates such jobs on a schedule, and a RestoreJob restores a backup into a new application, to a given second before the mistake if needed, provided the log for that second is already in the bucket. The first backup restarts the database instances, and a restore deletes the target database and creates it again. Where and how backups are kept is decided by the BackupClass the platform administrator sets up: databases are saved by their operator, machines and disks by Velero. Backups are checked with a test restore, and the reason a backup failed is read in the Ready condition of the BackupJob. The quiz below checks all of this together; in the next module the team starts a virtual machine with the old invoicing program.',
      'review',
    ),
    moduleQuiz(7, M7_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Выберите базу, которую ваша команда считает самой важной, и выясните три вещи: где лежат её резервные копии и сколько дней их хранят, когда её последний раз восстанавливали в проверочную базу и сколько времени это заняло, и кто узнает, если ночная копия не создастся. Если хотя бы на один из этих вопросов ответа нет, с него и стоит начать на следующей неделе.',
      'Now apply this to your own work. Pick the database your team considers the most important and find out three things: where its backups are kept and for how many days, when it was last restored into a test database and how long that took, and who will find out if a nightly backup is not made. If any of these questions has no answer, that is where to start next week.',
      'exit',
    ),
  ],
};
