// Module 3, the final lesson: a recap and the module test (items mixing the
// two theory lessons and the lab, with a bug hunt in a Tenant manifest).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from './shared';

export const M3_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m3f-create',
    kind: 'order',
    prompt: bi('Администратор платформы выполнил `kubectl apply` с манифестом тенанта `academy` в `tenant-root`. Расставьте по порядку то, что происходит дальше.', 'The platform administrator ran `kubectl apply` with the manifest of the `academy` tenant in `tenant-root`. Put what happens next in order.'),
    steps: [
      { id: 'api', text: bi('сервер `cozystack-api` принимает объект `Tenant`, сверив его квоту с остатком родителя', '`cozystack-api` accepts the `Tenant` object after checking its quota against what the parent has left') },
      { id: 'hr', text: bi('в `tenant-root` появляется HelmRelease `tenant-academy` с чартом `tenant`', 'the `tenant-academy` HelmRelease with the `tenant` chart appears in `tenant-root`') },
      { id: 'helm', text: bi('контроллер Helm из Flux устанавливает чарт', 'Flux’s Helm controller installs the chart') },
      { id: 'ns', text: bi('появляются пространство имён `tenant-academy` с метками и ResourceQuota `tenant-quota`', 'the `tenant-academy` namespace with its labels and the `tenant-quota` ResourceQuota appear') },
      { id: 'ready', text: bi('`kubectl get tenants` показывает academy с READY True', '`kubectl get tenants` shows academy with READY True') },
    ],
    explain: bi('Тенант — приложение каталога, поэтому его путь тот же, что у базы данных: API, HelmRelease, установка чарта, объекты в кластере и условие Ready.', 'A tenant is a catalog application, so its path is the same as a database’s: the API, a HelmRelease, the chart install, objects in the cluster and the Ready condition.'),
    concepts: ['cozy.tenant'],
  } as QuizItem,
  {
    id: 'cozy.q.m3f-bug',
    kind: 'bugfind',
    prompt: bi('Суперадминистратор тенанта academy написал манифест дочернего тенанта для второй группы, но API отказался создать тенант. Найдите строку, из-за которой пришёл отказ.', 'The super-admin of the academy tenant wrote a manifest of a child tenant for the second group, but the API rejected the tenant. Find the line that caused the rejection.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: team-b
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi`,
    bug: [4],
    why: {
      4: bi('В имени тенанта дефис запрещён: cozystack-api отклоняет объект при создании с ошибкой `metadata.name: Invalid value: "team-b": … dashes are not allowed`, потому что по имени пространства `tenant-academy-team-b` нельзя понять, где кончается имя родителя. Подойдёт имя `teamb`.', 'A dash is not allowed in a tenant name: cozystack-api rejects the object at creation with `metadata.name: Invalid value: "team-b": … dashes are not allowed`, because the namespace name `tenant-academy-team-b` does not tell where the parent’s name ends. The name `teamb` will do.'),
      5: bi('Здесь всё верно: объект дочернего тенанта кладут в пространство имён родителя.', 'This line is right: a child tenant object goes into its parent’s namespace.'),
      8: bi('Здесь всё верно: квота процессора записывается строкой, как в манифестах эталонной записи.', 'This line is right: the CPU quota is written as a string, as in the manifests of the reference recording.'),
    },
    concepts: ['cozy.tenant', 'cozy.tenant-namespace'],
  },
  mcq(
    'cozy.q.m3f-labels',
    bi('У корневого тенанта есть ingress, у тенанта academy своего ingress нет. Его дочерний тенант teama включает только свой мониторинг полем `monitoring: true`. Что покажут метки пространства имён `tenant-academy-teama`?', 'The root tenant has an ingress, and the academy tenant has none of its own. Its child tenant teama turns on only its own monitoring with `monitoring: true`. What will the labels of the `tenant-academy-teama` namespace show?'),
    options(
      [bi('`ingress=tenant-root`, `monitoring=tenant-academy-teama`', '`ingress=tenant-root`, `monitoring=tenant-academy-teama`'), bi('Каждый сервис наследуется отдельно: ingress берётся у ближайшего предка, у которого он есть, а мониторинг у teama теперь свой.', 'Each service is inherited on its own: the ingress comes from the nearest ancestor that has one, while teama now has monitoring of its own.')],
      [bi('`ingress=tenant-academy-teama`, `monitoring=tenant-academy-teama`', '`ingress=tenant-academy-teama`, `monitoring=tenant-academy-teama`'), bi('Поле `monitoring` включает только мониторинг. Ingress тенант teama по-прежнему наследует.', 'The `monitoring` field turns on monitoring only. The teama tenant still inherits the ingress.')],
      [bi('`ingress=tenant-academy`, `monitoring=tenant-academy-teama`', '`ingress=tenant-academy`, `monitoring=tenant-academy-teama`'), bi('У academy своего ingress нет, поэтому метка указывает дальше вверх, на корневой тенант.', 'Academy has no ingress of its own, so the label points further up, to the root tenant.')],
    ),
    ['cozy.inherited-service'],
  ),
  {
    id: 'cozy.q.m3f-use',
    kind: 'multi',
    prompt: bi('Стажёр академии состоит в группе `tenant-academy-use`. Что из этого ему разрешено в `tenant-academy`?', 'An academy intern is in the `tenant-academy-use` group. Which of these may they do in `tenant-academy`?'),
    options: [
      { id: 'console', text: bi('открыть последовательную консоль виртуальной машины', 'open a virtual machine’s serial console'), correct: true, why: bi('Консоль и экран машины открываются с уровня `use`.', 'The machine’s console and screen open from the `use` level up.') },
      { id: 'tsecrets', text: bi('прочитать секреты тенанта через `tenantsecrets`', 'read the tenant’s secrets through `tenantsecrets`'), correct: true, why: bi('`tenantsecrets` доступны с уровня `use`, в отличие от объектов Secret.', '`tenantsecrets` are available from the `use` level up, unlike Secret objects.') },
      { id: 'pods', text: bi('посмотреть список подов тенанта', 'list the tenant’s pods'), correct: true, why: bi('Читать поды могут все четыре уровня.', 'All four levels may read pods.') },
      { id: 'create', text: bi('заказать Postgres', 'order a Postgres'), why: bi('Заказывать и удалять приложения может только уровень `admin` и выше.', 'Only the `admin` level and above may order and delete applications.') },
      { id: 'secrets', text: bi('прочитать объект Secret командой `kubectl get secret`', 'read a Secret object with `kubectl get secret`'), why: bi('Объекты Secret не читает ни один уровень доступа к тенанту.', 'No tenant access level reads Secret objects.') },
    ],
    concepts: ['cozy.access-level'],
  },
  mcq(
    'cozy.q.m3f-allocated',
    bi('В пространстве имён `tenant-academy` объект `tenant-quota` показывает `limits.cpu: 1/8`, а `tenant-quota-allocated` — `limits.cpu: 1/6`. Почему у второго объекта предел 6, а не 8?', 'In the `tenant-academy` namespace the `tenant-quota` object shows `limits.cpu: 1/8`, while `tenant-quota-allocated` shows `limits.cpu: 1/6`. Why is the second object’s ceiling 6 and not 8?'),
    options(
      [bi('Два процессора academy выдала дочернему тенанту', 'The academy tenant gave two CPUs to a child tenant'), bi('`tenant-quota-allocated` равна квоте тенанта минус квоты его дочерних тенантов.', '`tenant-quota-allocated` equals the tenant’s quota minus the quotas of its child tenants.')],
      [bi('Два процессора платформа оставляет в запасе для служебных подов тенанта', 'The platform keeps two CPUs in reserve for the tenant’s system pods'), bi('Никакого запаса платформа не оставляет: разницу дают квоты дочерних тенантов.', 'The platform keeps no reserve: the difference comes from the child tenants’ quotas.')],
      [bi('Один процессор уже занят базой, а ещё один уходит на запросы, равные десятой части лимитов', 'One CPU is taken by a database and one more goes to the requests, a tenth of the limits'), bi('Занятое приложениями видно в числителе, а запросы считаются отдельно, в `requests.cpu`.', 'What applications use shows in the numerator, and requests are counted separately, in `requests.cpu`.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.m3f-parent',
    bi('Может ли пользователь из группы `tenant-root-admin` заказать Postgres в пространстве имён `tenant-academy`?', 'Can a member of the `tenant-root-admin` group order a Postgres database in the `tenant-academy` namespace?'),
    options(
      [bi('Может, потому что права родителя действуют в дочерних тенантах', 'Yes, because a parent’s permissions hold in its child tenants'), bi('В привязке `cozy:tenant:admin` в `tenant-academy` есть `Group:tenant-root-admin`.', 'The binding `cozy:tenant:admin` in `tenant-academy` lists `Group:tenant-root-admin`.')],
      [bi('Не может: права одного тенанта не действуют в другом', 'No: one tenant’s permissions do not hold in another'), bi('Так устроено между соседями и снизу вверх, а сверху вниз права наследуются.', 'That holds between neighbors and from the bottom up, while from the top down the permissions are inherited.')],
      [bi('Может, но только если academy выдала ему отдельную роль', 'Yes, but only if academy gave them a separate role'), bi('Отдельная роль не нужна: Cozystack сам вписывает группы предков в привязки ролей тенанта.', 'No separate role is needed: Cozystack itself adds the ancestors’ groups to the tenant’s role bindings.')],
    ),
    ['cozy.access-level'],
  ),
];

export const m3Final: Lesson = {
  id: 'cozystack-fundamentals.m3-final',
  block: BLOCK,
  title: finalTitle(3),
  summary: bi('Тест модуля проверяет, как вместе работают тенанты, их дерево, пространства имён и наследуемые сервисы, квоты и уровни доступа.', 'The module quiz checks how tenants, their tree, namespaces and inherited services, quotas and access levels work together.'),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.inherited-service', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.access-level'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantsGuide, S.tenantApp, S.roles]),
  sections: [
    text(
      'recap',
      'В этом модуле вы разобрали, как Cozystack делит одну платформу между клиентами и командами. Тенант — отдельное пространство со своими пользователями, квотой, доменом и приложениями, и тенанты растут деревом от корневого тенанта `root`. Пространство имён тенанта складывается из имени родителя и имени тенанта, поэтому в имени тенанта нет дефисов, а метки пространства имён говорят, чьими ingress, мониторингом, etcd и хранилищем он пользуется. Квота тенанта становится объектом `tenant-quota`, квота дочернего тенанта вычитается из квоты родителя, а уровни доступа `view`, `use`, `admin` и `super-admin` определяют, кто что делает в тенанте и в его потомках. Тест ниже проверяет всё это вместе; в следующем модуле вы закажете в своём тенанте первую базу данных.',
      'In this module you saw how Cozystack shares one platform between clients and teams. A tenant is a separate space with its own users, quota, domain and applications, and tenants grow as a tree from the root tenant `root`. A tenant’s namespace joins its parent’s name and its own, which is why a tenant name has no dashes, and the namespace labels say whose ingress, monitoring, etcd and storage it uses. The tenant quota becomes the `tenant-quota` object, a child tenant’s quota is taken out of its parent’s, and the access levels `view`, `use`, `admin` and `super-admin` decide who does what in a tenant and its descendants. The quiz below checks all of this together; in the next module you will order the first database in your tenant.',
      'review',
    ),
    moduleQuiz(3, M3_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, приложите модуль к своей компании или к той, где хотели бы строить облако, и ответьте себе на три вопроса:\n\n1. Какие команды или клиенты стали бы тенантами первого уровня, а кому из них понадобились бы дочерние тенанты?\n2. Какую квоту процессоров, памяти и хранилища вы дали бы первой такой команде и откуда взяли бы эти числа: из нынешних серверов команды, из счетов или из её планов?\n3. Кого в этой команде вы сделали бы `super-admin`, кого `admin`, а кому хватит `view` или `use`?',
      'Before you go on, apply the module to your own company, or to the one where you would like to build a cloud, and answer three questions for yourself:\n\n1. Which teams or clients would become first-level tenants, and which of them would need child tenants?\n2. What CPU, memory and storage quota would you give the first such team, and where would you take the numbers from: the team’s current servers, its bills or its plans?\n3. Whom in that team would you make `super-admin`, whom `admin`, and who would be fine with `view` or `use`?',
      'review',
      ['Как это выглядит у вас', 'In your own work'],
    ),
  ],
};
