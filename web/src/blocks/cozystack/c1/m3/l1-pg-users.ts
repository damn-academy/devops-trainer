// Module 3, lesson 1 «Пользователи и базы в манифесте». spec.users and
// spec.databases of the Postgres application: each user is a PostgreSQL role
// that may log in (CloudNativePG managed roles, db.yaml), each database gets
// the roles <db>_admin (owner, ALL on schemas, tables, sequences, functions)
// and <db>_readonly (CONNECT, USAGE, SELECT, default SELECT on new tables),
// granted by the init job (init-script.yaml, a post-install and post-upgrade
// hook). A user removed from users is dropped by the next run of that job (its
// objects go to cozystack:orphaned), a database removed from databases is
// dropped with DROP DATABASE … WITH (FORCE). A `password` key is ignored
// (values.yaml), createRole is refused (_accounts.tpl). The manifest follows
// transcript 03 (yaml/postgres-orders.yaml) with the database named orders,
// as in the labs; the inventory is transcript 03's, recorded as cluster admin
// (no tenant level reads helmreleases), and the lesson says so.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, c1Link, figure, mcq, options, quiz, S, src, summary, text } from './shared';

export const PG_USERS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m3-readonly',
    bi('Пользователь `report` состоит в `roles.readonly` базы `orders`. Аналитик подключился к базе как этот пользователь и выполнил `INSERT INTO orders (item) VALUES (\'test\');`. Что ответит PostgreSQL?', 'The `report` user is in `roles.readonly` of the `orders` database. An analyst connected as this user and ran `INSERT INTO orders (item) VALUES (\'test\');`. What will PostgreSQL respond?'),
    options(
      [bi('`ERROR: permission denied for table orders`, и строка не добавится', '`ERROR: permission denied for table orders`, and no row is added'), bi('Роль `orders_readonly` получила только подключение к базе, доступ к схемам и чтение таблиц. Права на запись у неё нет, и PostgreSQL отказывает в самой операции, хотя вход прошёл.', 'The `orders_readonly` role was granted only the privileges to connect to the database, use its schemas and read its tables. It has no write privilege, so PostgreSQL rejects the operation itself, although the login went through.')],
      [bi('Отказ при входе, потому что пользователю только для чтения нельзя подключаться к основному экземпляру', 'A rejected login: a read-only user may not connect to the primary'), bi('Подключение разрешено любому пользователю с паролем, а права проверяются уже на каждой таблице.', 'Any user with a password may connect, and the privileges are checked on each table afterwards.')],
      [bi('`INSERT 0 1`, потому что права в манифесте только подсказывают, как пользоваться базой', '`INSERT 0 1`: the permissions in the manifest are only a hint on how to use the database'), bi('Права из манифеста становятся настоящими правами PostgreSQL: задание инициализации выдаёт их ролям базы.', 'The permissions in the manifest become real PostgreSQL privileges: the init job grants them to the database’s roles.')],
    ),
    ['cozy.pg-users'],
  ),
  mcq(
    'cozy.q.c1-m3-drop-db',
    bi('Команда решила переименовать базу `orders` в `shop` и в манифесте приложения заменила ключ в `spec.databases`. Что случится с данными после применения правки?', 'The team decided to rename the `orders` database to `shop` and replaced the key in `spec.databases` of the application manifest. What happens to the data after the change is applied?'),
    options(
      [bi('Задание инициализации создаст пустую базу `shop` и удалит базу `orders` вместе с данными', 'The init job creates an empty database `shop` and drops the `orders` database with its data'), bi('Чарт сверяет базы в манифесте с теми, что создал сам, и удаляет лишние командой `DROP DATABASE … WITH (FORCE)`. При такой правке база удаляется вместе с данными. Чтобы данные остались, администратор платформы завершает все подключения к базе (`pg_terminate_backend`), иначе PostgreSQL не даст её переименовать, затем переименовывает внутри PostgreSQL саму базу и её роли `orders_admin` и `orders_readonly`, и только потом команда меняет ключ.', 'The chart compares the databases in the manifest with those it created and drops the extra ones with `DROP DATABASE … WITH (FORCE)`. Such a change drops the database together with its data. To keep the data, a platform administrator ends every connection to the database (`pg_terminate_backend`), because PostgreSQL refuses to rename a database in use, then renames the database and its roles `orders_admin` and `orders_readonly` inside PostgreSQL, and only then does the team change the key.')],
      [bi('База `orders` получит новое имя `shop`, данные останутся', 'The `orders` database gets the new name `shop`, and the data stays'), bi('Чарт не знает, что ключ означает прежнюю базу. Для него это новая база и одна лишняя.', 'The chart cannot tell that the key means the old database. To it, this is a new database and an extra one.')],
      [bi('Появится база `shop`, а база `orders` останется как была, со всеми данными, пока её не удалят вручную', 'A `shop` database appears, and the `orders` database stays as it was, with all its data, until someone drops it by hand'), bi('Базы, которые чарт создал сам и которых больше нет в манифесте, он удаляет при следующем обновлении.', 'The chart drops the databases it created itself and that are no longer in the manifest at the next upgrade.')],
    ),
    ['cozy.pg-users'],
  ),
];

const MANIFEST = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  resourcesPreset: t1.micro
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin:
        - web
        readonly:
        - report`;

const INVENTORY_CMD = `$ kubectl describe hr -n tenant-academy postgres-orders | sed -n '/Inventory:/,/Last Attempted/p'
  Inventory:
    Entries:
      Id:                                  tenant-academy_postgres-orders-init-script__Secret
      Id:                                  tenant-academy_postgres-orders_postgresql.cnpg.io_Cluster
      Id:                                  tenant-academy_postgres-orders.report_cozystack.io_CredentialTemplate
      Id:                                  tenant-academy_postgres-orders.web_cozystack.io_CredentialTemplate
      Id:                                  tenant-academy_postgres-orders-ca_internal.cozystack.io_TenantProjection
      Id:                                  tenant-academy_postgres-orders_cozystack.io_WorkloadMonitor`;
const INVENTORY_RU = `# от имени администратора платформы\n${INVENTORY_CMD}`;
const INVENTORY_EN = `# as a platform administrator\n${INVENTORY_CMD}`;

const GRANTS = `ALTER DATABASE "orders" OWNER TO "orders_admin";
GRANT CONNECT ON DATABASE "orders" TO "orders_readonly";
-- for every schema of the database:
GRANT ALL ON ALL TABLES IN SCHEMA public TO "orders_admin";
GRANT USAGE ON SCHEMA public TO "orders_readonly";
GRANT SELECT ON ALL TABLES IN SCHEMA public TO "orders_readonly";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO "orders_readonly";`;

export const pgUsers: Lesson = {
  id: `${BLOCK}.pg-users`,
  block: BLOCK,
  title: bi('Пользователи и базы в манифесте', 'Users and databases in the manifest'),
  summary: bi(
    'Кто может войти в Postgres и что ему там разрешено, команда описывает в манифесте приложения: поле `users` перечисляет пользователей, поле `databases` — базы и то, кто в каждой из них распоряжается всем, а кто только читает. Урок показывает, во что чарт превращает эти поля внутри PostgreSQL и что происходит, когда пользователя или базу из манифеста убирают.',
    'The team describes who may sign in to Postgres and what they may do there in the application manifest: the `users` field lists the users, and the `databases` field lists the databases and who controls everything in each of them and who only reads. The lesson shows what the chart turns these fields into inside PostgreSQL and what happens when a user or a database is removed from the manifest.',
  ),
  introduces: ['cozy.pg-users'],
  uses: ['cozy.application', 'cozy.cloudnative-pg', 'cozy.upgrade-hooks', 'cozy.tenant', 'k8s.helm-release'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.postgres, S.postgresDb, S.postgresInit, S.postgresValues, S.cnpgRoles, S.pgPrivileges]),
  sections: [
    text(
      'hook',
      'Сервис заказов пишет в базу `orders`, а команда аналитики хочет строить по тем же заказам отчёты. Проще всего было бы дать обоим один пароль от базы, но тогда ошибка в запросе отчёта может удалить заказы, а уволившийся аналитик унесёт пароль, которым пишет сервис. Поэтому каждой программе и каждому человеку нужен свой пользователь с тем набором прав, который ему положен. В Cozystack этот набор не настраивают руками в базе, а записывают в манифест приложения, и платформа сама приводит базу в соответствие с ним. После урока вы опишете пользователей и базы в манифесте, предскажете, какие права получит каждый пользователь, и будете знать, какие правки манифеста удаляют данные.',
      'The order service writes to the `orders` database, and the analytics team wants to build reports from the same orders. The simplest way would be to give both one database password, but then a mistake in a report query could delete orders, and an analyst who leaves the company would take away the password the service writes with. So every program and every person needs a user of their own with the privileges they are meant to have. In Cozystack these privileges are not set up by hand inside the database: they are written into the application manifest, and the platform brings the database in line with it. After the lesson you will describe users and databases in the manifest, predict which privileges each user gets and know which manifest changes delete data.',
      'hook',
    ),
    text(
      'manifest',
      'Заказ базы вы уже видели в [уроке «Три двери к одному API»](' + c1Link('three-doors') + ') и в [курсе «Основы Cozystack»](' + c0Link('order-path') + '). Теперь посмотрите на два поля, которые тогда остались без внимания. Поле `users` перечисляет пользователей, и каждый его ключ становится ролью PostgreSQL с правом входа. Поле `databases` перечисляет базы, и у каждой базы в `roles.admin` и `roles.readonly` указано, кто из пользователей распоряжается ею целиком, а кто только читает. Так выглядит манифест базы `orders` команды «Заказы»:',
      'You have already seen a database order in [the lesson “Three doors to one API”](' + c1Link('three-doors') + ') and in [Cozystack Fundamentals](' + c0Link('order-path') + '). Now look at two fields that got no attention then. The field `users` lists the users, and each of its keys becomes a PostgreSQL role that may log in. The field `databases` lists the databases, and for each of them `roles.admin` and `roles.readonly` say which users control it fully and which only read. This is the manifest of the Orders team’s `orders` database:',
    ),
    figure('manifest-yaml', MANIFEST),
    text(
      'roles',
      'Из этих двух полей чарт делает [[cozy.pg-users|пользователей и роли PostgreSQL]]. Каждый пользователь попадает в список ролей, которыми управляет оператор CloudNativePG, и оператор создаёт его в базе с правом входа. Для базы `orders` появляются ещё две роли без права входа. Роль `orders_admin` становится владельцем базы и получает все права на её схемы, таблицы, последовательности и функции, а роль `orders_readonly` может подключаться к базе, видеть схемы и читать таблицы. Пользователь `web` становится членом `orders_admin`, а `report` — членом `orders_readonly`, и права ролей переходят к ним. Права выдаёт задание инициализации, которое Helm запускает после каждой установки и каждого обновления приложения. Вот главные команды этого задания:',
      'From these two fields the chart makes [[cozy.pg-users|PostgreSQL users and roles]]. Every user goes into the list of roles managed by the CloudNativePG operator, and the operator creates it in the database with the privilege to log in. For the `orders` database two more roles appear that may not log in. The `orders_admin` role becomes the owner of the database and gets every privilege on its schemas, tables, sequences and functions, while the `orders_readonly` role may connect to the database, see its schemas and read its tables. The `web` user becomes a member of `orders_admin` and `report` a member of `orders_readonly`, and the roles’ privileges pass to them. The privileges are granted by the init job, which Helm runs after every install and every upgrade of the application. These are the job’s main commands:',
    ),
    figure('grants', GRANTS),
    quiz('check-readonly', 'cozy.q.c1-m3-readonly'),
    text(
      'default-privileges',
      'Права проверяются внутри PostgreSQL на каждой операции, поэтому пользователь только для чтения входит в базу так же, как сервис, а отказ получает только тогда, когда пытается что-то изменить. У этих команд есть особенность, которую стоит запомнить. Задание выдаёт права на те таблицы, которые уже есть в базе в момент его работы, а права по умолчанию в последней команде относятся только к таблицам, которые создаст сам суперпользователь задания. Таблица, которую сервис создал от имени пользователя `web`, принадлежит `web`, и пользователь `report` прочитает её только после следующего запуска задания, то есть после следующего обновления приложения. Не дожидаясь обновления, право может выдать сам владелец таблицы командой `GRANT SELECT ON <таблица> TO orders_readonly`.',
      'The privileges are checked inside PostgreSQL on every operation, so a read-only user signs in to the database just like the service and is rejected only when it tries to change something. These commands have a detail worth remembering. The job grants privileges on the tables that already exist when it runs, and the default privileges of the last command cover only tables the job’s own superuser will create. A table the service created as the `web` user belongs to `web`, and the `report` user can read it only after the next run of the job, that is, after the next upgrade of the application. Without waiting for an upgrade, the table’s owner can grant the privilege itself with `GRANT SELECT ON <table> TO orders_readonly`.',
    ),
    text(
      'what-is-not',
      'Некоторые вещи в манифесте указать нельзя, и об этом лучше знать заранее. Пароля в описании пользователя нет: ключ `password` платформа пропускает и предупреждает об этом при заказе, а пароль, заданный внутри PostgreSQL командой `ALTER ROLE`, оператор возвращает к своему. Пароли выдаёт отдельный API, о нём рассказывает следующий урок. Право создавать роли (`createRole`) чарт тоже не принимает, а из прочих свойств пользователю можно дать только право репликации (`replication`) и право обходить политики защиты строк (`bypassRls`). Что чарт создал для пользователей, видно в списке объектов релиза (inventory) у HelmRelease: рядом с объектом Cluster там лежит по одному объекту CredentialTemplate на каждого пользователя, и о нём тоже пойдёт речь в следующем уроке. Сам HelmRelease пользователю тенанта не виден, поэтому список показан так, как его видит администратор платформы:',
      'Some things cannot be put into the manifest, and it is better to know them in advance. A user’s entry has no password: the platform skips a `password` key and warns about it at the order, and the operator reverts a password set inside PostgreSQL with `ALTER ROLE` to its own. Passwords come from a separate API, the subject of the next lesson. The chart does not accept the attribute that lets a user create roles (`createRole`) either, and of the other attributes a user may get only the replication attribute (`replication`) and the attribute that bypasses row-level security (`bypassRls`). What the chart created for the users shows in the HelmRelease inventory: next to the Cluster object there is one CredentialTemplate object per user, which the next lesson also covers. A tenant user cannot see the HelmRelease itself, so the inventory is shown as a platform administrator sees it:',
    ),
    figure('inventory', INVENTORY_RU, INVENTORY_EN),
    text(
      'removal',
      'Манифест работает в обе стороны: платформа не только добавляет то, что в нём появилось, но и убирает то, что из него исчезло. Если удалить пользователя из `users`, при следующем обновлении задание инициализации удалит его роль из базы, а таблицы, которыми он владел, передаст служебной роли `cozystack:orphaned`, которая не может войти. Если удалить базу из `databases`, задание удалит саму базу командой `DROP DATABASE … WITH (FORCE)`, закрыв все её соединения, и данные пропадут. Поэтому базу нельзя переименовать сменой ключа в манифесте: для чарта это одна новая база и одна лишняя. Чтобы сохранить данные, администратор платформы завершает все подключения к базе (`pg_terminate_backend`), иначе PostgreSQL не даст её переименовать, затем переименовывает внутри PostgreSQL базу и обе её роли, `orders_admin` и `orders_readonly`, и только после этого команда меняет ключ. Если переименовать одну базу, при следующем запуске задания роли со старыми именами окажутся лишними: задание передаст их объекты служебной роли `cozystack:orphaned` и удалит сами роли.',
      'The manifest works both ways: the platform not only adds what appeared in it but also removes what disappeared from it. If you remove a user from `users`, at the next upgrade the init job drops its role from the database and hands the tables it owned to the system role `cozystack:orphaned`, which cannot log in. If you remove a database from `databases`, the job drops the database itself with `DROP DATABASE … WITH (FORCE)`, closing all its connections, and the data is gone. That is why a database cannot be renamed by changing its key in the manifest: to the chart, that is one new database and one extra. To keep the data, a platform administrator ends every connection to the database (`pg_terminate_backend`), because PostgreSQL refuses to rename a database in use, then renames the database and both its roles, `orders_admin` and `orders_readonly`, inside PostgreSQL, and only then does the team change the key. If only the database is renamed, at the next run of the job the roles with the old names become extra: the job hands their objects to the system role `cozystack:orphaned` and drops the roles themselves.',
    ),
    quiz('check-drop', 'cozy.q.c1-m3-drop-db'),
    summary(
      'Пользователи и базы Postgres описываются в манифесте приложения. Каждый ключ `users` становится ролью PostgreSQL с правом входа, каждый ключ `databases` — базой с ролями `<база>_admin` и `<база>_readonly`, а списки `roles.admin` и `roles.readonly` решают, кто в какую роль входит. Права выдаёт задание инициализации после каждой установки и обновления, а пароли в манифест не пишут. Пользователь, убранный из манифеста, удаляется из базы, а убранная база удаляется вместе с данными.',
      'Postgres users and databases are described in the application manifest. Each key of `users` becomes a PostgreSQL role that may log in, each key of `databases` becomes a database with the roles `<database>_admin` and `<database>_readonly`, and the lists `roles.admin` and `roles.readonly` decide who joins which role. The init job grants the privileges after every install and upgrade, and passwords are not written into the manifest. A user removed from the manifest is dropped from the database, and a removed database is dropped together with its data.',
    ),
  ],
};
