// Lab c1.kafka-events «Очередь событий заказов» (module 5, lesson
// cozystack-app-teams.lab-kafka), as the administrator of tenant academy.
// Facts: packages/apps/kafka of v1.8.0 (kafka.replicas, kafka.size,
// controllerStorageSize, topics[] with required name/partitions/replicas,
// one KafkaTopic kafka-events-<topic> per topic, the plain listener on 9092
// of Service kafka-events-kafka-bootstrap), Strimzi KRaft node pools, Apache
// Kafka 4.x console tools (bin/*.sh). Tenant roles do not read
// kafka.strimzi.io objects, so topics are listed through Kafka itself.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, TENANT_ACADEMY, app, isTrue, seenReady, typedOk } from './apps-common';

const KAFKA_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: ""        # впишите: три брокера
    size: ""            # впишите: том 2 ГиБ для каждого брокера
    resourcesPreset: t1.small
  topics:
  - name: orders
    partitions: ""      # впишите: три раздела
    replicas: ""        # впишите: три копии каждого раздела
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: ""        # fill in: three brokers
    size: ""            # fill in: a 2 GiB volume for each broker
    resourcesPreset: t1.small
  topics:
  - name: orders
    partitions: ""      # fill in: three partitions
    replicas: ""        # fill in: three copies of each partition
`);

type Topic = { name?: string; partitions?: unknown; replicas?: unknown };
const topic = (c: CozyFacts, name: string) => ((app(c, 'Kafka', 'events')?.spec.topics ?? []) as Topic[]).find((t) => t.name === name);
const threeByThree = (t: Topic | undefined) => !!t && Number(t.partitions) === 3 && Number(t.replicas) === 3;
const BOOTSTRAP = /kafka-events-kafka-bootstrap(\.tenant-academy)?(\.svc)?:9092/;

export const kafkaEvents: CozyLab = {
  id: 'c1.kafka-events',
  title: bi('Очередь событий заказов', 'The order event queue'),
  intro: bi(
    'Склад, аналитика и программа расчёта счетов должны узнавать о каждом заказе. Вы закажете Kafka `events` с топиком `orders`, отправите и прочитаете событие заказа клиентами Kafka, а затем добавите топик `payments` правкой заказа.',
    'The warehouse, analytics and the invoicing program must learn about each order. You will order Kafka `events` with the topic `orders`, send and read an order event with the Kafka clients, and then add the topic `payments` by editing the order.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [TENANT_ACADEMY],
  files: { 'kafka-events.yaml': KAFKA_BLANK },
  sample: {
    command: 'kafka-topics.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --list',
    output: 'orders\npayments',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ Kafka', 'The Kafka order'),
      minutes: '0–10',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. Откройте заготовку командой `nano kafka-events.yaml` и впишите три брокера (`replicas: 3` в разделе `kafka`), том 2 ГиБ (`2Gi`) и у топика `orders` три раздела и три копии. Разделы позволяют читать топик нескольким потребителям параллельно, а копии разделов лежат на разных брокерах, поэтому потеря одного брокера не теряет событий. Отправьте заказ командой `kubectl apply -f kafka-events.yaml`.',
          'You work as `erin@example.org`, the administrator of tenant academy. Open the draft with `nano kafka-events.yaml` and fill in three brokers (`replicas: 3` in the `kafka` section), a 2 GiB volume (`2Gi`), and three partitions and three copies for the topic `orders`. Partitions let several consumers read the topic in parallel, and the copies of a partition live on different brokers, so losing one broker loses no events. Send the order with `kubectl apply -f kafka-events.yaml`.',
        ),
        bi(
          'Если оставить у топика пустым число разделов или копий, API откажет в заказе и назовёт поле: у топика оба числа обязательны. Пока Kafka разворачивается, выведите поды командой `kubectl get pods -n tenant-academy`: поды брокеров и поды контроллеров KRaft, которые хранят метаданные кластера, начинаются с `kafka-events-`. Следите за приложением командой `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w`, пока READY и WORKLOADS не станут True.',
          'If you leave the number of partitions or copies of a topic empty, the API refuses the order and names the field: both numbers are required for a topic. While Kafka is deployed, list the pods with `kubectl get pods -n tenant-academy`: the broker pods and the pods of the KRaft controllers, which keep the cluster’s metadata, start with `kafka-events-`. Watch the application with `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` until READY and WORKLOADS are True.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Kafka events заказана с тремя брокерами и топиком orders из трёх разделов', 'Kafka `events` is ordered with three brokers and the topic `orders` of three partitions'),
          hint: bi('Впишите в `kafka-events.yaml` три брокера, том `2Gi`, у топика `orders` значения `partitions: 3` и `replicas: 3` и наберите `kubectl apply -f kafka-events.yaml`.', 'Put three brokers, the volume `2Gi`, and `partitions: 3` and `replicas: 3` for the topic `orders` into `kafka-events.yaml`, and type `kubectl apply -f kafka-events.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Kafka', 'events');
            return !!a && Number((a.spec.kafka as { replicas?: unknown } | undefined)?.replicas) === 3 && threeByThree(topic(f.c, 'orders'));
          },
        },
        {
          id: 'ready',
          text: bi('Приложение events в состоянии Ready и WorkloadsReady', 'The application `events` is Ready and WorkloadsReady'),
          hint: bi('Наберите `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` и дождитесь строки, где READY и WORKLOADS равны True.', 'Type `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` and wait for the row with True under READY and WORKLOADS.'),
          check: (f) => {
            const a = app(f.c, 'Kafka', 'events');
            return isTrue(a) && isTrue(a, 'workloadsReady') && seenReady(f.c, /kafkas?/, 'events');
          },
        },
      ],
    },
    {
      id: 'address',
      title: bi('Адрес для клиентов', 'The address for clients'),
      minutes: '10–15',
      body: [
        bi(
          'Выведите Service тенанта командой `kubectl get svc -n tenant-academy` и найдите `kafka-events-kafka-bootstrap` с портом 9092. Клиент Kafka подключается к этому адресу только в первый раз: брокер в ответ сообщает ему, где лежат разделы топика, и дальше клиент говорит с нужными брокерами сам. Внутри сети тенанта порт 9092 принимает клиентов без пароля, а снаружи Kafka открывается только с `external: true` на порту 9094 и пускает только пользователей из `spec.users`.',
          'List the tenant’s Services with `kubectl get svc -n tenant-academy` and find `kafka-events-kafka-bootstrap` with port 9092. A Kafka client connects to this address only the first time: the broker answers where the topic’s partitions are, and from then on the client talks to the right brokers itself. Inside the tenant network port 9092 accepts clients without a password, while from outside Kafka opens only with `external: true` on port 9094 and admits only the users of `spec.users`.',
        ),
      ],
      goals: [
        {
          id: 'bootstrap',
          text: bi('Найден Service kafka-events-kafka-bootstrap', 'The Service `kafka-events-kafka-bootstrap` is found'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+(svc|services?)\b/, [/^kafka-events-kafka-bootstrap\s/m]),
        },
      ],
    },
    {
      id: 'event',
      title: bi('Событие от производителя к потребителю', 'An event from producer to consumer'),
      minutes: '15–25',
      body: [
        bi(
          'Отправьте событие клиентом-производителем: `kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:`. Клиент покажет приглашение `>`; введите строку `1042:{"order":1042,"status":"created"}` и нажмите Enter. Часть до двоеточия станет ключом сообщения: все события одного заказа с одним ключом попадают в один раздел и читаются по порядку. Закончите ввод сочетанием Ctrl+D.',
          'Send an event with the producer client: `kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:`. The client shows the prompt `>`; type the line `1042:{"order":1042,"status":"created"}` and press Enter. The part before the colon becomes the message key: all events of one order with the same key go to one partition and are read in order. Finish the input with Ctrl+D.',
        ),
        bi(
          'Прочитайте топик с начала клиентом-потребителем от имени группы склада: `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. Группа запоминает, до какого места она дочитала, поэтому второй запуск той же команды новых строк не покажет, а потребитель с другим именем группы прочитает топик заново.',
          'Read the topic from the start with the consumer client on behalf of the warehouse’s group: `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. The group remembers how far it has read, so a second run of the same command shows no new lines, while a consumer with another group name reads the topic again.',
        ),
      ],
      goals: [
        {
          id: 'produced',
          text: bi('В топик orders отправлено событие заказа', 'An order event is sent to the topic `orders`'),
          hint: bi('Наберите команду `kafka-console-producer.sh` из текста шага, введите строку события и нажмите Ctrl+D.', 'Type the `kafka-console-producer.sh` command from the step’s text, enter the event line and press Ctrl+D.'),
          check: (f) => (f.c.clients?.kafka?.[`${NS}/kafka-events/orders`] ?? []).length > 0,
        },
        {
          id: 'consumed',
          text: bi('Группа warehouse прочитала событие', 'The group `warehouse` read the event'),
          hint: bi('Наберите `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`.', 'Type `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`.'),
          check: (f) => {
            const sent = (f.c.clients?.kafka?.[`${NS}/kafka-events/orders`] ?? []).map((m) => m.value);
            return f.c.typed.some((t) => /^kafka-console-consumer(\.sh)?\b/.test(t.line) && BOOTSTRAP.test(t.line) && /--group[ =]warehouse\b/.test(t.line) && sent.some((v) => t.out.includes(v)));
          },
        },
      ],
    },
    {
      id: 'payments',
      title: bi('Итоговая цель: топик для платежей', 'Final goal: a topic for payments'),
      minutes: '25–35',
      body: [
        bi(
          'Платёжному сервису нужен свой топик. Сами, без подсказки команды, добавьте в Kafka `events` топик `payments` с тремя разделами и тремя копиями так, как команда меняет любое своё приложение, и убедитесь по списку топиков самой Kafka, что топик появился.',
          'The payment service needs a topic of its own. On your own, with no command given, add the topic `payments` with three partitions and three copies to Kafka `events` the way the team changes any of its applications, and make sure from Kafka’s own list of topics that the topic appeared.',
        ),
      ],
      goals: [
        {
          id: 'payments',
          text: bi('Топик payments добавлен в заказ и есть в списке топиков Kafka', 'The topic `payments` is added to the order and is in Kafka’s list of topics'),
          hint: bi('Источник правды о топиках — заказ приложения: топик, созданный командой внутри Kafka, платформа не знает и при следующей правке заказа не опишет. Измените файл заказа и отправьте его тем же способом, что и в первой части, а список топиков спросите у Kafka её клиентом для топиков.', 'The application order is the source of truth about topics: a topic created by a command inside Kafka is unknown to the platform and is not described by the next change of the order. Change the order file and send it the same way as in the first part, and ask Kafka for the list of topics with its topics client.'),
          check: (f) => threeByThree(topic(f.c, 'payments')) && f.c.typed.some((t) => t.exit === 0 && /^kafka-topics(\.sh)?\b.*--list\b/.test(t.line) && /^payments$/m.test(t.out)),
        },
      ],
    },
  ],
};
