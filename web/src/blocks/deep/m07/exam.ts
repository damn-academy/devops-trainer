// The module exam of module 7, deep.exam.m07 (design/10 §6.1): six cards from
// the tracker, five on their own cluster; two critical tasks, a beyond-the-
// course task found in the documentation (a policy on UPDATE that compares
// with oldObject), pools so that a retake after 24 hours gets another
// variant, and an explain question.

import { bi } from '../../../core/i18n';
import type { Exam, Facts } from '../../../core/types';
import { mcq, options } from '../shared';
import { GUARD_WEBHOOK } from './files';
import { restrictedReady } from './lab-restricted';
import { cluster, may, nsLabels, obj, objs, PSA_REAL, sa } from './shared';

const PSA = 'pod-security.kubernetes.io';
const deployment = (ns: string, name: string, image: string, extra = '') => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${name}
  namespace: ${ns}
  labels:
    team: ${ns}
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ${name}
  template:
    metadata:
      labels:
        app: ${name}
    spec:${extra}
      containers:
      - name: ${name}
        image: ${image}
`;
const readyPods = (f: Facts | undefined, ns: string, app: string) => ((f as unknown as { k8s?: { pods: { ns: string; labels: Record<string, string>; ready: boolean }[] } })?.k8s?.pods ?? []).filter((p) => p.ns === ns && p.labels.app === app && p.ready).length;
const pods = (f: Facts | undefined, ns: string, app: string) => objs(f, 'Pod', ns).filter((p) => p.metadata?.labels?.app === app && !p.metadata?.deletionTimestamp);

const REPORTER = sa('shop', 'reporter');
const BACKUP = sa('blog', 'backup');

export const M07_EXAM: Exam = {
  id: 'deep.exam.m07',
  block: 'deep',
  title: bi('Экзамен модуля 7: дежурство у входа в кластер', 'Module 7 exam: on duty at the cluster’s entrance'),
  intro: bi(
    'Перед вами шесть карточек из трекера, и у пяти из них свой кластер. Выясните, на каком участке пути запроса дело: документ, права или правила допуска, и сделайте то, что просит карточка, не больше. Лишние права и лишние правила засчитываются как ошибка. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Одна карточка требует того, чего в курсе не было: ответ найдётся на странице kubernetes.io о ValidatingAdmissionPolicy. Задания проверяются по состоянию кластера, а там, где карточка просит показать отказ, — по ответу сервера в терминале.',
    'Six cards from the tracker, five of them with a cluster of their own. Find out which part of the request’s path is at stake: the document, the rights or the admission rules, and do what the card asks, no more. Extra rights and extra rules count as mistakes. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. One card asks for something the course did not show: the answer is on the kubernetes.io page about ValidatingAdmissionPolicy. Tasks are checked by the state of the cluster, and where a card asks to show a refusal, by the server’s answer in the terminal.',
  ),
  story: bi(
    'Вы дежурите в платформенной команде. За смену пришли заявки на права, просьба службы безопасности, жалоба команды магазина и вопрос от новичка.',
    'You are on duty in the platform team. During the shift came requests for rights, a request from the security team, a complaint from the shop team and a question from a newcomer.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    {
      id: 'rights',
      weight: 25,
      critical: true,
      pool: 'rights',
      kind: 'task',
      setup: cluster({ namespaces: ['shop', 'blog'], kubectl: ['kubectl -n shop create serviceaccount reporter'] }),
      task: {
        id: 'x-rights',
        prompt: bi('Карточка «Права для отчётов». Программе отчётов, ServiceAccount `shop/reporter`, нужно читать поды и ConfigMap в `shop` (глаголы `get` и `list`). Больше ничего: ни изменений, ни Secret, ни других пространств имён.', 'Card “Rights for the reports”. The reports program, the ServiceAccount `shop/reporter`, needs to read pods and ConfigMaps in `shop` (the verbs `get` and `list`). Nothing more: no changes, no Secrets, no other namespaces.'),
        check: {
          when: (f) => ['pods', 'configmaps'].every((r) => ['get', 'list'].every((v) => may(f, REPORTER, v, r, 'shop'))) && !may(f, REPORTER, 'delete', 'pods', 'shop') && !may(f, REPORTER, 'update', 'configmaps', 'shop') && !may(f, REPORTER, 'get', 'secrets', 'shop') && !may(f, REPORTER, 'list', 'pods', 'blog'),
        },
        concepts: ['deep.role', 'deep.role-binding', 'deep.service-account'],
      },
    },
    {
      id: 'rights-backup',
      weight: 25,
      critical: true,
      pool: 'rights',
      kind: 'task',
      setup: cluster({ namespaces: ['shop', 'blog'], kubectl: ['kubectl -n blog create serviceaccount backup'] }),
      task: {
        id: 'x-rights-backup',
        prompt: bi('Карточка «Права для резервного копирования». Программе копирования, ServiceAccount `blog/backup`, нужно читать Secret и ConfigMap в `blog` (глаголы `get` и `list`). Больше ничего: ни изменений, ни подов, ни других пространств имён.', 'Card “Rights for the backup”. The backup program, the ServiceAccount `blog/backup`, needs to read Secrets and ConfigMaps in `blog` (the verbs `get` and `list`). Nothing more: no changes, no pods, no other namespaces.'),
        check: {
          when: (f) => ['secrets', 'configmaps'].every((r) => ['get', 'list'].every((v) => may(f, BACKUP, v, r, 'blog'))) && !may(f, BACKUP, 'delete', 'secrets', 'blog') && !may(f, BACKUP, 'list', 'pods', 'blog') && !may(f, BACKUP, 'get', 'secrets', 'shop'),
        },
        concepts: ['deep.role', 'deep.role-binding', 'deep.service-account'],
      },
    },
    {
      id: 'policy',
      weight: 20,
      pool: 'policy',
      kind: 'task',
      setup: cluster({ namespaces: ['shop', 'blog'] }),
      task: {
        id: 'x-policy',
        prompt: bi('Карточка «Не больше трёх реплик». В `shop` и только в нём Deployment не должны получать больше трёх реплик, а отказ должен приходить с сообщением `at most 3 replicas`. Покажите отказ: попробуйте создать в `shop` Deployment с четырьмя репликами.', 'Card “No more than three replicas”. In `shop`, and only there, Deployments must not get more than three replicas, and the refusal must come with the message `at most 3 replicas`. Show the refusal: try to create a Deployment with four replicas in `shop`.'),
        check: { when: (f) => objs(f, 'ValidatingAdmissionPolicyBinding').some((b) => (b.spec?.validationActions ?? []).includes('Deny')), stdout: /ValidatingAdmissionPolicy '[^']+' with binding '[^']+' denied request: at most 3 replicas/ },
        concepts: ['deep.vap', 'deep.cel'],
      },
    },
    {
      id: 'policy-owner',
      weight: 20,
      pool: 'policy',
      kind: 'task',
      setup: cluster({ namespaces: ['shop', 'blog'] }),
      task: {
        id: 'x-policy-owner',
        prompt: bi('Карточка «У каждого пода есть владелец». В `blog` и только в нём новые поды без метки `owner` должны получать отказ с сообщением `pods need an owner label`. Покажите отказ: попробуйте создать в `blog` под без этой метки.', 'Card “Every pod has an owner”. In `blog`, and only there, new pods without the label `owner` must be refused with the message `pods need an owner label`. Show the refusal: try to create a pod without this label in `blog`.'),
        check: { when: (f) => objs(f, 'ValidatingAdmissionPolicyBinding').some((b) => (b.spec?.validationActions ?? []).includes('Deny')), stdout: /ValidatingAdmissionPolicy '[^']+' with binding '[^']+' denied request: pods need an owner label/ },
        concepts: ['deep.vap', 'deep.cel'],
      },
    },
    {
      id: 'psa',
      weight: 20,
      critical: true,
      pool: 'psa',
      kind: 'task',
      setup: cluster({ namespaces: ['pay'], manifests: [deployment('pay', 'pay', 'trainer/web:8080')] }),
      task: {
        id: 'x-psa',
        prompt: bi('Карточка «Платежи на restricted». Служба безопасности просит уровень restricted в режиме enforce для пространства имён `pay`. Deployment `pay` должен продолжать работать двумя готовыми подами, которые проходят этот уровень. Образ слушает порт 8080.', 'Card “Payments on restricted”. The security team asks for the restricted level in enforce mode on the namespace `pay`. The Deployment `pay` must keep running with two ready pods that pass this level. The image listens on port 8080.'),
        check: { when: (f) => nsLabels(f, 'pay')[`${PSA}/enforce`] === 'restricted' && readyPods(f, 'pay', 'pay') === 2 && pods(f, 'pay', 'pay').every(restrictedReady) },
        concepts: ['deep.psa', 'deep.pss-levels'],
        real: PSA_REAL(['trainer/web:8080']),
      },
    },
    {
      id: 'psa-baseline',
      weight: 20,
      critical: true,
      pool: 'psa',
      kind: 'task',
      setup: cluster({ namespaces: ['tools'], manifests: [deployment('tools', 'metrics', 'trainer/web:1.0', '\n      hostPID: true')] }),
      task: {
        id: 'x-psa-baseline',
        prompt: bi('Карточка «Инструменты на baseline». Служба безопасности просит уровень baseline в режиме enforce для пространства имён `tools`. Deployment `metrics` зачем-то видит процессы узла (`hostPID: true`), хотя ему это не нужно; он должен продолжать работать двумя готовыми подами, которые проходят baseline.', 'Card “Tools on baseline”. The security team asks for the baseline level in enforce mode on the namespace `tools`. The Deployment `metrics` sees the node’s processes (`hostPID: true`) for no reason; it must keep running with two ready pods that pass baseline.'),
        check: { when: (f) => nsLabels(f, 'tools')[`${PSA}/enforce`] === 'baseline' && readyPods(f, 'tools', 'metrics') === 2 && pods(f, 'tools', 'metrics').every((p) => !p.spec?.hostPID) },
        concepts: ['deep.psa', 'deep.pss-levels'],
        real: PSA_REAL(['trainer/web:1.0']),
      },
    },
    {
      id: 'webhook',
      weight: 15,
      kind: 'task',
      setup: cluster({ namespaces: ['shop'], manifests: [GUARD_WEBHOOK] }),
      task: {
        id: 'x-webhook',
        prompt: bi('Карточка «Выкладка магазина не проходит». В `shop` не создаётся Deployment `web` из образа `trainer/web:1.0`. Программы, которая раньше проверяла Deployment, в кластере больше нет и не будет. Добейтесь, чтобы Deployment `web` был создан, и уберите причину, а не обходите её.', 'Card “The shop’s rollout fails”. In `shop` the Deployment `web` from the image `trainer/web:1.0` is not created. The program that used to check Deployments is gone from the cluster for good. Get the Deployment `web` created, and remove the cause rather than work around it.'),
        check: { when: (f) => !!obj(f, 'Deployment', 'web', 'shop') && objs(f, 'ValidatingWebhookConfiguration').length === 0 },
        concepts: ['deep.webhook', 'deep.failure-policy'],
        real: { images: ['trainer/web:1.0'] },
      },
    },
    {
      id: 'immutable',
      weight: 10,
      beyond: true,
      kind: 'task',
      setup: cluster({ namespaces: ['shop'], manifests: [deployment('shop', 'cart', 'trainer/web:1.0')] }),
      task: {
        id: 'x-immutable',
        prompt: bi('Карточка «Метку команды нельзя переписать». У Deployment в `shop` метку `team` можно поставить при создании, но нельзя поменять потом: изменение должно получать отказ с сообщением `the team label cannot be changed`. Покажите отказ: попробуйте поменять метку `team` у Deployment `cart`. Как сравнить новое значение со старым, написано на странице kubernetes.io о ValidatingAdmissionPolicy.', 'Card “The team label cannot be rewritten”. On Deployments in `shop` the label `team` may be set at creation but not changed later: a change must be refused with the message `the team label cannot be changed`. Show the refusal: try to change the label `team` of the Deployment `cart`. How to compare the new value with the old one is written on the kubernetes.io page about ValidatingAdmissionPolicy.'),
        check: { when: (f) => obj(f, 'Deployment', 'cart', 'shop')?.metadata?.labels?.team === 'shop', stdout: /denied request: the team label cannot be changed/ },
        concepts: ['deep.vap', 'deep.cel'],
        real: { images: ['trainer/web:1.0'] },
      },
    },
    {
      id: 'newcomer',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'deep.q.m07-exam-ignore',
        bi('Карточка «Почему бы не Ignore». Новичок предлагает поставить всем вебхукам `failurePolicy: Ignore`, «чтобы кластер больше никогда не вставал». Что вы ответите?', 'Card “Why not Ignore”. A newcomer suggests setting `failurePolicy: Ignore` on all webhooks “so that the cluster never gets stuck again”. What do you answer?'),
        options(
          [bi('Для проверок безопасности это опасно: пока вебхук недоступен, в кластер попадает всё, что он должен был не пустить. `Ignore` подходит для необязательных правил, а для важных лучше политика, которую выполняет сам сервер.', 'For security checks it is dangerous: while the webhook is unreachable, everything it should have kept out gets into the cluster. `Ignore` suits optional rules, and important ones are better as a policy the server runs itself.'), bi('Отказоустойчивость вебхука и строгость правила тянут в разные стороны. Политика на CEL снимает выбор: ей нечему отказать.', 'A webhook’s availability and a rule’s strictness pull in opposite directions. A CEL policy removes the choice: there is nothing to fail.')],
          [bi('Хорошая мысль: `Ignore` ничем не хуже `Fail`, только надёжнее.', 'A good idea: `Ignore` is no worse than `Fail`, only more reliable.'), bi('С `Ignore` правило перестаёт действовать как раз тогда, когда его программа недоступна, а это может быть и атакой.', 'With `Ignore` the rule stops working exactly when its program is unreachable, and that may be an attack.')],
          [bi('`Ignore` не поможет: при недоступном вебхуке сервер всё равно отклоняет запрос.', '`Ignore` will not help: with an unreachable webhook the server rejects the request anyway.'), bi('Наоборот: с `Ignore` сервер пропускает запрос, если вебхук не ответил.', 'On the contrary: with `Ignore` the server lets the request through if the webhook did not answer.')],
        ),
        ['deep.failure-policy', 'deep.webhook'],
      ),
    },
  ],
  explain: [
    {
      id: 'why-401-403',
      prompt: bi('Объясните, чем ответ 401 отличается от ответа 403 и где искать причину каждого.', 'Explain how a 401 answer differs from a 403 answer and where to look for the cause of each.'),
      keyPoints: [
        bi('401 значит, что сервер не узнал отправителя: документ отсутствует, истёк или выписан не этим кластером', '401 means the server did not recognise the sender: the document is missing, expired or issued by another cluster'),
        bi('403 значит, что отправитель узнан, но RBAC не разрешил действие', '403 means the sender is known but RBAC did not allow the action'),
        bi('причину 401 ищут в kubeconfig и документе, причину 403 — в ролях и привязках через `kubectl auth can-i`', 'the cause of 401 is in kubeconfig and the document, the cause of 403 in roles and bindings, through `kubectl auth can-i`'),
      ],
    },
    {
      id: 'policy-or-webhook',
      prompt: bi('Объясните, когда правило допуска стоит писать политикой на CEL, а когда вебхуком.', 'Explain when an admission rule is best written as a CEL policy and when as a webhook.'),
      keyPoints: [
        bi('политику выполняет сам API-сервер: нет отдельной программы и похода по сети', 'the API server runs a policy itself: no separate program and no network trip'),
        bi('вебхук нужен, когда правилу нужны внешние данные или логика сложнее выражения', 'a webhook is needed when the rule needs outside data or logic beyond an expression'),
        bi('у вебхука есть выбор `failurePolicy` между остановкой кластера и пропуском непроверенного', 'a webhook brings the `failurePolicy` choice between stopping the cluster and letting unchecked objects in'),
      ],
    },
  ],
};
