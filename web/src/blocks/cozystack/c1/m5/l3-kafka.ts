// Module 5, lesson «Топики, разделы и копии в Kafka». Why a team puts an
// event log between services; topics, partitions, keys, consumer groups and
// retention; Kafka in Cozystack (Strimzi, KRaft brokers and controllers,
// spec.topics rendered as KafkaTopic <release>-<topic>, the bootstrap Service
// on 9092, users only on the external listener); topic replicas and brokers;
// NATS in one sentence. Facts: packages/apps/kafka/values.yaml, templates
// kafka.yaml, topics.yaml, migration-hook.yaml and _versions.tpl, README
// (PVC retention), packages/system/kafka-rd/cozyrds/kafka.yaml. There is no
// golden for Kafka, so the lesson shows a manifest and names, not output.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, more, options, quiz, S, src, summary, text } from '../m4/shared';

export const KAFKA_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m5-groups',
    bi('В топике `orders` три раздела. Склад запустил пять копий своего потребителя в одной группе. Сколько копий будут получать сообщения?', 'The topic `orders` has three partitions. The warehouse started five copies of its consumer in one group. How many copies will receive messages?'),
    options(
      [bi('три, а две копии будут ждать без работы', 'three, and two copies will wait idle'), bi('Каждый раздел в группе читает один потребитель, поэтому потребителей с работой не больше, чем разделов.', 'Within a group each partition is read by one consumer, so no more consumers have work than there are partitions.')],
      [bi('все пять, Kafka раздаст сообщения поровну', 'all five, Kafka hands out the messages evenly'), bi('Kafka делит между потребителями группы разделы, а не отдельные сообщения. Раздела на четвёртую и пятую копию не хватит.', 'Kafka shares partitions, not individual messages, among a group’s consumers. There is no partition left for the fourth and fifth copies.')],
      [bi('одна, остальные получат копии тех же сообщений', 'one, and the rest get copies of the same messages'), bi('Копии всех сообщений получают потребители из разных групп. Внутри одной группы каждое сообщение получает один потребитель.', 'Consumers in different groups each get copies of all messages. Within one group each message goes to one consumer.')],
    ),
    ['cozy.kafka-partition'],
  ),
  {
    id: 'cozy.q.c1-m5-bootstrap',
    kind: 'fill-command',
    prompt: bi('Сервис заказов в сети тенанта academy отправляет сообщение в топик `orders` Kafka `events`. Допишите адрес, к которому подключается производитель.', 'The order service in the network of tenant academy sends a message to the topic `orders` of Kafka `events`. Complete the address the producer connects to.'),
    template: 'kafka-console-producer.sh --bootstrap-server ___ --topic orders',
    answers: ['kafka-events-kafka-bootstrap.tenant-academy:9092', 'kafka-events-kafka-bootstrap:9092'],
    misconceptions: [
      { match: ':9094\\s*$', why: bi('Порт 9094 у внешнего адреса, который появляется только с `external: true` и требует имя и пароль пользователя. Внутри сети тенанта подключаются к порту 9092.', 'Port 9094 belongs to the external address, which exists only with `external: true` and requires a user name and password. Inside the tenant network clients connect to port 9092.') },
      { match: '^\\s*kafka-events(\\.|:)', why: bi('Объект с этим именем — сам кластер Kafka, а клиенты подключаются к Service с суффиксом `-kafka-bootstrap`.', 'The object with this name is the Kafka cluster itself, while clients connect to the Service with the suffix `-kafka-bootstrap`.') },
      { match: '^\\s*events', why: bi('Объекты в Kubernetes называются по имени HelmRelease `kafka-events`, а Service начальных подключений получает суффикс `-kafka-bootstrap`.', 'Kubernetes objects are named after the HelmRelease `kafka-events`, and the bootstrap Service gets the suffix `-kafka-bootstrap`.') },
    ],
    explain: bi('Service `kafka-events-kafka-bootstrap` нужен только для первого подключения: клиент получает от любого брокера список всех брокеров и дальше подключается к тому, который хранит нужный раздел.', 'The Service `kafka-events-kafka-bootstrap` is needed only for the first connection: the client gets the list of all brokers from any broker and then connects to the one that keeps the partition it needs.'),
    concepts: ['cozy.kafka'],
  },
  mcq(
    'cozy.q.c1-m5-topic-replicas',
    bi('Kafka `events` заказана с `kafka.replicas: 3`. Команда хочет, чтобы топик `payments` пережил выключение одного узла с брокером. Какое значение `replicas` дать этому топику?', 'Kafka `events` is ordered with `kafka.replicas: 3`. The team wants the topic `payments` to survive one node with a broker going down. Which `replicas` value should this topic get?'),
    options(
      ['3', bi('Каждый раздел хранится на трёх брокерах, и после потери одного у раздела остаются две копии на работающих брокерах.', 'Each partition is kept on three brokers, and after losing one, the partition still has two copies on working brokers.')],
      ['1', bi('С одной копией раздел пропадает вместе с брокером, на котором он лежит, и читать его нельзя, пока брокер не вернётся.', 'With one copy a partition goes away with the broker that holds it and cannot be read until the broker comes back.')],
      ['5', bi('Копий раздела не может быть больше, чем брокеров: Kafka не создаст топик с пятью копиями на трёх брокерах.', 'A partition cannot have more copies than there are brokers: Kafka does not create a topic with five copies on three brokers.')],
    ),
    ['cozy.kafka-partition'],
  ),
  mcq(
    'cozy.q.c1-m5-kafka-reorder',
    bi('Команда удалила Kafka `events`, а через день заказала Kafka с тем же именем `events` и теми же настройками. Что произойдёт?', 'The team deleted Kafka `events`, and a day later ordered Kafka with the same name `events` and the same settings. What happens?'),
    options(
      [bi('новые брокеры подключат оставшиеся тома старой Kafka и не запустятся', 'the new brokers attach the volumes left by the old Kafka and do not start'), bi('Тома создаются с `deleteClaim: false` и переживают удаление приложения, а в них записан идентификатор старого кластера. Перед повторным заказом администраторы платформы удаляют их по метке `strimzi.io/cluster=kafka-events`.', 'The volumes are created with `deleteClaim: false` and outlive the application, and they carry the old cluster’s ID. Before the new order, the platform administrators delete them by the label `strimzi.io/cluster=kafka-events`.')],
      [bi('Kafka появится пустой, потому что тома удалились вместе с приложением', 'Kafka comes up empty, because the volumes were deleted with the application'), bi('Пулы брокеров и контроллеров создаются с `deleteClaim: false`, поэтому заявки на тома остаются в тенанте после удаления приложения.', 'The broker and controller pools are created with `deleteClaim: false`, so the volume claims stay in the tenant after the application is deleted.')],
      [bi('Kafka запустится со всеми событиями, которые хранились до удаления', 'Kafka starts with all the events it kept before the deletion'), bi('Тома в самом деле остались, но в них записан идентификатор старого кластера, а новые брокеры с чужим идентификатором не запускаются.', 'The volumes did stay, but they carry the old cluster’s ID, and the new brokers do not start with another cluster’s ID.')],
    ),
    ['cozy.kafka'],
  ),
];

const KAFKA = `apiVersion: apps.cozystack.io/v1alpha1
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
    replicas: 3`;

export const kafkaTopics: Lesson = {
  id: 'cozystack-app-teams.kafka-topics',
  block: BLOCK,
  title: bi('Топики, разделы и копии в Kafka', 'Topics, partitions and replicas in Kafka'),
  summary: bi(
    'Kafka хранит события в журнале, который читают сразу несколько сервисов, каждый в своём темпе. Урок объясняет топики, разделы и группы потребителей, показывает, что Cozystack строит по заказу Kafka, как описать топики в заказе и к какому адресу подключаются клиенты.',
    'Kafka keeps events in a log that several services read at once, each at its own pace. The lesson explains topics, partitions and consumer groups, and shows what Cozystack builds for a Kafka order, how to describe topics in the order and which address clients connect to.',
  ),
  introduces: ['cozy.kafka', 'cozy.kafka-partition'],
  uses: ['cozy.application', 'cozy.app-conditions', 'k8s.service', 'k8s.pvc', 'k8s.operator'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.kafka, S.kafkaChart, S.strimzi, S.kafkaIntro, S.nats]),
  sections: [
    text(
      'hook',
      'О каждом новом заказе должны узнать склад, отдел аналитики и программа расчёта счетов. Если сервис заказов будет вызывать их по очереди, то медленный склад задержит оформление заказа, а выключенная аналитика сломает его. Поэтому сервис заказов записывает событие «заказ создан» в журнал, и каждый получатель читает журнал сам, когда может. Такой журнал в каталоге Cozystack даёт Kafka. Из урока вы узнаете, как Kafka раскладывает события, как описать топики в заказе и куда подключать сервисы; в лабораторной после урока команда закажет Kafka `events`.',
      'The warehouse, the analytics department and the invoicing program must all learn about each new order. If the order service calls them one by one, the slow warehouse will delay checkout, and analytics being down will break it. So the order service writes an “order created” event to a log, and each recipient reads the log on its own, when it can. In the Cozystack catalog such a log is provided by Kafka. From the lesson you will learn how Kafka lays out events, how to describe topics in the order and where to connect the services; in the lab after the lesson the team orders Kafka `events`.',
      'hook',
    ),
    // The basics of topics, partitions and consumer groups, which the «Опытный» level already knows (personas C1 round 2).
    { ...text(
      'idea',
      'События Kafka складывает в [[cozy.kafka-partition|топики]], именованные журналы вроде `orders`. Каждый топик делится на разделы (partitions), и каждый раздел хранит свою часть событий строго по порядку. Производитель отправляет событие с ключом, например номером заказа, и все события с одним ключом попадают в один раздел, поэтому «заказ создан» и «заказ оплачен» для одного заказа читаются в том порядке, в каком произошли. Потребители объединяются в группы: склад читает топик своей группой, аналитика своей, и каждая группа получает все события. Внутри группы Kafka раздаёт потребителям разделы, поэтому три раздела позволяют складу читать топик тремя копиями сервиса параллельно. Прочитанное событие из журнала не удаляется: оно хранится, пока не истечёт срок хранения топика, а каждая группа помнит, до какого места дочитала.',
      'Kafka puts events into [[cozy.kafka-partition|topics]], named logs such as `orders`. Each topic is split into partitions, and each partition keeps its share of the events strictly in order. A producer sends an event with a key, such as the order number, and all events with one key land in one partition, so “order created” and “order paid” for one order are read in the order they happened. Consumers join groups: the warehouse reads the topic with its group, analytics with its own, and each group gets all the events. Within a group Kafka hands partitions out to the consumers, so three partitions let the warehouse read the topic with three copies of its service in parallel. A read event is not deleted from the log: it is kept until the topic’s retention time runs out, and each group remembers how far it has read.',
    ), levels: ['beginner', 'intermediate'] },
    { ...quiz('check-groups', 'cozy.q.c1-m5-groups'), levels: ['beginner', 'intermediate'] },
    text(
      'order',
      'В Cozystack [[cozy.kafka|Kafka]] разворачивает оператор Strimzi в режиме KRaft, без ZooKeeper. Брокеры, по умолчанию три, хранят разделы топиков, а рядом работают контроллеры: они хранят метаданные кластера и решают, какой брокер ведёт какой раздел. Контроллеров три, если брокеров больше одного, и один, если брокер один. Топики описывают прямо в заказе списком `spec.topics`, и у каждого топика обязательно указывают имя, число разделов и число копий:\n\n```yaml\n' + KAFKA + '\n```\n\nКаждый топик из списка чарт превращает в объект KafkaTopic `kafka-events-orders`, а оператор создаёт по нему топик `orders`. Чтобы добавить топик `payments`, команда дописывает его в `spec.topics` и применяет заказ заново. Клиенты в сети тенанта подключаются к Service `kafka-events-kafka-bootstrap` на порт 9092 без пароля: доступ к нему ограничивают сетевые политики тенанта. Пользователи из `spec.users` нужны только для внешнего адреса на порту 9094, который появляется с `external: true`, и каждый из них может читать и писать все топики.',
      'In Cozystack [[cozy.kafka|Kafka]] is deployed by the Strimzi operator in KRaft mode, without ZooKeeper. Brokers, three by default, keep the topics’ partitions, and controllers run next to them: they keep the cluster metadata and decide which broker leads which partition. There are three controllers when there is more than one broker, and one when there is a single broker. Topics are described right in the order as the list `spec.topics`, and each topic must have a name, a number of partitions and a number of copies:\n\n```yaml\n' + KAFKA + '\n```\n\nThe chart turns each topic of the list into a KafkaTopic object `kafka-events-orders`, and the operator creates the topic `orders` from it. To add the topic `payments`, the team adds it to `spec.topics` and applies the order again. Clients in the tenant network connect to the Service `kafka-events-kafka-bootstrap` on port 9092 without a password: the tenant’s network policies limit access to it. Users in `spec.users` are needed only for the external address on port 9094, which appears with `external: true`, and each of them can read and write every topic.',
    ),
    quiz('check-bootstrap', 'cozy.q.c1-m5-bootstrap'),
    text(
      'replicas',
      'У топика есть своё число копий, `replicas`, и его легко спутать с числом брокеров. Брокеры — это серверы Kafka, а `replicas` топика говорит, на скольких из них хранится копия каждого раздела. Один брокер ведёт раздел и принимает в него запись, а остальные копируют её. Если брокер выключится, ведущим разделом станет брокер с копией. Копий не может быть больше, чем брокеров, а одна копия означает, что раздел недоступен, пока его брокер не вернётся.',
      'A topic has its own number of copies, `replicas`, and it is easy to confuse with the number of brokers. Brokers are the Kafka servers, and a topic’s `replicas` says on how many of them a copy of each partition is kept. One broker leads a partition and takes writes into it, and the others copy them. If that broker goes down, a broker with a copy becomes the partition’s leader. There cannot be more copies than brokers, and a single copy means the partition is unavailable until its broker comes back.',
    ),
    quiz('check-replicas', 'cozy.q.c1-m5-topic-replicas'),
    text(
      'delete',
      'Удаление Kafka оставляет её тома. Пулы брокеров и контроллеров создаются с `deleteClaim: false`, поэтому после удаления приложения заявки на тома `data-0-kafka-events-…` остаются в тенанте и продолжают занимать его квоту. Если заказать Kafka с тем же именем снова, новые брокеры подключат старые тома с чужим идентификатором кластера и не запустятся. Удалить такие тома администратор тенанта не может: его уровень доступа разрешает читать заявки на тома, но не удалять их. Поэтому перед повторным заказом команда «Заказы» просит администраторов платформы выполнить `kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events`.',
      'Deleting Kafka leaves its volumes behind. The broker and controller pools are created with `deleteClaim: false`, so after the application is deleted, the volume claims `data-0-kafka-events-…` stay in the tenant and keep using its quota. If Kafka with the same name is ordered again, the new brokers attach the old volumes with another cluster’s ID and do not start. The tenant administrator cannot delete these volumes: the access level allows reading volume claims but not deleting them. So before ordering it again, the Orders team asks the platform administrators to run `kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events`.',
    ),
    quiz('check-reorder', 'cozy.q.c1-m5-kafka-reorder'),
    ...more(
      text(
        'nats',
        'Если команде нужна лёгкая шина сообщений без разделов и групп потребителей, в каталоге есть NATS: он доставляет сообщения подписчикам сразу, а с включённым по умолчанию JetStream ещё и хранит их на томе.',
        'If a team needs a lightweight message bus without partitions and consumer groups, the catalog has NATS: it delivers messages to subscribers at once, and with JetStream, which is on by default, it also keeps them on a volume.',
      ),
    ),
    text(
      'order-limits',
      'Заказ Kafka открывает не все настройки Strimzi. У каждого топика в `spec.topics` есть необязательный раздел `config`, и в нём задают настройки самого топика, например срок хранения `retention.ms` или `min.insync.replicas`. Настройки брокеров чарт пишет в объект Kafka сам и выводит их из числа брокеров, поэтому через заказ их не изменить. Если команде нужна другая настройка брокеров, она просит об этом администраторов платформы.',
      'An order of Kafka does not open every setting of Strimzi. Each topic in `spec.topics` has an optional `config` section, which holds the settings of the topic itself, such as the retention `retention.ms` or `min.insync.replicas`. The chart writes the brokers’ settings into the Kafka object itself and derives them from the number of brokers, so the order cannot change them. A team that needs a different broker setting asks the platform administrators for it.',
    ),
    summary(
      'Kafka хранит события в топиках, разделённых на разделы. Порядок сохраняется внутри раздела, события с одним ключом попадают в один раздел, а каждая группа потребителей получает все события и делит разделы между своими участниками. В Cozystack Kafka разворачивает Strimzi в режиме KRaft: брокеры хранят разделы, контроллеры хранят метаданные. Топики описывают в `spec.topics` с именем, числом разделов и копий, чарт превращает их в объекты KafkaTopic `kafka-<имя>-<топик>`, а клиенты в сети тенанта подключаются к `kafka-<имя>-kafka-bootstrap:9092`. Число копий топика не может превышать число брокеров.',
      'Kafka keeps events in topics split into partitions. Order holds within a partition, events with one key land in one partition, and each consumer group gets all the events and shares the partitions among its members. In Cozystack Kafka is deployed by Strimzi in KRaft mode: brokers keep the partitions, and controllers keep the metadata. Topics are described in `spec.topics` with a name, a number of partitions and copies, the chart turns them into KafkaTopic objects `kafka-<name>-<topic>`, and clients in the tenant network connect to `kafka-<name>-kafka-bootstrap:9092`. A topic cannot have more copies than there are brokers.',
    ),
  ],
};
