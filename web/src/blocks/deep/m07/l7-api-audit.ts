// Module 7, lesson 7 «Журнал окна: аудит API» (text.ru.md, Урок 7). Core
// idea: the window keeps a log book. Every request leaves an entry: who (and
// on whose behalf), what, which object, the answer, and notes from every
// window it passed: which binding allowed it, which policy complained. The
// audit policy decides what is written and in how much detail. The trainer's
// `cluster audit` shows the changes and refusals of the log.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { REPLICAS_LIMIT_WARN } from './files';
import { M, src } from './sources';
import { AUDIT_REAL, cluster, figure, look, obj, quiz, step, summary, text } from './shared';
import { INTRO } from './intros';

export const AUDIT_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-audit-who',
    bi('Из пространства имён `shop` пропал ConfigMap `settings`. Где узнать, кто его удалил?', 'The ConfigMap `settings` vanished from the namespace `shop`. Where do you find out who deleted it?'),
    options(
      [bi('В журнале аудита API-сервера, в записи с глаголом `delete`.', 'In the API server’s audit log, in the event with the verb `delete`.'), bi('Журнал аудита пишет сам API-сервер, через которого проходит любое удаление, поэтому запись остаётся и после того, как объекта не стало.', 'The API server itself writes the audit log, and every deletion goes through it, so the record stays after the object is gone.')],
      [bi('В событиях пространства имён: `kubectl get events -n shop`.', 'In the events of the namespace, with `kubectl get events -n shop`.'), bi('События Kubernetes пишут контроллеры и kubelet о работе объектов, а кто прислал запрос, в них не записано.', 'Kubernetes events are written by controllers and the kubelet about the objects’ work, and who sent a request is not recorded in them.')],
      [bi('В поле `metadata.managedFields` удалённого объекта.', 'In the `metadata.managedFields` field of the object that was deleted.'), bi('Удалённого объекта больше нет, и прочитать его поля нельзя. К тому же `managedFields` хранит, кто менял поля, а не кто удалил объект.', 'The deleted object no longer exists, so its fields cannot be read. Besides, `managedFields` records who changed fields, not who deleted the object.')],
    ),
    ['deep.audit'],
  ),
  mcq(
    'deep.q.m07-audit-secrets',
    bi('Для разбора инцидентов коллега хочет поставить в политике аудита уровень `RequestResponse` для всех запросов. Чем это опасно?', 'For incident analysis a colleague wants the audit policy level `RequestResponse` for all requests. What is the danger?'),
    options(
      [bi('Содержимое Secret попадёт в журнал аудита открытым текстом, а журнал читают и хранят многие.', 'The contents of Secrets end up in the audit log in plain text, and many people read and keep the log.'), bi('На уровнях `Request` и `RequestResponse` в событие попадают тела запроса и ответа. Поэтому для Secret ставят отдельное правило с уровнем `Metadata` выше общего: срабатывает первое подходящее правило.', 'At the `Request` and `RequestResponse` levels the request and response bodies go into the event. That is why Secrets get their own rule with the `Metadata` level above the general one: the first matching rule applies.')],
      [bi('Ничем: подробнее значит лучше.', 'No danger: more detail is better.'), bi('Подробнее значит тела запросов, в том числе с паролями и ключами, и гораздо больший объём журнала.', 'More detail means request bodies, including those with passwords and keys, and a much larger log.')],
      [bi('API-сервер перестанет отвечать на запросы чтения, потому что всё его время уйдёт на запись журнала.', 'The API server will stop answering read requests, because all of its time will go into writing the log.'), bi('Сервер продолжит работать, но станет писать на диск гораздо больше, а секреты окажутся в журнале.', 'The server keeps working, but writes far more to disk, and secrets end up in the log.')],
    ),
    ['deep.audit-policy'],
  ),
];

const EVENT = `{
  "kind": "Event",
  "apiVersion": "audit.k8s.io/v1",
  "level": "Metadata",
  "stage": "ResponseComplete",
  "requestURI": "/api/v1/namespaces/shop/configmaps/settings",
  "verb": "delete",
  "user": { "username": "admin", "groups": ["system:masters", "system:authenticated"] },
  "impersonatedUser": { "username": "bob", "groups": ["system:authenticated"] },
  "sourceIPs": ["127.0.0.1"],
  "objectRef": { "resource": "configmaps", "namespace": "shop", "name": "settings", "apiVersion": "v1" },
  "responseStatus": { "status": "Success", "code": 200 },
  "requestReceivedTimestamp": "2026-12-03T21:05:54.076000Z",
  "annotations": {
    "authorization.k8s.io/decision": "allow",
    "authorization.k8s.io/reason": "RBAC: allowed by RoleBinding \\"bob-edit/shop\\" of ClusterRole \\"edit\\" to User \\"bob\\""
  }
}`;

const POLICY = `apiVersion: audit.k8s.io/v1
kind: Policy
omitStages: [RequestReceived]
rules:
- level: None                    # служебные чтения узлов не пишем
  userGroups: [system:nodes]
- level: Metadata                # Secret — только кто и что,
  resources:                     # без содержимого
  - group: ""
    resources: [secrets]
- level: RequestResponse         # изменения прав — с телом и ответом
  resources:
  - group: rbac.authorization.k8s.io
- level: Metadata                # всё остальное
`;
const POLICY_EN = POLICY.replace('# служебные чтения узлов не пишем', '# nodes’ routine reads: skip').replace('# Secret — только кто и что,', '# Secrets: who and what only,').replace('# без содержимого', '# no contents').replace('# изменения прав — с телом и ответом', '# permissions changes: body and answer').replace('# всё остальное', '# everything else');

const SCENE = [
  'kubectl -n shop create configmap settings --from-literal=color=blue',
  'kubectl -n shop create rolebinding bob-edit --clusterrole=edit --user=bob',
  'kubectl -n shop create rolebinding carol-edit --clusterrole=edit --user=carol',
  'kubectl -n shop delete configmap settings --as=bob',
  'kubectl -n shop delete pod x --as=alice',
];

export const apiAudit: Lesson = {
  id: 'deep.api-audit',
  block: 'deep',
  title: bi('Журнал окна приёма: аудит API', 'The front desk’s log book: API auditing'),
  summary: bi(
    'API-сервер может записывать каждый запрос в журнал аудита: кто прислал запрос и от чьего имени, какое действие над каким объектом, чем оно кончилось и почему: какая привязка разрешила запрос, какая политика возразила, какой уровень безопасности подов нарушен. Что и насколько подробно писать, решает политика аудита: уровни None, Metadata, Request и RequestResponse, первое подходящее правило. По журналу отвечают на вопрос «кто удалил» после того, как объекта не стало.',
    'The API server can record every request in the audit log: who sent it and on whose behalf, which action on which object, how it ended and why: which binding allowed it, which policy objected, which pod-security level was broken. What to write and in how much detail is decided by the audit policy: the levels None, Metadata, Request and RequestResponse, the first matching rule. The log answers “who deleted it” after the object is gone.',
  ),
  introduces: ['deep.audit', 'deep.audit-policy'],
  uses: ['deep.rbac', 'deep.role-binding', 'deep.impersonation', 'deep.vap', 'deep.psa', 'deep.events', 'deep.managed-fields', 'deep.secret', 'deep.configmap'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.audit]),
  sections: [
    text(
      'idea',
      'Утром команда магазина обнаружила, что из пространства имён `shop` пропал [[deep.configmap|ConfigMap]] `settings`, а с ним настройки витрины. Сам объект уже не расспросишь: его нет. События Kubernetes, знакомые по второму модулю, тоже не помогут: их пишут контроллеры и kubelet о работе объектов, а не о том, кто прислал запрос.\n\nПомогает то, что в кластер есть только один вход. Представьте, что сотрудник окна приёма ведёт журнал: на каждое обращение строка с фамилией посетителя, видом заявления, номером дела, решением и пометками каждого окна, через которое заявление прошло. Если пропало дело, журнал покажет, кто его забрал и по какой доверенности. У API-сервера такой журнал называется [[deep.audit|журналом аудита]]: каждое удаление, как и любой запрос, проходит через сервер, и сервер записывает его.',
      'In the morning the shop team found that the [[deep.configmap|ConfigMap]] `settings` had vanished from the namespace `shop`, and the storefront’s settings with it. The object itself cannot be questioned: it is gone. Kubernetes events, familiar from module 2, do not help either: controllers and the kubelet write them about the objects’ work, not about who sent a request.\n\nWhat helps is that the cluster has only one entrance. Imagine that the clerk at the front desk keeps a log book: a line for every visit with the visitor’s name, the kind of application, the case number, the decision and notes from every desk the application passed. If a case goes missing, the log shows who took it and under whose authority. The API server’s log book is called the [[deep.audit|audit log]]: every deletion, like any request, goes through the server, and the server records it.',
      'hook',
    ),
    text(
      'event',
      'Каждая запись журнала — объект JSON. Вот запись, которую оставило удаление `settings`. В `user` записан тот, кто прислал запрос, а в `impersonatedUser` — от чьего имени он действовал: здесь администратор выступал от имени bob, как вы делали флагом `--as`. Поле `verb` называет действие, `objectRef` — объект, `responseStatus.code` — ответ, 200 при успехе, 403 при отказе в правах. Самое ценное лежит в `annotations`: пометки, которые оставили окна, через которые прошёл запрос. Авторизатор записал решение `allow` и причину: привязка `bob-edit` в `shop` выдала bob роль `edit`. Если бы запрос нарушил проверяющую политику в режиме `Audit`, здесь была бы пометка `validation.policy.admission.k8s.io/validation_failure`, а нарушение уровня безопасности подов в режиме audit оставляет пометку `pod-security.kubernetes.io/audit-violations`.',
      'Every record of the log is a JSON event. Here is the event the deletion of `settings` left. `user` holds who sent the request, and `impersonatedUser` on whose behalf they acted: here the administrator acted as bob, as you did with `--as`. The `verb` field names the action, `objectRef` the object, `responseStatus.code` the answer, 200 on success, 403 on a refusal of permissions. The most valuable part is in `annotations`: the notes left by the desks the request passed. The authorizer wrote the decision `allow` and the reason: the binding `bob-edit` in `shop` gave bob the role `edit`. If the request had broken a validating policy in `Audit` mode, there would be a `validation.policy.admission.k8s.io/validation_failure` note here, and a pod-security violation in audit mode leaves a `pod-security.kubernetes.io/audit-violations` note.',
    ),
    figure('event-json', EVENT),
    text(
      'policy',
      'Записывать всё подряд дорого: API-сервер обслуживает тысячи запросов в минуту, большая часть из них — чтения kubelet и контроллеров. Поэтому, что писать, решает [[deep.audit-policy|политика аудита]], файл, который передают серверу флагом `--audit-policy-file`. Политика — список правил, и для каждого запроса срабатывает первое подходящее. Правило выбирает запросы по пользователям, группам, глаголам и ресурсам и назначает уровень подробности. `None` не пишет ничего, `Metadata` пишет, кто, что, над чем и с каким ответом, `Request` добавляет тело запроса, `RequestResponse` — ещё и тело ответа. Тело запроса к [[deep.secret|Secret]] содержит сам секрет, поэтому для Secret правило с уровнем `Metadata` ставят выше общих. Записывает журнал сервер в файл (флаг `--audit-log-path`) или отправляет во внешнюю систему по сети.',
      'Writing everything is expensive: the API server serves thousands of requests a minute, most of them reads by kubelets and controllers. So what to write is decided by the [[deep.audit-policy|audit policy]], a file passed to the server with `--audit-policy-file`. The policy is a list of rules, and for each request the first matching one applies. A rule picks requests by users, groups, verbs and resources and assigns a level of detail. `None` writes nothing, `Metadata` writes who, what, on which object and with which answer, `Request` adds the request body, `RequestResponse` the response body as well. A request body for a [[deep.secret|Secret]] contains the secret itself, so a rule with the `Metadata` level for Secrets goes above the general ones. The server writes the log to a file (the `--audit-log-path` flag) or sends it to an outside system over the network.',
    ),
    figure('policy-yaml', POLICY, POLICY_EN),
    text(
      'cluster-audit',
      'На настоящем кластере журнал лежит на узлах управляющего слоя по пути из `--audit-log-path`, и читают его через систему сбора журналов компании. В тренажёре журнал показывает команда `cluster audit`. Она печатает записи JSON, по одной в строке, но только изменения и отказы: служебные чтения контроллеров и вопросы `kubectl auth can-i` в ней скрыты, чтобы нужное было видно сразу. Найти строку помогает `grep`, а разобрать запись — `jq`. На сервере компании эта команда недоступна: журнал его API-сервера пишется на узле, к которому у вас нет доступа.',
      'On a real cluster the log lies on the control-plane nodes at the path from `--audit-log-path`, and it is read through the company’s log-collection system. In the trainer the `cluster audit` command shows the log. It prints JSON events, one per line, but only changes and refusals: the controllers’ routine reads and `kubectl auth can-i` questions are hidden so that what matters is visible at once. `grep` helps find a line, and `jq` takes an event apart. On the company’s server this command is not available: its API server writes the log on a node you have no access to.',
    ),
    step('audit-try', cluster({ namespaces: ['shop'], kubectl: SCENE, files: { 'replicas-limit-warn.yaml': REPLICAS_LIMIT_WARN } }), [
      {
        id: 'who',
        prompt: bi('Найдите в журнале аудита запись об удалении ConfigMap `settings` и прочитайте, кто его удалил и какая привязка это разрешила.', 'Find in the audit log the event about deleting the ConfigMap `settings`, and read who deleted it and which binding allowed it.'),
        check: { stdout: /"verb":"delete"[^\n]*"impersonatedUser":\{"username":"bob"[^\n]*allowed by RoleBinding \\"bob-edit\/shop\\"/ },
        chips: 'cluster audit | grep settings',
        concepts: ['deep.audit'],
        real: AUDIT_REAL(),
      },
      {
        id: 'revoke',
        prompt: bi('bob не должен был иметь права удалять настройки магазина. Уберите привязку, которая их ему дала, и только её: права carol должны остаться.', 'bob was not supposed to be able to delete the shop’s settings. Remove the binding that gave him the right, and only that one: carol’s permissions must stay.'),
        check: { when: (f) => !obj(f, 'RoleBinding', 'bob-edit', 'shop') && !!obj(f, 'RoleBinding', 'carol-edit', 'shop') },
        chips: 'kubectl -n shop delete rolebinding bob-edit',
        concepts: ['deep.role-binding'],
      },
      {
        id: 'forbid',
        prompt: bi('В журнале есть и отказ: кто-то пытался удалить под и получил 403. Найдите эту запись и решение авторизатора в её пометках.', 'The log has a refusal too: someone tried to delete a pod and got 403. Find this event and the authorizer’s decision in its notes.'),
        check: { stdout: /"impersonatedUser":\{"username":"alice"[^\n]*"code":403[^\n]*"authorization\.k8s\.io\/decision":"forbid"/ },
        chips: 'cluster audit | grep forbid',
        concepts: ['deep.audit'],
        real: AUDIT_REAL(),
      },
      {
        id: 'violation',
        prompt: bi('Примените политику из `replicas-limit-warn.yaml`, которая следит за числом реплик в режимах Warn и Audit, создайте в `shop` Deployment `big` из образа `trainer/web:1.0` с семью репликами и найдите в журнале пометку политики о нарушении.', 'Apply the policy from `replicas-limit-warn.yaml`, which watches the replica count in Warn and Audit modes, create in `shop` the Deployment `big` from the image `trainer/web:1.0` with seven replicas, and find the policy’s violation note in the log.'),
        check: { when: (f) => !!obj(f, 'Deployment', 'big', 'shop'), stdout: /validation\.policy\.admission\.k8s\.io\/validation_failure/ },
        chips: 'kubectl apply -f replicas-limit-warn.yaml; kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7; cluster audit | grep validation_failure',
        concepts: ['deep.audit', 'deep.vap'],
        real: AUDIT_REAL(['trainer/web:1.0']),
      },
    ]),
    ...look('look-book', 'deep.audit-book', INTRO.book.intro, INTRO.book.howto),
    // The structural diagram of the whole module, under «Подробнее».
    { id: 'chain-intro', kind: 'text', step: 'review', body: INTRO.chain.intro },
    { id: 'chain', kind: 'explainer', step: 'review', explainer: 'deep.d.access-chain', howto: INTRO.chain.howto },
    quiz('check', 'deep.q.m07-audit-who', 'deep.q.m07-audit-secrets'),
    summary(
      'Журнал аудита пишет API-сервер, через который проходит каждый запрос: кто и от чьего имени, что над каким объектом, ответ и пометки окон — какая привязка разрешила, какая политика возразила. Политика аудита выбирает уровень подробности первым подходящим правилом, а Secret держат на уровне `Metadata`. Этим уроком путь запроса через окно приёма пройден целиком: документ, права, изменяющие правила, проверка схемы, проверяющие правила, запись и журнал.',
      'The audit log is written by the API server every request passes through: who and on whose behalf, what on which object, the answer and the desks’ notes — which binding allowed it, which policy objected. The audit policy chooses the level of detail by the first matching rule, and Secrets are kept at `Metadata`. With this lesson the request’s path through the front desk is covered in full: the document, the permissions, the mutating rules, the schema check, the validating rules, the write and the log.',
    ),
  ],
};
