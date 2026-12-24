// Module 7, lesson 4 «Как проверить, что копии работают». A backup that was
// never restored promises nothing: the test restore into a separate app,
// the retention window of the strategy (retentionPolicy 30d in
// cozy-default-cnpg is a recovery window, as barman-cloud keeps the newest
// base backup older than it; CloudNativePG docs, Retention policies), and where
// to read why a backup failed: golden 11-backup.txt (a BackupJob with an
// empty phase, the condition Ready=False with reason
// CredentialsProjectionPending, no events, no Backup; the system bucket
// cozy-backups READY True WORKLOADS False because the root tenant has no
// SeaweedFS), the console's Backup Jobs list (screenshot 08).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from './shared';

export const BACKUP_CHECK_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m7-empty-phase',
    bi(
      'Через минуту после `kubectl apply` команда `kubectl get backupjobs -n tenant-academy` показывает у `orders-adhoc` пустой столбец PHASE, а событий у задания нет. Где искать причину?',
      'A minute after `kubectl apply`, `kubectl get backupjobs -n tenant-academy` shows an empty PHASE column for `orders-adhoc`, and the job has no events. Where do you look for the cause?',
    ),
    options(
      [bi('В условиях задания, где `kubectl describe backupjob` покажет условие Ready с причиной и сообщением', 'In the job’s conditions, where `kubectl describe backupjob` shows the Ready condition with a reason and a message'), bi('Контроллер резервного копирования пишет причину в условие Ready, а не в события и не в фазу, поэтому пустая фаза и пустой список событий ничего не говорят.', 'The backup controller writes the cause into the Ready condition, not into events and not into the phase, so an empty phase and an empty event list tell nothing.')],
      [bi('В журналах пода базы `postgres-orders-1`', 'In the logs of the database pod `postgres-orders-1`'), bi('До базы дело ещё не дошло: задание остановилось раньше, на подготовке учётных данных бакета. Кроме того, журналы пода через API тенанту недоступны.', 'Things never got as far as the database: the job stopped earlier, while preparing the bucket’s credentials. Besides, pod logs are not available to the tenant through the API.')],
      [bi('Ждать дальше, потому что резервная копия большой базы может стоять в очереди часами', 'Wait longer, because a backup of a large database may sit in a queue for hours'), bi('Пустая фаза значит, что контроллер ещё не начал резервное копирование, а почему, он пишет в условие Ready. Ждать, не прочитав условие, бессмысленно: если причина в бакете, копия не начнётся ни через час, ни через сутки.', 'An empty phase means the controller has not started the backup yet, and it writes the reason into the Ready condition. Waiting without reading the condition is pointless: if the cause is the bucket, the backup will not start in an hour or in a day.')],
    ),
    ['cozy.backup-job'],
  ),
  mcq(
    'cozy.q.c1-m7-who-fixes',
    bi(
      'В условии BackupJob стоит сообщение `source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found` с причиной `CredentialsProjectionPending`. Что может сделать команда «Заказы» с правами администратора тенанта `academy`?',
      'The BackupJob’s condition says `source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found`, reason `CredentialsProjectionPending`. What can the Orders team do with the permissions of the `academy` tenant’s administrator?',
    ),
    options(
      [bi('Передать сообщение администратору платформы', 'Pass the message to the platform administrator'), bi('Секрет и бакет лежат в `tenant-root`, куда у тенанта нет доступа. Бакет `cozy-backups` показывает `WORKLOADS False`, как бакет без SeaweedFS из модуля 6, и чинит это администратор платформы.', 'The secret and the bucket are in `tenant-root`, which the tenant cannot reach. The `cozy-backups` bucket shows `WORKLOADS False`, like the bucket without SeaweedFS in module 6, and the platform administrator fixes it.')],
      [bi('Создать секрет с таким именем у себя', 'Create a secret with that name in its own namespace'), bi('Контроллер ищет секрет в `tenant-root`, а не в пространстве имён тенанта. К тому же ни один уровень доступа тенанта не создаёт объекты Secret.', 'The controller looks for the secret in `tenant-root`, not in the tenant’s namespace. Besides, no tenant access level creates Secret objects.')],
      [bi('Заказать BackupJob ещё раз', 'Order the BackupJob once more'), bi('Новое задание упрётся в тот же класс и тот же бакет и остановится с той же причиной.', 'A new job hits the same class and the same bucket and stops with the same reason.')],
    ),
    ['cozy.backup-class', 'cozy.backup-job'],
  ),
  mcq(
    'cozy.q.c1-m7-retention',
    bi(
      'По правилам компании резервные копии базы заказов нужно хранить год, а класс `cozy-default` хранит их 30 дней. Что делает команда «Заказы»?',
      'Company rules say backups of the orders database must be kept for a year, while the `cozy-default` class keeps them for 30 days. What does the Orders team do?',
    ),
    options(
      [bi('Просит администратора платформы завести класс с другой стратегией и указывает его в BackupJob и Plan', 'Asks the platform administrator for a class with another strategy and names it in its BackupJobs and Plans'), bi('Срок хранения записан в стратегии, а стратегии и классы заводит администратор платформы; команда только выбирает класс.', 'The retention period is written in the strategy, and the platform administrator sets up strategies and classes; the team only picks a class.')],
      [bi('Вписывает в свой Plan срок хранения в один год', 'Writes a retention period of one year into its Plan'), bi('В Plan есть только ссылка на приложение, класс и расписание, а срока хранения там нет.', 'A Plan holds only the application reference, the class and the schedule; there is no retention period in it.')],
      [bi('Не удаляет объекты Backup, и резервные копии остаются доступными год', 'Does not delete the Backup objects, so the backups stay available for a year'), bi('Объект Backup может остаться в API, но файлы старше окна восстановления стратегия удаляет из бакета, и восстановить из такой резервной копии нечего.', 'A Backup object may stay in the API, but the strategy deletes the files older than the recovery window from the bucket, and there is nothing left to restore.')],
    ),
    ['cozy.backup-class', 'cozy.backup-plan'],
  ),
  {
    id: 'cozy.q.c1-m7-drill',
    kind: 'order',
    prompt: bi(
      'Расставьте по порядку шаги ежемесячного проверочного восстановления базы `orders`.',
      'Put the steps of the monthly test restore of the `orders` database in order.',
    ),
    steps: [
      { id: 'target', text: bi('заказать пустой Postgres `orders-restored`, в который пойдёт восстановление', 'order an empty Postgres `orders-restored` for the restore to go into') },
      { id: 'restore', text: bi('создать RestoreJob из последней резервной копии в уже созданную `orders-restored` и дождаться `Succeeded`', 'create a RestoreJob from the latest backup into the `orders-restored` you created and wait for `Succeeded`') },
      { id: 'check', text: bi('сравнить число строк и последние заказы с рабочей базой и записать, сколько заняло восстановление', 'compare the row count and the latest orders with the working database and note how long the restore took') },
      { id: 'clean', text: bi('удалить `orders-restored`, чтобы она не занимала квоту тенанта', 'delete `orders-restored` so that it does not take up the tenant’s quota') },
    ],
    explain: bi(
      'Проверочное восстановление проверяет всю цепочку: что резервная копия есть, что её можно прочитать, что данные в ней свежие и сколько времени уйдёт на восстановление, когда оно понадобится всерьёз.',
      'A test restore checks the whole chain: that the backup exists, that it can be read, that its data is fresh, and how long a restore takes when it is needed for real.',
    ),
    concepts: ['cozy.restore-drill', 'cozy.restore-job'],
  },
];

const GOLDEN = `$ kubectl get buckets.apps.cozystack.io -n tenant-root cozy-backups
NAME           READY   WORKLOADS   AGE   VERSION
cozy-backups   True    False       12d   05f500024cc2

$ kubectl apply -f backupjob-orders.yaml
backupjob.backups.cozystack.io/orders-adhoc created

# waited: 60 seconds

$ kubectl get backupjobs -n tenant-academy
NAME           PHASE
orders-adhoc

$ kubectl describe backupjob -n tenant-academy orders-adhoc | sed -n '/^Status:/,$p'
Status:
  Conditions:
    Last Transition Time:  2026-12-09T21:55:30Z
    Message:               source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found
    Reason:                CredentialsProjectionPending
    Status:                False
    Type:                  Ready
Events:                    <none>

$ kubectl get backups -n tenant-academy
No resources found in tenant-academy namespace.`;

export const backupCheck: Lesson = {
  id: 'cozystack-app-teams.backup-check',
  block: BLOCK,
  title: bi('Как проверить, что резервные копии работают', 'How to check that backups work'),
  summary: bi(
    'Резервной копии, которую ни разу не восстанавливали, доверять нельзя. Команда регулярно восстанавливает последнюю копию в отдельную базу и сверяет данные, знает срок хранения копий, который задаёт стратегия класса, и может прочитать, почему копия не создаётся: причина записана в условии Ready у BackupJob, а не в фазе и не в событиях.',
    'A backup that was never restored cannot be trusted. The team regularly restores the latest backup into a separate database and checks the data, knows the retention period set by the class’s strategy, and can read why a backup failed: the cause is in the Ready condition of the BackupJob, not in its phase and not in events.',
  ),
  introduces: ['cozy.restore-drill'],
  uses: ['cozy.backup-job', 'cozy.backup-class', 'cozy.backup-plan', 'cozy.restore-job', 'cozy.bucket', 'cozy.seaweedfs', 'cozy.root-tenant', 'cozy.tenant-quota', 'cozy.console'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.backupExamples, S.backupApi, S.backupStrategies, S.bucket, S.seaweedfs]),
  sections: [
    text(
      'hook',
      'Plan каждую ночь создаёт новый BackupJob, и через месяц у команды «Заказы» три десятка резервных копий. Это ещё не значит, что базу можно восстановить: копия могла не дописаться, бакет мог переполниться, а восстановление могло занимать три часа вместо получаса. Урок показывает, как команда убеждается, что копии работают, и где читать причину, когда копия не создаётся.',
      'The Plan creates a new BackupJob every night, and in a month the Orders team has thirty backups. That does not yet mean the database can be restored: a backup may not have been written to the end, the bucket may have filled up, and a restore may take three hours instead of half an hour. This lesson shows how the team makes sure the backups work and where to read the cause when a backup is not made.',
      'hook',
    ),
    text(
      'drill',
      'Чтобы узнать наверняка, что резервная копия годится, её нужно восстановить. [[cozy.restore-drill|Проверочное восстановление]] устраивают по расписанию, например раз в месяц, и делают так же, как в лабораторной: последнюю копию восстанавливают в отдельную базу `orders-restored`, сверяют с рабочей базой число строк и последние заказы, записывают, сколько заняло восстановление, и удаляют проверочную базу, чтобы она не занимала квоту тенанта. Записанное время пригодится, когда руководитель спросит, через сколько сервис заработает после потери данных: это время восстановления, которое в планах на случай аварии называют RTO (recovery time objective).',
      'The reliable way to know a backup is good is to restore it. A [[cozy.restore-drill|test restore]] is held on a schedule, for example once a month, and done the same way as in the lab: the latest backup is restored into a separate database `orders-restored`, the row count and the latest orders are compared with the working database, the restore time is noted, and the test database is deleted so that it does not take up the tenant’s quota. The noted time will come in handy when a manager asks how soon the service will be back after a data loss: this is the recovery time that disaster plans call the RTO (recovery time objective).',
    ),
    quiz('check-drill', 'cozy.q.c1-m7-drill'),
    text(
      'nightly',
      'О ночной резервной копии, которая не создалась, команда узнаёт раньше проверочного восстановления. Каждое задание, которое создал Plan, остаётся в пространстве имён тенанта, и в выводе `kubectl get backupjobs -n tenant-academy` у неудачного стоит фаза Failed, а причину называет условие Ready в `kubectl describe backupjob`. О неудачной копии базы Postgres контроллер копий событий не пишет, поэтому фазу последнего задания и возраст последней копии проверяет автоматическая проверка, которая сообщает команде, если ночью копия не появилась. Если же перестаёт работать архив журнала, в мониторинге тенанта, о котором рассказывает модуль 12, срабатывает правило CloudNativePG LastFailedArchiveTime, и Alerta пересылает оповещение команде.',
      'The team finds out about a failed nightly backup long before the next test restore. Every job the Plan created stays in the tenant’s namespace, and in the output of `kubectl get backupjobs -n tenant-academy` a failed one has the phase Failed, while the Ready condition in `kubectl describe backupjob` names the cause. The backup controller writes no events about a failed Postgres backup, so an automated check watches the phase of the latest job and the age of the latest backup and tells the team when no backup appeared overnight. If the WAL archive stops working, the CloudNativePG rule LastFailedArchiveTime fires in the tenant’s monitoring, which module 12 covers, and Alerta forwards the alert to the team.',
    ),
    text(
      'retention',
      'Резервные копии хранятся не вечно. Срок хранения задаёт стратегия класса, и у стратегии `cozy-default-cnpg` он записан как `retentionPolicy: "30d"`. Это окно восстановления: стратегия хранит в бакете столько базовых копий и журнала, чтобы базу можно было восстановить на любой момент последних 30 дней, а более старые файлы удаляет. Объекты Backup в API при этом могут остаться, поэтому для проверочного восстановления берут свежую копию, а не самую старую из списка. Plan срок хранения не меняет, а команда со своими правами не может изменить стратегию. Если по правилам компании копии заказов нужно хранить год, команда просит администратора платформы завести для неё класс с другой стратегией и указывает его имя в своих BackupJob и Plan.',
      'Backups are not kept forever. The retention period is set by the class’s strategy: for the `cozy-default-cnpg` strategy it is `retentionPolicy: "30d"`. That is a recovery window: the strategy keeps as many base backups and as much log in the bucket as it takes to restore the database to any moment of the last 30 days, and deletes older files. The Backup objects in the API may stay behind, so a test restore uses a recent backup rather than the oldest one in the list. A Plan does not change the retention period, and the team cannot change the strategy with its own permissions. If company rules say order backups must be kept for a year, the team asks the platform administrator for a class with another strategy and names it in its BackupJobs and Plans.',
    ),
    quiz('check-retention', 'cozy.q.c1-m7-retention'),
    text(
      'golden-intro',
      'Остаётся случай, когда резервная копия не создаётся вовсе. На эталонной платформе, где записывали материалы курса, сервис SeaweedFS не был включён ни в одном тенанте, поэтому у системного бакета `cozy-backups` нет хранилища. Эталон записан до того, как администраторы платформы «Веллума» включили хранилище в корневом тенанте, и показывает, что видит команда на платформе, где этого не сделали. Вот что увидела команда, которая заказала копию базы `orders` по классу `cozy-default`:',
      'One case remains: a backup that is never made at all. On the reference platform where the course materials were recorded, SeaweedFS was not enabled in any tenant, so the system bucket `cozy-backups` has no storage. The recording was made before Vellum’s platform administrators turned on storage in the root tenant, and it shows what a team sees on a platform where that was not done. This is what a team saw after ordering a backup of the `orders` database with the `cozy-default` class:',
    ),
    figure('golden', GOLDEN),
    text(
      'golden-read',
      'Через минуту у задания нет ни фазы, ни событий, и объекта Backup тоже нет. Причина записана в условии Ready, которое показывает `kubectl describe backupjob`, и в нём стоят причина `CredentialsProjectionPending` и сообщение `source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found`. Контроллер не нашёл в корневом тенанте секрет с ключами системного бакета, потому что бакет так и не получил хранилища. Первую команду вывода набрал администратор платформы, потому что тенант academy в `tenant-root` не заглядывает, и она подтверждает это тем же признаком, что и бакет в модуле 6: `READY True`, но `WORKLOADS False`. Консоль в списке «Backup Jobs» показывает у такого задания статус False. Исправить это команда не может, потому что секрет и бакет лежат в `tenant-root`. Она передаёт администратору платформы текст условия, а пока платформа не починена, база остаётся без резервных копий, и об этом стоит знать до выкладки новой версии, а не после ошибки.',
      'A minute later the job has neither a phase nor events, and there is no Backup object either. The cause is in the Ready condition shown by `kubectl describe backupjob`: the reason `CredentialsProjectionPending` and the message `source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found`. The controller did not find the secret with the system bucket’s keys in the root tenant, because the bucket never got storage. The platform administrator typed the first command of the output, because the academy tenant does not look into `tenant-root`, and it confirms this by the same sign as the bucket in module 6: `READY True` but `WORKLOADS False`. In the console’s Backup Jobs list such a job shows the status False. The team cannot fix it, because the secret and the bucket are in `tenant-root`. It passes the text of the condition to the platform administrator, and until the platform is fixed, the database has no backups, which is something to know before a new version ships rather than after a mistake.',
    ),
    quiz('check-golden', 'cozy.q.c1-m7-empty-phase', 'cozy.q.c1-m7-who-fixes'),
    summary(
      'Резервная копия считается рабочей, только когда её восстановили: раз в месяц команда восстанавливает последнюю копию в отдельную базу, сверяет данные, записывает время и удаляет проверочную базу. Срок хранения задаёт стратегия класса, у `cozy-default-cnpg` это окно восстановления в 30 дней. Если копия не создаётся, причина записана в условии Ready у BackupJob, которое показывает `kubectl describe backupjob`; когда она указывает на бакет или секрет в `tenant-root`, чинит администратор платформы.',
      'A backup counts as working only once it has been restored: once a month the team restores the latest backup into a separate database, checks the data, notes the time and deletes the test database. The retention period is set by the class’s strategy, a 30-day recovery window for `cozy-default-cnpg`. If a backup fails, the cause is in the Ready condition of the BackupJob, shown by `kubectl describe backupjob`; when it points to a bucket or a secret in `tenant-root`, the platform administrator fixes it.',
    ),
  ],
};
