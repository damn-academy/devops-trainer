// Lab c1.failover-service «Сервис продолжает работать при переключении» (module 3, lesson
// lab-failover-service), as the administrator of tenant academy: the writer
// writes through postgres-orders-rw once a second as web, the node of the
// primary is powered off (the platform administrator's action, played by the
// stage's `node fail`), CloudNativePG promotes the replica and repoints -rw,
// the writes resume, and the row count is compared with the confirmed writes.
// Sources: goldens/1.8.0 transcript 03 (Services -rw, -ro, -r); C0 lab
// node-maintenance (node fail/recover, Cluster statuses); CloudNativePG
// failover and replication docs; packages/apps/postgres/values.yaml v1.8.0
// (quorum.minSyncReplicas: 0, so replication is asynchronous). A failed attempt
// may still have been committed (review-03-expert-m1-m3), so the count may be
// above the number of ok lines as well as below it. The timings, the pod
// shown Running and then Terminating, and the operator case of the gap answers
// follow goldens/1.8.0/stand-recheck-2026-12-24/01-postgres-primary-node-failure.txt.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts, WriterRun } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, TENANT_ACADEMY, answered, choice, ensureAbsent, ensureOrders, mint, writerRuns, type ChoiceOption } from './common';

const ID = 'c1.failover-service';
const WHO = 'academy-admin';
const TABLE = 'ticks';
const WRITER = `writer -U web postgres-orders-rw.tenant-academy orders ${TABLE}`;
const COUNT = `psql -h postgres-orders-rw.tenant-academy -U web orders -c 'SELECT count(*), max(n) FROM ${TABLE}'`;

const pg = (c: CozyFacts) => c.postgres.find((p) => p.name === 'orders' && p.ns === NS);
const runs = (c: CozyFacts) => writerRuns(c).filter((r) => r.table === TABLE && r.service === 'postgres-orders-rw');

/** The break of a run: from the last ok before the first error to the first ok after the last error, in seconds; null without a resumed break. */
export function gapOf(r: WriterRun): number | null {
  const first = r.tries.findIndex((x) => !x.ok);
  if (first < 1) return null;
  const resumed = r.tries.findIndex((x, i) => i > first && x.ok && x.primary !== r.tries[first - 1].primary);
  if (resumed < 0) return null;
  return (r.tries[resumed].at - r.tries[first - 1].at) / 1000;
}

/** A run that wrote on one primary, broke, and wrote at least `after` rows on another primary. */
function failedOver(r: WriterRun, after = 5): boolean {
  const first = r.tries.findIndex((x) => !x.ok);
  if (first < 1) return false;
  const before = r.tries[first - 1].primary;
  return r.tries.slice(first).filter((x) => x.ok && x.primary && x.primary !== before).length >= after;
}

const node = (n: string): ChoiceOption => ({
  text: bi(n, n),
  right: (f: CozyStepFacts) => pg(f.c)?.primaryNode === n,
  why: bi(`Основной экземпляр — под с меткой \`cnpg.io/instanceRole=primary\`, а его узел стоит в столбце NODE вывода с ключом \`-o wide\`: по этому столбцу и сверьте ответ ${n}.`, `The primary is the pod labeled \`cnpg.io/instanceRole=primary\`, and its node is in the NODE column of the output with \`-o wide\`: check the answer ${n} against that column.`),
});

const gapIs = (lo: number, hi: number) => (f: CozyStepFacts) => {
  const g = runs(f.c).map(gapOf).filter((x): x is number => x !== null).at(-1);
  return g !== undefined && g >= lo && g < hi;
};

const GAP: ChoiceOption[] = [
  { text: bi('Несколько секунд', 'A few seconds'), right: gapIs(0, 15), why: bi('Столько длится плановое переключение, когда основной экземпляр сам передаёт роль реплике. Здесь узел выключился без предупреждения, и сначала платформа должна была заметить, что он пропал.', 'That is how long a planned switchover takes, when the primary hands its role to a replica itself. Here the node went off without warning, and the platform first had to notice that it was gone.') },
  { text: bi('Около минуты', 'About a minute'), right: gapIs(15, 180), why: bi('Большую часть этого времени Kubernetes ждал, пока узел перестанет продлевать свою аренду и его можно будет признать недоступным. Повышение реплики и перенаправление `postgres-orders-rw` заняли ещё около двадцати секунд, и всё это время `writer` получал отказ `Connection refused`, потому что у `postgres-orders-rw` не было ни одного пода.', 'Most of that time Kubernetes waited until the node stopped renewing its lease and could be declared unreachable. Promoting the replica and repointing `postgres-orders-rw` took about twenty more seconds, and all that time `writer` got `Connection refused`, because `postgres-orders-rw` had no pod.') },
  { text: bi('Около десяти минут', 'About ten minutes'), right: gapIs(180, Infinity), why: bi('Так долго запись стоит, только если вместе с узлом пропал и сам оператор CloudNativePG: тогда реплику повышают лишь после того, как Kubernetes перенесёт оператор на другой узел. Здесь оператор работал и повысил реплику вскоре после того, как узел признали недоступным.', 'Writes stop for that long only if the CloudNativePG operator itself was lost with the node: then the replica is promoted only after Kubernetes moves the operator to another node. Here the operator kept running and promoted the replica soon after the node was declared unreachable.') },
];

export const failoverService: CozyLab = {
  id: ID,
  title: bi('Сервис продолжает работать при переключении', 'The service keeps working through a failover'),
  intro: bi(
    'Сервис заказов должен продолжать работу, когда пропадает сервер, на котором работает основной экземпляр базы. Вы запустите постоянную запись в базу, выключите узел с основным экземпляром, увидите, через сколько секунд запись пошла на новый основной экземпляр, и посчитаете, сколько подтверждённых записей осталось в таблице.',
    'The order service has to keep working when the server the database’s primary runs on goes down. You will start constant writes to the database, power off the node with the primary, see how many seconds later the writes went to the new primary, and count how many confirmed writes are in the table.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY, POSTGRES_ORDERS],
  async setup(p) {
    // The Redis cache and the machine of the quota lab of module 2 only filled the quota; changes of orders need room for the chart's jobs.
    await ensureAbsent(p, 'redises', 'cache');
    await ensureAbsent(p, 'vminstances', 'demo');
    await ensureOrders(p);
    await p.until(bi('два экземпляра orders на разных узлах', 'two instances of orders on different nodes'), async () => {
      const r = await p.kubectl(['get', 'pods', '-n', NS, '-l', 'cnpg.io/cluster=postgres-orders', '-o', 'jsonpath={range .items[*]}{.spec.nodeName} {.status.phase}{"\\n"}{end}']);
      const running = r.stdout.split('\n').filter((l) => / Running$/.test(l)).map((l) => l.split(' ')[0]);
      return running.length >= 2 && new Set(running).size >= 2;
    });
    // An empty table for this run (lesson section «what»), and the password of web in the terminal.
    await p.sql(NS, 'orders', `SET search_path TO db_orders; DROP TABLE IF EXISTS ${TABLE}; SET ROLE web; CREATE TABLE ${TABLE} (n integer PRIMARY KEY, at timestamptz DEFAULT now()); RESET ROLE; RESET search_path;`);
    p.setEnv('PGPASSWORD', await mint(p, 'orders', 'web'));
  },
  sample: {
    // goldens/1.8.0 transcript 03, lines 136-140: the tenant administrator cannot read the CNPG Cluster.
    command: 'kubectl get pods -n tenant-academy -o wide',
    output: 'NAME                                           READY   STATUS      RESTARTS   AGE    IP             NODE      NOMINATED NODE   READINESS GATES\npostgres-orders-1                              1/1     Running     0          115s   10.244.0.119   cozy-01   <none>           <none>\npostgres-orders-2                              1/1     Running     0          55s    10.244.0.121   cozy-02   <none>           <none>\npostgres-orders-collation-repair-2c4tp         0/1     Completed   0          11s    10.244.0.129   cozy-01   <none>           <none>',
  },
  parts: [
    {
      id: 'writer',
      title: bi('Постоянная запись', 'Constant writes'),
      minutes: '0–5',
      body: [
        bi(
          `Вы работаете в терминале от имени \`erin@example.org\`, администратора тенанта academy. Пароль пользователя \`web\` уже выдан и лежит в переменной окружения \`PGPASSWORD\` терминала, а в базе \`orders\` есть пустая таблица \`${TABLE}\`. Запустите запись раз в секунду командой \`${WRITER}\`. Каждую секунду \`writer\` открывает новое соединение через \`postgres-orders-rw\`, как это делает сервис, и записывает в таблицу номер попытки. Команда \`writer\` без аргументов покажет последние строки, а \`watch writer\` будет обновлять их, пока вы не нажмёте Ctrl+C. Убедитесь, что номера после \`ok\` растут, и оставьте запись работать до конца лабораторной.`,
          `You work in the terminal as \`erin@example.org\`, the administrator of the academy tenant. The password of the \`web\` user is already minted and sits in the terminal’s environment variable \`PGPASSWORD\`, and the \`orders\` database has an empty table \`${TABLE}\`. Start writing once a second: \`${WRITER}\`. Every second \`writer\` opens a new connection through \`postgres-orders-rw\`, as the service does, and writes the attempt’s number into the table. The \`writer\` command without arguments shows the last lines, and \`watch writer\` keeps refreshing them until you press Ctrl+C. Make sure the numbers after \`ok\` grow, and leave the writes running until the end of the lab.`,
        ),
      ],
      goals: [
        {
          id: 'writer-on',
          text: bi('Запись идёт каждую секунду', 'Writes run every second'),
          hint: bi(`Наберите \`${WRITER}\`.`, `Type \`${WRITER}\`.`),
          check: (f) => runs(f.c).some((r) => r.running && r.user === 'web' && r.ok >= 5),
        },
      ],
    },
    {
      id: 'primary',
      title: bi('Где основной экземпляр', 'Where the primary is'),
      minutes: '5–10',
      body: [
        bi(
          'Найдите, какой под базы сейчас основной экземпляр и на каком узле он работает. Объект Cluster оператора CloudNativePG, где записано имя основного экземпляра, администратору тенанта недоступен, но оператор ставит основному поду метку `cnpg.io/instanceRole=primary`. Выведите его вместе с узлом командой `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide`: узел стоит в столбце NODE. Без второй метки команда покажет оба экземпляра базы.',
          'Find which database pod is the primary now and which node it runs on. The CloudNativePG Cluster object, which records the primary’s name, is not readable for a tenant administrator, but the operator labels the primary pod `cnpg.io/instanceRole=primary`. List it with its node: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide`; the node is in the NODE column. Without the second label the command shows both instances of the database.',
        ),
        choice(`${ID}/primary-node`, bi('На каком узле работает основной экземпляр?', 'Which node runs the primary?'), ['srv1', 'srv2', 'srv3'].map(node)),
      ],
      goals: [
        {
          id: 'primary-found',
          text: bi('Найден узел основного экземпляра', 'You found the node of the primary'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide` и ответьте на вопрос под текстом шага.', 'Type `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide` and answer the question below the step’s text.'),
          // Only a command typed in this lab counts: an earlier lab of the same visit may have listed the same pods (review round 23.12.2026, ПРА-8/2).
          check: (f) => f.c.typed.some((x) => x.at >= (f.since ?? 0) && x.exit === 0 && x.who === WHO && /\bget\s+(pods?|po)\b.*-o\s*wide/.test(x.line) && x.out.includes('postgres-orders-')) && answered(`${ID}/primary-node`),
        },
      ],
    },
    {
      id: 'fail',
      title: bi('Выключить узел', 'Power off the node'),
      minutes: '10–22',
      body: [
        bi(
          'На работе узел выключает администратор платформы или сам сбой оборудования, а в учебной среде эту роль берёт на себя команда `node fail`: она выключает сервер без корректного завершения, как если бы пропало питание. Выключите узел основного экземпляра командой `node fail <имя узла>`. Следите за выводом `watch writer` и за подами базы: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -L cnpg.io/instanceRole -w`. Столбец INSTANCEROLE покажет, какой под стал основным. Отметьте, сколько секунд запись получала ошибки и какой под стал основным. Адрес, по которому пишет `writer`, при этом не меняется.',
          'In production a node goes down because the platform administrator powers it off or because the hardware fails; in the training environment the `node fail` command plays that role: it powers the server off with no clean shutdown, as if the power were cut. Power off the primary’s node: `node fail <node name>`. Watch the output of `watch writer` and the database pods: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -L cnpg.io/instanceRole -w`. The INSTANCEROLE column shows which pod became the primary. Note how many seconds the writes got errors and which pod became the primary. The address `writer` writes to does not change meanwhile.',
        ),
        choice(`${ID}/gap`, bi('Сколько примерно длился перерыв в записи?', 'About how long was the interruption in writes?'), GAP),
      ],
      goals: [
        {
          id: 'failed-over',
          text: bi('Запись продолжилась на новом основном экземпляре', 'Writes resumed on the new primary'),
          hint: bi('Наберите `node fail` с именем узла основного экземпляра и подождите, пока `writer` снова напечатает `ok`.', 'Type `node fail` with the name of the primary’s node and wait until `writer` prints `ok` again.'),
          check: (f) => f.c.nodes.some((n) => n.off) && runs(f.c).some((r) => failedOver(r)),
        },
        {
          id: 'gap-length',
          text: bi('Оценено, сколько длился перерыв в записи', 'Estimated how long the interruption in writes was'),
          hint: bi('Ответьте на вопрос под текстом шага по выводу `writer`. Попытка записи идёт раз в секунду, поэтому число в итоговой строке `errors N` примерно равно длине перерыва в секундах. Если ошибки ещё видны в последних строках, можно сравнить и время последней строки `ok` перед ними с первой после них.', 'Answer the question below the step’s text from the `writer` output. A write is tried once a second, so the number in the summary `errors N` is roughly the length of the interruption in seconds. While the errors are still among the last lines, you can also compare the time of the last `ok` line before them with the first one after them.'),
          check: (f) => f.done.has('failed-over') && answered(`${ID}/gap`),
        },
      ],
    },
    {
      id: 'count',
      title: bi('Сколько записей осталось', 'How many writes are left'),
      minutes: '22–30',
      body: [
        bi(
          `Остановите запись командой \`writer stop\` и запомните число \`ok\` из итоговой строки. Посчитайте строки и наибольший номер в таблице: \`${COUNT}\`. Если строк меньше, чем \`ok\`, разница — подтверждённые записи, которые не успели дойти до реплики перед выключением узла: репликация в базе по умолчанию асинхронная. Если строк больше, часть попыток с ошибкой успела записаться, хотя ответа клиент не получил.`,
          `Stop the writes with \`writer stop\` and note the \`ok\` number from the summary line. Count the rows and the largest number in the table: \`${COUNT}\`. If there are fewer rows than \`ok\`, the difference is the confirmed writes that had not reached the replica before the node went off: replication in the database is asynchronous by default. If there are more rows, some of the attempts that got an error were written even though the client got no response.`,
        ),
        bi(
          'Пока сервер выключен, `kubectl get pods` по-прежнему показывает под на нём как `1/1 Running`: состояние контейнеров обновляет только kubelet этого сервера, а он не отвечает. Что под не готов, видно по его условию Ready: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -o custom-columns=\'NAME:.metadata.name,NODE:.spec.nodeName,READY:.status.conditions[?(@.type=="Ready")].status\'` покажет у него False. Через пять минут после того, как узел признан недоступным, Kubernetes выселяет этот под, и в столбце STATUS появляется `Terminating`; окончательно под удаляется, только когда сервер снова включат. Столбцы READY и WORKLOADS приложения `orders` всё это время остаются True, потому что платформе достаточно одного работающего экземпляра базы.',
          'While the server is off, `kubectl get pods` still shows the pod on it as `1/1 Running`: only that server’s kubelet updates the state of the containers, and it does not respond. You see that the pod is not ready by its Ready condition: `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -o custom-columns=\'NAME:.metadata.name,NODE:.spec.nodeName,READY:.status.conditions[?(@.type=="Ready")].status\'` shows False for it. Five minutes after the node is declared unreachable, Kubernetes evicts that pod, and the STATUS column shows `Terminating`; the pod is removed for good only when the server is powered on again. The READY and WORKLOADS columns of the `orders` application stay True all that time, because one running instance of the database is enough for the platform.',
        ),
        bi(
          'Последнюю задачу решите сами, без готовой команды, и верните базе второй экземпляр. Прежний основной экземпляр должен вернуться репликой, и условие Ready обоих подов базы должно снова стать True.',
          'Solve the last task yourself, with no command given: give the database its second instance back. The former primary has to come back as a replica, and the Ready condition of both database pods has to be True again.',
        ),
      ],
      goals: [
        {
          id: 'counted',
          text: bi('Строки в таблице посчитаны после остановки записи', 'The rows in the table are counted after the writes stopped'),
          hint: bi(`Наберите \`writer stop\`, потом \`${COUNT}\`.`, `Type \`writer stop\`, then \`${COUNT}\`.`),
          check: (f) => {
            const run = runs(f.c).filter((r) => !r.running && r.stopped !== undefined && failedOver(r)).at(-1);
            return !!run && f.c.typed.some((x) => x.exit === 0 && x.at >= run.stopped! && new RegExp(`count\\s*\\(\\s*\\*\\s*\\)[\\s\\S]*${TABLE}`, 'i').test(x.line) && /^\s*\d+\s*\|\s*\d+\s*$/m.test(x.out));
          },
        },
        {
          id: 'recovered',
          text: bi('Узел включён, у базы снова два экземпляра', 'The node is back, the database has two instances again'),
          hint: bi('Выключенный сервер включается так же, как выключался, другим словом команды `node`.', 'A powered-off server is powered on the way it was powered off, with another word of the `node` command.'),
          answer: bi('Наберите `node recover` с именем выключенного узла.', 'Type `node recover` with the name of the powered-off node.'),
          check: (f) => {
            const p = pg(f.c);
            return f.done.has('counted') && f.c.nodes.length === 3 && f.c.nodes.every((n) => n.ready && !n.off)
              && !!p && p.readyInstances >= 2 && p.phase === 'Cluster in healthy state' && new Set(p.nodes).size >= 2;
          },
        },
      ],
    },
  ],
};
