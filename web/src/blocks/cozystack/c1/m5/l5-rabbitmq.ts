// Module 5, lesson «Очереди задач в RabbitMQ». A task queue (one consumer per
// message, deleted after acknowledgement) and when RabbitMQ rather than
// Kafka; RabbitMQ in Cozystack: users with passwords set or generated in
// rabbitmq-<name>-<user>-credentials, vhosts with admin and readonly roles
// rendered as topology-operator User, Vhost and Permission objects, the
// Service rabbitmq-<name> and the default-user Secret; backups of definitions
// only. Facts: packages/apps/rabbitmq/values.yaml, templates/rabbitmq.yaml,
// README (Backups), packages/system/rabbitmq-rd/cozyrds/rabbitmq.yaml. No
// golden exists for RabbitMQ, so the lesson shows a manifest, not output.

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
      { id: 'cache', left: bi('запомнить ответ медленного склада на пять минут', 'remember the slow warehouse’s answer for five minutes'), right: 'Redis' },
    ],
    explain: bi('RabbitMQ отдаёт каждое сообщение одному исполнителю и удаляет его после подтверждения, Kafka хранит журнал событий, который читают несколько групп, Redis держит в памяти данные, которые можно быстро получить заново, а сами заказы с запросами и транзакциями хранит PostgreSQL.', 'RabbitMQ gives each message to one worker and deletes it after acknowledgement, Kafka keeps an event log that several groups read, Redis keeps in memory data that can quickly be fetched again, and the orders themselves, with queries and transactions, are kept in PostgreSQL.'),
    concepts: ['cozy.rabbitmq', 'cozy.kafka'],
  },
  {
    id: 'cozy.q.c1-m5-vhost-rights',
    kind: 'multi',
    prompt: bi('В заказе RabbitMQ `jobs` пользователь `billing` указан в роли `admin` vhost `invoices`, пользователь `audit` — в роли `readonly`, а пользователь `reports` есть в `spec.users`, но ни в одной роли. Что из этого верно? Выберите все верные ответы.', 'In the order of RabbitMQ `jobs` the user `billing` is in the `admin` role of the vhost `invoices`, the user `audit` is in the `readonly` role, and the user `reports` is in `spec.users` but in no role. Which is true? Select all that apply.'),
    options: [
      { id: 'billing', text: bi('`billing` может объявить очередь в `invoices`, публиковать и читать сообщения', '`billing` can declare a queue in `invoices`, publish and read messages'), correct: true, why: bi('Роль `admin` даёт права настраивать, писать и читать всё в vhost.', 'The `admin` role gives the rights to configure, write and read everything in the vhost.') },
      { id: 'audit', text: bi('`audit` может читать сообщения из уже объявленной очереди `invoices`', '`audit` can read messages from a queue already declared in `invoices`'), correct: true, why: bi('Роль `readonly` даёт только право читать.', 'The `readonly` role gives only the right to read.') },
      { id: 'audit-pub', text: bi('`audit` может публиковать сообщения в `invoices`', '`audit` can publish messages to `invoices`'), why: bi('Для публикации нужно право писать, а у роли `readonly` его нет.', 'Publishing needs the right to write, which the `readonly` role lacks.') },
      { id: 'reports', text: bi('`reports` может подключиться к `invoices`, раз он есть в списке пользователей', '`reports` can connect to `invoices`, since it is in the user list'), why: bi('Пользователь создан, но прав на vhost у него нет, и брокер откажет ему уже при подключении к `invoices`.', 'The user exists but has no rights on the vhost, and the broker refuses it as soon as it connects to `invoices`.') },
    ],
    concepts: ['cozy.rabbitmq-vhost'],
  },
  mcq(
    'cozy.q.c1-m5-rabbit-secret',
    bi('Пароль пользователю `billing` в заказе RabbitMQ `jobs` не задали. Где сервис счетов возьмёт пароль?', 'The order of RabbitMQ `jobs` set no password for the user `billing`. Where will the invoicing service get the password?'),
    options(
      [bi('в секрете `rabbitmq-jobs-billing-credentials` через `tenantsecrets`', 'in the secret `rabbitmq-jobs-billing-credentials` through `tenantsecrets`'), bi('Чарт генерирует пароль и кладёт его вместе с именем пользователя в этот секрет, а секрет помечен как доступный тенанту.', 'The chart generates the password and puts it into this secret together with the user name, and the secret is marked as available to the tenant.')],
      [bi('выпустит запросом `mint` к Credentials API', 'it mints one with a `mint` request to the Credentials API'), bi('Credentials API в 1.8.0 есть только у Postgres.', 'In 1.8.0 only Postgres has the Credentials API.')],
      [bi('никак, потому что без пароля в заказе пользователь не создаётся', 'nowhere, because without a password in the order the user is not created'), bi('Пользователь создаётся, а пароль для него генерирует чарт.', 'The user is created, and the chart generates a password for it.')],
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
    'A task queue gives each task to one worker and keeps it if the worker fails. The lesson explains when a team needs RabbitMQ rather than Kafka, how to describe users, vhosts and their rights in a RabbitMQ order, and where to get the passwords.',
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
      'Программа расчёта счетов из модуля 4 работает медленно: на один счёт у неё уходит несколько секунд. Поэтому сервис заказов не ждёт её, а кладёт задание «выставить счёт по заказу 1042» в очередь, и пять копий программы разбирают задания по одному. Каждое задание должно выполниться один раз, а если копия программы завершилась аварийно на середине, задание должно вернуться в очередь и достаться другой копии. Так работает очередь задач, и в каталоге Cozystack для неё есть RabbitMQ. Урок поможет выбрать между RabbitMQ и Kafka и описать в заказе пользователей и их права.',
      'The invoicing program from module 4 is slow: one invoice takes it several seconds. So the order service does not wait for it but puts the task “issue an invoice for order 1042” into a queue, and five copies of the program take the tasks one at a time. Each task must run once, and if a copy of the program crashes halfway, the task must return to the queue and go to another copy. That is how a task queue works, and the Cozystack catalog has RabbitMQ for it. The lesson helps you choose between RabbitMQ and Kafka and describe the users and their rights in the order.',
      'hook',
    ),
    text(
      'idea',
      '[[cozy.rabbitmq|RabbitMQ]] отдаёт каждое сообщение из очереди одному потребителю. Потребитель подтверждает сообщение, когда выполнил задание, и только тогда брокер удаляет его из очереди. Если соединение с потребителем оборвалось раньше подтверждения, сообщение возвращается в очередь и достаётся другому потребителю. Kafka устроена иначе: она хранит журнал, каждая группа потребителей читает все события, а прочитанное не удаляется. Поэтому для заданий, каждое из которых должен выполнить один исполнитель, берут RabbitMQ, а для событий, которые читают несколько сервисов или перечитывают позже, — Kafka.',
      '[[cozy.rabbitmq|RabbitMQ]] gives each message in a queue to one consumer. The consumer acknowledges the message once it has done the task, and only then does the broker delete it from the queue. If the connection to the consumer drops before the acknowledgement, the message returns to the queue and goes to another consumer. Kafka works differently: it keeps a log, each consumer group reads all the events, and what has been read is not deleted. So for tasks that each must be done by one worker, you take RabbitMQ, and for events that several services read or reread later, Kafka.',
    ),
    quiz('check-which', 'cozy.q.c1-m5-which-broker'),
    text(
      'order',
      'Внутри одного брокера RabbitMQ очереди хранятся в [[cozy.rabbitmq-vhost|vhost]], отдельных пространствах со своими правами. В заказе Cozystack перечисляют пользователей и vhost, а права на vhost выдают ролями. Роль `admin` даёт права настраивать, писать и читать, то есть объявлять очереди, публиковать и получать сообщения, роль `readonly` — только читать, а пользователь без роли подключиться к vhost не сможет. В заказе ниже три экземпляра брокера, vhost `invoices`, пользователь `billing` для сервиса счетов, `audit` для проверки и `reports`, которому прав на `invoices` не дали:\n\n```yaml\n' + RABBIT + '\n```\n\nПо этому заказу чарт создаёт объекты RabbitmqCluster, User, Vhost и Permission, а операторы RabbitMQ настраивают по ним брокер. Пароль пользователя можно задать в заказе полем `password`, а без него чарт сгенерирует пароль сам. Имя и пароль каждого пользователя лежат в секрете `rabbitmq-jobs-<пользователь>-credentials`, который тенант читает через `tenantsecrets`. Клиенты подключаются к Service `rabbitmq-jobs` по протоколу AMQP на порт 5672.',
      'Inside one RabbitMQ broker, queues are kept in [[cozy.rabbitmq-vhost|vhosts]], separate spaces with their own permissions. A Cozystack order lists users and vhosts, and rights to a vhost are given by roles. The `admin` role gives the rights to configure, write and read, that is, to declare queues, publish and consume messages, the `readonly` role only to read, and a user without a role cannot connect to the vhost. The order below has three broker instances, the vhost `invoices`, the user `billing` for the invoicing service, `audit` for checks, and `reports`, which got no rights on `invoices`:\n\n```yaml\n' + RABBIT + '\n```\n\nFrom this order the chart creates RabbitmqCluster, User, Vhost and Permission objects, and the RabbitMQ operators set up the broker from them. A user’s password can be set in the order with the `password` field, and without it the chart generates one. The name and password of each user are in the secret `rabbitmq-jobs-<user>-credentials`, which the tenant reads through `tenantsecrets`. Clients connect to the Service `rabbitmq-jobs` over AMQP on port 5672.',
    ),
    quiz('check-rights', 'cozy.q.c1-m5-vhost-rights', 'cozy.q.c1-m5-rabbit-secret'),
    ...more(
      text(
        'backup',
        'Резервная копия RabbitMQ, о которой пойдёт речь в модуле 7, сохраняет только описание брокера: vhost, пользователей, права, очереди и их привязки. Сами сообщения в копию не попадают, а восстановление добавляет недостающее и ничего не удаляет. Если сообщения в очередях нельзя терять, их сохраняют снимками томов.',
        'A RabbitMQ backup, which module 7 covers, keeps only the broker’s definitions: vhosts, users, permissions, queues and their bindings. The messages themselves are not in the backup, and a restore adds what is missing and deletes nothing. If messages in the queues must not be lost, they are saved with volume snapshots.',
      ),
    ),
    summary(
      'RabbitMQ отдаёт каждое сообщение одному потребителю и удаляет его после подтверждения, поэтому подходит для очередей задач, а Kafka хранит журнал событий для нескольких читателей. В заказе RabbitMQ перечисляют пользователей и vhost, а права выдают ролями: `admin` настраивает, пишет и читает, `readonly` только читает, а пользователь без роли к vhost не подключится. Пароли задают в заказе или получают сгенерированными из секретов `rabbitmq-<имя>-<пользователь>-credentials` через `tenantsecrets`, а подключаются к Service `rabbitmq-<имя>` на порт 5672.',
      'RabbitMQ gives each message to one consumer and deletes it after acknowledgement, so it fits task queues, while Kafka keeps an event log for several readers. A RabbitMQ order lists users and vhosts, and rights are given by roles: `admin` configures, writes and reads, `readonly` only reads, and a user without a role cannot connect to the vhost. Passwords are set in the order or come generated in the secrets `rabbitmq-<name>-<user>-credentials` through `tenantsecrets`, and clients connect to the Service `rabbitmq-<name>` on port 5672.',
    ),
  ],
};
