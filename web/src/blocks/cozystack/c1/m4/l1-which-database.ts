// Module 4, lesson «Какая база для какой задачи». Postgres, MariaDB,
// ClickHouse and MongoDB in the catalog: their operators, default topologies
// and when to choose each; MariaDB's primary and its Services; where MariaDB
// and MongoDB keep their passwords (the `<release>-credentials` Secret read
// through tenantsecrets; Postgres uses the Credentials API). ClickHouse itself
// is the next lesson, l2-clickhouse.ts, after the MariaDB lab. Facts:
// packages/apps/{mariadb,mongodb}/values.yaml and templates (mongodb:
// templates/credentials.yaml writes `uri`), packages/system/*-rd/cozyrds
// (Secrets and Services a tenant sees), goldens 04 and 09 (tenantsecrets and
// the access levels). There is no golden for MariaDB, so the lesson shows
// manifests and names from the chart, not command output.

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
    concepts: ['cozy.mariadb'],
  },
  {
    id: 'cozy.q.c1-m4-secret-cmd',
    kind: 'fill-command',
    prompt: bi('Программе расчёта счетов нужен пароль пользователя `app` базы MariaDB `billing`. Вы работаете с уровнем доступа `admin`. Допишите команду, которая выведет этот пароль в закодированном виде.', 'The invoicing program needs the password of the `app` user of the MariaDB database `billing`. You work with the `admin` access level. Complete the command so that it prints this password in encoded form.'),
    template: "kubectl get ___ -n tenant-academy mariadb-billing-credentials -o jsonpath='{.data.app}'",
    answers: ['tenantsecret', 'tenantsecrets', 'tenantsecrets.core.cozystack.io', 'tenantsecret.core.cozystack.io'],
    misconceptions: [
      { match: '^\\s*secrets?\\b', why: bi('Читать объекты Secret напрямую не может ни один уровень доступа тенанта, и API ответит отказом Forbidden. Секреты приложений тенант читает через `tenantsecrets`.', 'No tenant access level may read Secret objects directly, and the API returns Forbidden. A tenant reads its applications’ secrets through `tenantsecrets`.') },
      { match: '^\\s*credentials?\\b', why: bi('Объекты Credential и Credentials API есть в 1.8.0 только у Postgres. MariaDB кладёт пароли в Secret `mariadb-billing-credentials`.', 'Credential objects and the Credentials API exist in 1.8.0 only for Postgres. MariaDB puts its passwords into the `mariadb-billing-credentials` Secret.') },
    ],
    explain: bi('Ответ придёт в кодировке base64, поэтому к команде дописывают `| base64 -d`. В том же Secret лежат пароли всех пользователей из `spec.users` и пароль `root`.', 'The response comes base64-encoded, so you add `| base64 -d` to the command. The same Secret holds the passwords of all the users in `spec.users` and the `root` password.'),
    concepts: ['cozy.app-credentials-secret'],
  },
  mcq(
    'cozy.q.c1-m4-primary',
    bi('Программа расчёта счетов пишет в базу MariaDB `billing` из двух экземпляров. Какой адрес указать ей в настройках, чтобы запись всегда попадала на экземпляр, который её принимает?', 'The invoicing program writes to the MariaDB database `billing` with two instances. Which address should its settings name so that writes always reach the instance that accepts them?'),
    options(
      ['mariadb-billing-primary.tenant-academy', bi('Этот Service всегда ведёт к основному экземпляру, а оператор переводит его на новый основной экземпляр, если сменился прежний.', 'This Service always points to the primary, and the operator moves it to the new primary when the old one is replaced.')],
      ['mariadb-billing.tenant-academy', bi('Этот Service ведёт ко всем экземплярам, и часть запросов на запись попадёт на реплику, которая запись не принимает.', 'This Service points to all the instances, and some writes will reach the replica, which does not accept writes.')],
      ['mariadb-billing-secondary.tenant-academy', bi('Этот Service ведёт к репликам: через него читают, чтобы снять нагрузку с основного экземпляра.', 'This Service points to the replicas: it is used for reads, to take load off the primary.')],
      ['billing.tenant-academy', bi('Объекты в Kubernetes называются по имени HelmRelease, то есть с приставкой `mariadb-`. Service с именем `billing` нет.', 'The Kubernetes objects are named after the HelmRelease, that is, with the prefix `mariadb-`. There is no Service named `billing`.')],
    ),
    ['cozy.mariadb'],
  ),
  mcq(
    'cozy.q.c1-m4-mongo',
    bi('Сервису каталога товаров заказали MongoDB `catalog`. Разработчик просит одну строку подключения, которую можно вставить в настройки сервиса целиком. Где её взять?', 'A MongoDB `catalog` was ordered for the product catalog service. A developer asks for one connection string that can go into the service’s settings as it is. Where do you get it?'),
    options(
      [bi('ключ `uri` секрета `mongodb-catalog-credentials`, прочитанного через `tenantsecrets`', 'the `uri` key of the `mongodb-catalog-credentials` secret, read through `tenantsecrets`'), bi('Чарт MongoDB кладёт готовую строку подключения в ключ `uri` того же секрета, где лежат имя и пароль администратора базы.', 'The MongoDB chart puts a ready-made connection string into the `uri` key of the same secret that holds the database administrator’s name and password.')],
      [bi('запросом `mint` к объекту Credential базы `catalog`', 'with a `mint` request to the Credential object of `catalog`'), bi('Объекты Credential и запрос `mint` есть в 1.8.0 только у Postgres.', 'Credential objects and the `mint` request exist in 1.8.0 only for Postgres.')],
      [bi('из объекта Secret `mongodb-catalog-credentials` командой `kubectl get secret`', 'from the `mongodb-catalog-credentials` Secret with `kubectl get secret`'), bi('Читать объекты Secret напрямую не может ни один уровень доступа тенанта, поэтому секреты приложений читают через `tenantsecrets`.', 'No tenant access level may read Secret objects directly, so application secrets are read through `tenantsecrets`.')],
    ),
    ['cozy.app-credentials-secret'],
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

export const whichDatabase: Lesson = {
  id: 'cozystack-app-teams.which-database',
  block: BLOCK,
  title: bi('Какая база для какой задачи', 'Which database for which job'),
  summary: bi(
    'Кроме Postgres, в каталоге Cozystack есть MariaDB, ClickHouse и MongoDB. Урок показывает, какую задачу закрывает каждая из них и что строит её оператор, а на примере MariaDB — какой адрес дать программе, которая пишет, и где лежат пароли пользователей. ClickHouse подробно разбирает урок после лабораторной о MariaDB.',
    'Besides Postgres, the Cozystack catalog has MariaDB, ClickHouse and MongoDB. The lesson shows which job each of them does and what its operator builds, and, using MariaDB as the example, which address to give a program that writes and where the users’ passwords are. ClickHouse is covered in detail by the lesson after the MariaDB lab.',
  ),
  introduces: ['cozy.mariadb', 'cozy.app-credentials-secret'],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.application', 'cozy.catalog', 'cozy.cloudnative-pg', 'cozy.app-conditions', 'k8s.secret', 'k8s.service', 'k8s.pod', 'k8s.operator'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.mariadb, S.clickhouse, S.mongodb, S.mariadbChart, S.mongodbChart, S.appDefs]),
  sections: [
    text(
      'hook',
      'Сами заказы команда «Заказы» хранит в базе Postgres `orders`, и теперь к команде пришли ещё две задачи. Старая программа расчёта счетов написана под MySQL и с Postgres не работает. Отдел аналитики хочет каждое утро видеть, сколько заказов пришло по часам и регионам, а такие запросы перебирают миллионы событий и, если запускать их на базе заказов, замедляют приём самих заказов. Этот урок поможет выбрать базу под каждую задачу, а на примере MariaDB покажет, какой адрес дать программе и где у базы пароли. После урока вы закажете MariaDB в лабораторной, а ClickHouse для аналитики разберёт урок после неё.',
      'The Orders team keeps the orders themselves in the Postgres database `orders`, and now two more jobs have come to the team. The old invoicing program is written for MySQL and cannot work with Postgres. The analytics department wants to see every morning how many orders came in by hour and region, and such queries go through millions of events and, when run on the orders database, slow down order processing. This lesson helps you choose a database for each job and, using MariaDB as the example, shows which address to give a program and where the database keeps its passwords. After the lesson you will order MariaDB in a lab, and the lesson after it covers ClickHouse for analytics.',
      'hook',
    ),
    text(
      'catalog',
      'Любая база из каталога заказывается так же, как Postgres в курсе «Основы Cozystack» ([урок о пути заказа](#/lesson/cozystack-fundamentals.order-path)): команда отправляет объект в API `apps.cozystack.io`, платформа создаёт HelmRelease с именем `<вид>-<имя>`, чарт описывает нужные объекты, а оператор базы создаёт экземпляры, тома и Service. Поэтому имена всех объектов базы MariaDB `billing` начинаются с `mariadb-billing`, а базы ClickHouse `analytics` — с `clickhouse-analytics`. Базы отличаются оператором и тем, что он строит по умолчанию:\n\n<!-- table: cards -->\n| Приложение | Оператор | Что строится по умолчанию | Для какой задачи |\n|---|---|---|---|\n| Postgres | CloudNativePG | два экземпляра: основной и реплика | заказы, платежи и всё, где нужны транзакции |\n| MariaDB | mariadb-operator | два экземпляра с репликацией, каждый на своём узле | программы, написанные под MySQL или MariaDB |\n| ClickHouse | Altinity clickhouse-operator | один шард в двух репликах и три экземпляра ClickHouse Keeper | отчёты по большим журналам событий |\n| MongoDB | Percona Operator for MongoDB | набор реплик (replica set) из трёх экземпляров | документы, у которых набор полей меняется |\n\nКроме этих баз, в каталоге 1.8.0 есть и другие приложения, например OpenSearch, Qdrant, FoundationDB и NATS; их список и параметры описывает [документация Cozystack](https://cozystack.io/docs/v1.8/applications/).',
      'Any database from the catalog is ordered the same way as Postgres in Cozystack Fundamentals ([the lesson on the order path](#/lesson/cozystack-fundamentals.order-path)): the team sends an object to the `apps.cozystack.io` API, the platform creates a HelmRelease named `<kind>-<name>`, the chart describes the objects needed, and the database operator creates the instances, volumes and Services. That is why the names of all the objects of the MariaDB database `billing` start with `mariadb-billing`, and those of the ClickHouse database `analytics` with `clickhouse-analytics`. The databases differ in their operator and in what it builds by default:\n\n<!-- table: cards -->\n| Application | Operator | What it builds by default | For which job |\n|---|---|---|---|\n| Postgres | CloudNativePG | two instances: a primary and a replica | orders, payments and anything that needs transactions |\n| MariaDB | mariadb-operator | two instances with replication, each on its own node | programs written for MySQL or MariaDB |\n| ClickHouse | Altinity clickhouse-operator | one shard in two replicas and three ClickHouse Keeper instances | reports over large event logs |\n| MongoDB | Percona Operator for MongoDB | a replica set of three instances | documents whose set of fields changes |\n\nBesides these databases, the 1.8.0 catalog has other applications too, for example OpenSearch, Qdrant, FoundationDB and NATS; the [Cozystack documentation](https://cozystack.io/docs/v1.8/applications/) lists them with their parameters.',
    ),
    quiz('check-match', 'cozy.q.c1-m4-match'),
    text(
      'mariadb',
      'Программа расчёта счетов будет работать с [[cozy.mariadb|MariaDB]]. В заказе ниже два экземпляра с томами по 5 ГиБ, пользователь `app` и база `invoices`, в которой `app` получает права администратора. Обязательное поле `maxUserConnections` у пользователя ограничивает число его одновременных подключений. Без этого поля cozystack-api примет заказ, но установку не пропустит схема значений чарта, и ошибка появится в условиях приложения. Пользователь, записанный в ролях базы не в список `admin`, а в список `readonly`, получил бы только право читать.\n\n```yaml\n' + MARIADB + '\n```\n\nОператор ставит экземпляры `mariadb-billing-0` и `mariadb-billing-1` на разные узлы и делает основным первый из них. Основной экземпляр принимает запись, а реплика получает его изменения и отвечает только на чтение. Все Service базы создаёт mariadb-operator по объекту MariaDB, который описывает чарт. Для программ их три: `mariadb-billing-primary` всегда ведёт к основному экземпляру, `mariadb-billing-secondary` ведёт к репликам, а `mariadb-billing` — ко всем экземплярам сразу. Четвёртый, `mariadb-billing-internal`, — служебный Service без собственного адреса (headless Service): через него экземпляры находят друг друга, и программам он не нужен. Программе, которая пишет, нужен адрес `-primary`. Если основной экземпляр пропадёт, оператор назначит основным другой и переведёт на него этот Service, а программе останется только переподключиться.',
      'The invoicing program will work with [[cozy.mariadb|MariaDB]]. The order below has two instances with 5 GiB volumes, the `app` user and the `invoices` database, where `app` gets administrator privileges. The user’s `maxUserConnections` field is required: it limits the number of simultaneous connections. Without it cozystack-api accepts the order, but the chart’s values schema stops the install, and the error shows in the application’s conditions. A user listed in the database’s roles under `readonly` instead of `admin` would only get read privileges.\n\n```yaml\n' + MARIADB + '\n```\n\nThe operator places the instances `mariadb-billing-0` and `mariadb-billing-1` on different nodes and makes the first one the primary. The primary takes writes, while the replica receives its changes and answers reads only. mariadb-operator creates all the database’s Services from the MariaDB object the chart describes. Three of them are for programs: `mariadb-billing-primary` always points to the primary, `mariadb-billing-secondary` points to the replicas, and `mariadb-billing` points to all the instances at once. The fourth, `mariadb-billing-internal`, is a headless Service with no address of its own: the instances find each other through it, and programs do not need it. A program that writes needs the `-primary` address. If the primary goes away, the operator makes another instance the primary and moves this Service to it, and the program only has to reconnect.',
    ),
    quiz('check-primary', 'cozy.q.c1-m4-primary'),
    text(
      'secrets',
      'Кроме адреса, программе нужен пароль, и здесь базы каталога расходятся. Postgres в версии 1.8.0 выдаёт пароли через Credentials API, о котором рассказывал модуль 3. Остальные базы кладут пароли в [[cozy.app-credentials-secret|Secret с учётными данными приложения]], а тенант читает такие секреты через `tenantsecrets`, потому что прямой доступ к объектам Secret не даёт ни один уровень доступа тенанта. Читать `tenantsecrets` могут уровень `use` и уровни выше, то есть и администратор тенанта. MariaDB `billing` хранит в Secret `mariadb-billing-credentials` по ключу на каждого пользователя из `spec.users` и ещё ключ `root`. Пароли MariaDB платформа всегда генерирует сама, задать их в заказе нельзя. Пароль достают одной командой и раскодируют из base64:\n\n```\nkubectl get tenantsecret -n tenant-academy mariadb-billing-credentials \\\n  -o jsonpath=\'{.data.app}\' | base64 -d\n```',
      'Besides the address, a program needs a password, and here the catalog databases differ. Postgres in version 1.8.0 issues passwords through the Credentials API, which module 3 covered. The other databases put their passwords into an [[cozy.app-credentials-secret|application credentials Secret]], and the tenant reads such secrets through `tenantsecrets`, because no tenant access level gives direct access to Secret objects. The `use` level and the levels above it may read `tenantsecrets`, so the tenant administrator can too. MariaDB `billing` keeps one key per user from `spec.users` in the `mariadb-billing-credentials` Secret, plus a `root` key. The platform always generates MariaDB passwords itself, and an order cannot set them. You get a password with one command and decode it from base64:\n\n```\nkubectl get tenantsecret -n tenant-academy mariadb-billing-credentials \\\n  -o jsonpath=\'{.data.app}\' | base64 -d\n```',
    ),
    quiz('check-secret', 'cozy.q.c1-m4-secret-cmd'),
    text(
      'mongodb',
      'MongoDB в этом курсе заказывать не придётся, но знать её место в каталоге полезно. Она хранит документы JSON, у которых набор полей может меняться от записи к записи, и разворачивается набором реплик (replica set) из трёх экземпляров: один основной экземпляр и две реплики. Если данные перестают помещаться на эти экземпляры, флаг `sharding: true` делит их на шарды, а запросы распределяют маршрутизаторы `mongos`. Пароли MongoDB тоже лежат в секрете, `mongodb-<имя>-credentials`, и, кроме имени и пароля администратора базы, чарт кладёт туда готовую строку подключения `uri`.',
      'You will not need to order MongoDB in this course, but it helps to know its place in the catalog. It stores JSON documents whose set of fields may change from record to record, and it is deployed as a replica set of three instances: one primary and two replicas. When the data no longer fits on these instances, the `sharding: true` flag splits it into shards, and `mongos` routers distribute the queries. MongoDB passwords are in a secret too, `mongodb-<name>-credentials`, and besides the database administrator’s name and password the chart puts a ready-made connection string `uri` there.',
    ),
    quiz('check-mongo', 'cozy.q.c1-m4-mongo'),
    summary(
      'Все базы каталога заказываются одинаково, а отличаются оператором и топологией. Postgres подходит для транзакций, MariaDB — для программ, написанных под MySQL, ClickHouse — для отчётов по большим журналам событий, MongoDB — для документов без жёсткой схемы. Программа, которая пишет в MariaDB, подключается к `mariadb-<имя>-primary`. В 1.8.0 только Postgres выдаёт пароли через Credentials API, а остальные базы кладут их в Secret `<вид>-<имя>-credentials`, который тенант читает через `tenantsecrets`.',
      'All catalog databases are ordered the same way and differ in their operator and topology. Postgres fits transactions, MariaDB fits programs written for MySQL, ClickHouse fits reports over large event logs, and MongoDB fits documents without a fixed schema. A program that writes to MariaDB connects to `mariadb-<name>-primary`. In 1.8.0 only Postgres issues passwords through the Credentials API, and the other databases put them into the `<kind>-<name>-credentials` Secret, which the tenant reads through `tenantsecrets`.',
    ),
  ],
};
