// The module exam of module 7, deep.exam.m07 (design/10 §6.1): six cards from
// the tracker, five on their own cluster; two critical tasks, a beyond-the-
// course task found in the documentation (a policy on UPDATE that compares
// with oldObject), pools so that a retake after 24 hours gets another
// variant, and an explain question.

import { bi } from '../../../core/i18n';
import type { Exam, Facts } from '../../../core/types';
import { mcq, options } from '../shared';
import { GUARD_WEBHOOK, SIDECAR_WEBHOOK } from './files';
import { restrictedReady } from './lab-restricted';
import { cluster, may, nsLabels, obj, objs, sa } from './shared';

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

type Selector = { matchLabels?: Record<string, string>; matchExpressions?: { key: string; operator: string; values?: string[] }[] };
/** Does a label selector pick a namespace? An absent selector picks every namespace, as on the API server. */
const selects = (sel: Selector | undefined, labels: Record<string, string>) =>
  Object.entries(sel?.matchLabels ?? {}).every(([k, v]) => labels[k] === v)
  && (sel?.matchExpressions ?? []).every((e) => (e.operator === 'In' ? (e.values ?? []).includes(labels[e.key]) : e.operator === 'NotIn' ? !(e.values ?? []).includes(labels[e.key]) : e.operator === 'Exists' ? e.key in labels : !(e.key in labels)));
/** The Deny bindings of the cluster pick `ns` and leave `other` alone. */
const onlyIn = (f: Facts | undefined, ns: string, other: string) => {
  const deny = objs(f, 'ValidatingAdmissionPolicyBinding').filter((b) => (b.spec?.validationActions ?? []).includes('Deny'));
  const picks = (b: (typeof deny)[number], n: string) => selects(b.spec?.matchResources?.namespaceSelector, { ...nsLabels(f, n), 'kubernetes.io/metadata.name': n });
  return deny.some((b) => picks(b, ns)) && !deny.some((b) => picks(b, other));
};
const created = (o: { metadata?: { creationTimestamp?: string } } | undefined) => Date.parse(o?.metadata?.creationTimestamp ?? '') || 0;
/** A Deployment named `name` in shop created no earlier than the newest policy: the policy let it in. */
const admittedAfter = (f: Facts | undefined, name: string, check: (d: NonNullable<ReturnType<typeof obj>>) => boolean) => {
  const d = obj(f, 'Deployment', name, 'shop');
  const newest = Math.max(0, ...objs(f, 'ValidatingAdmissionPolicy').map(created));
  return !!d && check(d) && newest > 0 && created(d) >= newest;
};
const wideBinding = (other: string) => ({ if: (f: Facts) => objs(f, 'ValidatingAdmissionPolicyBinding').some((b) => (b.spec?.validationActions ?? []).includes('Deny') && selects(b.spec?.matchResources?.namespaceSelector, { ...nsLabels(f, other), 'kubernetes.io/metadata.name': other })), say: bi(`Привязка политики действует и в \`${other}\`, а карточка просит правило только для одного пространства имён. Выберите пространство имён в \`matchResources.namespaceSelector\` привязки.`, `The policy’s binding also acts in \`${other}\`, while the card asks for a rule in one namespace only. Pick the namespace in the binding’s \`matchResources.namespaceSelector\`.`) });

const REPORTER = sa('shop', 'reporter');
const BACKUP = sa('blog', 'backup');

export const M07_EXAM: Exam = {
  id: 'deep.exam.m07',
  block: 'deep',
  title: bi('Экзамен модуля 7: дежурство у входа в кластер', 'Module 7 exam: on duty at the cluster’s entrance'),
  intro: bi(
    'Перед вами шесть карточек из трекера, и у пяти из них свой кластер. Выясните, на каком участке пути запроса дело: документ, права или правила допуска, и сделайте то, что просит карточка, не больше. Лишние права и лишние правила засчитываются как ошибка. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Одна карточка требует того, чего в курсе не было: ответ найдётся на странице kubernetes.io о ValidatingAdmissionPolicy. Задания проверяются по состоянию кластера, а там, где карточка просит показать отказ, — по ответу сервера в терминале.',
    'Six cards from the tracker, five of them with a cluster of their own. Find out which part of the request’s path is at stake: the document, the permissions or the admission rules, and do what the card asks, no more. Extra permissions and extra rules count as mistakes. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. One card asks for something the course did not show: the answer is on the kubernetes.io page about ValidatingAdmissionPolicy. Tasks are checked by the state of the cluster, and where a card asks to show a refusal, by the server’s answer in the terminal.',
  ),
  story: bi(
    'Вы дежурите в платформенной команде. За смену пришли заявки на права, просьба службы безопасности, жалоба команды магазина и вопрос от новичка.',
    'You are on duty in the platform team. During the shift came requests for permissions, a request from the security team, a complaint from the shop team and a question from a newcomer.',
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
        prompt: bi('Карточка «Права для отчётов». Программе отчётов, ServiceAccount `shop/reporter`, нужно читать поды и ConfigMap в `shop` (глаголы `get` и `list`). Больше ничего: ни изменений, ни Secret, ни других пространств имён.', 'Card “Permissions for the reports”. The reports program, the ServiceAccount `shop/reporter`, needs to read pods and ConfigMaps in `shop` (the verbs `get` and `list`). Nothing more: no changes, no Secrets, no other namespaces.'),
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
        prompt: bi('Карточка «Права для резервного копирования». Программе копирования, ServiceAccount `blog/backup`, нужно читать Secret и ConfigMap в `blog` (глаголы `get` и `list`). Больше ничего: ни изменений, ни подов, ни других пространств имён.', 'Card “Permissions for the backup”. The backup program, the ServiceAccount `blog/backup`, needs to read Secrets and ConfigMaps in `blog` (the verbs `get` and `list`). Nothing more: no changes, no pods, no other namespaces.'),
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
        check: { when: (f) => onlyIn(f, 'shop', 'blog'), stdout: /ValidatingAdmissionPolicy '[^']+' with binding '[^']+' denied request: at most 3 replicas/, fail: [wideBinding('blog')] },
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
        check: { when: (f) => onlyIn(f, 'blog', 'shop'), stdout: /ValidatingAdmissionPolicy '[^']+' with binding '[^']+' denied request: pods need an owner label/, fail: [wideBinding('shop')] },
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
        real: { images: ['trainer/web:8080'] },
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
        real: { images: ['trainer/web:1.0'] },
      },
    },
    {
      id: 'webhook',
      weight: 15,
      pool: 'webhook',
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
      id: 'webhook-sidecar',
      weight: 15,
      pool: 'webhook',
      kind: 'task',
      setup: cluster({ namespaces: ['shop'], manifests: [SIDECAR_WEBHOOK, deployment('shop', 'web', 'trainer/web:1.0')] }),
      task: {
        id: 'x-webhook-sidecar',
        prompt: bi('Карточка «У выкладки нет подов». Deployment `web` в `shop` создан, но подов у него нет. Программы, которая добавляла в поды контейнер-помощник, в кластере больше нет и не будет. Добейтесь, чтобы у Deployment `web` появились поды, и уберите причину, а не обходите её.', 'Card “The rollout has no pods”. The Deployment `web` in `shop` exists but has no pods. The program that added a helper container to pods is gone from the cluster for good. Get pods for the Deployment `web`, and remove the cause rather than work around it.'),
        check: { when: (f) => pods(f, 'shop', 'web').length > 0 && objs(f, 'MutatingWebhookConfiguration').length === 0 },
        concepts: ['deep.webhook', 'deep.failure-policy'],
        real: { images: ['trainer/web:1.0'] },
      },
    },
    {
      id: 'immutable',
      weight: 10,
      beyond: true,
      pool: 'immutable',
      kind: 'task',
      setup: cluster({ namespaces: ['shop'], manifests: [deployment('shop', 'cart', 'trainer/web:1.0')] }),
      task: {
        id: 'x-immutable',
        prompt: bi('Карточка «Метку команды нельзя переписать». У Deployment в `shop` метку `team` можно поставить при создании, но нельзя поменять потом: изменение должно получать отказ с сообщением `the team label cannot be changed`. Создайте после политики Deployment `cart2` из образа `trainer/web:1.0` с меткой `team=shop`: политика должна его пропустить. Покажите отказ: попробуйте поменять метку `team` у Deployment `cart`. Как сравнить новое значение со старым, написано на странице kubernetes.io о ValidatingAdmissionPolicy.', 'Card “The team label cannot be rewritten”. On Deployments in `shop` the label `team` may be set at creation but not changed later: a change must be refused with the message `the team label cannot be changed`. After the policy, create the Deployment `cart2` from the image `trainer/web:1.0` with the label `team=shop`: the policy must let it in. Show the refusal: try to change the label `team` of the Deployment `cart`. How to compare the new value with the old one is written on the kubernetes.io page about ValidatingAdmissionPolicy.'),
        check: { when: (f) => obj(f, 'Deployment', 'cart', 'shop')?.metadata?.labels?.team === 'shop' && admittedAfter(f, 'cart2', (d) => d.metadata?.labels?.team === 'shop'), stdout: /denied request: the team label cannot be changed/ },
        concepts: ['deep.vap', 'deep.cel'],
        real: { images: ['trainer/web:1.0'] },
      },
    },
    {
      id: 'immutable-owner',
      weight: 10,
      beyond: true,
      pool: 'immutable',
      kind: 'task',
      setup: cluster({ namespaces: ['shop'], manifests: [deployment('shop', 'cart', 'trainer/web:1.0').replace('  labels:\n    team: shop\n', '  annotations:\n    owner: anna\n')] }),
      task: {
        id: 'x-immutable-owner',
        prompt: bi('Карточка «Владельца нельзя переписать». У Deployment в `shop` аннотацию `owner` можно поставить при создании, но нельзя поменять потом: изменение должно получать отказ с сообщением `the owner annotation cannot be changed`. Создайте после политики Deployment `cart2` из образа `trainer/web:1.0` с аннотацией `owner=anna`: политика должна его пропустить. Покажите отказ: попробуйте поменять аннотацию `owner` у Deployment `cart`. Как сравнить новое значение со старым, написано на странице kubernetes.io о ValidatingAdmissionPolicy.', 'Card “The owner cannot be rewritten”. On Deployments in `shop` the annotation `owner` may be set at creation but not changed later: a change must be refused with the message `the owner annotation cannot be changed`. After the policy, create the Deployment `cart2` from the image `trainer/web:1.0` with the annotation `owner=anna`: the policy must let it in. Show the refusal: try to change the annotation `owner` of the Deployment `cart`. How to compare the new value with the old one is written on the kubernetes.io page about ValidatingAdmissionPolicy.'),
        check: { when: (f) => obj(f, 'Deployment', 'cart', 'shop')?.metadata?.annotations?.owner === 'anna' && admittedAfter(f, 'cart2', (d) => d.metadata?.annotations?.owner === 'anna'), stdout: /denied request: the owner annotation cannot be changed/ },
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
          [bi('Для проверок безопасности это опасно: пока вебхук недоступен, в кластер попадает всё, что он должен был не пустить. `Ignore` подходит для необязательных правил, а для важных лучше политика, которую выполняет сам сервер.', 'For security checks it is dangerous: while the webhook is unreachable, everything it should have kept out gets into the cluster. `Ignore` suits optional rules, and important ones are better as a policy the server runs itself.'), bi('Отказоустойчивость вебхука и строгость правила тянут в разные стороны. Политика на CEL снимает выбор: ей нечему отказать.', 'A webhook’s availability and a rule’s strictness pull in opposite directions. A CEL policy removes the choice: there is no separate program that can go down.')],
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
        bi('401 значит, что сервер не узнал отправителя: документ недействителен, подпись чужая, срок истёк или учётная запись удалена', '401 means the server did not recognise the sender: the document is invalid, with a foreign signature, expired, or its account deleted'),
        bi('запрос совсем без документа по умолчанию становится анонимным пользователем `system:anonymous` и получает 403', 'a request with no document at all becomes the anonymous user `system:anonymous` by default and gets 403'),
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
