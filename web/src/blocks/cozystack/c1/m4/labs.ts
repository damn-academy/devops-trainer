// Module 4, the lab lessons: «MariaDB для старой программы» (lab
// c1.mariadb-billing) and «ClickHouse для аналитики» (lab
// c1.clickhouse-analytics), both as the administrator of tenant academy. The
// labs themselves are ../labs/mariadb-billing.ts and
// ../labs/clickhouse-analytics.ts. Names of
// objects come from the charts (packages/apps/{mariadb,clickhouse}) and their
// ApplicationDefinitions; there is no golden transcript for these apps, so
// the «what you saw» blocks describe the result in words.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from './shared';

export const labMariadb: Lesson = {
  id: 'cozystack-app-teams.lab-mariadb',
  block: BLOCK,
  title: bi('Лабораторная работа «MariaDB для старой программы»', 'Lab: MariaDB for the old program'),
  summary: bi(
    'От имени администратора тенанта academy вы дописываете заказ MariaDB `billing` с пользователем `app` и базой `invoices`, находите основной экземпляр и Service, через который пишут, достаёте пароль через `tenantsecrets`, подключаетесь клиентом `mysql` и создаёте таблицу счетов со строкой.',
    'As the administrator of the academy tenant you finish the order of MariaDB `billing` with the `app` user and the `invoices` database, find the primary and the Service used for writes, get the password through `tenantsecrets`, connect with the `mysql` client and create an invoices table with a row.',
  ),
  introduces: [],
  uses: ['cozy.mariadb', 'cozy.app-credentials-secret', 'cozy.application', 'cozy.app-conditions', 'cozy.access-level', 'k8s.service', 'k8s.pod'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: VERIFIED,
  sources: src([S.mariadb, S.mariadbChart, S.mariadbOperator]),
  sections: [
    text(
      'why',
      'Программу расчёта счетов команда «Заказы» получила вместе с её базой на MySQL, и переписывать программу под Postgres никто не будет. Платформа даёт MariaDB, с которой такие программы работают без изменений, поэтому задача команды сводится к тому, чтобы заказать базу и передать программе три вещи: адрес, имя пользователя и пароль. В этой лабораторной вы сделаете всё это сами и проверите, что запись попадает на основной экземпляр.',
      'The Orders team got the invoicing program together with its MySQL database, and no one is going to rewrite the program for Postgres. The platform offers MariaDB, which such programs work with unchanged, so the team’s job comes down to ordering the database and giving the program three things: the address, the user name and the password. In this lab you will do all of this yourself and check that writes reach the primary.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете от имени `erin@example.org`, администратора тенанта academy. В домашней папке лежит заготовка заказа MariaDB `billing`: вы впишете в неё два экземпляра, том, пользователя `app` с ограничением подключений и базу `invoices`, где `app` получает права администратора, и отправите заказ командой `kubectl apply`. Когда приложение станет готовым, вы найдёте его поды на разных узлах и три Service, достанете пароль `app` из секрета `mariadb-billing-credentials` через `tenantsecrets` и подключитесь клиентом `mysql` к тому Service, который ведёт к основному экземпляру. Запрос `SELECT @@hostname` покажет, какой экземпляр сейчас основной. В последней части вы без подсказки создадите таблицу счетов и добавите в неё строку. Шаги и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'In this lab you work as `erin@example.org`, the administrator of the academy tenant. Your home directory has a draft order of MariaDB `billing`: you will fill in two instances, a volume, the `app` user with a connection limit and the `invoices` database, where `app` gets administrator permissions, and send the order with `kubectl apply`. Once the application is ready, you will find its pods on different nodes and its three Services, get the password of `app` from the `mariadb-billing-credentials` secret through `tenantsecrets`, and connect with the `mysql` client to the Service that points to the primary. The query `SELECT @@hostname` will show which instance is the primary now. In the last part you will create an invoices table and add a row to it without hints. The steps and the goals, which are checked automatically, are in the lab panel on the left.',
    ),
    lab('c1.mariadb-billing'),
    ...after(
      text(
        'saw',
        'Заказ MariaDB прошёл тот же путь, что заказ Postgres: объект приложения, HelmRelease `mariadb-billing`, объект MariaDB оператора и экземпляры `mariadb-billing-0` и `mariadb-billing-1`. Оператор поставил их на разные узлы, потому что чарт запрещает двум экземплярам одной базы стоять на одном узле. Поэтому базе из трёх экземпляров нужны три узла, а на кластере из двух узлов третий экземпляр так и останется в состоянии Pending.',
        'The MariaDB order took the same path as the Postgres order: the application object, the `mariadb-billing` HelmRelease, the operator’s MariaDB object and the instances `mariadb-billing-0` and `mariadb-billing-1`. The operator placed them on different nodes, because the chart forbids two instances of one database to run on the same node. So a database with three instances needs three nodes, and on a two-node cluster the third instance stays Pending.',
        'review',
      ),
      text(
        'saw-primary',
        'Запрос `SELECT @@hostname` через `mariadb-billing-primary` ответил именем основного экземпляра. Оператор записывает тот же экземпляр в статус объекта MariaDB, но тенанту этот объект не виден, поэтому проще спросить саму базу. Пароль `app` вы взяли из `tenantsecrets`, а не из Credentials API: в 1.8.0 этот API есть только у Postgres. Если пользователя удалить из `spec.users`, его ключ пропадёт из секрета при следующем обновлении приложения.',
        'The query `SELECT @@hostname` through `mariadb-billing-primary` responded with the primary’s name. The operator records the same instance in the status of the MariaDB object, but this object is not visible to the tenant, so it is easier to ask the database itself. You took the password of `app` from `tenantsecrets`, not from the Credentials API: in 1.8.0 only Postgres has that API. If a user is removed from `spec.users`, their key disappears from the secret on the next update of the application.',
        'review',
      ),
    ),
  ],
};

export const labClickhouse: Lesson = {
  id: 'cozystack-app-teams.lab-clickhouse',
  block: BLOCK,
  title: bi('Лабораторная работа «ClickHouse для аналитики»', 'Lab: ClickHouse for analytics'),
  summary: bi(
    'От имени администратора тенанта academy вы заказываете ClickHouse `analytics` с одним шардом в двух репликах и двумя пользователями, создаёте реплицируемую таблицу событий заказов, вставляете строки, считаете их запросом `count()` и добавляете третью реплику.',
    'As the administrator of the academy tenant you order the `analytics` ClickHouse with one shard in two replicas and two users, create a replicated table of order events, insert rows, count them with a `count()` query and add a third replica.',
  ),
  introduces: [],
  uses: ['cozy.clickhouse', 'cozy.app-credentials-secret', 'cozy.application', 'cozy.app-conditions', 'k8s.service', 'k8s.pod'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.clickhouse, S.clickhouseChart, S.altinity, S.replicatedMergeTree]),
  sections: [
    text(
      'why',
      'Отделу аналитики нужны отчёты по событиям заказов, и запускать их на базе `orders` команда больше не хочет: каждый такой отчёт замедлял приём заказов. Отдельная база ClickHouse считает события быстро и не мешает Postgres, а две реплики данных позволяют базе отвечать на запросы и при потере одного экземпляра. В этой лабораторной вы закажете такую базу, загрузите в неё события и увидите, как добавленная реплика получает уже записанные данные.',
      'The analytics department needs reports over order events, and the team no longer wants to run them on the `orders` database: every such report slowed down order processing. A separate ClickHouse database counts events quickly and does not get in Postgres’s way, and two replicas of the data let it keep responding to queries when it loses one instance. In this lab you will order such a database, load events into it and see how an added replica receives the data already written.',
      'hook',
    ),
    text(
      'what',
      'В этой лабораторной вы работаете от имени `erin@example.org`, администратора тенанта academy. В домашней папке лежит заготовка заказа ClickHouse `analytics`: вы впишете в неё один шард, две реплики, пользователя `loader`, который записывает события, и пользователя `analyst`, который только читает, и отправите заказ. Пока база разворачивается, вы найдёте два экземпляра ClickHouse и три экземпляра ClickHouse Keeper. Потом вы достанете пароль `loader` из секрета `clickhouse-analytics-credentials`, подключитесь клиентом `clickhouse-client` к Service `chendpoint-clickhouse-analytics`, создадите таблицу событий с `ON CLUSTER` и движком ReplicatedMergeTree, вставите строки и посчитаете их. В последней части вы без подсказки увеличите число реплик до трёх и проверите, что новая реплика отвечает тем же числом строк. Шаги и цели ждут вас в панели лабораторной слева.',
      'In this lab you work as `erin@example.org`, the administrator of the academy tenant. Your home directory has a draft order of ClickHouse `analytics`: you will fill in one shard, two replicas, the `loader` user, who writes the events, and the `analyst` user, who only reads, and send the order. While the database is being deployed, you will find two ClickHouse instances and three ClickHouse Keeper instances. Then you will get the password of `loader` from the `clickhouse-analytics-credentials` secret, connect with the `clickhouse-client` client to the `chendpoint-clickhouse-analytics` Service, create an events table with `ON CLUSTER` and the ReplicatedMergeTree engine, insert rows and count them. In the last part you will raise the number of replicas to three without hints and check that the new replica responds with the same number of rows. The steps and the goals are in the lab panel on the left.',
    ),
    lab('c1.clickhouse-analytics'),
    ...after(
      text(
        'saw',
        'Чарт превратил два числа заказа в объект ClickHouseInstallation с одним шардом и двумя репликами, а оператор Altinity создал по поду на каждую реплику шарда и отдельно три пода Keeper. Таблица, созданная с `ON CLUSTER clickhouse`, появилась на обеих репликах сразу, и строки, вставленные через одну из них, Keeper помог скопировать на другую. Поэтому `count()` на каждой из реплик давал одно и то же число.',
        'The chart turned the two numbers of the order into a ClickHouseInstallation object with one shard and two replicas, and the Altinity operator created one pod for each replica of the shard and, separately, three Keeper pods. The table created with `ON CLUSTER clickhouse` appeared on both replicas at once, and Keeper helped copy the rows inserted through one replica to the other. That is why `count()` gave the same number on each of the replicas.',
        'review',
      ),
      text(
        'saw-scale',
        'Когда вы изменили `replicas` в заказе, платформа обновила HelmRelease, чарт записал новое число реплик в ClickHouseInstallation, а оператор добавил третий под и создал на нём реплицируемые таблицы. Третий под встал на третий узел, потому что чарт не пускает два экземпляра ClickHouse одной базы на один узел, и на кластере из двух узлов он остался бы в состоянии Pending. Новая реплика скачала уже записанные данные с соседних реплик, поэтому ответила тем же числом строк. Сам объект ClickHouseInstallation администратору тенанта не виден, команда `kubectl get clickhouseinstallations` получит отказ Forbidden. Что изменение дошло до оператора, команда видит своими правами: условия приложения в `kubectl get clickhouses.apps.cozystack.io -n tenant-academy analytics` снова True, третий под `chi-clickhouse-analytics-clickhouse-0-2-0` работает, а запрос `SELECT cluster, replica_num, host_name FROM system.clusters` в клиенте показывает три реплики. Уменьшать число реплик можно так же, а вот число шардов на работающей базе меняют осторожно: данные старых шардов сами не перераспределяются.',
        'When you changed `replicas` in the order, the platform updated the HelmRelease, the chart wrote the new number of replicas into the ClickHouseInstallation, and the operator added a third pod and created the replicated tables on it. The third pod went to a third node, because the chart does not let two ClickHouse instances of one database run on the same node, and on a two-node cluster it would have stayed Pending. The new replica downloaded the data already written from the other replicas, so it responded with the same number of rows. The ClickHouseInstallation object itself is not visible to a tenant administrator: `kubectl get clickhouseinstallations` gets a Forbidden error. The team sees with its own permissions that the change reached the operator: the application’s conditions in `kubectl get clickhouses.apps.cozystack.io -n tenant-academy analytics` are True again, the third pod `chi-clickhouse-analytics-clickhouse-0-2-0` runs, and the query `SELECT cluster, replica_num, host_name FROM system.clusters` in the client shows three replicas. You can lower the number of replicas the same way, but the number of shards on a running database is changed with care: the data of the old shards is not redistributed by itself.',
        'review',
      ),
    ),
  ],
};
