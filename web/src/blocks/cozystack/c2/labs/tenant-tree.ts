// Lab c2.tenant-tree «Дерево для „Веллума“ и Nordline» (module 2, lesson
// cozystack-platform-operator.lab-tenant-tree; C2-DESIGN «Модуль 2»). As the
// super-admin of vellum the learner creates analytics with a quota that forbids
// load balancers and nordline with its own host; as Nordline's super-admin
// creates dev; reads vellum's pool tenant-quota-allocated and types its CPU;
// as Nordline gets the refusal of a staging bigger than what is left and types
// the remainder the refusal named. Golden stand-c2-2026-12-24/01 (c2rec →
// vellum, acme → nordline): the namespaces tenant-<parent>-<name>, the pool
// 44 − 4 − 2 − 6 = 32, the refusal «requested 5 exceeds the remaining "cpu"
// quota of 4 of the tenant owning namespace … (it allows 6, 2 already allocated
// to other sub-tenants, 0 currently in use by its pool)» (code:
// pkg/registry/apps/application/quota.go:120–194). Wrong path: dev created in
// vellum's namespace gets tenant-vellum-dev (the parent is the namespace of
// the order).

import { bi, pluralRu } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlTyped, readsQuota } from '../../labs/cmd';
import { field, filled } from './field';
import { NORDLINE, TREE_BASE, VELLUM, appIn, cores, ready, tenantFact } from './vellum';

const ID = 'c2.tenant-tree';
const NORDLINE_USER = 'ops@nordline.example.net';
const REFUSAL = /requested (\S+) exceeds the remaining "cpu" quota of (\S+) of the tenant owning namespace tenant-vellum-nordline/;

const TREE = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: analytics
  namespace: tenant-vellum
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    services.loadbalancers: ""   # впишите: "0", балансировщики нагрузки запрещены
---
apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: nordline
  namespace: tenant-vellum
spec:
  host: ""                       # впишите: nordline.example.net
  resourceQuotas:
    cpu: "6"
    memory: 12Gi
    storage: 60Gi
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: analytics
  namespace: tenant-vellum
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    services.loadbalancers: ""   # fill in: "0", load balancers are forbidden
---
apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: nordline
  namespace: tenant-vellum
spec:
  host: ""                       # fill in: nordline.example.net
  resourceQuotas:
    cpu: "6"
    memory: 12Gi
    storage: 60Gi
`);

const DEV = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: dev
  namespace: ""                  # впишите: пространство имён тенанта Nordline
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    pods: "10"
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: dev
  namespace: ""                  # fill in: the namespace of the Nordline tenant
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    pods: "10"
`);

const STAGING = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: staging
  namespace: tenant-vellum-nordline
spec:
  resourceQuotas:
    cpu: "5"
    memory: 4Gi
    storage: 20Gi
    pods: "10"
`;

/** vellum's own pool in CPU: the limits.cpu of tenant-quota-allocated. */
const pool = (c: CozyFacts | undefined) => { const q = c && tenantFact(c, VELLUM)?.allocatedQuota?.['limits.cpu']; return q === undefined || q === null ? undefined : cores(q); };
/** The last refusal of a tenant under Nordline the learner saw as Nordline: [requested, remaining]. */
const refusal = (c: CozyFacts | undefined) => {
  const x = c?.typed.filter((y) => y.who === 'nordline-super-admin' && REFUSAL.test(y.out)).at(-1);
  const m = x && REFUSAL.exec(x.out);
  return m ? { requested: m[1], remaining: m[2] } : undefined;
};
const number = (v: string) => cores(v.replace(/\s|cpu|cores?|процессор\S*|ядер|ядра/gi, ''));

/** The learner printed the quotas of `tenant-vellum` with the pool's line. */
const quotasRead = (c: CozyFacts) => kubectlTyped(c, (k) => readsQuota(k) && k.ns === VELLUM, ['tenant-quota-allocated']).length > 0;

const POOL = field('c2-tree-pool', bi('Сколько процессоров в пуле `tenant-quota-allocated` тенанта `vellum`?', 'How many CPUs are there in the pool `tenant-quota-allocated` of the tenant `vellum`?'), {
  placeholder: bi('число процессоров', 'number of CPUs'),
  accept: (v, f) => { const p = pool(f?.c); return p !== undefined && number(v) === p; },
  // Persona p32 Нино: a right number typed before the quotas were printed left the goal unticked without a word.
  right: (f) => { const b = bi(`Пул \`vellum\` — ${pool(f?.c)}\u00a0${pluralRu(pool(f?.c) ?? 0, ['процессор', 'процессора', 'процессоров'])}: квота \`vellum\` минус квоты его дочерних тенантов. Столько \`vellum\` может ещё раздать или занять своими подами.`, `The pool of \`vellum\` is ${pool(f?.c)} CPU${pool(f?.c) === 1 ? '' : 's'}: the quota of \`vellum\` minus the quotas of its child tenants. That is what \`vellum\` can still hand out or use for its own pods.`); return f && !quotasRead(f.c) ? bi(`${b.ru} Цель отметится, когда вы выведете квоты командой \`kubectl get resourcequota -n tenant-vellum\`.`, `${b.en} The goal ticks once you print the quotas with \`kubectl get resourcequota -n tenant-vellum\`.`) : b; },
  wrong: bi('Выведите квоты пространства имён `tenant-vellum` командой `kubectl get resourcequota -n tenant-vellum` и возьмите лимит `limits.cpu` из строки `tenant-quota-allocated`, после косой черты.', 'Print the quotas of the namespace `tenant-vellum` with `kubectl get resourcequota -n tenant-vellum` and take the `limits.cpu` limit of the line `tenant-quota-allocated`, after the slash.'),
});

const LEFT = field('c2-tree-left', bi('Какой остаток процессоров у Nordline назвал отказ?', 'What remainder of CPUs did the refusal name for Nordline?'), {
  placeholder: bi('число процессоров', 'number of CPUs'),
  accept: (v, f) => { const r = refusal(f?.c); return !!r && number(v) === cores(r.remaining); },
  right: (f) => bi(`Остаток ${refusal(f?.c)?.remaining}: квота Nordline минус то, что уже выдано \`dev\`, минус то, что занимают поды самого Nordline. Тенант с квотой больше остатка cozystack-api не создаёт.`, `The remainder is ${refusal(f?.c)?.remaining}: Nordline’s quota minus what is already given to \`dev\`, minus what Nordline’s own pods take. cozystack-api does not create a tenant with a quota larger than the remainder.`),
  wrong: (_v, f) => (refusal(f?.c)
    ? bi('Остаток стоит в отказе после слов «the remaining "cpu" quota of».', 'The remainder appears in the refusal after the words “the remaining "cpu" quota of”.')
    : bi('Сначала получите отказ: от имени суперадминистратора Nordline примените `staging.yaml`.', 'Get the refusal first: apply `staging.yaml` as Nordline’s super-admin.')),
});

const devWrong = (f: CozyStepFacts) => {
  if (appIn(f.c, 'Tenant', 'dev', VELLUM)) return bi('Тенант `dev` создан в пространстве имён `tenant-vellum` и получил пространство имён `tenant-vellum-dev`, то есть стал дочерним тенантом `vellum`. Родителя задаёт пространство имён заказа, поэтому `kubectl get tenants -n tenant-vellum` показывает `dev` рядом с `orders`. Удалите этот `dev` и создайте его в `tenant-vellum-nordline`.', 'The tenant `dev` was created in the namespace `tenant-vellum` and got the namespace `tenant-vellum-dev`, so it became a child tenant of `vellum`. The order’s namespace sets the parent, so `kubectl get tenants -n tenant-vellum` shows `dev` next to `orders`. Delete this `dev` and create it in `tenant-vellum-nordline`.');
  const dev = appIn(f.c, 'Tenant', 'dev', NORDLINE);
  if (dev && dev.createdBy && dev.createdBy !== NORDLINE_USER) return bi('`dev` создан от имени `vellum`, а по заданию его создаёт сам клиент. Удалите его, переключитесь на роль суперадминистратора Nordline и создайте снова.', '`dev` was created by the `vellum` super-admin, while the task has the customer create it. Delete it, switch to the role of Nordline’s super-admin and create it again.');
  return undefined;
};

export const tenantTree: CozyLab = {
  id: ID,
  title: bi('Дерево для «Веллума» и Nordline', 'A tree for Vellum and Nordline'),
  intro: bi(
    'От имени суперадминистратора `vellum` вы создаёте тенант команды «Аналитика» без балансировщиков нагрузки и тенант клиента Nordline со своим хостом, от имени суперадминистратора Nordline — его тенант `dev`, читаете пул `vellum` и получаете отказ, когда заказываете тенант с квотой больше остатка пула.',
    'As the `vellum` super-admin you create the tenant of the Analytics team without load balancers and the tenant of the customer Nordline with its own host, then, as Nordline’s super-admin, its `dev` tenant; you read the pool of `vellum` and get a refusal when you order a tenant with a quota larger than what is left of the pool.',
  ),
  identity: 'vellum-super-admin',
  panel: 'terminal',
  prepare: TREE_BASE,
  files: { 'tree.yaml': TREE, 'dev.yaml': DEV, 'staging.yaml': STAGING },
  sample: {
    command: 'kubectl get resourcequota -n tenant-c2rec',
    output: 'NAME                     REQUEST                                                                                                   LIMIT                                                   AGE\ntenant-quota             requests.cpu: 200m/4400m, requests.memory: 328435456/107374182400, requests.storage: 356912201728/600Gi   limits.cpu: 1750m/44, limits.memory: 1673741824/100Gi   3m12s\ntenant-quota-allocated   requests.cpu: 200m/3200m, requests.memory: 328435456/81604378624, requests.storage: 356912201728/480Gi    limits.cpu: 1750m/32, limits.memory: 1673741824/76Gi    40s',
  },
  parts: [
    {
      id: 'children',
      title: bi('«Аналитика» и Nordline', 'Analytics and Nordline'),
      minutes: '0–12',
      body: [
        bi(
          'У тенанта `vellum` квота 44 процессора, 100 ГиБ памяти и 600 ГиБ хранилища, и в нём уже есть тенант `orders`. Вы работаете суперадминистратором `vellum`. Откройте заготовку командой `nano tree.yaml`: в ней два тенанта. «Аналитике» балансировщики нагрузки не нужны, и квота должна их запрещать, поэтому впишите `"0"` в ключ `services.loadbalancers`. Клиенту Nordline нужен свой хост `nordline.example.net`, а не хост внутри домена «Веллума». Записи DNS этого домена Nordline заведёт сам, а свой `gateway` с сертификатом на этот домен ему включат, когда понадобится публичный адрес; в этой лабораторной достаточно поля `host`. Примените файл и выведите дочерние тенанты `vellum` командой `kubectl get tenants -n tenant-vellum`, а хост Nordline — командой `kubectl get tenants -n tenant-vellum nordline -o jsonpath=\'{.spec.host}\'`.',
          'The tenant `vellum` has a quota of 44 CPUs, 100 GiB of memory and 600 GiB of storage, and it already has the tenant `orders`. You work as the `vellum` super-admin. Open the draft with `nano tree.yaml`: it holds two tenants. Analytics needs no load balancers, and the quota must forbid them, so type `"0"` into the key `services.loadbalancers`. The customer Nordline needs its own host `nordline.example.net`, not a host inside Vellum’s domain. Nordline will create the DNS records of this domain itself, and its own `gateway` with a certificate for this domain is switched on when a public address is needed; in this lab the `host` field is enough. Apply the file and list the child tenants of `vellum` with `kubectl get tenants -n tenant-vellum`, and Nordline’s host with `kubectl get tenants -n tenant-vellum nordline -o jsonpath=\'{.spec.host}\'`.',
        ),
      ],
      goals: [
        {
          id: 'analytics',
          text: bi('Тенант `analytics` готов, и его квота запрещает балансировщики нагрузки', 'The tenant `analytics` is ready, and its quota forbids load balancers'),
          hint: bi('Впишите `"0"` в `services.loadbalancers` в `tree.yaml` и наберите `kubectl apply -f tree.yaml`.', 'Type `"0"` into `services.loadbalancers` in `tree.yaml` and run `kubectl apply -f tree.yaml`.'),
          why: (f) => { const a = tenantFact(f.c, 'tenant-vellum-analytics'); return a && a.quotas['services.loadbalancers'] !== '0' ? bi('Тенант `analytics` есть, но в его квоте нет `services.loadbalancers: "0"`.', 'The tenant `analytics` exists, but its quota has no `services.loadbalancers: "0"`.') : undefined; },
          check: (f) => { const a = tenantFact(f.c, 'tenant-vellum-analytics'); return !!a && a.ready && a.parentNs === VELLUM && a.quotas['services.loadbalancers'] === '0'; },
        },
        {
          id: 'nordline',
          text: bi('Тенант `nordline` готов и получил хост `nordline.example.net`', 'The tenant `nordline` is ready and got the host `nordline.example.net`'),
          hint: bi('Впишите `nordline.example.net` в `host` в `tree.yaml` и примените файл ещё раз.', 'Type `nordline.example.net` into `host` in `tree.yaml` and apply the file again.'),
          check: (f) => { const n = appIn(f.c, 'Tenant', 'nordline', VELLUM); return ready(n) && n!.spec.host === 'nordline.example.net'; },
        },
      ],
    },
    {
      id: 'dev',
      title: bi('Клиент строит своё поддерево', 'The customer builds its subtree'),
      minutes: '12–22',
      body: [
        bi(
          'Дочерние тенанты клиент создаёт сам. Переключитесь на роль суперадминистратора Nordline (`ops@nordline.example.net`) в списке над терминалом, откройте `nano dev.yaml` и впишите в `namespace` пространство имён тенанта Nordline: родителя тенанта задаёт пространство имён, в котором его заказали. Примените файл и выведите тенанты Nordline командой `kubectl get tenants -n tenant-vellum-nordline`. Пространство имён, которое получил новый тенант, видно в его статусе: `kubectl get tenants -n tenant-vellum-nordline dev -o yaml`, поле `status.namespace`. Командой `kubectl get ns` его не прочесть, потому что пространства имён — объекты уровня кластера, а роли тенанта на них прав не дают. Затем попробуйте прочесть тенанты `vellum` командой `kubectl get tenants -n tenant-vellum` и посмотрите, что ответит API-сервер.',
          'The customer creates its child tenants itself. Switch to the role of Nordline’s super-admin (`ops@nordline.example.net`) in the list above the terminal, open `nano dev.yaml` and type the namespace of the Nordline tenant into `namespace`: the namespace where a tenant is ordered sets its parent. Apply the file and list Nordline’s tenants with `kubectl get tenants -n tenant-vellum-nordline`. The namespace the new tenant got is shown in its status: `kubectl get tenants -n tenant-vellum-nordline dev -o yaml`, field `status.namespace`. `kubectl get ns` cannot read it, because namespaces are cluster-scoped objects and the tenant roles grant no rights on them. Then try to read the tenants of `vellum` with `kubectl get tenants -n tenant-vellum` and see what the API server answers.',
        ),
      ],
      goals: [
        {
          id: 'dev',
          text: bi('Суперадминистратор Nordline создал тенант `dev` в `tenant-vellum-nordline`', 'Nordline’s super-admin created the tenant `dev` in `tenant-vellum-nordline`'),
          hint: bi('В роли `ops@nordline.example.net` впишите `tenant-vellum-nordline` в `dev.yaml` и наберите `kubectl apply -f dev.yaml`.', 'As `ops@nordline.example.net` type `tenant-vellum-nordline` into `dev.yaml` and run `kubectl apply -f dev.yaml`.'),
          why: devWrong,
          check: (f) => { const d = tenantFact(f.c, 'tenant-vellum-nordline-dev'); const a = appIn(f.c, 'Tenant', 'dev', NORDLINE); return !!d && d.ready && !!a && (!a.createdBy || a.createdBy === NORDLINE_USER); },
        },
      ],
    },
    {
      id: 'pool',
      title: bi('Пул «Веллума»', 'Vellum’s pool'),
      minutes: '22–30',
      body: [
        bi(
          'Вернитесь к роли суперадминистратора `vellum`. Когда у тенанта появляются дочерние тенанты, контроллер квот тенантов считает его собственный пул, то есть квоту тенанта за вычетом квот дочерних тенантов. Он записывает пул во вторую квоту пространства имён, `tenant-quota-allocated`. Выведите квоты `tenant-vellum` и впишите в поле, сколько процессоров в пуле: это лимит `limits.cpu` после косой черты, а рядом стоящий `requests.cpu` в милли-процессорах выводится из него коэффициентом, о котором пойдёт речь в модуле 3.',
          'Switch back to the role of the `vellum` super-admin. Once a tenant has child tenants, the quota controller computes its own pool: the tenant’s quota minus the quotas of its child tenants. It writes the pool into the namespace’s second quota, `tenant-quota-allocated`. Print the quotas of `tenant-vellum` and type into the field how many CPUs the pool holds: that is the `limits.cpu` limit after the slash, while the `requests.cpu` next to it, in millicores, is derived from it by a ratio that module 3 explains.',
        ),
        POOL,
      ],
      goals: [
        {
          id: 'pool',
          text: bi('Назван пул `vellum` по процессору', 'The CPU pool of `vellum` is named'),
          hint: bi('Наберите `kubectl get resourcequota -n tenant-vellum`.', 'Type `kubectl get resourcequota -n tenant-vellum`.'),
          check: (f) => filled('c2-tree-pool') && quotasRead(f.c),
        },
      ],
    },
    {
      id: 'refusal',
      title: bi('Тенант с квотой больше остатка', 'A tenant with a quota larger than what is left'),
      minutes: '30–40',
      body: [
        bi(
          'Снова переключитесь на роль суперадминистратора Nordline и примените заготовку `staging.yaml`: в ней тенант на 5 процессоров. Прочтите отказ, найдите в нём остаток квоты Nordline и впишите его в поле.',
          'Switch to the role of Nordline’s super-admin again and apply the draft `staging.yaml`: it holds a tenant with 5 CPUs. Read the refusal, find Nordline’s remaining quota in it and type it into the field.',
        ),
        LEFT,
      ],
      goals: [
        {
          id: 'refused',
          text: bi('Отказ получен, и назван остаток, который он сообщил', 'The refusal came, and the remainder it reported is named'),
          hint: bi('В роли `ops@nordline.example.net` примените заготовку `staging.yaml`.', 'As `ops@nordline.example.net` apply the draft `staging.yaml`.'),
          check: (f) => !!refusal(f.c) && filled('c2-tree-left'),
        },
      ],
    },
  ],
};
