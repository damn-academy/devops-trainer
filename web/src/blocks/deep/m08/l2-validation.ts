// Module 8, lesson 2 «Правила заполнения: схема, CEL, значения по умолчанию
// и status». Core idea: the API server checks a form of your kind as
// strictly as a built-in one if the schema says how: limits, allowed values,
// required fields, CEL rules across fields and over time; it fills in
// defaults; the status subresource separates the person's half of the form
// from the operator's; printer columns make the form readable in a list.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { find, ON_REAL } from './common';
import { BIG, EMPTY, GOLD, HTTPS, SHOP, WEBSITE_CRD } from './files';
import { M, src } from './sources';
import { cluster, figure, quiz, step, summary, text } from './shared';

export const VALIDATION_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m08-which-check',
    kind: 'match',
    prompt: bi('Сопоставьте требование к полю Website с тем, как его записать в CRD.', 'Match each requirement on a Website field with the way to write it in the CRD.'),
    pairs: [
      { id: 'max', left: bi('копий не больше пяти', 'no more than five replicas'), right: '`maximum: 5`' },
      { id: 'enum', left: bi('тариф только standard или premium', 'the tier only standard or premium'), right: '`enum: [standard, premium]`' },
      { id: 'cross', left: bi('при включённом HTTPS нужен домен', 'with HTTPS on, a domain is required'), right: '`x-kubernetes-validations` на `spec`' },
      { id: 'immutable', left: bi('домен нельзя поменять после создания', 'the domain cannot change after creation'), right: '`rule: self == oldSelf`' },
    ],
    concepts: ['deep.crd-schema', 'deep.cel-rule'],
  },
  mcq(
    'deep.q.m08-status-sub',
    bi('В CRD включён подресурс `status`. Человек применяет Website с полем `status.conditions`, написанным от руки, командой `kubectl apply`. Что будет со `status`?', 'The CRD has the `status` subresource on. A person applies a Website with a hand-written `status.conditions` field using `kubectl apply`. What happens to `status`?'),
    options(
      [bi('Сервер не возьмёт его из запроса: `status` меняют только запросы к подресурсу `/status`.', 'The server ignores it in the request: `status` is changed only by requests to the `/status` subresource.'), bi('С подресурсом запрос к самому объекту меняет только `spec` и `metadata`. Поэтому человек не подделает отчёт оператора, а оператор не изменит желание человека.', 'With the subresource a request to the object itself changes only `spec` and `metadata`. So a person cannot forge the operator’s report, and the operator cannot change the person’s wish.')],
      [bi('Сервер запишет его, как любое другое поле объекта, и человек перепишет отчёт оператора.', 'The server writes it like any other field of the object, and the person overwrites the operator’s report.'), bi('Так было бы без подресурса. С ним сервер пропускает `status` в обычных запросах.', 'That would happen without the subresource. With it, the server skips `status` in ordinary requests.')],
      [bi('Сервер откажет с ошибкой `status is forbidden`.', 'The server refuses with a `status is forbidden` error.'), bi('Сервер не отказывает, а молча не берёт `status`: на настоящем кластере такой запрос кончается словами `patched (no change)`.', 'The server does not refuse; it silently skips `status`: on a real cluster such a request ends with `patched (no change)`.')],
    ),
    ['deep.status-subresource'],
  ),
];

export const crdValidation: Lesson = {
  id: 'deep.crd-validation',
  block: 'deep',
  title: bi('Правила заполнения: схема, CEL, значения по умолчанию и status', 'Filling rules: the schema, CEL, defaults and status'),
  summary: bi(
    'Схема CRD задаёт типы, пределы чисел, допустимые значения и обязательные поля, а правила на языке CEL связывают поля между собой и со старой версией объекта. API-сервер сам дописывает значения по умолчанию. Подресурс status отделяет половину бланка, которую пишет человек, от отчёта оператора, а колонки печати делают бланк читаемым в `kubectl get`.',
    'A CRD schema sets types, number limits, allowed values and required fields, and rules in the CEL language tie fields to each other and to the old version of the object. The API server fills in defaults itself. The status subresource separates the half of the form a person writes from the operator’s report, and printer columns make the form readable in `kubectl get`.',
  ),
  introduces: ['deep.crd-schema', 'deep.cel-rule', 'deep.status-subresource', 'deep.printer-columns'],
  uses: ['deep.crd', 'deep.custom-resource', 'deep.pruning'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator; answers checked on kube-apiserver 1.37.2)',
  sources: src([M.crdTask, M.cel, M.apiConventions, M.ruCrd]),
  sections: [
    text(
      'idea',
      'У хорошего бланка правила заполнения напечатаны прямо на нём: «число копий от одного до пяти», «тариф: стандартный или премиум», «если отмечена галочка HTTPS, укажите домен», «домен после подачи не меняется». Сотрудник окна сверяет бланк с этими правилами и возвращает неправильный сразу, а не через неделю, когда исполнитель споткнётся о пустое поле. Ещё на бланке есть графа «заполняет учреждение»: посетитель её не трогает, туда пишут отметки об исполнении.\n\nВ CRD правила заполнения — это [[deep.crd-schema|схема OpenAPI]] и [[deep.cel-rule|правила CEL]], а графа «заполняет учреждение» — поле `status`, которое [[deep.status-subresource|подресурс status]] отделяет от `spec`. Проверка на API-сервере выгодна оператору: неправильный бланк до него просто не доходит, и проверять каждое поле в своём коде ему не нужно.',
      'A good form has its filling rules printed right on it: “one to five copies”, “tier: standard or premium”, “if the HTTPS box is ticked, give a domain”, “the domain does not change after filing”. The window clerk checks the form against these rules and returns a wrong one at once, not a week later when the executor stumbles over an empty field. The form also has a box “filled in by the office”: the visitor does not touch it, the notes on execution go there.\n\nIn a CRD the filling rules are the [[deep.crd-schema|OpenAPI schema]] and [[deep.cel-rule|CEL rules]], and the box “filled in by the office” is the `status` field, which the [[deep.status-subresource|status subresource]] separates from `spec`. Checking on the API server pays off for the operator: a wrong form never reaches it, and it does not have to check every field in its own code.',
      'hook',
    ),
    text(
      'schema',
      'Откройте `website-crd.yaml`. В схеме `spec` теперь пять полей. У `replicas` записаны `minimum: 1`, `maximum: 5` и `default: 1`, у `tier` список `enum` из двух значений, у `tls` тип `boolean`, а `required: [image]` говорит, что без образа бланк не принимается. Эти проверки выполняет сам API-сервер на третьей станции окна приёма, и его ответ называет поле и нарушенное правило.',
      'Open `website-crd.yaml`. The `spec` schema now has five fields. `replicas` has `minimum: 1`, `maximum: 5` and `default: 1`, `tier` has an `enum` list of two values, `tls` has the type `boolean`, and `required: [image]` says a form without an image is not accepted. The API server itself runs these checks at the third station of the reception window, and its answer names the field and the broken rule.',
    ),
    step('schema-try', cluster({ files: { 'big.yaml': BIG, 'gold.yaml': GOLD, 'empty.yaml': EMPTY }, manifests: [WEBSITE_CRD] }), [
      {
        id: 'max',
        prompt: bi('Попробуйте подать `big.yaml` с пятьюдесятью копиями и найдите в ответе предел, который нарушен.', 'Try to file `big.yaml` with fifty replicas and find the violated limit in the answer.'),
        check: { stdout: /spec\.replicas in body should be less than or equal to 5/, when: 'k8s.objects[kind=Website][metadata.name=big]#=0' },
        chips: 'kubectl apply -f big.yaml',
        concepts: ['deep.crd-schema'],
      },
      {
        id: 'enum',
        prompt: bi('Попробуйте подать `gold.yaml` с тарифом `gold` и прочитайте, какие значения сервер разрешает.', 'Try to file `gold.yaml` with the tier `gold` and read which values the server allows.'),
        check: { stdout: /Unsupported value: "gold": supported values: "standard", "premium"/, when: 'k8s.objects[kind=Website][metadata.name=gold]#=0' },
        chips: 'kubectl apply -f gold.yaml',
        concepts: ['deep.crd-schema'],
      },
      {
        id: 'required',
        prompt: bi('Попробуйте подать `empty.yaml` без образа и найдите поле, которого не хватает.', 'Try to file `empty.yaml` without an image and find the missing field.'),
        check: { stdout: /spec\.image: Required value/, when: 'k8s.objects[kind=Website][metadata.name=empty]#=0' },
        chips: 'kubectl apply -f empty.yaml',
        concepts: ['deep.crd-schema'],
      },
    ]),
    text(
      'cel',
      'Схема проверяет каждое поле отдельно, а правило «при HTTPS нужен домен» связывает два поля. Для таких правил в схему пишут `x-kubernetes-validations`: выражение на языке CEL и сообщение для человека. Внутри правила `self` — то поле, к которому оно прикреплено. Правило `!self.tls || has(self.domain)` висит на `spec` и читается так: либо HTTPS выключен, либо домен задан.\n\nВторое правило висит на поле `domain` и сравнивает новое значение со старым: `self == oldSelf`. Слово `oldSelf` есть только у изменения объекта, поэтому при создании правило не срабатывает, а при попытке поменять домен сервер отвечает сообщением из CRD. Такие правила называют правилами перехода. Значения по умолчанию сервер дописывает до всех проверок, и в сохранённом объекте появятся `replicas: 1`, `tier: standard` и `tls: false`, даже если вы их не писали.',
      'The schema checks every field on its own, while the rule “HTTPS needs a domain” ties two fields together. Such rules go into the schema as `x-kubernetes-validations`: an expression in the CEL language and a message for people. Inside a rule, `self` is the field the rule is attached to. The rule `!self.tls || has(self.domain)` hangs on `spec` and reads: either HTTPS is off, or the domain is set.\n\nThe second rule hangs on the `domain` field and compares the new value with the old one: `self == oldSelf`. Only a change of the object has `oldSelf`, so the rule does not fire on create, while an attempt to change the domain gets the message from the CRD. Such rules are called transition rules. The server fills in defaults before all checks, and the stored object gets `replicas: 1`, `tier: standard` and `tls: false` even if you did not write them.',
    ),
    figure(
      'rules',
      `
  spec:                                   правило на spec
    image: trainer/web:1.0                ┌──────────────────────────────────────┐
    tls: true          ─────────────────▶ │ !self.tls || has(self.domain)        │ → «HTTPS needs a domain…»
    domain: shop.example.com  ──┐         └──────────────────────────────────────┘
                                │         правило на domain (переход)
                                └───────▶ self == oldSelf  → «the domain cannot be changed…»
  replicas, tier, tls не заданы → сервер дописывает 1, standard, false
`,
      `
  spec:                                   rule on spec
    image: trainer/web:1.0                ┌──────────────────────────────────────┐
    tls: true          ─────────────────▶ │ !self.tls || has(self.domain)        │ → “HTTPS needs a domain…”
    domain: shop.example.com  ──┐         └──────────────────────────────────────┘
                                │         rule on domain (transition)
                                └───────▶ self == oldSelf  → “the domain cannot be changed…”
  replicas, tier, tls not set → the server fills in 1, standard, false
`,
    ),
    step('cel-try', cluster({ files: { 'https.yaml': HTTPS, 'shop.yaml': SHOP }, manifests: [WEBSITE_CRD] }), [
      {
        id: 'cross',
        prompt: bi('Попробуйте подать `https.yaml`: в нём включён HTTPS, а домена нет. Найдите в ответе сообщение правила.', 'Try to file `https.yaml`: it has HTTPS on and no domain. Find the rule’s message in the answer.'),
        check: { stdout: /HTTPS needs a domain: set spec\.domain or turn spec\.tls off/, when: 'k8s.objects[kind=Website][metadata.name=shop]#=0' },
        chips: 'kubectl apply -f https.yaml',
        concepts: ['deep.cel-rule'],
        real: ON_REAL.cel,
      },
      {
        id: 'defaults',
        prompt: bi('Подайте исправленный бланк `shop.yaml` с доменом. Website `shop` создан, и сервер дописал в него значения по умолчанию: одна копия и тариф `standard`.', 'File the corrected form `shop.yaml` with a domain. Website `shop` is created, and the server filled in the defaults: one replica and the `standard` tier.'),
        check: { when: (f) => { const o = find(f, 'Website', 'shop'); return o?.spec?.replicas === 1 && o?.spec?.tier === 'standard'; } },
        chips: "kubectl apply -f shop.yaml && kubectl get ws shop -o jsonpath='{.spec}'",
        concepts: ['deep.crd-schema'],
        real: ON_REAL.cel,
      },
      {
        id: 'immutable',
        prompt: bi('Попробуйте поменять домен Website `shop` на `store.example.com` и прочитайте, что ответит правило перехода.', 'Try to change the domain of Website `shop` to `store.example.com` and read what the transition rule answers.'),
        check: { stdout: /the domain cannot be changed: create a new Website/ },
        chips: `kubectl patch ws shop --type=merge -p '{"spec":{"domain":"store.example.com"}}'`,
        concepts: ['deep.cel-rule'],
        real: ON_REAL.cel,
      },
    ]),
    text(
      'status',
      'В CRD включён `subresources: status: {}`. С ним у каждого Website два входа: сам объект, где меняются `spec` и `metadata`, и подресурс `/status`, где меняется только `status`. Человек и оператор пишут в разные половины бланка и не затирают друг друга, а права RBAC на `websites/status` можно выдать одному оператору. Есть и второе следствие: при каждом изменении `spec` сервер увеличивает `metadata.generation`, а запись в `status` его не трогает. По этому числу оператор будет сообщать, какую версию желаемого он уже выполнил.\n\nНаконец, `additionalPrinterColumns` описывает колонки для `kubectl get`: каждая берёт значение по пути JSONPath. Колонка Ready достаёт статус условия `Ready` из `status.conditions`, и тем же условием пользуется `kubectl wait --for=condition=Ready`.',
      'The CRD has `subresources: status: {}`. With it every Website has two entrances: the object itself, where `spec` and `metadata` change, and the `/status` subresource, where only `status` changes. A person and an operator write into different halves of the form and do not overwrite each other, and RBAC rights on `websites/status` can be given to the operator alone. There is a second effect: on every change of `spec` the server increases `metadata.generation`, while a write to `status` leaves it alone. With this number the operator will report which version of the desired state it has already carried out.\n\nFinally, `additionalPrinterColumns` describes the columns for `kubectl get`: each takes its value by a JSONPath. The Ready column fetches the status of the `Ready` condition from `status.conditions`, and `kubectl wait --for=condition=Ready` uses the same condition.',
    ),
    step('status-try', cluster({ manifests: [WEBSITE_CRD, SHOP] }), [
      {
        id: 'columns',
        prompt: bi('Выведите список Website и найдите колонки, которые описаны в CRD: DOMAIN, REPLICAS и READY.', 'List the Websites and find the columns described in the CRD: DOMAIN, REPLICAS and READY.'),
        check: { stdout: /NAME\s+DOMAIN\s+REPLICAS\s+READY/ },
        chips: 'kubectl get websites',
        concepts: ['deep.printer-columns'],
        real: ON_REAL.columns,
      },
      {
        id: 'ignored',
        prompt: bi('Попробуйте записать в `status` объекта `shop` условие Ready обычной правкой объекта. Сервер ответит, что ничего не изменилось.', 'Try to write the Ready condition into the `status` of `shop` with an ordinary edit of the object. The server answers that nothing changed.'),
        check: { stdout: /website\.web\.example\.com\/shop patched \(no change\)/ },
        chips: `kubectl patch ws shop --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True"}]}}'`,
        concepts: ['deep.status-subresource'],
        real: ON_REAL.cel,
      },
      {
        id: 'report',
        prompt: bi('Запишите то же условие через подресурс `status`, как это сделал бы оператор, и дождитесь его командой `kubectl wait`.', 'Write the same condition through the `status` subresource, as an operator would, and wait for it with `kubectl wait`.'),
        check: { stdout: /website\.web\.example\.com\/shop condition met/ },
        chips: `kubectl patch ws shop --subresource=status --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True","reason":"Manual","message":"set by hand","lastTransitionTime":"2026-12-03T10:00:00Z"}]}}' && kubectl wait ws/shop --for=condition=Ready`,
        hints: { H1: bi('У `kubectl patch` есть флаг `--subresource=status`. В условии нужны поля `type` и `status`, а `lastTransitionTime` должно быть временем в формате RFC 3339.', '`kubectl patch` has the `--subresource=status` flag. A condition needs the `type` and `status` fields, and `lastTransitionTime` must be a time in RFC 3339 format.') },
        concepts: ['deep.status-subresource', 'deep.printer-columns'],
        real: ON_REAL.cel,
      },
    ]),
    quiz('check', 'deep.q.m08-which-check', 'deep.q.m08-status-sub'),
    summary(
      'Схема CRD проверяет типы, пределы, допустимые значения и обязательные поля, правила CEL связывают поля между собой и со старым значением, а значения по умолчанию сервер дописывает сам. Подресурс status разводит половину человека и половину оператора, а generation растёт только при изменении spec. Колонки печати и условия делают объект понятным в `kubectl get` и `kubectl wait`.',
      'A CRD schema checks types, limits, allowed values and required fields, CEL rules tie fields to each other and to the old value, and the server fills in defaults itself. The status subresource separates the person’s half from the operator’s, and generation grows only when spec changes. Printer columns and conditions make the object readable in `kubectl get` and `kubectl wait`.',
    ),
  ],
};
