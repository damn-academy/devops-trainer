// Module 1, the lab lesson «Свой тенант» (lab c1.own-tenant, steps in
// ../labs/own-tenant.ts): as academy's administrator the learner reads
// the quota and finds the CPU left, is refused a child tenant and a Secret,
// finds the tenant's secrets through tenantsecrets, orders Postgres reports
// larger than the quota, sees the object accepted and its pod refused with
// exceeded quota, deletes the empty database and orders it again within the
// quota until it is Ready. Outputs after the lab: goldens transcripts 04, 08
// and 09. The new order needs room for the instance and the chart's 1-CPU hook
// jobs (packages/apps/postgres/templates/_postgresjobs.tpl). Lowering the size
// of the pending order does not help: CloudNativePG 1.30.0 waits for the
// initdb job, whose pod template cannot change (see ../labs/own-tenant.ts).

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
    'От имени администратора тенанта academy вы выводите квоту и находите, сколько процессора осталось, получаете отказ при попытке создать дочерний тенант и прочитать Secret, находите секреты тенанта через `tenantsecrets`, заказываете базу больше квоты, находите отказ её пода и заказываете её заново так, чтобы она поместилась в квоту.',
    'As the administrator of the academy tenant you list the quota and find how much CPU is left, get rejected when you try to create a child tenant and read a Secret, find the tenant’s secrets through `tenantsecrets`, order a database larger than the quota, find its pod’s rejection and order it again so that it fits the quota.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.tenantsecrets', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal', 'cozy.application', 'cozy.app-conditions', 'k8s.events', 'k8s.secret'],
  tier: 'core',
  // Eight goals on a fresh platform (labs/own-tenant.ts): the quota, two rejections, a search through
  // `tenantsecrets`, then a database ordered over the quota, found and ordered again; the platform takes
  // several minutes for each database, so the lab is longer than an ordinary lesson (МЕТ-7/1).
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([S.roles, S.resources, S.tenantSecretsRest, S.quota]),
  sections: [
    text(
      'why',
      'Прежде чем запускать в тенанте сервис заказов, команде стоит один раз пройти по его границам своими руками: узнать остаток квоты, увидеть, какие команды платформа не пропустит, и найти, где лежат секреты. Тогда первый настоящий отказ не станет загадкой, а заказ, который упёрся в квоту, команда починит сама, не дожидаясь администраторов платформы.',
      'Before running the order service in the tenant, the team should walk its boundaries once by hand: learn what is left of the quota, see which commands the platform will not let through and find where the secrets are. Then the first real rejection will not be a mystery, and an order that hit the quota is something the team fixes itself, without waiting for the platform administrators.',
      'hook',
    ),
    text(
      'what',
      'Лабораторная работает от имени администратора тенанта academy с уровнем доступа `admin`. В тенанте уже работает база `orders`, а дочернему тенанту teama выдана часть квоты. Вы выведете квоты тенанта и найдёте, сколько процессора по лимитам осталось для новых подов, попробуете создать дочерний тенант и прочитать объект Secret и найдёте секреты тенанта там, где они доступны. Потом допишете заготовку манифеста базы `reports` с размером экземпляра больше остатка, закажете её, найдёте, где и почему её под не создан, и закажете её заново так, чтобы база стала Ready.',
      'In this lab you work as the administrator of the academy tenant with the `admin` access level. The tenant already runs the `orders` database, and the child tenant teama got part of the quota. You will list the tenant’s quotas and find how much CPU limit is left for new pods, try to create a child tenant and to read a Secret object, and find the tenant’s secrets where they are available. Then you will finish a draft manifest of the `reports` database with an instance size larger than what is left, order it, find where and why its pod was not created, and order it again so that the database becomes Ready.',
    ),
    lab('c1.own-tenant'),
    ...after(
      text(
        'saw',
        'Два отказа в начале лабораторной пришли от RBAC, а не от квоты, и это видно по тексту: Forbidden с названием ресурса и глагола. Создавать тенанты может только `super-admin`, объекты Secret не читает никто из тенанта, а `tenantsecrets` открыт уровням `use` и выше. В эталонной матрице прав это три строки:',
        'The two rejections at the start of the lab came from RBAC, not from the quota, and the text shows it: Forbidden with the name of the resource and the verb. Only `super-admin` may create tenants, nobody in the tenant reads Secret objects, and `tenantsecrets` is open to `use` and above. In the reference permissions matrix these are three rows:',
        'review',
      ),
      matrix('saw-matrix', FORBIDDEN),
      text(
        'saw-quota',
        'База, заказанная больше остатка, появилась в API сразу, а её под не появился вовсе: оператор CloudNativePG пытался создать под задания initdb, и квота каждый раз отказывала. Так выглядела такая же база `big` на настоящей платформе за минуту до того, как установка завершилась ошибкой по истечении времени ожидания, и причину там тоже показывали только события. Второй вывод снял администратор платформы, потому что объект Cluster оператора CloudNativePG администратору тенанта недоступен:',
        'The database ordered larger than the remainder appeared in the API at once, and its pod never appeared: the CloudNativePG operator kept trying to create the initdb job’s pod, and the quota rejected it every time. This is how the same kind of database `big` looked on a real platform a minute before the timeout, and there too only the events showed the cause. The platform administrator took the second output, because the CloudNativePG Cluster object is not readable for a tenant administrator:',
        'review',
      ),
      figure('saw-event', EVENT),
      text(
        'saw-fix',
        'Правка размера в том же заказе базу не запустила бы. Helm перенёс бы новое число в объект Cluster при следующей попытке установки, но оператор CloudNativePG ждёт, пока завершится задание initdb, а шаблон пода в созданном задании изменить нельзя, и оно продолжало бы просить шесть процессоров. Поэтому базу, в которой ещё не было данных, вы удалили вместе с её заданием и заказали заново с размером, при котором в остаток помещаются и экземпляр, и служебные задания чарта с лимитом в один процессор. С базой, в которой уже есть данные, так поступать нельзя: в следующем модуле вы будете менять работающую базу и увидите, что при этом происходит с её экземплярами.',
        'Changing the size in the same order would not have started the database. Helm would have copied the new number into the Cluster object at the next install attempt, but the CloudNativePG operator waits for the initdb job to complete, and the pod template of a job that already exists cannot be changed, so the job would have kept asking for six CPUs. That is why you deleted the database, which had no data yet, together with its job, and ordered it again with a size at which the remainder holds both the instance and the chart’s helper jobs with their limit of one CPU. A database that already holds data must not be handled this way: in the next module you will change a running database and see what happens to its instances along the way.',
        'review',
      ),
    ),
  ],
};
