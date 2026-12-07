// The final lesson of module 7, deep.m07.final: the module quiz (design/10
// §4.1: 4–6 items of at least two types, an application item) and the link to
// the module exam (exam.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m07-chain',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит с запросом на создание пода, пока он не записан в etcd.', 'Put in order what happens to a request to create a pod until it is written into etcd.'),
    steps: [
      { id: 'authn', text: bi('сервер проверяет документ и узнаёт имя и группы отправителя', 'the server checks the document and learns the sender’s name and groups') },
      { id: 'authz', text: bi('авторизатор RBAC решает, можно ли отправителю создавать поды', 'the RBAC authorizer decides whether the sender may create pods') },
      { id: 'mutate', text: bi('изменяющие правила дописывают под', 'the mutating rules add to the pod') },
      { id: 'schema', text: bi('сервер проверяет под по схеме', 'the server checks the pod against the schema') },
      { id: 'validate', text: bi('проверяющие правила и Pod Security Admission пропускают или отклоняют под', 'the validating rules and Pod Security Admission let the pod through or reject it') },
      { id: 'etcd', text: bi('под записывается в etcd, а запись о запросе ложится в журнал аудита', 'the pod is written into etcd, and a record of the request goes into the audit log') },
    ],
    concepts: ['deep.authn', 'deep.rbac', 'deep.admission'],
  },
  {
    id: 'deep.q.m07-which-window',
    kind: 'match',
    prompt: bi('Сопоставьте ответ сервера с участком пути запроса, который его дал.', 'Match each answer of the server with the part of the request’s path that gave it.'),
    pairs: [
      { id: '401', left: '`You must be logged in to the server`', right: bi('проверка документа', 'the document check') },
      { id: '403', left: '`User "alice" cannot delete resource "pods"`', right: bi('авторизатор RBAC', 'the RBAC authorizer') },
      { id: 'vap', left: '`ValidatingAdmissionPolicy … denied request`', right: bi('проверяющая политика допуска', 'a validating admission policy') },
      { id: 'psa', left: '`violates PodSecurity "restricted:latest"`', right: bi('Pod Security Admission', 'Pod Security Admission') },
      { id: 'hook', left: '`failed calling webhook`', right: bi('вебхук допуска, который не ответил', 'an admission webhook that did not answer') },
    ],
    concepts: ['deep.authn', 'deep.rbac', 'deep.vap', 'deep.psa', 'deep.webhook'],
  },
  {
    id: 'deep.q.m07-can-i-sa',
    kind: 'fill-command',
    prompt: bi('Спросите сервер, может ли ServiceAccount `ci` из пространства имён `shop` удалять поды в `shop`.', 'Ask the server whether the ServiceAccount `ci` from the namespace `shop` may delete pods in `shop`.'),
    template: 'kubectl auth can-i delete pods -n shop ___',
    answers: ['--as=system:serviceaccount:shop:ci', '--as system:serviceaccount:shop:ci'],
    misconceptions: [
      { match: '--as=ci', why: bi('Для сервера пользователь `ci` и ServiceAccount `shop/ci` — разные субъекты. Имя ServiceAccount пишется полностью: `system:serviceaccount:shop:ci`.', 'To the server the user `ci` and the ServiceAccount `shop/ci` are different subjects. A ServiceAccount’s name is written in full: `system:serviceaccount:shop:ci`.') },
      { match: '--as=shop:ci', why: bi('Не хватает приставки `system:serviceaccount:`, без неё сервер считает `shop:ci` обычным пользователем.', 'The prefix `system:serviceaccount:` is missing; without it the server treats `shop:ci` as an ordinary user.') },
    ],
    concepts: ['deep.can-i', 'deep.service-account'],
  },
  mcq(
    'deep.q.m07-which-tool',
    bi('Платформенная команда хочет, чтобы у каждого Deployment в `shop` была метка `team`. Чем это сделать?', 'The platform team wants every Deployment in `shop` to carry the label `team`. What should it use?'),
    options(
      [bi('ValidatingAdmissionPolicy с выражением `has(object.metadata.labels.team)` и привязкой к `shop`.', 'A ValidatingAdmissionPolicy with the expression `has(object.metadata.labels.team)` and a binding to `shop`.'), bi('Правило о содержимом объекта, которое укладывается в одно выражение, — работа проверяющей политики: её выполняет сам API-сервер.', 'A rule about an object’s contents that fits into one expression is a job for a validating policy: the API server runs it itself.')],
      [bi('Role без глагола `create` для Deployment без метки.', 'A Role without the verb `create` for Deployments without the label.'), bi('RBAC решает, можно ли создавать Deployment вообще, и не смотрит на содержимое объекта.', 'RBAC decides whether Deployments may be created at all and does not look at the object’s contents.')],
      [bi('Свой вебхук допуска с `failurePolicy: Fail`, который смотрит на метки каждого нового Deployment.', 'Its own admission webhook with `failurePolicy: Fail` that looks at the labels of each and every new Deployment.'), bi('Вебхук справится, но потребует отдельной программы и остановит выкладку, если упадёт. Для правила в одно выражение он не нужен.', 'A webhook would cope, but it needs a separate program and stops rollouts when it is down. A one-expression rule does not need it.')],
    ),
    ['deep.vap', 'deep.webhook', 'deep.rbac'],
  ),
  mcq(
    'deep.q.m07-group-prefix',
    bi('Сотрудник входит через OIDC, а `kubectl auth whoami` показывает у него группы `[oidc:devs system:authenticated]`. На какую группу выдавать ему права в RoleBinding?', 'A colleague signs in through OIDC, and `kubectl auth whoami` shows the groups `[oidc:devs system:authenticated]`. Which group should a RoleBinding name to give him permissions?'),
    options(
      [bi('`oidc:devs`.', '`oidc:devs`.'), bi('Привязка сравнивает имя группы так, как его видит сервер, а сервер видит группу с приставкой из AuthenticationConfiguration.', 'A binding compares the group name as the server sees it, and the server sees the group with the prefix from AuthenticationConfiguration.')],
      [bi('`devs`: приставку сервер отбросит сам.', '`devs`: the server drops the prefix by itself.'), bi('Сервер ничего не отбрасывает: приставку он добавил сам, чтобы группы поставщика не совпали с группами кластера.', 'The server drops nothing: it added the prefix itself so that the provider’s groups do not coincide with the cluster’s.')],
      [bi('`system:authenticated`: она есть у всех вошедших.', '`system:authenticated`: every signed-in user has it.'), bi('Тогда права получат все, кто вошёл в кластер, в том числе программы со своими токенами.', 'Then everyone who signed in gets the permissions, including programs with their tokens.')],
    ),
    ['deep.oidc', 'deep.role-binding'],
  ),
];

export const final: Lesson = {
  id: 'deep.m07.final',
  block: 'deep',
  title: bi('Итоги модуля 7: проверка и экзамен', 'Module 7 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка из пяти вопросов занимает около десяти минут и повторяет главное из модуля: путь запроса через проверку документа, права и правила допуска, какой участок пути дал какой ответ сервера, права программы, выбор между политикой, ролью и вебхуком и группы из OIDC. После проверки урок ведёт к экзамену модуля.',
    'A five-question quiz of about ten minutes that goes over the main points of the module: a request’s path through the document check, the permissions and the admission rules, which part of the path gave which server answer, a program’s permissions, the choice between a policy, a role and a webhook, and groups from OIDC. After the quiz the lesson leads to the module exam.',
  ),
  introduces: [],
  uses: ['deep.authn', 'deep.rbac', 'deep.admission', 'deep.vap', 'deep.psa', 'deep.webhook', 'deep.can-i', 'deep.oidc'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.controlling, M.admission]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    text(
      'exam',
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.exam.m07). Экзамен рассчитан на 50 минут и состоит из шести карточек из трекера, причём у пяти из них свой кластер. Экзамен засчитан, если решены оба обязательных задания и набрано не меньше 70 процентов. Одна карточка требует того, чего в курсе не было, и решается по документации: на экзамене открыты справка kubectl, `kubectl explain` и страницы kubernetes.io. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the quiz is passed, go on to the [module exam](#/exam/deep.exam.m07). The exam takes 50 minutes and has six cards from the tracker, five of them with a cluster of their own. The exam is passed when both mandatory tasks are solved and the total reaches 70 percent. One card asks for something the course did not show and is solved with the documentation: the kubectl help, `kubectl explain` and the kubernetes.io pages are open during the exam. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};
