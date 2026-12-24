// cozy.x.c2-quota-levels — «Квота в три уровня». The quota bars of three
// levels of Vellum's tree: vellum (44 CPU, children orders 4, analytics 2,
// nordline 6), nordline (6 CPU, child dev 2) and the child Nordline orders.
// Each bar shows the tenant's quota, the part handed to its children, the part
// its own pods use and what is left of its pool (tenant-quota-allocated). The
// learner sets Nordline's quota (the platform team's lever), Nordline's own
// usage, and orders a child tenant or a bigger dev; cozystack-api accepts the
// order or refuses it with the three terms of the remainder.
//
// Facts: the check of pkg/registry/apps/application/quota.go:133–200 (remaining =
// the owner's quota − what other sub-tenants were given − what its pool uses;
// the message text at :194); the pool tenant-quota-allocated of the tenant
// quota controller (internal/controller/tenantquota/reconciler.go:31–45);
// requests.cpu = quota / cpuAllocationRatio 10 (packages/core/platform/values.yaml:943,
// cozy-lib _resources.tpl:122–133). The numbers and every message are those of
// stand-c2-2026-12-24/01 (c2rec → acme → dev): 44 − 4 − 2 − 6 = 32, staging 5
// refused with a remainder of 4, the shrink of acme to 1 accepted with a pool of
// 0/0, dev raised to 3 refused with a remainder of 1, and acme back to 6.

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../../deep/explainers/kit';

export const VELLUM = 44;
export const TEAMS = { orders: 4, analytics: 2 };
export const DEV = 2;

export interface Level { quota: number; children: number; used: number }
export interface LevelsState {
  vellum: Level;
  nordline: Level;
  dev: number;
  staging: number;
  /** The order of this run and what became of it. */
  order: 'none' | 'sent' | 'accepted' | 'refused';
  message: string;
}

const NS = 'tenant-vellum-nordline';
/** A CPU amount as Kubernetes prints it (whole CPUs). */
const cpu = (n: number) => `${n}`;
export const pool = (l: Level) => Math.max(0, l.quota - l.children);

/** The refusal of quota.go:194 for a child asking `want` CPUs from Nordline. */
export function refusal(name: string, want: number, allows: number, others: number, used: number): string {
  const remaining = allows - others - used;
  return `The Tenant "${name}" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested ${want} exceeds the remaining "cpu" quota of ${remaining} of the tenant owning namespace ${NS} (it allows ${allows}, ${others} already allocated to other sub-tenants, ${used} currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;
}

/** `kubectl get resourcequota -n <ns>`, cut to the CPU limits, in the layout of stand-c2-2026-12-24/01. */
export function quotaOut(ns: string, l: Level): string[] {
  const rows = [`tenant-quota             limits.cpu: ${cpu(l.used)}/${cpu(l.quota)}`];
  if (l.children > 0) rows.push(`tenant-quota-allocated   limits.cpu: ${cpu(l.used)}/${cpu(pool(l))}`);
  return [`$ kubectl get resourcequota -n ${ns}`, 'NAME                     LIMIT', ...rows];
}

export function start(p: Params): LevelsState {
  const nq = Number(p.nordlineCpu ?? 6);
  const used = Number(p.nordlineUsed ?? 0);
  return {
    vellum: { quota: VELLUM, children: TEAMS.orders + TEAMS.analytics + nq, used: 0 },
    nordline: { quota: nq, children: DEV, used },
    dev: DEV,
    staging: 0,
    order: 'none',
    message: '',
  };
}

const ORDERS: Record<string, { name: 'staging' | 'dev'; want: number; label: Bi }> = {
  'staging-2': { name: 'staging', want: 2, label: bi('тенант staging на 2\u00a0процессора', 'a staging tenant of 2\u00a0CPUs') },
  'staging-5': { name: 'staging', want: 5, label: bi('тенант staging на 5\u00a0процессоров', 'a staging tenant of 5\u00a0CPUs') },
  'dev-3': { name: 'dev', want: 3, label: bi('увеличить dev до 3\u00a0процессоров', 'raise dev to 3\u00a0CPUs') },
};

export function levelsRun(p: Params, broken: Set<string>): Frame<LevelsState>[] {
  const params: Params = { ...p, ...(broken.has('shrink') ? { nordlineCpu: 1 } : {}) };
  const out: Frame<LevelsState>[] = [];
  const s = start({ ...params, nordlineCpu: 6 });
  const snap = (): LevelsState => JSON.parse(JSON.stringify(s));
  out.push({ id: 'vellum', focus: 'vellum', caption: bi('Тенант `vellum` получил 44\u00a0процессора и выдал командам «Заказы» и «Аналитика» 4 и 2, а клиенту Nordline 6. Его собственный пул, `tenant-quota-allocated`, равен 44 − 12 = 32\u00a0процессора.', 'The `vellum` tenant got 44\u00a0CPUs and gave the Orders and Analytics teams 4 and 2, and the customer Nordline 6. Its own pool, `tenant-quota-allocated`, is 44 − 12 = 32\u00a0CPUs.'), state: snap() });
  out.push({ id: 'nordline', focus: 'nordline', caption: bi('Администратор Nordline выдал своему тенанту `dev` 2\u00a0процессора, и у Nordline появился свой пул: 6 − 2 = 4. Квоту самого Nordline меняет только платформенная команда, потому что его объект Tenant лежит у `vellum`.', 'Nordline’s administrator gave its `dev` tenant 2\u00a0CPUs, and Nordline got a pool of its own: 6 − 2 = 4. Only the platform team changes Nordline’s own quota, because its Tenant object lives at `vellum`.'), state: snap() });
  if (s.nordline.used > 0) out.push({ id: 'used', focus: 'nordline', caption: bi(`Приложения самого Nordline заняли ${s.nordline.used}\u00a0процессора лимитов. Они берутся из того же пула, что и квоты будущих детей, и cozystack-api учтёт их при следующем заказе.`, `Nordline’s own applications took ${s.nordline.used}\u00a0CPUs of limits. They come from the same pool as the quotas of future children, and cozystack-api counts them at the next order.`), state: snap() });
  const nq = Number(params.nordlineCpu ?? 6);
  if (nq !== 6) {
    s.nordline.quota = nq;
    s.vellum.children = TEAMS.orders + TEAMS.analytics + nq;
    out.push({
      id: 'shrink', focus: 'nordline',
      caption: bi(`Платформенная команда уменьшила квоту Nordline до ${nq}\u00a0процессора, меньше, чем он уже выдал \`dev\`. Платформа приняла изменение, \`dev\` сохранил свои 2\u00a0процессора, а пул Nordline стал нулевым.`, `The platform team cut Nordline’s quota to ${nq}\u00a0CPU, less than it already gave \`dev\`. The platform accepted the change: \`dev\` kept its 2\u00a0CPUs, and Nordline’s pool became zero.`),
      state: snap(),
      stop: { tool: [...quotaOut(NS, s.nordline), '', `$ kubectl get resourcequota -n ${NS}-dev`, 'NAME           LIMIT', `tenant-quota   limits.cpu: 0/2`].join('\n'), note: bi('Уменьшение квоты родителя ниже суммы детей принимается без ошибки, дети сохраняют свои квоты, а пул родителя становится нулевым. Теперь администратор клиента не сможет ни увеличить ребёнка, ни создать нового.', 'Shrinking a parent below what its children hold is accepted without an error, the children keep their quotas, and the parent’s pool drops to zero. Now the customer’s administrator can neither raise a child nor create a new one.') },
    });
  }
  const o = ORDERS[String(params.order ?? 'none')];
  if (!o) return out;
  s.order = 'sent';
  out.push({ id: 'order', focus: o.name, caption: bi(`Администратор Nordline отправляет заказ, и это ${o.label.ru}. Квоту дочернего тенанта cozystack-api проверяет сразу, ещё до того, как создаст тенант.`, `Nordline’s administrator sends the order: ${o.label.en}. cozystack-api checks a child tenant’s quota at once, before it creates the tenant.`), state: snap() });
  const others = o.name === 'dev' ? 0 : s.nordline.children;
  const remaining = s.nordline.quota - others - s.nordline.used;
  if (o.want > remaining) {
    s.order = 'refused';
    s.message = refusal(o.name, o.want, s.nordline.quota, others, s.nordline.used);
    out.push({
      id: 'refused', focus: o.name,
      caption: bi(`cozystack-api отказал, потому что осталось ${s.nordline.quota} − ${others} − ${s.nordline.used} = ${remaining}, а просят ${o.want}. В сообщении все три слагаемых, и по ним видно, что мешает: квота родителя, выданное другим детям или занятое его подами.`, `cozystack-api refused: what is left is ${s.nordline.quota} − ${others} − ${s.nordline.used} = ${remaining}, and ${o.want} is asked. The message names all three terms, and they show what stands in the way: the parent’s quota, what other children got or what its pods use.`),
      state: snap(),
      stop: { tool: `$ kubectl apply -f ${o.name}.yaml\n${s.message}`, note: bi('Квоту ребёнка ограничивает остаток ближайшего предка, у которого эта квота задана: его квота за вычетом выданного другим детям и занятого его собственным пулом.', 'A child’s quota is bounded by what is left at the nearest ancestor that sets this quota: its quota minus what other children got and what its own pool uses.') },
    });
    return out;
  }
  s.order = 'accepted';
  if (o.name === 'dev') { s.nordline.children += o.want - s.dev; s.dev = o.want; } else { s.staging = o.want; s.nordline.children += o.want; }
  out.push({ id: 'accepted', focus: o.name, caption: bi(`Заказ помещается в остаток ${remaining}, и тенант создан. Пул Nordline уменьшился до ${pool(s.nordline)}, а квота \`vellum\` не изменилась, потому что Nordline делит свою собственную.`, `The order fits the remainder of ${remaining}, and the tenant is created. Nordline’s pool shrank to ${pool(s.nordline)}, while the quota of \`vellum\` did not change, because Nordline shares out its own.`), state: snap() });
  return out;
}

// ── drawing ──

const X0 = 170, W = 600, ROW = [40, 170, 300];
const scale = (n: number, of: number) => (n / of) * W;

function bar(g: SVGGElement, id: string, y: number, name: string, l: Level, focus: boolean, kids: { id: string; label: string; n: number }[]) {
  const of = Math.max(l.quota, l.children + l.used);
  const parts: SVGElement[] = [rect(X0, y, W, 34, 'box box-ns', 4), text(20, y + 14, name, 'dx-mono'), text(20, y + 30, t(bi(`квота ${l.quota}`, `quota ${l.quota}`)), 'dx-small dx-muted')];
  let x = X0;
  for (const k of kids) {
    const w = scale(k.n, of);
    parts.push(rect(x, y, w, 34, 'box box-proc', 0), text(x + 4, y + 21, `${k.label} ${k.n}`, 'dx-small', w - 6));
    x += w;
  }
  if (l.used > 0) { const w = scale(l.used, of); parts.push(rect(x, y, w, 34, 'box box-warn', 0), text(x + 4, y + 21, t(bi(`свои поды ${l.used}`, `own pods ${l.used}`)), 'dx-small', w - 6)); x += w; }
  const over = l.children + l.used > l.quota;
  if (over) parts.push(line([X0 + scale(l.quota, of), y - 6], [X0 + scale(l.quota, of), y + 40], 'wire-err'), text(X0 + scale(l.quota, of) + 4, y - 8, t(bi('граница квоты', 'quota limit')), 'dx-small dx-errt'));
  g.append(el(id, scene, focus ? 'dx-pop' : '', ...parts));
  const free = l.quota - l.children - l.used;
  g.append(el(`pool-${id}`, scene, '', rect(X0, y + 40, W, 22, free > 0 ? 'box box-ok' : 'box box-err', 4), text(X0 + 8, y + 55, t(bi(`пул tenant-quota-allocated: ${pool(l)}, свободно ${Math.max(0, free)}`, `pool tenant-quota-allocated: ${pool(l)}, free ${Math.max(0, free)}`)), free > 0 ? 'dx-small' : 'dx-small dx-errt')));
}

function draw(g: SVGGElement, f: Frame<LevelsState>) {
  const s = f.state;
  bar(g, 'vellum', ROW[0], 'vellum', s.vellum, f.focus === 'vellum', [{ id: 'orders', label: 'orders', n: TEAMS.orders }, { id: 'analytics', label: 'analytics', n: TEAMS.analytics }, { id: 'nordline', label: 'nordline', n: s.nordline.quota }]);
  g.append(line([X0 + scale(6, Math.max(44, s.vellum.children)), ROW[0] + 62], [X0, ROW[1]], 'wire-thin'));
  const kids = [{ id: 'dev', label: 'dev', n: s.dev }, ...(s.staging ? [{ id: 'staging', label: 'staging', n: s.staging }] : [])];
  bar(g, 'nordline', ROW[1], 'nordline', s.nordline, f.focus === 'nordline', kids);
  // The order of the run, on the third row.
  const o = s.order;
  if (o !== 'none') {
    const cls = o === 'refused' ? 'box box-err' : o === 'accepted' ? 'box box-ok' : 'box box-warn';
    const what = s.staging || f.focus === 'staging' ? 'staging' : 'dev';
    const label = o === 'refused' ? bi('отклонён cozystack-api', 'refused by cozystack-api') : o === 'accepted' ? bi('создан', 'created') : bi('заказ отправлен', 'order sent');
    g.append(el(what, scene, f.focus === what ? 'dx-pop' : '', rect(X0, ROW[2], 260, 44, cls, 4), text(X0 + 10, ROW[2] + 18, `Tenant ${what}`, 'dx-mono dx-small'), text(X0 + 10, ROW[2] + 36, t(label), o === 'refused' ? 'dx-small dx-errt' : 'dx-small')));
  }
}

export const levelsScene: Scene<LevelsState> = {
  id: 'cozy.x.c2-quota-levels',
  title: bi('Квота в три уровня', 'A quota on three levels'),
  summary: bi(
    'Полосы показывают квоты двух уровней дерева «Веллума» и заказ на третьем. Синие части полосы выданы дочерним тенантам, жёлтая занята собственными подами, а зелёная строка под полосой — пул `tenant-quota-allocated`, из которого можно выдать новым детям. Под схемой видно, что в этот момент покажет `kubectl get resourcequota`.',
    'The bars show the quotas of two levels of Vellum’s tree and an order on the third. The blue parts of a bar are given to child tenants, the yellow part is used by the tenant’s own pods, and the green line under the bar is the `tenant-quota-allocated` pool from which new children can be given quota. Under the diagram is what `kubectl get resourcequota` shows at that moment.',
  ),
  legend: [
    { cls: 'sw-run', text: bi('Синяя часть: квота, выданная дочернему тенанту', 'Blue part: quota given to a child tenant') },
    { cls: 'sw-warn', text: bi('Жёлтая часть: лимиты собственных подов тенанта', 'Yellow part: limits of the tenant’s own pods') },
    { cls: 'sw-ok', text: bi('Зелёная строка: свободный остаток пула', 'Green line: what is free in the pool') },
    { cls: 'sw-err', text: bi('Красная строка: пул пуст, новых квот выдать нельзя', 'Red line: the pool is empty, no new quota can be given') },
  ],
  knobs: [
    { id: 'nordlineUsed', label: bi('Сколько процессоров лимитов занимают приложения самого Nordline', 'How many CPUs of limits Nordline’s own applications use'), kind: 'choice', default: '0', options: [{ id: '0', label: bi('0', '0') }, { id: '3', label: bi('3', '3') }], group: bi('Nordline', 'Nordline') },
    { id: 'order', label: bi('Что заказывает администратор Nordline', 'What Nordline’s administrator orders'), kind: 'choice', default: 'none', options: [{ id: 'none', label: bi('ничего', 'nothing') }, ...Object.entries(ORDERS).map(([id, o]) => ({ id, label: o.label }))], group: bi('Заказ', 'The order') },
  ],
  breaks: [{ id: 'shrink', label: bi('Платформенная команда уменьшает квоту Nordline до 1\u00a0процессора', 'The platform team cuts Nordline’s quota to 1\u00a0CPU') }],
  asks: [
    {
      id: 'staging-5',
      prompt: bi('У Nordline 6\u00a0процессоров, 2 выданы `dev`, своих подов нет. Чем закончится заказ тенанта staging на 5\u00a0процессоров?', 'Nordline has 6\u00a0CPUs, 2 are given to `dev`, and it has no pods of its own. How does the order of a staging tenant of 5\u00a0CPUs end?'),
      options: [
        { id: 'refused', text: bi('cozystack-api откажет и назовёт остаток 4', 'cozystack-api refuses and names a remainder of 4') },
        { id: 'accepted', text: bi('Тенант создастся: у `vellum` ещё 32\u00a0процессора', 'The tenant is created: `vellum` still has 32\u00a0CPUs') },
        { id: 'pods', text: bi('Тенант создастся, а откажут потом его поды', 'The tenant is created, and its pods are refused later') },
      ],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'order' && c.value === 'staging-5' && p.nordlineUsed !== '3' && !broken?.has('shrink'),
      resolve: (frames) => ((frames[frames.length - 1].state as LevelsState).order === 'refused' ? 'refused' : 'accepted'),
      why: bi('Квоту staging ограничивает Nordline, ближайший предок, у которого квота на процессор задана: 6 − 2 − 0 = 4. Пул `vellum` здесь ни при чём.', 'The quota of staging is bounded by Nordline, the nearest ancestor that sets a CPU quota: 6 − 2 − 0 = 4. The pool of `vellum` has nothing to do with it.'),
    },
    {
      id: 'shrink-dev',
      prompt: bi('Квоту Nordline уменьшили до 1\u00a0процессора, а у `dev` осталось 2. Что ответит платформа, если администратор Nordline увеличит `dev` до 3?', 'Nordline’s quota was cut to 1\u00a0CPU, and `dev` kept 2. What does the platform answer if Nordline’s administrator raises `dev` to 3?'),
      options: [
        { id: 'refused', text: bi('Откажет и назовёт остаток 1', 'It refuses and names a remainder of 1') },
        { id: 'accepted', text: bi('Примет, потому что `dev` уже получил 2', 'It accepts, because `dev` already got 2') },
      ],
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'order' && c.value === 'dev-3' && !!broken?.has('shrink'),
      resolve: (frames) => ((frames[frames.length - 1].state as LevelsState).order === 'refused' ? 'refused' : 'accepted'),
      why: bi('Собственная квота `dev` в остаток не входит, а других детей нет: 1 − 0 − 0 = 1, а просят 3. После уменьшения родителя увеличить ребёнка нельзя, пока родителю не вернут квоту.', 'The own quota of `dev` is not counted in the remainder, and there are no other children: 1 − 0 − 0 = 1, while 3 is asked. After the parent is shrunk a child cannot be raised until the parent gets its quota back.'),
    },
  ],
  cards: {
    vellum: { title: 'vellum', what: bi('Тенант компании «Веллум» с квотой 44\u00a0процессора. Он выдал детям 12, и его пул равен 32. Квоту `vellum` выдаёт администратор платформы в `tenant-root`.', 'The tenant of the company Vellum with a quota of 44\u00a0CPUs. It gave its children 12, and its pool is 32. The quota of `vellum` is set by the platform administrator in `tenant-root`.'), who: bi('Квоту задаёт объект Tenant `vellum` в `tenant-root`, а пул считает контроллер квот тенантов.', 'The quota is set by the Tenant object `vellum` in `tenant-root`, and the tenant quota controller computes the pool.'), see: 'kubectl get resourcequota -n tenant-vellum' },
    orders: { title: 'orders', what: bi('Тенант команды «Заказы» с квотой 4\u00a0процессора, взятой из квоты `vellum`.', 'The Orders team’s tenant with a quota of 4\u00a0CPUs taken from the quota of `vellum`.'), who: bi('Квоту задаёт суперадминистратор `vellum`.', 'A super-admin of `vellum` sets the quota.'), see: 'kubectl get tenant -n tenant-vellum orders' },
    analytics: { title: 'analytics', what: bi('Тенант команды «Аналитика» с квотой 2\u00a0процессора и запретом на балансировщики нагрузки.', 'The Analytics team’s tenant with a quota of 2\u00a0CPUs and no load balancers allowed.'), who: bi('Квоту задаёт суперадминистратор `vellum`.', 'A super-admin of `vellum` sets the quota.'), see: 'kubectl get resourcequota -n tenant-vellum-analytics' },
    nordline: { title: 'nordline', what: bi('Тенант клиента Nordline. Его квота взята из квоты `vellum`, а своим детям он выдаёт из своей. Если квоту уменьшить ниже выданного детям, пул станет нулевым.', 'The tenant of the customer Nordline. Its quota is taken from the quota of `vellum`, and it gives its children quota out of its own. If the quota is cut below what the children got, the pool drops to zero.'), who: bi('Объект Tenant `nordline` лежит в `tenant-vellum`, и меняет его платформенная команда «Веллума».', 'The Tenant object `nordline` lives in `tenant-vellum`, and Vellum’s platform team changes it.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline' },
    dev: { title: 'dev', what: bi('Дочерний тенант Nordline с квотой 2\u00a0процессора. Своя квота `dev` не входит в остаток, когда его увеличивают.', 'Nordline’s child tenant with a quota of 2\u00a0CPUs. The own quota of `dev` is not counted in the remainder when it is raised.'), who: bi('Создал и меняет его администратор Nordline с уровнем `super-admin`.', 'Nordline’s administrator with the `super-admin` level created and changes it.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline-dev' },
    staging: { title: 'staging', what: bi('Тенант, который администратор Nordline заказывает для стенда. cozystack-api проверяет его квоту сразу.', 'The tenant Nordline’s administrator orders for a test environment. cozystack-api checks its quota at once.'), who: bi('Заказ отправляет администратор Nordline в `tenant-vellum-nordline`.', 'Nordline’s administrator sends the order to `tenant-vellum-nordline`.'), see: 'kubectl get tenants -n tenant-vellum-nordline' },
    'pool-vellum': { title: 'tenant-quota-allocated', what: bi('Пул `vellum` равен его квоте за вычетом квот детей. Kubernetes применяет самую строгую из квот пространства имён, поэтому поды `vellum` ограничены пулом.', 'The pool of `vellum`: its quota minus its children’s quotas. Kubernetes applies the strictest of a namespace’s quotas, so the pods of `vellum` are bounded by the pool.'), who: bi('Объект создаёт контроллер квот тенантов, как только у тенанта появляются дети.', 'The tenant quota controller creates the object as soon as the tenant has children.'), see: 'kubectl get resourcequota -n tenant-vellum tenant-quota-allocated' },
    'pool-nordline': { title: 'tenant-quota-allocated', what: bi('Пул Nordline равен его квоте за вычетом квоты `dev`. Из него выдают квоты новым детям и берут лимиты для своих подов.', 'Nordline’s pool: its quota minus the quota of `dev`. New children get their quota from it, and its own pods take their limits from it.'), who: bi('Объект создаёт контроллер квот тенантов.', 'The tenant quota controller creates the object.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline tenant-quota-allocated' },
  },
  size: () => ({ w: 800, h: 360 }),
  scrollOnPhone: true,
  cardUnderStage: true,
  run: levelsRun,
  draw: (g, f) => draw(g, f),
  below(f) {
    const s = f.state;
    const lines = [...quotaOut(NS, s.nordline), ...(s.message ? ['', s.message] : [])];
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term.dx-wrap', {}, lines.join('\n')));
  },
  jump(c, frames) {
    const stop = frames.findIndex((x) => x.stop);
    if (stop >= 0 && (c.kind === 'break' || c.kind === 'param')) return frames.findIndex((x) => x.id === 'refused') >= 0 ? frames.findIndex((x) => x.id === 'refused') : stop;
    return frames.length - 1;
  },
  done: bi('Попробуйте другие заказы, займите пул собственными подами Nordline или уменьшите его квоту в разделе «Сломать».', 'Try other orders, fill the pool with Nordline’s own pods or cut its quota under “Break it”.'),
  doneFor(frames) {
    const s = frames[frames.length - 1].state;
    if (s.order === 'refused') return { ok: false, text: bi('Заказ не поместился в остаток Nordline. Выберите заказ меньше или освободите пул.', 'The order did not fit Nordline’s remainder. Choose a smaller order or free the pool.') };
    return null;
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    if (s.order === 'refused') return bi('Теперь заказ отклонён, и сообщение называет три слагаемых остатка.', 'Now the order is refused, and the message names the three terms of the remainder.');
    if (s.order === 'accepted') return bi(`Теперь заказ принят, и пул Nordline равен ${pool(s.nordline)}.`, `Now the order is accepted, and Nordline’s pool is ${pool(s.nordline)}.`);
    return bi(`Теперь пул Nordline равен ${pool(s.nordline)}.`, `Now Nordline’s pool is ${pool(s.nordline)}.`);
  },
};

const scene = levelsScene;
