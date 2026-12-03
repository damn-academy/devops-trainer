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
  title: bi('Проверка по модулю 7', 'Module 7 check'),
  summary: bi(
    'Короткая проверка по всему модулю: путь запроса через проверку документа, права и правила допуска, какой участок дал какой ответ, вопрос о правах программы, выбор между политикой, ролью и вебхуком, группы из OIDC. В конце ссылка на экзамен модуля.',
    'A short check over the whole module: a request’s path through the document check, the permissions and the admission rules, which part gave which answer, a question about a program’s permissions, the choice between a policy, a role and a webhook, groups from OIDC. At the end, a link to the module exam.',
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
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.exam.m07). На экзамене шесть карточек из трекера, и у пяти из них свой кластер. Два обязательных задания нужно решить, а всего набрать не меньше 70 процентов; одна карточка требует того, чего в курсе не было, и решается по документации. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the check is passed, go on to the [module exam](#/exam/deep.exam.m07). The exam has six cards from the tracker, five of them with a cluster of their own. The two mandatory tasks must be solved, and the total must reach 70 percent; one card asks for something the course did not show and is solved with the documentation. The kubectl help, `kubectl explain` and the kubernetes.io pages are open. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};
