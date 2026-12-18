// Module 1, the lab lesson «Свой тенант» (lab c1.own-tenant, steps in
// ../labs/own-tenant.ts): as academy's administrator the learner reads
// the quota and finds the CPU left, is refused a child tenant and a Secret,
// finds the tenant's secrets through tenantsecrets, orders Postgres reports
// larger than the quota, sees the object accepted and its pod refused with
// exceeded quota, and brings the order back within the quota until it is
// Ready. Outputs after the lab: goldens transcripts 04, 08 and 09. The fix
// needs room for the instance and the chart's 1-CPU hook jobs
// (packages/apps/postgres/templates/_postgresjobs.tpl); a pending install
// takes the new values at its next attempt (HelmRelease install timeout 10m,
// goldens/1.8.0/yaml/live/hr-postgres-orders.yaml).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, matrix, S, src, text } from './shared';

const FORBIDDEN = `create apps.cozystack.io/tenants (tenant-academy)                  no     no     no     yes
get secrets (tenant-academy)                                       no     no     no     no
get core.cozystack.io/tenantsecrets (tenant-academy)               no     yes    yes    yes`;

const EVENT = `$ kubectl get postgreses.apps.cozystack.io -n tenant-academy-teama big
NAME   READY     WORKLOADS   AGE     VERSION
big    Unknown   False       9m19s   746fab0ad290

$ kubectl get clusters.postgresql.cnpg.io -n tenant-academy-teama
NAME           AGE     INSTANCES   READY   STATUS               PRIMARY
postgres-big   9m19s   1                   Setting up primary`;

export const labOwnTenant: Lesson = {
  id: `${BLOCK}.lab-own-tenant`,
  block: BLOCK,
  title: bi('Лабораторная работа «Свой тенант»', 'Lab: your own tenant'),
  summary: bi(
    'От имени администратора тенанта academy вы выводите квоту и находите, сколько процессора осталось, получаете отказ при попытке создать дочерний тенант и прочитать Secret, находите секреты тенанта через `tenantsecrets`, заказываете базу больше квоты, находите отказ её пода и возвращаете заказ в квоту.',
    'As the administrator of tenant academy you list the quota and find how much CPU is left, get refused when you try to create a child tenant and read a Secret, find the tenant’s secrets through `tenantsecrets`, order a database larger than the quota, find its pod’s refusal and bring the order back within the quota.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.tenantsecrets', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.application', 'cozy.app-conditions', 'k8s.events', 'k8s.secret'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.roles, S.resources, S.tenantSecretsRest, S.quota]),
  sections: [
    text(
      'why',
      'Прежде чем запускать в тенанте сервис заказов, команде стоит один раз пройти по его границам своими руками: узнать остаток квоты, увидеть, какие команды платформа не пропустит, и найти, где лежат секреты. Тогда первый настоящий отказ не станет загадкой, а заказ, который упёрся в квоту, команда починит сама, не дожидаясь администраторов платформы.',
      'Before running the order service in the tenant, the team should walk its boundaries once by hand: learn what is left of the quota, see which commands the platform will not let through and find where the secrets are. Then the first real refusal will not be a mystery, and an order that hit the quota is something the team fixes itself, without waiting for the platform administrators.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy с уровнем доступа `admin`. В тенанте уже работает база `orders`, а дочернему тенанту teama выдана часть квоты. Вы выведете квоты тенанта и найдёте, сколько процессора по лимитам осталось для новых подов, попробуете создать дочерний тенант и прочитать объект Secret и найдёте секреты тенанта там, где они доступны. Потом допишете заготовку манифеста базы `reports` с размером экземпляра больше остатка, закажете её, найдёте, где и почему её под не создан, и измените заказ так, чтобы база стала Ready.',
      'In this lab you work as the administrator of tenant academy with the `admin` access level. The tenant already runs the `orders` database, and the child tenant teama got part of the quota. You will list the tenant’s quotas and find how much CPU limit is left for new pods, try to create a child tenant and to read a Secret object, and find the tenant’s secrets where they are available. Then you will finish a draft manifest of the `reports` database with an instance size larger than what is left, order it, find where and why its pod was not created, and change the order so that the database becomes Ready.',
    ),
    lab('c1.own-tenant'),
    ...after(
      text(
        'saw',
        'Два отказа в начале лабораторной пришли от RBAC, а не от квоты, и это видно по тексту: Forbidden с названием ресурса и глагола. Создавать тенанты может только `super-admin`, объекты Secret не читает никто из тенанта, а `tenantsecrets` открыт уровням `use` и выше. В эталонной матрице прав это три строки:',
        'The two refusals at the start of the lab came from RBAC, not from the quota, and the text shows it: Forbidden with the name of the resource and the verb. Only `super-admin` may create tenants, nobody in the tenant reads Secret objects, and `tenantsecrets` is open to `use` and above. In the reference rights matrix these are three rows:',
        'review',
      ),
      matrix('saw-matrix', FORBIDDEN),
      text(
        'saw-quota',
        'База, заказанная больше остатка, появилась в API сразу, а её под не появился вовсе: оператор CloudNativePG пытался создать под задания initdb, и квота каждый раз отказывала. Так выглядела такая же база `big` на настоящей платформе за минуту до того, как установка завершилась ошибкой по истечении времени ожидания, и причину там тоже показывали только события. Второй вывод снял администратор платформы, потому что объект Cluster оператора CloudNativePG администратору тенанта недоступен:',
        'The database ordered larger than the remainder appeared in the API at once, and its pod never appeared: the CloudNativePG operator kept trying to create the initdb job’s pod, and the quota refused it every time. This is how the same kind of database `big` looked on a real platform a minute before the timeout, and there too only the events showed the cause. The platform administrator took the second output, because the CloudNativePG Cluster object is not readable for a tenant administrator:',
        'review',
      ),
      figure('saw-event', EVENT),
      text(
        'saw-fix',
        'Когда вы уменьшили размер экземпляра так, что в остаток поместились и экземпляр, и служебные задания чарта с лимитом в один процессор, платформа применила новый размер при следующей попытке установки, то есть в пределах десяти минут после правки. Оператор создал под меньшего размера, и квота его пропустила. Перезаказывать базу не пришлось: правка приложения доходит до пода тем же путём, что и заказ. В следующем модуле вы будете менять работающую базу и увидите, что при этом происходит с её экземплярами.',
        'When you reduced the instance size so that the remainder held both the instance and the chart’s service jobs with their limit of one CPU, the platform applied the new size at the next install attempt, that is, within ten minutes of the change. The operator created a smaller pod, and the quota let it in. There was no need to order the database again: a change to an application reaches the pod along the same path as the order. In the next module you will change a running database and see what happens to its instances along the way.',
        'review',
      ),
    ),
  ],
};
