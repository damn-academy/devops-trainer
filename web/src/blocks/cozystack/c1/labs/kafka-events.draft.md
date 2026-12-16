# Lab draft: c1.kafka-events «Очередь событий заказов» (module 5)

Lesson: `cozystack-app-teams.lab-kafka`. Phase 2 turns this draft into `labs/kafka-events.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- Kind `Kafka`, prefix `kafka-` (`packages/system/kafka-rd/cozyrds/kafka.yaml`), name at most 44 characters. HelmRelease `kafka-events`.
- Values (`packages/apps/kafka/values.yaml`): `kafka.replicas` (3), `kafka.size` (10Gi), `kafka.resourcesPreset` (c1.small), `kafka.controllerStorageSize` (5Gi), `topics[]` with required `name`, `partitions`, `replicas` and optional `config`, `users` (only for the external listener 9094, SCRAM-SHA-512, username `kafka-events.<name>`, every user reads and writes every topic), `external`, `tls`, `version` (v4.3).
- Strimzi in KRaft: broker KafkaNodePool with `kafka.replicas` replicas, controller pool with 3 replicas (1 when `kafka.replicas` ≤ 1), both `deleteClaim: false` (README «Deletion and PVC retention»). Controller pod names `kafka-events-c-<hash>-<id>` (cozyrd description); broker pod names: take from Strimzi of the version pinned in 1.8.0.
- Each topic renders a KafkaTopic `kafka-events-<kebab(topic)>` with `topicName`, `partitions`, `replicas`, label `strimzi.io/cluster: kafka-events` (`templates/topics.yaml`).
- Listeners: `plain` 9092 internal without TLS, `tls` 9093 internal, external 9094 only with `external: true`. Service visible to the tenant: `kafka-events-kafka-bootstrap`; secrets: `kafka-events-clients-ca-cert`, `kafka-events-cluster-ca-cert` and the user secrets.
- Tenant roles cannot read `kafka.strimzi.io` objects; the learner checks topics through Kafka itself (`kafka-topics --bootstrap-server … --list`, or the console if it shows topics).
- No golden transcript exists for Kafka: `kubectl get` columns of the pods and the client outputs must come from Strimzi and Kafka of the pinned versions.

## prepare

`TENANT_ACADEMY`, identity `academy-admin`. Draft `~/kafka-events.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: ___       # three brokers
    size: ___           # 5Gi
  topics:
  - name: orders
    partitions: ___     # three partitions
    replicas: ___       # three copies
```

## Part 1. The order (0–10 min)

RU. Команде нужна очередь событий о заказах. Впишите три брокера, том 5Gi и топик `orders` с тремя разделами и тремя копиями, отправьте заказ и следите за ним, пока READY и WORKLOADS не станут True. Пока Kafka разворачивается, выведите поды тенанта и найдите брокеры и контроллеры.

EN. The team needs a queue of order events. Fill in three brokers, a 5Gi volume and the topic `orders` with three partitions and three copies, send the order and watch it until READY and WORKLOADS are True. While Kafka is deployed, list the tenant’s pods and find the brokers and the controllers.

Goals:
- `ordered`: Kafka `events` with `kafka.replicas: 3` and topic `orders` (partitions 3, replicas 3), created by erin. Fact: `apps`.
- `ready`: Ready and WorkloadsReady True seen in a typed get.
- Misconception to model: a topic without `partitions` or `replicas` is refused by the API with the real schema error of cozystack-api (take the text from the engine).

## Part 2. The address (10–15 min)

RU. Выведите Service тенанта и найдите `kafka-events-kafka-bootstrap` с портом 9092. Через него подключаются все клиенты внутри сети тенанта.

EN. List the tenant’s Services and find `kafka-events-kafka-bootstrap` with port 9092. All clients inside the tenant network connect through it.

Goal `bootstrap`: typed `get svc` output contains `kafka-events-kafka-bootstrap`.

## Part 3. Send and read an event (15–25 min)

RU. Отправьте событие: `kafka-console-producer --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:` и введите строку `1042:{"order":1042,"status":"created"}`. Затем прочитайте топик с начала: `kafka-console-consumer --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`.

EN. Send an event: `kafka-console-producer --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:` and type `1042:{"order":1042,"status":"created"}`. Then read the topic from the start: `kafka-console-consumer --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`.

Goals:
- `produced`: `clients` fact: at least one message in topic `orders` of `kafka-events`.
- `consumed`: `clients` fact: a consumer in group `warehouse` read that message.
- Connecting to port 9094 without `external: true` must fail the way the real client does (connection refused / timeout in the client’s own words).

## Final goal without a ready command (25–35 min)

RU. Платёжному сервису нужен свой топик. Сами, без подсказки команды, добавьте в Kafka `events` топик `payments` с тремя разделами и тремя копиями так, как команда меняет любое приложение, и убедитесь, что Kafka его создала.

EN. The payment service needs a topic of its own. On your own, with no command given, add the topic `payments` with three partitions and three copies to Kafka `events` the way the team changes any application, and make sure Kafka created it.

Goal `payments`: the Kafka app spec has topic `payments` (partitions 3, replicas 3) added by erin through the API (not a topic created by a client command), the emulator has KafkaTopic `kafka-events-payments` Ready, and the learner listed topics through Kafka (typed `kafka-topics … --list` with `payments` in the output). A topic created only with `kafka-topics --create` does not count: the hint says the order is the source of truth.
