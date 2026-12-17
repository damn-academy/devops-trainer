// Module 4, lesson «Какая база для какой задачи». Postgres, MariaDB,
// ClickHouse and MongoDB in the catalog: their operators, default topologies
// and when to choose each; where their passwords are (Credentials API for
// Postgres, the `<release>-credentials` Secret read through tenantsecrets for
// the others); MariaDB's primary and its Services; ClickHouse's shards,
// replicas, Keeper and replicated tables. Facts: packages/apps/{mariadb,
// clickhouse,mongodb}/values.yaml and templates, packages/system/*-rd/cozyrds
// (Secrets and Services a tenant sees), goldens 04 and 09 (tenantsecrets and
// the access levels). There is no golden for MariaDB or ClickHouse, so the
// lesson shows manifests and names from the charts, not command output.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, options, quiz, S, src, summary, text } from './shared';

export const WHICH_DB_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m4-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу команды «Заказы» с базой из каталога, которая подходит для неё лучше всего.', 'Match each job of the Orders team with the catalog database that suits it best.'),
    pairs: [
      { id: 'orders', left: bi('хранить заказы и платежи, где запись должна пройти целиком или не пройти вовсе', 'store orders and payments, where a write must either complete in full or not happen at all'), right: 'Postgres' },
      { id: 'legacy', left: bi('запустить старую программу расчёта счетов, написанную под MySQL', 'run the old invoicing program written for MySQL'), right: 'MariaDB' },
      { id: 'events', left: bi('каждый день считать заказы по часам и регионам по миллионам событий', 'count orders by hour and region every day over millions of events'), right: 'ClickHouse' },
      { id: 'docs', left: bi('хранить карточки товаров, у которых набор полей меняется от товара к товару', 'store product cards whose set of fields changes from product to product'), right: 'MongoDB' },
    ],
    explain: bi('Все четыре базы заказываются одинаково, а выбирают их по задаче: транзакции, совместимость со старой программой, быстрый счёт по столбцам или документы без жёсткой схемы.', 'All four databases are ordered the same way, and you choose by the job: transactions, compatibility with an old program, fast counting by columns, or documents without a fixed schema.'),
    concepts: ['cozy.mariadb', 'cozy.clickhouse'],
  },
  {
    id: 'cozy.q.c1-m4-secret-cmd',
    kind: 'fill-command',
    prompt: bi('Программе расчёта счетов нужен пароль пользователя `app` базы MariaDB `billing`. Вы работаете с уровнем доступа `admin`. Допишите команду, которая выведет этот пароль в закодированном виде.', 'The invoicing program needs the password of the user `app` of the MariaDB database `billing`. You work with the `admin` access level. Complete the command so that it prints this password in encoded form.'),
    template: "kubectl get ___ -n tenant-academy mariadb-billing-credentials -o jsonpath='{.data.app}'",
    answers: ['tenantsecret', 'tenantsecrets', 'tenantsecrets.core.cozystack.io', 'tenantsecret.core.cozystack.io'],
    misconceptions: [
      { match: '^\\s*secrets?\\b', why: bi('Читать объекты Secret напрямую не может ни один уровень доступа тенанта, и API ответит отказом Forbidden. Секреты приложений тенант читает через `tenantsecrets`.', 'No tenant access level may read Secret objects directly, and the API answers Forbidden. A tenant reads its applications’ secrets through `tenantsecrets`.') },
      { match: '^\\s*credentials?\\b', why: bi('Объекты Credential и Credentials API есть в 1.8.0 только у Postgres. MariaDB кладёт пароли в Secret `mariadb-billing-credentials`.', 'Credential objects and the Credentials API exist in 1.8.0 only for Postgres. MariaDB puts its passwords into the Secret `mariadb-billing-credentials`.') },
    ],
    explain: bi('Ответ придёт в кодировке base64, поэтому к команде дописывают `| base64 -d`. В том же Secret лежат пароли всех пользователей из `spec.users` и пароль `root`.', 'The answer comes base64-encoded, so you add `| base64 -d` to the command. The same Secret holds the passwords of all the users in `spec.users` and the `root` password.'),
    concepts: ['cozy.app-credentials-secret'],
  },
  mcq(
    'cozy.q.c1-m4-primary',
    bi('Программа расчёта счетов пишет в базу MariaDB `billing` из двух экземпляров. Какой адрес указать ей в настройках, чтобы запись всегда попадала на экземпляр, который её принимает?', 'The invoicing program writes to the MariaDB database `billing` with two instances. Which address should its settings name so that writes always reach the instance that accepts them?'),
    options(
      ['mariadb-billing-primary.tenant-academy', bi('Этот Service всегда ведёт к основному экземпляру, а оператор переводит его на новый основной экземпляр, если сменился прежний.', 'This Service always leads to the primary, and the operator moves it to the new primary when the old one is replaced.')],
      ['mariadb-billing.tenant-academy', bi('Этот Service ведёт ко всем экземплярам, и часть запросов на запись попадёт на реплику, которая запись не принимает.', 'This Service leads to all the instances, and some writes will reach the replica, which does not accept writes.')],
      ['mariadb-billing-secondary.tenant-academy', bi('Этот Service ведёт к репликам: через него читают, чтобы снять нагрузку с основного экземпляра.', 'This Service leads to the replicas: it is used for reads, to take load off the primary.')],
      ['billing.tenant-academy', bi('Объекты в Kubernetes называются по имени HelmRelease, то есть с приставкой `mariadb-`. Service с именем `billing` нет.', 'The Kubernetes objects are named after the HelmRelease, that is, with the prefix `mariadb-`. There is no Service named `billing`.')],
    ),
    ['cozy.mariadb'],
  ),
  mcq(
    'cozy.q.c1-m4-pods',
    bi('Команда заказала ClickHouse `analytics` со значениями `shards: 2` и `replicas: 2`, а настройки ClickHouse Keeper оставила по умолчанию. Сколько подов приложения появится в тенанте, когда оно будет готово?', 'The team ordered ClickHouse `analytics` with `shards: 2` and `replicas: 2` and left the ClickHouse Keeper settings at their defaults. How many application pods will the tenant have once it is ready?'),
    options(
      [bi('семь подов, то есть четыре экземпляра ClickHouse и три экземпляра Keeper', 'seven pods, that is, four ClickHouse instances and three Keeper instances'), bi('Каждый из двух шардов хранится в двух копиях, это четыре пода ClickHouse, а Keeper по умолчанию работает в трёх экземплярах.', 'Each of the two shards is kept in two copies, which is four ClickHouse pods, and Keeper runs three instances by default.')],
      [bi('четыре пода, по два экземпляра на каждый шард', 'four pods, two instances for each shard'), bi('Экземпляры ClickHouse посчитаны верно, но рядом с ними работают ещё три экземпляра Keeper, которые согласуют репликацию.', 'The ClickHouse instances are counted right, but three Keeper instances run next to them to coordinate replication.')],
      [bi('пять подов, потому что два шарда, две реплики и один Keeper складываются', 'five pods, because the two shards, the two replicas and the one Keeper add up'), bi('Шарды и реплики не складываются: каждый шард хранится в `replicas` копиях, поэтому экземпляров ClickHouse два на два, то есть четыре.', 'Shards and replicas do not add up: each shard is kept in `replicas` copies, so there are two times two ClickHouse instances, that is, four.')],
    ),
    ['cozy.clickhouse'],
  ),
  mcq(
    'cozy.q.c1-m4-merge',
    bi('Аналитик создал в ClickHouse `analytics` из двух реплик таблицу командой `CREATE TABLE events (ts DateTime, region String) ENGINE = MergeTree ORDER BY ts` и вставил в неё строки. Следующий запрос `SELECT count() FROM events` через `chendpoint-clickhouse-analytics` иногда отвечает ошибкой о том, что таблицы нет. Почему?', 'An analyst created a table in ClickHouse `analytics` with two replicas using `CREATE TABLE events (ts DateTime, region String) ENGINE = MergeTree ORDER BY ts` and inserted rows into it. The next query `SELECT count() FROM events` through `chendpoint-clickhouse-analytics` sometimes fails with an error saying the table does not exist. Why?'),
    options(
      [bi('Таблица MergeTree создана только на одной реплике, а Service отправляет часть запросов на другую', 'The MergeTree table was created on one replica only, and the Service sends some queries to the other one'), bi('Между репликами копируются только таблицы ReplicatedMergeTree, созданные на всех репликах сразу командой с `ON CLUSTER`.', 'Only ReplicatedMergeTree tables created on all replicas at once with `ON CLUSTER` are copied between replicas.')],
      [bi('ClickHouse ещё не закончил записывать строки на диск', 'ClickHouse has not finished writing the rows to disk yet'), bi('Незаписанные строки не убирают саму таблицу: ошибка говорит, что на этой реплике таблицы нет вовсе.', 'Unwritten rows do not remove the table itself: the error says that this replica has no such table at all.')],
      [bi('Пользователю аналитика не хватает прав на чтение', 'The analyst’s user lacks the right to read'), bi('При нехватке прав ClickHouse отвечает другой ошибкой, об отказе в доступе, и отвечает ею на каждый запрос, а не через раз.', 'A missing right gives a different error, about access being denied, and on every query rather than on some of them.')],
    ),
    ['cozy.clickhouse'],
  ),
];

const MARIADB = `apiVersion: apps.cozystack.io/v1alpha1
kind: MariaDB
metadata:
  name: billing
  namespace: tenant-academy
spec:
  replicas: 2
  size: 5Gi
  users:
    app:
      maxUserConnections: 50
  databases:
    invoices:
      roles:
        admin:
        - app`;

const CLICKHOUSE = `apiVersion: apps.cozystack.io/v1alpha1
kind: ClickHouse
metadata:
  name: analytics
  namespace: tenant-academy
spec:
  shards: 1
  replicas: 2
  size: 5Gi
  users:
    loader: {}
    analyst:
      readonly: true`;

const REPLICATED = `CREATE TABLE order_events ON CLUSTER clickhouse
(
    ts     DateTime,
    region String,
    amount Decimal(10, 2)
)
ENGINE = ReplicatedMergeTree
ORDER BY ts;`;

export const whichDatabase: Lesson = {
  id: 'cozystack-app-teams.which-database',
  block: BLOCK,
  title: bi('Какая база для какой задачи', 'Which database for which job'),
  summary: bi(
    'Кроме Postgres, в каталоге Cozystack есть MariaDB, ClickHouse и MongoDB. Урок показывает, какую задачу закрывает каждая из них, что строит её оператор, где лежат пароли пользователей и какие адреса дать программе: основной экземпляр MariaDB и реплицируемые таблицы ClickHouse.',
    'Besides Postgres, the Cozystack catalog has MariaDB, ClickHouse and MongoDB. The lesson shows which job each of them does, what its operator builds, where the users’ passwords are and which addresses to give a program: the MariaDB primary and the replicated tables of ClickHouse.',
  ),
  introduces: ['cozy.mariadb', 'cozy.clickhouse', 'cozy.app-credentials-secret'],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.application', 'cozy.catalog', 'cozy.cloudnative-pg', 'cozy.app-conditions', 'k8s.secret', 'k8s.service', 'k8s.pod', 'k8s.operator'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.mariadb, S.clickhouse, S.mongodb, S.mariadbChart, S.clickhouseChart, S.appDefs, S.replicatedMergeTree]),
  sections: [
    text(
      'hook',
      'Заказы команды «Заказы» уже лежат в базе Postgres `orders`, и теперь к команде пришли ещё две задачи. Старая программа расчёта счетов написана под MySQL и с Postgres работать не умеет. Отдел аналитики хочет каждое утро видеть, сколько заказов пришло по часам и регионам, а такие запросы перебирают миллионы событий и, если запускать их на базе заказов, замедляют приём самих заказов. Этот урок поможет выбрать базу под каждую задачу и узнать, где у выбранной базы пароли и какой адрес дать программе. После урока вы закажете обе базы в двух лабораторных.',
      'The Orders team already keeps its orders in the Postgres database `orders`, and now two more jobs have come to the team. The old invoicing program is written for MySQL and cannot work with Postgres. The analytics department wants to see every morning how many orders came in by hour and region, and such queries go through millions of events and, when run on the orders database, slow down the taking of orders itself. This lesson helps you choose a database for each job and learn where the chosen database keeps its passwords and which address to give a program. After the lesson you will order both databases in two labs.',
      'hook',
    ),
    text(
      'catalog',
      'Любая база из каталога заказывается так же, как Postgres в курсе «Основы Cozystack» ([урок о пути заказа](#/lesson/cozystack-fundamentals.order-path)): команда отправляет объект в API `apps.cozystack.io`, платформа создаёт HelmRelease с именем `<вид>-<имя>`, чарт описывает нужные объекты, а оператор базы создаёт экземпляры, тома и Service. Поэтому все объекты базы MariaDB `billing` называются `mariadb-billing…`, а базы ClickHouse `analytics` — `clickhouse-analytics…`. Базы отличаются оператором и тем, что он строит по умолчанию:\n\n| Приложение | Оператор | Что строится по умолчанию | Для какой задачи |\n|---|---|---|---|\n| Postgres | CloudNativePG | два экземпляра: основной и реплика | заказы, платежи и всё, где нужны транзакции |\n| MariaDB | mariadb-operator | два экземпляра с репликацией, каждый на своём узле | программы, написанные под MySQL или MariaDB |\n| ClickHouse | Altinity clickhouse-operator | один шард в двух копиях и три экземпляра ClickHouse Keeper | отчёты по большим журналам событий |\n| MongoDB | Percona Operator for MongoDB | набор реплик из трёх экземпляров | документы, у которых набор полей меняется |',
      'Any database from the catalog is ordered the same way as Postgres in the course Cozystack Fundamentals ([the lesson on the order path](#/lesson/cozystack-fundamentals.order-path)): the team sends an object to the `apps.cozystack.io` API, the platform creates a HelmRelease named `<kind>-<name>`, the chart describes the objects needed, and the database operator creates the instances, volumes and Services. That is why all the objects of the MariaDB database `billing` are named `mariadb-billing…`, and those of the ClickHouse database `analytics` are named `clickhouse-analytics…`. The databases differ in their operator and in what it builds by default:\n\n| Application | Operator | What it builds by default | For which job |\n|---|---|---|---|\n| Postgres | CloudNativePG | two instances: a primary and a replica | orders, payments and anything that needs transactions |\n| MariaDB | mariadb-operator | two instances with replication, each on its own node | programs written for MySQL or MariaDB |\n| ClickHouse | Altinity clickhouse-operator | one shard in two copies and three ClickHouse Keeper instances | reports over large event logs |\n| MongoDB | Percona Operator for MongoDB | a replica set of three instances | documents whose set of fields changes |',
    ),
    quiz('check-match', 'cozy.q.c1-m4-match'),
    text(
      'secrets',
      'Пароль к базе нужен программе раньше всего остального, и здесь базы каталога расходятся. Postgres в версии 1.8.0 выдаёт пароли через Credentials API, о котором рассказывал модуль 3. Остальные базы кладут пароли в [[cozy.app-credentials-secret|Secret с учётными данными приложения]], а тенант читает такие секреты через `tenantsecrets`, потому что прямой доступ к объектам Secret не даёт ни один уровень доступа тенанта. Читать `tenantsecrets` может уровень `use` и всё, что выше, то есть и администратор тенанта. MariaDB `billing` хранит в Secret `mariadb-billing-credentials` по ключу на каждого пользователя из `spec.users` и ещё ключ `root`. Пароли MariaDB платформа всегда генерирует сама, задать их в заказе нельзя. ClickHouse `analytics` хранит пароли в `clickhouse-analytics-credentials`: пароль можно задать в заказе полем `password` пользователя, а без него чарт сгенерирует его сам. У MongoDB в Secret `mongodb-<имя>-credentials` есть готовая строка подключения `uri`. Пароль достают одной командой и раскодируют из base64:\n\n```\nkubectl get tenantsecret -n tenant-academy mariadb-billing-credentials \\\n  -o jsonpath=\'{.data.app}\' | base64 -d\n```',
      'A program needs the database password before anything else, and here the catalog databases differ. Postgres in version 1.8.0 issues passwords through the Credentials API, which module 3 covered. The other databases put their passwords into an [[cozy.app-credentials-secret|application credentials Secret]], and the tenant reads such secrets through `tenantsecrets`, because no tenant access level gives direct access to Secret objects. The `use` level and everything above it may read `tenantsecrets`, so the tenant administrator can too. MariaDB `billing` keeps one key per user from `spec.users` in the Secret `mariadb-billing-credentials`, plus a `root` key. The platform always generates MariaDB passwords itself, and an order cannot set them. ClickHouse `analytics` keeps its passwords in `clickhouse-analytics-credentials`: an order can set a password in the user’s `password` field, and without it the chart generates one. MongoDB has a ready connection string `uri` in the Secret `mongodb-<name>-credentials`. You get a password with one command and decode it from base64:\n\n```\nkubectl get tenantsecret -n tenant-academy mariadb-billing-credentials \\\n  -o jsonpath=\'{.data.app}\' | base64 -d\n```',
    ),
    quiz('check-secret', 'cozy.q.c1-m4-secret-cmd'),
    text(
      'mariadb',
      'Программа расчёта счетов будет работать с [[cozy.mariadb|MariaDB]]. В заказе ниже два экземпляра с томами по 5 ГиБ, пользователь `app` и база `invoices`, в которой `app` получает права администратора. Поле `maxUserConnections` у пользователя обязательно: оно ограничивает число одновременных подключений, и без него API не примет заказ. Пользователь, которого перечислили в ролях базы не под `admin`, а под `readonly`, получил бы только право читать.\n\n```yaml\n' + MARIADB + '\n```\n\nОператор ставит экземпляры `mariadb-billing-0` и `mariadb-billing-1` на разные узлы и делает основным первый из них. Основной экземпляр принимает запись, а реплика получает его изменения и отвечает только на чтение. Для программ чарт создаёт три Service: `mariadb-billing-primary` всегда ведёт к основному экземпляру, `mariadb-billing-secondary` ведёт к репликам, а `mariadb-billing` — ко всем экземплярам сразу. Программе, которая пишет, нужен адрес `-primary`. Если основной экземпляр пропадёт, оператор назначит основным другой и переведёт на него этот Service, а программе останется только переподключиться.',
      'The invoicing program will work with [[cozy.mariadb|MariaDB]]. The order below has two instances with 5 GiB volumes, the user `app` and the database `invoices`, where `app` gets administrator rights. The user’s `maxUserConnections` field is required: it limits the number of simultaneous connections, and without it the API does not accept the order. A user listed in the database’s roles under `readonly` instead of `admin` would only get the right to read.\n\n```yaml\n' + MARIADB + '\n```\n\nThe operator places the instances `mariadb-billing-0` and `mariadb-billing-1` on different nodes and makes the first one the primary. The primary takes writes, while the replica receives its changes and answers reads only. For programs the chart creates three Services: `mariadb-billing-primary` always leads to the primary, `mariadb-billing-secondary` leads to the replicas, and `mariadb-billing` leads to all the instances at once. A program that writes needs the `-primary` address. If the primary goes away, the operator makes another instance the primary and moves this Service to it, and the program only has to reconnect.',
    ),
    quiz('check-primary', 'cozy.q.c1-m4-primary'),
    text(
      'clickhouse',
      'Аналитике подойдёт [[cozy.clickhouse|ClickHouse]]. Он хранит каждый столбец таблицы отдельно, поэтому запрос, которому нужны два столбца из двадцати, читает с диска только их, и подсчёт по миллионам событий занимает секунды. Менять одну строку ClickHouse умеет плохо, поэтому заказы остаются в Postgres, а в ClickHouse попадают события о них. В заказе у ClickHouse два числа, которые легко перепутать. `shards` делит данные на части, когда они не помещаются на один сервер, а `replicas` задаёт, сколько копий хранится у каждой части. Один шард в двух копиях даёт два экземпляра ClickHouse, и база переживёт потерю одного из них. Рядом оператор запускает три экземпляра ClickHouse Keeper: они согласуют, какие данные уже есть на каждой копии. В заказе ниже два пользователя: `loader` записывает события, а `analyst` с `readonly: true` только читает.\n\n```yaml\n' + CLICKHOUSE + '\n```\n\nЭкземпляры называются `chi-clickhouse-analytics-clickhouse-<шард>-<реплика>-0`, а программы подключаются к Service `chendpoint-clickhouse-analytics`: порт 8123 принимает запросы по HTTP, порт 9000 — родной протокол `clickhouse-client`. Этот Service отправляет каждый запрос на любую из реплик. Поэтому таблицу, которая должна храниться в обеих копиях, создают сразу на всех репликах словами `ON CLUSTER clickhouse` (так называется кластер в чарте) и с движком ReplicatedMergeTree:\n\n```sql\n' + REPLICATED + '\n```\n\nТаблица с обычным движком MergeTree появится только на той реплике, куда попал запрос, и следующий запрос может прийти на другую реплику, где такой таблицы нет.',
      'For analytics, [[cozy.clickhouse|ClickHouse]] fits. It stores each column of a table separately, so a query that needs two columns out of twenty reads only those from disk, and counting over millions of events takes seconds. ClickHouse is bad at changing a single row, so the orders stay in Postgres, and ClickHouse gets the events about them. A ClickHouse order has two numbers that are easy to confuse. `shards` splits the data into parts when it does not fit on one server, and `replicas` sets how many copies each part has. One shard in two copies gives two ClickHouse instances, and the database survives the loss of one of them. Next to them the operator runs three ClickHouse Keeper instances, which agree on what data each copy already has. The order below has two users: `loader` writes the events, and `analyst` with `readonly: true` only reads.\n\n```yaml\n' + CLICKHOUSE + '\n```\n\nThe instances are named `chi-clickhouse-analytics-clickhouse-<shard>-<replica>-0`, and programs connect to the Service `chendpoint-clickhouse-analytics`: port 8123 takes queries over HTTP, and port 9000 speaks the native protocol of `clickhouse-client`. This Service sends each query to any of the replicas. So a table that must be kept in both copies is created on all the replicas at once with the words `ON CLUSTER clickhouse` (that is the cluster’s name in the chart) and with the ReplicatedMergeTree engine:\n\n```sql\n' + REPLICATED + '\n```\n\nA table with the plain MergeTree engine appears only on the replica the query reached, and the next query may arrive at the other replica, which has no such table.',
    ),
    quiz('check-clickhouse', 'cozy.q.c1-m4-pods', 'cozy.q.c1-m4-merge'),
    text(
      'mongodb',
      'MongoDB в этом курсе заказывать не придётся, но знать её место в каталоге полезно. Она хранит документы JSON, у которых набор полей может меняться от записи к записи, и разворачивается набором реплик из трёх экземпляров: один основной и две копии. Если данные перестают помещаться на эти экземпляры, флаг `sharding: true` делит их на шарды, а запросы распределяют маршрутизаторы `mongos`.',
      'You will not need to order MongoDB in this course, but it helps to know its place in the catalog. It stores JSON documents whose set of fields may change from record to record, and it is deployed as a replica set of three instances: one primary and two copies. When the data no longer fits on these instances, the flag `sharding: true` splits it into shards, and `mongos` routers distribute the queries.',
    ),
    summary(
      'Все базы каталога заказываются одинаково, а отличаются оператором и топологией. Postgres подходит для транзакций, MariaDB — для программ, написанных под MySQL, ClickHouse — для отчётов по большим журналам событий, MongoDB — для документов без жёсткой схемы. В 1.8.0 только Postgres выдаёт пароли через Credentials API, а остальные базы кладут их в Secret `<вид>-<имя>-credentials`, который тенант читает через `tenantsecrets`. Программа, которая пишет в MariaDB, подключается к `mariadb-<имя>-primary`. Таблицы ClickHouse, которые должны храниться во всех копиях, создают с `ON CLUSTER` и движком ReplicatedMergeTree.',
      'All catalog databases are ordered the same way and differ in their operator and topology. Postgres fits transactions, MariaDB fits programs written for MySQL, ClickHouse fits reports over large event logs, and MongoDB fits documents without a fixed schema. In 1.8.0 only Postgres issues passwords through the Credentials API, and the other databases put them into the Secret `<kind>-<name>-credentials`, which the tenant reads through `tenantsecrets`. A program that writes to MariaDB connects to `mariadb-<name>-primary`. ClickHouse tables that must be kept in every copy are created with `ON CLUSTER` and the ReplicatedMergeTree engine.',
    ),
  ],
};
