// Module 3, lesson 5 «Что видит команда при отказе основного экземпляра». What a
// service sees when the primary of Postgres orders is lost: its sessions to
// the old primary break (or hang until TCP gives up when the node lost power),
// new connections through -rw fail until CloudNativePG promotes the replica
// and points -rw at it, then writes go through again. The node is marked
// NotReady in less than a minute (C0 module 6, Kubernetes node controller),
// the promotion follows. Services: -rw primary only, -ro replicas only, -r any
// ready instance (CloudNativePG service management; transcript 03 lists the
// three). Replication is asynchronous by default (quorum.minSyncReplicas 0 and
// maxSyncReplicas 0 in values.yaml), so the last confirmed transactions may be
// missing on the new primary. The chart passes quorum to the legacy fields
// minSyncReplicas/maxSyncReplicas (db.yaml:469-470); for them CloudNativePG
// v1.30.0 lowers the required synchronous standbys to the healthy replicas
// (pkg/postgres/replication/legacy.go, getSyncReplicasData: «Ignore
// minSyncReplicas to enforce self-healing»), so on two instances writes wait
// only until the operator sees the replica gone and then go on unprotected.
// libpq parameters connect_timeout, keepalives_idle
// and tcp_user_timeout bound the wait.
// Timeline, errors and the operator-on-the-same-node case were recorded on a
// live v1.8.0 stand: goldens/1.8.0/stand-recheck-2026-12-24/01-postgres-
// primary-node-failure.txt (NotReady after 45 s, promotion about 21 s later
// with -rw empty meanwhile, 70 s in all; 6 min 53 s when the single-replica
// CloudNativePG operator ran on the lost node).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from './shared';

export const FAILOVER_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m3-timeline',
    bi('Узел с основным экземпляром базы `orders` внезапно выключился. Сервис открывает новые подключения через `postgres-orders-rw`. Когда они снова начнут проходить?', 'The node with the primary of the `orders` database suddenly powered off. The service opens new connections through `postgres-orders-rw`. When will they start to go through again?'),
    options(
      [bi('Примерно через минуту, когда узел помечен NotReady и реплика стала основной', 'In about a minute, once the node is marked NotReady and the replica is promoted'), bi('Пока Kubernetes не пометил узел, `-rw` ведёт на выключенный экземпляр. Узел помечают меньше чем через минуту, затем CloudNativePG назначает реплику основной и направляет на неё `-rw`.', 'Until Kubernetes marks the node, `-rw` points to the powered-off instance. The node is marked in less than a minute, then CloudNativePG promotes the replica and points `-rw` at it.')],
      [bi('Сразу, потому что `-rw` переключается в тот же миг, когда узел пропал', 'At once, because `-rw` switches the very moment the node is gone'), bi('Сначала платформа не знает об отказе: она ждёт отчётов kubelet, и всё это время `-rw` ведёт на выключенный экземпляр.', 'At first the platform does not know about the failure: it waits for the kubelet’s reports, and all that time `-rw` points to the powered-off instance.')],
      [bi('Только после того, как узел включат снова и прежний основной экземпляр запустится на нём', 'Only after the node is powered on again and the former primary starts on it again'), bi('CloudNativePG не ждёт возвращения узла: основной становится реплика, а прежний экземпляр потом вернётся репликой.', 'CloudNativePG does not wait for the node to come back: the replica is promoted, and the former instance later returns as a replica.')],
    ),
    ['cozy.failover', 'cozy.cnpg-services'],
  ),
  {
    id: 'cozy.q.c1-m3-services',
    kind: 'match',
    prompt: bi('У базы `orders` два экземпляра. Сопоставьте программу команды с адресом, который ей подходит.', 'The `orders` database has two instances. Match each program of the team with the address that suits it.'),
    pairs: [
      { id: 'api', left: bi('сервис заказов, который записывает новые заказы', 'the order service, which writes new orders'), right: 'postgres-orders-rw' },
      { id: 'heavy', left: bi('тяжёлые ночные отчёты, которые не должны нагружать основной экземпляр', 'heavy nightly reports that must not load the primary'), right: 'postgres-orders-ro' },
      { id: 'status', left: bi('страница состояния, которая читает число заказов и должна отвечать даже во время переключения', 'a status page that reads the number of orders and has to respond even during a failover'), right: 'postgres-orders-r' },
    ],
    explain: bi('Запись возможна только на основном экземпляре, поэтому сервису нужен `-rw`. `-ro` ведёт только на реплики и бережёт основной экземпляр от тяжёлых запросов. `-r` ведёт на любой готовый экземпляр, поэтому читать через него можно, пока работает хотя бы один экземпляр, даже если в нём нет самых последних записей.', 'Writes are possible only on the primary, so the service needs `-rw`. `-ro` points only to replicas and spares the primary heavy queries. `-r` points to any ready instance, so reads through it work while at least one instance is alive, even if it lacks the very latest writes.'),
    concepts: ['cozy.cnpg-services'],
  },
  mcq(
    'cozy.q.c1-m3-hang',
    bi('Узел с основным экземпляром базы потерял питание. Сервис заказов не пишет ни одной ошибки, а его запросы к базе не завершаются уже несколько минут, хотя метку `cnpg.io/instanceRole=primary` давно носит под нового основного экземпляра. Что поправить в сервисе?', 'The node with the database primary lost power. The order service logs no errors, yet its queries to the database have not finished for several minutes, although the pod of the new primary has long carried the `cnpg.io/instanceRole=primary` label. What should be fixed in the service?'),
    options(
      [bi('Задать в строке подключения `connect_timeout` и `tcp_user_timeout`', 'Set `connect_timeout` and `tcp_user_timeout` in the connection string'), bi('Выключенный узел не отвечает и не закрывает соединения, поэтому без ограничений по времени клиент ждёт ответа, пока TCP не оборвёт соединение сам, а при настройках Linux по умолчанию это около пятнадцати минут. С ними соединение с пропавшим сервером обрывается за секунды, пул открывает новое через `-rw` и попадает на новый основной экземпляр.', 'A powered-off node neither responds nor closes connections, so without time limits the client waits for a response until TCP breaks the connection by itself, which takes about fifteen minutes with the Linux defaults. With them the connection to the vanished server breaks within seconds, the pool opens a new one through `-rw` and reaches the new primary.')],
      [bi('Сменить адрес на `postgres-orders-ro`', 'Change the address to `postgres-orders-ro`'), bi('`-ro` ведёт только на реплики, а писать в них нельзя. После переключения у базы из двух экземпляров реплик не остаётся вовсе.', '`-ro` points only to replicas, which cannot take writes. After a failover a two-instance database has no replicas left at all.')],
      [bi('Записать в настройки сервиса адрес пода нового основного экземпляра', 'Put the address of the new primary’s pod into the service’s settings'), bi('`-rw` уже ведёт на новый основной экземпляр. Сервис ждёт ответа по старым соединениям, а адрес подов меняется при каждом пересоздании.', '`-rw` already points to the new primary. The service is stuck on old connections, and pod addresses change every time a pod is recreated.')],
    ),
    ['cozy.cnpg-services', 'cozy.failover'],
  ),
];

const SVC = `$ kubectl get svc -n tenant-academy
NAME                 TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
postgres-orders-r    ClusterIP   10.96.69.113    <none>        5432/TCP   2m29s
postgres-orders-ro   ClusterIP   10.96.151.169   <none>        5432/TCP   2m29s
postgres-orders-rw   ClusterIP   10.96.165.172   <none>        5432/TCP   2m29s`;

const ERRORS = `server closed the connection unexpectedly
	This probably means the server terminated abnormally
	before or while processing the request.

connection to server at "postgres-orders-rw.tenant-academy" (10.96.165.172), port 5432 failed: timeout expired`;

const DSN = 'host=postgres-orders-rw.tenant-academy dbname=orders user=web connect_timeout=5 keepalives_idle=10 tcp_user_timeout=15000';

export const primaryFailure: Lesson = {
  id: `${BLOCK}.primary-failure`,
  block: BLOCK,
  title: bi('Что видит команда при отказе основного экземпляра', 'What the team sees when the primary fails'),
  summary: bi(
    'Когда узел с основным экземпляром базы отказывает, CloudNativePG сам назначает основным экземпляром реплику, а в работе сервиса случается короткий перерыв. Урок показывает, что сервис видит в это время, сколько длится перерыв, почему адрес `-rw` менять не нужно, чем `-ro` отличается от `-r` и что сервис должен делать сам, чтобы продолжать работу при переключении без ручной помощи.',
    'When the node with the database primary fails, CloudNativePG promotes a replica by itself, and the service has a short interruption. The lesson shows what the service sees during that time, how long the interruption lasts, why the `-rw` address need not change, how `-ro` differs from `-r`, and what the service has to do by itself to keep working through a failover without manual help.',
  ),
  introduces: ['cozy.cnpg-services'],
  uses: ['cozy.failover', 'cozy.cloudnative-pg', 'cozy.pg-users', 'k8s.service', 'k8s.node', 'k8s.endpointslice'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.cnpgFailover, S.cnpgServices, S.cnpgReplication, S.cnpgSyncCode, S.postgresValues, S.libpqParams, S.nodeController]),
  sections: [
    text(
      'hook',
      'В [курсе «Основы Cozystack»](' + c0Link('lab-node-maintenance') + ') вы выключали узел с основным экземпляром базы и смотрели, как CloudNativePG назначает основным экземпляром реплику. Тогда вы смотрели на платформу. Сервису заказов всё равно, что происходит в операторе: он видит оборванные соединения и ошибки в запросах, а команда видит жалобы пользователей. Этот урок показывает тот же отказ со стороны сервиса, чтобы команда заранее знала, чего ждать и что настроить.',
      'In [the course Cozystack Fundamentals](' + c0Link('lab-node-maintenance') + ') you powered off the node with the database primary and watched CloudNativePG promote the replica. Then you were watching the platform. The order service does not care what happens in the operator: it sees broken connections and failed queries, and the team sees complaints from users. This lesson shows the same failure from the service’s side, so that the team knows in advance what to expect and what to set up.',
      'hook',
    ),
    text(
      'services',
      'Для каждой базы CloudNativePG создаёт три Service, и они различаются тем, на какие экземпляры ведут. Это [[cozy.cnpg-services|Service `-rw`, `-ro` и `-r`]]. `postgres-orders-rw` ведёт только на основной экземпляр, и только через него можно писать. `postgres-orders-ro` ведёт только на реплики, и через него читают те, кому важно не нагружать основной экземпляр. `postgres-orders-r` ведёт на любой готовый экземпляр, включая основной. У базы `orders` на настоящей платформе они выглядели так:',
      'For every database CloudNativePG creates three Services, which differ in the instances they point to. These are the [[cozy.cnpg-services|`-rw`, `-ro` and `-r` Services]]. `postgres-orders-rw` points only to the primary, and only through it can you write. `postgres-orders-ro` points only to the replicas, and those who must not load the primary read through it. `postgres-orders-r` points to any ready instance, the primary included. For the `orders` database on a real platform they looked like this:',
    ),
    figure('svc', SVC),
    text(
      'timeline',
      'Теперь представьте, что узел с основным экземпляром внезапно выключился. Сначала платформа об этом не знает: Kubernetes ждёт отчётов от kubelet этого узла и помечает узел NotReady меньше чем через минуту. Всё это время Service `-rw` по-прежнему ведёт на выключенный экземпляр, и новые подключения сервиса не проходят. Когда узел помечен, CloudNativePG видит, что основной экземпляр не готов, убирает его из `-rw` и назначает основным экземпляром реплику с самыми свежими данными. Пока идёт назначение, а на стенде с Cozystack 1.8.0 оно заняло около двадцати секунд, у `-rw` нет ни одного пода, и новые подключения сразу получают отказ `Connection refused`. Затем оператор направляет `-rw` на новый основной экземпляр, и с этого момента новые подключения попадают на него, а запись снова проходит. Для сервиса весь перерыв обычно длится около минуты: на стенде узел пометили через 45\u00a0секунд после отключения питания, а запись пошла снова через 70\u00a0секунд. Намного дольше перерыв бывает, если на том же узле работал и сам оператор CloudNativePG. В Cozystack 1.8 он запущен в одном экземпляре, поэтому назначить реплику некому, пока Kubernetes не перенесёт оператор на другой узел, а это происходит через пять минут после того, как узел помечен; на стенде запись в таком случае стояла почти семь минут. Если же отказал только процесс базы, а узел работает, kubelet замечает это по проверке готовности за несколько секунд, и перерыв заметно короче.',
      'Now imagine that the node with the primary suddenly powered off. At first the platform does not know: Kubernetes waits for reports from that node’s kubelet and marks the node NotReady in less than a minute. All that time the `-rw` Service still points to the powered-off instance, and the service’s new connections fail. Once the node is marked, CloudNativePG sees that the primary is not ready, takes it out of `-rw` and promotes the replica with the freshest data. While the promotion runs, which took about twenty seconds on a Cozystack 1.8.0 stand, `-rw` has no pod at all, and new connections are refused at once with `Connection refused`. Then the operator points `-rw` at the new primary; from then on new connections reach it, and writes go through again. For the service the whole interruption usually lasts about a minute: on the stand the node was marked 45 seconds after the power was cut, and writes resumed after 70 seconds. The interruption is much longer if the CloudNativePG operator itself ran on the same node. In Cozystack 1.8 it runs as a single replica, so nobody can promote the replica until Kubernetes moves the operator to another node, which happens five minutes after the node is marked; on the stand writes stopped for almost seven minutes in that case. If only the database process failed while the node keeps working, the kubelet notices it through the readiness probe within seconds, and the interruption is noticeably shorter.',
    ),
    quiz('check-timeline', 'cozy.q.c1-m3-timeline'),
    text(
      'what-app-sees',
      'Соединения, которые сервис открыл с прежним основным экземпляром, при этом ведут себя по-разному. Если процесс базы завершился, а узел работает, сервер закрывает соединения, и клиент сразу получает ошибку. Если узел потерял питание, закрыть соединения некому: клиент отправляет запрос и ждёт ответа, а без ограничений по времени ждёт, пока TCP не оборвёт соединение сам, при настройках Linux по умолчанию около пятнадцати минут. Ниже две ошибки libpq. Первую клиент получает сразу, когда сервер закрыл соединение. Вторая относится уже к новому подключению: сервис открывает его через `-rw`, пока Service ещё ведёт на выключенный экземпляр, и с заданным `connect_timeout` попытка обрывается по истечении этого времени:',
      'The connections the service held to the former primary behave differently. If the database process ended while the node keeps working, the server closes the connections, and the client gets an error at once. If the node lost power, nobody is left to close them: the client sends a query and waits for a response, and without time limits it waits until TCP breaks the connection by itself, about fifteen minutes with the Linux defaults. Below are two libpq errors. The client gets the first at once, when the server has closed the connection. The second belongs to a new connection: the service opens it through `-rw` while the Service still points to the powered-off instance, and with a `connect_timeout` set the attempt ends when that time runs out:',
    ),
    figure('errors', ERRORS),
    text(
      'what-to-set',
      'Поэтому сервису нужны три вещи. Первая из них — ограничения по времени в строке подключения: `connect_timeout` ограничивает ожидание нового подключения в секундах, `keepalives_idle` заставляет клиент проверять соединение, по которому давно ничего не приходило, а `tcp_user_timeout` обрывает соединение, если отправленные данные не подтверждены за заданные миллисекунды; на зависшем соединении клиент тогда получает ошибку `could not receive data from server: Connection timed out`. Вторая вещь — повтор: оборванный запрос сервис повторяет через новое соединение после короткой паузы, а сама операция должна быть безопасной для повтора. Третья вещь — адрес `-rw`, а не адрес пода, потому что Service переключится на новый основной экземпляр сам. Строка подключения с ограничениями выглядит так:',
      'So the service needs three things. The first is time limits in the connection string: `connect_timeout` limits the wait for a new connection in seconds, `keepalives_idle` makes the client check a silent connection, and `tcp_user_timeout` breaks a connection if sent data is not acknowledged within the given milliseconds; on a hung connection the client then gets the error `could not receive data from server: Connection timed out`. The second is retrying: the service repeats a broken query over a new connection after a short pause, and the operation itself has to be safe to repeat. The third is the `-rw` address rather than a pod’s address, because the Service switches by itself. A connection string with the limits looks like this:',
    ),
    figure('dsn', DSN),
    quiz('check-hang', 'cozy.q.c1-m3-hang'),
    text(
      'ro-vs-r',
      'При переключении разница между `-ro` и `-r` становится заметной. У базы из двух экземпляров после отказа остаётся один экземпляр, и он теперь основной. Реплик нет, поэтому у `postgres-orders-ro` не остаётся ни одного пода, и всё, что читало через него, тоже получает отказ, пока прежний основной экземпляр не вернётся репликой. `postgres-orders-r` ведёт на любой готовый экземпляр, поэтому программа, которая читает через него, продолжает работать на новом основном экземпляре. Пока Kubernetes не пометил узел, `-r` ведёт и на выключенный экземпляр, поэтому часть новых подключений через него ждёт до конца `connect_timeout`: на стенде так оборвалась примерно каждая вторая попытка в первые 45\u00a0секунд. Цена у `-r` и у `-ro` одна: реплика может немного отставать от основного экземпляра, и самой последней записи в ней может ещё не быть.',
      'During a failover the difference between `-ro` and `-r` shows. A two-instance database is left with one instance after the failure, and that instance is now the primary. There are no replicas, so `postgres-orders-ro` has no pod left, and everything that read through it is rejected too, until the former primary comes back as a replica. `postgres-orders-r` points to any ready instance, so a program that reads through it keeps working on the new primary. Until Kubernetes marks the node, `-r` also points to the powered-off instance, so some new connections through it wait until `connect_timeout` runs out: on the stand about every second attempt failed this way in the first 45 seconds. `-r` and `-ro` share a price: a replica can lag slightly behind the primary, and the very latest write may not be in it yet.',
    ),
    quiz('check-services', 'cozy.q.c1-m3-services'),
    text(
      'lost',
      'Остаётся вопрос, не пропадёт ли что-нибудь из записанного. По умолчанию в чарте Postgres оба поля `quorum.minSyncReplicas` и `quorum.maxSyncReplicas` равны нулю, и репликация асинхронная: основной экземпляр подтверждает транзакцию сервису, не дожидаясь, пока её получит реплика. Если узел выключится в эту долю секунды, последние подтверждённые транзакции на новом основном экземпляре окажутся пропущенными. Когда такая потеря недопустима, команда задаёт `quorum.minSyncReplicas: 1` и `quorum.maxSyncReplicas: 1`, и тогда основной экземпляр подтверждает запись только после того, как её получила реплика. За это приходится платить скоростью, потому что каждая запись ждёт ответа реплики.',
      'Could anything that was written get lost? By default both fields `quorum.minSyncReplicas` and `quorum.maxSyncReplicas` of the Postgres chart are zero, and replication is asynchronous: the primary confirms a transaction to the service without waiting for the replica to receive it. If the node powers off within that fraction of a second, the last confirmed transactions will be missing on the new primary. When such a loss is not acceptable, the team sets `quorum.minSyncReplicas: 1` and `quorum.maxSyncReplicas: 1`, and then the primary confirms a write only after a replica has received it. The price is speed: every write waits for the replica’s response.',
    ),
    text(
      'sync-two',
      'У базы из двух экземпляров у синхронной реплики есть ещё одно ограничение. Чарт передаёт эти значения в поля `minSyncReplicas` и `maxSyncReplicas` объекта Cluster, а для них CloudNativePG 1.30 снижает число синхронных реплик до числа готовых. Когда единственная реплика пропадает (её пересоздают при смене пресета, обслуживают её узел или она сама стала основной после переключения), записи сначала ждут её ответа, пока оператор не заметит, что реплика не готова. Затем оператор снимает требование, и основной экземпляр снова подтверждает записи сам, а гарантия «ни одной потерянной транзакции» до возвращения реплики не действует. На базе из трёх экземпляров при той же настройке пропажа одной реплики ничего не меняет: записи подтверждает вторая. Поэтому синхронную реплику включают на базе из трёх экземпляров. В лабораторной вы посчитаете, сколько записей пропало у вас при асинхронной репликации.',
      'A two-instance database has one more limit with a synchronous replica. The chart passes these values to the fields `minSyncReplicas` and `maxSyncReplicas` of the Cluster object, and for them CloudNativePG 1.30 lowers the number of synchronous replicas to the number of ready ones. When the single replica goes away (it is recreated on a preset change, its node is under maintenance, or it became the primary after a failover), writes first wait for its response until the operator notices that the replica is not ready. Then the operator drops the requirement, the primary confirms writes by itself again, and the “no lost transaction” guarantee does not hold until the replica is back. On a three-instance database with the same setting, losing one replica changes nothing: the other one confirms the writes. That is why a synchronous replica is turned on for a database of three instances. In the lab you will count how many writes you lost with asynchronous replication.',
    ),
    summary(
      'У каждой базы три Service: `-rw` ведёт на основной экземпляр, `-ro` только на реплики, `-r` на любой готовый экземпляр. Когда узел с основным экземпляром отказывает, новые подключения через `-rw` не проходят, пока Kubernetes не пометит узел и CloudNativePG не назначит основным экземпляром реплику; обычно это около минуты, а если вместе с узлом пропал и оператор, то около семи минут. Адрес сервису менять не нужно. Сервису нужны ограничения по времени в строке подключения, повтор оборванных запросов и адрес `-rw`. У базы из двух экземпляров во время отказа `-ro` пуст, а `-r` работает. Репликация по умолчанию асинхронная, и последние подтверждённые транзакции могут пропасть; синхронную реплику включают на базе из трёх экземпляров, потому что у двух экземпляров оператор снимает требование, пока реплика недоступна.',
      'Every database has three Services: `-rw` points to the primary, `-ro` only to replicas, `-r` to any ready instance. When the node with the primary fails, new connections through `-rw` fail until Kubernetes marks the node and CloudNativePG promotes the replica; this usually takes about a minute, or about seven minutes if the operator was lost with the node. The service needs no new address. The service needs time limits in its connection string, retries of broken queries and the `-rw` address. In a two-instance database `-ro` is empty during the failure, while `-r` works. Replication is asynchronous by default, and the last confirmed transactions can be lost; a synchronous replica is turned on for three instances, because with two the operator drops the requirement while the replica is away.',
    ),
  ],
};
