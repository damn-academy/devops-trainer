// Module 5, lesson «Очереди задач в RabbitMQ». A task queue (one consumer per
// message, deleted after acknowledgement) and when RabbitMQ rather than
// Kafka; RabbitMQ in Cozystack: users with passwords set or generated in
// rabbitmq-<name>-<user>-credentials, vhosts with admin and readonly roles
// rendered as topology-operator User, Vhost and Permission objects, the
// Service rabbitmq-<name> and the default-user Secret; backups of definitions
// only. Facts: packages/apps/rabbitmq/values.yaml, templates/rabbitmq.yaml,
// README (Backups), packages/system/rabbitmq-rd/cozyrds/rabbitmq.yaml, and the live run
// goldens/1.8.0/workshop-2026-12-23/05-rabbitmq.txt (disk alarm, readonly user, 530 and 403).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, more, options, quiz, S, src, summary, text } from '../m4/shared';

export const RABBIT_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m5-which-broker',
    kind: 'match',
    prompt: bi('Сопоставьте задачу команды «Заказы» с приложением каталога, которое подходит для неё лучше.', 'Match each job of the Orders team with the catalog application that suits it better.'),
    pairs: [
      { id: 'invoice', left: bi('раздать задания на счета пяти копиям программы так, чтобы каждое задание выполнила одна копия', 'hand invoice tasks to five copies of the program so that each task is done by one copy'), right: 'RabbitMQ' },
      { id: 'fanout', left: bi('сообщить о новом заказе складу, аналитике и программе счетов, чтобы каждый прочитал событие в своём темпе', 'tell the warehouse, analytics and the invoicing program about a new order so that each reads the event at its own pace'), right: 'Kafka' },
      { id: 'ledger', left: bi('хранить сами заказы так, чтобы итог дня считался одним запросом, а платёж и заказ записывались в одной транзакции', 'store the orders themselves so that the day’s total is computed by a query and a payment is written together with its order in one transaction'), right: 'PostgreSQL' },
      { id: 'cache', left: bi('запомнить ответ медленного склада на пять минут', 'remember the slow warehouse’s response for five minutes'), right: 'Redis' },
    ],
    explain: bi('RabbitMQ отдаёт каждое сообщение одному исполнителю и удаляет его после подтверждения, Kafka хранит журнал событий, который читают несколько групп, Redis хранит в памяти данные, которые можно быстро получить заново, а сами заказы с запросами и транзакциями хранит PostgreSQL.', 'RabbitMQ gives each message to one worker and deletes it after acknowledgement, Kafka keeps an event log that several groups read, Redis keeps in memory data that can quickly be fetched again, and the orders themselves, with queries and transactions, are kept in PostgreSQL.'),
    concepts: ['cozy.rabbitmq', 'cozy.kafka'],
  },
  {
    id: 'cozy.q.c1-m5-vhost-rights',
    kind: 'multi',
    prompt: bi('В заказе RabbitMQ `jobs` пользователь `billing` указан в роли `admin` vhost `invoices`, пользователь `audit` — в роли `readonly`, а пользователь `reports` есть в `spec.users`, но ни в одной роли. Что из этого верно?', 'In the order of RabbitMQ `jobs` the `billing` user is in the `admin` role of the `invoices` vhost, the `audit` user is in the `readonly` role, and the `reports` user is in `spec.users` but in no role. Which is true?'),
    options: [
      { id: 'billing', text: bi('`billing` может объявить очередь в `invoices`, публиковать и читать сообщения', '`billing` can declare a queue in `invoices`, publish and read messages'), correct: true, why: bi('Роль `admin` даёт права настраивать, писать и читать всё в vhost.', 'The `admin` role gives the permissions to configure, write and read everything in the vhost.') },
      { id: 'audit', text: bi('`audit` может читать сообщения из уже объявленной очереди `invoices`', '`audit` can read messages from a queue already declared in `invoices`'), correct: true, why: bi('Роль `readonly` даёт только право читать.', 'The `readonly` role gives only read permission.') },
      { id: 'audit-pub', text: bi('`audit` может публиковать сообщения в `invoices`', '`audit` can publish messages to `invoices`'), why: bi('Для публикации нужно право писать, а у роли `readonly` его нет.', 'Publishing needs write permission, which the `readonly` role lacks.') },
      { id: 'reports', text: bi('`reports` может подключиться к `invoices`, раз он есть в списке пользователей', '`reports` can connect to `invoices`, since it is in the user list'), why: bi('Пользователь создан, но прав на vhost у него нет, и брокер откажет ему уже при подключении к `invoices`.', 'The user exists but has no permissions on the vhost, and the broker rejects it as soon as it connects to `invoices`.') },
    ],
    concepts: ['cozy.rabbitmq-vhost'],
  },
  mcq(
    'cozy.q.c1-m5-rabbit-secret',
    bi('Пароль пользователю `billing` в заказе RabbitMQ `jobs` не задали. Где сервис счетов возьмёт пароль?', 'The order of RabbitMQ `jobs` set no password for the `billing` user. Where will the invoicing service get the password?'),
    options(
      [bi('в секрете `rabbitmq-jobs-billing-credentials` через `tenantsecrets`', 'in the `rabbitmq-jobs-billing-credentials` secret through `tenantsecrets`'), bi('Чарт генерирует пароль и кладёт его вместе с именем пользователя в этот секрет, а секрет помечен как доступный тенанту.', 'The chart generates the password and puts it into this secret together with the user name, and the secret is marked as available to the tenant.')],
      [bi('выдаст запросом `mint` к Credentials API', 'it mints one with a `mint` request to the Credentials API'), bi('Credentials API в 1.8.0 есть только у Postgres.', 'In 1.8.0 only Postgres has the Credentials API.')],
      [bi('нигде, потому что без пароля в заказе пользователь не создаётся', 'nowhere, because without a password in the order the user is not created'), bi('Пользователь создаётся, а пароль для него генерирует чарт.', 'The user is created, and the chart generates a password for it.')],
    ),
    ['cozy.rabbitmq', 'cozy.app-credentials-secret'],
  ),
];

const RABBIT = `apiVersion: apps.cozystack.io/v1alpha1
kind: RabbitMQ
metadata:
  name: jobs
  namespace: tenant-academy
spec:
  replicas: 3
  size: 5Gi
  users:
    billing: {}
    audit: {}
    reports: {}
  vhosts:
    invoices:
      roles:
        admin:
        - billing
        readonly:
        - audit`;

export const rabbitmqJobs: Lesson = {
  id: 'cozystack-app-teams.rabbitmq-jobs',
  block: BLOCK,
  title: bi('Очереди задач в RabbitMQ', 'Task queues in RabbitMQ'),
  summary: bi(
    'Очередь задач отдаёт каждое задание одному исполнителю и возвращает его в очередь, если исполнитель завершился аварийно. Урок объясняет, когда команде нужен RabbitMQ, а когда Kafka, как в заказе RabbitMQ описать пользователей, vhost и их права и где взять пароли.',
    'A task queue gives each task to one worker and returns it to the queue if the worker crashes. The lesson explains when a team needs RabbitMQ rather than Kafka, how to describe users, vhosts and their permissions in a RabbitMQ order, and where to get the passwords.',
  ),
  introduces: ['cozy.rabbitmq', 'cozy.rabbitmq-vhost'],
  uses: ['cozy.kafka', 'cozy.redis-sentinel', 'cozy.app-credentials-secret', 'cozy.application', 'k8s.service'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.rabbitmq, S.rabbitmqChart, S.rabbitmqOperator, S.rabbitmqAccess]),
  sections: [
    text(
      'hook',
      'Программа расчёта счетов из модуля 4 работает медленно: на один счёт у неё уходит несколько секунд. Поэтому сервис заказов не ждёт её, а кладёт задание «выставить счёт по заказу 1042» в очередь, и пять копий программы разбирают задания по одному. Каждое задание должно быть выполнено, а если копия программы завершилась аварийно на середине, задание должно вернуться в очередь и достаться другой копии. Так работает очередь задач, и в каталоге Cozystack для неё есть RabbitMQ. Урок поможет выбрать между RabbitMQ и Kafka и описать в заказе пользователей и их права.',
      'The invoicing program from module 4 is slow: one invoice takes it several seconds. So the order service does not wait for it but puts the task “issue an invoice for order 1042” into a queue, and five copies of the program take the tasks one at a time. Each task must get done, and if a copy of the program crashes halfway, the task must return to the queue and go to another copy. That is how a task queue works, and the Cozystack catalog has RabbitMQ for it. The lesson helps you choose between RabbitMQ and Kafka and describe the users and their permissions in the order.',
      'hook',
    ),
    text(
      'idea',
      '[[cozy.rabbitmq|RabbitMQ]] отдаёт каждое сообщение из очереди одному потребителю. Потребитель подтверждает сообщение, когда выполнил задание, и только тогда брокер удаляет его из очереди. Если соединение с потребителем оборвалось раньше подтверждения, сообщение возвращается в очередь и достаётся другому потребителю. Поэтому задание может выполниться дважды: копия программы выставила счёт, но завершилась до подтверждения, и брокер отдал то же задание другой копии. Такую доставку называют «не меньше одного раза», и программа счетов должна узнавать повтор, например по номеру заказа, чтобы не выставить счёт дважды. Kafka устроена иначе: она хранит журнал, каждая группа потребителей читает все события, а прочитанное не удаляется. Поэтому для заданий, каждое из которых должен выполнить один исполнитель, берут RabbitMQ, а для событий, которые читают несколько сервисов или перечитывают позже, — Kafka.',
      '[[cozy.rabbitmq|RabbitMQ]] gives each message in a queue to one consumer. The consumer acknowledges the message once it has done the task, and only then does the broker delete it from the queue. If the connection to the consumer drops before the acknowledgement, the message returns to the queue and goes to another consumer. So a task may run twice: a copy of the program issued the invoice but crashed before acknowledging, and the broker gave the same task to another copy. This is called at-least-once delivery, and the invoicing program has to recognize a repeat, for example by the order number, so that it does not issue the invoice twice. Kafka works differently: it keeps a log, each consumer group reads all the events, and what has been read is not deleted. So for tasks that each must be done by one worker, you take RabbitMQ, and for events that several services read or reread later, Kafka.',
    ),
    quiz('check-which', 'cozy.q.c1-m5-which-broker'),
    text(
      'order',
      'Внутри одного брокера RabbitMQ очереди хранятся в [[cozy.rabbitmq-vhost|vhost]], отдельных пространствах со своими правами. В заказе Cozystack перечисляют пользователей и vhost, а права на vhost выдают ролями. Роль `admin` даёт права настраивать, писать и читать, то есть объявлять очереди, публиковать и получать сообщения, роль `readonly` — только читать, а пользователь без роли подключиться к vhost не сможет. Читать в RabbitMQ значит забирать сообщения из очереди, поэтому пользователь для аудита с ролью `readonly` может её опустошить. В заказе ниже три экземпляра брокера, vhost `invoices`, пользователь `billing` для сервиса счетов, `audit` для проверки и `reports`, которому прав на `invoices` не дали:\n\n```yaml\n' + RABBIT + '\n```\n\nТом каждого экземпляра заказан на 5\u00a0ГиБ не случайно. Оператор RabbitMQ задаёт порог свободного места на диске в 2\u00a0ГБ, а на томе 2\u00a0ГиБ после разметки свободно около 1,9\u00a0ГБ, поэтому каждый экземпляр сразу включает сигнал тревоги о нехватке места на диске (disk alarm), брокер блокирует соединения издателей, и публикация ждёт без ответа. По этому заказу чарт создаёт объекты RabbitmqCluster, User, Vhost и Permission, а операторы RabbitMQ настраивают по ним брокер. Пароль пользователя можно задать в заказе полем `password`, но тогда он хранится открытым текстом в самом заказе: его прочитает каждый, кто видит приложения тенанта, начиная с уровня `view`, и он попадёт в git вместе с манифестом. Поэтому поле оставляют пустым, и чарт генерирует пароль сам. Имя и пароль каждого пользователя лежат в секрете `rabbitmq-jobs-<пользователь>-credentials`, который тенант читает через `tenantsecrets`. Клиенты подключаются к Service `rabbitmq-jobs` по протоколу AMQP на порт 5672.\n\nТри экземпляра брокера ещё не значат, что очередь продолжит работать при отказе одного из них. Чарт Cozystack не задаёт тип очередей, поэтому очередь, которую объявит сервис, будет классической (classic): она хранится на одном экземпляре брокера и недоступна, пока этот экземпляр не вернётся. Очередь, которая должна работать при отказе экземпляра, сервис объявляет с аргументом `x-queue-type: quorum`, и RabbitMQ хранит её сообщения на нескольких экземплярах. Кроме того, сообщение записывается на диск, только если издатель отправил его постоянным (delivery mode 2), а подтверждения издателя (publisher confirms) сообщают ему, что брокер сообщение принял.',
      'Inside one RabbitMQ broker, queues are kept in [[cozy.rabbitmq-vhost|vhosts]], separate spaces with their own permissions. A Cozystack order lists users and vhosts, and permissions to a vhost are given by roles. The `admin` role gives the permissions to configure, write and read, that is, to declare queues, publish and consume messages, the `readonly` role only to read, and a user without a role cannot connect to the vhost. Reading in RabbitMQ means taking messages off the queue, so an audit user with the `readonly` role can empty it. The order below has three broker instances, the `invoices` vhost, the `billing` user for the invoicing service, `audit` for checks, and `reports`, which got no permissions on `invoices`:\n\n```yaml\n' + RABBIT + '\n```\n\nEach instance’s volume is 5\u00a0GiB for a reason. The RabbitMQ operator sets the free disk space limit to 2\u00a0GB, and a 2\u00a0GiB volume has about 1.9\u00a0GB free once formatted, so every instance raises the disk alarm at once, the broker blocks publishing connections, and a publish waits with no response. From this order the chart creates RabbitmqCluster, User, Vhost and Permission objects, and the RabbitMQ operators set up the broker from them. A user’s password can be set in the order with the `password` field, but then it is stored in plain text in the order itself: anyone who can see the tenant’s applications, from the `view` level up, can read it, and it goes into git together with the manifest. So the field is left empty, and the chart generates the password. The name and password of each user are in the secret `rabbitmq-jobs-<user>-credentials`, which the tenant reads through `tenantsecrets`. Clients connect to the Service `rabbitmq-jobs` over AMQP on port 5672.\n\nThree broker instances do not by themselves mean that a queue keeps working when one of them fails. The Cozystack chart sets no queue type, so a queue the service declares is a classic queue: it lives on one broker instance and is unavailable until that instance comes back. A queue that must keep working when an instance fails is declared by the service with the argument `x-queue-type: quorum`, and RabbitMQ keeps its messages on several instances. Besides, a message is written to disk only if the publisher sent it as persistent (delivery mode 2), and publisher confirms tell the publisher that the broker has accepted the message.',
    ),
    quiz('check-rights', 'cozy.q.c1-m5-vhost-rights', 'cozy.q.c1-m5-rabbit-secret'),
    ...more(
      text(
        'backup',
        'Резервная копия RabbitMQ, о которой пойдёт речь в модуле 7, сохраняет только описание брокера: vhost, пользователей, права, очереди и их привязки. Сами сообщения в копию не попадают, а восстановление добавляет недостающее и ничего не удаляет. Если сообщения в очередях нельзя терять, их сохранность обеспечивают на самом брокере: quorum-очереди, постоянные сообщения и подтверждения издателя. Снимков томов тенант не заказывает, а снимок работающего брокера из трёх экземпляров не согласован между ними, поэтому копия томов остаётся крайней мерой платформенной команды.',
        'A RabbitMQ backup, which module 7 covers, keeps only the broker’s definitions: vhosts, users, permissions, queues and their bindings. The messages themselves are not in the backup, and a restore adds what is missing and deletes nothing. If messages in the queues must not be lost, they are protected on the broker itself: quorum queues, persistent messages and publisher confirms. A tenant does not order volume snapshots, and a snapshot of a running three-instance broker is not consistent across the instances, so a copy of the volumes stays a last resort of the platform team.',
      ),
    ),
    summary(
      'RabbitMQ отдаёт каждое сообщение одному потребителю и удаляет его после подтверждения, поэтому подходит для очередей задач, а Kafka хранит журнал событий для нескольких читателей. В заказе RabbitMQ перечисляют пользователей и vhost, а права выдают ролями: `admin` настраивает, пишет и читает, `readonly` только читает, а пользователь без роли к vhost не подключится. Пароли обычно не задают в заказе, а берут сгенерированными из секретов `rabbitmq-<имя>-<пользователь>-credentials` через `tenantsecrets`, а подключаются к Service `rabbitmq-<имя>` на порт 5672.',
      'RabbitMQ gives each message to one consumer and deletes it after acknowledgement, so it fits task queues, while Kafka keeps an event log for several readers. A RabbitMQ order lists users and vhosts, and permissions are given by roles: `admin` configures, writes and reads, `readonly` only reads, and a user without a role cannot connect to the vhost. Passwords are usually not set in the order: they are generated and taken from the secrets `rabbitmq-<name>-<user>-credentials` through `tenantsecrets`, and clients connect to the `rabbitmq-<name>` Service on port 5672.',
    ),
  ],
};
