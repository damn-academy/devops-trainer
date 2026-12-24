// Lab c1.kafka-events «Очередь событий заказов» (module 5, lesson
// cozystack-app-teams.lab-kafka), as the administrator of tenant academy.
// Facts: packages/apps/kafka of v1.8.0 (kafka.replicas, kafka.size,
// controllerStorageSize, topics[] with required name/partitions/replicas,
// one KafkaTopic kafka-events-<topic> per topic, the plain listener on 9092
// of Service kafka-events-kafka-bootstrap), Strimzi KRaft node groups, Apache
// Kafka 4.x console tools (bin/*.sh). Tenant roles do not read
// kafka.strimzi.io objects, so topics are listed through Kafka itself.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, isTrue, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';
import { runsCommand } from '../../labs/cmd';

const KAFKA_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: ""        # впишите: три брокера
    size: ""            # впишите: том 2 ГиБ для каждого брокера
    resourcesPreset: t1.small
  topics:
  - name: orders
    partitions: ""      # впишите: три партиции
    replicas: ""        # впишите: три реплики каждой партиции
    config:
      min.insync.replicas: 2   # запись подтверждается, когда её приняли две реплики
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
    replicas: ""        # fill in: three replicas of each partition
    config:
      min.insync.replicas: 2   # a write is acknowledged once two replicas have it
`);

type Topic = { name?: string; partitions?: unknown; replicas?: unknown };
const topic = (c: CozyFacts, name: string) => ((app(c, 'Kafka', 'events')?.spec.topics ?? []) as Topic[]).find((t) => t.name === name);
const threeByThree = (t: Topic | undefined) => !!t && Number(t.partitions) === 3 && Number(t.replicas) === 3;
const BOOTSTRAP = /kafka-events-kafka-bootstrap(\.tenant-academy)?(\.svc)?:9092/;

export const kafkaEvents: CozyLab = {
  id: 'c1.kafka-events',
  title: bi('Очередь событий заказов', 'The order event queue'),
  intro: bi(
    'Склад, аналитика и программа расчёта счетов должны узнавать о каждом заказе. Вы закажете Kafka `events` с топиком `orders`, отправите и прочитаете событие заказа клиентами Kafka, затем добавите топик `payments` правкой заказа, а в конце удалите Kafka и вместе с платформенной командой освободите место, которое она занимала в квоте.',
    'The warehouse, analytics and the invoicing program must learn about each order. You will order the `events` Kafka with the `orders` topic, send and read an order event with the Kafka clients, then add the `payments` topic by editing the order, and at the end delete Kafka and, together with the platform team, free the room it took in the quota.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  prepare: [...ACADEMY],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  setup: (s) => ensureQuotaAtLeast(s, BROKERS_QUOTA),
  files: { 'kafka-events.yaml': KAFKA_BLANK },
  sample: {
    command: 'kafka-topics.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --list',
    output: '__consumer_offsets\norders\npayments',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ Kafka', 'The Kafka order'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. Откройте заготовку командой `nano kafka-events.yaml` и впишите три брокера (`replicas: 3` в разделе `kafka`), том 2 ГиБ (`2Gi`) и у топика `orders` три партиции и три реплики. Партиции позволяют читать топик нескольким потребителям параллельно, а реплики партиций лежат на разных брокерах, поэтому при выходе из строя одного брокера топик остаётся доступен. Чтобы при этом не пропали уже подтверждённые события, производители отправляют их с `acks=all`, а топику задают `min.insync.replicas: 2`: эта строка уже стоит в разделе `config` заготовки. Отправьте заказ командой `kubectl apply -f kafka-events.yaml`.',
          'You work as `erin@example.org`, the administrator of the academy tenant. Open the draft with `nano kafka-events.yaml` and fill in three brokers (`replicas: 3` in the `kafka` section), a 2 GiB volume (`2Gi`), and three partitions and three replicas for the `orders` topic. Partitions let several consumers read the topic in parallel, and the replicas of a partition live on different brokers, so the topic stays available when one broker fails. So that events already acknowledged are not lost then, producers send them with `acks=all`, and the topic gets `min.insync.replicas: 2`: the draft already has this line in its `config` section. Send the order with `kubectl apply -f kafka-events.yaml`.',
        ),
        bi(
          'Пока Kafka разворачивается, выведите поды командой `kubectl get pods -n tenant-academy`: поды брокеров и поды контроллеров KRaft, которые хранят метаданные кластера, начинаются с `kafka-events-`. Следите за приложением командой `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w`, пока READY и WORKLOADS не станут True.',
          'While Kafka is being deployed, list the pods with `kubectl get pods -n tenant-academy`: the broker pods and the pods of the KRaft controllers, which keep the cluster’s metadata, start with `kafka-events-`. Watch the application with `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` until READY and WORKLOADS are True.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('Kafka events заказана с тремя брокерами и топиком orders из трёх партиций', 'The `events` Kafka is ordered with three brokers and the `orders` topic of three partitions'),
          hint: bi('Впишите в `kafka-events.yaml` три брокера, том `2Gi`, у топика `orders` значения `partitions: 3` и `replicas: 3` и наберите `kubectl apply -f kafka-events.yaml`.', 'Put three brokers, the volume `2Gi`, and `partitions: 3` and `replicas: 3` for the `orders` topic into `kafka-events.yaml`, and type `kubectl apply -f kafka-events.yaml`.'),
          check: (f) => {
            const a = app(f.c, 'Kafka', 'events');
            return !!a && Number((a.spec.kafka as { replicas?: unknown } | undefined)?.replicas) === 3 && threeByThree(topic(f.c, 'orders'));
          },
        },
        {
          id: 'ready',
          text: bi('Приложение events готово, его условия Ready и WorkloadsReady равны True', 'The `events` application is Ready and WorkloadsReady'),
          hint: bi('Наберите `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` и дождитесь строки, где READY и WORKLOADS равны True.', 'Type `kubectl get kafkas.apps.cozystack.io -n tenant-academy events -w` and wait for the row with True under READY and WORKLOADS.'),
          check: (f) => {
            const a = app(f.c, 'Kafka', 'events');
            return isTrue(a) && isTrue(a, 'workloadsReady');
          },
        },
      ],
    },
    {
      id: 'address',
      title: bi('Адрес для клиентов', 'The address for clients'),
      minutes: '8–12',
      body: [
        bi(
          'Выведите Service тенанта командой `kubectl get svc -n tenant-academy` и найдите `kafka-events-kafka-bootstrap` с портом 9092. Клиент Kafka подключается к этому адресу только в первый раз: брокер в ответ сообщает ему, где лежат партиции топика, и дальше клиент говорит с нужными брокерами сам. Внутри сети тенанта порт 9092 принимает клиентов без пароля, а снаружи Kafka открывается только с `external: true` на порту 9094 и пускает только пользователей из `spec.users`.',
          'List the tenant’s Services with `kubectl get svc -n tenant-academy` and find `kafka-events-kafka-bootstrap` with port 9092. A Kafka client connects to this address only the first time: the broker replies with where the topic’s partitions are, and from then on the client talks to the right brokers itself. Inside the tenant network port 9092 accepts clients without a password, while from outside Kafka opens only with `external: true` on port 9094 and admits only the users of `spec.users`.',
        ),
      ],
      goals: [
        {
          id: 'bootstrap',
          text: bi('Найден Service kafka-events-kafka-bootstrap', 'You found the `kafka-events-kafka-bootstrap` Service'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+(svc|services?)\b/, [/^kafka-events-kafka-bootstrap\s/m]),
        },
      ],
    },
    {
      id: 'event',
      title: bi('Событие от производителя к потребителю', 'An event from producer to consumer'),
      minutes: '12–20',
      body: [
        bi(
          'Отправьте событие клиентом-производителем, набрав `kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:`. Клиент покажет приглашение `>`; введите строку `1042:{"order":1042,"status":"created"}` и нажмите Enter. Часть до двоеточия станет ключом сообщения: все события одного заказа с одним ключом попадают в одну партицию и читаются по порядку. Закончите ввод сочетанием Ctrl+D.',
          'Send an event with the producer client: `kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:`. The client shows the prompt `>`; type the line `1042:{"order":1042,"status":"created"}` and press Enter. The part before the colon becomes the message key: all events of one order with the same key go to one partition and are read in order. Finish the input with Ctrl+D.',
        ),
        bi(
          'Прочитайте топик с начала клиентом-потребителем от имени группы склада: `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. Дочитав топик, потребитель не завершается, а ждёт новых сообщений; остановите его клавишами Ctrl+C. Группа запоминает, до какого места она дочитала, поэтому второй запуск той же команды новых строк не покажет, а потребитель с другим именем группы прочитает топик заново.',
          'Read the topic from the start with the consumer client on behalf of the warehouse’s group: `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. Once it has read the topic, the consumer does not exit but waits for new messages; stop it with Ctrl+C. The group remembers how far it has read, so a second run of the same command shows no new lines, while a consumer with another group name reads the topic again.',
        ),
      ],
      goals: [
        {
          id: 'produced',
          text: bi('В топик orders отправлено событие заказа', 'An order event is sent to the `orders` topic'),
          hint: bi('Наберите команду `kafka-console-producer.sh` из текста шага, введите строку события и нажмите Ctrl+D.', 'Type the `kafka-console-producer.sh` command from the step’s text, enter the event line and press Ctrl+D.'),
          check: (f) => (f.c.clients?.kafka?.[`${NS}/kafka-events/orders`] ?? []).length > 0,
        },
        {
          id: 'consumed',
          text: bi('Группа warehouse прочитала событие', 'The `warehouse` group read the event'),
          hint: bi('Наберите `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. Ключ `--from-beginning` действует, только пока группа ещё ничего не читала. Если группа `warehouse` уже запускалась без него, она запомнила конец топика и с этим ключом ничего не выведет: отправьте ещё одно событие производителем и снова запустите потребителя этой группы.', 'Type `kafka-console-consumer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --from-beginning --group warehouse`. The `--from-beginning` flag works only while the group has read nothing yet. If the group `warehouse` already ran without it, the group remembered the end of the topic and prints nothing even with the flag: send one more event with the producer and run the group’s consumer again.'),
          check: (f) => {
            const sent = (f.c.clients?.kafka?.[`${NS}/kafka-events/orders`] ?? []).map((m) => m.value);
            return f.c.typed.some((t) => /^kafka-console-consumer(\.sh)?\b/.test(t.line) && BOOTSTRAP.test(t.line) && /--group[ =]warehouse\b/.test(t.line) && sent.some((v) => t.out.includes(v)));
          },
        },
      ],
    },
    {
      id: 'payments',
      title: bi('Топик для платежей', 'A topic for payments'),
      minutes: '20–28',
      body: [
        bi(
          'Платёжному сервису нужен свой топик. Сами, без подсказки команды, добавьте в Kafka `events` топик `payments` с тремя партициями и тремя репликами так, как команда меняет любое своё приложение, и убедитесь по списку топиков самой Kafka, что топик появился. В этом списке будет и служебный топик `__consumer_offsets`: Kafka создала его, когда группа `warehouse` впервые читала топик, и хранит в нём, докуда дочитала каждая группа. Если в списке окажется и топик с опечаткой в имени, например `order`, это след производителя с неверным `--topic`: брокер этой Kafka создаёт незнакомый топик сам, с одной партицией. Клиент при этом печатает предупреждение `UNKNOWN_TOPIC_OR_PARTITION`, но сообщение записывает, а в заказе приложения такого топика нет. Поэтому топики описывают в заказе: так у каждого топика есть число партиций и реплик, которое выбрала команда, а не значения брокера по умолчанию.',
          'The payment service needs a topic of its own. On your own, with no command given, add the `payments` topic with three partitions and three replicas to the `events` Kafka the way the team changes any of its applications, and make sure from Kafka’s own list of topics that the topic appeared. The list also holds the internal topic `__consumer_offsets`: Kafka created it when the group `warehouse` first read a topic, and keeps there how far each group has read. If the list also has a topic with a typo in its name, such as `order`, it is the trace of a producer with a wrong `--topic`: the broker of this Kafka creates an unknown topic itself, with one partition. The client prints the warning `UNKNOWN_TOPIC_OR_PARTITION` but writes the message, and the application’s order has no such topic. This is why topics are described in the order: then every topic has the number of partitions and replicas the team chose, not the broker’s defaults.',
        ),
      ],
      goals: [
        {
          id: 'payments',
          text: bi('Топик payments добавлен в заказ и есть в списке топиков Kafka', 'The `payments` topic is added to the order and is in Kafka’s list of topics'),
          hint: bi('Топики описывает заказ приложения, и только он: топик, созданный командой внутри Kafka, платформа не знает и при следующей правке заказа не опишет. Измените файл заказа и отправьте его тем же способом, что и в первой части, а список топиков спросите у Kafka её клиентом для топиков.', 'Topics are described by the application order alone: a topic created by a command inside Kafka is unknown to the platform and is not described by the next change of the order. Change the order file and send it the same way as in the first part, and ask Kafka for the list of topics with its topics client.'),
          // The list must come after the order changed: a list printed while payments existed only as a topic
          // created inside Kafka counted later (review round 24.12.2026, ПРА-8/3).
          check: (f) => {
            if (!threeByThree(topic(f.c, 'payments'))) return false;
            const changed = f.c.typed.filter((t) => t.exit === 0 && /kafka\.apps\.cozystack\.io\/events (configured|patched|edited|replaced)/.test(t.out)).map((t) => t.at);
            return f.c.typed.some((t) => t.exit === 0 && runsCommand(t.line, /^kafka-topics(\.sh)?$/) && /--list\b/.test(t.line) && /^payments$/m.test(t.out) && changed.some((at) => at < t.at));
          },
        },
      ],
    },
    {
      id: 'free',
      title: bi('Освободить квоту', 'Free the quota'),
      minutes: '28–35',
      body: [
        bi(
          'Испытание Kafka закончено, и команда «Заказы» освобождает квоту для следующих лабораторных. Kafka `events` с тремя брокерами и тремя контроллерами занимает 6,5\u00a0процессора по лимитам (по одному у шести подов брокеров и контроллеров и 0,5 у пода entity operator, в котором два контейнера по 0,25) и 21\u00a0ГиБ хранилища: три тома брокеров по 2\u00a0ГиБ и три тома контроллеров по 5\u00a0ГиБ. Удалите приложение командой `kubectl delete kafkas.apps.cozystack.io -n tenant-academy events`. Когда поды брокеров и контроллеров, `kafka-events-b-…` и `kafka-events-c-…`, исчезнут из вывода `kubectl get pods -n tenant-academy`, выведите квоту командой `kubectl get resourcequota -n tenant-academy`: процессор и память освободились, а занятое хранилище `requests.storage` осталось прежним.',
          'The Kafka trial is over, and the Orders team frees the quota for the next labs. The `events` Kafka with three brokers and three controllers takes 6.5 CPUs in limits (one for each of the six broker and controller pods and 0.5 for the entity operator pod, whose two containers have 0.25 each) and 21 GiB of storage: three broker volumes of 2 GiB and three controller volumes of 5 GiB. Delete the application with `kubectl delete kafkas.apps.cozystack.io -n tenant-academy events`. When the broker and controller pods, `kafka-events-b-…` and `kafka-events-c-…`, are gone from the output of `kubectl get pods -n tenant-academy`, list the quota with `kubectl get resourcequota -n tenant-academy`: the CPU and memory are free again, while the storage in use, `requests.storage`, has not changed.',
        ),
        bi(
          'Хранилище не освободилось, потому что пулы брокеров и контроллеров Kafka создаются с `deleteClaim: false`, и заявки на тома `data-0-kafka-events-…` остались после удаления приложения. Администратор тенанта удалить их не может, это делает платформенная команда. Удаление заявок безвозвратно уничтожает тома вместе со всеми событиями прежней Kafka, поэтому о нём просят, только когда эти события больше не нужны, как здесь, после испытания. Эту часть закончите сами, без готовой команды: выберите в списке «Работать как» администратора платформы, удалите от его имени заявки этой Kafka по их общей метке `strimzi.io/cluster=kafka-events`, вернитесь к `erin@example.org` и убедитесь по квоте, что `requests.storage` уменьшилось на 21\u00a0ГиБ.',
          'The storage was not freed because the Kafka broker and controller pools are created with `deleteClaim: false`, and the volume claims `data-0-kafka-events-…` stayed after the application was deleted. The tenant administrator cannot delete them; the platform team does it. Deleting the claims destroys the volumes for good, together with every event of the old Kafka, so the team asks for it only when those events are no longer needed, as here, after the trial. Finish this part yourself, with no command given: pick the platform administrator in the “Act as” list, delete this Kafka’s claims on its behalf by their shared label `strimzi.io/cluster=kafka-events`, go back to `erin@example.org` and make sure from the quota that `requests.storage` is 21 GiB lower.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Kafka events удалена, а заявки на её тома остались в квоте', 'The `events` Kafka is deleted, and the claims of its volumes stayed in the quota'),
          hint: bi('Наберите `kubectl delete kafkas.apps.cozystack.io -n tenant-academy events`, дождитесь, пока исчезнут поды `kafka-events-b-…` и `kafka-events-c-…`, и выведите квоту командой `kubectl get resourcequota -n tenant-academy`.', 'Type `kubectl delete kafkas.apps.cozystack.io -n tenant-academy events`, wait for the `kafka-events-b-…` and `kafka-events-c-…` pods to go, and list the quota with `kubectl get resourcequota -n tenant-academy`.'),
          check: (f) => {
            if (!f.done.has('payments') || f.c.apps.some((a) => a.kind === 'Kafka' && a.name === 'events' && a.ns === NS)) return false;
            // Broker and controller pods (<cluster>-<pool>-<id>, pools b-… and c-…); the hook Jobs' pods stay until their TTL.
            if (f.c.pods.some((p) => p.ns === NS && /^kafka-events-[bc]-[0-9a-z]+-\d+$/.test(p.name))) return false;
            // By the platform's state, not by a printed quota: the claims of the deleted Kafka are still there
            // (review round 24.12.2026, ПРА-4/4 and ПРА-8/1: a quota read with describe, or claims deleted before
            // the quota was printed, left the goal unreachable).
            return f.c.pvcs.some((c) => c.ns === NS && /^data-\d+-kafka-events-/.test(c.name));
          },
        },
        {
          id: 'claims',
          text: bi('Платформенная команда удалила заявки на тома Kafka, и хранилище квоты освободилось', 'The platform team deleted the Kafka volume claims, and the quota’s storage is free again'),
          hint: bi('Заявки на тома удаляет администратор платформы, а администратору тенанта kubectl откажет. Удалять их по одной не нужно, потому что команда удаления выбирает объекты по метке так же, как команда вывода.', 'The platform administrator deletes volume claims, and kubectl rejects the tenant administrator. There is no need to delete them one by one, since a delete selects objects by label just as a get does.'),
          answer: bi('Выберите в списке «Работать как» администратора платформы и наберите `kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events`.', 'Pick the platform administrator in the “Act as” list and type `kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events`.'),
          check: (f) => f.done.has('payments') && !f.c.apps.some((a) => a.kind === 'Kafka' && a.name === 'events' && a.ns === NS)
            && !f.c.pods.some((p) => p.ns === NS && /^kafka-events-[bc]-[0-9a-z]+-\d+$/.test(p.name))
            && !f.c.pvcs.some((c) => c.ns === NS && /kafka-events/.test(c.name)),
        },
      ],
    },
  ],
};
