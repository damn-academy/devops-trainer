// Concepts of module 5 «Кэш и очереди»: Redis with Sentinel, Kafka in KRaft
// mode with its topics and partitions, RabbitMQ with its vhosts and
// permissions. Checked on Cozystack 1.8.0: golden 05-redis.txt and
// packages/apps/{redis,kafka,rabbitmq} with their ApplicationDefinitions.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-app-teams.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M5_CONCEPTS: Concept[] = [
  c('cozy.redis-sentinel', 'redis-cache', ['Redis с Sentinel', 'Redis with Sentinel'], [
    'Redis с Sentinel — устройство приложения Redis в Cozystack: два пода с данными `rfr-redis-<имя>-N`, один из которых основной, и три пода Sentinel `rfs-redis-<имя>-…`, которые следят за ним. Если основной экземпляр пропадает, Sentinel большинством голосов назначает основным другой экземпляр, и Service `rfrm-redis-<имя>` начинает вести к нему. Пароль лежит в секрете `redis-<имя>-auth` под ключом `password`.',
    'Redis with Sentinel is how the Redis application is built in Cozystack: two data pods `rfr-redis-<name>-N`, one of which is the primary, and three Sentinel pods `rfs-redis-<name>-…` that watch it. When the primary goes away, the Sentinels vote by majority to make another instance the primary, and the `rfrm-redis-<name>` Service starts pointing to it. The password is in the `redis-<name>-auth` secret under the `password` key.',
  ], { en: ['Sentinel'] }),
  c('cozy.kafka', 'kafka-topics', ['Kafka в Cozystack', 'Kafka in Cozystack'], [
    'Kafka — приложение каталога Cozystack с журналом событий, который разворачивает оператор Strimzi в режиме KRaft, без ZooKeeper: брокеры хранят сообщения, а отдельные контроллеры хранят метаданные кластера. Клиенты в сети тенанта подключаются к Service `kafka-<имя>-kafka-bootstrap` на порт 9092, а топики описывают в заказе списком `spec.topics`.',
    'Kafka is a Cozystack catalog application with an event log, deployed by the Strimzi operator in KRaft mode, without ZooKeeper: brokers keep the messages, and separate controllers keep the cluster metadata. Clients in the tenant network connect to the `kafka-<name>-kafka-bootstrap` Service on port 9092, and topics are described in the order as the list `spec.topics`.',
  ], { en: ['Kafka'] }),
  c('cozy.kafka-partition', 'kafka-topics', ['топик и партиция Kafka', 'Kafka topic and partition'], [
    'Топиком в Kafka называют именованный журнал сообщений, например `orders`. Он делится на партиции (partitions): каждая партиция хранит свою часть сообщений по порядку, и порядок сохраняется только внутри партиции. Пока число партиций топика не меняли, сообщения с одним ключом попадают в одну партицию, а партиции одного топика распределяются между потребителями одной группы. `replicas` топика задаёт, на скольких брокерах хранится реплика каждой партиции.',
    'A Kafka topic is a named log of messages, for example `orders`. It is split into partitions: each partition keeps its share of the messages in order, and order holds only within a partition. As long as the topic’s number of partitions has not changed, messages with the same key land in the same partition, and the partitions of a topic are shared among the consumers of one group. A topic’s `replicas` sets how many brokers keep a replica of each partition.',
  ], { ru: ['партиция Kafka', 'партиции', 'топик'], en: ['partition', 'topic'] }),
  c('cozy.rabbitmq', 'rabbitmq-jobs', ['RabbitMQ в Cozystack', 'RabbitMQ in Cozystack'], [
    'RabbitMQ — приложение каталога Cozystack с брокером очередей задач, которое разворачивают RabbitMQ cluster-operator и topology-operator. Сообщение из очереди получает один потребитель, и после подтверждения брокер его удаляет. Клиенты подключаются к Service `rabbitmq-<имя>` по протоколу AMQP на порт 5672.',
    'RabbitMQ is a Cozystack catalog application with a task-queue broker, deployed by the RabbitMQ cluster-operator and topology-operator. A message in a queue goes to one consumer, and once it is acknowledged the broker deletes it. Clients connect to the `rabbitmq-<name>` Service over AMQP on port 5672.',
  ], { en: ['RabbitMQ'] }),
  c('cozy.rabbitmq-vhost', 'rabbitmq-jobs', ['vhost RabbitMQ', 'RabbitMQ vhost'], [
    'Vhost (virtual host) — отдельное пространство очередей и обменников внутри одного брокера RabbitMQ со своими правами. В заказе Cozystack права на vhost выдают ролями: `admin` получает права настраивать, писать и читать, `readonly` — только читать. Пользователь без роли на vhost не может к нему подключиться.',
    'A vhost (virtual host) is a separate space of queues and exchanges inside one RabbitMQ broker, with its own permissions. In a Cozystack order the permissions to a vhost are given by roles: `admin` gets the permissions to configure, write and read, and `readonly` only to read. A user without a role on the vhost cannot connect to it.',
  ], { ru: ['vhost'], en: ['virtual host'] }),
];
