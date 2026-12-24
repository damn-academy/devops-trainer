// Module 5, the final lesson: a recap and the module test (Redis with
// Sentinel and its addresses, Kafka topics, partitions and topic replicas,
// RabbitMQ vhost rights, where each application keeps its passwords). The
// application item on real output quotes golden 05-redis.txt; the bug hunt
// rests on Kafka refusing a replication factor above the number of brokers and
// on spec.topics of packages/apps/kafka; the password fill-in on the Secret
// redis-<name>-auth, key `password`, of packages/apps/redis/templates.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../m4/shared';

const REDIS_OUT = `$ kubectl get svc -n tenant-academy | grep -E 'NAME|redis'
NAME                  TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)     AGE
redis-cache-metrics   ClusterIP   10.96.29.196    <none>        9121/TCP    6m38s
rfr-redis-cache       ClusterIP   None            <none>        9121/TCP    6m37s
rfrm-redis-cache      ClusterIP   10.96.12.171    <none>        6379/TCP    6m37s
rfrs-redis-cache      ClusterIP   10.96.66.230    <none>        6379/TCP    6m37s
rfs-redis-cache       ClusterIP   10.96.118.35    <none>        26379/TCP   6m37s`;

export const M5_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m5f-svc',
    bi(`Так выглядят Service Redis \`cache\` на настоящей платформе:

\`\`\`
${REDIS_OUT}
\`\`\`

Отчётный сервис только читает ответы склада из кэша, и команда хочет снять с основного экземпляра часть нагрузки. К какому Service его подключить?`, `These are the Services of Redis \`cache\` on a real platform:

\`\`\`
${REDIS_OUT}
\`\`\`

The reporting service only reads warehouse responses from the cache, and the team wants to take some load off the primary. Which Service should it connect to?`),
    options(
      ['rfrs-redis-cache:6379', bi('Этот Service ведёт к репликам, которые отвечают на чтение, поэтому чтение отчётов не нагружает основной экземпляр.', 'This Service points to the replicas, which serve reads, so the reports’ reads put no load on the primary.')],
      ['rfrm-redis-cache:6379', bi('Через этот Service чтение тоже работает, но все запросы попадут на основной экземпляр, а с него команда хотела снять нагрузку.', 'Reads work through this Service too, but every request reaches the primary, which the team wanted to relieve.')],
      ['rfs-redis-cache:26379', bi('На порту 26379 отвечает Sentinel: он подсказывает адрес основного экземпляра, а ключей не хранит.', 'Sentinel responds on port 26379: it tells you the primary’s address but keeps no keys.')],
      ['rfr-redis-cache:9121', bi('У этого Service нет адреса (CLUSTER-IP равен None), и на порту 9121 отдаются метрики, а не данные Redis.', 'This Service has no address (CLUSTER-IP is None), and port 9121 serves metrics, not Redis data.')],
    ),
    ['cozy.redis-sentinel'],
  ),
  {
    id: 'cozy.q.c1-m5f-redis-pass',
    kind: 'fill-command',
    prompt: bi('Сервису заказов нужен пароль Redis `cache`. Допишите команду, которая выведет пароль в закодированном виде от имени администратора тенанта.', 'The order service needs the password of Redis `cache`. Complete the command so that it prints the password in encoded form as the tenant administrator.'),
    template: "kubectl get tenantsecret -n tenant-academy ___ -o jsonpath='{.data.password}'",
    answers: ['redis-cache-auth'],
    misconceptions: [
      { match: 'credentials', why: bi('Секреты `<вид>-<имя>-credentials` у MariaDB и ClickHouse, а Redis кладёт пароль в секрет с суффиксом `-auth`.', 'MariaDB and ClickHouse use secrets `<kind>-<name>-credentials`, while Redis puts its password into a secret with the suffix `-auth`.') },
      { match: '^\\s*cache-auth', why: bi('Имена объектов складываются из имени HelmRelease `redis-cache`, поэтому секрет называется `redis-cache-auth`.', 'Object names are built from the HelmRelease name `redis-cache`, so the secret is named `redis-cache-auth`.') },
    ],
    explain: bi('Чарт генерирует пароль сам и кладёт его в секрет `redis-cache-auth` под ключом `password`; значение раскодируют командой `base64 -d`.', 'The chart generates the password itself and puts it into the `redis-cache-auth` secret under the `password` key; you decode the value with `base64 -d`.'),
    concepts: ['cozy.redis-sentinel', 'cozy.app-credentials-secret'],
  },
  {
    id: 'cozy.q.c1-m5f-failover',
    kind: 'order',
    prompt: bi('Узел с основным экземпляром Redis `cache` выключился. Расставьте события по порядку.', 'The node with the primary of Redis `cache` went down. Arrange the events in order.'),
    steps: [
      { id: 'silent', text: bi('Sentinel перестают получать ответы от основного экземпляра', 'the Sentinels stop getting responses from the primary') },
      { id: 'vote', text: bi('два из трёх Sentinel соглашаются, что основной экземпляр недоступен', 'two of the three Sentinels agree that the primary is unavailable') },
      { id: 'promote', text: bi('реплика становится основным экземпляром', 'the replica becomes the primary') },
      { id: 'svc', text: bi('Service `rfrm-redis-cache` начинает вести к новому основному экземпляру', 'the `rfrm-redis-cache` Service starts pointing to the new primary') },
      { id: 'reconnect', text: bi('сервис заказов переподключается по тому же адресу и снова пишет в кэш', 'the order service reconnects to the same address and writes to the cache again') },
    ],
    explain: bi('Решение принимает большинство Sentinel, поэтому их три. Сервису нужно только переподключиться, потому что адрес `rfrm-redis-cache` после переключения не меняется.', 'The decision is taken by a majority of Sentinels, which is why there are three. The service only needs to reconnect: the address `rfrm-redis-cache` stays the same after the failover.'),
    concepts: ['cozy.redis-sentinel'],
  },
  {
    id: 'cozy.q.c1-m5f-topic-bug',
    kind: 'bugfind',
    prompt: bi('Команда добавила в заказ Kafka `events` топик `payments` и применила заказ. Топик `orders` работает, а `payments` в списке топиков Kafka так и не появился. Найдите строку с ошибкой.', 'The team added the `payments` topic to the order of Kafka `events` and applied it. The `orders` topic works, but `payments` never appeared in Kafka’s list of topics. Find the line with the error.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: 3
    size: 5Gi
  topics:
  - name: orders
    partitions: 3
    replicas: 3
  - name: payments
    partitions: 6
    replicas: 4`,
    bug: [16],
    why: {
      16: bi('Реплик партиции не может быть больше, чем брокеров. Брокеров три, поэтому Kafka отказывается создавать топик с четырьмя репликами.', 'A partition cannot have more replicas than there are brokers. There are three brokers, so Kafka will not create a topic with four replicas.'),
      15: bi('Число партиций не ограничено числом брокеров: шесть партиций распределятся по трём брокерам по две.', 'The number of partitions is not limited by the number of brokers: six partitions are spread over three brokers, two each.'),
      8: bi('Три брокера, значение по умолчанию, позволяют топикам иметь до трёх реплик.', 'Three brokers, the default, let topics have up to three replicas.'),
    },
    concepts: ['cozy.kafka-partition'],
  },
  {
    id: 'cozy.q.c1-m5f-match',
    kind: 'match',
    prompt: bi('Сопоставьте приложение каталога с тем, где команда берёт пароль для своего сервиса.', 'Match each catalog application with where the team gets the password for its service.'),
    pairs: [
      { id: 'redis', left: bi('Redis `cache`', 'Redis `cache`'), right: bi('один общий секрет с суффиксом `-auth`, прочитанный через `tenantsecrets`', 'one shared secret with the suffix `-auth`, read through `tenantsecrets`') },
      { id: 'rabbit', left: bi('RabbitMQ `jobs`', 'RabbitMQ `jobs`'), right: bi('отдельный секрет на каждого пользователя из заказа, прочитанный через `tenantsecrets`', 'a separate secret for each user of the order, read through `tenantsecrets`') },
      { id: 'kafka', left: bi('Kafka `events` внутри сети тенанта', 'The `events` Kafka inside the tenant network'), right: bi('пароль не нужен, клиенты подключаются к порту 9092 без него', 'no password is needed, clients connect to port 9092 without one') },
      { id: 'pg', left: bi('Postgres `orders`', 'Postgres `orders`'), right: bi('запрос `mint` к Credentials API', 'a `mint` request to the Credentials API') },
    ],
    explain: bi('В версии 1.8.0 Credentials API есть только у Postgres. Остальные приложения кладут пароли в секреты, которые тенант читает через `tenantsecrets`, а Kafka требует пароль только на внешнем адресе.', 'In version 1.8.0 only Postgres has the Credentials API. The other applications put their passwords into secrets the tenant reads through `tenantsecrets`, and Kafka requires a password only on its external address.'),
    concepts: ['cozy.app-credentials-secret', 'cozy.kafka', 'cozy.rabbitmq'],
  },
  {
    id: 'cozy.q.c1-m5f-kafka',
    kind: 'multi',
    prompt: bi('В топике `orders` Kafka `events` три партиции и три реплики, а число партиций с момента создания не меняли. Что из этого верно?', 'The `orders` topic of Kafka `events` has three partitions and three replicas, and the number of partitions has not changed since it was created. Which is true? Select all that apply.'),
    options: [
      { id: 'key', text: bi('события одного заказа с ключом-номером заказа читаются в том порядке, в каком их отправили', 'events of one order keyed by the order number are read in the order they were sent'), correct: true, why: bi('Пока число партиций не меняли, события с одним ключом попадают в одну партицию, а внутри партиции порядок сохраняется.', 'As long as the number of partitions has not changed, events with one key land in one partition, and order holds within a partition.') },
      { id: 'groups', text: bi('склад и аналитика в разных группах потребителей получают каждый все события', 'the warehouse and analytics in different consumer groups each get all the events'), correct: true, why: bi('Каждая группа читает журнал целиком и помнит своё место в нём.', 'Each group reads the whole log and remembers its own place in it.') },
      { id: 'broker', text: bi('после выключения одного брокера партиции топика остаются доступны', 'after one broker goes down the topic’s partitions stay available'), correct: true, why: bi('У каждой партиции три реплики на трёх брокерах, и вести партицию начинает брокер с репликой.', 'Each partition has three replicas on three brokers, and a broker with a replica takes over as the leader.') },
      { id: 'delete', text: bi('прочитанное складом событие удаляется, и аналитика его уже не получит', 'an event read by the warehouse is deleted, and analytics no longer gets it'), why: bi('Kafka не удаляет прочитанное и хранит события до конца срока хранения топика.', 'Kafka does not delete what has been read: events are kept until the topic’s retention runs out.') },
      { id: 'five', text: bi('пять копий потребителя склада в одной группе читают топик все пятеро одновременно', 'all five copies of the warehouse consumer in one group read the topic in parallel'), why: bi('Внутри группы каждую партицию читает один потребитель, поэтому работу получат только три копии.', 'Within a group each partition is read by one consumer, so only three copies get work.') },
    ],
    concepts: ['cozy.kafka-partition'],
  },
  mcq(
    'cozy.q.c1-m5f-vhost',
    bi('Склад заказал RabbitMQ `tasks` с vhost `shipping`. В ролях этого vhost записаны только `courier` (роль `admin`) и `viewer` (роль `readonly`), а пользователь `exporter` есть лишь в `spec.users`. Сервис выгрузки входит в `shipping` от имени `exporter`. Чем это кончится?', 'The warehouse ordered RabbitMQ `tasks` with the `shipping` vhost. The roles of this vhost list only `courier` (the `admin` role) and `viewer` (the `readonly` role), while the `exporter` user is only in `spec.users`. The export service enters `shipping` as `exporter`. How does it end?'),
    options(
      [bi('вход в `shipping` не состоится, потому что брокер не пустит `exporter` в этот vhost', 'entering `shipping` fails: the broker does not let `exporter` into this vhost'), bi('Права на vhost выдаёт объект Permission, а чарт создаёт его только для пользователей из ролей. Без такого объекта брокер отклоняет само открытие vhost, и сервис не успеет выполнить ни одной команды.', 'Permissions to a vhost come from a Permission object, which the chart creates only for users in roles. Without such an object the broker rejects opening the vhost itself, and the service gets no command through.')],
      [bi('`exporter` войдёт, но публиковать в очереди `shipping` брокер ему не даст', '`exporter` gets in, but the broker does not let it publish to the queues of `shipping`'), bi('Так ведёт себя пользователь с ролью `readonly`, как `viewer`. У `exporter` нет никаких прав на `shipping`.', 'That is how a user with the `readonly` role, like `viewer`, behaves. `exporter` has no permissions on `shipping` at all.')],
      [bi('`exporter` войдёт с правом читать, которое RabbitMQ выдаёт по умолчанию', '`exporter` gets in with the read permission RabbitMQ grants by default'), bi('Прав на vhost в RabbitMQ по умолчанию нет, и каждое право выдаётся явно.', 'RabbitMQ has no default permissions on a vhost: every permission is granted explicitly.')],
    ),
    ['cozy.rabbitmq-vhost'],
  ),
];

export const m5Final: Lesson = {
  id: 'cozystack-app-teams.m5-final',
  block: BLOCK,
  title: finalTitle(5),
  summary: bi('Тест модуля проверяет, к какому адресу Redis подключать сервис и что происходит при потере основного экземпляра, как описать топики Kafka и их реплики, как права на vhost RabbitMQ задают доступ и где каждое приложение хранит пароли.', 'The module quiz checks which Redis address to connect a service to and what happens when the primary is lost, how to describe Kafka topics and their replicas, how vhost permissions set access in RabbitMQ and where each application keeps its passwords.'),
  introduces: [],
  uses: ['cozy.redis-sentinel', 'cozy.kafka', 'cozy.kafka-partition', 'cozy.rabbitmq', 'cozy.rabbitmq-vhost', 'cozy.app-credentials-secret'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.redis, S.kafka, S.rabbitmq, S.redisChart, S.kafkaChart, S.rabbitmqChart]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» поставила перед сервисом заказов кэш и две очереди. Redis хранит ответы медленного склада: два пода с данными и три пода Sentinel, которые большинством голосов выбирают основной экземпляр, а сервис подключается к `rfrm-redis-cache` и после переключения только переподключается. Kafka хранит события заказов в топиках, разделённых на партиции, и каждая группа потребителей читает все события в своём темпе. Топики описывают в заказе, а реплик партиции не может быть больше, чем брокеров. RabbitMQ отдаёт каждое задание на счёт одному исполнителю, а доступ к очередям задают роли vhost в заказе: пользователь без роли не подключится. Пароли Redis и RabbitMQ лежат в секретах, которые тенант читает через `tenantsecrets`, а Kafka внутри сети тенанта пароля не требует. Тест ниже проверяет всё это вместе на задачах команды «Заказы». В следующем модуле команда заведёт бакет для выгрузок.',
      'In this module the Orders team put a cache and two queues in front of the order service. Redis keeps the slow warehouse’s responses: two data pods and three Sentinel pods that choose the primary by majority, and the service connects to `rfrm-redis-cache` and only reconnects after a failover. Kafka keeps order events in topics split into partitions, and each consumer group reads all the events at its own pace. Topics are described in the order, and a partition cannot have more replicas than there are brokers. RabbitMQ gives each invoice task to one worker, and access to the queues is set by vhost roles in the order: a user without a role cannot connect. The Redis and RabbitMQ passwords are in secrets the tenant reads through `tenantsecrets`, and Kafka needs no password inside the tenant network. The quiz below checks all of this together on the Orders team’s tasks. In the next module the team sets up a bucket for exports.',
      'review',
    ),
    moduleQuiz(5, M5_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перед следующим модулем примерьте кэш и очереди к своей работе. Есть ли у вашего сервиса медленный сосед, ответы которого можно запомнить на несколько минут, и что случится, если такой кэш потеряет последние записи? Какие события ваших сервисов должны прочитать сразу несколько получателей, а какие задания должен выполнить только один исполнитель? Что будет, если ваш исполнитель выполнит одно задание дважды?',
      'Before the next module, try the cache and the queues on your own work. Does your service have a slow neighbor whose responses could be remembered for a few minutes, and what happens if such a cache loses its last writes? Which events of your services must several recipients read, and which tasks must exactly one worker do? What happens if your worker does the same task twice?',
    ),
  ],
};
