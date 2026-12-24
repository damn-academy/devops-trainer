// Lab c1.clickhouse-analytics «ClickHouse для аналитики» (module 4, lesson
// lab-clickhouse), as the administrator of tenant academy: the learner fills
// in the order of ClickHouse analytics (one shard, two replicas, the user
// loader and the read-only user analyst), finds two ClickHouse and three
// Keeper pods, reads the password of loader through tenantsecrets, creates a
// replicated table ON CLUSTER, inserts and counts rows, sees analyst refused
// a write, and with no command given raises the replicas to three, which
// reaches the ClickHouseInstallation and adds a third pod on the third node.
// The design calls this database `events`; the course says `analytics`,
// because `events` is the Kafka of module 5. Sources (Cozystack 1.8.0):
// packages/apps/clickhouse (templates/clickhouse.yaml: cluster `clickhouse`,
// the Service `chendpoint-{chi}` the chart names, required anti-affinity of
// all ClickHouse pods of one installation on kubernetes.io/hostname, users
// with profile readonly, the internal user `backup` in the credentials
// Secret); Altinity operator 0.25.2 pod names; review-03-expert-m4-m6.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, TENANT_ACADEMY, app, ensureAbsent, isTrue, livePods } from './common';

const WHO = 'academy-admin';
const KEY = `clickhouse/${NS}/clickhouse-analytics/default`;
const CLIENT = 'clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password';

const CLICKHOUSE_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: ClickHouse
metadata:
  name: analytics
  namespace: tenant-academy
spec:
  shards: ""             # впишите: один шард, число без кавычек
  replicas: ""           # впишите: две реплики шарда
  size: 5Gi
  resourcesPreset: t1.micro
  users:
    loader: {}
    analyst:
      readonly: ""       # впишите: true, analyst только читает
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: ClickHouse
metadata:
  name: analytics
  namespace: tenant-academy
spec:
  shards: ""             # fill in: one shard, a number without quotes
  replicas: ""           # fill in: two replicas of the shard
  size: 5Gi
  resourcesPreset: t1.micro
  users:
    loader: {}
    analyst:
      readonly: ""       # fill in: true, analyst only reads
`);

const ch = (c: CozyFacts) => app(c, 'ClickHouse', 'analytics');
const chPods = (c: CozyFacts) => livePods(c).filter((p) => p.ns === NS && p.labels['clickhouse.altinity.com/chi'] === 'clickhouse-analytics' && p.phase === 'Running');
const keeperPods = (c: CozyFacts) => livePods(c).filter((p) => p.ns === NS && /^chk-clickhouse-analytics-keeper-/.test(p.name) && p.phase === 'Running');
const rows = (c: CozyFacts) => c.clients?.sql[KEY]?.order_events ?? 0;
/** clickhouse-client runs of the learner, with what they printed (the typed SQL is echoed into the output). */
const clientRuns = (c: CozyFacts) => c.typed.filter((x) => x.who === WHO && /(^|\s)clickhouse-client\b/.test(x.line));
/** A count of order_events that printed `n` on a line of its own. */
const counted = (out: string, n: number) => /count\s*\(\s*\)[\s\S]*order_events/i.test(out) && new RegExp(`^${n}$`, 'm').test(out);
/** When the learner sent a change of the ClickHouse order (patch, edit or apply). */
const scaledAt = (c: CozyFacts) => c.typed.find((x) => x.exit === 0 && x.who === WHO && /\b(patch|edit|apply)\b/.test(x.line) && /clickhouse|analytics/.test(x.line) && /patched|configured|edited/.test(x.out))?.at;

export const clickhouseAnalytics: CozyLab = {
  id: 'c1.clickhouse-analytics',
  title: bi('ClickHouse для аналитики', 'ClickHouse for analytics'),
  intro: bi(
    'Отделу аналитики «Веллума» нужна отдельная база, которая быстро считает события заказов и не мешает Postgres. Вы закажете ClickHouse из двух реплик одного шарда, создадите таблицу, которая сама копируется на все реплики, вставите и посчитаете события, проверите, что аналитик только читает, и сами добавите третью реплику.',
    'Vellum’s analytics department needs a separate database that counts order events quickly and does not get in Postgres’s way. You will order ClickHouse with two replicas of one shard, create a table that replicates itself to every replica, insert and count events, check that the analyst only reads, and add a third replica yourself.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY],
  async setup(p) {
    // The Redis cache and the machine of the quota lab of module 2 only filled the quota; module 4 needs the room.
    await ensureAbsent(p, 'redises', 'cache');
    await ensureAbsent(p, 'vminstances', 'demo');
  },
  files: { 'clickhouse-analytics.yaml': CLICKHOUSE_BLANK },
  sample: {
    command: 'kubectl get pods -n tenant-academy',
    output: 'NAME                                              READY   STATUS    RESTARTS   AGE\nchi-clickhouse-analytics-clickhouse-0-0-0         1/1     Running   0          2m\nchi-clickhouse-analytics-clickhouse-0-1-0         1/1     Running   0          2m\nchk-clickhouse-analytics-keeper-cluster1-0-0-0    1/1     Running   0          3m\nchk-clickhouse-analytics-keeper-cluster1-0-1-0    1/1     Running   0          3m\nchk-clickhouse-analytics-keeper-cluster1-0-2-0    1/1     Running   0          3m',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ', 'The order'),
      minutes: '0–10',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. Откройте заготовку командой `nano clickhouse-analytics.yaml` и впишите один шард, две реплики шарда (`replicas`) и `readonly: true` у пользователя `analyst`, чтобы он только читал. Сохраните файл, отправьте заказ командой `kubectl apply -f clickhouse-analytics.yaml` и дождитесь, пока READY и WORKLOADS станут True: `kubectl get clickhouses.apps.cozystack.io -n tenant-academy -w`.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. Open the draft with `nano clickhouse-analytics.yaml` and fill in one shard, two replicas of the shard (`replicas`) and `readonly: true` for the `analyst` user, so that it only reads. Save the file, send the order with `kubectl apply -f clickhouse-analytics.yaml` and wait until READY and WORKLOADS are True: `kubectl get clickhouses.apps.cozystack.io -n tenant-academy -w`.',
        ),
        bi(
          'Команда `kubectl get pods -n tenant-academy` покажет два пода ClickHouse, `chi-clickhouse-analytics-clickhouse-0-0-0` и `chi-clickhouse-analytics-clickhouse-0-1-0`, на разных узлах и три пода ClickHouse Keeper, которые договариваются, какие данные уже скопированы на каждую реплику.',
          'The `kubectl get pods -n tenant-academy` command shows two ClickHouse pods, `chi-clickhouse-analytics-clickhouse-0-0-0` and `chi-clickhouse-analytics-clickhouse-0-1-0`, on different nodes, and three ClickHouse Keeper pods, which agree on what data has already been copied to each replica.',
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('ClickHouse analytics заказан с одним шардом и двумя репликами, а analyst только читает', 'The `analytics` ClickHouse is ordered: one shard, two replicas, analyst only reads'),
          hint: bi('Допишите `clickhouse-analytics.yaml` командой `nano clickhouse-analytics.yaml` и наберите `kubectl apply -f clickhouse-analytics.yaml`.', 'Finish `clickhouse-analytics.yaml` with `nano clickhouse-analytics.yaml` and type `kubectl apply -f clickhouse-analytics.yaml`.'),
          check: (f) => {
            const s = ch(f.c)?.spec as { shards?: number; replicas?: number; users?: Record<string, { readonly?: boolean }> } | undefined;
            return !!s && Number(s.shards) === 1 && Number(s.replicas) >= 2 && !!s.users?.loader && s.users?.analyst?.readonly === true;
          },
        },
        {
          id: 'ready',
          text: bi('База готова, работают два пода ClickHouse и три пода Keeper', 'The database is ready: two ClickHouse pods and three Keeper pods run'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy` и дождитесь, пока все поды ClickHouse и Keeper станут Running.', 'Type `kubectl get pods -n tenant-academy` and wait until every ClickHouse and Keeper pod is Running.'),
          check: (f) => isTrue(ch(f.c)) && isTrue(ch(f.c), 'workloadsReady') && chPods(f.c).length >= 2 && keeperPods(f.c).length >= 3
            && f.c.typed.some((x) => /\bget\s+(pods?|po)\b/.test(x.line) && /chi-clickhouse-analytics-clickhouse-0-1-0/.test(x.out) && /chk-clickhouse-analytics-keeper-/.test(x.out)),
        },
      ],
    },
    {
      id: 'connect',
      title: bi('Пароль и подключение', 'Password and connection'),
      minutes: '10–15',
      body: [
        bi(
          'Пароли пользователей ClickHouse чарт кладёт в Secret `clickhouse-analytics-credentials`, по ключу на пользователя. Там же лежит ключ служебного пользователя `backup`, которого чарт добавляет для резервных копий. Достаньте пароль `loader` командой `kubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials -o jsonpath=\'{.data.loader}\' | base64 -d` и подключитесь через Service, который чарт называет с приставкой `chendpoint-`: `' + CLIENT + '`. Пароль клиент спросит сам.',
          'The chart puts the ClickHouse users’ passwords into the `clickhouse-analytics-credentials` Secret, one key per user. It also holds the key of the service user `backup`, which the chart adds for backups. Get the password of `loader` with `kubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials -o jsonpath=\'{.data.loader}\' | base64 -d` and connect through the Service the chart names with the prefix `chendpoint-`: `' + CLIENT + '`. The client asks for the password itself.',
        ),
      ],
      goals: [
        {
          id: 'connected',
          text: bi('loader подключился к ClickHouse', 'loader connected to ClickHouse'),
          hint: bi('Наберите `' + CLIENT + '` и введите пароль из секрета.', 'Type `' + CLIENT + '` and enter the password from the secret.'),
          check: (f) => (f.c.credentialConnections ?? []).some((x) => x.ns === NS && x.kind === 'ClickHouse' && x.app === 'analytics' && x.user === 'loader' && x.result === 'ok'),
        },
      ],
    },
    {
      id: 'table',
      title: bi('Таблица на всех репликах', 'A table on every replica'),
      minutes: '15–25',
      body: [
        bi(
          'Создайте таблицу событий заказов сразу на всех репликах. Слова `ON CLUSTER clickhouse` отправляют команду на каждую реплику кластера `clickhouse`, а движок ReplicatedMergeTree копирует строки между ними через Keeper: `CREATE TABLE order_events ON CLUSTER clickhouse (ts DateTime, region String, amount Decimal(10, 2)) ENGINE = ReplicatedMergeTree ORDER BY ts;`',
          'Create the order events table on every replica at once. The words `ON CLUSTER clickhouse` send the statement to every replica of the `clickhouse` cluster, and the ReplicatedMergeTree engine copies rows between them through Keeper: `CREATE TABLE order_events ON CLUSTER clickhouse (ts DateTime, region String, amount Decimal(10, 2)) ENGINE = ReplicatedMergeTree ORDER BY ts;`',
        ),
        bi(
          'Вставьте несколько строк командой `INSERT INTO order_events VALUES (now(), \'north\', 120.50), (now(), \'south\', 80.00), (now(), \'north\', 42.10);` и посчитайте их запросом `SELECT count() FROM order_events;`. Выйдите командой `exit`. В одном сеансе клиент работает через одно подключение, поэтому повторы запроса в нём уходят на ту же реплику. Каждый новый запуск клиента — новое подключение, и Service может отправить его на другую реплику; если подключиться заново и снова посчитать строки, число будет тем же, потому что таблица реплицируемая.',
          'Insert a few rows with `INSERT INTO order_events VALUES (now(), \'north\', 120.50), (now(), \'south\', 80.00), (now(), \'north\', 42.10);` and count them with `SELECT count() FROM order_events;`. Leave with `exit`. Within one session the client keeps one connection, so repeated queries in it go to the same replica. Each new run of the client is a new connection, and the Service may send it to another replica; if you connect again and count the rows once more, the number is the same, because the table is replicated.',
        ),
        bi(
          'Затем достаньте пароль `analyst` тем же способом, подключитесь от его имени (`--user analyst`) и попробуйте вставить строку. ClickHouse откажет, потому что у пользователя профиль `readonly`.',
          'Then get the password of `analyst` the same way, connect as it (`--user analyst`) and try to insert a row. ClickHouse rejects: the user has the `readonly` profile.',
        ),
      ],
      goals: [
        {
          id: 'table',
          text: bi('Таблица order_events создана на всех репликах, в ней не меньше трёх строк', 'The `order_events` table is created on every replica and has at least three rows'),
          hint: bi('В клиенте под loader выполните CREATE TABLE с `ON CLUSTER clickhouse` и движком ReplicatedMergeTree, затем INSERT.', 'In the client as loader, run CREATE TABLE with `ON CLUSTER clickhouse` and the ReplicatedMergeTree engine, then INSERT.'),
          check: (f) => rows(f.c) >= 3 && clientRuns(f.c).some((x) => /ON\s+CLUSTER\s+clickhouse/i.test(`${x.line}\n${x.out}`) && /ReplicatedMergeTree/.test(`${x.line}\n${x.out}`)),
        },
        {
          id: 'count',
          text: bi('count() вернул число строк', '`count()` returned the number of rows'),
          hint: bi('Выполните `SELECT count() FROM order_events;`.', 'Run `SELECT count() FROM order_events;`.'),
          check: (f) => clientRuns(f.c).some((x) => counted(`${x.line}\n${x.out}`, rows(f.c))),
        },
        {
          id: 'analyst-readonly',
          text: bi('analyst не смог записать', 'analyst could not write'),
          hint: bi('Подключитесь с `--user analyst` и выполните INSERT в `order_events`.', 'Connect with `--user analyst` and run an INSERT into `order_events`.'),
          check: (f) => clientRuns(f.c).some((x) => /--user\s+analyst\b/.test(x.line) && /\(READONLY\)/.test(x.out)),
        },
      ],
    },
    {
      id: 'scale',
      title: bi('Третья реплика', 'A third replica'),
      minutes: '25–35',
      body: [
        bi(
          'Последнюю задачу решите сами, без готовой команды. Отдел аналитики хочет, чтобы отчёты читались, даже если пропадут два экземпляра ClickHouse из трёх. Для записи этого мало: реплицируемой таблице нужен ещё и кворум Keeper, два работающих экземпляра из трёх. Увеличьте число реплик шарда до трёх и проверьте, что база отвечает тем же числом строк. Чарт ставит все экземпляры ClickHouse одной базы на разные узлы, поэтому третья реплика встанет на третий узел.',
          'Solve the last task yourself, with no command given. The analytics department wants reports to stay readable even if two ClickHouse instances out of three go away. For writes that is not enough: a replicated table also needs a Keeper quorum, two running instances out of three. Raise the number of replicas of the shard to three and check that the database responds with the same number of rows. The chart puts every ClickHouse instance of one database on its own node, so the third replica lands on the third node.',
        ),
      ],
      goals: [
        {
          id: 'scaled',
          text: bi('Три реплики шарда работают и отвечают тем же числом строк', 'Three replicas of the shard run and respond with the same number of rows'),
          hint: bi('Число реплик шарда задаёт одно поле заказа. Его можно поменять в файле заказа и применить файл снова.', 'One field of the order sets the number of replicas of the shard. It can be changed in the order file, and the file applied again.'),
          answer: bi('Наберите `kubectl patch clickhouses.apps.cozystack.io -n tenant-academy analytics --type=merge -p \'{"spec":{"replicas":3}}\'`, дождитесь третьего пода и посчитайте строки снова.', 'Type `kubectl patch clickhouses.apps.cozystack.io -n tenant-academy analytics --type=merge -p \'{"spec":{"replicas":3}}\'`, wait for the third pod and count the rows again.'),
          check: (f) => {
            const a = ch(f.c);
            const at = scaledAt(f.c);
            const pods = chPods(f.c);
            return f.done.has('count') && !!a && Number(a.spec.replicas) === 3 && Number(a.spec.shards) === 1 && isTrue(a, 'workloadsReady')
              && pods.length === 3 && pods.some((p) => p.labels['clickhouse.altinity.com/replica'] === '2') && new Set(pods.map((p) => p.node)).size === 3
              && at !== undefined && clientRuns(f.c).some((x) => x.at > at && counted(`${x.line}\n${x.out}`, rows(f.c)));
          },
        },
      ],
    },
  ],
};
