// cozy.x.tenant-tree — «Дерево тенантов». The tenants grow as branches from
// the root tenant: academy in tenant-root, teama in tenant-academy. Every
// branch carries a quota bar that fills as the tenant orders applications;
// the parent's bar also shows, at its right end, what it handed to its children
// (tenant-quota-allocated). A client's request to a site of teama enters
// through the ingress of the nearest ancestor that runs one, so turning on
// academy's own ingress moves the arrow from the root to academy. An order
// over a quota stops at the level where Cozystack 1.8.0 stops it: a child
// tenant larger than what the parent has left is refused at admission in the
// parent (transcript 08, toobig), an application larger than its tenant is
// accepted, but its pods are refused by the tenant's own quota (transcript
// 08, postgres big). The figures are those of the lab: academy 8 CPU, its
// Postgres orders 1 CPU of limits (two t1.micro instances of 500m).

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, envelope, line, mover, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';

export const ACADEMY_CPU = 8;
export const ORDERS_CPU = 1;
export const ORDER_CPU: Record<string, number> = { micro: 1, big: 4 };

type Spot = 'client' | 'ingress-root' | 'ingress-academy' | 'teama';

export interface TreeState {
  academy: boolean;
  teama: boolean;
  /** CPU of limits used by academy's own applications. */
  academyUsed: number;
  /** CPU handed to teama (allocated out of academy's quota). */
  teamaCpu: number;
  teamaUsed: number;
  /** The order of teama: not yet made, running, or its pods refused by the quota. */
  order: 'none' | 'ok' | 'refused';
  /** The child tenant toobig: not asked, or refused at admission. */
  toobig: 'none' | 'refused';
  /** teama itself was refused at admission (asked for more than academy had left). */
  teamaRefused: boolean;
  /** Whose ingress serves the sites of teama (and academy). */
  ingressOf: 'tenant-root' | 'tenant-academy';
  at: Spot | null;
  from?: Spot;
}

const cap = (ru: string, en: string): Bi => bi(ru, en);
const NB = '\u00a0';
/** 1 процессор, 2 процессора, 5 процессоров, with a non-breaking space. */
export const cpuRu = (n: number) => {
  const d = n % 10;
  const dd = n % 100;
  const form = d === 1 && dd !== 11 ? 'процессор' : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? 'процессора' : 'процессоров';
  return `${n}${NB}${form}`;
};
/** 1 CPU, 2 CPUs, with a non-breaking space. */
export const cpuEn = (n: number) => `${n}${NB}CPU${n === 1 ? '' : 's'}`;

/** What is left of academy's CPU quota for a new child: its quota minus its children and its own use. */
export const remaining = (teamaCpu: number, withTeama: boolean) => ACADEMY_CPU - (withTeama ? teamaCpu : 0) - ORDERS_CPU;

function refusal(name: string, asked: number, allocated: number): string {
  return `$ kubectl apply -f tenant-${name}.yaml\nThe Tenant "${name}" is invalid:\n* spec.resourceQuotas[cpu]: Forbidden: requested ${asked} exceeds the remaining "cpu" quota of ${remaining(allocated, allocated > 0)} of the tenant owning namespace tenant-academy (it allows ${ACADEMY_CPU}, ${allocated} already allocated to other sub-tenants, ${ORDERS_CPU} currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;
}

export function treeRun(p: Params, broken: Set<string>): Frame<TreeState>[] {
  const n = Number(p.teamaCpu);
  const own = p.ingress === true;
  const out: Frame<TreeState>[] = [];
  const base: TreeState = { academy: false, teama: false, academyUsed: 0, teamaCpu: 0, teamaUsed: 0, order: 'none', toobig: 'none', teamaRefused: false, ingressOf: 'tenant-root', at: null };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<TreeState> = {}, stop?: Frame<TreeState>['stop']) => {
    const prev = out.length ? out[out.length - 1].state : base;
    out.push({ id, caption, focus, state: { ...prev, at: null, from: undefined, ...patch }, ...(stop ? { stop } : {}) });
  };

  push('root', cap(
    'Дерево начинается с корневого тенанта `root`, который платформа создаёт при установке. В его пространстве имён `tenant-root` работают общие сервисы, например ingress и мониторинг. Квоты у корневого тенанта в этой установке нет, его ограничивает только ёмкость узлов.',
    'The tree starts with the root tenant `root`, which the platform creates at install time. Shared services such as ingress and monitoring run in its `tenant-root` namespace. This installation set no quota on the root tenant, so only the nodes’ capacity limits it.',
  ), 'root');
  push('academy', cap(
    `Администратор платформы создаёт в \`tenant-root\` тенант \`academy\` с квотой ${cpuRu(ACADEMY_CPU)}. Cozystack заводит для него пространство имён \`tenant-academy\` и ResourceQuota \`tenant-quota\`. Своего ingress у academy ${own ? 'пока нет' : 'нет'}, поэтому метка \`namespace.cozystack.io/ingress\` указывает на \`tenant-root\`.`,
    `The platform administrator creates the \`academy\` tenant in \`tenant-root\` with a quota of ${cpuEn(ACADEMY_CPU)}. Cozystack sets up its \`tenant-academy\` namespace and \`tenant-quota\` ResourceQuota. Academy has ${own ? 'no ingress of its own yet' : 'no ingress of its own'}, so the \`namespace.cozystack.io/ingress\` label points to \`tenant-root\`.`,
  ), 'academy', { academy: true });
  push('orders', cap(
    `Администратор тенанта academy заказывает Postgres \`orders\` из двух экземпляров, у каждого лимит 500m, то есть половина процессора. Поды заняли ${cpuRu(ORDERS_CPU)} из ${ACADEMY_CPU}, и шкала тенанта academy заполнилась на восьмую часть.`,
    `The administrator of the academy tenant orders Postgres \`orders\` with two instances, each with a limit of 500m, half a CPU. The pods took ${cpuEn(ORDERS_CPU)} of ${ACADEMY_CPU}, and the bar of the academy tenant filled by an eighth.`,
  ), 'app-orders', { academyUsed: ORDERS_CPU });

  const left = remaining(0, false);
  if (n > left) {
    push('teama', cap(
      `Суперадминистратор academy просит для дочернего тенанта \`teama\` ${cpuRu(n)}, а у academy осталось ${left}, потому что один из ${ACADEMY_CPU} занят базой \`orders\`. Cozystack отклоняет объект при создании, и причину видно только в ответе на \`kubectl apply\`.`,
      `The super-admin of academy asks for ${cpuEn(n)} for the child tenant \`teama\`, while academy has ${left} left, because one of ${ACADEMY_CPU} is taken by the \`orders\` database. Cozystack rejects the object at creation, and the reason shows only in the reply to \`kubectl apply\`.`,
    ), 'quota-academy', { teamaRefused: true }, { tool: refusal('teama', n, 0), note: cap('Дочерний тенант просит больше, чем осталось у родителя: отказ на уровне тенанта academy, ещё до создания объекта.', 'The child tenant asks for more than its parent has left: rejected at the level of the academy tenant, before the object is created.') });
    return out;
  }
  push('teama', cap(
    `Суперадминистратор academy создаёт дочерний тенант \`teama\` с квотой ${cpuRu(n)} и пространством имён \`tenant-academy-teama\`. Эти процессоры вычитаются из квоты academy и отмечены у правого края её шкалы, а для своих приложений у academy остаётся ${ACADEMY_CPU - n}.`,
    `The super-admin of academy creates the child tenant \`teama\` with a quota of ${cpuEn(n)} and the \`tenant-academy-teama\` namespace. These CPUs come out of academy’s quota and are marked at the right end of its bar, and academy keeps ${ACADEMY_CPU - n} for its own applications.`,
  ), 'teama', { teama: true, teamaCpu: n });

  // The order of teama comes before academy's ingress: the ingress switch jumps to the step of the new
  // ingress, and the order made after it vanished from teama at that step (persona p32 Нино, 31.12.2026).
  const need = ORDER_CPU[String(p.order)] ?? 1;
  if (need > n) {
    push('order', cap(
      `Администратор teama заказывает Postgres \`big\`, которому нужен лимит в ${cpuRu(need)}, а квота teama — ${cpuRu(n)}. Cozystack принимает объект и создаёт HelmRelease, но квота \`tenant-quota\` в \`tenant-academy-teama\` не пропускает под, и через 10${NB}минут HelmRelease завершится ошибкой ожидания.`,
      `A teama administrator orders Postgres \`big\`, which needs a limit of ${cpuEn(need)}, while the quota of teama is ${cpuEn(n)}. Cozystack accepts the object and creates the HelmRelease, but the quota \`tenant-quota\` in \`tenant-academy-teama\` rejects the pod, and the HelmRelease times out after 10${NB}minutes.`,
    ), 'quota-teama', { order: 'refused' }, {
      tool: `$ kubectl get events -n tenant-academy-teama --sort-by=.lastTimestamp | grep exceeded\n8m49s   Warning   FailedCreate   job/postgres-big-1-initdb   Error creating: pods "postgres-big-1-initdb-jdrsv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=${need},…,requests.cpu=${need * 100}m,…, used: limits.cpu=0,…,requests.cpu=0,…, limited: limits.cpu=${n},…,requests.cpu=${n * 100}m,…`,
      note: cap('Приложение больше квоты своего тенанта: объект принят, а поды отклонены квотой тенанта teama.', 'The application is larger than its tenant’s quota: the object is accepted, and the pods are rejected by the quota of the teama tenant.'),
    });
  } else {
    push('order', cap(
      `Администратор тенанта teama заказывает Postgres, которому нужен лимит в ${cpuRu(need)}. Квота teama — ${cpuRu(n)}, поды проходят, и шкала teama заполняется. Шкала academy при этом не меняется: процессоры teama уже вычтены из неё при создании дочернего тенанта.`,
      `The administrator of the teama tenant orders a Postgres that needs a limit of ${cpuEn(need)}. The quota of teama is ${cpuEn(n)}, the pods get through, and the bar of teama fills. Academy’s bar does not change: the CPUs of teama were taken out of it when the child tenant was created.`,
    ), 'app-teama', { order: 'ok', teamaUsed: need });
  }

  const owner = own ? 'tenant-academy' : 'tenant-root';
  const gate: Spot = own ? 'ingress-academy' : 'ingress-root';
  if (own) {
    push('own-ingress', cap(
      'Администратор платформы включает в тенанте academy свой ingress полем `ingress: true`. Теперь метка `namespace.cozystack.io/ingress` на `tenant-academy` и `tenant-academy-teama` указывает на `tenant-academy`, потому что teama пользуется ingress ближайшего предка, у которого он есть.',
      'The platform administrator turns on academy’s own ingress with `ingress: true`. Now the `namespace.cozystack.io/ingress` label on `tenant-academy` and `tenant-academy-teama` points to `tenant-academy`, because teama uses the ingress of its nearest ancestor that has one.',
    ), 'ingress-academy', { ingressOf: owner });
  }
  push('request', cap(
    `Клиент открывает сайт команды по адресу \`teama.academy.example.org\`. Запрос приходит на ingress из пространства имён \`${owner}\`, потому что метка \`namespace.cozystack.io/ingress\` пространства имён \`tenant-academy-teama\` указывает на \`${owner}\`.`,
    `A client opens the team’s site at \`teama.academy.example.org\`. The request arrives at the ingress in the \`${owner}\` namespace, because the \`namespace.cozystack.io/ingress\` label of the \`tenant-academy-teama\` namespace points to \`${owner}\`.`,
  ), gate, { ingressOf: owner, at: gate, from: 'client' });
  push('deliver', cap(
    `Ingress из пространства имён \`${owner}\` передаёт запрос приложению в пространстве имён \`tenant-academy-teama\`. Своей точки входа тенанту teama заводить не пришлось, потому что он унаследовал её от предка.`,
    `The ingress in the \`${owner}\` namespace passes the request to the application in the \`tenant-academy-teama\` namespace. The teama tenant did not have to set up an entry point of its own: it inherited one from its ancestor.`,
  ), 'teama', { at: 'teama', from: gate });

  // The super-admin's second child tenant comes last, so the picture keeps every other knob.
  if (broken.has('toobig')) {
    const r = remaining(n, true);
    push('toobig', cap(
      `Суперадминистратор academy просит ещё один дочерний тенант, \`toobig\`, с квотой 20${NB}процессоров, а у academy осталось ${r}: ${ACADEMY_CPU} минус ${n} у teama минус ${ORDERS_CPU} у базы \`orders\`. Cozystack отклоняет объект при создании и называет остаток в сообщении об ошибке.`,
      `The super-admin of academy asks for one more child tenant, \`toobig\`, with a quota of 20${NB}CPUs, while academy has ${r} left: ${ACADEMY_CPU} minus ${n} for teama minus ${ORDERS_CPU} for the \`orders\` database. Cozystack rejects the object at creation and names what is left in the error.`,
    ), 'toobig', { toobig: 'refused' }, { tool: refusal('toobig', 20, n), note: cap('Отказ на уровне родителя: дочерний тенант не может получить больше, чем у ближайшего предка осталось.', 'Rejected at the parent’s level: a child tenant cannot get more than its nearest ancestor has left.') });
  }

  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

type Rect = { x: number; y: number; w: number; h: number };
interface Layout {
  size: { w: number; h: number };
  root: Rect;
  acad: Rect;
  team: Rect;
  toob: Rect;
  client: Rect;
  /** Where the request envelope stands at each spot: beside the box it reached, never on its labels. */
  pos: Record<Spot, Pt>;
  /** On a phone the line from the client runs down a lane at the right edge instead of across the boxes. */
  lane?: number;
}

/** A wide screen grows the tree to the right of the client; a phone stacks the client, the tenants and the envelope stops in one column. */
const LAYOUT: Record<'wide' | 'narrow', Layout> = {
  wide: {
    size: { w: 800, h: 420 },
    root: { x: 20, y: 18, w: 330, h: 96 },
    acad: { x: 60, y: 150, w: 330, h: 118 },
    team: { x: 100, y: 304, w: 300, h: 106 },
    toob: { x: 440, y: 304, w: 160, h: 70 },
    client: { x: 580, y: 40, w: 200, h: 60 },
    pos: { client: [680, 70], 'ingress-root': [462, 52], 'ingress-academy': [502, 190], teama: [520, 357] },
  },
  narrow: {
    size: { w: 390, h: 584 },
    client: { x: 170, y: 8, w: 202, h: 50 },
    root: { x: 6, y: 68, w: 366, h: 96 },
    acad: { x: 14, y: 214, w: 358, h: 118 },
    team: { x: 22, y: 382, w: 350, h: 106 },
    toob: { x: 22, y: 504, w: 200, h: 70 },
    pos: { client: [271, 33], 'ingress-root': [262, 189], 'ingress-academy': [262, 357], teama: [262, 513] },
    lane: 381,
  },
};
const layoutOf = (narrow: boolean) => LAYOUT[narrow ? 'narrow' : 'wide'];
const HOST = 'teama.academy.example.org';

/** A quota bar: own use, handed to children (hatched) and free, with a label under it. */
function bar(g: SVGGElement, id: string, x: number, y: number, w: number, total: number, used: number, alloc: number, label: string, err = false) {
  const unit = w / total;
  g.append(el(id, scene, '',
    rect(x, y, w, 14, err ? 'box box-err' : 'fill-idle', 3),
    used > 0 ? rect(x, y, used * unit, 14, err ? 'fill-err' : 'fill-ok', 3) : null,
    alloc > 0 ? rect(x + w - alloc * unit, y, alloc * unit, 14, 'fill-mem', 3) : null,
    text(x, y + 28, label, 'dx-mono dx-small')));
  for (let i = 1; i < total; i++) g.append(line([x + i * unit, y], [x + i * unit, y + 14], 'wire-thin'));
}

function draw(g: SVGGElement, f: Frame<TreeState>, v: { animate: boolean; p: Params; narrow?: boolean }) {
  const s = f.state;
  const Lo = layoutOf(!!v.narrow);
  const { root: ROOT, acad: ACAD, team: TEAM, toob: TOOB, client: CL } = Lo;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));
  const own = s.ingressOf === 'tenant-academy';
  // Red frames mark the level where the platform refused: academy for a child tenant too large, teama for an application too large.
  const acadRefused = s.teamaRefused || s.toobig !== 'none';
  // branches
  // A branch opens the card of the child tenant it leads to; a dashed branch means the child does not exist yet.
  const branchLabel = t(bi('дочерний тенант', 'child tenant'));
  g.append(el('academy', scene, '', line([ROOT.x + 40, ROOT.y + ROOT.h], [ACAD.x + 20, ACAD.y], s.academy ? 'wire' : 'wire-dash'),
    text(ROOT.x + 50, (ROOT.y + ROOT.h + ACAD.y) / 2 + 4, branchLabel, 'dx-small dx-muted')));
  g.append(el('teama', scene, '', line([ACAD.x + 40, ACAD.y + ACAD.h], [TEAM.x + 20, TEAM.y], s.teama ? 'wire' : 'wire-dash'),
    text(ACAD.x + 50, (ACAD.y + ACAD.h + TEAM.y) / 2 + 4, branchLabel, 'dx-small dx-muted')));
  if (s.toobig !== 'none') add(line(v.narrow ? [ACAD.x + 8, ACAD.y + ACAD.h] : [ACAD.x + 250, ACAD.y + ACAD.h], v.narrow ? [TOOB.x - 10, TOOB.y + 20] : [TOOB.x + 40, TOOB.y], 'wire-err'));
  // root: its ingress keeps serving the root and every tenant without a nearer one, so it stays lit
  const ingRoot: Rect = { x: ROOT.x + ROOT.w - 100, y: ROOT.y + 22, w: 86, h: 24 };
  g.append(el('root', scene, '', rect(ROOT.x, ROOT.y, ROOT.w, ROOT.h, 'box box-ns'),
    text(ROOT.x + 12, ROOT.y + 22, 'Tenant root', 'dx-big'),
    text(ROOT.x + 12, ROOT.y + 40, 'namespace tenant-root', 'dx-mono dx-small dx-muted'),
    text(ROOT.x + 12, ROOT.y + 62, t(bi('квота не задана', 'no quota set')), 'dx-small dx-muted')));
  g.append(el('ingress-root', scene, '', rect(ingRoot.x, ingRoot.y, ingRoot.w, ingRoot.h, 'chip-hit', 4), text(ingRoot.x + 43, ingRoot.y + 16, 'ingress', 'dx-mono dx-small', 0, 'middle')));
  g.append(el('monitoring', scene, '', rect(ingRoot.x, ROOT.y + 54, 86, 24, 'chip', 4), text(ingRoot.x + 43, ROOT.y + 70, 'monitoring', 'dx-mono dx-small', 0, 'middle')));
  // academy
  const acadCls = s.academy ? (acadRefused ? 'box box-err' : 'box box-ns') : 'box pale';
  g.append(el('academy', scene, s.academy ? '' : 'pale', rect(ACAD.x, ACAD.y, ACAD.w, ACAD.h, acadCls),
    text(ACAD.x + 12, ACAD.y + 22, 'Tenant academy', 'dx-big'),
    text(ACAD.x + 12, ACAD.y + 40, 'namespace tenant-academy', 'dx-mono dx-small dx-muted'),
    text(ACAD.x + 12, ACAD.y + 56, `ingress → ${s.ingressOf}`, 'dx-mono dx-small')));
  if (s.academy) {
    bar(g, 'quota-academy', ACAD.x + 12, ACAD.y + 66, 230, ACADEMY_CPU, s.academyUsed, s.teamaCpu,
      t(bi(`процессоры: занято ${s.academyUsed}, детям ${s.teamaCpu}, из ${ACADEMY_CPU}`, `CPU: used ${s.academyUsed}, children ${s.teamaCpu}, of ${ACADEMY_CPU}`)), acadRefused);
  }
  if (s.academyUsed > 0) g.append(el('app-orders', scene, '', rect(ACAD.x + ACAD.w - 80, ACAD.y + 62, 72, 24, 'chip', 4), text(ACAD.x + ACAD.w - 44, ACAD.y + 78, 'orders', 'dx-mono dx-small', 0, 'middle')));
  const ingAcad: Rect = { x: ACAD.x + ACAD.w - 94, y: ACAD.y + 24, w: 86, h: 24 };
  if (own) g.append(el('ingress-academy', scene, '', rect(ingAcad.x, ingAcad.y, ingAcad.w, ingAcad.h, 'chip-hit', 4), text(ingAcad.x + 43, ingAcad.y + 16, 'ingress', 'dx-mono dx-small', 0, 'middle')));
  // teama
  g.append(el('teama', scene, s.teama ? '' : 'pale', rect(TEAM.x, TEAM.y, TEAM.w, TEAM.h, s.teama ? (s.order === 'refused' ? 'box box-err' : 'box box-ns') : s.teamaRefused ? 'box box-err' : 'box'),
    text(TEAM.x + 12, TEAM.y + 22, 'Tenant teama', 'dx-big'),
    text(TEAM.x + 12, TEAM.y + 40, s.teamaRefused ? t(bi('не создан: отказ при создании', 'not created: rejected at creation')) : 'namespace tenant-academy-teama', s.teamaRefused ? 'dx-small dx-errt' : 'dx-mono dx-small dx-muted')));
  if (s.teama) {
    const used = s.order === 'refused' ? 0 : s.teamaUsed;
    bar(g, 'quota-teama', TEAM.x + 12, TEAM.y + 54, 190, Math.max(1, s.teamaCpu), used, 0,
      t(bi(`процессоры: занято ${used} из ${s.teamaCpu}`, `CPU: used ${used} of ${s.teamaCpu}`)), s.order === 'refused');
  }
  if (s.order !== 'none') {
    // The chip carries the name of the chosen order, whether it fits or not.
    const name = v.p.order === 'big' ? 'big' : 'db';
    g.append(el('app-teama', scene, '', rect(TEAM.x + TEAM.w - 90, TEAM.y + 50, 78, 24, s.order === 'refused' ? 'box box-err' : 'chip', 4), text(TEAM.x + TEAM.w - 51, TEAM.y + 66, name, 'dx-mono dx-small', 0, 'middle')));
  }
  // toobig
  if (s.toobig !== 'none') {
    g.append(el('toobig', scene, '', rect(TOOB.x, TOOB.y, TOOB.w, TOOB.h, 'box box-err'),
      text(TOOB.x + TOOB.w / 2, TOOB.y + 24, 'Tenant toobig', 'dx-small', 0, 'middle'),
      text(TOOB.x + TOOB.w / 2, TOOB.y + 42, 'cpu: 20', 'dx-mono dx-small', 0, 'middle'),
      text(TOOB.x + TOOB.w / 2, TOOB.y + 58, t(bi('отклонён', 'refused')), 'dx-small dx-errt', 0, 'middle')));
  }
  // the client and the request
  g.append(el('client', scene, '', rect(CL.x, CL.y, CL.w, CL.h, 'box'),
    text(CL.x + CL.w / 2, CL.y + (v.narrow ? 20 : 24), t(bi('клиент', 'client')), 'dx-small', 0, 'middle'),
    text(CL.x + CL.w / 2, CL.y + (v.narrow ? 38 : 42), HOST, 'dx-mono dx-small dx-muted', 0, 'middle')));
  if (s.teama) {
    // The line to the ingress that serves teama; the academy's own ingress gets the highlighted line.
    const chip = own ? ingAcad : ingRoot;
    // Solid in both cases: a dashed line in this diagram means a tenant that does not exist yet.
    const cls = own ? 'beam' : 'wire';
    const via = t(bi(`запрос идёт через ingress ${s.ingressOf}`, `the request goes through the ingress in ${s.ingressOf}`));
    if (Lo.lane !== undefined) {
      // On a phone the lane has no room for a label; the client's card names the ingress.
      add(path(`M${Lo.lane} ${CL.y + CL.h} V${chip.y + chip.h / 2} H${chip.x + chip.w}`, cls));
    } else {
      add(line([CL.x, CL.y + CL.h / 2], [chip.x + chip.w, chip.y + chip.h / 2], cls));
      g.append(el('client', scene, '', text((CL.x + chip.x + chip.w) / 2, (CL.y + CL.h / 2 + chip.y + chip.h / 2) / 2 - 8, via, 'dx-small dx-muted', 0, 'middle')));
    }
  }
  if (s.at) {
    const from = s.from ? Lo.pos[s.from] : undefined;
    g.append(mover(from, Lo.pos[s.at], { narrow: !!v.narrow, p: v.p, animate: v.animate }, envelope(['GET /', `Host: ${HOST}`], '', 220)));
  }
}

export const treeScene: Scene<TreeState> = {
  id: 'cozy.x.tenant-tree',
  title: bi('Дерево тенантов', 'Tenant tree'),
  summary: bi(
    'Тенанты растут ветвями от корневого тенанта. У каждой ветви есть шкала квоты процессоров: слева закрашено то, что заняли приложения самого тенанта, у правого края — то, что он выдал дочерним тенантам, а между ними остаётся свободное. Запрос клиента входит через ingress ближайшего предка, у которого ingress есть, а заказ сверх квоты останавливается на том уровне, где его остановила бы платформа.',
    'Tenants grow as branches from the root tenant. Every branch has a CPU quota bar: the filled part on the left is used by the tenant’s own applications, the part at the right end is handed to child tenants, and what lies between is free. A client’s request enters through the ingress of the nearest ancestor that has one, and an order over a quota stops at the level where the platform would stop it.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('Левая часть шкалы: процессоры, занятые приложениями тенанта', 'Left part of a bar: CPUs used by the tenant’s applications') },
    { cls: 'sw-mem', text: bi('Часть у правого края шкалы: процессоры, выданные дочерним тенантам', 'Part at the right end of a bar: CPUs handed to child tenants') },
    { cls: 'sw-env', text: bi('Конверт: запрос клиента к сайту тенанта teama', 'Envelope: a client’s request to a site of the teama tenant') },
    { cls: 'sw-err', text: bi('Красная рамка: тенант, в котором платформа отказала, и отклонённый объект', 'Red frame: the tenant where the platform rejected, and the rejected object') },
  ],
  knobs: [
    {
      id: 'teamaCpu',
      label: bi('Сколько процессоров тенант academy выдаёт дочернему тенанту teama', 'How many CPUs the academy tenant hands to its child tenant teama'),
      kind: 'range',
      default: 2,
      min: 1,
      max: 8,
      step: 1,
      unit: bi('CPU', 'CPU'),
      group: bi('Квоты', 'Quotas'),
    },
    {
      id: 'order',
      label: bi('Что заказывает тенант teama', 'What the teama tenant orders'),
      kind: 'choice',
      default: 'micro',
      group: bi('Квоты', 'Quotas'),
      options: [
        { id: 'micro', label: bi('Postgres из двух экземпляров t1.micro, вместе 1\u00a0процессор', 'Postgres of two t1.micro instances, 1\u00a0CPU together') },
        { id: 'big', label: bi('большая база Postgres big: один экземпляр на 4\u00a0процессора', 'the large Postgres database big: one instance of 4\u00a0CPUs') },
      ],
    },
    {
      id: 'ingress',
      label: bi('Тенант academy запускает свой ingress (ingress: true)', 'The academy tenant runs its own ingress (ingress: true)'),
      kind: 'toggle',
      default: false,
      group: bi('Общие сервисы', 'Shared services'),
    },
  ],
  breaks: [{ id: 'toobig', label: bi('Суперадминистратор academy просит дочерний тенант toobig с квотой 20\u00a0процессоров', 'The super-admin of academy asks for a child tenant toobig with a quota of 20\u00a0CPUs') }],
  asks: [
    {
      id: 'ingress',
      prompt: bi('Тенант academy включает свой ingress, а у тенанта teama своего ingress по-прежнему нет. Через чей ingress пойдут запросы к сайтам тенанта teama?', 'The academy tenant turns on its own ingress, while the teama tenant still has none. Whose ingress will the requests to the sites of the teama tenant go through?'),
      options: [
        { id: 'tenant-root', text: bi('Через ingress корневого тенанта, как и раньше', 'Through the root tenant’s ingress, as before') },
        { id: 'tenant-academy', text: bi('Через ingress, который включила academy, ближайший предок со своим ingress', 'Through the ingress of the academy tenant, the nearest ancestor with an ingress') },
        { id: 'none', text: bi('Ни через чей: сайты teama станут недоступны', 'Through none: the sites of teama become unreachable') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'ingress' && c.value === true,
      resolve: (frames) => frames[frames.length - 1].state.ingressOf,
      why: bi('Метка `namespace.cozystack.io/ingress` у пространства имён тенанта указывает на ближайшего предка, у которого есть свой сервис. Когда такой сервис появляется у academy, метка у teama меняется на `tenant-academy`.', 'The `namespace.cozystack.io/ingress` label on a tenant’s namespace points to the nearest ancestor that runs its own service. Once academy gets one, the label of teama changes to `tenant-academy`.'),
    },
    {
      id: 'big',
      prompt: bi('Квота тенанта teama меньше четырёх процессоров, а база Postgres big просит 4\u00a0процессора на экземпляр. Где остановится заказ?', 'The quota of the teama tenant is below four CPUs, and the Postgres database big asks for 4\u00a0CPUs per instance. Where will the order stop?'),
      options: [
        { id: 'api', text: bi('Cozystack не создаст объект Postgres и ответит ошибкой', 'Cozystack will not create the Postgres object and replies with an error') },
        { id: 'pods', text: bi('Объект Postgres создастся, а под отклонит квота тенанта teama', 'The Postgres object is created, and the quota of teama rejects the pod') },
        { id: 'academy', text: bi('Заказ отклонит квота родительского тенанта academy', 'The quota of the parent tenant academy rejects the order') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'order' && c.value === 'big' && Number(p.teamaCpu) < 4,
      resolve: (frames) => (frames[frames.length - 1].state.order === 'refused' ? 'pods' : 'api'),
      why: bi('Проверку при создании объекта Cozystack делает только для квот дочерних тенантов. Приложение принимается всегда, а его поды проверяет обычная ResourceQuota `tenant-quota` в пространстве имён тенанта, и отказ виден в событиях.', 'Cozystack checks at creation only the quotas of child tenants. An application is always accepted, while its pods are checked by the ordinary ResourceQuota `tenant-quota` in the tenant’s namespace, and the rejection shows in the events.'),
    },
  ],
  cards: {
    root: { title: bi('Корневой тенант root', 'Root tenant root'), what: bi('Корень дерева тенантов, пространство имён `tenant-root`. В нём работают общие сервисы, которыми пользуются потомки, пока не запустят свои.', 'The root of the tenant tree, the `tenant-root` namespace. It runs the shared services its descendants use until they run their own.'), who: bi('Корневой тенант создаёт платформа при установке.', 'The platform creates the root tenant at install time.'), see: 'kubectl get tenants.apps.cozystack.io -n tenant-root' },
    'ingress-root': { title: bi('Ingress корневого тенанта', 'Ingress of the root tenant'), what: bi('Точка входа для сайтов всех тенантов, у которых в цепочке предков нет своего ingress.', 'The entry point for the sites of every tenant that has no ingress of its own up its line of ancestors.'), who: bi('Администратор платформы включает его в корневом тенанте.', 'The platform administrator turns it on in the root tenant.'), see: 'kubectl get namespace tenant-academy-teama --show-labels' },
    monitoring: { title: bi('Мониторинг корневого тенанта', 'Monitoring of the root tenant'), what: bi('Общий мониторинг: метрики потомков собираются сюда, если у них нет своего, и метка `namespace.cozystack.io/monitoring` указывает на `tenant-root`.', 'Shared monitoring: the descendants’ metrics are collected here unless they run their own, and the `namespace.cozystack.io/monitoring` label points to `tenant-root`.'), who: bi('Мониторинг корневого тенанта включает администратор платформы.', 'The platform administrator turns on the root tenant’s monitoring.'), see: 'kubectl get namespace tenant-academy -o jsonpath=\'{.metadata.labels}\'' },
    academy: { title: bi('Тенант academy', 'The academy tenant'), what: bi('Тенант академии, учебной команды «Веллума». Объект `Tenant` лежит в `tenant-root`, а приложения тенанта работают в пространстве имён `tenant-academy`.', 'The tenant of the academy, Vellum’s training team. The `Tenant` object is in `tenant-root`, while the tenant’s applications run in the `tenant-academy` namespace.'), who: bi('Тенант academy создаёт администратор платформы или суперадминистратор корневого тенанта.', 'The academy tenant is created by the platform administrator or a super-admin of the root tenant.'), see: 'kubectl get tenants.apps.cozystack.io -A' },
    'quota-academy': { title: bi('Квота тенанта academy', 'Quota of the academy tenant'), what: bi('Шкала показывает `limits.cpu` объекта `tenant-quota` и то, что выдано детям. Остаток для своих приложений показывает `tenant-quota-allocated`: квота минус выданное дочерним тенантам.', 'The bar shows `limits.cpu` of `tenant-quota` and what was handed to the children. What is left for its own applications is shown by `tenant-quota-allocated`: the quota minus what the child tenants got.'), who: bi('Квоту создаёт Cozystack по полю `spec.resourceQuotas` тенанта.', 'Cozystack creates the quota from the tenant’s `spec.resourceQuotas` field.'), see: 'kubectl get resourcequota -n tenant-academy' },
    'app-orders': { title: bi('Postgres orders', 'Postgres orders'), what: bi('База тенанта academy из двух экземпляров t1.micro: лимит каждого 500m, вместе 1\u00a0процессор.', 'The academy tenant’s database of two t1.micro instances: each has a limit of 500m, 1\u00a0CPU together.'), who: bi('Базу заказывает администратор тенанта academy.', 'The administrator of the academy tenant orders the database.'), see: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy' },
    'ingress-academy': { title: bi('Ingress, включённый в academy', 'The academy tenant’s own ingress'), what: bi('Включается полем `ingress: true` тенанта. С этого момента сайты academy и всех её потомков без своего ingress входят через него.', 'Turned on with the tenant field `ingress: true`. From then on the sites of academy and of all its descendants without an ingress of their own come in through it.'), who: bi('Ingress включает администратор платформы или суперадминистратор корневого тенанта: объект `Tenant` академии лежит в `tenant-root`, а у ролей самой academy там прав нет.', 'The platform administrator or a super-admin of the root tenant turns it on: academy’s `Tenant` object lives in `tenant-root`, where academy’s own roles have no permissions.'), see: 'kubectl get namespace tenant-academy-teama --show-labels' },
    teama: { title: bi('Тенант teama', 'The teama tenant'), what: bi('Дочерний тенант academy. Объект `Tenant` лежит в `tenant-academy`, пространство имён называется `tenant-academy-teama`, а квота вычтена из квоты academy.', 'A child tenant of academy. The `Tenant` object is in `tenant-academy`, the namespace is `tenant-academy-teama`, and its quota is taken out of academy’s.'), who: bi('Тенант teama создаёт суперадминистратор тенанта academy, потому что администратору тенанта создавать тенанты нельзя.', 'A super-admin of the academy tenant creates teama, because a tenant administrator may not create tenants.'), see: 'kubectl get resourcequota -n tenant-academy-teama' },
    'quota-teama': { title: bi('Квота тенанта teama', 'Quota of the teama tenant'), what: bi('ResourceQuota `tenant-quota` в `tenant-academy-teama`. Под, который не помещается в неё, Kubernetes не создаёт, и в событиях появляется `exceeded quota`.', 'The `tenant-quota` ResourceQuota in `tenant-academy-teama`. A pod that does not fit is not created by Kubernetes, and `exceeded quota` appears in the events.'), who: bi('Квоту создаёт Cozystack по полю `spec.resourceQuotas` тенанта teama.', 'Cozystack creates the quota from the `spec.resourceQuotas` field of the teama tenant.'), see: 'kubectl get events -n tenant-academy-teama' },
    'app-teama': { title: bi('Заказ тенанта teama', 'The order of the teama tenant'), what: bi('Postgres, заказанный в `tenant-academy-teama`. Его поды проверяет квота тенанта teama, а не квота academy.', 'A Postgres ordered in `tenant-academy-teama`. Its pods are checked by the quota of the teama tenant, not by academy’s.'), who: bi('Базу заказывает администратор тенанта teama.', 'The administrator of the teama tenant orders the database.'), see: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy-teama' },
    toobig: { title: bi('Тенант toobig', 'The toobig tenant'), what: bi('Дочерний тенант, который просит больше, чем осталось у academy. Cozystack отклоняет его при создании, поэтому объекта нет.', 'A child tenant that asks for more than academy has left. Cozystack rejects it at creation, so the object does not exist.'), who: bi('Тенант toobig просит суперадминистратор тенанта academy.', 'A super-admin of the academy tenant asks for the toobig tenant.'), see: 'kubectl get tenants.apps.cozystack.io -n tenant-academy' },
    client: { title: bi('Клиент', 'Client'), what: bi('Браузер пользователя, который открывает сайт команды teama по имени из домена тенанта. Запрос приходит на тот ingress, на который указывает метка `namespace.cozystack.io/ingress` пространства имён teama, и линия от клиента ведёт к нему.', 'A user’s browser that opens a site of team teama by a name in the tenant’s domain. The request arrives at the ingress that the `namespace.cozystack.io/ingress` label of the namespace of teama points to, and the line from the client leads to it.'), who: bi('Запрос отправляет пользователь сайта.', 'A user of the site sends the request.'), see: 'kubectl get namespace tenant-academy-teama --show-labels' },
  },
  size: (narrow) => layoutOf(narrow).size,
  // After a knob changes, the model shows the step where its effect is visible.
  jump(c, frames) {
    const at = (id: string) => frames.findIndex((f) => f.id === id);
    if (c.kind === 'param' && c.id === 'teamaCpu') return at('teama');
    if (c.kind === 'param' && c.id === 'order') return at('order');
    if (c.kind === 'param' && c.id === 'ingress') return at(c.value ? 'own-ingress' : 'request');
    if (c.kind === 'break' && c.on) return at(c.id);
    return undefined;
  },
  done: bi('Дерево выросло. Теперь двигайте квоту teama, закажите большую базу и включите ingress в academy.', 'The tree has grown. Now move the quota of teama, order the large database and turn on the ingress of academy.'),
  cardUnderStage: true,
  compactPhone: true,
  // The lesson sends the learner to the ingress switch: folded on a phone, it was not found (persona p32 Нино, 31.12.2026).
  controlsOpen: true,
  scrollOnPhone: true,
  run: treeRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const s = f.state;
    if (!s.academy) return null;
    const lines = [`$ kubectl get resourcequota -n tenant-academy`, `NAME                     LIMIT`, `tenant-quota             limits.cpu: ${s.academyUsed}/${ACADEMY_CPU}`];
    if (s.teama) lines.push(`tenant-quota-allocated   limits.cpu: ${s.academyUsed}/${ACADEMY_CPU - s.teamaCpu}`);
    if (s.teama) lines.push('', `$ kubectl get resourcequota -n tenant-academy-teama tenant-quota`, `NAME           LIMIT`, `tenant-quota   limits.cpu: ${s.order === 'ok' ? s.teamaUsed : 0}/${s.teamaCpu}`, '', `$ kubectl get namespace tenant-academy-teama -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/ingress}'`, s.ingressOf);
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term', {}, lines.join('\n')));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'teamaCpu') {
      return last.teamaRefused
        ? bi(`Тенант teama попросил ${cpuRu(Number(c.value))}, а у academy оставалось ${remaining(0, false)}, поэтому Cozystack отклонил его при создании.`, `The teama tenant asked for ${cpuEn(Number(c.value))} while academy had ${remaining(0, false)} left, so Cozystack rejected it at creation.`)
        : bi(`Тенант teama получил ${cpuRu(Number(c.value))}, и у academy для своих приложений осталось ${ACADEMY_CPU - Number(c.value)}: квота дочернего тенанта вычитается из квоты родителя.`, `The teama tenant got ${cpuEn(Number(c.value))}, and academy kept ${ACADEMY_CPU - Number(c.value)} for its own applications: a child tenant’s quota comes out of its parent’s.`);
    }
    if (c.kind === 'param' && c.id === 'ingress') return bi(`Метка ingress на пространстве имён teama теперь указывает на \`${last.ingressOf}\`, и запросы входят через этот ingress.`, `The ingress label on the namespace of teama now points to \`${last.ingressOf}\`, and the requests come in through that ingress.`);
    if (c.kind === 'param' && c.id === 'order') return last.order === 'refused' ? bi('Новый заказ больше квоты тенанта teama: объект принят, а поды отклонены.', 'The new order is larger than the quota of the teama tenant: the object is accepted, and the pods are rejected.') : bi('Новый заказ помещается в квоту тенанта teama, и его поды запущены.', 'The new order fits into the quota of the teama tenant, and its pods run.');
    return null;
  },
};

// `draw` needs the scene for its cards; keep one reference.
const scene = treeScene;
