// Module 3, lab lesson «Лабораторная: тенант для команды» (lab c0.tenant):
// tenant academy in tenant-root with 8 CPU, 16 GiB and 60 GiB, Ready; its
// namespace and ingress label; the tenant-quota object; the tenant admin's
// refused attempt to create a child tenant; the child teama created by the
// super-admin. Outputs: goldens/1.8.0/transcripts/02-tenants.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, lab, S, src, text } from './shared';

const SAW = `$ kubectl get tenants.apps.cozystack.io -n tenant-root academy
NAME      READY   WORKLOADS   AGE   VERSION
academy   True    <none>      7s    9aa47a033229

$ kubectl get resourcequota -n tenant-academy
NAME           REQUEST                                                                          LIMIT                                    AGE
tenant-quota   requests.cpu: 0/800m, requests.memory: 0/17179869184, requests.storage: 0/60Gi   limits.cpu: 0/8, limits.memory: 0/16Gi   8s`;

const TEAMA = `$ kubectl get resourcequota -n tenant-academy-teama
NAME                     REQUEST                                               LIMIT                                   AGE
tenant-quota             requests.cpu: 0/200m, requests.memory: 0/4294967296   limits.cpu: 0/2, limits.memory: 0/4Gi   8s
tenant-quota-allocated   requests.storage: 0/60Gi                                                                      8s`;

export const labTenant: Lesson = {
  id: 'cozystack-fundamentals.lab-tenant',
  block: BLOCK,
  title: bi('Лабораторная: тенант для команды', 'Lab: a tenant for a team'),
  summary: bi(
    'Вы создаёте тенант academy с квотой, находите его пространство имён, метку ingress и объект квоты, убеждаетесь, что администратор тенанта не может создать дочерний тенант, и создаёте дочерний тенант teama от имени суперадминистратора.',
    'You create tenant academy with a quota, find its namespace, ingress label and quota object, make sure a tenant administrator cannot create a child tenant, and create the child tenant teama as a super-admin.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.access-level', 'cozy.console'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: VERIFIED,
  sources: src([S.createTenant, S.tenantApp, S.roles]),
  sections: [
    text(
      'why',
      'Руководитель академии ждёт свой тенант, и в этой лабораторной вы заводите его сами, на настоящем API Cozystack 1.8.0 и в настоящей консоли, которые работают во вкладке браузера. Всё, о чём шла речь в двух прошлых уроках, здесь можно потрогать: имя пространства имён, метки наследуемых служб, квоту и отказ, который получает администратор тенанта, когда пытается сделать то, что разрешено только суперадминистратору.',
      'The head of the academy is waiting for a tenant, and in this lab you set it up yourself, on the real Cozystack 1.8.0 API and in the real console, both running in your browser tab. Everything the last two lessons talked about can be touched here: the namespace name, the labels of the inherited services, the quota and the refusal a tenant administrator gets when trying something only a super-admin may do.',
      'hook',
    ),
    text(
      'what',
      'Сначала от имени администратора платформы вы создадите в `tenant-root` тенант `academy` с квотой восемь процессоров, 16 ГиБ памяти и 60 ГиБ хранилища, в консоли или манифестом через kubectl, и дождётесь, когда он станет готов. Затем найдёте пространство имён `tenant-academy`, проверите, на чей ingress указывает его метка, и посмотрите на объект `tenant-quota`. После этого вы переключитесь на администратора тенанта academy в строке над консолью и терминалом и попробуете создать дочерний тенант: платформа откажет. Дочерний тенант `teama` вы создадите уже от имени суперадминистратора academy и проверите, как называется его пространство имён. Шаги с командами и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'First, as the platform administrator, you will create tenant `academy` in `tenant-root` with a quota of eight CPUs, 16 GiB of memory and 60 GiB of storage, in the console or with a manifest through kubectl, and wait until it is ready. Then you will find the namespace `tenant-academy`, check whose ingress its label points to, and look at the `tenant-quota` object. After that you will switch to the administrator of tenant academy in the bar above the console and the terminal and try to create a child tenant: the platform will refuse. You will create the child tenant `teama` as academy’s super-admin and check what its namespace is called. The steps with commands and the goals, which tick themselves, wait for you in the lab panel on the left.',
    ),
    lab('c0.tenant'),
    text(
      'saw',
      'Тенант academy стал готов за несколько секунд, потому что для него нужно лишь установить чарт `tenant`: пространство имён, метки, роли и квоту. Вот как то же самое выглядело на настоящей платформе, где записывали эталон для этого курса:',
      'Tenant academy became ready within seconds, because all it needs is the install of the `tenant` chart: the namespace, labels, roles and quota. This is how the same looked on the real platform where the course’s reference was recorded:',
      'review',
    ),
    figure('saw-out', SAW),
    text(
      'saw-refusal',
      'Метка `namespace.cozystack.io/ingress=tenant-root` у `tenant-academy` означает, что своего ingress у академии нет и сайты её приложений принимает ingress корневого тенанта. Когда вы работали от имени администратора тенанта, kubectl ответил ошибкой Forbidden со словами `cannot create resource "tenants"`, а тенанта не появилось: роль `cozy:tenant:admin` разрешает заказывать приложения, но не тенанты. Суперадминистратор создал teama, и у нового тенанта оказалось пространство имён `tenant-academy-teama` с двумя квотами:',
      'The label `namespace.cozystack.io/ingress=tenant-root` on `tenant-academy` means that the academy has no ingress of its own and the root tenant’s ingress accepts the requests to its applications’ sites. While you worked as the tenant administrator, kubectl replied with a Forbidden error containing `cannot create resource "tenants"`, and no tenant appeared: the role `cozy:tenant:admin` allows ordering applications, but not tenants. The super-admin created teama, and the new tenant got the namespace `tenant-academy-teama` with two quotas:',
      'review',
    ),
    figure('saw-teama', TEAMA),
    text(
      'saw-storage',
      'Квоту на хранилище тенанту teama не задавали, но объект `tenant-quota-allocated` в его пространстве имён всё равно ограничивает тома 60 ГиБ. Это остаток ближайшего предка, у которого такая квота есть, то есть academy: иерархическая квота действует и тогда, когда у дочернего тенанта своего предела нет. В следующем модуле вы закажете в тенанте academy базу данных, и она займёт часть этой квоты.',
      'Tenant teama was given no storage quota, but the `tenant-quota-allocated` object in its namespace still caps its volumes at 60 GiB. That is what is left with the nearest ancestor that has such a quota, academy: the hierarchical quota applies even when a child tenant has no limit of its own. In the next module you will order a database in tenant academy, and it will take a part of this quota.',
      'review',
    ),
  ],
};
