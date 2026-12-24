// Module 5, the lab lessons: «Кэш для каталога» (lab c1.redis-cache),
// «Очередь событий заказов» (lab c1.kafka-events) and «Очередь задач для
// счетов» (lab c1.rabbitmq-jobs), all as the administrator of tenant academy.
// The labs are ../labs/{redis-cache,kafka-events,rabbitmq-jobs}.ts
// Facts: golden 05-redis.txt (Redis objects and
// names), packages/apps/{redis,kafka,rabbitmq} of v1.8.0 and the tenant roles
// in packages/system/cozystack-basics/templates/clusterroles.yaml (the tenant
// admin may delete pods, reads events, and does not read the operators'
// objects such as RedisFailover, KafkaTopic or the RabbitMQ User).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../m4/shared';

export const labRedis: Lesson = {
  id: 'cozystack-app-teams.lab-redis',
  block: BLOCK,
  title: bi('Лабораторная работа «Кэш для каталога»', 'Lab: a cache for the catalog'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете Redis `cache`, достаёте его пароль через `tenantsecrets`, записываете и читаете ключ клиентом `redis-cli`, а потом удаляете под основного экземпляра и проверяете, что Sentinel сделал основным другой экземпляр и ключ по-прежнему читается.',
    'As the administrator of the academy tenant you order Redis `cache`, get its password through `tenantsecrets`, write and read a key with the `redis-cli` client, then delete the primary’s pod and check that Sentinel made the other instance the primary and the key can still be read.',
  ),
  introduces: [],
  uses: ['cozy.redis-sentinel', 'cozy.app-credentials-secret', 'cozy.application', 'cozy.app-conditions', 'cozy.access-level', 'k8s.pod', 'k8s.service'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.redis, S.redisChart, S.redisSentinel]),
  sections: [
    text(
      'why',
      'Страница каталога в сервисе заказов открывается медленно, потому что на каждый товар сервис спрашивает склад об остатках. Команда решила запоминать ответы склада в Redis на пять минут. Прежде чем переключать на кэш настоящий сервис, команда хочет убедиться в двух вещах: что сервис сможет подключиться к кэшу с паролем и что кэш продолжит отвечать, если основной экземпляр Redis пропадёт вместе с узлом.',
      'The catalog page of the order service opens slowly, because for every item the service asks the warehouse about stock. The team decided to keep the warehouse’s responses in Redis for five minutes. Before it switches the real service to the cache, the team wants to be sure of two things: that the service can connect to the cache with a password, and that the cache keeps responding if the Redis primary goes away together with its node.',
      'hook',
    ),
    text(
      'what',
      'Перед модулем 5 платформенная команда «Веллума» увеличила квоту academy до 32\u00a0процессоров, 48\u00a0ГиБ памяти и 160\u00a0ГиБ хранилища. В модулях 5–8 команда «Заказы» испытывает приложения с несколькими экземплярами: одна Kafka возьмёт 6,5\u00a0процессора и 21\u00a0ГиБ хранилища, собственное хранилище объектов тенанта в модуле 6 — ещё около 11\u00a0процессоров (одиннадцать подов SeaweedFS с лимитом в один процессор) и не меньше 40\u00a0ГиБ томов, а базы модуля 4 продолжают работать и занимают свою часть квоты. В этой лабораторной вы работаете от имени `erin@example.org`, администратора тенанта academy. В домашней папке лежит заготовка заказа Redis `cache`: вы впишете в неё два экземпляра и том и отправите заказ командой `kubectl apply`. Когда приложение станет готовым, вы найдёте два пода с данными и три пода Sentinel, достанете пароль из секрета `redis-cache-auth` через `tenantsecrets` и подключитесь клиентом `redis-cli` к Service `rfrm-redis-cache`, который ведёт к основному экземпляру. Там вы запишете ключ с ответом склада и прочитаете его. Затем вы узнаете, какой под сейчас основной. Вывод `INFO replication` через `rfrm-redis-cache` покажет роль `master` и IP-адрес реплики, но не имя пода, поэтому имя проще спросить у Kubernetes: оператор ставит основному экземпляру метку `redisfailovers-role=master`, и команда `kubectl get pods -n tenant-academy -L redisfailovers-role` покажет её в отдельном столбце. Этот под вы удалите командой `kubectl delete pod`, которую уровень доступа `admin` разрешает. В последней части вы без подсказки проверите, что основным стал другой экземпляр и что ключ читается через тот же адрес. Шаги и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'Before module 5, Vellum’s platform team raised the quota of academy to 32 CPUs, 48 GiB of memory and 160 GiB of storage. In modules 5 to 8 the Orders team tries out applications with several instances each: Kafka alone takes 6.5 CPUs and 21 GiB of storage, the tenant’s own object store in module 6 about 11 more CPUs (eleven SeaweedFS pods with a limit of one CPU each) and at least 40 GiB of volumes, and the databases of module 4 keep running and use their share of the quota. In this lab you work as `erin@example.org`, the administrator of the academy tenant. Your home directory has a draft order of Redis `cache`: you will fill in two instances and a volume and send the order with `kubectl apply`. Once the application is ready, you will find two data pods and three Sentinel pods, get the password from the `redis-cache-auth` secret through `tenantsecrets`, and connect with the `redis-cli` client to the `rfrm-redis-cache` Service, which points to the primary. There you will write a key with a warehouse response and read it back. Then you will find out which pod is the primary now. The output of `INFO replication` through `rfrm-redis-cache` shows the `master` role and the replica’s IP address but not the pod’s name, so it is easier to ask Kubernetes: the operator puts the `redisfailovers-role=master` label on the primary, and `kubectl get pods -n tenant-academy -L redisfailovers-role` shows it in a separate column. You will delete that pod with `kubectl delete pod`, which the `admin` access level allows. In the last part you will check without hints that the other instance became the primary and that the key can be read through the same address. The steps and the goals, which are checked automatically, are in the lab panel on the left.',
    ),
    lab('c1.redis-cache'),
    ...after(
      text(
        'saw',
        'Когда вы удалили под основного экземпляра, все соединения с ним оборвались. Два из трёх Sentinel согласились, что основной экземпляр недоступен, и назначили основным экземпляром бывшую реплику, а оператор перенёс на неё метку `redisfailovers-role=master`, по которой Service `rfrm-redis-cache` выбирает под. Поэтому при повторном подключении по тому же адресу ответил уже другой под, а `INFO replication` показал у него роль `master`. Удалённый под StatefulSet создал заново, и Sentinel сделал его репликой нового основного экземпляра.',
        'When you deleted the primary’s pod, every connection to it dropped. Two of the three Sentinels agreed that the primary was unavailable and made the former replica the primary, and the operator moved the `redisfailovers-role=master` label, by which the `rfrm-redis-cache` Service selects its pod, to it. That is why a different pod responded when you reconnected to the same address, and `INFO replication` showed it with the `master` role. The StatefulSet recreated the deleted pod, and Sentinel made it a replica of the new primary.',
        'review',
      ),
      text(
        'saw-key',
        'Ключ сохранился после переключения, потому что вы записали его заранее и реплика успела его получить. Ключ, записанный за мгновение до удаления пода, мог бы до реплики не дойти: репликация в Redis асинхронная. Для кэша это допустимо, а сервису заказов из урока нужно одно: после обрыва соединения переподключаться к `rfrm-redis-cache`, а не к имени конкретного пода. Через `tenantsecrets` вы прочитали пароль так же, как в модуле 4 читали пароли MariaDB и ClickHouse.',
        'The key was still there after the failover because you wrote it in advance and the replica had time to receive it. A key written a moment before the pod was deleted might not have reached the replica: replication in Redis is asynchronous. For a cache this is acceptable, and the order service from the lesson needs one thing: after a dropped connection, reconnect to `rfrm-redis-cache` rather than to the name of a particular pod. You read the password through `tenantsecrets` the same way you read the MariaDB and ClickHouse passwords in module 4.',
        'review',
      ),
    ),
  ],
};

export const labKafka: Lesson = {
  id: 'cozystack-app-teams.lab-kafka',
  block: BLOCK,
  title: bi('Лабораторная работа «Очередь событий заказов»', 'Lab: the order event queue'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете Kafka `events` с топиком `orders` из трёх партиций, отправляете и читаете событие заказа клиентами Kafka, а затем добавляете топик `payments` правкой заказа.',
    'As the administrator of the academy tenant you order the `events` Kafka with the `orders` topic of three partitions, send and read an order event with the Kafka clients, and then add the `payments` topic by editing the order.',
  ),
  introduces: [],
  uses: ['cozy.kafka', 'cozy.kafka-partition', 'cozy.application', 'cozy.app-conditions', 'k8s.service', 'k8s.pod'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.kafka, S.kafkaChart, S.strimzi]),
  sections: [
    text(
      'why',
      'Склад, аналитика и программа расчёта счетов должны узнавать о каждом заказе, не замедляя его оформление. Команда «Заказы» решила, что сервис заказов будет записывать события в Kafka, а каждый получатель будет читать их сам. В этой лабораторной вы заказываете Kafka для команды, проверяете, что событие проходит от производителя к потребителю, и добавляете второй топик для платежей так, как это будут делать в команде: правкой заказа, а не командой внутри Kafka.',
      'The warehouse, analytics and the invoicing program must learn about each order without slowing down checkout. The Orders team decided that the order service will write events to Kafka and each recipient will read them on its own. In this lab you order Kafka for the team, check that an event travels from a producer to a consumer, and add a second topic for payments the way the team will do it: by editing the order, not with a command inside Kafka.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете от имени `erin@example.org`, администратора тенанта academy. В домашней папке лежит заготовка заказа Kafka `events`: вы впишете в неё три брокера, размер тома и топик `orders` с тремя партициями и тремя репликами и отправите заказ. Пока Kafka разворачивается, вы найдёте поды брокеров и контроллеров и Service `kafka-events-kafka-bootstrap`. Когда приложение станет Ready и WorkloadsReady, вы отправите в `orders` событие о заказе программой `kafka-console-producer.sh` и прочитаете его программой `kafka-console-consumer.sh` из дистрибутива Kafka. Объекты KafkaTopic оператора тенанту не видны, поэтому список топиков вы спросите у самой Kafka. Затем вы без подсказки добавите в заказ топик `payments` и убедитесь, что Kafka его создала. В последней части вы удалите Kafka и увидите, что хранилище квоты не освободилось: заявки на тома брокеров и контроллеров остались после удаления приложения, и удалить их может только платформенная команда, от имени которой вы и закончите лабораторную. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as `erin@example.org`, the administrator of the academy tenant. Your home directory has a draft order of Kafka `events`: you will fill in three brokers, the volume size and the `orders` topic with three partitions and three replicas, and send the order. While Kafka is being deployed, you will find the broker and controller pods and the `kafka-events-kafka-bootstrap` Service. Once the application is Ready and WorkloadsReady, you will send an order event to `orders` with the `kafka-console-producer.sh` program and read it with `kafka-console-consumer.sh`, both from the Kafka distribution. The operator’s KafkaTopic objects are not visible to the tenant, so you will ask Kafka itself for the list of topics. Then you will add the `payments` topic to the order without hints and make sure that Kafka created it. In the last part you will delete Kafka and see that the quota’s storage was not freed: the claims of the broker and controller volumes stayed after the application was deleted, and only the platform team can delete them, so you finish the lab on its behalf. The steps and the goals are in the lab panel on the left.',
    ),
    lab('c1.kafka-events'),
    ...after(
      text(
        'saw',
        'Каждый топик из `spec.topics` чарт превратил в объект KafkaTopic, а оператор Strimzi создал по нему топик в Kafka. Поэтому добавленный в заказ топик `payments` появился в списке, который вернула сама Kafka, хотя вы не запускали ни одной команды управления топиками. Сами объекты KafkaTopic администратору тенанта не видны, команда `kubectl get kafkatopics` получит отказ Forbidden, поэтому дошёл ли топик до оператора, команда проверяет своими правами: по условиям приложения `events`, которые снова True, и по списку топиков, который возвращает сама Kafka. Если удалить топик из заказа, оператор удалит его из Kafka вместе с сообщениями, так что список топиков в заказе стоит менять так же внимательно, как схему базы.',
        'The chart turned each topic of `spec.topics` into a KafkaTopic object, and the Strimzi operator created a topic in Kafka from it. That is why the `payments` topic you added to the order appeared in the list Kafka itself returned, although you ran no topic management command. The KafkaTopic objects themselves are not visible to a tenant administrator, and `kubectl get kafkatopics` gets a Forbidden error, so the team checks with its own permissions that a topic reached the operator: by the conditions of the `events` application, which are True again, and by the list of topics Kafka itself returns. If you remove a topic from the order, the operator deletes it from Kafka together with its messages, so the topic list in the order deserves the same care as a database schema.',
        'review',
      ),
      text(
        'saw-consumer',
        'Потребитель прочитал событие, которое производитель отправил раньше, чем потребитель запустился: Kafka не удаляет прочитанное и хранит события до конца срока хранения топика. Производитель подключался к `kafka-events-kafka-bootstrap:9092` без пароля. Внутри сети тенанта так и задумано, а снаружи Kafka принимает только пользователей из `spec.users` на порту 9094, который открывается с `external: true`.',
        'The consumer read the event that the producer had sent before the consumer started: Kafka does not delete what has been read and keeps events until the topic’s retention runs out. The producer connected to `kafka-events-kafka-bootstrap:9092` without a password. Inside the tenant network this is by design, while from outside Kafka accepts only the users in `spec.users` on port 9094, which opens with `external: true`.',
        'review',
      ),
    ),
  ],
};

export const labRabbitmq: Lesson = {
  id: 'cozystack-app-teams.lab-rabbitmq',
  block: BLOCK,
  title: bi('Лабораторная работа «Очередь задач для счетов»', 'Lab: a task queue for invoices'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете RabbitMQ `jobs` с vhost `invoices` и пользователями с разными правами, публикуете задание на счёт и забираете его из очереди, а затем проверяете, что пользователь без прав на vhost получает отказ.',
    'As the administrator of the academy tenant you order RabbitMQ `jobs` with the `invoices` vhost and users with different permissions, publish an invoice task and take it from the queue, and then check that a user without permissions on the vhost is rejected.',
  ),
  introduces: [],
  uses: ['cozy.rabbitmq', 'cozy.rabbitmq-vhost', 'cozy.app-credentials-secret', 'cozy.application', 'cozy.app-conditions', 'k8s.service'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.rabbitmq, S.rabbitmqChart, S.rabbitmqAccess]),
  sections: [
    text(
      'why',
      'Программа расчёта счетов из модуля 4 будет брать задания из очереди, и команде важно, чтобы доступ к этой очереди был только у тех, кому он нужен. Сервис заказов публикует задания, программа счетов их забирает, а отчётный сервис к очереди счетов доступа иметь не должен. В этой лабораторной вы описываете эти права в заказе RabbitMQ и проверяете их на деле: и разрешённые действия, и отказ.',
      'The invoicing program from module 4 will take tasks from a queue, and the team wants access to that queue to be limited to those who need it. The order service publishes tasks, the invoicing program takes them, and the reporting service must have no access to the invoice queue. In this lab you describe these permissions in the RabbitMQ order and test them in practice: both the allowed actions and the rejection.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете от имени `erin@example.org`, администратора тенанта academy. В заготовке заказа RabbitMQ `jobs` уже перечислены три пользователя, `billing`, `audit` и `reports`, и vhost `invoices`, а вы впишете роли: `billing` получит роль `admin`, `audit` — роль `readonly`, а `reports` не получит никакой. Когда приложение станет готовым, вы найдёте Service `rabbitmq-jobs` и прочитаете пароль `billing` из секрета `rabbitmq-jobs-billing-credentials` через `tenantsecrets`. От имени `billing` вы объявите в `invoices` очередь, опубликуете в неё задание на счёт и заберёте его. В последней части вы без подсказки попробуете подключиться к `invoices` от имени `reports` и прочитаете отказ брокера. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as `erin@example.org`, the administrator of the academy tenant. The draft order of RabbitMQ `jobs` already lists three users, `billing`, `audit` and `reports`, and the `invoices` vhost, and you will fill in the roles: `billing` gets the `admin` role, `audit` the `readonly` role, and `reports` none. Once the application is ready, you will find the `rabbitmq-jobs` Service and read the password of `billing` from the `rabbitmq-jobs-billing-credentials` secret through `tenantsecrets`. As `billing` you will declare a queue in `invoices`, publish an invoice task to it and take the task. In the last part you will try without hints, to connect to `invoices` as `reports` and read the broker’s rejection. The steps and the goals are in the lab panel on the left.',
    ),
    lab('c1.rabbitmq-jobs'),
    ...after(
      text(
        'saw',
        'По ролям из заказа чарт создал объекты Permission, а topology-operator выдал по ним права в брокере: `billing` настраивает, пишет и читает всё в `invoices`, `audit` только читает. Пользователь `reports` в брокере есть, и пароль у него есть, но объекта Permission для `invoices` у него нет, поэтому брокер отказал ему уже при подключении к vhost, ещё до первой команды. Отказ при подключении к vhost почти всегда значит одно: пользователя нет ни в одной роли этого vhost в заказе.',
        'From the roles of the order the chart created Permission objects, and topology-operator granted the permissions in the broker from them: `billing` configures, writes and reads everything in `invoices`, `audit` only reads. The `reports` user exists in the broker and has a password, but has no Permission object for `invoices`, so the broker rejected it as soon as it connected to the vhost, before the first command. A rejection on connecting to a vhost almost always means one thing: the user is in none of the vhost’s roles in the order.',
        'review',
      ),
      text(
        'saw-ack',
        'Задание, которое вы забрали от имени `billing`, брокер удалил из очереди, когда клиент подтвердил его получение. Если бы программа счетов завершилась аварийно до подтверждения, задание вернулось бы в очередь и досталось бы другой копии программы. Пароли пользователей RabbitMQ лежат каждый в своём секрете `rabbitmq-jobs-<пользователь>-credentials`, и все они видны через `tenantsecrets`.',
        'The task you took as `billing` was deleted from the queue by the broker once the client acknowledged it. Had the invoicing program crashed before the acknowledgement, the task would have returned to the queue and gone to another copy of the program. The RabbitMQ users’ passwords are each in their own `rabbitmq-jobs-<user>-credentials` secret, and all of them are visible through `tenantsecrets`.',
        'review',
      ),
    ),
  ],
};
