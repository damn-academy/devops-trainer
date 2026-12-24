// The capstone of the course «Cozystack для команд приложений»: «Сервис
// заказов целиком» (design C1-DESIGN.ru.md, «Итоговый проект и экзамен»).
// The learner builds the Orders service on a clean platform of its own
// (CozyLab.platform 'own'), from a task without step-by-step commands: Postgres
// with users, a password minted through the Credentials API and backups to
// the platform's backup bucket; Redis; Kafka with a topic; the cluster `front`
// with the frontend delivered from Git by Flux; HTTPS publishing through the
// ingress-nginx addon; a jam behind a forgotten transaction that fires
// CloudNativePG's BackendsWaiting in the tenant's Alerta (cnpg-default-alerts.yaml:
// cnpg_backends_waiting_total > 300 for 1m; max_connections 100 by default in
// the postgres chart, so the team raises it); the failure of the node with
// the database primary; and the recovery from a backup after a mistake.
//
// Every goal is checked on the facts of the platform (CozyFacts), as in the
// labs. Sources of the values: the charts of Cozystack 1.8.0 (postgres
// backup.useSystemBucket, kubernetes addons.ingressNginx, kubernetes-nodes
// roles), backupstrategy-controller templates/bucket.yaml and
// strategy-cnpg-default.yaml (the platform bucket cozy-backups the platform
// team turns on here), golden 04 (Credentials), golden 11 (BackupJob), the
// engine's facts (engine/cozystack-kw/README.md). People sign in through
// Keycloak; the tab's identities stand in for them. Only super-admin writes
// tenants, so the tenant and its quota come from the platform team (prepare);
// a tenant cluster takes about 17 CPU of the quota (kcsi-controller, kccm,
// control plane, etcd), with the databases, Kafka and the restored databases the platform team grants 128 CPU (12.8 of requests), 256Gi and 800Gi; a smaller grant ran out of storage and CPU requests in the end-to-end run.

import { bi } from '../../../../core/i18n';
import type { AppFact, CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NAMES } from '../m10/shared';

export const NS = 'tenant-academy';
export const FRONT_HOST = NAMES.frontHost;

/** The tenant the platform team prepared for the Orders team: room for a tenant cluster and the databases. */
export const TENANT_ACADEMY_CAPSTONE = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: academy
  namespace: tenant-root
spec:
  resourceQuotas:
    cpu: "128"
    memory: 256Gi
    storage: 800Gi
`;

/** backupstrategy-controller 1.8.0 templates/bucket.yaml: the platform's backup bucket with the user `system`. */
export const SYSTEM_BUCKET = `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: cozy-backups
  namespace: tenant-root
spec:
  users:
    system:
      readonly: false
`;

/** The frontend's manifest with blanks: the learner fills it in and puts it into the team's repository. */
export const WEB_BLANK = bi(`apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: ""          # впишите: два пода
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: web
  ports:
  - port: ""            # впишите: порт 80
    targetPort: 80
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ""                # впишите: имя фронтенда
    secretName: front-tls
  rules:
  - host: ""            # впишите: имя фронтенда
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
`, `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: ""          # fill in: two pods
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: web
  ports:
  - port: ""            # fill in: port 80
    targetPort: 80
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ""                # fill in: the frontend's name
    secretName: front-tls
  rules:
  - host: ""            # fill in: the frontend's name
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
`);

// ── fact helpers ──

const app = (c: CozyFacts, kind: string, name: string): AppFact | undefined => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === NS && !a.deleting);
const ready = (a: AppFact | undefined) => a?.ready?.status === 'True' && a?.workloadsReady?.status === 'True';
/**
 * Rows of a table in a Postgres release. The chart gives each database of
 * `spec.databases` its own schema (`db_<name>`, packages/apps/postgres
 * init-script.yaml), where its users create tables, so `orders` may be
 * `db_orders.orders` in the facts.
 */
const rows = (c: CozyFacts, release: string, table: string) => {
  const t = c.sql[`${NS}/${release}`] ?? {};
  return Math.max(t[table] ?? 0, ...Object.entries(t).filter(([k]) => k.endsWith(`.${table}`)).map(([, n]) => n));
};
const front = (c: CozyFacts) => c.clusters?.find((x) => x.name === 'front' && x.ns === NS);

type OrdersSpec = { replicas?: number; users?: Record<string, unknown>; databases?: Record<string, { roles?: { admin?: string[]; readonly?: string[] } }>; backup?: { enabled?: boolean; useSystemBucket?: boolean } };
const ordersSpec = (c: CozyFacts): OrdersSpec | undefined => app(c, 'Postgres', 'orders')?.spec as OrdersSpec | undefined;
/** The capstone checks the database in three goals, so that an unticked goal names the condition that is missing. */
export const ordersInstances = (c: CozyFacts) => ready(app(c, 'Postgres', 'orders')) && Number(ordersSpec(c)?.replicas) === 2;
export const ordersUsers = (c: CozyFacts) => {
  const s = ordersSpec(c);
  const roles = s?.databases?.orders?.roles;
  return !!s?.users?.web && !!s.users?.report && !!roles?.admin?.includes('web') && !!roles?.readonly?.includes('report');
};
export const ordersBackups = (c: CozyFacts) => ordersSpec(c)?.backup?.enabled === true && ordersSpec(c)?.backup?.useSystemBucket === true;

/** Postgres `orders`: two instances, users web and report, database orders, backups to the platform bucket. */
export function ordersDatabase(c: CozyFacts): boolean {
  return ordersInstances(c) && ordersUsers(c) && ordersBackups(c);
}

/** The password of `web` was minted through the Credentials API and a client signed in with it. */
export const webSignedIn = (c: CozyFacts) =>
  !!c.credentials?.some((x) => x.ns === NS && x.app === 'orders' && x.user === 'web' && x.state === 'Minted') &&
  !!c.credentialConnections?.some((x) => x.ns === NS && x.app === 'orders' && x.user === 'web' && x.result === 'ok');

export const kafkaReady = (c: CozyFacts) => {
  const a = app(c, 'Kafka', 'events');
  const topics = (a?.spec.topics as { name: string; partitions?: number; replicas?: number }[] | undefined) ?? [];
  return ready(a) && topics.some((t) => t.name === 'orders' && Number(t.partitions) === 3 && Number(t.replicas) === 3);
};

export const eventSent = (c: CozyFacts) => Object.entries(c.clients?.kafka ?? {}).some(([k, v]) => k.startsWith(`${NS}/`) && /events\/orders$/.test(k) && v.length > 0);

export const backupReady = (c: CozyFacts) => !!c.backups?.some((b) => b.kind === 'Backup.backups.cozystack.io' && b.namespace === NS && b.app === 'orders' && b.phase === 'Ready');

/** Cluster `front` is checked in two goals: the cluster with its nodes, and its ingress-nginx for the frontend's name. */
export const frontNodes = (c: CozyFacts) => {
  const k = app(c, 'Kubernetes', 'front');
  const f = front(c);
  return !!k && k.ready?.status === 'True' && f?.controlPlane === 'Ready' && f.nodes.filter((n) => n.ready).length >= 2;
};
export const frontIngress = (c: CozyFacts) => {
  const k = app(c, 'Kubernetes', 'front');
  const pool = app(c, 'KubernetesNodes', 'front-workers');
  const nginx = (k?.spec.addons as { ingressNginx?: { enabled?: boolean; exposeMethod?: string; hosts?: string[] } } | undefined)?.ingressNginx;
  return !!nginx?.enabled && (nginx.exposeMethod ?? 'Proxied') === 'Proxied' && !!nginx.hosts?.includes(FRONT_HOST) && ((pool?.spec.roles as string[] | undefined) ?? []).includes('ingress-nginx');
};
export function frontCluster(c: CozyFacts): boolean {
  return frontNodes(c) && frontIngress(c);
}

/** The frontend came from Git: a pushed commit has its Deployment, and a Kustomization in front applied it. */
export const fromGit = (c: CozyFacts) =>
  !!c.git?.commits.some((x) => Object.entries(x.files).some(([path, text]) => /\.ya?ml$/.test(path) && /kind:\s*Deployment/.test(text) && /name:\s*web\b/.test(text))) &&
  !!c.git?.applied.some((x) => /front$/.test(x.cluster) && x.ready) &&
  !!front(c)?.inside.deployments.some((d) => d.name === 'web' && d.ns === 'default' && d.ready >= 2);

export const publishedHttps = (c: CozyFacts) =>
  !!front(c)?.inside.ingresses.some((i) => i.name === 'web' && i.hosts.includes(FRONT_HOST)) &&
  !!c.net?.requests.some((r) => r.url.startsWith(`https://${FRONT_HOST}`) && r.status === 200 && /^pod .*\/web-/.test(r.from));

/** BackendsWaiting fired on Postgres orders, and the transaction that held the lock is over (the alert resolved). */
const ordersAlert = (c: CozyFacts) => c.alerts?.filter((a) => a.ns === NS && /(^|-)orders$/.test(a.app) && a.rule === 'BackendsWaiting' && !!a.firedAt) ?? [];
export const loadFired = (c: CozyFacts) => ordersAlert(c).length > 0;
/**
 * The alert resolved, and the transaction that held the lock is over: after the last BEGIN or LOCK TABLE typed
 * in psql came a COMMIT, END, ROLLBACK or a quit of the session. The load alone ending let the alert resolve
 * while the lock was still held, and the goal ticked (review round 24.12.2026, ПРА-5/2; lab c1.load-alert
 * judges its goal `released` the same way).
 */
export const loadAlert = (c: CozyFacts) => {
  if (!ordersAlert(c).some((a) => a.state === 'resolved')) return false;
  const sql = c.typed.filter((t) => t.line.startsWith('psql>') && !/^ERROR/m.test(t.out));
  const opened = sql.filter((t) => /^psql>\s*(begin|start\s+transaction|lock\s+table)\b/i.test(t.line)).map((t) => t.at);
  const ended = sql.filter((t) => /^psql>\s*(commit|end|rollback|abort|\\q|quit|exit)\b/i.test(t.line)).map((t) => t.at);
  const last = opened.length ? Math.max(...opened) : undefined;
  return last !== undefined && ended.some((at) => at > last);
};

const pgFact = (c: CozyFacts, name: string) => c.postgres.find((p) => p.name === name && p.ns === NS);
export const failedOver = (c: CozyFacts) => (pgFact(c, 'orders')?.failovers ?? 0) >= 1;
export const recovered = (c: CozyFacts) => failedOver(c) && c.nodes.length === 3 && c.nodes.every((n) => n.ready && !n.off) && (pgFact(c, 'orders')?.readyInstances ?? 0) === 2 && ready(app(c, 'Postgres', 'orders'));

/**
 * The final goal: after the mistake deleted orders, a restore from the backup
 * into a new database brought them back, and the learner read them there. The
 * working database holds fewer rows than the restored one; a restore made
 * before anything was deleted does not count.
 */
/**
 * The learner read rows from the host: `psql -h <host> ... -c "SELECT ..."`,
 * or a SELECT typed in an interactive psql connected to it (the terminal
 * records those lines as `psql> ...`, after the connecting line).
 */
function readFrom(c: CozyFacts, host: RegExp): boolean {
  let connected = false;
  for (const t of c.typed) {
    if (t.line.startsWith('psql> ')) {
      if (connected && t.exit === 0 && /\(\d+ rows?\)/.test(t.out)) return true;
      if (/^psql> \\q\b/.test(t.line)) connected = false;
      continue;
    }
    // `PGPASSWORD=… psql …`: variables for one command go before it (shell.ts).
    if (!/^(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*psql\b/.test(t.line)) continue;
    if (t.exit === 0 && host.test(t.line) && /\(\d+ rows?\)/.test(t.out)) return true;
    connected = t.exit === 0 && host.test(t.line);
  }
  return false;
}

export function restoredAfterMistake(c: CozyFacts): boolean {
  for (const r of c.restores ?? []) {
    if (r.source !== `${NS}/postgres-orders` || !r.dataMatched || !r.target.startsWith(`${NS}/postgres-`)) continue;
    const release = r.target.slice(NS.length + 1);
    if (release === 'postgres-orders') continue;
    const back = rows(c, release, 'orders');
    const name = release.replace(/^postgres-/, '');
    if (back >= 3 && rows(c, 'postgres-orders', 'orders') < back && readFrom(c, new RegExp(`postgres-${name}-r[wo]\\b`))) return true;
  }
  return false;
}

export const capstone: CozyLab = {
  id: 'c1.capstone',
  title: bi('Итоговый проект «Сервис заказов целиком»', 'Capstone: the whole Orders service'),
  intro: bi(
    'Команда «Заказы» запускает свой сервис на чистой платформе, где для неё заведён только тенант academy. За два часа вы закажете базу с пользователями и резервными копиями, кэш, очередь событий и свой кластер для фронтенда, доставите фронтенд из Git, опубликуете его по HTTPS, проверите сервис под нагрузкой и при отказе узла с основным экземпляром базы и восстановите данные после ошибки. Пошаговых команд здесь нет: в задании сказано, что должно получиться, а проверяется состояние платформы. Проект идёт на своей платформе и не трогает тенант, который вы собрали в лабораторных курса.',
    'The Orders team launches its service on a clean platform where only the academy tenant is set up for it. In two hours you will order a database with users and backups, a cache, an event queue and a cluster of your own for the frontend, deliver the frontend from Git, publish it over HTTPS, live through load and the failure of the node with the database primary, and recover the data after a mistake. There are no step-by-step commands here: the task says what must come out, and the state of the platform is what is checked. The project runs on a platform of its own and does not touch the tenant you built in the labs of the course.',
  ),
  identity: 'academy-admin',
  platform: 'own',
  panel: 'terminal',
  preparePatches: [
    { resource: 'tenants.apps.cozystack.io', name: 'root', namespace: 'tenant-root', patch: { spec: { seaweedfs: true } } },
    // The platform's ingress at the address of the course story (NAMES of module 10), so that the sslip.io name resolves to it, as in lab c1.front-https.
    { resource: 'service', name: 'root-ingress-controller', namespace: 'tenant-root', patch: { metadata: { annotations: { 'metallb.io/loadBalancerIPs': NAMES.ingressIp } } } },
  ],
  prepare: [TENANT_ACADEMY_CAPSTONE, SYSTEM_BUCKET],
  files: { 'web.yaml': WEB_BLANK, 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' },
  sample: {
    command: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy orders',
    output: 'NAME     READY   WORKLOADS   AGE     VERSION\norders   True    True        2m29s   746fab0ad290',
  },
  parts: [
    {
      id: 'database',
      title: bi('База заказов', 'The orders database'),
      minutes: '0–25',
      body: [
        bi(
          'Вы работаете от имени `erin@example.org`, администратора тенанта academy. Платформенная команда завела этот тенант и выделила на весь сервис квоту в 128 процессоров, 256 ГиБ памяти и 800 ГиБ хранилища и включила системный бакет `cozy-backups`, в который класс `cozy-default` сохраняет резервные копии баз. Заказывать можно в консоли или манифестами через kubectl, как вам удобнее; если пишете манифест, пишите его целиком, потому что частичный манифест, отправленный через `kubectl apply`, сотрёт пользователей и базы, которых в нём нет.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The platform team set this tenant up and granted the whole service a quota of 128 CPUs, 256 GiB of memory and 800 GiB of storage and turned on the system bucket `cozy-backups`, where the `cozy-default` class keeps database backups. You may order in the console or with manifests through kubectl, whichever suits you; if you write a manifest, write it in full, because a partial manifest sent with `kubectl apply` wipes the users and databases it leaves out.',
        ),
        bi(
          'Сервису нужна база PostgreSQL `orders` из двух экземпляров с двумя пользователями: `web`, от имени которого пишет сервис, и `report`, от имени которого отдел отчётов только читает. В базе данных `orders` пользователь `web` должен быть администратором, а `report` — читателем. Архив журнала базы должен уходить в системный бакет платформы. Когда база станет готова, выдайте пароль пользователя `web` через Credentials API, войдите с ним в базу `orders`, создайте таблицу `orders` и добавьте в неё хотя бы три заказа.',
          'The service needs a PostgreSQL database `orders` with two instances and two users: `web`, which the service writes as, and `report`, which the reporting team only reads as. In the `orders` database, `web` must be an administrator and `report` a reader. The database’s WAL archive must go to the platform’s system bucket. When the database is ready, mint the password of `web` through the Credentials API, sign in to the `orders` database with it, create the `orders` table and add at least three orders to it.',
        ),
      ],
      goals: [
        {
          id: 'pg',
          text: bi('Postgres `orders` готов из двух экземпляров', 'Postgres `orders` is ready with two instances'),
          hint: bi('Поля пользователей, баз и резервного копирования показывает `kubectl explain postgres.spec`; роли базы и значение `useSystemBucket` разбирались в модулях 3 и 7.', '`kubectl explain postgres.spec` shows the fields of users, databases and backups; the roles of a database and `useSystemBucket` were covered in modules 3 and 7.'),
          check: (f) => ordersInstances(f.c),
        },
        {
          id: 'pg-users',
          text: bi('У Postgres `orders` есть пользователи `web` (администратор базы `orders`) и `report` (читатель)', 'Postgres `orders` has the users `web` (administrator of the `orders` database) and `report` (reader)'),
          hint: bi('Пользователей и их роли в базе задают поля `users` и `databases` заказа, как в модуле 3.', 'The fields `users` and `databases` of the order set the users and their roles in the database, as in module 3.'),
          check: (f) => ordersUsers(f.c),
        },
        {
          id: 'pg-backup',
          text: bi('Резервные копии Postgres `orders` разрешены и уходят в системный бакет', 'Backups of Postgres `orders` are allowed and go to the system bucket'),
          hint: bi('Резервное копирование включает раздел `backup` заказа, а системный бакет выбирает `useSystemBucket`, как в модуле 7.', 'The `backup` section of the order turns on backups, and `useSystemBucket` picks the system bucket, as in module 7.'),
          check: (f) => ordersBackups(f.c),
        },
        {
          id: 'web-login',
          text: bi('Пароль `web` выдан через Credentials API, и клиент вошёл с ним в базу', 'The password of `web` is minted through the Credentials API, and a client signed in with it'),
          hint: bi('Учётные данные пользователей Postgres лежат в объектах `credentials.core.cozystack.io`; запрос, который выдаст пароль, лежит в файле `credential-request.json`, как в модуле 3.', 'The credentials of Postgres users are `credentials.core.cozystack.io` objects; the mint request is in the `credential-request.json` file, as in module 3.'),
          check: (f) => webSignedIn(f.c),
        },
        {
          id: 'rows',
          text: bi('В таблице `orders` не меньше трёх строк', 'The `orders` table has at least three rows'),
          hint: bi('Подключайтесь к Service базы, который ведёт к основному экземпляру, от имени `web`.', 'Connect as `web` to the database’s Service that points to the primary.'),
          check: (f) => rows(f.c, 'postgres-orders', 'orders') >= 3,
        },
      ],
    },
    {
      id: 'cache-queue',
      title: bi('Кэш и очередь событий', 'The cache and the event queue'),
      minutes: '25–45',
      body: [
        bi(
          'Сервису нужен кэш Redis `cache` из двух экземпляров данных и очередь событий Kafka `events` с топиком `orders` из трёх партиций (partitions) с тремя репликами (replicas). Когда оба приложения станут готовы, отправьте в топик `orders` хотя бы одно событие о заказе.',
          'The service needs a Redis cache `cache` with two data instances and a Kafka event queue `events` with the `orders` topic of three partitions with three replicas. When both applications are ready, send at least one order event to the `orders` topic.',
        ),
      ],
      goals: [
        {
          id: 'redis',
          text: bi('Redis `cache` из двух экземпляров готов', 'Redis `cache` with two instances is ready'),
          hint: bi('Число экземпляров данных задаёт поле `replicas` приложения Redis.', 'The `replicas` field of the Redis application sets the number of data instances.'),
          check: (f) => { const a = app(f.c, 'Redis', 'cache'); return ready(a) && Number(a!.spec.replicas) === 2; },
        },
        {
          id: 'kafka',
          text: bi('Kafka `events` с топиком `orders` (три партиции, три реплики) готова', 'The `events` Kafka with the `orders` topic (three partitions, three replicas) is ready'),
          hint: bi('Топики Kafka заказываются в самом приложении, в списке `topics`.', 'Kafka topics are ordered in the application itself, in the list `topics`.'),
          check: (f) => kafkaReady(f.c),
        },
        {
          id: 'event',
          text: bi('В топике `orders` есть событие', 'The `orders` topic holds an event'),
          hint: bi('Клиенты Kafka подключаются к Service `kafka-events-kafka-bootstrap` на порту 9092.', 'Kafka clients connect to the `kafka-events-kafka-bootstrap` Service on port 9092.'),
          check: (f) => eventSent(f.c),
        },
      ],
    },
    {
      id: 'backup',
      title: bi('Резервная копия базы', 'A backup of the database'),
      minutes: '45–55',
      body: [
        bi(
          'Перед тем как выкладывать фронтенд, команда хочет иметь резервную копию базы `orders` с заказами, которые вы уже добавили. Закажите разовую копию по классу `cozy-default` и дождитесь, пока платформа создаст объект Backup в состоянии Ready.',
          'Before shipping the frontend, the team wants a backup of the `orders` database with the orders you have already added. Order a one-off backup with the `cozy-default` class and wait until the platform creates a Backup object in the state Ready.',
        ),
      ],
      goals: [
        {
          id: 'backup',
          text: bi('Резервная копия базы `orders` готова (Backup в состоянии Ready)', 'A backup of the `orders` database is ready (Backup in the state Ready)'),
          hint: bi('Разовую резервную копию заказывает объект BackupJob группы `backups.cozystack.io`, как в модуле 7; за его фазой и событиями можно следить командой kubectl.', 'A one-off backup is ordered by a BackupJob of the `backups.cozystack.io` group, as in module 7; you can follow its phase and events with kubectl.'),
          check: (f) => backupReady(f.c),
        },
      ],
    },
    {
      id: 'front',
      title: bi('Фронтенд из Git по HTTPS', 'The frontend from Git over HTTPS'),
      minutes: '55–90',
      body: [
        bi(
          `Фронтенд работает в собственном кластере Kubernetes команды. Закажите кластер \`front\` с группой узлов \`front-workers\` из двух машин, которым дана роль \`ingress-nginx\`, и включите в кластере дополнение ingress-nginx в режиме Proxied для имени \`${FRONT_HOST}\`. Кластер займёт около 17 процессоров по лимитам и чуть больше 2,3 процессора по запросам. Квота тенанта считает и то и другое: команда \`kubectl get resourcequota -n tenant-academy\` показывает предел \`limits.cpu\` 128, а предел \`requests.cpu\` 12800m, потому что при настройке по умолчанию (\`cpuAllocationRatio: 10\`) Cozystack ставит запросы в десять раз меньше лимитов. Поэтому сначала посмотрите, сколько осталось в обеих строках. Группу узлов в Cozystack 1.8.0 может заказать только уровень \`super-admin\` тенанта: роль \`admin\` приложения KubernetesNodes не включает. Поэтому группу узлов закажите от имени \`dana@example.org\`, суперадминистратора тенанта academy, выбрав эту роль в списке «Работать как», а потом вернитесь к роли \`erin@example.org\`.`,
          `The frontend runs in the team’s own Kubernetes cluster. Order the \`front\` cluster with the node group \`front-workers\` of two machines that have the \`ingress-nginx\` role, and turn on the ingress-nginx addon of the cluster in Proxied mode for the name \`${FRONT_HOST}\`. The cluster takes about 17 CPUs in limits and a little over 2.3 CPUs in requests. The tenant’s quota counts both: \`kubectl get resourcequota -n tenant-academy\` shows the limit \`limits.cpu\` of 128 and the limit \`requests.cpu\` of 12800m, because with the default setting (\`cpuAllocationRatio: 10\`) Cozystack sets requests at a tenth of the limits. So check first how much is left in both lines. In Cozystack 1.8.0 only the tenant’s \`super-admin\` level can order a node group: the \`admin\` role does not cover the KubernetesNodes application. So order the node group as \`dana@example.org\`, the super-admin of the academy tenant, chosen in the “Act as” list, and then go back to \`erin@example.org\`.`,
        ),
        bi(
          'Состояние фронтенда задаёт репозиторий команды `http://git.lab/team.git`. Допишите заготовку `web.yaml` (Deployment `web` из двух подов, Service и Ingress с разделом `tls` для имени фронтенда), положите её в репозиторий и отправьте коммит. Установите в кластер `front` контроллеры Flux и направьте их на этот репозиторий, чтобы фронтенд пришёл в кластер из Git, а не командой `kubectl apply`. В конце откройте фронтенд по HTTPS по его имени. Учебного центра сертификации в проекте нет, и сертификат в секрет `front-tls` никто не кладёт, так что ingress-nginx отвечает своим самоподписанным сертификатом. curl отвергает такой сертификат с ошибкой `self-signed certificate`, поэтому, открывая страницу, отключите его проверку ключом `-k`; в рабочей системе сертификат для имени выдаёт cert-manager, как в модуле 10.',
          'The source of truth for the frontend is the team’s `http://git.lab/team.git` repository. Fill in the draft `web.yaml` (the `web` Deployment with two pods, a Service and an Ingress with a `tls` section for the frontend’s name), put it into the repository and push a commit. Install the Flux controllers into the `front` cluster and point them at this repository, so that the frontend reaches the cluster from Git rather than with `kubectl apply`. At the end, open the frontend over HTTPS by its name. The project has no training certificate authority, and nobody puts a certificate into the `front-tls` secret, so ingress-nginx responds with its own self-signed certificate. curl rejects such a certificate with the error `self-signed certificate`, so turn its verification off with the `-k` flag when you open the page; in a production system cert-manager issues the certificate for the name, as in module 10.',
        ),
      ],
      goals: [
        {
          id: 'cluster',
          text: bi('Кластер `front` готов, и в нём два рабочих узла в состоянии Ready', 'The `front` cluster is ready and has two worker nodes in the Ready state'),
          hint: bi('Группа узлов называется по имени кластера и группы; роль узлов и поля дополнения показывает `kubectl explain` для приложений Kubernetes и KubernetesNodes.', 'A node group is named after its cluster and the group; `kubectl explain` on the applications Kubernetes and KubernetesNodes shows the role of the nodes and the fields of the addon.'),
          check: (f) => frontNodes(f.c),
        },
        {
          id: 'cluster-ingress',
          text: bi('У группы `front-workers` роль `ingress-nginx`, а дополнение ingress-nginx кластера включено в режиме Proxied для имени фронтенда', 'The `front-workers` group has the `ingress-nginx` role, and the cluster’s ingress-nginx addon is on in Proxied mode for the frontend’s name'),
          hint: bi('Роль задаёт поле `roles` группы узлов, а имя — список `addons.ingressNginx.hosts` приложения кластера, как в модуле 10.', 'The node group’s `roles` field sets the role, and the list `addons.ingressNginx.hosts` of the cluster application sets the name, as in module 10.'),
          check: (f) => frontIngress(f.c),
        },
        {
          id: 'git',
          text: bi('Deployment `web` пришёл в кластер `front` из Git через Flux, и оба пода готовы', 'The `web` Deployment reached the `front` cluster from Git through Flux, and both pods are ready'),
          hint: bi('kubeconfig кластера отдаёт tenantsecret с именем релиза кластера. Значение читайте из раздела `data` и раскодируйте командой `base64 -d`: cozystack-api повторяет его в разделе `stringData` в том же закодированном виде. Flux ставится и настраивается командой `flux`, как в модуле 11.', 'A tenantsecret named after the cluster’s release gives the cluster’s kubeconfig. Read the value from the `data` section and decode it with `base64 -d`: cozystack-api repeats it in the `stringData` section in the same encoded form. Flux is installed and set up with the `flux` command, as in module 11.'),
          check: (f) => fromGit(f.c),
        },
        {
          id: 'https',
          text: bi('Фронтенд ответил по HTTPS по своему имени страницей пода `web`', 'The frontend responded over HTTPS at its name with a page of a `web` pod'),
          hint: bi('Запрос по HTTPS отправляет `curl`; если сертификат учебный, вспомните, как в модуле 10 вы проверяли страницу.', '`curl` sends an HTTPS request; if the certificate is a training one, recall how you checked the page in module 10.'),
          check: (f) => publishedHttps(f.c),
        },
      ],
    },
    {
      id: 'load-failure',
      title: bi('Нагрузка и отказ узла', 'Load and a node failure'),
      minutes: '90–105',
      body: [
        bi(
          'Перед запуском сервис должен выдержать час пик и отказ сервера. Сначала проверьте, что команда узнает о заторе в базе раньше пользователей. Смоделируйте забытую транзакцию: пусть она удерживает блокировку таблицы `load_requests`, пока сотни клиентов команды `load` пытаются в неё писать, и дождитесь, пока в Alerta тенанта сработает правило CloudNativePG BackendsWaiting о соединениях, которые ждут блокировку. Правило срабатывает, когда ждут больше 300 соединений, а база по умолчанию принимает только 100, поэтому сначала увеличьте параметр PostgreSQL `max_connections` в разделе `postgresql.parameters` заказа базы. Когда правило сработает, завершите транзакцию и убедитесь, что оповещение закрылось. Затем выясните, на каком узле работает основной экземпляр базы, выключите этот узел командой `node fail`, дождитесь, пока база переключится на другой экземпляр, и верните узел. На работе узел выключает сбой оборудования или администратор платформы, а в учебной среде его роль берёт на себя эта команда. В конце база снова должна работать из двух экземпляров.',
          'Before launch the service must survive a rush hour and a server failure. First make sure the team learns about a jam in the database before the users do. Model a forgotten transaction: let it hold a lock on the `load_requests` table while hundreds of clients of the `load` command try to write to it, and wait until the CloudNativePG rule BackendsWaiting about connections waiting for a lock fires in the tenant’s Alerta. The rule fires when more than 300 connections wait, and the database accepts only 100 by default, so first raise the PostgreSQL parameter `max_connections` in the `postgresql.parameters` section of the database’s order. When the rule has fired, end the transaction and make sure the alert resolved. Then find out which node runs the database primary, power that node off with `node fail`, wait until the database fails over to the other instance, and bring the node back. In production a node goes down because of a hardware failure or because the platform administrator powers it off; in the lab environment this command plays that part. At the end the database must run with two instances again.',
        ),
      ],
      goals: [
        {
          id: 'load-fired',
          text: bi('Правило BackendsWaiting сработало на базе `orders`', 'The rule BackendsWaiting fired on the `orders` database'),
          hint: bi('Правило срабатывает, когда больше 300 подключений минуту ждут чужую блокировку; нагрузку даёт команда `load`, а блокировку удерживает открытая транзакция, как в модуле 12.', 'The rule fires when more than 300 connections wait for someone else’s lock for a minute; the `load` command gives the load, and an open transaction holds the lock, as in module 12.'),
          check: (f) => loadFired(f.c),
        },
        {
          id: 'load',
          text: bi('Оповещение BackendsWaiting закрылось после конца транзакции', 'The BackendsWaiting alert resolved after the transaction ended'),
          hint: bi('Параметры PostgreSQL задаёт раздел `postgresql.parameters` заказа; у команды `load` есть ключ числа клиентов, и её можно запустить в фоне, а блокировку удерживает открытая транзакция, как в модуле 12. Новое значение `max_connections` начинает действовать только после того, как CloudNativePG по очереди перезапустит экземпляры базы, а значение, с которым работает сервер, показывает запрос `SHOW max_connections;`. Команда `load` пишет в таблицу `load_requests` той базы, которую называет при запуске, и создаёт таблицу, если её нет. Правило ждёт минуту, пока условие выполняется.', 'The `postgresql.parameters` section of the order sets PostgreSQL parameters; the `load` command has a flag for the number of clients and can be started in the background, and an open transaction holds the lock, as in module 12. A new value of `max_connections` takes effect only after CloudNativePG has restarted the database instances one by one, and `SHOW max_connections;` shows the value the server runs with. The `load` command writes into the `load_requests` table of the database it names when it starts, and creates the table if it is missing. The rule waits a minute while the condition holds.'),
          check: (f) => loadAlert(f.c),
        },
        {
          id: 'failover',
          text: bi('После отказа узла база переключилась на другой экземпляр', 'After the node failure the database failed over to another instance'),
          hint: bi('Объект Cluster оператора CloudNativePG администратору тенанта недоступен, но основной под оператор помечает меткой `cnpg.io/instanceRole=primary`, как в модуле 3: выберите поды по этой метке, и ключ `-o wide` покажет узел пода.', 'The CloudNativePG Cluster object is not readable for a tenant administrator, but the operator labels the primary pod `cnpg.io/instanceRole=primary`, as in module 3: select the pods by this label, and the `-o wide` flag shows the pod’s node.'),
          check: (f) => failedOver(f.c),
        },
        {
          id: 'recovered',
          text: bi('Все узлы снова работают, и база `orders` готова из двух экземпляров', 'All nodes run again, and the `orders` database is ready with two instances'),
          hint: bi('Выключенный узел включают так же, как выключали: командой терминала или кнопкой на панели серверов.', 'A powered-off node is brought back the way it was powered off: with the terminal command or the button on the servers panel.'),
          check: (f) => recovered(f.c),
        },
      ],
    },
    {
      id: 'mistake',
      title: bi('Восстановление после ошибки', 'Recovery after a mistake'),
      minutes: '105–120',
      body: [
        bi(
          'В первый день работы новая версия сервиса удалила из таблицы `orders` все заказы. Повторите эту ошибку в базе `orders` сами, но сначала узнайте у базы текущее время: на этот момент вы и будете восстанавливать данные. Затем без подсказки команды верните заказы из резервной копии: восстановите её в новую базу на момент перед ошибкой, не трогая рабочую, и прочитайте в новой базе вернувшиеся строки. Восстановление без указанного времени не поможет: CloudNativePG доиграет архив журнала до конца, вместе с удалением.',
          'On its first day the new version of the service deleted every order from the `orders` table. Repeat this mistake in the `orders` database yourself, but first ask the database for the current time: this is the moment you will restore the data to. Then, with no command given, bring the orders back from the backup: restore it into a new database to the moment before the mistake, without touching the original one, and read the returned rows in the new database. A restore without a time will not help: CloudNativePG replays the WAL archive to its end, the deletion included.',
        ),
      ],
      goals: [
        {
          id: 'restored',
          text: bi('Заказы, удалённые ошибкой, вернулись из резервной копии в новую базу, и вы их прочитали', 'The orders the mistake deleted came back from the backup into a new database, and you read them'),
          hint: bi('Резервную копию разворачивает объект восстановления группы `backups.cozystack.io`; в нём указаны копия, новое приложение и момент, на который нужно восстановить данные, как в модуле 7. Время в нужном формате, RFC 3339 в UTC, печатает системная команда `date` с ключом `-u` и форматом из модуля 7, а время в формате PostgreSQL поле `recoveryTime` не примет. Цель засчитывается, когда восстановление завершилось, в таблице `orders` новой базы строк больше, чем в рабочей, и запрос SELECT, отправленный в новую базу через её сервис `postgres-<имя>-rw`, вернул эти строки. Пароль для новой базы получают отдельно, потому что у неё свои учётные записи.', 'A restore object of the `backups.cozystack.io` group brings a backup back; it names the backup, the new application and the moment to restore the data to, as in module 7. The system command `date` with the `-u` key and the format from module 7 prints the time in the right format, RFC 3339 in UTC, while the `recoveryTime` field does not accept a time in PostgreSQL’s format. The goal counts once the restore has finished, the `orders` table of the new database holds more rows than the production one, and a SELECT sent to the new database through its service `postgres-<name>-rw` has returned these rows. The password for the new database is minted separately, because it has accounts of its own.'),
          check: (f) => restoredAfterMistake(f.c),
        },
      ],
    },
  ],
};
