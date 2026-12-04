// Practice lesson of module 7: a webhook whose program is gone stops pods in
// every namespace; find it, remove it and put its rule back as a policy the
// API server runs itself (see lab-common.ts).

import { bi } from '../../../core/i18n';
import { lab } from './lab-common';
import { cluster, obj, objs, step, text } from './shared';

/** The webhook of a removed image checker: no tags `latest`, on every pod. */
export const TAG_GUARD = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingWebhookConfiguration
metadata:
  name: tag-guard
webhooks:
- name: tag-guard.policy.example.com
  admissionReviewVersions: ["v1"]
  sideEffects: None
  failurePolicy: Fail
  timeoutSeconds: 5
  clientConfig:
    service:
      namespace: policy
      name: tag-guard
      path: /validate
  rules:
  - apiGroups: [""]
    apiVersions: ["v1"]
    operations: ["CREATE"]
    resources: ["pods"]
`;

/** What the removed checker did, in its README. */
export const TAG_GUARD_README = `tag-guard: refuses pods whose containers use an image with the tag :latest
message: "images must not use the tag latest"
`;

export const SHOP_WEB = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: trainer/web:1.0
`;

/** The skeleton of the replacement policy: the learner writes the expression. */
export const TAG_POLICY = `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: no-latest
spec:
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE"]
      resources: ["pods"]
  validations:
  - expression: "true"
    message: "images must not use the tag latest"
    reason: Forbidden
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: no-latest
spec:
  policyName: no-latest
  validationActions: [Deny]
`;

export const labWebhookOutage = lab('deep.m07.lab-webhook-outage', ['Лабораторная: кластер перестал создавать поды', 'Lab: the cluster stopped creating pods'], 25, ['deep.webhook', 'deep.failure-policy', 'deep.vap', 'deep.cel'], ['mutating-webhooks', 'Штамп и внешний проверяющий: MutatingAdmissionPolicy и вебхуки', 'The stamp and the external validator: MutatingAdmissionPolicy and webhooks'], [
  text(
    'situation',
    'В понедельник команда магазина пишет: Deployment `web` в `shop` применён, а подов нет. В пятницу платформенная команда удалила программу `tag-guard`, которая не пускала образы с тегом `latest`, и обещала, что правило будет работать дальше уже без неё. Её описание лежит в файле `tag-guard.txt`, а заготовка политики на замену — в `tag-policy.yaml`. Найдите, что держит поды, верните магазину два работающих пода и сохраните правило о теге `latest` так, чтобы его проверял сам API-сервер.',
    'On Monday the shop team writes: the Deployment `web` in `shop` is applied, and there are no pods. On Friday the platform team removed the program `tag-guard`, which kept out images with the tag `latest`, and promised the rule would keep working without it. Its description is in the file `tag-guard.txt`, and a draft replacement policy in `tag-policy.yaml`. Find what holds the pods back, give the shop two running pods back, and keep the rule about the tag `latest` so that the API server itself checks it.',
    'hook',
  ),
  step('lab', cluster({ namespaces: ['shop'], manifests: [TAG_GUARD, SHOP_WEB], files: { 'tag-guard.txt': TAG_GUARD_README, 'tag-policy.yaml': TAG_POLICY } }), [
    {
      id: 'cause',
      prompt: bi('Найдена причина: события набора реплик `web` в `shop` говорят, что серверу не удалось вызвать вебхук `tag-guard.policy.example.com`.', 'The cause is found: the events of the `web` ReplicaSet in `shop` say the server could not call the webhook `tag-guard.policy.example.com`.'),
      check: { stdout: /FailedCreate[\s\S]*failed calling webhook "tag-guard\.policy\.example\.com"/ },
      chips: 'kubectl -n shop get deployment web; kubectl -n shop get events --field-selector=reason=FailedCreate',
      concepts: ['deep.webhook'],
    },
    {
      id: 'running',
      prompt: bi('У Deployment `web` в `shop` два готовых пода, а конфигурации вебхука `tag-guard`, чья программа удалена, в кластере больше нет.', 'The Deployment `web` in `shop` has two ready pods, and the configuration of the webhook `tag-guard`, whose program was removed, is no longer in the cluster.'),
      check: {
        when: (f) => !obj(f, 'ValidatingWebhookConfiguration', 'tag-guard') && ((f as unknown as { k8s?: { pods: { ns: string; labels: Record<string, string>; ready: boolean }[] } })?.k8s?.pods ?? []).filter((p) => p.ns === 'shop' && p.labels.app === 'web' && p.ready).length >= 2,
        fail: [{ if: (f) => !!obj(f, 'ValidatingWebhookConfiguration', 'tag-guard'), say: bi('Поды появились, но вебхук `tag-guard` остался. С `failurePolicy: Ignore` сервер продолжает звать несуществующую программу при каждом создании пода; конфигурацию нужно удалить.', 'The pods appeared, but the webhook `tag-guard` stayed. With `failurePolicy: Ignore` the server keeps calling a missing program on every pod creation; the configuration has to be deleted.') }],
      },
      chips: 'kubectl get validatingwebhookconfigurations; kubectl -n shop get pods -l app=web',
      hints: {
        H1: bi('Набор реплик повторяет попытки сам, но не сразу. Если поды не появились за минуту, перезапустите выкладку: `kubectl -n shop rollout restart deployment web`.', 'The ReplicaSet retries by itself, but not at once. If the pods do not appear within a minute, restart the rollout: `kubectl -n shop rollout restart deployment web`.'),
        H2: bi('Программы проверки нет, поэтому её конфигурацию удаляют: `kubectl delete validatingwebhookconfiguration tag-guard`.', 'The checking program is gone, so its configuration is deleted: `kubectl delete validatingwebhookconfiguration tag-guard`.'),
      },
      concepts: ['deep.webhook'],
      real: { images: ['trainer/web:1.0'] },
    },
    {
      id: 'policy',
      prompt: bi('Правило о теге `latest` снова действует, но уже без вебхука: под с образом `trainer/web:latest` отклоняет ValidatingAdmissionPolicy с сообщением `images must not use the tag latest`.', 'The rule about the tag `latest` works again, now without a webhook: a pod with the image `trainer/web:latest` is rejected by a ValidatingAdmissionPolicy with the message `images must not use the tag latest`.'),
      check: {
        when: (f) => !obj(f, 'ValidatingWebhookConfiguration', 'tag-guard') && objs(f, 'ValidatingAdmissionPolicy').length > 0,
        stdout: /ValidatingAdmissionPolicy '[^']+' with binding '[^']+' denied request: images must not use the tag latest/,
      },
      chips: 'edit tag-policy.yaml',
      hints: {
        H1: bi('В заготовке всё готово, кроме выражения на тринадцатой строке. Привязка без `matchResources` действует во всех пространствах имён.', 'The draft has everything but the expression on line thirteen. A binding without `matchResources` acts in every namespace.'),
        H2: bi('Выражение: `object.spec.containers.all(c, !c.image.endsWith(\':latest\'))`.', 'The expression: `object.spec.containers.all(c, !c.image.endsWith(\':latest\'))`.'),
      },
      concepts: ['deep.vap', 'deep.cel', 'deep.webhook'],
    },
  ]),
  text(
    'after',
    'Вебхук с `failurePolicy: Fail` пережил свою программу и остановил создание подов во всех пространствах имён: в этом кластере ему не ограничили охват `namespaceSelector`. Правило, которое он проверял, укладывается в одно выражение CEL, поэтому вебхук ему не нужен: политику выполняет сам API-сервер, и отдельной программы, которая может упасть, у неё нет. Удалить конфигурацию удалось, хотя вебхук был недоступен: запросы к самим ValidatingWebhookConfiguration и MutatingWebhookConfiguration сервер вебхукам не отправляет. Когда программу с вебхуком удаляют, её конфигурацию удаляют тем же шагом; надёжнее всего, если и то и другое ставит и убирает один и тот же манифест.',
    'A webhook with `failurePolicy: Fail` outlived its program and stopped pod creation in every namespace: in this cluster its reach was not limited with `namespaceSelector`. The rule it checked fits into one CEL expression, so it needs no webhook: the API server runs the policy itself, and there is no separate program that can go down. The configuration could be deleted although the webhook was down: the server does not send requests to ValidatingWebhookConfiguration and MutatingWebhookConfiguration objects to webhooks. When a program with a webhook is removed, its configuration is removed in the same step; it is safest when one manifest installs and removes both.',
    'review',
  ),
]);
