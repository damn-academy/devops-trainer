// Module 7, lesson 5 «Штамп и внешний проверяющий: MutatingAdmissionPolicy и
// вебхуки» (text.ru.md, Урок 5). Core idea: before the sieve stands a stamp
// that fills fields in the form, so the sieve checks the stamped form. When a
// rule needs more than a CEL expression, the window sends the form over the
// network to an external validator (a webhook), and if that checker is away,
// failurePolicy decides whether the window stops or waves forms through.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { GUARD_WEBHOOK, NEED_TEAM, TEAM_STAMP } from './files';
import { M, src } from './sources';
import { cluster, figure, look, obj, quiz, step, summary, text } from './shared';
import { INTRO } from './intros';

export const MUTATING_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m07-map-then-vap',
    bi('В пространстве имён действуют две политики. MutatingAdmissionPolicy проставляет каждому поду `securityContext.runAsNonRoot: true`, а ValidatingAdmissionPolicy отклоняет поды без этого поля. Пройдёт ли под, в манифесте которого поля нет?', 'Two policies act in a namespace. A MutatingAdmissionPolicy sets `securityContext.runAsNonRoot: true` on every pod, and a ValidatingAdmissionPolicy rejects pods without this field. Will a pod whose manifest lacks the field get through?'),
    options(
      [bi('Пройдёт: изменяющие правила работают раньше проверяющих, и проверка видит уже дописанное поле.', 'Yes: mutating rules run before validating ones, and the check sees the field already added.'), bi('Проверяющая политика смотрит на объект, каким он будет записан, а не на то, что прислал автор.', 'The validating policy looks at the object as it will be stored, not at what the author sent.')],
      [bi('Не пройдёт: проверка смотрит на манифест, который прислал автор.', 'No: the check looks at the manifest the author sent.'), bi('К проверяющим правилам приходит объект после всех изменяющих, поэтому поле уже на месте.', 'Validating rules get the object after all mutating ones, so the field is already there.')],
      [bi('Зависит от того, какая из двух политик создана в кластере раньше: сервер выполняет их в порядке создания.', 'It depends on which of the two policies was created in the cluster first: the server runs them in creation order.'), bi('Порядок задаёт не время создания, а вид правила: сначала изменяющие, потом проверка схемы, потом проверяющие.', 'The order is set not by creation time but by the kind of rule: mutating first, then the schema check, then validating.')],
    ),
    ['deep.map', 'deep.admission'],
  ),
  mcq(
    'deep.q.m07-webhook-down',
    bi('Команда удалила программу проверки образов вместе с её сервисом, а ValidatingWebhookConfiguration с `failurePolicy: Fail` на создание подов во всех пространствах имён осталась. Что происходит в кластере?', 'A team removed its image-checking program together with its Service, but the ValidatingWebhookConfiguration with `failurePolicy: Fail` on creating pods in all namespaces stayed. What happens in the cluster?'),
    options(
      [bi('Новые поды не создаются нигде, включая системные: каждый запрос на создание пода отклоняется с ошибкой вызова вебхука.', 'No new pods are created anywhere, system ones included: every request to create a pod is rejected with a webhook call error.'), bi('Сервер не может спросить вебхук, а `Fail` велит в таком случае отклонять. Поэтому у вебхуков исключают системные пространства имён через `namespaceSelector`, а остатки удалённых программ убирают вместе с ними.', 'The server cannot ask the webhook, and `Fail` says to reject in that case. That is why webhooks exclude system namespaces with `namespaceSelector`, and the remains of removed programs are cleaned up with them.')],
      [bi('Ничего: без сервиса сервер считает вебхук выключенным.', 'Nothing: without a Service the server considers the webhook off.'), bi('Сервер так не считает. Пропускать запросы при недоступном вебхуке велит только `failurePolicy: Ignore`.', 'The server does not. Only `failurePolicy: Ignore` says to let requests through when the webhook is unreachable.')],
      [bi('Поды создаются, но остаются в Pending, пока вебхук не вернётся.', 'Pods are created but stay Pending until the webhook is back.'), bi('Вебхук стоит до записи в etcd: отклонённый под не создаётся вовсе, и ждать в Pending нечему.', 'The webhook stands before the write to etcd: a rejected pod is never created, so nothing waits in Pending.')],
    ),
    ['deep.webhook', 'deep.failure-policy'],
  ),
];

const IMG = { images: ['trainer/web:1.0'] };
const pod = (f: Facts | undefined, name: string) => obj(f, 'Pod', name, 'shop');

export const mutatingWebhooks: Lesson = {
  id: 'deep.mutating-webhooks',
  block: 'deep',
  title: bi('Штамп и внешний проверяющий: MutatingAdmissionPolicy и вебхуки', 'The stamp and the external validator: MutatingAdmissionPolicy and webhooks'),
  summary: bi(
    'Изменяющие правила допуска работают до проверяющих и дописывают объект. MutatingAdmissionPolicy делает это выражением CEL внутри API-сервера, а проверяющие политики видят уже изменённый объект. Когда правилу нужна логика сложнее выражения, сервер отправляет объект по сети отдельной программе — вебхуку допуска. Если вебхук недоступен, `failurePolicy: Fail` останавливает всё, что он проверяет, а `Ignore` пропускает непроверенное.',
    'Mutating admission rules run before validating ones and add to the object. A MutatingAdmissionPolicy does that with a CEL expression inside the API server, and validating policies see the changed object. When a rule needs logic beyond an expression, the server sends the object over the network to a separate program, an admission webhook. If the webhook is unreachable, `failurePolicy: Fail` stops everything it checks, and `Ignore` lets unchecked objects through.',
  ),
  introduces: ['deep.map', 'deep.webhook'],
  uses: ['deep.admission', 'deep.vap', 'deep.cel', 'deep.failure-policy', 'deep.service', 'deep.label', 'deep.etcd', 'deep.ssa'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.admission, M.map, M.webhooks, M.webhookGood]),
  sections: [
    text(
      'idea',
      'Вспомните окно приёма из прошлого урока. Перед ситом, которое отбрасывает неправильные бланки, у сотрудника лежит штамп. На каждое заявление от отдела магазина он ставит «отдел: магазин», чтобы заявителю не нужно было писать это самому. Штамп ставится раньше, чем бланк попадает в сито, поэтому сито проверяет уже проштампованный бланк. Правило «на заявлении должен быть отдел» больше не отбрасывает забывчивых: штамп исправил их бланки.\n\nВ кластере роль штампа играют изменяющие правила допуска. Сервер дописывает объекты и сам. Значения по умолчанию из третьего модуля он ставит ещё при разборе запроса, до всех правил допуска, а встроенное правило допуска ServiceAccount из второго урока дописывает в под том с токеном. Свои изменяющие правила платформенная команда пишет объектом [[deep.map|MutatingAdmissionPolicy]]: проставить метку команды, задать запросы ресурсов по умолчанию, добавить в под настройки безопасности.',
      'Recall the front desk of the previous lesson. In front of the sieve that throws out wrong forms, the clerk keeps a stamp. On every application from the shop department they stamp “department: shop”, so the applicant need not write it. The stamp goes on before the form reaches the sieve, so the sieve checks the stamped form. The rule “an application must name a department” no longer throws out the forgetful: the stamp has fixed their forms.\n\nIn a cluster the mutating admission rules play the stamp. The server also adds to objects by itself. It fills in the defaults from module 3 while decoding the request, before any admission rule, and the built-in ServiceAccount admission rule from lesson 2 adds the token volume to a pod. The platform team writes its own mutating rules as a [[deep.map|MutatingAdmissionPolicy]] object: set the team label, set default resource requests, add security settings to a pod.',
      'hook',
    ),
    text(
      'map',
      'MutatingAdmissionPolicy устроена как проверяющая политика: `matchConstraints` выбирает запросы, привязка MutatingAdmissionPolicyBinding включает политику в пространствах имён. Вместо проверок у неё список `mutations`, и каждая правка — выражение CEL, которое возвращает, что дописать. Правка вида `ApplyConfiguration` возвращает кусок объекта, построенный выражением `Object{…}`, и сервер сливает его с объектом запроса: поля из куска заменяют поля объекта, остальные остаются. Правка вида `JSONPatch` возвращает список операций «добавить, заменить, удалить по такому пути». Ниже политика `team-stamp`, которая проставляет каждому новому поду в `shop` метку `team: shop`.\n\nПоле `reinvocationPolicy: Never` говорит, что политику не нужно вызывать второй раз, если объект после неё изменило другое правило. Если изменяющих правил несколько и одно может испортить работу другого, ставят `IfNeeded`, и сервер прогонит политику ещё раз.',
      'A MutatingAdmissionPolicy is built like a validating one: `matchConstraints` chooses the requests, a MutatingAdmissionPolicyBinding switches the policy on in namespaces. Instead of checks it has a list of `mutations`, and each edit is a CEL expression that returns what to add. An `ApplyConfiguration` edit returns a piece of an object built with an `Object{…}` expression, and the server merges it into the request’s object: fields of the piece replace fields of the object, the rest stay. A `JSONPatch` edit returns a list of operations “add, replace, remove at this path”. Below is the policy `team-stamp`, which sets the label `team: shop` on every new pod in `shop`.\n\nThe field `reinvocationPolicy: Never` says the policy need not be called a second time if another rule changed the object after it. If there are several mutating rules and one may spoil another’s work, `IfNeeded` is set, and the server runs the policy again.',
    ),
    figure('team-stamp', TEAM_STAMP.trim()),
    step('stamp-try', cluster({ namespaces: ['shop'], manifests: [NEED_TEAM], files: { 'team-stamp.yaml': TEAM_STAMP } }), [
      {
        id: 'blocked',
        prompt: bi('В `shop` уже действует проверяющая политика `need-team`. Попробуйте создать под `order` из образа `trainer/web:1.0` и прочитайте, почему сервер отказал.', 'The validating policy `need-team` already acts in `shop`. Try to create the pod `order` from the image `trainer/web:1.0` and read why the server refused.'),
        check: { when: (f) => !pod(f, 'order'), stdout: /ValidatingAdmissionPolicy 'need-team' with binding 'need-team-shop' denied request: pods need a team label/ },
        chips: 'kubectl -n shop run order --image=trainer/web:1.0',
        concepts: ['deep.vap'],
      },
      {
        id: 'stamp',
        prompt: bi('Примените изменяющую политику из `team-stamp.yaml` и создайте под `order` ещё раз той же командой. Посмотрите на его метки: откуда взялась `team=shop`?', 'Apply the mutating policy from `team-stamp.yaml` and create the pod `order` again with the same command. Look at its labels: where did `team=shop` come from?'),
        check: { when: (f) => pod(f, 'order')?.metadata?.labels?.team === 'shop' },
        chips: 'kubectl apply -f team-stamp.yaml; kubectl -n shop run order --image=trainer/web:1.0; kubectl -n shop get pod order --show-labels',
        concepts: ['deep.map'],
        real: IMG,
      },
      {
        id: 'override',
        prompt: bi('Проведите через сервер без записи под `other` с меткой `team=blog` и выведите только его метки. Что сделал штамп с меткой, которую поставил автор?', 'Take the pod `other` with the label `team=blog` through the server without a write and print only its labels. What did the stamp do to the label the author set?'),
        check: { when: (f) => !pod(f, 'other'), stdout: /\{"team":"shop"\}/ },
        chips: `kubectl -n shop run other --image=trainer/web:1.0 --labels=team=blog --dry-run=server -o jsonpath='{.metadata.labels}'`,
        concepts: ['deep.map'],
      },
    ]),
    text(
      'override-note',
      'Метку `team=shop` поставила политика `team-stamp`: изменяющие правила работают раньше проверяющих, поэтому `need-team` увидела под уже с меткой. Последний опыт показал свойство слияния `ApplyConfiguration`, как при [[deep.ssa|слиянии на стороне сервера]]: поле из куска политики заменяет поле объекта, и метку `team=blog` штамп перезаписал. Если метку автора нужно сохранять, политике добавляют условие `matchConditions`, например `!has(object.metadata.labels.team)`, и тогда штамп ставится только на бланки без отдела.',
      'The label `team=shop` was set by the policy `team-stamp`: mutating rules run before validating ones, so `need-team` saw the pod with the label already on. The last experiment showed a property of the `ApplyConfiguration` merge: a field from the policy’s piece, as in [[deep.ssa|server-side apply]], replaces the object’s field, and the stamp overwrote the label `team=blog`. If the author’s label must be kept, the policy gets a `matchConditions` condition such as `!has(object.metadata.labels.team)`, and then the stamp goes only on forms without a department.',
    ),
    text(
      'webhooks',
      'Выражения CEL не ходят в сеть и не помнят ничего, кроме объекта и запроса. Некоторым правилам этого мало: проверить подпись образа в реестре, свериться со списком разрешённых проектов в базе данных, добавить в под контейнер-помощник с настройками из ConfigMap. Для таких правил API-сервер умеет отправлять объект наружу. [[deep.webhook|Вебхук допуска]] — отдельная программа, обычно в поде за [[deep.service|сервисом]]; сервер посылает ей объект запросом HTTPS и ждёт ответа «пропустить», «отклонить» или «вот правки». Какие запросы куда отправлять, описывают объекты ValidatingWebhookConfiguration и MutatingWebhookConfiguration. Так работают Kyverno и Gatekeeper, а service mesh Istio вебхуком добавляет в поды свой контейнер-посредник.\n\nУ внешнего проверяющего есть цена. Каждый подходящий запрос ждёт поход по сети, и если программы нет на месте, сервер не может получить ответ. Что делать в этом случае, решает уже знакомое поле `failurePolicy`. С `Fail` запросы отклоняются, и упавший вебхук на создание подов останавливает в кластере всё, включая системные программы. С `Ignore` запросы проходят без проверки, и пока вебхук недоступен, в кластер может попасть то, что он не пустил бы. Поэтому для правил, которые укладываются в выражение, сначала берут политики, а у вебхуков ограничивают охват `namespaceSelector` и `timeoutSeconds`.',
      'CEL expressions do not go to the network and know nothing but the object and the request. Some rules need more: checking an image’s signature in the registry, comparing with a list of allowed projects in a database, adding a helper container with settings from a ConfigMap to a pod. For such rules the API server can send the object outside. An [[deep.webhook|admission webhook]] is a separate program, usually in a pod behind a [[deep.service|Service]]; the server sends it the object in an HTTPS request and waits for the answer “allow”, “reject” or “here are the edits”. The objects ValidatingWebhookConfiguration and MutatingWebhookConfiguration describe which requests go where. Kyverno and Gatekeeper work this way, and the Istio service mesh adds its proxy container to pods with a webhook.\n\nThe external validator has a cost. Every matching request waits for a trip over the network, and if the program is not there, the server cannot get an answer. What to do then is decided by the familiar `failurePolicy` field. With `Fail` requests are rejected, and a dead webhook on pod creation stops everything in the cluster, system programs included. With `Ignore` requests pass unchecked, and while the webhook is down, the cluster may admit what it would not have. That is why rules that fit into an expression are written as policies first, and webhooks have their reach limited with `namespaceSelector` and `timeoutSeconds`.',
    ),
    step('webhook-try', cluster({ namespaces: ['shop'], manifests: [GUARD_WEBHOOK], files: { 'guard-webhook.yaml': GUARD_WEBHOOK } }), [
      {
        id: 'stuck',
        prompt: bi('Утром команда магазина пишет, что выкладка не проходит. Попробуйте создать в `shop` Deployment `web` из образа `trainer/web:1.0`, прочитайте ошибку и найдите в кластере конфигурацию вебхука, который её вызвал. Сервис, к которому он обращается, удалили вместе с программой проверки.', 'In the morning the shop team writes that their rollout fails. Try to create in `shop` the Deployment `web` from the image `trainer/web:1.0`, read the error and find in the cluster the webhook configuration that caused it. The Service it calls was removed together with the checking program.'),
        check: { stdout: /failed calling webhook "guard\.policy\.example\.com"[\s\S]*service "guard" not found|guard\s+1\s+\S+/ },
        chips: 'kubectl -n shop create deployment web --image=trainer/web:1.0; kubectl get validatingwebhookconfigurations',
        concepts: ['deep.webhook'],
      },
      {
        id: 'fix',
        prompt: bi('Программы проверки больше нет и не будет, а выкладка должна пройти. Уберите остаток удалённой программы так, чтобы Deployment `web` создался.', 'The checking program is gone for good, and the rollout must go through. Remove the remains of the deleted program so that the Deployment `web` is created.'),
        check: {
          when: (f) => !!obj(f, 'Deployment', 'web', 'shop') && !obj(f, 'ValidatingWebhookConfiguration', 'guard'),
          fail: [{ if: (f) => obj(f, 'ValidatingWebhookConfiguration', 'guard')?.webhooks?.[0]?.failurePolicy === 'Ignore', say: bi('С `failurePolicy: Ignore` выкладка проходит, но сервер по-прежнему пытается вызвать вебхук на каждом запросе и ждёт ответа. Программы больше нет, поэтому конфигурацию лучше удалить.', 'With `failurePolicy: Ignore` the rollout passes, but the server still tries to call the webhook on every request and waits for an answer. The program is gone, so the configuration is better deleted.') }],
        },
        chips: 'kubectl delete validatingwebhookconfiguration guard; kubectl -n shop create deployment web --image=trainer/web:1.0',
        hints: { H1: bi('Конфигурация вебхука — объект без пространства имён, и удаляют его как любой другой объект.', 'A webhook configuration is an object without a namespace, and it is deleted like any other object.') },
        concepts: ['deep.webhook', 'deep.failure-policy'],
        real: IMG,
      },
    ]),
    text(
      'fix-note',
      'Конфигурацию удалось удалить, хотя её вебхук был недоступен и запросы отклонялись. Запросы к самим объектам ValidatingWebhookConfiguration и MutatingWebhookConfiguration сервер вебхукам не отправляет, иначе сломанный вебхук нельзя было бы убрать. Переключить его на `Ignore` тоже можно, но сервер продолжит ходить к нему на каждом запросе и ждать ответа до `timeoutSeconds`.',
      'The configuration could be deleted although its webhook was down and rejecting requests. The server does not send requests to the ValidatingWebhookConfiguration and MutatingWebhookConfiguration objects themselves to webhooks, otherwise a broken webhook could never be removed. Switching it to `Ignore` works too, but the server keeps calling it on every request and waiting for an answer up to `timeoutSeconds`.',
    ),
    ...look('look-conveyor', 'deep.stamp-sieve', INTRO.sieveAll.intro, INTRO.sieveAll.howto, { part: 'all' }),
    quiz('check', 'deep.q.m07-map-then-vap', 'deep.q.m07-webhook-down'),
    summary(
      'Изменяющие правила работают раньше проверяющих: MutatingAdmissionPolicy дописывает объект выражением CEL, и проверяющие политики видят уже изменённый объект. Вебхук допуска выносит правило в отдельную программу, к которой сервер ходит по сети, и `failurePolicy` решает, что делать, когда её нет: `Fail` останавливает, `Ignore` пропускает. В следующем уроке — встроенное правило, которое проверяет безопасность подов без единой строки CEL.',
      'Mutating rules run before validating ones: a MutatingAdmissionPolicy adds to the object with a CEL expression, and validating policies see the changed object. An admission webhook moves a rule into a separate program the server calls over the network, and `failurePolicy` decides what to do when it is missing: `Fail` stops, `Ignore` lets through. The next lesson covers a built-in rule that checks pod security without a single line of CEL.',
    ),
  ],
};
