// Module 3, lesson 5 «Отказ основного экземпляра глазами команды». What a
// service sees when the primary of Postgres orders is lost: its sessions to
// the old primary break (or hang until TCP gives up when the node lost power),
// new connections through -rw fail until CloudNativePG promotes the replica
// and points -rw at it, then writes go through again. The node is marked
// NotReady in less than a minute (C0 module 6, Kubernetes node controller),
// the promotion follows. Services: -rw primary only, -ro replicas only, -r any
// ready instance (CloudNativePG service management; transcript 03 lists the
// three). Replication is asynchronous by default (quorum.minSyncReplicas 0 and
// maxSyncReplicas 0 in values.yaml), so the last confirmed transactions may be
// missing on the new primary; with minSyncReplicas 1 on two instances writes
// stop while the single replica is away (db.yaml:469-470, CloudNativePG docs).
// libpq parameters connect_timeout, keepalives_idle
// and tcp_user_timeout bound the wait.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from './shared';

export const FAILOVER_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m3-services',
    kind: 'match',
    prompt: bi('У базы `orders` два экземпляра. Сопоставьте программу команды с адресом, который ей подходит.', 'The `orders` database has two instances. Match each program of the team with the address that suits it.'),
    pairs: [
      { id: 'api', left: bi('сервис заказов, который записывает новые заказы', 'the order service, which writes new orders'), right: 'postgres-orders-rw' },
      { id: 'heavy', left: bi('тяжёлые ночные отчёты, которые не должны нагружать основной экземпляр', 'heavy nightly reports that must not load the primary'), right: 'postgres-orders-ro' },
      { id: 'status', left: bi('страница состояния, которая читает число заказов и должна отвечать даже во время переключения', 'a status page that reads the number of orders and has to answer even during a failover'), right: 'postgres-orders-r' },
    ],
    explain: bi('Запись возможна только на основном экземпляре, поэтому сервису нужен `-rw`. `-ro` ведёт только на реплики и бережёт основной экземпляр от тяжёлых запросов. `-r` ведёт на любой готовый экземпляр, поэтому читать через него можно, пока работает хотя бы один экземпляр, даже если в нём нет самых последних записей.', 'Writes are possible only on the primary, so the service needs `-rw`. `-ro` leads only to replicas and spares the primary heavy queries. `-r` leads to any ready instance, so reads through it work while at least one instance is alive, even if it lacks the very latest writes.'),
    concepts: ['cozy.cnpg-services'],
  },
  mcq(
    'cozy.q.c1-m3-hang',
    bi('Узел с основным экземпляром базы потерял питание. Сервис заказов не пишет ни одной ошибки, а его запросы к базе не завершаются уже несколько минут, хотя метку `cnpg.io/instanceRole=primary` давно носит под нового основного экземпляра. Что поправить в сервисе?', 'The node with the database primary lost power. The order service logs no errors, yet its queries to the database have not finished for several minutes, although the pod of the new primary has long carried the label `cnpg.io/instanceRole=primary`. What should be fixed in the service?'),
    options(
      [bi('Задать в строке подключения `connect_timeout` и `tcp_user_timeout`', 'Set `connect_timeout` and `tcp_user_timeout` in the connection string'), bi('Выключенный узел не отвечает и не закрывает соединения, поэтому без ограничений по времени клиент ждёт ответа очень долго. С ними соединение с пропавшим сервером обрывается за секунды, пул открывает новое через `-rw` и попадает на новый основной экземпляр.', 'A powered-off node neither answers nor closes connections, so without time limits the client waits for an answer for a very long time. With them the connection to the vanished server breaks within seconds, the pool opens a new one through `-rw` and reaches the new primary.')],
      [bi('Сменить адрес на `postgres-orders-ro`', 'Change the address to `postgres-orders-ro`'), bi('`-ro` ведёт только на реплики, а писать в них нельзя. После переключения у базы из двух экземпляров реплик не остаётся вовсе.', '`-ro` leads only to replicas, which cannot take writes. After a failover a two-instance database has no replicas left at all.')],
      [bi('Записать в настройки сервиса адрес пода нового основного экземпляра', 'Put the address of the new primary’s pod into the service’s settings'), bi('`-rw` уже ведёт на новый основной экземпляр. Сервис ждёт ответа по старым соединениям, а адрес подов меняется при каждом пересоздании.', '`-rw` already leads to the new primary. The service is stuck on old connections, and pod addresses change every time a pod is recreated.')],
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
  title: bi('Отказ основного экземпляра глазами команды', 'A primary failure as the team sees it'),
  summary: bi(
    'Когда узел с основным экземпляром базы отказывает, CloudNativePG сам назначает основным экземпляром реплику, а сервису достаётся короткий перерыв. Урок показывает, что сервис видит в это время, сколько длится перерыв, почему адрес `-rw` менять не нужно, чем `-ro` отличается от `-r` и что сервис должен уметь сам, чтобы пережить переключение без ручной помощи.',
    'When the node with the database primary fails, CloudNativePG promotes a replica by itself, and the service gets a short break. The lesson shows what the service sees during that time, how long the break lasts, why the `-rw` address need not change, how `-ro` differs from `-r`, and what the service has to do by itself to survive a failover without manual help.',
  ),
  introduces: ['cozy.cnpg-services'],
  uses: ['cozy.failover', 'cozy.cloudnative-pg', 'cozy.pg-users', 'k8s.service', 'k8s.node', 'k8s.endpointslice'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.cnpgFailover, S.cnpgServices, S.cnpgReplication, S.postgresValues, S.libpqParams, S.nodeController]),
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
      'For every database CloudNativePG creates three Services, which differ in the instances they lead to. These are the [[cozy.cnpg-services|`-rw`, `-ro` and `-r` Services]]. `postgres-orders-rw` leads only to the primary, and only through it can you write. `postgres-orders-ro` leads only to the replicas, and those who must not load the primary read through it. `postgres-orders-r` leads to any ready instance, the primary included. For the `orders` database on a real platform they looked like this:',
    ),
    figure('svc', SVC),
    text(
      'timeline',
      'Теперь представьте, что узел с основным экземпляром внезапно выключился. Сначала платформа об этом не знает: Kubernetes ждёт отчётов от kubelet этого узла и помечает узел NotReady меньше чем через минуту. Всё это время Service `-rw` по-прежнему ведёт на выключенный экземпляр, и новые подключения сервиса не проходят. Когда узел помечен, CloudNativePG видит, что основной экземпляр не готов, назначает основным экземпляром реплику с самыми свежими данными и направляет на неё `-rw`. С этого момента новые подключения через `-rw` попадают на новый основной экземпляр, и запись снова проходит. Для сервиса весь перерыв обычно длится около минуты. Если же отказал только процесс базы, а узел работает, kubelet замечает это по проверке готовности за несколько секунд, и перерыв заметно короче.',
      'Now imagine that the node with the primary suddenly powered off. At first the platform does not know: Kubernetes waits for reports from that node’s kubelet and marks the node NotReady in less than a minute. All that time the `-rw` Service still leads to the powered-off instance, and the service’s new connections fail. Once the node is marked, CloudNativePG sees that the primary is not ready, promotes the replica with the freshest data and points `-rw` at it. From then on new connections through `-rw` reach the new primary, and writes go through again. For the service the whole break usually lasts about a minute. If only the database process failed while the node keeps working, the kubelet notices it through the readiness probe within seconds, and the break is noticeably shorter.',
    ),
    text(
      'what-app-sees',
      'Соединения, которые сервис держал с прежним основным экземпляром, при этом ведут себя по-разному. Если процесс базы завершился, а узел работает, сервер закрывает соединения, и клиент сразу получает ошибку. Если узел потерял питание, закрыть соединения некому: клиент отправляет запрос и ждёт ответа, а без ограничений по времени ждёт его очень долго. Ниже две ошибки, которые libpq пишет в первом и во втором случае, когда для подключения задан `connect_timeout`:',
      'The connections the service held to the former primary behave differently. If the database process ended while the node keeps working, the server closes the connections, and the client gets an error at once. If the node lost power, nobody is left to close them: the client sends a query and waits for an answer, and without time limits it waits for a very long time. Below are the two errors libpq writes in the first and in the second case when a `connect_timeout` is set for the connection:',
    ),
    figure('errors', ERRORS),
    text(
      'what-to-set',
      'Поэтому сервису нужны три вещи. Первая из них — ограничения по времени в строке подключения: `connect_timeout` ограничивает ожидание нового подключения в секундах, `keepalives_idle` заставляет клиент проверять соединение, по которому давно ничего не приходило, а `tcp_user_timeout` обрывает соединение, если отправленные данные не подтверждены за заданные миллисекунды. Вторая вещь — повтор: оборванный запрос сервис повторяет через новое соединение после короткой паузы, а сама операция должна быть безопасной для повтора. Третья вещь — адрес `-rw`, а не адрес пода, потому что Service переключится на новый основной экземпляр сам. Строка подключения с ограничениями выглядит так:',
      'So the service needs three things. The first is time limits in the connection string: `connect_timeout` limits the wait for a new connection in seconds, `keepalives_idle` makes the client check a silent connection, and `tcp_user_timeout` breaks a connection if sent data is not acknowledged within the given milliseconds. The second is retrying: the service repeats a broken query over a new connection after a short pause, and the operation itself has to be safe to repeat. The third is the `-rw` address rather than a pod’s address, because the Service switches by itself. A connection string with the limits looks like this:',
    ),
    figure('dsn', DSN),
    quiz('check-hang', 'cozy.q.c1-m3-hang'),
    text(
      'ro-vs-r',
      'При переключении разница между `-ro` и `-r` становится заметной. У базы из двух экземпляров после отказа остаётся один экземпляр, и он теперь основной. Реплик нет, поэтому у `postgres-orders-ro` не остаётся ни одного пода, и всё, что читало через него, тоже получает отказ, пока прежний основной экземпляр не вернётся репликой. `postgres-orders-r` ведёт на любой готовый экземпляр, поэтому программа, которая читает через него, продолжает работать на новом основном экземпляре. Цена у `-r` и у `-ro` одна: реплика может немного отставать от основного экземпляра, и самой последней записи в ней может ещё не быть.',
      'During a failover the difference between `-ro` and `-r` shows. A two-instance database is left with one instance after the failure, and that instance is now the primary. There are no replicas, so `postgres-orders-ro` has no pod left, and everything that read through it is refused too, until the former primary comes back as a replica. `postgres-orders-r` leads to any ready instance, so a program that reads through it keeps working on the new primary. `-r` and `-ro` share a price: a replica can lag slightly behind the primary, and the very latest write may not be in it yet.',
    ),
    quiz('check-services', 'cozy.q.c1-m3-services'),
    text(
      'lost',
      'Остаётся вопрос, не пропадёт ли что-нибудь из записанного. По умолчанию в чарте Postgres оба поля `quorum.minSyncReplicas` и `quorum.maxSyncReplicas` равны нулю, и репликация асинхронная: основной экземпляр подтверждает транзакцию сервису, не дожидаясь, пока её получит реплика. Если узел выключится в эту долю секунды, последние подтверждённые транзакции на новом основном экземпляре окажутся пропущенными. Когда такая потеря недопустима, команда задаёт `quorum.minSyncReplicas: 1` и `quorum.maxSyncReplicas: 1`, и тогда основной экземпляр подтверждает запись только после того, как её получила реплика. Цена этого двойная. Каждая запись ждёт ответа реплики и идёт медленнее, а у базы из двух экземпляров запись останавливается совсем, пока единственная реплика недоступна: пока её пересоздают при смене пресета, пока обслуживают её узел и сразу после переключения. Поэтому синхронную реплику включают на базе из трёх экземпляров. В лабораторной вы посчитаете, сколько записей пропало у вас.',
      'Could anything that was written get lost? By default both fields `quorum.minSyncReplicas` and `quorum.maxSyncReplicas` of the Postgres chart are zero, and replication is asynchronous: the primary confirms a transaction to the service without waiting for the replica to receive it. If the node powers off within that fraction of a second, the last confirmed transactions will be missing on the new primary. When such a loss is not acceptable, the team sets `quorum.minSyncReplicas: 1` and `quorum.maxSyncReplicas: 1`, and then the primary confirms a write only after a replica has received it. The price is twofold. Every write waits for the replica’s answer and is slower, and on a database of two instances writes stop completely while the single replica is unavailable: while it is recreated on a preset change, while its node is under maintenance and right after a failover. So a synchronous replica is turned on for a database of three instances. In the lab you will count how many writes you lost.',
    ),
    summary(
      'У каждой базы три Service: `-rw` ведёт на основной экземпляр, `-ro` только на реплики, `-r` на любой готовый экземпляр. Когда узел с основным экземпляром отказывает, новые подключения через `-rw` не проходят, пока Kubernetes не пометит узел и CloudNativePG не назначит основным экземпляром реплику; обычно это около минуты, а адрес сервису менять не нужно. Сервису нужны ограничения по времени в строке подключения, повтор оборванных запросов и адрес `-rw`. У базы из двух экземпляров во время отказа `-ro` пуст, а `-r` работает. Репликация по умолчанию асинхронная, и последние подтверждённые транзакции могут пропасть, если не включить синхронную реплику.',
      'Every database has three Services: `-rw` leads to the primary, `-ro` only to replicas, `-r` to any ready instance. When the node with the primary fails, new connections through `-rw` fail until Kubernetes marks the node and CloudNativePG promotes the replica; this usually takes about a minute, and the service needs no new address. The service needs time limits in its connection string, retries of broken queries and the `-rw` address. In a two-instance database `-ro` is empty during the failure, while `-r` works. Replication is asynchronous by default, and the last confirmed transactions can be lost unless a synchronous replica is turned on.',
    ),
  ],
};
