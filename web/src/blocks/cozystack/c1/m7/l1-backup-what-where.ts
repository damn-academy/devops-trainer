// Module 7, lesson 1 «Что и куда сохранять». Why a replica is no backup;
// the two layers of Postgres backups in 1.8.0 (the WAL archive switched on by
// the chart values `backup`, and the orchestration of backups.cozystack.io:
// BackupClass with strategies per kind, BackupJob, Plan, RestoreJob); Velero
// for machines; point-in-time recovery. Facts: postgres chart README and
// values (backup.enabled, useSystemBucket, bootstrap), golden 11-backup.txt
// (the strategies of cozy-default), examples/backups/postgres (Plan,
// RestoreJob to a copy and with recoveryTime), the strategy template
// strategy-cnpg-default.yaml (retention 30d, s3://<bucket>/<ns>/<app>/), the
// tenant roles of backup-controller (admin creates plans, backupjobs,
// restorejobs) and golden 09-access-levels.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, more, options, quiz, src, summary, text } from './shared';

export const BACKUP_WHAT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m7-replica',
    bi(
      'В новой версии сервиса заказов оказалась ошибка, и сервис удалил из таблицы `orders` вчерашние строки. У базы `orders` два экземпляра. Поможет ли реплика вернуть строки?',
      'A new version of the order service had a bug, and the service deleted yesterday’s rows from the table `orders`. The database `orders` has two instances. Will the replica help get the rows back?',
    ),
    options(
      [bi('Нет, реплика повторяет каждое изменение основного экземпляра, в том числе удаление', 'No, the replica repeats every change of the primary, the deletion included'), bi('Реплика защищает от потери узла, а не от ошибки в данных. Вернуть строки может только копия, сделанная до удаления.', 'A replica protects against the loss of a node, not against a mistake in the data. Only a backup taken before the deletion can bring the rows back.')],
      [bi('Да, реплика отстаёт от основного экземпляра на несколько минут, и строки там ещё есть', 'Yes, the replica lags a few minutes behind the primary, and the rows are still there'), bi('CloudNativePG держит реплику как можно ближе к основному экземпляру, и удаление доходит до неё за доли секунды, а не за минуты.', 'CloudNativePG keeps the replica as close to the primary as it can, and the deletion reaches it in a fraction of a second, not minutes.')],
      [bi('Да, если переключить сервис на Service `postgres-orders-ro`', 'Yes, if the service is switched to the Service `postgres-orders-ro`'), bi('`-ro` ведёт на ту же реплику, в которой строк уже нет: сменился только адрес, а данные остались прежними.', '`-ro` leads to the same replica, where the rows are already gone: only the address changed, not the data.')],
    ),
    ['cozy.wal-archive'],
  ),
  {
    id: 'cozy.q.c1-m7-strategy',
    kind: 'match',
    prompt: bi(
      'Команда «Заказы» хочет сохранять копии всего, что у неё есть в тенанте `academy`. Сопоставьте приложение со стратегией, которую для него выбирает класс `cozy-default`.',
      'The Orders team wants backups of everything it has in tenant `academy`. Match each application with the strategy the class `cozy-default` picks for it.',
    ),
    pairs: [
      { id: 'pg', left: bi('Postgres `orders`', 'Postgres `orders`'), right: 'CNPG/cozy-default-cnpg' },
      { id: 'vm', left: bi('VMInstance `billing`', 'VMInstance `billing`'), right: 'Velero/cozy-default-velero-vminstance' },
      { id: 'k8s', left: bi('кластер Kubernetes `front`', 'Kubernetes cluster `front`'), right: 'Kubernetes/cozy-default-kubernetes' },
      { id: 'redis', left: bi('Redis `cache`', 'Redis `cache`'), right: 'Redis/cozy-default-redis' },
    ],
    explain: bi(
      'Класс один, а стратегии разные, потому что каждое приложение сохраняют своим способом: базу — средствами её оператора, машину — снимком её объектов и дисков через Velero, кластер — копией его ключей в etcd.',
      'There is one class but different strategies, because each application is saved in its own way: a database with its operator’s tools, a machine with a snapshot of its objects and disks through Velero, a cluster with a copy of its keys in etcd.',
    ),
    concepts: ['cozy.backup-class', 'cozy.velero'],
  },
  mcq(
    'cozy.q.c1-m7-who-schedules',
    bi(
      'Команда завела Plan `orders-daily` с расписанием `0 2 * * *`. Что происходит каждую ночь в 02:00?',
      'The team created the Plan `orders-daily` with the schedule `0 2 * * *`. What happens every night at 02:00?',
    ),
    options(
      [bi('Контроллер резервного копирования создаёт новый BackupJob для базы `orders`', 'The backup controller creates a new BackupJob for the database `orders`'), bi('Plan сам ничего не копирует: в назначенное время он порождает BackupJob, а дальше всё идёт так же, как при разовой копии.', 'A Plan copies nothing itself: at the set time it produces a BackupJob, and from there everything goes the same way as for a one-off backup.')],
      [bi('Kubernetes по расписанию плана запускает CronJob, созданный в пространстве имён тенанта', 'Kubernetes runs, on the plan’s schedule, a CronJob created in the tenant’s namespace'), bi('Расписание читает контроллер `backups.cozystack.io`, а не встроенный CronJob, и в пространстве имён тенанта никакого CronJob не появляется.', 'The schedule is read by the `backups.cozystack.io` controller, not by a built-in CronJob, and no CronJob appears in the tenant’s namespace.')],
      [bi('CloudNativePG начинает писать архив журнала WAL', 'CloudNativePG starts writing the WAL archive'), bi('Архив журнала пишется всё время, а не по расписанию. По расписанию делается базовая копия.', 'The WAL archive is written all the time, not on a schedule. The schedule makes a base backup.')],
      [bi('Контроллер удаляет копии старше 30 дней', 'The controller deletes backups older than 30 days'), bi('Срок хранения задаёт стратегия (`retentionPolicy: "30d"` у `cozy-default-cnpg`), а Plan задаёт только время новых копий.', 'The retention period is set by the strategy (`retentionPolicy: "30d"` in `cozy-default-cnpg`), while a Plan only sets when new backups are taken.')],
    ),
    ['cozy.backup-plan', 'cozy.backup-job'],
  ),
  mcq(
    'cozy.q.c1-m7-pitr',
    bi(
      'Базовая копия базы `orders` сделана в 02:00, архив журнала WAL пишется непрерывно, а в 14:05 сервис с ошибкой удалил строки. На какой момент команда может восстановить базу в новое приложение?',
      'A base backup of the database `orders` was taken at 02:00, the WAL archive is written continuously, and at 14:05 the buggy service deleted rows. To which moment can the team restore the database into a new application?',
    ),
    options(
      [bi('На любую секунду после 02:00, например на 14:04', 'To any second after 02:00, for example 14:04'), bi('Оператор берёт копию 02:00 и проигрывает журнал до заданного `recoveryTime`, поэтому база вернётся в состояние за минуту до ошибки.', 'The operator takes the 02:00 backup and replays the log up to the given `recoveryTime`, so the database returns to its state a minute before the bug.')],
      [bi('Только на 02:00, момент базовой копии', 'Only to 02:00, the moment of the base backup'), bi('Так было бы без архива журнала. С архивом базовая копия служит только отправной точкой.', 'That would be the case without the WAL archive. With the archive, the base backup is only the starting point.')],
      [bi('Только на 14:05, на момент последней записи в журнале', 'Only to 14:05, the moment of the last log entry'), bi('Восстановление на последний момент вернуло бы базу уже без строк. Момент задают сами, и он может быть любым внутри архива.', 'A restore to the latest moment would bring the database back already without the rows. The moment is chosen by the team, and it can be any point inside the archive.')],
    ),
    ['cozy.pitr', 'cozy.wal-archive'],
  ),
];

const VALUES = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  backup:
    enabled: true
    useSystemBucket: true`;

const STRATEGIES = `$ kubectl get backupclasses
NAME           AGE
cozy-default   12d

$ kubectl get backupclasses cozy-default -o jsonpath='{range .spec.strategies[*]}{.application.kind}{" -> "}{.strategyRef.kind}/{.strategyRef.name}{"\\n"}{end}'
Postgres -> CNPG/cozy-default-cnpg
MariaDB -> MariaDB/cozy-default-mariadb
Etcd -> Etcd/cozy-default-etcd
ClickHouse -> Altinity/cozy-default-altinity
MongoDB -> MongoDB/cozy-default-mongodb
RabbitMQ -> Rabbitmq/cozy-default-rabbitmq
Redis -> Redis/cozy-default-redis
Valkey -> Redis/cozy-default-redis
Kubernetes -> Kubernetes/cozy-default-kubernetes
Kafka -> Kafka/cozy-default-kafka
VMInstance -> Velero/cozy-default-velero-vminstance
VMDisk -> Velero/cozy-default-velero-vmdisk`;

const JOB = `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-adhoc
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders
  backupClassName: cozy-default`;

const PLAN = `apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata:
  name: orders-daily
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders
  backupClassName: cozy-default
  schedule:
    type: cron
    cron: "0 2 * * *"`;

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

export const backupWhatWhere: Lesson = {
  id: 'cozystack-app-teams.backup-what-where',
  block: BLOCK,
  title: bi('Что и куда сохранять', 'What to back up and where'),
  summary: bi(
    'Реплика базы не защищает от ошибки в данных, поэтому команде нужны копии. Для Postgres в Cozystack 1.8 их делают два механизма: значения `backup` включают архив журнала WAL, а объекты группы `backups.cozystack.io` заказывают копию (BackupJob), расписание (Plan) и восстановление (RestoreJob) по классу BackupClass, который выбирает стратегию для каждого вида приложения. Машины сохраняет Velero. Архив журнала позволяет восстановить базу на любую секунду после базовой копии.',
    'A database replica does not protect against a mistake in the data, so a team needs backups. For Postgres in Cozystack 1.8 two mechanisms make them: the `backup` values turn on the WAL archive, and objects of the `backups.cozystack.io` group order a backup (BackupJob), a schedule (Plan) and a restore (RestoreJob) by a BackupClass, which picks a strategy for each kind of application. Machines are saved by Velero. The WAL archive lets you restore a database to any second after a base backup.',
  ),
  introduces: ['cozy.wal-archive', 'cozy.pitr', 'cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.restore-job', 'cozy.velero'],
  uses: ['cozy.tenant', 'cozy.application', 'cozy.cloudnative-pg', 'cozy.bucket', 'cozy.seaweedfs', 'cozy.access-level', 'cozy.vminstance', 'cozy.vmdisk', 'cozy.tenant-kubernetes', 'k8s.etcd'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi, S.backupStrategies, S.cnpgBackup, S.cnpgRecovery, S.velero]),
  sections: [
    text(
      'hook',
      'Сервис заказов «Веллума» уже пишет в базу `orders` настоящие заказы. Если новая версия сервиса по ошибке удалит строки или кто-нибудь удалит само приложение, команде «Заказы» нужно вернуть данные, и вторая копия базы на соседнем узле здесь не поможет. Урок объясняет, какие копии делает Cozystack, куда он их кладёт и какими объектами команда заказывает копию, расписание и восстановление. В двух следующих лабораторных вы сделаете копию базы `orders` и восстановите из неё удалённые строки.',
      'Vellum’s order service already writes real orders into the database `orders`. If a new version of the service deletes rows by mistake or someone deletes the application itself, the Orders team must get the data back, and a second copy of the database on another node will not help here. This lesson explains which backups Cozystack makes, where it keeps them and which objects a team uses to order a backup, a schedule and a restore. In the next two labs you will back up the database `orders` and restore deleted rows from that backup.',
      'hook',
    ),
    text(
      'replica',
      'В модуле 3 вы видели, что у Postgres `orders` два экземпляра и что при отказе узла оператор CloudNativePG делает основным экземпляром реплику. Реплика защищает от потери сервера, но не от ошибки в данных: она повторяет каждое изменение основного экземпляра, в том числе неверное удаление, и делает это за доли секунды.',
      'In module 3 you saw that Postgres `orders` has two instances and that the CloudNativePG operator promotes the replica when a node fails. A replica protects against the loss of a server but not against a mistake in the data: it repeats every change of the primary, a wrong deletion included, and it does so within a fraction of a second.',
    ),
    quiz('check-replica', 'cozy.q.c1-m7-replica'),
    text(
      'wal',
      'Копию базы PostgreSQL складывают из двух частей. Базовая копия — это снимок файлов базы на какой-то момент, например в два часа ночи. Между базовыми копиями работает [[cozy.wal-archive|архив журнала WAL]]: PostgreSQL сначала записывает каждое изменение в журнал предзаписи (write-ahead log), а модуль barman-cloud оператора CloudNativePG отправляет закрытые сегменты этого журнала в бакет. Базовая копия вместе с журналом после неё даёт [[cozy.pitr|восстановление на момент времени]]: оператор берёт копию и проигрывает поверх неё журнал до заданной секунды.\n\nАрхив журнала включают значения `backup` самого приложения. На платформе, где администратор настроил общий бакет для копий, команде достаточно двух полей, а адрес бакета и ключи к нему платформа подставит сама:',
      'A PostgreSQL backup is made of two parts. A base backup is a snapshot of the database files at some moment, for example at two in the morning. Between base backups the [[cozy.wal-archive|WAL archive]] runs: PostgreSQL first writes every change to its write-ahead log, and the barman-cloud plugin of the CloudNativePG operator ships the closed segments of that log to a bucket. A base backup together with the log after it gives [[cozy.pitr|point-in-time recovery]]: the operator takes the backup and replays the log on top of it up to a given second.\n\nThe WAL archive is turned on by the application’s own `backup` values. On a platform where the administrator has set up a shared bucket for backups, two fields are enough for the team, and the platform fills in the bucket’s address and keys itself:',
    ),
    figure('values', VALUES),
    text(
      'values-note',
      'С полем `useSystemBucket: true` чарт не прописывает бакет в объект Cluster: модуль barman-cloud подключает контроллер резервного копирования, когда для базы впервые заказана копия. До первой копии журнал не уходит в бакет и копится на томе базы, поэтому документация чарта советует сразу после включения значений заказать разовую копию, и в лабораторной вы поступите так же.',
      'With `useSystemBucket: true` the chart does not write the bucket into the Cluster object: the backup controller attaches the barman-cloud plugin the first time a backup of the database is ordered. Until that first backup the log does not go to the bucket and piles up on the database’s volume, so the chart’s documentation advises ordering a one-off backup right after the values are set. That is what you will do in the lab.',
    ),
    text(
      'class',
      'Куда писать копии и каким способом, команда не решает сама. Это задаёт [[cozy.backup-class|BackupClass]], объект на всю платформу, который администратор платформы создаёт заранее. Класс сопоставляет каждому виду приложения стратегию: базы сохраняет их оператор, виртуальные машины и диски сохраняет [[cozy.velero|Velero]] вместе с данными томов, а кластер Kubernetes сохраняется копией своих ключей в etcd. Стратегия знает бакет: у класса `cozy-default` из поставки 1.8.0 это системный бакет `cozy-backups` в корневом тенанте, а копия базы ложится в нём под префиксом `<пространство имён>/<приложение>/` и хранится 30 дней. Вот какие стратегии назначает `cozy-default` на эталонной платформе:',
      'The team does not decide on its own where backups go and how they are made. That is set by a [[cozy.backup-class|BackupClass]], a platform-wide object the platform administrator creates in advance. The class maps each kind of application to a strategy: databases are saved by their operator, virtual machines and disks by [[cozy.velero|Velero]] together with the volumes’ data, and a Kubernetes cluster by a copy of its keys in etcd. The strategy knows the bucket: for the class `cozy-default` shipped with 1.8.0 it is the system bucket `cozy-backups` in the root tenant, and a database backup goes there under the prefix `<namespace>/<application>/` and is kept for 30 days. These are the strategies `cozy-default` assigns on the reference platform:',
    ),
    figure('strategies', STRATEGIES),
    quiz('check-strategy', 'cozy.q.c1-m7-strategy'),
    text(
      'job',
      'Саму копию команда заказывает объектом [[cozy.backup-job|BackupJob]] в пространстве имён своего тенанта: ссылка на приложение и имя класса. Создавать BackupJob, Plan и RestoreJob может уровень доступа `admin`, а уровни `view` и `use` только читают их и готовые копии. Контроллер ведёт BackupJob по фазам `Pending`, `Running` и `Succeeded` или `Failed`, а когда копия готова, создаёт объект Backup с тем же именем. На этот объект потом ссылается восстановление:',
      'The team orders the backup itself with a [[cozy.backup-job|BackupJob]] in its tenant’s namespace: a reference to the application and the name of a class. The `admin` access level may create BackupJobs, Plans and RestoreJobs, while `view` and `use` only read them and the finished backups. The controller walks a BackupJob through the phases `Pending`, `Running` and `Succeeded` or `Failed`, and when the copy is ready it creates a Backup object of the same name. A restore later refers to that object:',
    ),
    figure('job-code', JOB),
    text(
      'plan',
      'Разовая копия нужна перед рискованным изменением, а для ежедневной работы команда заводит [[cozy.backup-plan|Plan]], расписание в формате cron. Plan сам ничего не копирует: в назначенное время контроллер создаёт по нему новый BackupJob. Этот Plan делает копию базы `orders` каждую ночь в два часа:',
      'A one-off backup is for the moment before a risky change, while for everyday work the team sets up a [[cozy.backup-plan|Plan]], a schedule in cron format. A Plan copies nothing itself: at the set time the controller creates a new BackupJob from it. This Plan backs up the database `orders` every night at two o’clock:',
    ),
    figure('plan-code', PLAN),
    quiz('check-plan', 'cozy.q.c1-m7-who-schedules'),
    text(
      'restore',
      'Восстановление заказывают объектом [[cozy.restore-job|RestoreJob]] со ссылкой на Backup. Если не указать `targetApplicationRef`, данные вернутся в то же приложение и заменят текущие. Безопаснее восстанавливать в новое приложение того же вида: команда заранее заказывает пустой Postgres `orders-restored`, а RestoreJob наполняет его данными копии, и рабочая база при этом не меняется. Поле `options.recoveryTime` задаёт момент, на который нужно восстановить базу; без него база восстанавливается на последний момент, который есть в архиве:',
      'A restore is ordered with a [[cozy.restore-job|RestoreJob]] that refers to a Backup. Without `targetApplicationRef` the data goes back into the same application and replaces what is there. It is safer to restore into a new application of the same kind: the team first orders an empty Postgres `orders-restored`, and the RestoreJob fills it with the backup’s data, while the working database stays untouched. The field `options.recoveryTime` sets the moment to restore the database to; without it the database is restored to the latest moment the archive holds:',
    ),
    figure('restore-code', RESTORE),
    quiz('check-pitr', 'cozy.q.c1-m7-pitr'),
    ...more(
      text(
        'bootstrap',
        'Что RestoreJob делает с приложением `orders-restored`? Контроллер вписывает в его значения раздел `bootstrap`: `enabled: true`, имя исходного архива и время восстановления. Объект Cluster оператора CloudNativePG нельзя перевести с одного способа начальной загрузки на другой, поэтому контроллер удаляет Cluster и тома пустой базы, а чарт создаёт их заново уже с загрузкой из копии. Когда база догнала журнал до заданного момента, контроллер снимает `bootstrap.enabled`, и чарт выставляет пароли пользователей приложения. Тот же раздел `bootstrap` можно заполнить и вручную, без RestoreJob, указав в `oldName` имя исходной базы, но с RestoreJob ошибиться труднее.',
        'What does the RestoreJob do to the application `orders-restored`? The controller writes a `bootstrap` section into its values: `enabled: true`, the name of the source archive and the recovery time. A CloudNativePG Cluster object cannot be switched from one bootstrap method to another, so the controller deletes the Cluster and the volumes of the empty database, and the chart creates them again, this time bootstrapped from the backup. Once the database has replayed the log up to the given moment, the controller clears `bootstrap.enabled`, and the chart sets the passwords of the application’s users. The same `bootstrap` section can be filled in by hand, without a RestoreJob, by naming the source database in `oldName`, but a RestoreJob leaves less room for mistakes.',
      ),
    ),
    summary(
      'Реплика повторяет ошибку в данных, поэтому от неё спасает только копия. Для Postgres значения `backup.enabled` и `useSystemBucket` включают архив журнала WAL, а копии заказывают объекты `backups.cozystack.io`: BackupJob делает разовую копию и создаёт объект Backup, Plan по расписанию создаёт новые BackupJob, RestoreJob восстанавливает из Backup в то же или в новое приложение, при необходимости на заданную секунду. Куда и как сохранять, решает BackupClass, который настраивает администратор платформы: базы сохраняет их оператор, машины и диски сохраняет Velero.',
      'A replica repeats a mistake in the data, so only a backup saves you from it. For Postgres the values `backup.enabled` and `useSystemBucket` turn on the WAL archive, and backups are ordered with objects of `backups.cozystack.io`: a BackupJob makes a one-off backup and creates a Backup object, a Plan creates new BackupJobs on a schedule, and a RestoreJob restores from a Backup into the same or a new application, to a given second if needed. Where and how backups are kept is decided by the BackupClass the platform administrator sets up: databases are saved by their operator, machines and disks by Velero.',
    ),
  ],
};
