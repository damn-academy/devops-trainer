// Lab c1.mariadb-billing «MariaDB для старой программы» (module 4, lesson
// lab-mariadb), as the administrator of tenant academy: the learner fills in
// the order of MariaDB billing (two instances, user app with its required
// maxUserConnections, database invoices), finds the instances on different
// nodes and the Services, reads the password of app through tenantsecrets,
// asks the primary its name through mariadb-billing-primary and, with no
// command given, creates an invoices table with a row through the address
// that takes writes. Sources (Cozystack 1.8.0): packages/apps/mariadb
// (templates/mariadb.yaml: required anti-affinity on kubernetes.io/hostname,
// replication when replicas > 1; templates/secret.yaml: one key per user and
// root; values.schema.json: maxUserConnections required, checked when Helm
// renders the chart, not by cozystack-api: the e2e run shows the order accepted
// and the HelmRelease failing with "missing property 'maxUserConnections'"),
// packages/system/mariadb-rd/cozyrds/mariadb.yaml; mariadb-operator v25.10.2
// (primary index 0, the -primary and -secondary Services); golden 09 (no
// tenant level reads secrets; tenantsecrets from `use` up).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, TENANT_ACADEMY, app, ensureAbsent, isTrue, livePods, typedAny, typedOk } from './common';

const WHO = 'academy-admin';
const KEY = `mariadb/${NS}/mariadb-billing/invoices`;

const MARIADB_BILLING_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: MariaDB
metadata:
  name: billing
  namespace: tenant-academy
spec:
  replicas: ""                 # впишите: два экземпляра, число без кавычек
  size: ""                     # впишите: том 5 ГиБ, 5Gi
  users:
    app:
      maxUserConnections: ""   # впишите: не больше 50 подключений
  databases:
    invoices:
      roles:
        admin:
        - ""                   # впишите: пользователь app
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: MariaDB
metadata:
  name: billing
  namespace: tenant-academy
spec:
  replicas: ""                 # fill in: two instances, a number without quotes
  size: ""                     # fill in: a 5 GiB volume, 5Gi
  users:
    app:
      maxUserConnections: ""   # fill in: no more than 50 connections
  databases:
    invoices:
      roles:
        admin:
        - ""                   # fill in: the user app
`);

const billing = (c: CozyFacts) => app(c, 'MariaDB', 'billing');
const instances = (c: CozyFacts) => livePods(c).filter((p) => p.ns === NS && /^mariadb-billing-\d+$/.test(p.name) && p.phase === 'Running');
const GET = 'kubectl get mariadbs.apps.cozystack.io -n tenant-academy -w';

export const mariadbBilling: CozyLab = {
  id: 'c1.mariadb-billing',
  title: bi('MariaDB для старой программы', 'MariaDB for an old program'),
  intro: bi(
    'Программа расчёта счетов «Веллума» написана под MySQL, поэтому команде нужна MariaDB, а не Postgres. Вы допишете заказ базы billing, найдёте её экземпляры и Service, достанете пароль пользователя из секретов тенанта, спросите основной экземпляр его имя и сами создадите таблицу счетов там, где база принимает запись.',
    'Vellum’s invoicing program is written for MySQL, so the team needs MariaDB rather than Postgres. You will finish the order of the database billing, find its instances and Services, get the user’s password from the tenant’s secrets, ask the primary its name and create an invoices table yourself where the database takes writes.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY],
  async setup(p) {
    // The Redis cache and the machine of the quota lab of module 2 only filled the quota; module 4 needs the room.
    await ensureAbsent(p, 'redises', 'cache');
    await ensureAbsent(p, 'vminstances', 'demo');
  },
  files: { 'mariadb-billing.yaml': MARIADB_BILLING_BLANK },
  sample: {
    command: 'kubectl get svc -n tenant-academy',
    output: 'NAME                        TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE\nmariadb-billing             ClusterIP   10.96.41.12    <none>        3306/TCP   3m\nmariadb-billing-internal    ClusterIP   None           <none>        3306/TCP   3m\nmariadb-billing-primary     ClusterIP   10.96.88.140   <none>        3306/TCP   3m\nmariadb-billing-secondary   ClusterIP   10.96.17.201   <none>        3306/TCP   3m',
  },
  parts: [
    {
      id: 'order',
      title: bi('Заказ', 'The order'),
      minutes: '0–10',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. Откройте заготовку командой `nano mariadb-billing.yaml` и впишите два экземпляра, том `5Gi`, ограничение в 50 подключений для пользователя `app` и самого `app` в администраторы базы `invoices`. Поле `maxUserConnections` обязательно в схеме значений чарта MariaDB: заказ без него API примет, но установка чарта не пройдёт, и в условиях приложения появится ошибка `missing property \'maxUserConnections\'`. Сохраните файл и отправьте заказ командой `kubectl apply -f mariadb-billing.yaml`.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. Open the draft with `nano mariadb-billing.yaml` and fill in two instances, a `5Gi` volume, a limit of 50 connections for the `app` user, and `app` itself as an administrator of the `invoices` database. The values schema of the MariaDB chart requires the `maxUserConnections` field: the API accepts an order without it, but the chart install fails, and the application’s conditions show the error `missing property \'maxUserConnections\'`. Save the file and send the order with `kubectl apply -f mariadb-billing.yaml`.',
        ),
        bi(
          `Следите за приложением командой \`${GET}\`, пока READY и WORKLOADS не станут True, и остановите наблюдение сочетанием Ctrl+C.`,
          `Watch the application with \`${GET}\` until READY and WORKLOADS are True, and stop the watch with Ctrl+C.`,
        ),
      ],
      goals: [
        {
          id: 'ordered',
          text: bi('MariaDB billing заказана с пользователем app и базой invoices', 'MariaDB `billing` is ordered with the `app` user and the `invoices` database'),
          hint: bi('Допишите `mariadb-billing.yaml` командой `nano mariadb-billing.yaml` и наберите `kubectl apply -f mariadb-billing.yaml`.', 'Finish `mariadb-billing.yaml` with `nano mariadb-billing.yaml` and type `kubectl apply -f mariadb-billing.yaml`.'),
          check: (f) => {
            const a = billing(f.c);
            const s = a?.spec as { replicas?: number; users?: Record<string, { maxUserConnections?: number }>; databases?: Record<string, { roles?: { admin?: string[] } }> } | undefined;
            return !!a && Number(s?.replicas) === 2 && Number(s?.users?.app?.maxUserConnections) === 50 && !!s?.databases?.invoices?.roles?.admin?.includes('app');
          },
        },
        {
          id: 'ready',
          text: bi('Приложение billing готово, его условия Ready и WorkloadsReady равны True', 'The `billing` application is Ready and WorkloadsReady'),
          hint: bi(`Наберите \`${GET}\` и дождитесь строки billing, где READY и WORKLOADS равны True.`, `Type \`${GET}\` and wait for the row billing with True under READY and WORKLOADS.`),
          check: (f) => isTrue(billing(f.c)) && isTrue(billing(f.c), 'workloadsReady')
            && f.c.typed.some((x) => [0, 130, -1].includes(x.exit) && /\bget\s+mariadbs?(\.apps\.cozystack\.io)?\b/.test(x.line) && /^billing\s+True\s+True\s/m.test(x.out)),
        },
      ],
    },
    {
      id: 'instances',
      title: bi('Экземпляры и адреса', 'Instances and addresses'),
      minutes: '10–15',
      body: [
        bi(
          'Команда `kubectl get pods -n tenant-academy -o wide` покажет экземпляры `mariadb-billing-0` и `mariadb-billing-1` на разных узлах: чарт запрещает двум экземплярам одной базы стоять на одном узле. Команда `kubectl get svc -n tenant-academy` покажет Service базы. Через `mariadb-billing-primary` соединение всегда приходит на основной экземпляр, через `mariadb-billing-secondary` — на реплику, а `mariadb-billing-internal` нужен самим экземплярам для репликации. Программе, которая пишет, нужен `mariadb-billing-primary`.',
          'The `kubectl get pods -n tenant-academy -o wide` command shows the instances `mariadb-billing-0` and `mariadb-billing-1` on different nodes: the chart forbids two instances of one database to run on the same node. The `kubectl get svc -n tenant-academy` command shows the database’s Services. A connection through `mariadb-billing-primary` always reaches the primary, one through `mariadb-billing-secondary` reaches a replica, and `mariadb-billing-internal` is there for the instances themselves to replicate. A program that writes needs `mariadb-billing-primary`.',
        ),
      ],
      goals: [
        {
          id: 'spread',
          text: bi('Два экземпляра MariaDB работают на разных узлах', 'Two MariaDB instances run on different nodes'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy -o wide` и посмотрите на столбец NODE.', 'Type `kubectl get pods -n tenant-academy -o wide` and look at the NODE column.'),
          check: (f) => { const i = instances(f.c); return i.length >= 2 && new Set(i.map((p) => p.node)).size >= 2 && !!typedOk(f.c, /\bget\s+(pods?|po)\b.*-o\s*wide/, ['mariadb-billing-'], WHO); },
        },
        {
          id: 'services',
          text: bi('Найдены Service основного экземпляра и реплики', 'You found the Services of the primary and the replica'),
          hint: bi('Наберите `kubectl get svc -n tenant-academy`.', 'Type `kubectl get svc -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+(svc|services?)\b/, [/^mariadb-billing-primary\s/m, /^mariadb-billing-secondary\s/m], WHO),
        },
      ],
    },
    {
      id: 'password',
      title: bi('Пароль', 'The password'),
      minutes: '15–20',
      body: [
        bi(
          'У MariaDB в версии 1.8.0 нет Credentials API: пароли пользователей чарт сам создаёт и кладёт в Secret `mariadb-billing-credentials`, по ключу на пользователя и ещё ключ `root`. Объекты Secret администратор тенанта не читает, а секреты приложений отдаёт ему `tenantsecrets`. Выведите их список командой `kubectl get tenantsecrets -n tenant-academy` и достаньте пароль `app` командой `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath=\'{.data.app}\' | base64 -d`. Для сравнения наберите `kubectl get secret -n tenant-academy mariadb-billing-credentials` и прочитайте отказ.',
          'In Cozystack 1.8.0, MariaDB has no Credentials API: the chart creates the users’ passwords itself and puts them into the `mariadb-billing-credentials` Secret, one key per user plus the `root` key. A tenant administrator does not read Secret objects, and the applications’ secrets come to them through `tenantsecrets`. List them with `kubectl get tenantsecrets -n tenant-academy` and get the password of `app` with `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath=\'{.data.app}\' | base64 -d`. For comparison, type `kubectl get secret -n tenant-academy mariadb-billing-credentials` and read the rejection.',
        ),
      ],
      goals: [
        {
          id: 'password',
          text: bi('Пароль app получен через tenantsecrets, а прямое чтение Secret отклонено', 'You read the password of `app` through tenantsecrets, and reading the Secret directly is rejected'),
          hint: bi('Наберите `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath=\'{.data.app}\' | base64 -d`, потом `kubectl get secret -n tenant-academy mariadb-billing-credentials`.', 'Type `kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath=\'{.data.app}\' | base64 -d`, then `kubectl get secret -n tenant-academy mariadb-billing-credentials`.'),
          check: (f) => {
            const read = f.c.typed.some((x) => x.exit === 0 && x.who === WHO && /\bget\s+tenantsecrets?(\.core\.cozystack\.io)?\b.*mariadb-billing-credentials/.test(x.line) && /\.data\.app|-o\s*(yaml|json)/.test(x.line) && x.out.trim().length > 0);
            const refused = typedAny(f.c, /\bget\s+secrets?\b.*mariadb-billing-credentials/, [/forbidden/i], WHO);
            return read && !!refused && refused.exit > 0;
          },
        },
      ],
    },
    {
      id: 'primary',
      title: bi('Основной экземпляр', 'The primary'),
      minutes: '20–25',
      body: [
        bi(
          'Подключитесь к основному экземпляру командой `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices` и введите пароль, когда клиент его спросит. Запрос `SELECT @@hostname;` ответит именем экземпляра, который принял соединение, то есть основного. Тот же экземпляр называет и статус объекта MariaDB оператора, но этот объект тенанту не виден, поэтому удобнее спросить саму базу. Выйдите из клиента командой `exit`.',
          'Connect to the primary with `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices` and type the password when the client asks for it. The query `SELECT @@hostname;` responds with the name of the instance that took the connection, that is, the primary. The status of the operator’s MariaDB object names the same instance, but the tenant does not see that object, so it is easier to ask the database itself. Leave the client with `exit`.',
        ),
      ],
      goals: [
        {
          id: 'primary',
          text: bi('Основной экземпляр назвал своё имя', 'The primary reported its name'),
          hint: bi('Наберите `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices`, введите пароль и выполните `SELECT @@hostname;`.', 'Type `mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices`, enter the password and run `SELECT @@hostname;`.'),
          // The answer as `mysql -e` prints it (a tab-separated column) or as the interactive client
          // prints it (a bordered table: `| @@hostname |`, a rule, `| mariadb-billing-0 |`).
          check: (f) => f.c.typed.some((x) => x.who === WHO && /(^|\s)mysql\b.*mariadb-billing-primary/.test(x.line) && /@@hostname[ |]*\r?\n(?:\+[-+]+\+\r?\n)?\|?\s*mariadb-billing-\d+/.test(x.out)),
        },
      ],
    },
    {
      id: 'table',
      title: bi('Таблица счетов', 'The invoices table'),
      minutes: '25–30',
      body: [
        bi(
          'Последнюю задачу решите сами, без готовой команды. Программе нужна таблица счетов: создайте в базе `invoices` таблицу счетов и добавьте в неё хотя бы одну строку, подключившись через тот адрес, который принимает запись.',
          'Solve the last task yourself, with no command given. The program needs an invoices table: create one in the `invoices` database and add at least one row to it, connecting through the address that takes writes.',
        ),
      ],
      goals: [
        {
          id: 'row',
          text: bi('В базе invoices есть таблица хотя бы с одной строкой', 'The `invoices` database has a table with at least one row'),
          hint: bi('Пароль `app` лежит в секретах тенанта, запись принимает Service основного экземпляра, а таблицу создают командой CREATE TABLE и наполняют командой INSERT.', 'The password of `app` is in the tenant’s secrets, the primary’s Service takes writes, and a table is made with CREATE TABLE and filled with INSERT.'),
          check: (f) => Object.values(f.c.clients?.sql[KEY] ?? {}).some((n) => n >= 1),
        },
      ],
    },
  ],
};
