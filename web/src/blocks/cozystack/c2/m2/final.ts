// Module 2, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/01, 10 and 12 with the names of the course.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** The output of stand-c2-2026-12-24/01 rebuilt with the course's names and Nordline's own ingress on: the labels follow packages/apps/tenant/templates/namespace.yaml:20–60 (host and the nearest ancestor with the service). */
const LABELS = `$ kubectl get ns -l tenant.cozystack.io/tenant-vellum -L namespace.cozystack.io/host,namespace.cozystack.io/ingress
NAME                         STATUS   AGE   HOST                                 INGRESS
tenant-vellum                Active   3m    vellum.cloud.example.org             tenant-root
tenant-vellum-nordline       Active   40s   nordline.example.net                 tenant-vellum-nordline
tenant-vellum-nordline-dev   Active   30s   dev.nordline.example.net             tenant-vellum-nordline
tenant-vellum-orders         Active   40s   orders.vellum.cloud.example.org      tenant-root`;

export const M2_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-m2f-labels',
    bi(`Что следует из этого вывода?\n\n\`\`\`\n${LABELS}\n\`\`\``, `What follows from this output?\n\n\`\`\`\n${LABELS}\n\`\`\``),
    options(
      [bi('У Nordline включён свой ingress, и через него идут запросы и к сайтам его тенанта `dev`', 'Nordline has its own ingress switched on, and requests to the sites of its `dev` tenant go through it too'), bi('Метка `ingress` называет ближайшего предка со своим ingress. У `nordline` и `nordline-dev` это `tenant-vellum-nordline`, а у `vellum` и `orders` — корень.', 'The `ingress` label names the nearest ancestor with an ingress of its own. For `nordline` and `nordline-dev` it is `tenant-vellum-nordline`, and for `vellum` and `orders` it is the root.')],
      [bi('У тенанта `dev` свой ingress', 'The `dev` tenant has an ingress of its own'), bi('Тогда в его метке стояло бы его собственное пространство имён `tenant-vellum-nordline-dev`.', 'Then its label would name its own namespace, `tenant-vellum-nordline-dev`.')],
      [bi('Хост Nordline выдан по ошибке, потому что он не оканчивается хостом `vellum.cloud.example.org`', 'Nordline’s host was given by mistake, because it does not end with `vellum.cloud.example.org`, the host of `vellum`'), bi('Поле `host` задаёт хост целиком, а хосты дочерних тенантов Nordline продолжают уже его.', 'The `host` field sets the host entirely, and the hosts of Nordline’s child tenants extend it.')],
    ),
    ['cozy.inherited-service', 'cozy.tenant-host'],
  ),
  {
    id: 'cozy.q.c2-m2f-bug',
    kind: 'bugfind',
    prompt: bi('Суперадминистратор `vellum` хотел создать тенант `staging` для Nordline, но получил пространство имён `tenant-vellum-staging`. Найдите строку, из-за которой тенант оказался не у того родителя.', 'The `vellum` super-admin wanted to create a `staging` tenant for Nordline but got the namespace `tenant-vellum-staging`. Find the line that put the tenant under the wrong parent.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: staging
  namespace: tenant-vellum
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi`,
    bug: [5],
    why: {
      5: bi('Родителя задаёт пространство имён заказа. Для Nordline нужно `tenant-vellum-nordline`.', 'The parent is set by the order’s namespace. For Nordline it has to be `tenant-vellum-nordline`.'),
      4: bi('Имя `staging` правильное, оно станет последней частью пространства имён.', 'The name `staging` is right: it becomes the last part of the namespace.'),
      8: bi('Квота на имя пространства имён не влияет.', 'The quota does not affect the namespace name.'),
    },
    concepts: ['cozy.tenant-namespace'],
  },
  {
    id: 'cozy.q.c2-m2f-label',
    kind: 'fill-command',
    prompt: bi('Чтобы базу `shop` клиента не удалили по ошибке, поставьте на неё защиту. Допишите команду.', 'To keep the customer’s database `shop` from being deleted by mistake, protect it. Complete the command.'),
    template: 'kubectl label postgres -n tenant-vellum-nordline shop ___',
    answers: ['platform.cozystack.io/no-delete=true'],
    misconceptions: [
      { match: 'no-delete-\\s*$', why: bi('Минус в конце снимает метку, а здесь её нужно поставить.', 'A trailing minus removes the label, while here it has to be set.') },
      { match: 'resource-policy', why: bi('`helm.sh/resource-policy: keep` — аннотация Helm, которая не даёт Helm удалить объект, а удаление человеком останавливает метка `platform.cozystack.io/no-delete`.', '`helm.sh/resource-policy: keep` is a Helm annotation that keeps Helm from deleting an object, while a deletion by a person is stopped by the label `platform.cozystack.io/no-delete`.') },
    ],
    explain: bi('Политика `cozystack-no-delete-guardrail` отклоняет удаление любого объекта с меткой `platform.cozystack.io/no-delete=true`, в том числе приложения клиента.', 'The policy `cozystack-no-delete-guardrail` rejects the deletion of any object labelled `platform.cozystack.io/no-delete=true`, a customer’s application included.'),
    concepts: ['cozy.no-delete-label'],
  },
  {
    id: 'cozy.q.c2-m2f-gone',
    kind: 'multi',
    prompt: bi('Платформенная команда удалила объект Tenant клиента `nordline`, у которого был дочерний тенант `dev`. Что удалилось вместе с ним?', 'The platform team deleted the Tenant object of the customer `nordline`, which had a child tenant `dev`. What was deleted together with it?'),
    options: [
      { id: 'dev', text: bi('тенант `dev` и его пространство имён', 'the `dev` tenant and its namespace'), correct: true, why: bi('Удаление тенанта удаляет всё поддерево, и дочерний тенант уходит первым.', 'Deleting a tenant removes the whole subtree, and the child tenant goes first.') },
      { id: 'pv', text: bi('тома приложений клиента', 'the volumes of the customer’s applications'), correct: true, why: bi('На платформе Cozystack 1.8.0 тома обоих пространств имён освобождаются примерно за минуту.', 'On Cozystack 1.8.0 the volumes of both namespaces are released within about a minute.') },
      { id: 'velero', text: bi('копии машин клиента в Velero', 'the customer’s machine backups in Velero'), correct: true, why: bi('Копия Velero удаляется вместе со своим объектом Backup.', 'A Velero backup is deleted together with its Backup object.') },
      { id: 'groups', text: bi('группы Keycloak клиента', 'the customer’s Keycloak groups'), correct: true, why: bi('Четыре группы каждого удалённого тенанта удалились.', 'The four groups of each deleted tenant were removed.') },
      { id: 'quota', text: bi('квота, которую `vellum` выдавал клиенту', 'the quota `vellum` gave the customer'), why: bi('Квота не пропадает, а возвращается в пул `vellum`.', 'The quota does not vanish but returns to the pool of `vellum`.') },
    ],
    concepts: ['cozy.offboarding'],
  },
  {
    id: 'cozy.q.c2-m2f-match',
    kind: 'match',
    prompt: bi('Сопоставьте просьбу с настройкой тенанта, которая её выполняет.', 'Match each need with the tenant setting that meets it.'),
    pairs: [
      { id: 'host', left: bi('клиенту нужен свой домен', 'the customer needs its own domain'), right: '`host`' },
      { id: 'sched', left: bi('поды клиента должны работать только на его узлах', 'the customer’s pods must run only on its nodes'), right: '`schedulingClass`' },
      { id: 'lb', left: bi('команде нельзя заказывать балансировщики нагрузки', 'the team must not order load balancers'), right: '`resourceQuotas: {services.loadbalancers: "0"}`' },
      { id: 'mon', left: bi('клиенту нужна своя Grafana', 'the customer needs its own Grafana'), right: '`monitoring: true`' },
    ],
    explain: bi('Все четыре настройки лежат в спецификации объекта Tenant у родителя, поэтому их меняет платформенная команда, а не администратор клиента.', 'All four settings live in the Tenant object’s spec at the parent, so the platform team changes them, not the customer’s administrator.'),
    concepts: ['cozy.tenant-host', 'cozy.scheduling-class', 'cozy.inherited-service'],
  },
  mcq(
    'cozy.q.c2-m2f-sched',
    bi('У тенанта `orders` пустой `allowedSchedulingClasses` и класс `standard`. Команда меняет у своей базы `schedulingClass` на `standard`. Что ответит политика классов размещения?', 'The `orders` tenant has an empty `allowedSchedulingClasses` and the class `standard`. The team changes its database’s `schedulingClass` to `standard`. What does the scheduling-class policy reply?'),
    options(
      [bi('Пропустит, потому что класс приложения совпадает с классом тенанта', 'It lets it through: the application’s class is the tenant’s class'), bi('Политика разрешает класс тенанта, разрешённые классы и прежний класс приложения.', 'The policy allows the tenant’s class, the allowed classes and the application’s previous class.')],
      [bi('Откажет, потому что список разрешённых пуст', 'It refuses, because the allowed list is empty'), bi('Пустой список запрещает другие классы, а класс самого тенанта разрешён всегда.', 'An empty list forbids other classes, while the tenant’s own class is always allowed.')],
      [bi('Откажет, потому что приложениям в тенанте нельзя задавать свой класс размещения', 'It refuses, because applications in a tenant may not set a scheduling class of their own'), bi('Приложение может задать свой класс, если этот класс разрешён, а класс самого тенанта разрешён всегда.', 'An application may set its own class if that class is allowed, and the tenant’s own class is always allowed.')],
    ),
    ['cozy.scheduling-class'],
  ),
];

export const m2Final: Lesson = {
  id: `${BLOCK}.m2-final`,
  block: BLOCK,
  title: finalTitle(2),
  summary: bi('Тест модуля проверяет, как строить дерево тенантов, какие сервисы и классы размещения дать тенанту и как отключить клиента, ничего не потеряв.', 'The module quiz checks how to build a tenant tree, which services and scheduling classes to give a tenant and how to offboard a customer without losing anything.'),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.tenant-host', 'cozy.tenant-namespace', 'cozy.inherited-service', 'cozy.scheduling-class', 'cozy.no-delete-label', 'cozy.offboarding'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.schedulingPolicy, S.noDelete]),
  sections: [
    text(
      'recap',
      'В этом модуле вы построили дерево «Веллума». Родителя тенанта задаёт пространство имён заказа, пространство имён тенанта называется `tenant-<родитель>-<имя>`, а хост продолжает хост родителя, если не задан свой. Клиент с уровнем `super-admin` строит своё поддерево сам, но квоту, хост, сервисы и класс размещения ему меняет платформенная команда, потому что объект Tenant лежит у родителя. Свой сервис ставится в пространство имён тенанта и занимает его квоту, а без него тенант пользуется сервисом ближайшего предка. Класс размещения наследуется, а приложения могут выбрать только класс тенанта или разрешённый. Клиента отключают удалением объекта Tenant, и вместе с ним уходят поддерево, тома, группы Keycloak и копии, поэтому нужное выгружают заранее, а защиту `platform.cozystack.io/no-delete` снимают последней.',
      'In this module you built Vellum’s tree. A tenant’s parent is set by the order’s namespace, the tenant’s namespace is called `tenant-<parent>-<name>`, and its host extends the parent’s unless one of its own is set. A customer with the `super-admin` level builds its subtree itself, but its quota, host, services and scheduling class are changed by the platform team, because the Tenant object lives at the parent. A service of its own is installed in the tenant’s namespace and takes its quota, and without one the tenant uses the nearest ancestor’s. The scheduling class is inherited, and applications may choose only the tenant’s class or an allowed one. A customer is offboarded by deleting the Tenant object, and with it go the subtree, the volumes, the Keycloak groups and the backups, so whatever is needed is exported beforehand, and the `platform.cozystack.io/no-delete` protection comes off last.',
      'review',
    ),
    moduleQuiz(2, M2_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, сверьте дерево, которое вы нарисовали в прошлом уроке, с ответами теста. Есть ли в нём тенант, который вы захотите потом перенести к другому родителю? Какие из ваших приложений стоило бы защитить меткой от удаления? В следующем модуле вы разберёте квоты этого дерева: как считается пул родителя и где платформа отказывает.',
      'Before you go on, check the tree you drew in the previous lesson against the quiz answers. Does it have a tenant you will later want to move to another parent? Which of your applications would be worth protecting from deletion with the label? In the next module you will work through this tree’s quotas: how the parent’s pool is computed and where the platform refuses.',
      'review',
    ),
  ],
};
