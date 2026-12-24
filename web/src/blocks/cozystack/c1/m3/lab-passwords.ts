// Module 3, the lab lesson «Пароли команды» (lab c1.team-passwords, steps
// in ../labs/team-passwords.ts): the learner mints a password
// for web and signs in with it, sees report refused a write, revokes web and
// sees the old password refused, mints a new one and signs in again, adds the
// user batch and sees its Credential appear, removes it and sees the
// Credential go. Outputs after the lab: transcript 04 (credentials list, mint,
// revoke) and the PostgreSQL messages for a failed password and a missing
// privilege; the event text is pkg/registry/core/credential/event.go.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, S, src, text } from './shared';

const REFUSALS = `orders=> INSERT INTO orders (item) VALUES ('test');
ERROR:  permission denied for table orders

$ psql -h postgres-orders-rw.tenant-academy -U web orders
psql: error: connection to server at "postgres-orders-rw.tenant-academy" (10.96.165.172), port 5432 failed: FATAL:  password authentication failed for user "web"`;

const LIST = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN      AGE
postgres-orders.batch    Postgres/orders   batch    NotIssued   12s
postgres-orders.report   Postgres/orders   report   NotIssued   41m
postgres-orders.web      Postgres/orders   web      Minted      41m`;

export const labTeamPasswords: Lesson = {
  id: `${BLOCK}.lab-team-passwords`,
  block: BLOCK,
  title: bi('Лабораторная работа «Пароли команды»', 'Lab: the team’s passwords'),
  summary: bi(
    'Вы выдаёте пароль пользователю `web` и входите с ним в базу `orders`, убеждаетесь, что `report` не может писать, отзываете пароль `web` и видите отказ при входе со старым паролем, выдаёте новый и входите снова, затем без простоя переводите работу на второго пользователя `web2` и отзываете пароль `web`, а потом добавляете в манифест пользователя `batch` и убираете его, следя за его объектом Credential.',
    'You mint a password for the `web` user and sign in to the `orders` database with it, make sure that `report` cannot write, revoke the password of `web` and see the old password rejected, mint a new one and sign in again, then move the work to a second user `web2` without downtime and revoke the password of `web`, and then add the `batch` user to the manifest and remove it, watching its Credential object.',
  ),
  introduces: [],
  uses: ['cozy.pg-users', 'cozy.credential', 'cozy.access-level', 'cozy.application', 'k8s.events'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.credentials, S.credentialsRest, S.postgresDb, S.postgresInit, S.pgPrivileges]),
  sections: [
    text(
      'why',
      'Скоро сервис заказов начнёт принимать заказы покупателей, и к этому дню у команды должны быть готовы пароли: для сервиса, для отчётов и для разовых заданий. Важнее всего научиться действовать быстро, когда пароль стал известен посторонним, например попал в журнал сборки или в общий чат: отозвать его, выдать новый и убедиться, что старый больше не подходит. Эта лабораторная проводит вас по всему этому пути на базе `orders`.',
      'Soon the order service will start working for real, and by that day the team needs its passwords ready: for the service, for reports and for one-off jobs. Most important is learning to act fast when a password leaks, for example into a build log or a shared chat: revoke it, issue a new one and make sure the old one no longer works. This lab takes you along that whole path on the `orders` database.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy. В тенанте работает приложение Postgres `orders` с пользователями `web` и `report`. Его база данных тоже называется `orders`, `web` распоряжается в ней всем, а `report` только читает, и в базе уже есть таблица заказов. Вы выдадите пароль пользователю `web`, войдёте с ним в базу клиентом `psql` и добавите заказ. Затем войдёте в базу как `report` и попробуете сделать то же самое. После этого отзовёте пароль `web`, попробуете войти со старым паролем, выдадите новый и войдёте снова. Потом смените пароль без простоя: добавите в манифест пользователя `web2` с теми же правами, что у `web`, выдадите ему пароль, запишете заказ от его имени и только после этого отзовёте пароль `web`. В конце допишете в заготовку манифеста пользователя `batch` для ночной выгрузки, найдёте его объект Credential, а потом уберёте пользователя и проверите, что объект исчез.',
      'In this lab you work as the administrator of the academy tenant. The tenant runs the Postgres application `orders` with the users `web` and `report`. Its database is also called `orders`, `web` controls everything in it while `report` only reads, and the database already holds a table of orders. You will mint a password for the `web` user, sign in to the database with the `psql` client and add an order. Then you will sign in as `report` and try to do the same. After that you will revoke the password of `web`, try to sign in with the old password, mint a new one and sign in again. Then you will change the password without downtime: add the `web2` user with the same permissions as `web` to the manifest, mint its password, write an order as it, and only then revoke the password of `web`. Finally, you will add the `batch` user for the nightly export to a draft manifest, find its Credential object, then remove the user and check that the object is gone.',
    ),
    lab('c1.team-passwords'),
    ...after(
      text(
        'saw',
        'Два отказа в лабораторной пришли из разных мест, и их легко различить по тексту. Пользователь `report` вошёл в базу без ошибки, а отказ получил уже на операции: роль `orders_readonly` может читать таблицы, но не писать в них. Старый пароль `web` после отзыва не пустил в базу вовсе, и PostgreSQL ответил на входе:',
        'The two rejections in the lab came from different places, and the text tells them apart. The `report` user signed in to the database with no error and was rejected only at the operation: the `orders_readonly` role may read tables but not write to them. The old password of `web` did not let anyone into the database after the revoke, and PostgreSQL responded at login:',
        'review',
      ),
      figure('saw-refusals', REFUSALS),
      text(
        'saw-history',
        'Каждая выдача пароля и каждый отзыв записаны дважды: в поле `status.history` объекта `postgres-orders.web` и в событиях приложения `orders` с причинами `CredentialIssued` и `CredentialRevoked`. История в объекте хранит десять последних операций, начиная с самой свежей, а события Kubernetes хранит около часа. Если пароль когда-нибудь станет известен посторонним, по этим записям видно, кто и когда недавно выдавал пароли этому пользователю, а более старые операции администратор платформы найдёт в журнале аудита API-сервера.',
        'Each of your mints and revokes is recorded twice: in the `status.history` field of the `postgres-orders.web` object and in the events of the `orders` application with the reasons `CredentialIssued` and `CredentialRevoked`. The object’s history keeps the last ten operations, newest first, and Kubernetes keeps events for about an hour. If a password ever leaks, these records show who issued passwords to this user recently and when, and the platform administrator finds older operations in the API server’s audit log.',
        'review',
      ),
      text(
        'saw-batch',
        'Пользователь `batch` получил свой объект Credential, как только HelmRelease применил правку манифеста, и в состоянии `NotIssued`: роль в базе уже была, а войти в базу с этой ролью не мог никто. Список учётных данных в этот момент выглядел так:',
        'The `batch` user got its Credential object as soon as the HelmRelease applied the manifest change, in the state `NotIssued`: the role already existed in the database, but nobody could sign in with it. The list of credentials at that moment looked like this:',
        'review',
      ),
      figure('saw-list', LIST),
      text(
        'saw-remove',
        'Когда вы убрали `batch` из манифеста, исчез и объект Credential, а задание инициализации удалило роль из базы. Поэтому пароль, выданный такому пользователю, больше нигде не подходит, а таблицы, которыми он владел, переходят служебной роли `cozystack:orphaned`, и данные в них сохраняются. В следующем уроке пароль `web` понадобится уже не вам, а сервису, и вы увидите, как передать его так, чтобы сервис не остановился при смене.',
        'When you removed `batch` from the manifest, the Credential object disappeared too, and the init job dropped the role from the database. So a password minted for such a user no longer works anywhere, while the tables it owned pass to the service role `cozystack:orphaned`, and the data in them stays. In the next lesson the password of `web` is needed not by you but by the service, and you will see how to hand it over so that the service does not stop when the password changes.',
        'review',
      ),
    ),
  ],
};
