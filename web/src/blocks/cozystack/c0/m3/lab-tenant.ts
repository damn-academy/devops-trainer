// Module 3, lab lesson «Лабораторная работа «Тенант для команды»» (lab c0.tenant):
// the learner fills in the quota of tenant academy (8 CPU, 16 GiB, 60 GiB),
// finds its namespace, ingress label and tenant-quota, sees the tenant admin
// refused, creates the child teama as the super-admin, sees the hierarchical
// quota (tenant-quota-allocated, toobig refused at admission) and creates
// teamb within what is left. Outputs: goldens/1.8.0/transcripts/02 and 08.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, mcq, options, quiz, S, src, text } from './shared';

export const LAB_TENANT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m3-lab-teamb',
    bi('У тенанта academy квота 8 процессоров, дочернему тенанту teama выдано 2 процессора, а своих приложений у academy пока нет. Какую самую большую квоту процессоров платформа примет для нового дочернего тенанта teamb?', 'The academy tenant has a quota of 8 CPUs, its child tenant teama was given 2 CPUs, and academy runs no applications of its own yet. What is the largest CPU quota the platform will accept for a new child tenant teamb?'),
    options(
      [bi('6 процессоров', '6 CPUs'), bi('Остаток равен квоте academy минус выданное детям минус занятое её приложениями: 8 − 2 − 0 = 6. Его же показывает `tenant-quota-allocated` в `tenant-academy`.', 'What is left equals academy’s quota minus what its children got minus what its applications use: 8 − 2 − 0 = 6. The same figure shows in `tenant-quota-allocated` in `tenant-academy`.')],
      [bi('8 процессоров', '8 CPUs'), bi('Квота teama уже вычтена из квоты academy, поэтому восемь процессоров отдать нельзя.', 'The quota of teama is already taken out of academy’s, so eight CPUs cannot be given.')],
      [bi('2 процессора, как у teama', '2 CPUs, as teama has'), bi('Квота одного дочернего тенанта не ограничивает квоту другого: предел задаёт только остаток у родителя.', 'The quota of one child tenant does not bound another’s: only what the parent has left sets the limit.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
];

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
  title: bi('Лабораторная работа «Тенант для команды»', 'Lab: a tenant for a team'),
  summary: bi(
    'Вы дописываете манифест тенанта academy с квотой и создаёте его, находите его пространство имён, метку ingress и объект квоты, убеждаетесь, что администратор тенанта не может создать дочерний тенант, создаёте дочерний тенант teama от имени суперадминистратора и проверяете, как квота academy делится между дочерними тенантами.',
    'You finish the manifest of the academy tenant with its quota and create it, find its namespace, ingress label and quota object, make sure a tenant administrator cannot create a child tenant, create the child tenant teama as the super-admin and check how academy’s quota is shared between child tenants.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.access-level', 'cozy.console'],
  tier: 'core',
  // The lab has six parts (create, inspect, refusal, child tenant, hierarchy, teamb); 40 minutes
  // keeps it within the 15–40 range of the review criteria, the design's 35 was before teamb was added.
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.createTenant, S.tenantApp, S.roles]),
  sections: [
    text(
      'why',
      'Учебная команда «Веллума» ждёт свой тенант, и в этой лабораторной вы заводите его сами, на настоящем API Cozystack 1.8.0 и в настоящей консоли, которые работают во вкладке браузера. Всё, о чём шла речь в двух прошлых уроках, здесь можно проверить своими руками: имя пространства имён, метки наследуемых сервисов, квоту, отказ, который получает администратор тенанта, и то, как квота родителя делится между дочерними тенантами.',
      'Vellum’s training team is waiting for its tenant, and in this lab you set it up yourself, on the real Cozystack 1.8.0 API and in the real console, both running in your browser tab. Everything the last two lessons talked about can be checked here with your own hands: the namespace name, the labels of the inherited services, the quota, the rejection a tenant administrator gets, and how a parent’s quota is shared between child tenants.',
      'hook',
    ),
    text(
      'what',
      'Сначала от имени администратора платформы вы допишете в заготовку манифеста квоту тенанта `academy`: восемь процессоров, 16 ГиБ памяти и 60 ГиБ хранилища. Затем создадите тенант в `tenant-root` и дождётесь, пока он станет готов. Потом найдёте пространство имён `tenant-academy`, проверите, на чей ingress указывает его метка, и посмотрите на объект `tenant-quota`. Дальше в лабораторной две роли тенанта academy, и переключаются они в строке «Работать как» над консолью и терминалом. Пользователь `erin@example.org` — администратор тенанта: от его имени вы попробуете создать дочерний тенант и получите отказ. Пользователь `dana@example.org` — суперадминистратор: от его имени вы создадите дочерний тенант `teama`, сами вписав ему квоту. В последней части вы найдёте объекты `tenant-quota-allocated`, попробуете создать тенант `toobig`, который просит больше, чем осталось у academy, и без подсказки создадите тенант `teamb` в пределах остатка. Шаги и цели, которые отмечаются сами, ждут вас в панели лабораторной слева.',
      'First, as the platform administrator, you will fill in the quota of the `academy` tenant in a draft manifest: eight CPUs, 16 GiB of memory and 60 GiB of storage. Then you will create the tenant in `tenant-root` and wait until it is ready. After that you will find the `tenant-academy` namespace, check whose ingress its label points to, and look at the `tenant-quota` object. Next the lab uses two roles of the academy tenant, switched in the “Act as” bar above the console and the terminal. The `erin@example.org` user is the tenant administrator: as erin you will try to create a child tenant and be rejected. The `dana@example.org` user is the super-admin: as dana you will create the child tenant `teama`, filling in its quota yourself. In the last part you will find the `tenant-quota-allocated` objects, try to create the `toobig` tenant, which asks for more than academy has left, and without hints create the `teamb` tenant within what is left. The steps and the goals, which are checked automatically, are in the lab panel on the left.',
    ),
    lab('c0.tenant'),
    ...after(
      text(
        'saw',
        'Тенант academy переходит в состояние Ready за несколько секунд, потому что для него нужно лишь установить чарт `tenant`: пространство имён, метки, роли и квоту. Так то же самое выглядело на настоящей платформе, где записывали эталон для этого курса:',
        'The academy tenant becomes Ready within seconds, because all it needs is the install of the `tenant` chart: the namespace, labels, roles and quota. This is how the same looked on the real platform where the course’s reference was recorded:',
        'review',
      ),
      figure('saw-out', SAW),
      text(
        'saw-refusal',
        'Метка `namespace.cozystack.io/ingress=tenant-root` у `tenant-academy` означает, что своего ingress у академии нет и запросы к сайтам её приложений принимает ingress корневого тенанта. Администратор тенанта получает от kubectl ошибку Forbidden со словами `cannot create resource "tenants"`, и тенант не появляется: роль `cozy:tenant:admin` разрешает заказывать приложения, но не тенанты. Суперадминистратор создаёт teama, и у нового тенанта появляется пространство имён `tenant-academy-teama` с двумя квотами:',
        'The `namespace.cozystack.io/ingress=tenant-root` label on `tenant-academy` means that the academy has no ingress of its own and the root tenant’s ingress accepts the requests to its applications’ sites. The tenant administrator gets a Forbidden error from kubectl containing `cannot create resource "tenants"`, and no tenant appears: the `cozy:tenant:admin` role allows ordering applications, but not tenants. The super-admin creates teama, and the new tenant gets the `tenant-academy-teama` namespace with two quotas:',
        'review',
      ),
      figure('saw-teama', TEAMA),
      text(
        'saw-storage',
        'Квоту на хранилище тенанту teama не задают, но объект `tenant-quota-allocated` в его пространстве имён всё равно ограничивает тома 60 ГиБ. Это остаток ближайшего предка, у которого такая квота есть, то есть academy: иерархическая квота действует и тогда, когда у дочернего тенанта своего предела нет. Тенант `toobig` платформа отклоняет ещё при приёме заказа, а в ответе называет, сколько у academy осталось, и по этому числу видно, какую квоту можно дать тенанту `teamb`. В следующем модуле вы закажете в тенанте academy базу данных, и она займёт часть квоты.',
        'The teama tenant is given no storage quota, but the `tenant-quota-allocated` object in its namespace still caps its volumes at 60 GiB. That is what is left with the nearest ancestor that has such a quota, academy: the hierarchical quota applies even when a child tenant has no limit of its own. The platform rejects tenant `toobig` as soon as the order arrives, and its reply names what academy has left, which tells what quota tenant `teamb` can get. In the next module you will order a database in the academy tenant, and it will take a part of the quota.',
        'review',
      ),
      quiz('check-lab', 'cozy.q.m3-lab-teamb'),
    ),
  ],
};
