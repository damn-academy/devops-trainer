// Concepts of module 4 «Другие базы данных»: MariaDB, ClickHouse with its
// shards, replicas and Keeper, and the credentials Secret of an application.
// Checked on Cozystack 1.8.0: packages/apps/{mariadb,clickhouse,mongodb} and
// packages/system/*-rd of the v1.8.0 source.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-app-teams.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M4_CONCEPTS: Concept[] = [
  c('cozy.mariadb', 'which-database', ['MariaDB в Cozystack', 'MariaDB in Cozystack'], [
    'MariaDB — приложение каталога Cozystack с базой, совместимой с MySQL. По объекту MariaDB его разворачивает mariadb-operator: два экземпляра по умолчанию, каждый на своём узле, основной экземпляр принимает запись, а реплика получает изменения по репликации. Service `mariadb-<имя>-primary`, который создаёт оператор, ведёт к основному экземпляру, `-secondary` — к репликам; пароли пользователей платформа генерирует сама и кладёт в Secret `mariadb-<имя>-credentials`.',
    'MariaDB is a Cozystack catalog application with a MySQL-compatible database. mariadb-operator deploys it from a MariaDB object: two instances by default, each on its own node; the primary takes writes and the replica receives the changes through replication. The Service `mariadb-<name>-primary`, which the operator creates, points to the primary and `-secondary` to the replicas; the platform generates the users’ passwords itself and puts them into the Secret `mariadb-<name>-credentials`.',
  ], { en: ['MariaDB'] }),
  c('cozy.clickhouse', 'clickhouse-tables', ['ClickHouse в Cozystack', 'ClickHouse in Cozystack'], [
    'ClickHouse — приложение каталога Cozystack с аналитической базой, которая хранит данные по столбцам и быстро считает по миллионам строк. Его разворачивает Altinity clickhouse-operator по объекту ClickHouseInstallation: `shards` делят данные на части (каждая часть хранится на своём шарде, а запрос по всем частям сразу идёт через таблицу Distributed), `replicas` хранят реплики каждой части, а три экземпляра ClickHouse Keeper согласуют репликацию. Все экземпляры ClickHouse одной базы чарт ставит на разные узлы. Копируются между репликами только таблицы семейства ReplicatedMergeTree.',
    'ClickHouse is a Cozystack catalog application with an analytical database that stores data by columns and counts over millions of rows quickly. Altinity clickhouse-operator deploys it from a ClickHouseInstallation object: `shards` split the data into parts (each part lives on its own shard, and a query over all the parts goes through a Distributed table), `replicas` keep replicas of each part, and three ClickHouse Keeper instances coordinate replication. The chart places all the ClickHouse instances of one database on different nodes. Only tables of the ReplicatedMergeTree family are copied between replicas.',
  ], { en: ['ClickHouse'] }),
  c('cozy.app-credentials-secret', 'which-database', ['Secret с учётными данными приложения', 'application credentials Secret'], [
    'Secret с учётными данными приложения — Secret `<вид>-<имя>-credentials` или похожий, куда чарт приложения каталога кладёт пароли пользователей (у ClickHouse — вместе с паролем служебного пользователя `backup`), например `mariadb-billing-credentials` или `clickhouse-analytics-credentials`. Прочитать Secret напрямую тенант не может; такие секреты он читает через `tenantsecrets`, начиная с уровня доступа `use`. Из приложений каталога 1.8.0 только Postgres выдаёт пароли через Credentials API.',
    'An application credentials Secret is the Secret `<kind>-<name>-credentials`, or one like it, where a catalog application’s chart puts its users’ passwords (for ClickHouse, together with the password of the service user `backup`), for example `mariadb-billing-credentials` or `clickhouse-analytics-credentials`. A tenant cannot read a Secret directly; it reads such secrets through `tenantsecrets`, from the `use` access level up. Of the catalog applications in 1.8.0, only Postgres issues passwords through the Credentials API.',
  ], { ru: ['Secret с учётными данными', 'секрет с паролями'], en: ['credentials Secret'] }),
];
