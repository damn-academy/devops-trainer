// Module 7, lesson 1 «Что и куда сохранять». Why a replica is no backup;
// the two layers of Postgres backups in 1.8.0 (the WAL archive switched on by
// the chart values `backup`, and the orchestration of backups.cozystack.io:
// BackupClass with strategies per kind, BackupJob, Plan); Velero for
// machines; what point-in-time recovery is. The restore itself (RestoreJob,
// recoveryTime, bootstrap) is the short lesson l2-restore-how before the
// restore lab. Facts: postgres chart README and values (backup.enabled,
// useSystemBucket), golden 11-backup.txt (the strategies of cozy-default),
// examples/backups/postgres (Plan), the strategy templates
// strategy-cnpg-default.yaml (retention 30d, s3://<bucket>/<ns>/<app>/) and
// strategy-kubernetes-default.yaml (etcd dump to the bucket plus Velero,
// only with velero.bslEnabled), internal/backupcontroller (the phase goes
// from empty to Running, cnpgstrategy_controller.go:678; Pending only under
// the restore lock, backupjob_restore_lock.go:143; attaching barman-cloud
// rolls every instance, condition PluginRolledOut/WaitingForPluginRollout
// while they restart, cnpgstrategy_controller.go:535-625 and the live run
// goldens/1.8.0/workshop-2026-12-23/09-backup-restore.txt), the tenant roles of backup-controller
// (admin creates plans, backupjobs, restorejobs) and golden
// 09-access-levels.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from './shared';

export const BACKUP_WHAT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m7-replica',
    bi(
      'В новой версии сервиса заказов оказалась ошибка, и сервис удалил из таблицы `orders` вчерашние строки. У базы `orders` два экземпляра. Поможет ли реплика вернуть строки?',
      'A new version of the order service had a bug, and the service deleted yesterday’s rows from the `orders` table. The `orders` database has two instances. Will the replica help get the rows back?',
    ),
    options(
      [bi('Нет, реплика повторяет каждое изменение основного экземпляра, в том числе удаление', 'No, the replica repeats every change of the primary, the deletion included'), bi('Реплика защищает от потери узла, а не от ошибки в данных. Вернуть строки может только резервная копия, сделанная до удаления.', 'A replica protects against the loss of a node, not against a mistake in the data. Only a backup taken before the deletion can bring the rows back.')],
      [bi('Да, реплика отстаёт от основного экземпляра на несколько минут, и строки там ещё есть', 'Yes, the replica lags a few minutes behind the primary, and the rows are still there'), bi('CloudNativePG старается, чтобы реплика отставала как можно меньше к основному экземпляру, и удаление доходит до неё за доли секунды, а не за минуты.', 'CloudNativePG keeps the replica as close to the primary as it can, and the deletion reaches it in a fraction of a second, not minutes.')],
      [bi('Да, если переключить сервис на Service `postgres-orders-ro`', 'Yes, if the service is switched to the `postgres-orders-ro` Service'), bi('`-ro` ведёт на ту же реплику, в которой строк уже нет: сменился только адрес, а данные остались прежними.', '`-ro` points to the same replica, where the rows are already gone: only the address changed, not the data.')],
    ),
    ['cozy.wal-archive'],
  ),
  {
    id: 'cozy.q.c1-m7-strategy',
    kind: 'match',
    prompt: bi(
      'Команда «Заказы» хочет сохранять резервные копии всего, что у неё есть в тенанте `academy`. Сопоставьте приложение со стратегией, которую для него выбирает класс `cozy-default`.',
      'The Orders team wants backups of everything it has in the `academy` tenant. Match each application with the strategy the `cozy-default` class picks for it.',
    ),
    pairs: [
      { id: 'pg', left: bi('Postgres `orders`', 'Postgres `orders`'), right: bi('базовая копия и архив журнала средствами оператора базы', 'a base backup and the log archive made with the database operator’s tools') },
      { id: 'vm', left: bi('VMInstance `billing`', 'VMInstance `billing`'), right: bi('объекты и снимки дисков, перенесённые Velero в бакет', 'objects and disk snapshots moved into the bucket by Velero') },
      { id: 'k8s', left: bi('кластер Kubernetes `front`', 'Kubernetes cluster `front`'), right: bi('снимок etcd вместе с копией объектов и томов через Velero', 'an etcd snapshot together with a copy of objects and volumes through Velero') },
      { id: 'redis', left: bi('Redis `cache`', 'Redis `cache`'), right: bi('задание, которое выгружает файл данных хранилища ключей в бакет', 'a job that uploads the key-value store’s data file into the bucket') },
    ],
    explain: bi(
      'Класс один, а стратегии разные, потому что каждое приложение сохраняют своим способом: базу — средствами её оператора, машину — снимком её объектов и дисков через Velero, а кластер — снимком его etcd вместе с копией объектов и томов через Velero.',
      'There is one class but different strategies, because each application is saved in its own way: a database with its operator’s tools, a machine with a snapshot of its objects and disks through Velero, and a cluster with a snapshot of its etcd together with a copy of its objects and volumes through Velero.',
    ),
    concepts: ['cozy.backup-class', 'cozy.velero'],
  },
  mcq(
    'cozy.q.c1-m7-who-schedules',
    bi(
      'Команда завела Plan `orders-daily` с расписанием `0 2 * * *`. Что происходит каждую ночь в 02:00?',
      'The team created the `orders-daily` Plan with the schedule `0 2 * * *`. What happens every night at 02:00?',
    ),
    options(
      [bi('Контроллер резервного копирования создаёт новый BackupJob для базы `orders`', 'The backup controller creates a new BackupJob for the `orders` database'), bi('Plan сам ничего не копирует: в назначенное время он порождает BackupJob, а дальше всё идёт так же, как при разовой резервной копии.', 'A Plan copies nothing itself: at the set time it produces a BackupJob, and from there everything goes the same way as for a one-off backup.')],
      [bi('Kubernetes по расписанию плана запускает CronJob, созданный в пространстве имён тенанта', 'Kubernetes runs, on the plan’s schedule, a CronJob created in the tenant’s namespace'), bi('Расписание читает контроллер `backups.cozystack.io`, а не встроенный CronJob, и в пространстве имён тенанта никакого CronJob не появляется.', 'The schedule is read by the `backups.cozystack.io` controller, not by a built-in CronJob, and no CronJob appears in the tenant’s namespace.')],
      [bi('CloudNativePG начинает писать архив журнала WAL', 'CloudNativePG starts writing the WAL archive'), bi('Архив журнала пишется всё время, а не по расписанию. По расписанию делается базовая копия.', 'The WAL archive is written all the time, not on a schedule. The schedule makes a base backup.')],
      [bi('Контроллер удаляет резервные копии старше 30 дней', 'The controller deletes backups older than 30 days'), bi('Сколько хранить резервные копии, задаёт стратегия (`retentionPolicy: "30d"` у `cozy-default-cnpg`), и старые файлы убирает она, а Plan задаёт только время новых копий.', 'How long backups are kept is set by the strategy (`retentionPolicy: "30d"` in `cozy-default-cnpg`), and the strategy removes old files, while a Plan only sets when new backups are taken.')],
    ),
    ['cozy.backup-plan', 'cozy.backup-job'],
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

export const backupWhatWhere: Lesson = {
  id: 'cozystack-app-teams.backup-what-where',
  block: BLOCK,
  title: bi('Что и куда сохранять', 'What to back up and where'),
  summary: bi(
    'Реплика базы не защищает от ошибки в данных, поэтому команде нужны резервные копии. Для Postgres в Cozystack 1.8 их делают два механизма: значения `backup` включают архив журнала WAL, а объекты группы `backups.cozystack.io` заказывают разовую копию (BackupJob) и расписание копий (Plan) по классу BackupClass, который выбирает стратегию для каждого вида приложения. Машины сохраняет Velero. Архив журнала позволяет потом восстановить базу на заданную секунду после базовой копии.',
    'A database replica does not protect against a mistake in the data, so a team needs backups. For Postgres in Cozystack 1.8 two mechanisms make them: the `backup` values turn on the WAL archive, and objects of the `backups.cozystack.io` group order a one-off backup (BackupJob) and a backup schedule (Plan) by a BackupClass, which picks a strategy for each kind of application. Machines are saved by Velero. The WAL archive later lets you restore a database to a given second after a base backup.',
  ),
  introduces: ['cozy.wal-archive', 'cozy.pitr', 'cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.velero'],
  uses: ['cozy.tenant', 'cozy.application', 'cozy.cloudnative-pg', 'cozy.bucket', 'cozy.seaweedfs', 'cozy.access-level', 'cozy.vminstance', 'cozy.vmdisk', 'cozy.tenant-kubernetes', 'k8s.etcd'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresBackups, S.backupExamples, S.backupApi, S.backupStrategies, S.cnpgBackup, S.velero]),
  sections: [
    text(
      'hook',
      'Сервис заказов «Веллума» уже пишет в базу `orders` настоящие заказы. Если новая версия сервиса по ошибке удалит строки или кто-нибудь удалит само приложение, команде «Заказы» нужно вернуть данные, и реплика базы на соседнем узле здесь не поможет. Урок объясняет, какие резервные копии делает Cozystack, куда он их кладёт и какими объектами команда заказывает копию и расписание копий. В следующей лабораторной вы сделаете копию базы `orders`, а восстановлению из неё посвящены урок и лабораторная после неё.',
      'Vellum’s order service already writes real orders into the `orders` database. If a new version of the service deletes rows by mistake or someone deletes the application itself, the Orders team must get the data back, and a replica of the database on another node will not help here. This lesson explains which backups Cozystack makes, where it keeps them and which objects a team uses to order a backup and a backup schedule. In the next lab you will back up the `orders` database, and the lesson and the lab after it are about restoring from that backup.',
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
      'Резервную копию базы PostgreSQL складывают из двух частей. Базовая копия — это снимок файлов базы на какой-то момент, например в два часа ночи. Между базовыми копиями работает [[cozy.wal-archive|архив журнала WAL]]: PostgreSQL сначала записывает каждое изменение в журнал предзаписи (write-ahead log), а плагин barman-cloud оператора CloudNativePG отправляет закрытые сегменты этого журнала в бакет. Базовая копия вместе с журналом после неё даёт [[cozy.pitr|восстановление на момент времени]]: оператор берёт копию и проигрывает поверх неё журнал до заданной секунды.\n\nАрхив журнала включается значениями `backup` самого приложения. На платформе, где администратор настроил общий бакет для копий, команде достаточно двух полей, а адрес бакета и ключи к нему платформа подставит сама:',
      'A PostgreSQL backup is made of two parts. A base backup is a snapshot of the database files at some moment, for example at two in the morning. Between base backups the [[cozy.wal-archive|WAL archive]] runs: PostgreSQL first writes every change to its write-ahead log, and the barman-cloud plugin of the CloudNativePG operator ships the closed segments of that log to a bucket. A base backup together with the log after it gives [[cozy.pitr|point-in-time recovery]]: the operator takes the backup and replays the log on top of it up to a given second.\n\nThe WAL archive is turned on by the application’s own `backup` values. On a platform where the administrator has set up a shared bucket for backups, two fields are enough for the team, and the platform fills in the bucket’s address and keys itself:',
    ),
    figure('values', VALUES),
    text(
      'values-note',
      'С полем `useSystemBucket: true` чарт не прописывает бакет в объект Cluster: контроллер резервного копирования подключает плагин barman-cloud, когда для базы впервые заказана копия. Модуль добавляет в каждый под базы ещё один контейнер, поэтому CloudNativePG по очереди перезапускает все экземпляры: сначала реплики, потом основной экземпляр, и пока он перезапускается, база не принимает запись. Копию контроллер начинает только после перезапуска, а до тех пор пишет в условия `PluginRolledOut` и `Ready` задания причину `WaitingForPluginRollout`. До первой копии журнал не уходит в бакет и копится на томе базы, поэтому документация чарта советует заказать разовую копию сразу после включения значений. Делать это лучше в спокойное время, а не за минуту до выкладки новой версии; в лабораторной вы так и поступите.',
      'With `useSystemBucket: true` the chart does not write the bucket into the Cluster object: the backup controller attaches the barman-cloud plugin the first time a backup of the database is ordered. The plugin adds one more container to every database pod, so CloudNativePG restarts all instances one by one, the replicas first and then the primary, and while the primary restarts, the database accepts no writes. The controller starts the backup only after the restart, and until then it records the reason `WaitingForPluginRollout` in the job’s `PluginRolledOut` and `Ready` conditions. Until that first backup the log does not go to the bucket and piles up on the database’s volume, so the chart’s documentation advises ordering a one-off backup right after the values are set. It is better done at a quiet time than a minute before a new version ships, and that is what you will do in the lab.',
    ),
    text(
      'class',
      'Куда писать резервные копии и каким способом, команда не решает сама. Это задаёт [[cozy.backup-class|BackupClass]], объект на всю платформу, который администратор платформы создаёт заранее. Класс сопоставляет каждому виду приложения стратегию: базы сохраняет их оператор, виртуальные машины и диски сохраняет [[cozy.velero|Velero]] вместе с данными томов, а кластер Kubernetes сохраняется снимком своего etcd вместе с копией объектов и томов через Velero; такая стратегия появляется, только если администратор платформы включил хранилище Velero. Стратегия знает бакет: у класса `cozy-default` из поставки 1.8.0 это системный бакет `cozy-backups` в корневом тенанте, а копия базы ложится в нём под префиксом `<пространство имён>/<приложение>/` и хранится 30 дней. Вот какие стратегии назначает `cozy-default` на эталонной платформе:',
      'The team does not decide on its own where backups go and how they are made. That is set by a [[cozy.backup-class|BackupClass]], a platform-wide object the platform administrator creates in advance. The class maps each kind of application to a strategy: databases are saved by their operator, virtual machines and disks by [[cozy.velero|Velero]] together with the volumes’ data, and a Kubernetes cluster by a snapshot of its etcd together with a copy of its objects and volumes through Velero; that strategy exists only if the platform administrator has turned on Velero’s storage. The strategy knows the bucket: for the `cozy-default` class shipped with 1.8.0 it is the system bucket `cozy-backups` in the root tenant, and a database backup goes there under the prefix `<namespace>/<application>/` and is kept for 30 days. These are the strategies `cozy-default` assigns on the reference platform:',
    ),
    figure('strategies', STRATEGIES),
    quiz('check-strategy', 'cozy.q.c1-m7-strategy'),
    text(
      'scope',
      'Дальше модуль отрабатывает резервные копии и восстановление только на базе Postgres: на ней видны оба слоя копии, архив журнала и восстановление на момент времени. Копии ClickHouse по стратегии Altinity и Kafka по стратегии Kafka заказываются тем же объектом BackupJob с тем же классом, но устроены по-своему, и в этом курсе их не разбирают.',
      'From here on the module practices backups and restores on the Postgres database only: it shows both layers of a backup, the WAL archive and point-in-time recovery. Backups of ClickHouse with the Altinity strategy and of Kafka with the Kafka strategy are ordered with the same BackupJob object and the same class, but they work in their own ways, and this course does not cover them.',
    ),
    text(
      'job',
      'Саму резервную копию команда заказывает объектом [[cozy.backup-job|BackupJob]] в пространстве имён своего тенанта, и в нём указывают ссылку на приложение и имя класса. Заказывать копии и восстановление может уровень доступа `admin`, а уровни `view` и `use` только читают эти объекты и готовые копии. Фаза у нового задания сначала пустая, потом контроллер переводит его в `Running` и в конце в `Succeeded` или `Failed`. Фазу `Pending` задание получает, только когда ждёт окончания восстановления того же приложения. Когда копия готова, контроллер создаёт объект Backup с тем же именем, и на этот объект потом ссылается восстановление:',
      'The team orders the backup itself with a [[cozy.backup-job|BackupJob]] in its tenant’s namespace: a reference to the application and the name of a class. The `admin` access level may order backups and restores, while `view` and `use` only read these objects and the finished backups. A new job starts with an empty phase, then the controller moves it to `Running` and finally to `Succeeded` or `Failed`. A job gets the `Pending` phase only while it waits for a restore of the same application to finish. When the copy is ready, the controller creates a Backup object of the same name, and a restore later refers to that object:',
    ),
    figure('job-code', JOB),
    text(
      'plan',
      'Разовая резервная копия нужна перед рискованным изменением, а для ежедневной работы команда заводит [[cozy.backup-plan|Plan]], расписание в формате cron. Plan сам ничего не копирует: в назначенное время контроллер создаёт по нему новый BackupJob. Этот Plan делает копию базы `orders` каждую ночь в 02:00 по UTC:',
      'A one-off backup is for the moment before a risky change, while for everyday work the team sets up a [[cozy.backup-plan|Plan]], a schedule in cron format. A Plan copies nothing itself: at the set time the controller creates a new BackupJob from it. This Plan backs up the `orders` database every night at 02:00 UTC:',
    ),
    figure('plan-code', PLAN),
    quiz('check-plan', 'cozy.q.c1-m7-who-schedules'),
    summary(
      'Реплика повторяет ошибку в данных, поэтому от неё спасает только резервная копия. Для Postgres значения `backup.enabled` и `useSystemBucket` включают архив журнала WAL, а копии заказывают объекты `backups.cozystack.io`: BackupJob делает разовую копию и создаёт объект Backup, а Plan по расписанию создаёт новые BackupJob. Первая копия перезапускает экземпляры базы, потому что контроллер подключает к ним плагин barman-cloud. Куда и как сохранять, решает BackupClass, который настраивает администратор платформы: базы сохраняет их оператор, машины и диски сохраняет Velero.',
      'A replica repeats a mistake in the data, so only a backup saves you from it. For Postgres the values `backup.enabled` and `useSystemBucket` turn on the WAL archive, and backups are ordered with objects of `backups.cozystack.io`: a BackupJob makes a one-off backup and creates a Backup object, and a Plan creates new BackupJobs on a schedule. The first backup restarts the database instances, because the controller attaches the barman-cloud plugin to them. Where and how backups are kept is decided by the BackupClass the platform administrator sets up: databases are saved by their operator, machines and disks by Velero.',
    ),
  ],
};
