// Module 6, lesson 1 «Класс, стратегии и что не покрыто». The BackupClass
// cozy-default and its routes (stand-c2-2026-12-24/03: twelve kinds, Postgres
// to CNPG, VMInstance and VMDisk to Velero); FoundationDB intentionally not
// bound (packages/system/backupstrategy-controller/templates/backupclass-default.yaml:95–101);
// Kafka saved as topic metadata and RabbitMQ as definitions, no messages
// (stand-luks-2026-12-24/04); Redis as an RDB snapshot
// (internal/backupcontroller/redisstrategy_controller.go:245); a class of
// one's own as a list of routes with parameters that must not hold secrets
// (api/backups/v1alpha1/backupclass_types.go:49–75). Where the backups live:
// every default strategy writes into the bucket cozy-backups, which the
// platform orders in SeaweedFS of tenant-root
// (packages/system/backupstrategy-controller/values.yaml:77–96); an external
// S3 is set in backupStorage of the platform package, with provisionBucket:
// false and the credentials Secret managed by the administrator
// (packages/core/platform/values.yaml:870–879; values.yaml of the controller
// :83–86).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const CLASS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-class-route',
    bi('Клиент спрашивает, можно ли копировать его FoundationDB классом `cozy-default`. Что ответить?', 'A customer asks whether their FoundationDB can be backed up with the class `cozy-default`. What is the answer?'),
    options(
      [bi('Нет, потому что в `cozy-default` нет маршрута для FoundationDB', 'No, because `cozy-default` has no route for FoundationDB'), bi('Маршрут убран намеренно, потому что восстановление FoundationDB через этот класс пока не работает. Стратегия есть, и администратор кластера может подключить её в своём классе.', 'The route is left out on purpose, because restoring FoundationDB through this class does not work yet. The strategy exists, and a cluster administrator can wire it into a custom class.')],
      [bi('Да, класс `cozy-default` покрывает все приложения каталога платформы', 'Yes, the `cozy-default` class covers every application in the platform catalog'), bi('Класс покрывает двенадцать видов, и FoundationDB среди них нет.', 'The class covers twelve kinds, and FoundationDB is not among them.')],
      [bi('Да, через Velero, как машины', 'Yes, through Velero, like machines'), bi('Velero в `cozy-default` получает только VMInstance и VMDisk.', 'In `cozy-default` Velero gets only VMInstance and VMDisk.')],
    ),
    ['cozy.backup-class', 'cozy.backup-strategy'],
  ),
  mcq(
    'cozy.q.c2-class-kafka',
    bi('Nordline сделал копию Kafka `events` классом `cozy-default`, а потом потерял топик `orders` с пятью сообщениями. Что вернёт восстановление?', 'Nordline backed up its Kafka `events` with the class `cozy-default` and then lost the topic `orders` with five messages. What does a restore bring back?'),
    options(
      [bi('Описание топика без сообщений', 'The topic’s description without messages'), bi('Стратегия Kafka сохраняет только описания топиков с числом разделов, реплик и настройками. Сообщений в копии нет.', 'The Kafka strategy saves only topic descriptions with partitions, replicas and settings. The backup holds no messages.')],
      [bi('Топик со всеми пятью сообщениями', 'The topic with all five messages'), bi('На платформе Cozystack 1.8.0 в файле копии не нашлось ни одного сообщения.', 'On Cozystack 1.8.0 the backup file held not a single message.')],
      [bi('Ничего, потому что класс не копирует Kafka', 'Nothing, because the class does not back up Kafka'), bi('Маршрут для Kafka в классе есть, но копирует он только описания.', 'The class has a route for Kafka, but it copies only descriptions.')],
    ),
    ['cozy.backup-strategy'],
  ),
  mcq(
    'cozy.q.c2-class-secret',
    bi('Для отдельного бакета клиента команда пишет свой BackupClass. Где хранить ключи доступа к бакету?', 'For a customer’s separate bucket the team writes a custom BackupClass. Where do the bucket’s access keys go?'),
    options(
      [bi('В Secret, на который ссылается шаблон стратегии', 'Into a Secret that the strategy template refers to'), bi('Параметры класса копируются в статус Backup, который читает клиент, поэтому секреты в них записывать нельзя.', 'The class parameters are copied into the Backup status, which the customer can read, so secrets must not go into them.')],
      [bi('В `parameters` маршрута класса рядом с именем бакета и адресом', 'Into the route’s `parameters` in the class, next to the bucket name and endpoint'), bi('Значения `parameters` попадают в статус каждого Backup и видны клиенту.', 'The values of `parameters` end up in every Backup’s status and are visible to the customer.')],
      [bi('В аннотации BackupJob', 'Into an annotation of the BackupJob'), bi('BackupJob создаёт клиент, а доступ к бакету настраивает платформенная команда.', 'The customer creates the BackupJob, while access to the bucket is set up by the platform team.')],
    ),
    ['cozy.backup-class'],
  ),
];

/** stand-c2-2026-12-24/03: the routes of cozy-default. */
const ROUTES = `$ kubectl get backupclass cozy-default -o jsonpath='{range .spec.strategies[*]}{.application.kind}{"  ->  "}{.strategyRef.kind}/{.strategyRef.name}{"\\n"}{end}'
Postgres  ->  CNPG/cozy-default-cnpg
MariaDB  ->  MariaDB/cozy-default-mariadb
Etcd  ->  Etcd/cozy-default-etcd
ClickHouse  ->  Altinity/cozy-default-altinity
MongoDB  ->  MongoDB/cozy-default-mongodb
RabbitMQ  ->  Rabbitmq/cozy-default-rabbitmq
Redis  ->  Redis/cozy-default-redis
Valkey  ->  Redis/cozy-default-redis
Kubernetes  ->  Kubernetes/cozy-default-kubernetes
Kafka  ->  Kafka/cozy-default-kafka
VMInstance  ->  Velero/cozy-default-velero-vminstance
VMDisk  ->  Velero/cozy-default-velero-vmdisk`;

/** stand-luks-2026-12-24/04: what the Kafka backup holds after five messages went into topic orders. */
const KAFKA = `$ kubectl exec -n tenant-cozystand-brokers s3get -- aws --endpoint-url https://s3.vellum.cloud.example.org s3 cp s3://bucket-7c1457c2-9338-4ae3-ab1a-e46faeaf620e/tenant-cozystand-brokers/events/events-adhoc/kafka-metadata.txt -
T	orders	3	1
C	orders	retention.ms	86400000

$ kubectl exec -n tenant-cozystand-brokers s3get -- aws --endpoint-url https://s3.vellum.cloud.example.org s3 cp s3://bucket-7c1457c2-9338-4ae3-ab1a-e46faeaf620e/tenant-cozystand-brokers/events/events-adhoc/kafka-metadata.txt - | grep -c -E 'order-[0-9]'
0
[exit code 1]`;

export const backupClass: Lesson = {
  id: `${BLOCK}.backup-class`,
  block: BLOCK,
  title: bi('Класс резервного копирования, его стратегии и что он не покрывает', 'The backup class, its strategies and what it does not cover'),
  summary: bi(
    'Класс `cozy-default` связывает двенадцать видов приложений со стратегиями копирования. FoundationDB и виды без маршрута он не копирует, а для Kafka и RabbitMQ сохраняет только описания, без сообщений. Свой класс для отдельного бакета собирают из тех же маршрутов и не записывают секретов в параметры.',
    'The class `cozy-default` ties twelve application kinds to backup strategies. It does not back up FoundationDB or kinds without a route, and for Kafka and RabbitMQ it saves only descriptions, without messages. A custom class for a separate bucket is built from the same routes, with no secrets in the parameters.',
  ),
  introduces: ['cozy.backup-strategy'],
  uses: ['cozy.backup-class', 'cozy.backup-job', 'cozy.velero', 'cozy.catalog'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.backupClassDefault, S.backupClassTypes, S.redisStrategy, S.rabbitmqStrategy, S.platformValues, S.backupDocs]),
  sections: [
    text(
      'hook',
      'Nordline хочет записать в договор, что платформа хранит копии всех его приложений. Прежде чем обещать, платформенной команде нужно знать, какие приложения платформа копирует, что попадает в копию и что останется за её пределами. К концу модуля вы будете ставить базы клиентов на копирование по плану в UTC, находить неработающий план и восстанавливать удалённую базу и машину; это проверят лабораторные и тест модуля.',
      'Nordline wants its contract to say that the platform keeps backups of all its applications. Before promising, the platform team needs to know which applications the platform can back up, what goes into a backup and what stays outside it. By the end of the module you will put customers’ databases on backups with a plan in UTC, find a plan that does not work and restore a deleted database and a machine; the labs and the module quiz check this.',
      'hook',
    ),
    text(
      'routes',
      'В курсе для команд приложений вы [заказывали копии](' + c1Link('backup-what-where') + ') со стороны клиента. Со стороны платформы за копиями стоит класс BackupClass `cozy-default`, один на всю платформу. Он перечисляет маршруты: каждый связывает вид приложения со [[cozy.backup-strategy|стратегией]], которая знает, как этот вид сохранить и восстановить. Postgres копирует стратегия CloudNativePG (объект `CNPG`), машины и диски — стратегия Velero, а Valkey копирует та же стратегия, что и Redis:',
      'In the course for application teams you [ordered backups](' + c1Link('backup-what-where') + ') from the customer’s side. On the platform’s side the backups rest on the BackupClass `cozy-default`, one for the whole platform. It lists routes: each ties an application kind to a [[cozy.backup-strategy|strategy]] that knows how to save and restore this kind. Postgres is backed up by the CloudNativePG strategy (the `CNPG` object), machines and disks by Velero, and Valkey by the same strategy as Redis:',
    ),
    figure('routes-out', ROUTES),
    text(
      'gaps',
      'Всё, чего нет в этом списке, класс не копирует. FoundationDB убран из класса намеренно: стратегия для него поставляется, но восстановление через оператор FoundationDB пока не получает ключей от хранилища копий, и администратор кластера может подключить её только в своём классе. NATS, бакеты и другие виды без маршрута стратегии не имеют вовсе. Поэтому обещание «копируем всё» платформенная команда сверяет с этим списком.',
      'The class does not back up anything missing from this list. FoundationDB is left out of the class on purpose: its strategy is shipped, but a restore through the FoundationDB operator does not yet get the keys to the backup storage, and a cluster administrator can wire it in only in a custom class. NATS, buckets and other kinds without a route have no strategy at all. So the platform team checks the promise “we back up everything” against this list.',
    ),
    quiz('check-routes', 'cozy.q.c2-class-route'),
    text(
      'content',
      'Маршрут в классе ещё не значит, что копия содержит данные. Для Kafka стратегия сохраняет описания топиков, их разделы, реплики и настройки, а для RabbitMQ файл `definitions.json` с пользователями, виртуальными хостами, правами и очередями. Сообщений нет ни в той, ни в другой копии. На платформе Cozystack 1.8.0 в Kafka записали пять сообщений, и в копии не нашлось ни одного. Стратегия Redis сохраняет снимок RDB, а Velero сохраняет машины вместе с данными дисков:',
      'A route in the class does not guarantee that the backup holds data. For Kafka the strategy saves topic descriptions, their partitions, replicas and settings, and for RabbitMQ the file `definitions.json` with users, virtual hosts, permissions and queues. Neither backup holds messages. On Cozystack 1.8.0 five messages were written to Kafka, and the backup held none of them. Redis is saved by its strategy as an RDB snapshot, and machines are saved by Velero together with their disks’ data:',
    ),
    figure('kafka', KAFKA),
    quiz('check-content', 'cozy.q.c2-class-kafka'),
    text(
      'own',
      'Если копии клиента нужно хранить в отдельном бакете, команда пишет свой BackupClass из тех же маршрутов и задаёт в поле `parameters` маршрута значения, которые подставляет шаблон стратегии. По коду 1.8.0 параметры класса копируются в статус каждого Backup, а этот статус читает клиент. Поэтому ключи доступа к бакету хранят в Secret, на который ссылается шаблон стратегии, а в параметрах оставляют только имена.',
      'If a customer’s backups have to be kept in a separate bucket, the team writes a custom BackupClass from the same routes and puts the values that the strategy template fills in into each route’s `parameters` field. In the 1.8.0 code the class parameters are copied into the status of every Backup, and the customer reads that status. So the bucket’s access keys go into a Secret that the strategy template refers to, and the parameters keep only names.',
    ),
    quiz('check-own', 'cozy.q.c2-class-secret'),
    text(
      'where',
      'Обещая копии в договоре, платформенная команда должна знать и то, где они лежат. По умолчанию все стратегии класса `cozy-default` пишут в один бакет `cozy-backups`, который платформа заказывает в хранилище SeaweedFS тенанта `tenant-root` на той же платформе. Если пропадёт платформа или её хранилище, копии пропадут вместе с данными, которые они должны были спасти. Поэтому, прежде чем записать копии в договор, хранилище выносят за пределы платформы. Для этого в значении `backupStorage` пакета платформы `cozystack.cozystack-platform` задают адрес внешнего S3 и `provisionBucket: false`, чтобы платформа не заказывала бакет в SeaweedFS, а Secret с ключами доступа к внешнему бакету администратор кластера создаёт сам.',
      'When backups go into a contract, the platform team also has to know where they live. By default every strategy of the class `cozy-default` writes into one bucket, `cozy-backups`, which the platform orders in the SeaweedFS storage of `tenant-root` on the same platform. If the platform or its storage is lost, the backups are lost together with the data they were meant to save. So before backups are written into a contract, their storage is moved outside the platform. To do this, set the address of an external S3 and `provisionBucket: false` in the `backupStorage` value of the platform package `cozystack.cozystack-platform`, so that the platform does not order a bucket in SeaweedFS; the cluster administrator creates the Secret with the external bucket’s access keys by hand.',
    ),
    summary(
      'Класс `cozy-default` связывает двенадцать видов приложений со стратегиями копирования, и всё, чего в нём нет, включая FoundationDB, он не копирует. Для Kafka и RabbitMQ копия хранит только описания топиков, очередей и пользователей, без сообщений, для Redis — снимок RDB, а для машин — объекты и данные дисков. Свой класс собирают из тех же маршрутов, а секреты хранят в Secret, потому что параметры класса видны клиенту в статусе Backup. По умолчанию копии лежат в бакете `cozy-backups` на той же платформе, поэтому для обещания в договоре их выносят во внешний S3 значением `backupStorage` пакета платформы.',
      'The class `cozy-default` ties twelve application kinds to backup strategies, and whatever it lacks, FoundationDB included, it does not back up. For Kafka and RabbitMQ the backup keeps only descriptions of topics, queues and users, without messages, for Redis an RDB snapshot, and for machines the objects and the disks’ data. A custom class is built from the same routes, and secrets stay in a Secret, because the class parameters are visible to the customer in the Backup status. By default the backups live in the bucket `cozy-backups` on the same platform, so for a promise in a contract they are moved to an external S3 with the value `backupStorage` of the platform package.',
    ),
  ],
};
