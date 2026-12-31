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
import { bi, pluralRu, t, type Bi } from '../../../../../core/i18n';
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
  /** The order of this run and what became of it; an application is accepted and then its pods are refused or run. */
  order: 'none' | 'sent' | 'accepted' | 'refused' | 'running' | 'pods-refused';
  /** The order laid on Nordline's bar while it is checked: what it asks, where it starts and what is left for it. */
  want: { name: string; n: number; start: number; left: number } | null;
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
    want: null,
    message: '',
  };
}

type OrderId = 'staging-2' | 'staging-5' | 'dev-3' | 'app-2';
const ORDERS: Record<OrderId, { name: 'staging' | 'dev' | 'app'; want: number; label: Bi }> = {
  'staging-2': { name: 'staging', want: 2, label: bi('тенант staging на 2\u00a0процессора', 'a staging tenant of 2\u00a0CPUs') },
  'staging-5': { name: 'staging', want: 5, label: bi('тенант staging на 5\u00a0процессоров', 'a staging tenant of 5\u00a0CPUs') },
  'dev-3': { name: 'dev', want: 3, label: bi('увеличить dev до 3\u00a0процессоров', 'raise dev to 3\u00a0CPUs') },
  'app-2': { name: 'app', want: 2, label: bi('Postgres, поды которого просят 2\u00a0процессора лимитов', 'a Postgres whose pods ask for 2\u00a0CPUs of limits') },
};

/** The pods of the ordered Postgres refused by the pool, in the layout of transcripts/10-change-and-events.txt:45. */
export function podsRefusal(want: number, used: number, limited: number): string {
  return `Warning   FailedCreate   job/postgres-reports-1-initdb   Error creating: pods "postgres-reports-1-initdb-7xk2q" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=${want}, used: limits.cpu=${used}, limited: limits.cpu=${limited}`;
}

/** A number as the captions print it: a negative one with the minus sign «−», not a hyphen (v07 Н-6). */
const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));

export function levelsRun(p: Params, broken: Set<string>): Frame<LevelsState>[] {
  const params: Params = { ...p, ...(broken.has('shrink') ? { nordlineCpu: 1 } : {}) };
  const out: Frame<LevelsState>[] = [];
  const s = start({ ...params, nordlineCpu: 6 });
  const snap = (): LevelsState => JSON.parse(JSON.stringify(s));
  out.push({ id: 'vellum', focus: 'vellum', caption: bi('Тенант `vellum` получил 44\u00a0процессора и выдал командам «Заказы» и «Аналитика» 4 и 2, а клиенту Nordline 6. Его собственный пул, `tenant-quota-allocated`, равен 44 − 12 = 32\u00a0процессора.', 'The `vellum` tenant got 44\u00a0CPUs and gave the Orders and Analytics teams 4 and 2, and the customer Nordline 6. Its own pool, `tenant-quota-allocated`, is 44 − 12 = 32\u00a0CPUs.'), state: snap() });
  out.push({ id: 'nordline', focus: 'nordline', caption: bi('Суперадминистратор Nordline выдал своему тенанту `dev` 2\u00a0процессора, и у Nordline появился свой пул: 6 − 2 = 4. Квоту самого Nordline меняет только платформенная команда, потому что его объект Tenant лежит у `vellum`.', 'Nordline’s super-admin gave its `dev` tenant 2\u00a0CPUs, and Nordline got a pool of its own: 6 − 2 = 4. Only the platform team changes Nordline’s own quota, because its Tenant object lives at `vellum`.'), state: snap() });
  if (s.nordline.used > 0) out.push({ id: 'used', focus: 'nordline', caption: bi(`Приложения самого Nordline заняли ${s.nordline.used}\u00a0${pluralRu(s.nordline.used, ['процессор', 'процессора', 'процессоров'])} лимитов. Они берутся из того же пула, что и квоты будущих дочерних тенантов, и cozystack-api учтёт их при следующем заказе.`, `Nordline’s own applications took ${s.nordline.used}\u00a0CPU${s.nordline.used === 1 ? '' : 's'} of limits. They come from the same pool as the quotas of future child tenants, and cozystack-api counts them at the next order.`), state: snap() });
  const nq = Number(params.nordlineCpu ?? 6);
  if (nq !== 6) {
    s.nordline.quota = nq;
    s.vellum.children = TEAMS.orders + TEAMS.analytics + nq;
    out.push({
      id: 'shrink', focus: 'nordline',
      caption: bi(`Платформенная команда уменьшила квоту Nordline до ${nq}\u00a0${pluralRu(nq, ['процессора', 'процессоров', 'процессоров'])}, меньше, чем он уже выдал \`dev\`. Платформа приняла изменение, \`dev\` сохранил свои 2\u00a0процессора, а пул Nordline стал нулевым.`, `The platform team cut Nordline’s quota to ${nq}\u00a0CPU${nq === 1 ? '' : 's'}, less than it already gave \`dev\`. The platform accepted the change: \`dev\` kept its 2\u00a0CPUs, and Nordline’s pool became zero.`),
      state: snap(),
      stop: { tool: [...quotaOut(NS, s.nordline), '', `$ kubectl get resourcequota -n ${NS}-dev`, 'NAME           LIMIT', `tenant-quota   limits.cpu: 0/2`].join('\n'), note: bi('Уменьшение квоты родителя ниже суммы квот дочерних тенантов принимается без ошибки. Дочерние тенанты сохраняют свои квоты, а пул родителя становится нулевым, и теперь суперадминистратор клиента не сможет ни увеличить квоту дочернего тенанта, ни создать новый.', 'Cutting a parent’s quota below what its child tenants hold is accepted without an error, the child tenants keep their quotas, and the parent’s pool drops to zero. Now the customer’s super-admin can neither raise a child tenant’s quota nor create a new child tenant.') },
    });
  }
  const o = ORDERS[String(params.order ?? 'none') as OrderId];
  if (!o) return out;
  s.order = 'sent';
  if (o.name === 'app') {
    // An application is not checked at the order: cozystack-api checks quotas only for a Tenant
    // (pkg/registry/apps/application/quota.go:133–137), and the ResourceQuota of the pool refuses its pods.
    const limited = pool(s.nordline);
    const left = limited - s.nordline.used;
    s.want = { name: 'Postgres', n: o.want, start: s.nordline.children + s.nordline.used, left };
    out.push({ id: 'order', focus: 'nordline', caption: bi(`Суперадминистратор Nordline заказывает ${o.label.ru}. Квоту приложения cozystack-api при заказе не проверяет, поэтому заказ принят сразу, а проверка придёт позже, когда оператор CloudNativePG начнёт создавать поды.`, `Nordline’s super-admin orders ${o.label.en}. cozystack-api does not check an application’s quota at the order, so the order is accepted at once, and the check comes later, when the CloudNativePG operator starts creating pods.`), state: snap() });
    if (o.want > left) {
      s.order = 'pods-refused';
      s.message = podsRefusal(o.want, s.nordline.used, limited);
      const both = s.nordline.used + o.want > s.nordline.quota;
      out.push({
        id: 'pods-refused', focus: 'nordline',
        caption: bi(`Поды Postgres не создаются: пул \`tenant-quota-allocated\` разрешает ${limited}, из них ${s.nordline.used} уже заняты, а поды просят ${o.want}. Приложение остаётся в списке заказанных и не становится готовым, а его HelmRelease через десять минут завершится ошибкой по таймауту установки.`, `The Postgres pods are not created: the pool \`tenant-quota-allocated\` allows ${limited}, ${s.nordline.used} of it is taken, and the pods ask for ${o.want}. The application stays on the list of ordered ones and does not become ready, and its HelmRelease fails after the ten-minute install timeout.`),
        state: snap(),
        stop: { tool: `$ kubectl get events -n ${NS} | grep FailedCreate\n${s.message}`, note: both
          // The admission plugin stops at the first ResourceQuota that is exceeded, and the order in which it reads them is not fixed.
          ? bi('Приложение платформа принимает без проверки квоты, а отказывают его подам. Здесь превышены обе квоты пространства имён, `tenant-quota` и `tenant-quota-allocated`, и событие FailedCreate называет ту, которую API-сервер проверил первой.', 'The platform accepts an application without a quota check, and its pods are refused. Here both quotas of the namespace are exceeded, `tenant-quota` and `tenant-quota-allocated`, and the FailedCreate event names the one the API server checked first.')
          : bi('Приложение платформа принимает без проверки квоты, а отказывают его подам: событие FailedCreate называет квоту пула, запрошенное, занятое и предел. Клиент видит не ошибку заказа, а приложение, которое не становится готовым.', 'The platform accepts an application without a quota check, and its pods are refused: the FailedCreate event names the pool’s quota, what was requested, what is used and the limit. The customer sees no order error, only an application that never becomes ready.') },
      });
      return out;
    }
    s.order = 'running';
    s.nordline.used += o.want;
    s.want = null;
    out.push({ id: 'running', focus: 'nordline', caption: bi(`Поды Postgres поместились в пул: заняты ${s.nordline.used} из ${limited}. Свободного в пуле стало меньше, и следующему заказу тенанта cozystack-api оставит на ${o.want} меньше.`, `The Postgres pods fit the pool: ${s.nordline.used} of ${limited} are taken. The pool has less free room now, and cozystack-api leaves ${o.want} less for the next tenant order.`), state: snap() });
    return out;
  }
  const others = o.name === 'dev' ? s.nordline.children - s.dev : s.nordline.children;
  const remaining = s.nordline.quota - others - s.nordline.used;
  s.want = { name: o.name, n: o.want, start: others + s.nordline.used, left: remaining };
  out.push({ id: 'order', focus: 'nordline', caption: bi(`Суперадминистратор Nordline отправляет заказ, и это ${o.label.ru}. Заказ лёг на полосу Nordline пунктиром: квоту дочернего тенанта cozystack-api проверяет сразу, ещё до того, как создаст тенант.`, `Nordline’s super-admin sends the order: ${o.label.en}. The order lies on Nordline’s bar as a dashed part: cozystack-api checks a child tenant’s quota at once, before it creates the tenant.`), state: snap() });
  if (o.want > remaining) {
    s.order = 'refused';
    s.message = refusal(o.name, o.want, s.nordline.quota, others, s.nordline.used);
    const negative = remaining < 0
      ? bi(' Остаток отрицательный, потому что дочерним тенантам выдано больше квоты родителя.', ' The remainder is negative: the child tenants got more than the parent’s quota.')
      : bi('', '');
    out.push({
      id: 'refused', focus: 'nordline',
      caption: bi(`cozystack-api отказал: осталось ${s.nordline.quota} − ${others} − ${s.nordline.used} = ${signed(remaining)}, а просят ${o.want}, и красная часть заказа лежит за границей остатка.${negative.ru} Сообщение называет квоту родителя, выданное другим дочерним тенантам и занятое его подами.`, `cozystack-api refused: ${s.nordline.quota} − ${others} − ${s.nordline.used} = ${signed(remaining)} is left for an order of ${o.want}, and its red part lies past the remainder.${negative.en} The message names all three terms: the parent’s quota, what other child tenants got, what its pods use.`),
      state: snap(),
      stop: { tool: `$ kubectl apply -f ${o.name}.yaml\n${s.message}`, note: bi('Квоту дочернего тенанта ограничивает остаток ближайшего предка, у которого эта квота задана: его квота за вычетом квот, выданных другим дочерним тенантам, и лимитов, которые заняли его собственные поды.', 'A child tenant’s quota is bounded by what is left at the nearest ancestor that sets this quota: its quota minus what other child tenants got and the limits its own pods use.') },
    });
    return out;
  }
  s.order = 'accepted';
  s.want = null;
  if (o.name === 'dev') { s.nordline.children += o.want - s.dev; s.dev = o.want; } else { s.staging = o.want; s.nordline.children += o.want; }
  out.push({ id: 'accepted', focus: o.name, caption: bi(`Заказ помещается в остаток ${remaining}, и ${o.name === 'dev' ? 'квота `dev` увеличена' : 'тенант создан'}. Пул Nordline уменьшился до ${pool(s.nordline)}, а квота \`vellum\` не изменилась, потому что Nordline делит свою собственную.`, `The order fits the remainder of ${remaining}, and ${o.name === 'dev' ? 'the quota of `dev` is raised' : 'the tenant is created'}. Nordline’s pool shrank to ${pool(s.nordline)}, while the quota of \`vellum\` did not change, because Nordline shares out its own.`), state: snap() });
  return out;
}

// ── drawing ──

const X0 = 170, W = 600, ROW = [40, 170, 300];

interface Share { id: string; label: string; n: number }

/** One tenant's bar: the children's shares (blue), its own pods (yellow), the part not given out (white), an order on it (dashed). */
function bar(g: SVGGElement, id: string, y: number, name: string, l: Level, focus: boolean, kids: Share[], want: LevelsState['want'] = null): number {
  const end = want ? want.start + want.n : 0;
  const of = Math.max(l.quota, l.children + l.used, end);
  const sc = (n: number) => (n / of) * W;
  const parts: SVGElement[] = [rect(X0, y, sc(l.quota), 34, 'box x2-free', 4), text(20, y + 14, name, 'dx-mono'), text(20, y + 30, t(bi(`квота ${l.quota}`, `quota ${l.quota}`)), 'dx-small dx-muted')];
  let x = X0;
  // Labels above the bar take one of two rows: the first where they clear the label before them, or,
  // when neither does, the row that ends first, moved right past its last label (v07 Н-2: «analytics 2»
  // and «nordline 1» printed over each other). Widths are estimated at 6.4 px a sign.
  const rowEnd = [-Infinity, -Infinity];
  for (const k of kids) {
    const w = sc(k.n);
    parts.push(rect(x, y, w, 34, 'box x2-kid', 0));
    // A share too narrow for its name is signed above the bar (СХЕ-4/2: «analytics 2» was cut to «analy»).
    const label = `${k.label} ${k.n}`;
    if (w >= 64) parts.push(text(x + 4, y + 21, label, 'dx-small', w - 6));
    else {
      let row = rowEnd.findIndex((end) => x + 2 >= end + 4);
      if (row < 0) row = rowEnd[0] <= rowEnd[1] ? 0 : 1;
      const lx = Math.max(x + 2, rowEnd[row] + 4);
      parts.push(text(lx, y - 5 - row * 14, label, 'dx-small'));
      rowEnd[row] = lx + label.length * 6.4;
    }
    x += w;
  }
  if (l.used > 0) { const w = sc(l.used); parts.push(rect(x, y, w, 34, 'box box-warn', 0), text(x + 4, y + 21, t(bi(`свои поды ${l.used}`, `own pods ${l.used}`)), 'dx-small', w - 6)); x += w; }
  const edge = X0 + sc(l.quota);
  if (l.children + l.used > l.quota) parts.push(line([edge, y - 6], [edge, y + 40], 'wire-err'), text(edge + 4, y - 8, t(bi('граница квоты', 'quota limit')), 'dx-small dx-errt'));
  if (want) {
    // The order, laid where it would go: the part that fits the remainder dashed yellow, the part past it red.
    const x0 = X0 + sc(want.start);
    const fit = Math.max(0, Math.min(want.n, want.left));
    if (fit > 0) parts.push(rect(x0, y + 3, sc(fit), 28, 'x2-want', 0));
    if (want.n > fit) parts.push(rect(x0 + sc(fit), y + 3, sc(want.n - fit), 28, 'x2-over', 0));
    parts.push(text(x0 + 4, y + 21, `${want.name} ${want.n}`, want.n > fit ? 'dx-small dx-errt' : 'dx-small', Math.max(0, sc(want.n) - 6)));
    const at = X0 + sc(Math.max(0, want.start + Math.max(0, want.left)));
    parts.push(line([at, y - 4], [at, y + 38], 'x2-edge'), text(at + 3, y + 50, t(bi(`остаток ${signed(want.left)}`, `remainder ${signed(want.left)}`)), want.n > fit ? 'dx-small dx-errt' : 'dx-small'));
  }
  g.append(el(id, scene, focus ? 'dx-pop' : '', ...parts));
  const free = l.quota - l.children - l.used;
  const py = want ? y + 56 : y + 40;
  g.append(el(`pool-${id}`, scene, '', rect(X0, py, W, 22, free > 0 ? 'box box-ok' : 'box box-err', 4), text(X0 + 8, py + 15, t(bi(`пул tenant-quota-allocated: ${pool(l)}, свободно ${Math.max(0, free)}`, `pool tenant-quota-allocated: ${pool(l)}, free ${Math.max(0, free)}`)), free > 0 ? 'dx-small' : 'dx-small dx-errt')));
  return of;
}

function draw(g: SVGGElement, f: Frame<LevelsState>) {
  const s = f.state;
  const vkids: Share[] = [{ id: 'orders', label: 'orders', n: TEAMS.orders }, { id: 'analytics', label: 'analytics', n: TEAMS.analytics }, { id: 'nordline', label: 'nordline', n: s.nordline.quota }];
  const of = bar(g, 'vellum', ROW[0], 'vellum', s.vellum, f.focus === 'vellum', vkids);
  // The thread from Nordline's share of `vellum` down to Nordline's own bar.
  const nx = X0 + ((TEAMS.orders + TEAMS.analytics + s.nordline.quota / 2) / of) * W;
  g.append(line([nx, ROW[0] + 62], [X0, ROW[1]], 'wire-thin'));
  // While dev's resize is checked, its old share gives way to the order.
  const resizing = s.want?.name === 'dev';
  const kids: Share[] = [...(resizing ? [] : [{ id: 'dev', label: 'dev', n: s.dev }]), ...(s.staging ? [{ id: 'staging', label: 'staging', n: s.staging }] : [])];
  bar(g, 'nordline', ROW[1], 'nordline', s.nordline, f.focus === 'nordline', kids, s.want);
  // What became of the order, on the third row.
  const o = s.order;
  if (o !== 'none' && o !== 'sent') {
    const bad = o === 'refused' || o === 'pods-refused';
    const what = o === 'running' || o === 'pods-refused' ? 'Postgres reports' : `Tenant ${s.staging || f.focus === 'staging' || s.message.includes('"staging"') ? 'staging' : 'dev'}`;
    const label = o === 'refused' ? bi('отклонён cozystack-api', 'refused by cozystack-api') : o === 'pods-refused' ? bi('принят, а поды отклонены квотой пула', 'accepted, its pods refused by the pool quota') : o === 'running' ? bi('принят, поды работают', 'accepted, its pods run') : bi('создан', 'created');
    const id = o === 'running' || o === 'pods-refused' ? 'app' : s.message.includes('"staging"') || s.staging ? 'staging' : 'dev';
    g.append(el(id, scene, f.focus === id ? 'dx-pop' : '', rect(X0, ROW[2], 300, 44, bad ? 'box box-err' : 'box box-ok', 4), text(X0 + 10, ROW[2] + 18, what, 'dx-mono dx-small'), text(X0 + 10, ROW[2] + 36, t(label), bad ? 'dx-small dx-errt' : 'dx-small')));
  }
}

export const levelsScene: Scene<LevelsState> = {
  id: 'cozy.x.c2-quota-levels',
  title: bi('Квоты родителя, клиента и заказа', 'Quotas of the parent, the customer and the order'),
  summary: bi(
    'Полосы показывают квоты двух уровней дерева «Веллума», `vellum` и Nordline, а третий ряд показывает, чем закончился заказ. Синие части полосы выданы дочерним тенантам, жёлтая занята собственными подами, белая ещё никому не выдана, а зелёная строка под полосой показывает пул `tenant-quota-allocated`, из которого выдают квоты новым дочерним тенантам. Заказ ложится на полосу Nordline пунктиром, и его часть за границей остатка краснеет. Под схемой видно, что в этот момент покажет `kubectl get resourcequota`.',
    'The bars show the quotas of two levels of Vellum’s tree, and the third row shows how the order ended. The blue parts of a bar are given to child tenants, the yellow part is used by the tenant’s own pods, the white part is not given to anyone yet, and the green line under the bar is the `tenant-quota-allocated` pool from which new child tenants get their quota. An order lies on Nordline’s bar as a dashed part, and the part of it past the edge of the remainder turns red. Under the diagram is what `kubectl get resourcequota` shows at that moment.',
  ),
  legend: [
    { cls: 'sw-x2-kid', text: bi('Синяя часть: квота, выданная дочернему тенанту', 'Blue part: quota given to a child tenant') },
    { cls: 'sw-warn', text: bi('Жёлтая часть: лимиты собственных подов тенанта', 'Yellow part: limits of the tenant’s own pods') },
    { cls: 'sw-x2-plain', text: bi('Белая часть: квота, которую тенант ещё никому не выдал', 'White part: quota the tenant has not given to anyone yet') },
    { cls: 'sw-x2-want', text: bi('Пунктир: заказ, который проверяется, в пределах остатка', 'Dashed part: the order being checked, within the remainder') },
    { cls: 'sw-x2-over', text: bi('Красный пунктир: часть заказа за границей остатка', 'Red dashed part: the part of the order past the edge of the remainder') },
    { cls: 'sw-ok', text: bi('Зелёная строка: свободный остаток пула', 'Green line: what is free in the pool') },
    { cls: 'sw-err', text: bi('Красная строка: пул пуст, новых квот выдать нельзя', 'Red line: the pool is empty, no new quota can be given') },
  ],
  knobs: [
    { id: 'nordlineUsed', label: bi('Процессоры, которые заняли приложения самого Nordline (лимиты)', 'CPUs taken by Nordline’s own applications (limits)'), kind: 'choice', default: '0', options: [{ id: '0', label: bi('0', '0') }, { id: '3', label: bi('3', '3') }], group: bi('Nordline', 'Nordline') },
    { id: 'order', label: bi('Заказ суперадминистратора Nordline', 'What Nordline’s super-admin orders'), kind: 'choice', default: 'none', options: [{ id: 'none', label: bi('ничего', 'nothing') }, ...Object.entries(ORDERS).map(([id, o]) => ({ id, label: o.label }))], group: bi('Заказ', 'The order') },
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
      prompt: bi('Квоту Nordline уменьшили до 1\u00a0процессора, а у `dev` осталось 2. Что ответит платформа, если суперадминистратор Nordline увеличит квоту `dev` до 3?', 'Nordline’s quota was cut to 1\u00a0CPU, and `dev` kept 2. What does the platform answer if Nordline’s super-admin raises `dev` to 3?'),
      options: [
        { id: 'refused', text: bi('Откажет и назовёт остаток 1', 'It refuses and names a remainder of 1') },
        { id: 'accepted', text: bi('Примет, потому что `dev` уже получил 2', 'It accepts, because `dev` already got 2') },
      ],
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'order' && c.value === 'dev-3' && !!broken?.has('shrink'),
      resolve: (frames) => ((frames[frames.length - 1].state as LevelsState).order === 'refused' ? 'refused' : 'accepted'),
      why: bi('Собственная квота `dev` в остаток не входит, а других дочерних тенантов нет: 1 − 0 − 0 = 1, а просят 3. После уменьшения квоты родителя увеличить квоту дочернего тенанта нельзя, пока родителю не вернут квоту.', 'The quota of `dev` itself is not counted in the remainder, and there are no other child tenants: 1 − 0 − 0 = 1, while 3 are requested. After the parent’s quota is cut, a child tenant’s quota cannot be raised until the parent gets its quota back.'),
    },
  ],
  cards: {
    vellum: { title: 'vellum', what: bi('Тенант `vellum` принадлежит компании «Веллум», и его квота составляет 44\u00a0процессора. Он выдал дочерним тенантам 12, и его пул равен 32. Квоту `vellum` задают в роли администратора кластера объектом Tenant в `tenant-root`.', '`vellum` is Vellum’s tenant, with a quota of 44\u00a0CPUs. It gave its child tenants 12, and its pool is 32. The quota of `vellum` is set in the cluster administrator role by the Tenant object in `tenant-root`.'), who: bi('Квоту задаёт объект Tenant `vellum` в `tenant-root`, а пул считает контроллер квот тенантов.', 'The quota is set by the Tenant object `vellum` in `tenant-root`, and the tenant quota controller computes the pool.'), see: 'kubectl get resourcequota -n tenant-vellum' },
    orders: { title: 'orders', what: bi('Тенант `orders` принадлежит команде «Заказы» и получил квоту в 4\u00a0процессора из квоты `vellum`.', '`orders` is the Orders team’s tenant, with a quota of 4\u00a0CPUs taken from the quota of `vellum`.'), who: bi('Квоту задаёт суперадминистратор `vellum`.', 'The `vellum` super-admin sets the quota.'), see: 'kubectl get tenant -n tenant-vellum orders' },
    analytics: { title: 'analytics', what: bi('Тенант `analytics` принадлежит команде «Аналитика»; у него квота в 2\u00a0процессора и запрет на балансировщики нагрузки.', '`analytics` is the Analytics team’s tenant, with a quota of 2\u00a0CPUs and no load balancers allowed.'), who: bi('Квоту задаёт суперадминистратор `vellum`.', 'The `vellum` super-admin sets the quota.'), see: 'kubectl get resourcequota -n tenant-vellum-analytics' },
    nordline: { title: 'nordline', what: bi('Тенант `nordline` принадлежит клиенту Nordline. Его квота взята из квоты `vellum`, а своим дочерним тенантам он выдаёт квоты из своей. Если квоту уменьшить ниже выданного дочерним тенантам, пул станет нулевым.', '`nordline` is the tenant of the customer Nordline. Its quota is taken from the quota of `vellum`, and it gives its child tenants quota out of its own. If the quota is cut below what the child tenants got, the pool drops to zero.'), who: bi('Объект Tenant `nordline` лежит в `tenant-vellum`, и меняет его платформенная команда «Веллума».', 'The Tenant object `nordline` lives in `tenant-vellum`, and Vellum’s platform team changes it.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline' },
    dev: { title: 'dev', what: bi('Тенант `dev` — дочерний тенант Nordline с квотой в 2\u00a0процессора. Собственная квота `dev` не входит в остаток, когда эту квоту увеличивают.', '`dev` is Nordline’s child tenant, with a quota of 2\u00a0CPUs. The quota of `dev` itself is not counted in the remainder when it is raised.'), who: bi('Создал и меняет его суперадминистратор Nordline, у которого уровень `super-admin`.', 'Nordline’s super-admin with the `super-admin` level created and changes it.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline-dev' },
    app: { title: 'Postgres reports', what: bi('Приложение Postgres `reports` заказывает суперадминистратор Nordline. Квоту приложения cozystack-api при заказе не проверяет: поды приложения берут лимиты из пула Nordline, и если пул не вмещает их, ResourceQuota отказывает подам событием FailedCreate.', 'Nordline’s super-admin orders the Postgres application `reports`. cozystack-api does not check its quota at the order: the application’s pods take their limits from Nordline’s pool, and if the pool does not hold them, the ResourceQuota refuses the pods with a FailedCreate event.'), who: bi('Заказ отправляет суперадминистратор Nordline, а поды создаёт оператор CloudNativePG.', 'Nordline’s super-admin sends the order, and the CloudNativePG operator creates the pods.'), see: 'kubectl get events -n tenant-vellum-nordline | grep FailedCreate' },
    staging: { title: 'staging', what: bi('Тенант `staging` суперадминистратор Nordline заказывает для своего тестового стенда. cozystack-api проверяет его квоту сразу.', 'Nordline’s super-admin orders the tenant `staging` for a test environment. cozystack-api checks its quota at once.'), who: bi('Заказ отправляет суперадминистратор Nordline в `tenant-vellum-nordline`.', 'Nordline’s super-admin sends the order to `tenant-vellum-nordline`.'), see: 'kubectl get tenants -n tenant-vellum-nordline' },
    'pool-vellum': { title: 'tenant-quota-allocated', what: bi('Пул `vellum` равен его квоте за вычетом квот дочерних тенантов. Kubernetes применяет самую строгую из квот пространства имён, поэтому поды `vellum` ограничены пулом.', 'The pool of `vellum`: its quota minus its child tenants’ quotas. Kubernetes applies the strictest of a namespace’s quotas, so the pods of `vellum` are bounded by the pool.'), who: bi('Объект создаёт контроллер квот тенантов, как только у тенанта появляются дочерние тенанты.', 'The tenant quota controller creates the object as soon as the tenant has child tenants.'), see: 'kubectl get resourcequota -n tenant-vellum tenant-quota-allocated' },
    'pool-nordline': { title: 'tenant-quota-allocated', what: bi('Пул Nordline равен его квоте за вычетом квоты `dev`. Из него выдают квоты новым дочерним тенантам и берут лимиты для собственных подов Nordline.', 'Nordline’s pool: its quota minus the quota of `dev`. New child tenants get their quota from it, and its own pods take their limits from it.'), who: bi('Объект создаёт контроллер квот тенантов.', 'The tenant quota controller creates the object.'), see: 'kubectl get resourcequota -n tenant-vellum-nordline tenant-quota-allocated' },
  },
  size: () => ({ w: 800, h: 370 }),
  scrollOnPhone: true,
  cardUnderStage: true,
  run: levelsRun,
  draw: (g, f) => draw(g, f),
  below(f) {
    const s = f.state;
    const lines = [...quotaOut(NS, s.nordline), ...(s.message ? ['', s.message] : [])];
    return h('div.dx-below', {}, h('h3', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term.dx-wrap.x2-cols', {}, lines.join('\n')));
  },
  jump(c, frames) {
    // Turning the shrink on shows the shrink first, with its trap, and only then the order (СХЕ-3/1).
    const shrink = frames.findIndex((x) => x.id === 'shrink');
    if (c.kind === 'break' && c.on && shrink >= 0) return shrink;
    const end = frames.findIndex((x) => x.id === 'refused' || x.id === 'pods-refused');
    if (end >= 0 && (c.kind === 'break' || c.kind === 'param')) return end;
    return frames.length - 1;
  },
  done: bi('Попробуйте другие заказы, займите пул собственными подами Nordline или уменьшите его квоту в разделе «Сломать».', 'Try other orders, fill the pool with Nordline’s own pods or cut its quota under “Break it”.'),
  doneFor(frames) {
    const s = frames[frames.length - 1].state;
    if (s.order === 'refused') return { ok: false, text: bi('Заказ не поместился в остаток Nordline. Выберите заказ меньше или освободите пул.', 'The order did not fit Nordline’s remainder. Choose a smaller order or free the pool.') };
    if (s.order === 'pods-refused') return { ok: false, text: bi('Приложение принято, но его поды не помещаются в пул Nordline. Освободите пул или закажите приложение меньше.', 'The application is accepted, but its pods do not fit Nordline’s pool. Free the pool or order a smaller application.') };
    return null;
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    if (s.order === 'refused') return bi('Теперь заказ отклонён, и сообщение называет три слагаемых остатка.', 'Now the order is refused, and the message names the three terms of the remainder.');
    if (s.order === 'pods-refused') return bi('Теперь приложение принято, а его поды отклонены квотой пула `tenant-quota-allocated`.', 'Now the application is accepted, and its pods are refused by the pool quota `tenant-quota-allocated`.');
    if (s.order === 'running') return bi(`Теперь поды приложения работают, и в пуле Nordline занято ${s.nordline.used}.`, `Now the application’s pods run, and ${s.nordline.used} of Nordline’s pool is taken.`);
    if (s.order === 'accepted') return bi(`Теперь заказ принят, и пул Nordline равен ${pool(s.nordline)}.`, `Now the order is accepted, and Nordline’s pool is ${pool(s.nordline)}.`);
    return bi(`Теперь пул Nordline равен ${pool(s.nordline)}.`, `Now Nordline’s pool is ${pool(s.nordline)}.`);
  },
};

const scene = levelsScene;
