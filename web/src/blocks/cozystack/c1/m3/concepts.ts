// Concepts of module 3 «Postgres и учётные данные»: users and databases in a
// Postgres manifest and the roles the chart makes of them, the Credential
// object of the credentials API, the password change without downtime, and
// the three Services of a CloudNativePG cluster. Facts: the postgres chart of
// v1.8.0 (db.yaml, credentials.yaml, init-script.yaml, values.yaml), the
// credentials API (credential_types.go, subresources.go), transcripts 03 and 04.

import type { Concept } from '../../../../core/types';
import { concept as c } from './shared';

export const M3_CONCEPTS: Concept[] = [
  c('cozy.pg-users', 'pg-users', ['пользователи и базы Postgres', 'Postgres users and databases'], [
    'Пользователи и базы Postgres — поля `spec.users` и `spec.databases` приложения Postgres. Каждый ключ `users` становится ролью PostgreSQL с правом входа, каждый ключ `databases` — базой данных. Для базы чарт создаёт роли `<база>_admin`, которая владеет базой и получает все права на её схемы и таблицы, и `<база>_readonly`, которой разрешены подключение и чтение. Пользователи, перечисленные в `roles.admin` и `roles.readonly`, становятся членами этих ролей.',
    'Postgres users and databases are the fields `spec.users` and `spec.databases` of a Postgres application. Each key of `users` becomes a PostgreSQL role that may log in, and each key of `databases` becomes a database. For a database the chart creates the roles `<database>_admin`, which owns the database and gets every privilege on its schemas and tables, and `<database>_readonly`, which may connect and read. The users listed in `roles.admin` and `roles.readonly` become members of these roles.',
  ], { ru: ['пользователей и баз Postgres', 'пользователи и базы'], en: ['users and databases'] }),
  c('cozy.credential', 'credentials-api', ['Credential', 'Credential'], [
    'Credential — объект API `core.cozystack.io`, который платформа заводит на каждого пользователя Postgres и называет `postgres-<приложение>.<пользователь>`. Он хранит не пароль, а его происхождение: `NotIssued` (пароль случайный и никому не показан), `Minted` (пароль выдан один раз тому, кто вызвал `mint`), `Revoked` (пароль отозван) или `Migrated` (пароль перенесён из прежней версии). Подресурс `mint` выдаёт новый пароль, `revoke` отзывает действующий; обе операции доступны уровням `admin` и `super-admin`.',
    'A Credential is an object of the `core.cozystack.io` API that the platform keeps for every Postgres user and names `postgres-<application>.<user>`. It holds where the password came from, not the password itself: `NotIssued` (a random password shown to nobody), `Minted` (a password shown once to whoever called `mint`), `Revoked` (the password was revoked) or `Migrated` (the password was carried over from an earlier version). The `mint` subresource issues a new password and `revoke` withdraws the current one; both are open to the `admin` and `super-admin` access levels.',
  ], { ru: ['Credential', 'объект Credential', 'объекты Credential'], en: ['Credentials', 'Credential object'] }),
  c('cozy.password-rotation', 'password-handover', ['смена пароля без простоя', 'password change without downtime'], [
    'Смена пароля без простоя — порядок действий, при котором сервис ни разу не получает отказ при входе в базу. У пользователя Postgres в Cozystack 1.8.0 один пароль, и новый `mint` сразу заменяет старый, поэтому сервис переводят на второго пользователя с теми же ролями: выдают ему пароль, записывают его в Secret сервиса, перезапускают сервис и только потом отзывают пароль первого пользователя. Чтобы пользователи могли меняться местами, таблицы базы должны принадлежать роли `<база>_admin`, а не одному из них.',
    'A password change without downtime is the order of steps in which the service never gets a login rejected by the database. A Postgres user in Cozystack 1.8.0 has one password, and a new `mint` replaces the old one at once, so the service is moved to a second user with the same roles: a password is minted for it and written into the service’s Secret, the service is restarted, and only then is the first user’s password revoked. For the users to swap places, the database’s tables have to belong to the `<database>_admin` role, not to one of them.',
  ], { ru: ['смены пароля без простоя', 'смену пароля без простоя'], en: ['rotate the password', 'password rotation'] }),
  c('cozy.cnpg-services', 'primary-failure', ['Service -rw, -ro и -r', 'the -rw, -ro and -r Services'], [
    'Service `-rw`, `-ro` и `-r` — три адреса, которые CloudNativePG создаёт для каждой базы. `postgres-<имя>-rw` ведёт только на основной экземпляр и нужен для записи; `postgres-<имя>-ro` ведёт только на реплики; `postgres-<имя>-r` ведёт на любой готовый экземпляр, включая основной. При переключении на реплику CloudNativePG перенаправляет `-rw` на новый основной экземпляр, поэтому менять адрес в настройках сервиса не нужно.',
    'The `-rw`, `-ro` and `-r` Services are the three addresses CloudNativePG creates for every database. `postgres-<name>-rw` points only to the primary and is the one for writes; `postgres-<name>-ro` points only to the replicas; `postgres-<name>-r` points to any ready instance, the primary included. On a failover CloudNativePG points `-rw` at the new primary, so the service’s settings need no new address.',
  ], { ru: ['Service `-rw`', 'Service `-ro`', 'Service `-r`'], en: ['-rw Service', '-ro Service', '-r Service'] }),
];
