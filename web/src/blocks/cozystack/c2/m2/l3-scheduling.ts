// Module 2, lesson 3 «Классы размещения». A SchedulingClass
// (cozystack.io/v1alpha1, package cozystack.cozystack-scheduler; CRD
// packages/system/cozystack-scheduler/charts/cozystack-scheduler/crds/
// cozystack.io_schedulingclasses.yaml: nodeSelector, nodeAffinity, podAffinity,
// podAntiAffinity, topologySpreadConstraints) describes where pods may run. A
// tenant's schedulingClass is inherited from the parent and can be set only
// when the parent has none; allowedSchedulingClasses is inherited and not
// settable when the parent has a class or a non-empty list
// (packages/apps/tenant/templates/namespace.yaml:74–89, values.yaml:37–43);
// they become the label scheduler.cozystack.io/scheduling-class and the
// annotation namespace.cozystack.io/allowed-scheduling-classes
// (namespace.yaml:104–110). An application may name its own schedulingClass
// only if it is the tenant's class or in the allowed list; otherwise the policy
// cozystack-application-scheduling-class-policy refuses it, tenants excluded
// (packages/system/cozystack-basics/templates/scheduling-class-policy.yaml:21–72).
// Theory only: there is no live recording of the refusal, and no lab checks it
// (C2-DESIGN «Модуль 2»), so the refusal is quoted from the policy's
// messageExpression with the names filled in.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const SCHED_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-sched-inherit',
    bi('У тенанта `nordline` задан класс размещения `nordline-nodes`. Администратор Nordline создаёт дочерний тенант `dev` с `schedulingClass: shared`. Под каким классом будут работать поды `dev`?', 'The `nordline` tenant has the scheduling class `nordline-nodes`. Nordline’s administrator creates a child tenant `dev` with `schedulingClass: shared`. Under which class will the pods of `dev` run?'),
    options(
      [bi('Под `nordline-nodes`, потому что дочерний тенант наследует класс родителя и не может его сменить', 'Under `nordline-nodes`: a child tenant inherits the parent’s class and cannot change it'), bi('Шаблон тенанта берёт класс родителя, если он есть, и только при его отсутствии читает `schedulingClass` самого тенанта. Так клиент не уводит свои поды с выделенных ему узлов.', 'The tenant template takes the parent’s class if there is one, and reads the tenant’s own `schedulingClass` only when there is none. This way a customer cannot move its pods off the nodes set aside for it.')],
      [bi('Под `shared`, потому что класс дочернего тенанта главнее класса родителя', 'Under `shared`, because the child tenant’s class takes priority over the parent’s'), bi('Всё наоборот, и класс родителя закрывает поле дочернего тенанта.', 'The other way round: the parent’s class overrides the child tenant’s field.')],
      [bi('Заказ тенанта `dev` отклонит политика классов размещения, потому что класс не разрешён', 'The scheduling-class policy refuses the order of `dev`, because the class is not allowed'), bi('Политика не проверяет тенанты, потому что их класс определяет наследование в шаблоне.', 'The policy does not check tenants: their class is decided by the inheritance in the template.')],
    ),
    ['cozy.scheduling-class'],
  ),
  mcq(
    'cozy.q.c2-sched-app',
    bi('В тенанте `analytics` класс размещения не задан, а список `allowedSchedulingClasses` пуст. Команда заказывает Postgres с `schedulingClass: gpu-nodes`. Что ответит платформа?', 'The `analytics` tenant has no scheduling class and an empty `allowedSchedulingClasses` list. The team orders a Postgres with `schedulingClass: gpu-nodes`. What does the platform reply?'),
    options(
      [bi('Откажет и сообщит, что класс не разрешён в пространстве имён, а список разрешённых пуст (none)', 'It refuses with a message that the class is not allowed in the namespace and names the allowed list: none'), bi('Приложение может назвать свой класс, только если это класс тенанта или он есть в разрешённом списке. Пустой список не разрешает ни одного.', 'An application may name a class of its own only if it is the tenant’s class or is in the allowed list. An empty list allows none.')],
      [bi('Примет заказ, и поды Postgres встанут на узлы с GPU из класса `gpu-nodes`', 'It accepts the order, and the Postgres pods land on the GPU nodes of `gpu-nodes`'), bi('Политика проверяет приложения при создании и изменении, и без разрешения заказ не пройдёт.', 'The policy checks applications on create and update, and without permission the order does not go through.')],
      [bi('Примет заказ, но поды Postgres не создадутся, потому что не хватит квоты', 'It accepts the order, but the Postgres pods are not created for lack of quota'), bi('Отказ приходит раньше, при создании объекта, от политики допуска, а не от квоты.', 'The refusal comes earlier, when the object is created, from the admission policy, not from the quota.')],
    ),
    ['cozy.scheduling-class'],
  ),
  {
    id: 'cozy.q.c2-sched-fill',
    kind: 'fill-command',
    prompt: bi('Нужно узнать, какие классы размещения разрешены приложениям в тенанте `analytics`. Допишите команду, которая покажет аннотации его пространства имён.', 'You need to know which scheduling classes applications in the `analytics` tenant may use. Complete the command that shows the annotations of its namespace.'),
    template: 'kubectl get ns tenant-vellum-analytics ___',
    answers: ['-o yaml', '-oyaml', '-o json', "-o jsonpath='{.metadata.annotations}'", '-o jsonpath={.metadata.annotations}'],
    misconceptions: [
      { match: '--show-labels', why: bi('Класс тенанта записан в метке, а разрешённый список — в аннотации `namespace.cozystack.io/allowed-scheduling-classes`, и метки её не покажут.', 'The tenant’s class is in a label, while the allowed list is in the annotation `namespace.cozystack.io/allowed-scheduling-classes`, which labels do not show.') },
    ],
    explain: bi('Шаблон тенанта пишет класс в метку `scheduler.cozystack.io/scheduling-class`, а разрешённые классы — в аннотацию `namespace.cozystack.io/allowed-scheduling-classes`. Политика читает обе.', 'The tenant template writes the class into the label `scheduler.cozystack.io/scheduling-class` and the allowed classes into the annotation `namespace.cozystack.io/allowed-scheduling-classes`. The policy reads both.'),
    concepts: ['cozy.scheduling-class'],
  },
];

/** packages/system/cozystack-scheduler/examples/demo/01-scheduling-classes.sh at v1.8.0. */
const CLASS = `apiVersion: cozystack.io/v1alpha1
kind: SchedulingClass
metadata:
  name: pin-to-node2
spec:
  nodeSelector:
    kubernetes.io/hostname: node2`;

/** The messageExpression of cozystack-application-scheduling-class-policy at v1.8.0 with the names of this lesson filled in. */
const REFUSAL = `Postgres reports: schedulingClass gpu-nodes is not allowed in namespace tenant-vellum-analytics (allowed: none). Leave schedulingClass empty to run under the tenant's class, or have the tenant's administrator add the class to its allowedSchedulingClasses.`;

export const schedulingClasses: Lesson = {
  id: `${BLOCK}.scheduling-classes`,
  block: BLOCK,
  title: bi('На каких узлах работают поды тенанта и что такое классы размещения', 'Scheduling classes: which nodes a tenant’s pods run on'),
  summary: bi(
    'Объект SchedulingClass описывает, на каких узлах и как раскладывать поды. Тенант наследует класс родителя и может задать свой, только если у родителя его нет; список `allowedSchedulingClasses` разрешает приложениям тенанта выбрать другой класс. Приложение с неразрешённым классом отклоняет политика `cozystack-application-scheduling-class-policy`.',
    'A SchedulingClass object describes on which nodes and how pods are placed. A tenant inherits its parent’s class and may set its own only if the parent has none; the `allowedSchedulingClasses` list lets the tenant’s applications choose another class. An application with a class that is not allowed is refused by the policy `cozystack-application-scheduling-class-policy`.',
  ),
  introduces: ['cozy.scheduling-class'],
  uses: ['cozy.tenant', 'cozy.package', 'k8s.node', 'k8s.label', 'k8s.namespace'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.schedulingPolicy, S.vap]),
  sections: [
    text(
      'hook',
      'Nordline заплатил «Веллуму» за выделенные узлы и не хочет, чтобы его базы стояли рядом с базами других клиентов. Команда «Аналитика» хочет запускать тяжёлые расчёты на узлах с GPU, но не все свои приложения. Обе просьбы решаются одним механизмом платформы, и этот урок разбирает, как он устроен и где он отказывает.',
      'Nordline paid Vellum for dedicated nodes and does not want its databases next to other customers’ databases. The Analytics team wants to run heavy computations on the GPU nodes, but not all its applications. Both requests are met by one mechanism of the platform, and this lesson takes apart how it works and where it refuses.',
      'hook',
    ),
    text(
      'class',
      '[[cozy.scheduling-class|Класс размещения]] задаётся объектом SchedulingClass из пакета `cozystack.cozystack-scheduler`. Он описывает правила размещения теми же полями, что и под Kubernetes: `nodeSelector`, `nodeAffinity`, `podAffinity`, `podAntiAffinity` и `topologySpreadConstraints`. Классы создаёт администратор платформы, потому что они ссылаются на метки узлов. Вот класс из примеров пакета, который ставит все поды на один узел:',
      'A [[cozy.scheduling-class|scheduling class]] is a SchedulingClass object from the package `cozystack.cozystack-scheduler`. It describes placement rules with the same fields as a Kubernetes pod: `nodeSelector`, `nodeAffinity`, `podAffinity`, `podAntiAffinity` and `topologySpreadConstraints`. The platform administrator creates the classes, because they refer to node labels. Here is a class from the package’s examples that puts all pods on one node:',
    ),
    figure('class-out', CLASS),
    text(
      'tenant',
      'Тенанту класс задают полем `schedulingClass`, и шаблон тенанта записывает его в метку пространства имён `scheduler.cozystack.io/scheduling-class`. Класс наследуется: если он есть у родителя, дочерний тенант получает его, а своё поле `schedulingClass` задать не может. Поэтому класс Nordline задают на тенанте `nordline`, и все его дочерние тенанты остаются на выделенных узлах, что бы ни написал их администратор. Класс притягивает поды Nordline к этим узлам, но не держит на них чужих: тенант без класса продолжит садиться на те же узлы, а полей `tolerations` в SchedulingClass нет, поэтому пометить узлы taint тоже нельзя, ведь поды Nordline не смогут его терпеть. Чтобы узлы стали выделенными, каждому остальному тенанту задают класс с `nodeAffinity` по метке узлов Nordline и оператором `NotIn`.',
      'A tenant’s class is set with the `schedulingClass` field, and the tenant template writes it into the namespace label `scheduler.cozystack.io/scheduling-class`. The class is inherited: if the parent has one, the child tenant gets it and cannot set its own `schedulingClass` field. So Nordline’s class is set on the `nordline` tenant, and all its child tenants stay on the dedicated nodes, whatever their administrator writes. The class pulls Nordline’s pods onto those nodes, but it does not keep anyone else off them: a tenant without a class keeps landing on the same nodes, and a SchedulingClass has no `tolerations` field, so tainting the nodes is not possible either, since Nordline’s pods could not tolerate the taint. For the nodes to become dedicated, every other tenant is given a class with a `nodeAffinity` on the label of Nordline’s nodes with the `NotIn` operator.',
    ),
    quiz('check-inherit', 'cozy.q.c2-sched-inherit'),
    text(
      'allowed',
      'Второе поле, `allowedSchedulingClasses`, перечисляет классы, которые приложение тенанта может назвать в своём поле `schedulingClass` вместо класса тенанта. Пустой список не разрешает ни одного, и тогда все приложения работают под классом тенанта. Список тоже наследуется: если у родителя есть класс или непустой список, дочерний тенант получает список родителя. Шаблон записывает его в аннотацию `namespace.cozystack.io/allowed-scheduling-classes`, а политика допуска `cozystack-application-scheduling-class-policy` сверяет с ней каждое приложение при создании и изменении. Тенанты политика не проверяет, потому что их класс определяет наследование. Отказ выглядит так:',
      'The second field, `allowedSchedulingClasses`, lists the classes a tenant’s application may name in its own `schedulingClass` field instead of the tenant’s class. An empty list allows none, and then all applications run under the tenant’s class. The list is inherited too: if the parent has a class or a non-empty list, the child tenant gets the parent’s list. The template writes it into the annotation `namespace.cozystack.io/allowed-scheduling-classes`, and the admission policy `cozystack-application-scheduling-class-policy` checks every application against it on create and update. The policy does not check tenants, because their class is decided by inheritance. A refusal looks like this:',
    ),
    figure('refusal', REFUSAL),
    text(
      'refusal-read',
      'Текст отказа взят из выражения сообщения политики в коде версии 1.8.0, с подставленными именами этого урока: живой записи такого отказа на эталонной платформе нет. Сообщение называет пространство имён и разрешённый список, а значит, сразу говорит, у кого просить: класс в список `allowedSchedulingClasses` добавляет тот, кто управляет объектом Tenant, то есть администратор родителя.',
      'The refusal text is taken from the policy’s message expression in the code of version 1.8.0, with this lesson’s names filled in: the reference platform has no live recording of such a refusal. The message names the namespace and the allowed list, and so tells at once whom to ask: a class is added to `allowedSchedulingClasses` by whoever manages the Tenant object, that is, the parent’s administrator.',
    ),
    quiz('check-app', 'cozy.q.c2-sched-app', 'cozy.q.c2-sched-fill'),
    summary(
      'Класс размещения SchedulingClass описывает правила размещения подов полями пода Kubernetes, и создаёт его администратор платформы. Тенант наследует класс родителя и задаёт свой, только если у родителя его нет; список `allowedSchedulingClasses` разрешает приложениям выбрать другой класс и тоже наследуется. Приложение с классом, которого нет ни у тенанта, ни в списке, отклоняет политика `cozystack-application-scheduling-class-policy`, а класс в список добавляет администратор родителя.',
      'A SchedulingClass describes pod placement rules with the fields of a Kubernetes pod, and the platform administrator creates it. A tenant inherits its parent’s class and sets its own only if the parent has none; the `allowedSchedulingClasses` list lets applications choose another class and is inherited too. An application with a class that is neither the tenant’s nor in the list is refused by the policy `cozystack-application-scheduling-class-policy`, and the parent’s administrator adds a class to the list.',
    ),
  ],
};
