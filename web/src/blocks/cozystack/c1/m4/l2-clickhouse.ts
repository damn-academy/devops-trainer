// Module 4, lesson «Шарды, реплики и таблицы ClickHouse», split from
// «Какая база для какой задачи» so that each database is explained before its
// lab. ClickHouse for analytics: column storage, shards and replicas, Keeper,
// the chart's required pod anti-affinity over all ClickHouse instances of one
// installation, the users and their credentials Secret (with the chart's
// internal user `backup`), the Service chendpoint-<release> and replicated
// tables. Facts: packages/apps/clickhouse/values.yaml and
// templates/clickhouse.yaml of v1.8.0 (lines 1–31: the users map with `backup`
// added and the Secret; podTemplates.clickhouse-per-host: anti-affinity on
// clickhouse.altinity.com/chi with topologyKey kubernetes.io/hostname; the
// service template `generateName: chendpoint-{chi}`), packages/system/
// clickhouse-rd/cozyrds/clickhouse.yaml (Secrets and Services the tenant
// sees). There is no golden for ClickHouse, so the lesson shows manifests and
// names from the chart, not command output.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, options, quiz, S, src, summary, text } from './shared';

export const CLICKHOUSE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m4-pods',
    bi('Команда заказала ClickHouse `analytics` со значениями `shards: 2` и `replicas: 2`, а настройки ClickHouse Keeper оставила по умолчанию. Сколько подов приложения появится в тенанте, когда оно будет готово?', 'The team ordered the `analytics` ClickHouse with `shards: 2` and `replicas: 2` and left the ClickHouse Keeper settings at their defaults. How many application pods will the tenant have once it is ready?'),
    options(
      [bi('семь подов, то есть четыре экземпляра ClickHouse и три экземпляра Keeper', 'seven pods, that is, four ClickHouse instances and three Keeper instances'), bi('Каждый из двух шардов хранится в двух репликах, это четыре пода ClickHouse, а Keeper по умолчанию работает в трёх экземплярах. Все экземпляры ClickHouse одной базы чарт ставит на разные узлы, поэтому такой базе нужно не меньше четырёх узлов.', 'Each of the two shards is kept in two replicas, which is four ClickHouse pods, and Keeper runs three instances by default. The chart places all the ClickHouse instances of one database on different nodes, so such a database needs at least four nodes.')],
      [bi('четыре пода, по два экземпляра на каждый шард', 'four pods, two instances for each shard'), bi('Экземпляры ClickHouse посчитаны верно, но рядом с ними работают ещё три экземпляра Keeper, которые согласуют репликацию.', 'The ClickHouse instances are counted right, but three Keeper instances run next to them to coordinate replication.')],
      [bi('пять подов, потому что два шарда, две реплики и один Keeper складываются', 'five pods, because the two shards, the two replicas and the one Keeper add up'), bi('Шарды и реплики не складываются: каждый шард хранится в `replicas` репликах, поэтому экземпляров ClickHouse два на два, то есть четыре.', 'Shards and replicas do not add up: each shard is kept in `replicas` replicas, so there are two times two ClickHouse instances, that is, four.')],
    ),
    ['cozy.clickhouse'],
  ),
  mcq(
    'cozy.q.c1-m4-backup-key',
    bi('Команда заказала ClickHouse `analytics` с пользователями `loader` и `analyst`, а в секрете `clickhouse-analytics-credentials` нашла три ключа: `analyst`, `backup` и `loader`. Откуда взялся третий ключ?', 'The team ordered the `analytics` ClickHouse with the users `loader` and `analyst`, and found three keys in the `clickhouse-analytics-credentials` secret: `analyst`, `backup` and `loader`. Where did the third key come from?'),
    options(
      [bi('чарт ClickHouse сам добавляет служебного пользователя `backup` для резервных копий', 'the ClickHouse chart adds the system user `backup` for backups by itself'), bi('Чарт дописывает `backup` в список пользователей заказа, поэтому пароль этого пользователя попадает в тот же секрет.', 'The chart adds `backup` to the order’s list of users, so this user’s password lands in the same secret.')],
      [bi('кто-то из команды дописал пользователя `backup` в заказ', 'someone on the team added the `backup` user to the order'), bi('В заказе по-прежнему два пользователя, а третий ключ появляется в каждом секрете ClickHouse, потому что его добавляет чарт.', 'The order still has two users, and the third key appears in every ClickHouse secret, because the chart adds it.')],
      [bi('это ключ администратора `root`, который чарт заводит так же, как у MariaDB', 'it is the `root` administrator key, which the chart creates as it does for MariaDB'), bi('Ключ `root` есть в секрете MariaDB. У ClickHouse ключ называется `backup`, и это пользователь для резервных копий.', 'The `root` key is in the MariaDB secret. In ClickHouse the key is called `backup`, and it is the user for backups.')],
    ),
    ['cozy.clickhouse', 'cozy.app-credentials-secret'],
  ),
  mcq(
    'cozy.q.c1-m4-merge',
    bi('Аналитик создал в ClickHouse `analytics` из двух реплик таблицу командой `CREATE TABLE events (ts DateTime, region String) ENGINE = MergeTree ORDER BY ts` и вставил в неё строки. Следующий запрос `SELECT count() FROM events` через `chendpoint-clickhouse-analytics` иногда отвечает ошибкой о том, что таблицы нет. Почему так происходит?', 'An analyst created a table in the `analytics` ClickHouse with two replicas using `CREATE TABLE events (ts DateTime, region String) ENGINE = MergeTree ORDER BY ts` and inserted rows into it. The next query `SELECT count() FROM events` through `chendpoint-clickhouse-analytics` sometimes fails with an error saying the table does not exist. Why does this happen?'),
    options(
      [bi('Таблица MergeTree есть только на одной реплике', 'The MergeTree table exists on one replica only'), bi('Service ведёт подключения к обеим репликам, и часть запросов приходит на ту, где таблицы нет. Между репликами копируются только таблицы ReplicatedMergeTree, созданные на всех репликах сразу командой с `ON CLUSTER`.', 'The Service sends connections to both replicas, and some queries reach the one without the table. Only ReplicatedMergeTree tables created on all replicas at once with `ON CLUSTER` are copied between replicas.')],
      [bi('ClickHouse ещё не закончил записывать строки на диск', 'ClickHouse has not finished writing the rows to disk yet'), bi('Незаписанные строки не убирают саму таблицу: ошибка говорит, что на этой реплике таблицы нет вовсе.', 'Unwritten rows do not remove the table itself: the error says that this replica has no such table at all.')],
      [bi('Пользователю аналитика не хватает прав', 'The analyst’s user lacks permissions'), bi('При нехватке прав ClickHouse отвечает другой ошибкой, об отказе в доступе, и отвечает ею на каждый запрос, а не через раз.', 'A missing privilege gives a different error, about access being denied, and on every query rather than on some of them.')],
    ),
    ['cozy.clickhouse'],
  ),
];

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

export const clickhouseTables: Lesson = {
  id: 'cozystack-app-teams.clickhouse-tables',
  block: BLOCK,
  title: bi('Шарды, реплики и таблицы ClickHouse', 'Shards, replicas and tables in ClickHouse'),
  summary: bi(
    'Для отчётов по событиям заказов команда выбрала ClickHouse. Урок показывает, сколько экземпляров строит заказ с шардами и репликами и на скольких узлах они встанут, где лежат пароли пользователей, к какому Service подключаются программы и как создать таблицу, которая хранится во всех репликах.',
    'The team chose ClickHouse for reports over order events. The lesson shows how many instances an order with shards and replicas builds and on how many nodes they run, where the users’ passwords are, which Service programs connect to, and how to create a table that is kept in every replica.',
  ),
  introduces: ['cozy.clickhouse'],
  uses: ['cozy.tenant', 'cozy.application', 'cozy.catalog', 'cozy.app-credentials-secret', 'cozy.mariadb', 'k8s.service', 'k8s.pod', 'k8s.operator'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.clickhouse, S.clickhouseChart, S.altinity, S.appDefs, S.replicatedMergeTree]),
  sections: [
    text(
      'hook',
      'Отдел аналитики хочет каждое утро видеть, сколько заказов пришло по часам и регионам. Такие запросы перебирают миллионы событий, и, если запускать их на базе `orders`, они замедляют приём самих заказов. В уроке о выборе базы команда выбрала для них ClickHouse, а теперь разберётся, как заказать его так, чтобы база продолжала работать при потере экземпляра, где взять пароли и как создать таблицу, которую найдёт каждый запрос. После урока вы закажете эту базу в лабораторной.',
      'The analytics department wants to see every morning how many orders came in by hour and region. Such queries go through millions of events, and when run on the `orders` database they slow down order processing. In the lesson on choosing a database the team chose ClickHouse for them, and now it works out how to order it so that the database keeps working when it loses an instance, where to get the passwords, and how to create a table that every query finds. After the lesson you will order this database in a lab.',
      'hook',
    ),
    text(
      'clickhouse',
      '[[cozy.clickhouse|ClickHouse]] хранит каждый столбец таблицы отдельно, поэтому запрос, которому нужны два столбца из двадцати, читает с диска только их, и подсчёт по миллионам событий занимает секунды. ClickHouse плохо приспособлен к изменению отдельных строк, поэтому заказы остаются в Postgres, а в ClickHouse попадают события о них. В заказе у ClickHouse два числа, которые легко перепутать. `shards` задаёт, на сколько частей делятся данные, когда они не помещаются на один сервер, а `replicas` — сколько реплик хранится у каждой части. Сам ClickHouse строки по шардам не раскладывает: каждый шард хранит свою локальную таблицу, а чтобы запись распределялась по шардам и запрос собирал ответ со всех, поверх локальных таблиц создают таблицу с движком Distributed. Этот курс работает с базой из одного шарда, где такая таблица не нужна. Один шард в двух репликах даёт два экземпляра ClickHouse, и база продолжит отвечать на запросы, если один из них пропадёт. Рядом оператор запускает три экземпляра ClickHouse Keeper: они согласуют, какие данные уже есть на каждой реплике, и без большинства из них, то есть двух работающих экземпляров Keeper, запись в реплицируемые таблицы останавливается. В заказе ниже два пользователя: `loader` записывает события, а `analyst` с `readonly: true` только читает.\n\n```yaml\n' + CLICKHOUSE + '\n```\n\nЭкземпляры называются `chi-clickhouse-analytics-clickhouse-<шард>-<реплика>-0`. Все экземпляры ClickHouse одной базы чарт ставит на разные узлы, как и экземпляры MariaDB, причём правило касается не только реплик одного шарда, но и всех экземпляров базы. Поэтому база из одного шарда в двух репликах займёт два узла, а база из двух шардов в двух репликах станет готовой только на кластере не меньше чем из четырёх узлов. Если узлов меньше, лишние экземпляры останутся в состоянии Pending.',
      '[[cozy.clickhouse|ClickHouse]] stores each column of a table separately, so a query that needs two columns out of twenty reads only those from disk, and counting over millions of events takes seconds. ClickHouse is poorly suited to changing single rows, so the orders stay in Postgres, and ClickHouse gets the events about them. A ClickHouse order has two numbers that are easy to confuse. `shards` sets how many parts the data is split into when it does not fit on one server, and `replicas` sets how many replicas each part has. ClickHouse does not spread rows across shards by itself: each shard keeps its own local table, and for writes to be spread across the shards and for a query to collect the response from all of them, a table with the Distributed engine is created on top of the local tables. This course works with a database of one shard, where no such table is needed. One shard in two replicas gives two ClickHouse instances, and the database keeps responding to queries if one of them goes away. Next to them the operator runs three ClickHouse Keeper instances, which agree on what data each replica already has; without a majority of them, that is, two running Keeper instances, writes to replicated tables stop. The order below has two users: `loader` writes the events, and `analyst` with `readonly: true` only reads.\n\n```yaml\n' + CLICKHOUSE + '\n```\n\nThe instances are named `chi-clickhouse-analytics-clickhouse-<shard>-<replica>-0`. The chart places all the ClickHouse instances of one database on different nodes, as it does with MariaDB instances, and the rule covers not only the replicas of one shard but every instance of the database. So a database of one shard in two replicas takes two nodes, and a database of two shards in two replicas becomes ready only on a cluster of at least four nodes. With fewer nodes, the extra instances stay Pending.',
    ),
    quiz('check-pods', 'cozy.q.c1-m4-pods'),
    text(
      'secret',
      'Пароли пользователей ClickHouse лежат в [[cozy.app-credentials-secret|Secret с учётными данными приложения]] `clickhouse-analytics-credentials`, и читают его через `tenantsecrets`, как секрет MariaDB. В отличие от MariaDB, пароль пользователя ClickHouse можно задать в заказе полем `password`, но такой пароль хранится открытым текстом в самом заказе: его прочитает каждый, кто видит приложения тенанта, начиная с уровня `view`, и он попадёт в git вместе с манифестом. Поэтому поле оставляют пустым, и чарт генерирует пароль сам. Кроме ваших пользователей, в секрете есть служебный пользователь `backup`, которого чарт добавляет в каждую базу ClickHouse для резервных копий. Пароль `loader` достают так:\n\n```\nkubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials \\\n  -o jsonpath=\'{.data.loader}\' | base64 -d\n```',
      'The ClickHouse users’ passwords are in the [[cozy.app-credentials-secret|application credentials Secret]] `clickhouse-analytics-credentials`, and you read it through `tenantsecrets`, as with the MariaDB secret. Unlike MariaDB, an order can set a ClickHouse user’s password in the `password` field, but such a password is stored in plain text in the order itself: anyone who can see the tenant’s applications, from the `view` level up, can read it, and it goes into git together with the manifest. So the field is left empty, and the chart generates the password itself. Besides your users, the secret holds the system user `backup`, which the chart adds to every ClickHouse database for backups. You get the password of `loader` like this:\n\n```\nkubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials \\\n  -o jsonpath=\'{.data.loader}\' | base64 -d\n```',
    ),
    quiz('check-secret', 'cozy.q.c1-m4-backup-key'),
    text(
      'tables',
      'Программы подключаются к Service `chendpoint-clickhouse-analytics`, который называет так чарт ClickHouse в Cozystack: порт 8123 принимает запросы по HTTP, порт 9000 — родной протокол `clickhouse-client`. Этот Service ведёт ко всем экземплярам базы и распределяет между ними подключения: каждое новое подключение, а по HTTP почти каждый запрос, может попасть на любую реплику. Поэтому таблицу, которая должна храниться в обеих репликах, создают сразу на всех репликах словами `ON CLUSTER clickhouse` (так называется кластер в чарте) и с движком ReplicatedMergeTree:\n\n```sql\n' + REPLICATED + '\n```\n\nТаблица с обычным движком MergeTree появится только на той реплике, куда попал запрос, и следующий запрос может прийти на другую реплику, где такой таблицы нет. В базе из двух шардов тот же Service привёл бы запрос к локальной таблице только на один шард, и ответ содержал бы часть данных; поэтому там запросы отправляют в таблицу Distributed.',
      'Programs connect to the `chendpoint-clickhouse-analytics` Service, the name the Cozystack ClickHouse chart gives it: port 8123 takes queries over HTTP, and port 9000 speaks the native protocol of `clickhouse-client`. This Service points to all the instances of the database and spreads connections among them: each new connection, and over HTTP almost every query, may reach any replica. So a table that must be kept in both replicas is created on all the replicas at once with the words `ON CLUSTER clickhouse` (that is the cluster’s name in the chart) and with the ReplicatedMergeTree engine:\n\n```sql\n' + REPLICATED + '\n```\n\nA table with the plain MergeTree engine appears only on the replica the query reached, and the next query may arrive at the other replica, which has no such table. In a database of two shards the same Service would bring a query on a local table to one shard only, and the answer would hold part of the data; so there queries go to a Distributed table.',
    ),
    quiz('check-tables', 'cozy.q.c1-m4-merge'),
    text(
      'order-limits',
      'Заказ ClickHouse задаёт число шардов и реплик, размер экземпляров и томов, версию, пользователей с признаком `readonly`, Keeper и резервные копии. Остальные возможности объекта ClickHouseInstallation оператора Altinity через заказ недоступны: свои настройки сервера в разделе `settings`, профили пользователей и шаблоны подов чарт пишет сам. Если команде нужна такая настройка, она просит об этом администраторов платформы.',
      'An order of ClickHouse sets the number of shards and replicas, the size of the instances and volumes, the version, users with the `readonly` flag, Keeper and backups. Everything else the ClickHouseInstallation object of the Altinity operator can do is out of the order’s reach: the chart writes the server settings in the `settings` section, the user profiles and the pod templates itself. A team that needs such a setting asks the platform administrators for it.',
    ),
    summary(
      'ClickHouse хранит каждый шард в `replicas` репликах, а три экземпляра Keeper согласуют репликацию; запрос по нескольким шардам сразу идёт через таблицу Distributed. Все экземпляры ClickHouse одной базы чарт ставит на разные узлы, поэтому узлов нужно не меньше, чем шардов, умноженных на реплики. Пароли пользователей лежат в секрете `clickhouse-<имя>-credentials` вместе с паролем служебного пользователя `backup`, и тенант читает их через `tenantsecrets`. Программы подключаются к `chendpoint-clickhouse-<имя>`, а таблицы, которые должны храниться во всех репликах, создают с `ON CLUSTER` и движком ReplicatedMergeTree.',
      'ClickHouse keeps each shard in `replicas` replicas, and three Keeper instances coordinate replication; a query over several shards at once goes through a Distributed table. The chart places all the ClickHouse instances of one database on different nodes, so you need at least as many nodes as shards times replicas. The users’ passwords are in the `clickhouse-<name>-credentials` secret together with the password of the system user `backup`, and the tenant reads them through `tenantsecrets`. Programs connect to `chendpoint-clickhouse-<name>`, and tables that must be kept in every replica are created with `ON CLUSTER` and the ReplicatedMergeTree engine.',
    ),
  ],
};
