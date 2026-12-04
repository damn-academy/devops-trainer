// deep.tetris — the scheduler's tetris. Nodes are columns in two zones, each
// with a CPU bar and a memory bar filled by the REQUESTS of the pods on it.
// Pods of the Deployment web fall from the queue one by one: nodes that fail
// a filter go pale with the reason under them, survivors get a score, and the
// block drops into the winner. Then, on another day, the cluster is full of
// low-priority batch pods, and the high-priority payments pod preempts them:
// victims are pushed out to the Pending pile, the preemptor carries
// nominatedNodeName until they are gone, then drops in.
//
// What k8s.scheduler (the Kubernetes course) already shows — filter → score →
// bind for resources, nodeSelector, taints, image locality — is not repeated;
// this model is about where pods land relative to OTHER pods and who is
// pushed out.

import { h, s } from '../../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import { el, rect, text, line, mover, type Frame, type Params, type Scene, type Knob } from '../../explainers/kit';

export const ALLOC = { cpu: 2000, mem: 4096 };
export const NODES = [
  { name: 'worker-1', zone: 'zone-a' },
  { name: 'worker-2', zone: 'zone-a' },
  { name: 'worker-3', zone: 'zone-b' },
  { name: 'worker-4', zone: 'zone-b' },
] as const;
/** What a web pod really uses, whatever it asks for. */
export const WEB_USE = 700;
/** Requests the scoring counts for a pod that sets none (kube-scheduler's non-zero defaults). */
const NZ = { cpu: 100, mem: 200 };
export const BATCH_PRIO = 1000;
export const PAY = { cpu: 1000, mem: 1024 };

export type App = 'web' | 'batch' | 'cache' | 'payments';
export interface TPod { name: string; app: App; cpu: number; mem: number; use: number; prio: number }
export type Why = 'taint' | 'cpu' | 'mem' | 'spread' | 'anti';
export interface Verdict { ok: boolean; why: Why[]; score?: number; fit?: number; spread?: number; anti?: number }

export interface TState {
  act: 'web' | 'prio';
  nodes: TPod[][];
  queue: TPod[];
  falling: TPod | null;
  verdicts: Verdict[] | null;
  /** The column the falling pod just dropped into. */
  drop: number | null;
  pending: TPod[];
  nominated: number | null;
  victims: string[];
  tainted: boolean;
  usage: boolean;
}

export interface Eff { replicas: number; cpu: number; mem: number; anti: string; spread: string; tainted: boolean; usage: boolean }

export function effective(p: Params, broken: Set<string>): Eff {
  return {
    replicas: broken.has('anti') ? 6 : Number(p.replicas),
    cpu: broken.has('noreq') ? 0 : Number(p.cpu),
    mem: broken.has('noreq') ? 0 : Number(p.mem),
    anti: broken.has('anti') ? 'required' : String(p.anti),
    spread: broken.has('zoneb') && p.spread === 'none' ? 'dns' : String(p.spread),
    tainted: broken.has('zoneb'),
    usage: broken.has('noreq'),
  };
}

/** The cluster before the web pods: batch jobs on three nodes, a cache without requests on worker-1. */
export function background(): TPod[][] {
  return [
    [{ name: 'cache', app: 'cache', cpu: 0, mem: 0, use: 2048, prio: 0 }],
    [{ name: 'batch-1', app: 'batch', cpu: 1000, mem: 2048, use: 300, prio: BATCH_PRIO }],
    [{ name: 'batch-2', app: 'batch', cpu: 1000, mem: 2048, use: 300, prio: BATCH_PRIO }],
    [{ name: 'batch-3', app: 'batch', cpu: 1000, mem: 2048, use: 300, prio: BATCH_PRIO }],
  ];
}

const sum = (ps: TPod[], k: 'cpu' | 'mem' | 'use') => ps.reduce((n, x) => n + x[k], 0);
const nz = (ps: TPod[], k: 'cpu' | 'mem') => ps.reduce((n, x) => n + (x[k] || NZ[k]), 0);
const webOn = (ps: TPod[]) => ps.filter((x) => x.app === 'web').length;
export function zoneCounts(nodes: TPod[][]): Record<string, number> {
  const c: Record<string, number> = { 'zone-a': 0, 'zone-b': 0 };
  nodes.forEach((ps, j) => (c[NODES[j].zone] += webOn(ps)));
  return c;
}
const norm = (vals: number[], ok: boolean[]) => {
  const live = vals.filter((_, j) => ok[j]);
  const max = Math.max(...live), min = Math.min(...live);
  return vals.map((v) => (max === min ? 100 : (100 * (max - v)) / (max - min)));
};

/** Filter and score every node for one pod, the way kube-scheduler's default profile does. */
export function judge(nodes: TPod[][], pod: TPod, e: Pick<Eff, 'anti' | 'spread' | 'tainted'>): Verdict[] {
  const zc = zoneCounts(nodes);
  const minZ = Math.min(...Object.values(zc));
  const out: Verdict[] = nodes.map((ps, j) => {
    // TaintToleration, then NodeResourcesFit, PodTopologySpread, InterPodAffinity: the first failing plugin names the reason.
    if (e.tainted && NODES[j].zone === 'zone-b') return { ok: false, why: ['taint'] };
    const short: Why[] = [];
    if (pod.cpu && sum(ps, 'cpu') + pod.cpu > ALLOC.cpu) short.push('cpu');
    if (pod.mem && sum(ps, 'mem') + pod.mem > ALLOC.mem) short.push('mem');
    if (short.length) return { ok: false, why: short };
    if (pod.app === 'web' && e.spread === 'dns' && zc[NODES[j].zone] + 1 - minZ > 1) return { ok: false, why: ['spread'] };
    if (pod.app === 'web' && e.anti === 'required' && webOn(ps) > 0) return { ok: false, why: ['anti'] };
    return { ok: true, why: [] };
  });
  const ok = out.map((v) => v.ok);
  if (!ok.some(Boolean)) return out;
  const fit = nodes.map((ps) => ((ALLOC.cpu - nz(ps, 'cpu') - (pod.cpu || NZ.cpu)) / ALLOC.cpu * 100 + (ALLOC.mem - nz(ps, 'mem') - (pod.mem || NZ.mem)) / ALLOC.mem * 100) / 2);
  const spread = e.spread === 'anyway' && pod.app === 'web' ? norm(nodes.map((_, j) => zc[NODES[j].zone]), ok) : null;
  const anti = e.anti === 'preferred' && pod.app === 'web' ? norm(nodes.map((ps) => webOn(ps)), ok) : null;
  out.forEach((v, j) => {
    if (!v.ok) return;
    v.fit = Math.max(0, Math.round(fit[j]));
    if (spread) v.spread = Math.round(spread[j]);
    if (anti) v.anti = Math.round(anti[j]);
    // weights of the default profile: NodeResourcesFit 1, PodTopologySpread 2, InterPodAffinity 2
    v.score = v.fit + 2 * (v.spread ?? 0) + 2 * (v.anti ?? 0);
  });
  return out;
}

export function winner(vs: Verdict[]): number {
  let best = -1;
  vs.forEach((v, j) => { if (v.ok && (best < 0 || v.score! > vs[best].score!)) best = j; });
  return best;
}

const REASON: Record<Why, string> = {
  taint: "node(s) had untolerated taint {maintenance: true}",
  cpu: 'Insufficient cpu',
  mem: 'Insufficient memory',
  spread: "node(s) didn't match pod topology spread constraints",
  anti: "node(s) didn't match pod anti-affinity rules",
};

/** The FailedScheduling message, as kube-scheduler writes it into the pod's events. */
export function failedMessage(vs: Verdict[]): string {
  const hist = (keys: string[]) => {
    const c = new Map<string, number>();
    for (const k of keys) c.set(k, (c.get(k) ?? 0) + 1);
    return [...c].map(([k, n]) => `${n} ${k}`).sort();
  };
  const reasons = hist(vs.flatMap((v) => v.why.map((w) => REASON[w])));
  // A taint cannot be fixed by evicting pods; a shortage could, if there were lower-priority victims.
  const pre = hist(vs.map((v) => (v.why.includes('taint') ? 'Preemption is not helpful for scheduling' : 'No preemption victims found for incoming pod')));
  return `0/${vs.length} nodes are available: ${reasons.join(', ')}. preemption: 0/${vs.length} nodes are available: ${pre.join(', ')}.`;
}

/** Victims on one node: remove every lower-priority pod, then put back as many as still leave room. */
export function victimsOn(ps: TPod[], pod: TPod): TPod[] | null {
  const lower = ps.filter((x) => x.prio < pod.prio);
  const keep = ps.filter((x) => x.prio >= pod.prio);
  if (sum(keep, 'cpu') + pod.cpu > ALLOC.cpu || sum(keep, 'mem') + pod.mem > ALLOC.mem) return null;
  const victims: TPod[] = [];
  for (const x of [...lower].sort((a, b) => b.prio - a.prio || b.cpu - a.cpu)) {
    if (sum(keep, 'cpu') + x.cpu + pod.cpu <= ALLOC.cpu && sum(keep, 'mem') + x.mem + pod.mem <= ALLOC.mem) keep.push(x);
    else victims.push(x);
  }
  return victims.length ? victims : null;
}

/** The busy day: batch jobs leave too little CPU anywhere for payments. */
export function busyDay(): TPod[][] {
  const b = (i: number, cpu: number): TPod => ({ name: `batch-${i}`, app: 'batch', cpu, mem: 1024, use: 300, prio: BATCH_PRIO });
  return [[b(1, 800), b(2, 800), b(3, 300)], [b(4, 700), b(5, 700), b(6, 500)], [b(7, 700), b(8, 700)], [b(9, 600), b(10, 600), b(11, 600)]];
}

/** The node DefaultPreemption picks: fewest victims, then the lowest priority among them. */
export function pickPreemption(nodes: TPod[][], pod: TPod): { node: number; victims: TPod[] } | null {
  let best: { node: number; victims: TPod[] } | null = null;
  nodes.forEach((ps, j) => {
    const v = victimsOn(ps, pod);
    if (!v) return;
    const top = Math.max(...v.map((x) => x.prio));
    if (!best || top < Math.max(...best.victims.map((x) => x.prio)) || (top === Math.max(...best.victims.map((x) => x.prio)) && v.length < best.victims.length)) best = { node: j, victims: v };
  });
  return best;
}

// ── words ─────────────────────────────────────────────────────────────────

const WHY_RU: Record<Why, string> = {
  taint: 'там стоит taint, который под не терпит',
  cpu: 'там не хватает свободного процессора',
  mem: 'там не хватает свободной памяти',
  spread: 'перекос между зонами стал бы больше одного пода',
  anti: 'там уже работает под web',
};
const WHY_EN: Record<Why, string> = {
  taint: 'they carry a taint the pod does not tolerate',
  cpu: 'there is not enough free CPU there',
  mem: 'there is not enough free memory there',
  spread: 'the zones would then differ by more than one pod',
  anti: 'a web pod already runs there',
};
const CHIP: Record<Why, Bi> = {
  taint: bi('Запрет (taint), для которого у пода нет исключения', 'A taint the pod does not tolerate'),
  cpu: bi('Не хватает процессора', 'Not enough CPU'),
  mem: bi('Не хватает памяти', 'Not enough memory'),
  spread: bi('Перекос зон стал бы больше одного', 'Zones would differ by more than one'),
  anti: bi('Здесь уже есть под web', 'A web pod is already here'),
};

const andRu = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs[xs.length - 1]}`);
const andEn = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const nodesRu = (n: number) => `${n} ${pluralRu(n, ['узел', 'узла', 'узлов'])}`;
const podsRu = (n: number) => `${n} ${pluralRu(n, ['под', 'пода', 'подов'])}`;

function filterCaption(pod: TPod, vs: Verdict[]): Bi {
  const groups = new Map<string, number[]>();
  vs.forEach((v, j) => { if (!v.ok) { const k = v.why.join('+'); groups.set(k, [...(groups.get(k) ?? []), j]); } });
  const ru: string[] = [], en: string[] = [];
  for (const [k, js] of groups) {
    const names = js.map((j) => NODES[j].name);
    const whys = k.split('+') as Why[];
    ru.push(`${names.length > 1 ? 'Узлы' : 'Узел'} ${andRu(names)} ${names.length > 1 ? 'отпадают' : 'отпадает'}, потому что ${andRu(whys.map((w) => WHY_RU[w]))}.`);
    en.push(`${andEn(names)} drop${names.length > 1 ? '' : 's'} out because ${andEn(whys.map((w) => WHY_EN[w]))}.`);
  }
  const live = vs.filter((v) => v.ok).length;
  const head = bi(`Планировщик берёт из очереди под ${pod.name} и проверяет все четыре узла.`, `The scheduler takes ${pod.name} from the queue and checks all four nodes.`);
  const tail = live === 4
    ? bi('Подходят все четыре узла, и каждый получает оценку.', 'All four nodes fit, and each one gets a score.')
    : live
      ? bi(`Остаётся ${nodesRu(live)}, и каждый получает оценку.`, `${live} node${live > 1 ? 's remain' : ' remains'}, and each gets a score.`)
      : bi('Не подошёл ни один узел.', 'No node fits.');
  return { ru: [head.ru, ...ru, tail.ru].join(' '), en: [head.en, ...en, tail.en].join(' ') };
}

function bindCaption(vs: Verdict[], w: number): Bi {
  const live = vs.filter((v) => v.ok);
  const v = vs[w];
  const ru: string[] = [], en: string[] = [];
  if (v.fit === Math.max(...live.map((x) => x.fit!))) { ru.push('по запросам он свободнее остальных'); en.push('by requests it is the emptiest'); }
  if (v.spread !== undefined && new Set(live.map((x) => x.spread)).size > 1 && v.spread === 100) { ru.push('в его зоне меньше подов web'); en.push('its zone has fewer web pods'); }
  if (v.anti !== undefined && new Set(live.map((x) => x.anti)).size > 1 && v.anti === 100) { ru.push('на нём ещё нет пода web'); en.push('no web pod runs on it yet'); }
  if (!ru.length) { ru.push('сумма его баллов больше'); en.push('its points add up to more'); }
  const name = NODES[w].name;
  return bi(
    `Самая высокая оценка у ${name}, потому что ${andRu(ru)}. Планировщик записывает имя узла в под, и блок падает в этот столбец.`,
    `${name} has the highest score because ${andEn(en)}. The scheduler writes the node name into the pod, and the block drops into this column.`);
}

// ── run ───────────────────────────────────────────────────────────────────

export function run(p: Params, broken: Set<string>): Frame<TState>[] {
  const e = effective(p, broken);
  const frames: Frame<TState>[] = [];
  const web: TPod[] = Array.from({ length: e.replicas }, (_, i) => ({ name: `web-${i + 1}`, app: 'web', cpu: e.cpu, mem: e.mem, use: WEB_USE, prio: 0 }));
  let st: TState = { act: 'web', nodes: background(), queue: web, falling: null, verdicts: null, drop: null, pending: [], nominated: null, victims: [], tainted: e.tainted, usage: e.usage };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<TState>, stop?: Frame<TState>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const clone = (ns: TPod[][]) => ns.map((x) => [...x]);

  push('w-start', bi(
    'Каждый столбец — узел кластера, а два столбика внутри показывают, сколько процессора и сколько памяти на нём уже обещано подам. Слева в очереди ждут поды web, и планировщик будет ставить их по одному.',
    'Each column is a node of the cluster, and the two bars inside show how much CPU and how much memory on it is already promised to pods. On the left, web pods wait in the queue, and the scheduler will place them one at a time.'), 'queue', {});
  push('w-bg', e.usage
    ? bi('На трёх узлах уже работают пакетные задачи batch. На worker-1 работает кэш, который не задал requests, поэтому его блок плоский. Красный столбик справа показывает, сколько памяти поды занимают на самом деле, а планировщик его не видит.',
      'Batch jobs already run on three nodes. On worker-1 runs a cache that sets no requests, so its block is flat. The red bar on the right shows how much memory the pods really use, and the scheduler does not see it.')
    : bi('На трёх узлах уже работают пакетные задачи batch и занимают половину процессора и памяти. На worker-1 работает кэш, который не задал requests, поэтому его блок плоский, и планировщик считает этот узел почти пустым.',
      'Batch jobs already run on three nodes and take half the CPU and memory. On worker-1 runs a cache that sets no requests, so its block is flat, and the scheduler counts that node as almost empty.'), 'pod-cache', {});

  let stuck = false;
  for (let i = 0; i < web.length; i++) {
    const pod = web[i];
    const vs = judge(st.nodes, pod, e);
    push(`p${i + 1}-filter`, filterCaption(pod, vs), 'filter', { queue: web.slice(i + 1), falling: pod, verdicts: vs, drop: null });
    const w = winner(vs);
    if (w < 0) {
      const rest = web.slice(i);
      const why = new Set(vs.flatMap((v) => v.why));
      const note = why.has('anti')
        ? bi('Обязательное правило anti-affinity запрещает ставить два пода web на один узел, а узлов меньше, чем реплик. Лишние поды будут ждать, пока не появится новый узел.', 'The required anti-affinity rule forbids two web pods on one node, and there are fewer nodes than replicas. The extra pods will wait until a new node appears.')
        : why.has('spread')
          ? bi('Узлы зоны zone-b закрыты запретом (taint), но зона всё равно входит в расчёт перекоса с нулём подов. Поэтому DoNotSchedule не даёт поставить в zone-a больше одного пода.', 'The zone-b nodes are closed by a taint, but the zone still counts in the skew with zero pods. So DoNotSchedule lets zone-a take only one pod.')
          : bi('Свободного места по запросам не осталось ни на одном узле, а вытеснять подам web некого, потому что у них самый низкий приоритет.', 'No node has room left by requests, and web pods have nobody to preempt because their priority is the lowest.');
      push(`p${i + 1}-pending`, fmt(bi(
        'Под {name} остаётся в очереди со статусом Pending{more}. Планировщик записывает в события пода, почему ни один узел не подошёл.',
        'Pod {name} stays in the queue with status Pending{moreEn}. The scheduler writes into the pod’s events why no node fits.'),
      { name: pod.name, more: rest.length > 1 ? `, а следом за ним ещё ${['', 'один под', 'два пода', 'три пода', 'четыре пода', 'пять подов'][rest.length - 1]}` : '', moreEn: rest.length > 1 ? `, and ${rest.length - 1} more after it` : '' }),
      'pending', { falling: null, queue: [], pending: rest },
      { tool: `$ kubectl describe pod ${pod.name}\n  Warning  FailedScheduling  default-scheduler  ${failedMessage(vs)}`, note });
      stuck = true;
      break;
    }
    const nodes = clone(st.nodes);
    nodes[w].push(pod);
    push(`p${i + 1}-bind`, bindCaption(vs, w), `node-${w}`, { nodes, falling: null, drop: w });
  }

  const zc = zoneCounts(st.nodes);
  const placed = zc['zone-a'] + zc['zone-b'];
  const skew = Math.abs(zc['zone-a'] - zc['zone-b']);
  const most = Math.max(...st.nodes.map(webOn));
  const mostNode = NODES[st.nodes.findIndex((ps) => webOn(ps) === most)].name;
  if (e.usage) {
    const j = st.nodes.findIndex((ps) => sum(ps, 'use') > ALLOC.mem);
    if (j >= 0) {
      const used = sum(st.nodes[j], 'use');
      push('w-overflow', fmt(bi(
        'Планировщик поставил все поды web на {node}, потому что по запросам этот узел пуст. На деле поды занимают там {gi} ГиБ при 4 ГиБ памяти узла, и kubelet начинает выселять поды.',
        'The scheduler put every web pod on {node} because by requests that node is empty. In reality the pods use {gi} GiB there out of the node’s 4 GiB, and kubelet starts evicting pods.'),
      { node: NODES[j].name, gi: (used / 1024).toFixed(1).replace('.', t(bi(',', '.'))) }), 'bar-use', { drop: null },
      { tool: `$ kubectl get events --field-selector involvedObject.name=${NODES[j].name}\nWarning  EvictionThresholdMet        node/${NODES[j].name}  Attempting to reclaim memory\nNormal   NodeHasInsufficientMemory   node/${NODES[j].name}  Node ${NODES[j].name} status is now: NodeHasInsufficientMemory`,
        note: bi('Первая строка значит, что свободной памяти на узле осталось меньше порога и kubelet освобождает её выселением подов. Планировщик смотрит только на requests, поэтому под без requests для него почти ничего не весит, сколько бы он ни занимал.', 'The first line means the node’s free memory fell below the threshold and kubelet frees it by evicting pods. The scheduler looks only at requests, so a pod without requests weighs almost nothing to it, however much it uses.') });
    }
  } else if (!stuck) {
    push('w-sum', fmt(bi(
      'Узел нашли все {nRu}. В зоне zone-a {a}, в зоне zone-b {b}, перекос равен {skew}. Больше всего реплик, {most}, стоит на {node}, и столько же пропадёт сразу, если этот узел выключится.',
      'All {n} replicas found a node. Zone-a has {a}, zone-b has {b}, and the skew is {skew}. The most replicas, {most}, sit on {node}, and that many vanish at once if this node goes down.'),
    { nRu: `${placed} ${pluralRu(placed, ['реплика', 'реплики', 'реплик'])}`, n: placed, a: zc['zone-a'], b: zc['zone-b'], skew, most, node: mostNode }), 'skew', { drop: null });
  }

  // Act 2: priorities.
  const pay: TPod = { name: 'payments', app: 'payments', cpu: PAY.cpu, mem: PAY.mem, use: 800, prio: Number(p.prio) };
  const day = busyDay();
  push('b-start', bi(
    'В другой день кластер заполнили пакетные задачи batch с приоритетом 1000. Подов web здесь нет, а свободного процессора на каждом узле осталось меньше одного ядра.',
    'On another day the cluster is full of batch jobs with priority 1000. There are no web pods here, and every node has less than one core of CPU left.'),
  'pod-batch', { act: 'prio', nodes: day, queue: [pay], falling: null, verdicts: null, drop: null, pending: [], tainted: false, usage: false });
  const vs = judge(day, pay, { anti: 'none', spread: 'none', tainted: false });
  push('b-arrive', fmt(bi(
    'Приходит под payments с приоритетом {prio}, он просит целое ядро. Ни на одном узле столько свободного процессора нет, и все четыре столбца бледнеют.',
    'The payments pod arrives with priority {prio} and asks for a whole core. No node has that much free CPU, and all four columns go pale.'), { prio: pay.prio }), 'pod-payments', { queue: [], falling: pay, verdicts: vs });
  if (p.never) {
    push('b-never', bi('У пода payments стоит preemptionPolicy: Never, поэтому вытеснять других он не будет. Под ждёт в очереди, пока место не освободится само.', 'The payments pod has preemptionPolicy: Never, so it will not preempt anyone. The pod waits in the queue until room frees up on its own.'),
      'pending', { falling: null, pending: [pay] },
      { tool: `$ kubectl describe pod payments\n  Warning  FailedScheduling  default-scheduler  0/4 nodes are available: 4 Insufficient cpu. preemption: not eligible due to preemptionPolicy=Never.`,
        note: bi('Сообщение говорит, что процессора не хватает на всех четырёх узлах, а вытеснение для этого пода запрещено его собственной настройкой.', 'The message says CPU is short on all four nodes, and preemption is forbidden for this pod by its own setting.') });
    return frames;
  }
  const pick = pickPreemption(day, pay);
  if (!pick) {
    push('b-novictims', fmt(bi('Приоритет payments ({prio}) не выше, чем у batch (1000), поэтому вытеснять некого. Под ждёт в очереди со статусом Pending.', 'The priority of payments ({prio}) is not above that of batch (1000), so there is nobody to preempt. The pod waits in the queue as Pending.'), { prio: pay.prio }),
      'pending', { falling: null, pending: [pay] },
      { tool: `$ kubectl describe pod payments\n  Warning  FailedScheduling  default-scheduler  ${failedMessage(vs)}`,
        note: bi('Вторая часть сообщения, после слова preemption, говорит, что на всех узлах не нашлось подов с приоритетом ниже, чем у payments.', 'The second part of the message, after the word preemption, says no node had pods with a priority lower than payments.') });
    return frames;
  }
  const vNames = pick.victims.map((x) => x.name);
  push('b-pick', fmt(bi(
    'Приоритет payments выше, чем у batch, и планировщик ищет, кого вытеснить. Меньше всего жертв на {node}, только {victims}. Планировщик записывает в под nominatedNodeName: {node} и посылает жертвам команду завершиться.',
    'Payments outranks batch, so the scheduler looks for pods to preempt. {node} needs the fewest victims, only {victims}. The scheduler writes nominatedNodeName: {node} into the pod and tells the victims to terminate.'),
  { node: NODES[pick.node].name, victims: vNames.join(', ') }), 'nominated', { nominated: pick.node, victims: vNames });
  const after = clone(day);
  after[pick.node] = after[pick.node].filter((x) => !vNames.includes(x.name));
  push('b-evict', fmt(bi(
    'Жертвы завершаются за отведённый им срок и уходят с узла. Задание batch создаёт им замену, но места для неё нет, поэтому новые поды batch ждут в стопке Pending.',
    'The victims terminate within their grace period and leave the node. The batch job creates replacements, but there is no room for them, so the new batch pods wait in the Pending pile.'),
  {}), 'pending', { nodes: after, pending: pick.victims.map((x) => ({ ...x, name: `${x.name}-new` })), victims: [] });
  const placedNodes = clone(after);
  placedNodes[pick.node].push(pay);
  push('b-bind', fmt(bi(
    'Место на {node} освободилось, и в следующем цикле планировщик ставит туда payments. Поле nominatedNodeName больше не нужно, его заменяет spec.nodeName.',
    'Room on {node} is free, and in the next cycle the scheduler places payments there. The nominatedNodeName field is no longer needed; spec.nodeName replaces it.'),
  { node: NODES[pick.node].name }), `node-${pick.node}`, { nodes: placedNodes, falling: null, nominated: null, drop: pick.node });
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

const ASK = bi('Что просит под', 'What the pod asks for');
const RULES = bi('Правила размещения', 'Placement rules');
const PRIO = bi('Приоритеты', 'Priorities');

const knobs: Knob[] = [
  { id: 'cpu', label: bi('Сколько процессора просит под web (requests.cpu, в тысячных долях ядра)', 'CPU each web pod asks for (requests.cpu, in thousandths of a core)'), kind: 'range', min: 100, max: 1500, step: 100, default: 500, unit: bi('m', 'm'), group: ASK },
  { id: 'mem', label: bi('Сколько памяти просит под web (requests.memory)', 'Memory each web pod asks for (requests.memory)'), kind: 'range', min: 256, max: 2048, step: 256, default: 1024, unit: bi('МиБ', 'MiB'), group: ASK },
  { id: 'replicas', label: bi('Сколько реплик у Deployment web', 'How many replicas the web Deployment has'), kind: 'range', min: 3, max: 6, step: 1, default: 4, group: ASK },
  { id: 'anti', label: bi('Не ставить два пода web на один узел (podAntiAffinity по имени узла)', 'Keep web pods off each other’s node (podAntiAffinity by hostname)'), kind: 'choice', default: 'none', group: RULES, options: [
    { id: 'none', label: bi('Правила нет', 'No rule') },
    { id: 'required', label: bi('Обязательно', 'Required') },
    { id: 'preferred', label: bi('По возможности', 'Preferred') },
  ] },
  { id: 'spread', label: bi('Делить поды web между зонами поровну (topologySpreadConstraints, maxSkew 1)', 'Spread web pods evenly across zones (topologySpreadConstraints, maxSkew 1)'), kind: 'choice', default: 'none', group: RULES, options: [
    { id: 'none', label: bi('Правила нет', 'No rule') },
    { id: 'dns', label: bi('Строго (DoNotSchedule)', 'Strict (DoNotSchedule)') },
    { id: 'anyway', label: bi('По возможности (ScheduleAnyway)', 'Best effort (ScheduleAnyway)') },
  ] },
  { id: 'prio', label: bi('Приоритет пода payments, значение его PriorityClass (у batch 1000)', 'Priority of the payments pod, its PriorityClass value (batch has 1000)'), kind: 'range', min: 0, max: 10000, step: 500, default: 10000, group: PRIO },
  { id: 'never', label: bi('Под payments не вытесняет других (preemptionPolicy: Never)', 'The payments pod does not preempt others (preemptionPolicy: Never)'), kind: 'toggle', default: false, group: PRIO },
];

const nodeCard = (j: number) => ({
  title: `${NODES[j].name} (${NODES[j].zone})`,
  what: bi(`Узел кластера: 2 ядра и 4 ГиБ памяти, которые можно раздать подам по requests. Метка \`topology.kubernetes.io/zone=${NODES[j].zone}\` говорит, в какой зоне он стоит.`, `A cluster node: 2 cores and 4 GiB of memory to hand out to pods by requests. The label \`topology.kubernetes.io/zone=${NODES[j].zone}\` says which zone it stands in.`),
  who: bi('Узел регистрирует kubelet, а метку зоны ставит облачный провайдер или администратор.', 'kubelet registers the node; the cloud provider or an administrator sets the zone label.'),
  see: `kubectl describe node ${NODES[j].name}`,
});

export const tetrisScene: Scene<TState> = {
  id: 'deep.tetris',
  title: bi('Тетрис планировщика, или куда встают поды и кого вытесняют', 'The scheduler’s tetris, or where pods land and who gets pushed out'),
  summary: bi(
    'Четыре столбца изображают четыре узла в двух зонах. Столбики внутри узла заполняются блоками подов по их запросам (requests): левый показывает процессор, правый память. Поды web падают из очереди по одному: неподходящие узлы бледнеют с причиной под столбцом, подходящие получают оценку, и блок падает в узел с самой высокой. Во второй части под с высоким приоритетом вытесняет пакетные задачи.',
    'The columns are four nodes in two zones. The bars inside a node fill with pod blocks by their requests: the left bar is CPU, the right one memory. Web pods fall from the queue one by one: nodes that do not fit go pale with the reason under the column, the rest get a score, and the block drops into the node with the highest one. In the second part a high-priority pod preempts batch jobs.'),
  legend: [
    { cls: 'sw-x4-web', text: bi('под web, высота блока равна его запросу', 'a web pod; the block’s height is its request') },
    { cls: 'sw-x4-batch', text: bi('пакетная задача batch с приоритетом 1000', 'a batch job with priority 1000') },
    { cls: 'sw-x4-cache', text: bi('кэш без requests: для планировщика он плоский', 'a cache without requests: flat to the scheduler') },
    { cls: 'sw-x4-pay', text: bi('под payments с высоким приоритетом', 'the high-priority payments pod') },
    { cls: 'sw-x4-victim', text: bi('жертва вытеснения', 'a preemption victim') },
    { cls: 'sw-x4-use', text: bi('сколько памяти поды занимают на самом деле', 'how much memory the pods really use') },
    { cls: 'sw-pale', text: bi('узел не прошёл проверку', 'the node failed a check') },
  ],
  knobs,
  breaks: [
    { id: 'noreq', label: bi('Под web не задаёт requests', 'The web pod sets no requests') },
    { id: 'anti', label: bi('Обязательное anti-affinity при шести репликах на четырёх узлах', 'Required anti-affinity with six replicas on four nodes') },
    { id: 'zoneb', label: bi('На узлах зоны zone-b стоит запрет maintenance', 'Zone-b has no free nodes: they carry the maintenance taint') },
  ],
  asks: [
    {
      id: 'zone-taint',
      prompt: bi('Четыре узла, по два в каждой зоне. Поды web делятся между зонами строго (maxSkew 1, DoNotSchedule), а на оба узла zone-b поставили запрет, для которого у подов web нет исключения. Места в zone-a хватает на всех. Сколько реплик web запустятся?', 'Four nodes, two per zone. Web pods are spread across zones strictly (maxSkew 1, DoNotSchedule), and both zone-b nodes got a taint web pods do not tolerate. Zone-a has room for all of them. How many web replicas will start?'),
      options: [
        { id: 'one', text: bi('Одна, остальные останутся в Pending', 'One; the rest stay Pending') },
        { id: 'all', text: bi('Все, они встанут на узлы зоны zone-a', 'All of them, on the zone-a nodes') },
        { id: 'half', text: bi('Половина, по числу доступных зон', 'Half, by the number of usable zones') },
        { id: 'none', text: bi('Ни одной, все останутся в Pending', 'None; all of them stay Pending') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'zoneb' && c.on && p.spread !== 'anyway' && Number(p.cpu) <= 500 && Number(p.mem) <= 1024,
      resolve: (f) => {
        const last = (f as Frame<TState>[]).filter((x) => x.state.act === 'web').at(-1)!.state;
        const n = last.nodes.reduce((k: number, ps: TPod[]) => k + webOn(ps), 0);
        const total = n + last.pending.filter((x: TPod) => x.app === 'web').length;
        return n === 0 ? 'none' : n === 1 ? 'one' : n === total ? 'all' : 'half';
      },
      why: bi('Запрет не убирает зону из расчёта перекоса: по умолчанию nodeTaintsPolicy: Ignore, и zone-b считается зоной с нулём подов. Первый под в zone-a даёт перекос 1, второй дал бы 2, поэтому DoNotSchedule его не пускает.', 'A taint does not remove the zone from the skew: by default nodeTaintsPolicy is Ignore, and zone-b counts as a zone with zero pods. The first pod in zone-a makes the skew 1, a second would make it 2, so DoNotSchedule refuses it.'),
    },
    {
      id: 'never',
      prompt: bi('Кластер заполнен пакетными задачами batch с приоритетом 1000. Приходит под payments с более высоким приоритетом и настройкой preemptionPolicy: Never, места для него нет нигде. Что с ним будет?', 'The cluster is full of batch jobs with priority 1000. The payments pod arrives with a higher priority and preemptionPolicy: Never, and there is no room for it anywhere. What happens to it?'),
      options: [
        { id: 'wait', text: bi('Будет ждать в Pending, пока место не освободится само', 'It waits as Pending until room frees up on its own') },
        { id: 'evict', text: bi('Вытеснит один под batch и запустится', 'It preempts one batch pod and starts') },
        { id: 'front', text: bi('Встанет в начало очереди и вытеснит всех, кто ниже', 'It jumps the queue and preempts everyone below it') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'never' && c.value === true,
      resolve: (f) => ((f as Frame<TState>[]).at(-1)!.state.nodes.some((ps) => ps.some((x) => x.app === 'payments')) ? 'evict' : 'wait'),
      why: bi('Never отключает только вытеснение. Высокий приоритет по-прежнему ставит под впереди других в очереди планировщика, но освобождать место за счёт чужих подов он не будет.', 'Never turns off only preemption. The high priority still puts the pod ahead of others in the scheduler’s queue, but it will not make room at other pods’ expense.'),
    },
  ],
  cards: {
    queue: { title: bi('Очередь планировщика', 'The scheduling queue'), what: bi('Поды без узла (поле `spec.nodeName` пустое) ждут здесь. Планировщик берёт их по одному, впереди поды с более высоким приоритетом.', 'Pods without a node (an empty `spec.nodeName`) wait here. The scheduler takes them one at a time, higher-priority pods first.'), who: bi('Под создаёт ReplicaSet по шаблону Deployment, а в очередь его кладёт kube-scheduler.', 'The ReplicaSet creates the pod from the Deployment’s template, and kube-scheduler queues it.'), see: 'kubectl get pods --field-selector spec.nodeName=' },
    'zone-a': { title: 'zone-a', what: bi('Зона доступности: узлы worker-1 и worker-2 стоят в одной стойке или одном зале и могут отключиться вместе. Правило распределения по зонам считает поды web в каждой зоне.', 'An availability zone: worker-1 and worker-2 stand in one rack or hall and can go down together. The zone spread rule counts web pods per zone.'), who: bi('Метку `topology.kubernetes.io/zone` ставит облачный провайдер или администратор.', 'The cloud provider or an administrator sets the `topology.kubernetes.io/zone` label.'), see: 'kubectl get nodes -L topology.kubernetes.io/zone' },
    'zone-b': { title: 'zone-b', what: bi('Вторая зона доступности, узлы worker-3 и worker-4.', 'The second availability zone, nodes worker-3 and worker-4.'), who: bi('Метку `topology.kubernetes.io/zone` ставит облачный провайдер или администратор.', 'The cloud provider or an administrator sets the `topology.kubernetes.io/zone` label.'), see: 'kubectl get nodes -L topology.kubernetes.io/zone' },
    'node-0': nodeCard(0), 'node-1': nodeCard(1), 'node-2': nodeCard(2), 'node-3': nodeCard(3),
    'bar-cpu': { title: bi('Столбик процессора', 'The CPU bar'), what: bi('Сумма `requests.cpu` подов на узле из 2000m, то есть двух ядер. Столбик показывает обещания, а не загрузку, и под может занимать больше или меньше обещанного.', 'The sum of `requests.cpu` of the pods on the node, out of 2000m, two cores. These are promises, not load: a pod may use more or less.'), who: bi('Считает планировщик (плагин NodeResourcesFit) по описаниям подов.', 'The scheduler counts it (the NodeResourcesFit plugin) from the pod specs.'), see: 'kubectl describe node worker-1 | grep -A8 "Allocated resources"' },
    'bar-mem': { title: bi('Столбик памяти', 'The memory bar'), what: bi('Сумма `requests.memory` подов на узле из 4 ГиБ, которые узел отдаёт подам.', 'The sum of `requests.memory` of the pods on the node, out of the 4 GiB the node gives to pods.'), who: bi('Считает планировщик по описаниям подов.', 'The scheduler counts it from the pod specs.'), see: 'kubectl describe node worker-1 | grep -A8 "Allocated resources"' },
    'bar-use': { title: bi('Сколько памяти занято на самом деле', 'Memory really in use'), what: bi('Настоящий расход памяти подами на узле. Планировщик его не видит, его видит kubelet, и когда свободной памяти мало, kubelet выселяет поды.', 'The real memory use of the pods on the node. The scheduler does not see it; kubelet does, and when free memory runs low it evicts pods.'), who: bi('Считает ядро в контрольных группах, kubelet читает его оттуда.', 'The kernel counts it in control groups; kubelet reads it there.'), see: 'kubectl top node worker-1' },
    'pod-web': { title: bi('Под web', 'A web pod'), what: bi('Реплика Deployment web. Высота блока равна её запросу процессора и памяти.', 'A replica of the web Deployment. The block’s height is its CPU and memory request.'), who: bi('ReplicaSet по шаблону Deployment.', 'The ReplicaSet, from the Deployment template.'), see: 'kubectl get pods -l app=web -o wide' },
    'pod-batch': { title: bi('Пакетная задача batch', 'A batch job'), what: bi('Под задания Job с PriorityClass `batch-low` (значение 1000). Его можно вытеснить ради пода с более высоким приоритетом, и Job потом создаст замену.', 'A pod of a Job with PriorityClass `batch-low` (value 1000). It can be preempted for a higher-priority pod, and the Job then creates a replacement.'), who: bi('Контроллер Job.', 'The Job controller.'), see: 'kubectl get pods -l app=batch -o custom-columns=NAME:.metadata.name,PRIO:.spec.priority' },
    'pod-cache': { title: bi('Кэш без requests', 'A cache without requests'), what: bi('Под, который не задал requests. Для планировщика он почти ничего не весит (при оценке узла он считается за 100m и 200 МиБ), хотя занимает 2 ГиБ памяти.', 'A pod that sets no requests. To the scheduler it weighs almost nothing (scoring counts it as 100m and 200 MiB), though it uses 2 GiB of memory.'), who: bi('Его описал кто-то из команды, не указав раздел resources.', 'Someone on the team created it without a resources section.'), see: 'kubectl get pod cache -o jsonpath={.spec.containers[0].resources}' },
    'pod-payments': { title: bi('Под payments', 'The payments pod'), what: bi('Важный под с PriorityClass `critical-payments`. Его приоритет ставит его впереди в очереди и разрешает вытеснять поды с меньшим приоритетом.', 'An important pod with PriorityClass `critical-payments`. Its priority puts it ahead in the queue and lets it preempt lower-priority pods.'), who: bi('Deployment payments, приоритет подставляет admission-плагин Priority по имени класса.', 'The payments Deployment; the Priority admission plugin fills in the value from the class name.'), see: 'kubectl get priorityclass' },
    filter: { title: bi('Почему узел не подошёл', 'Why the node does not fit'), what: bi('Итог проверок (фильтров) планировщика. Он пишет их в событие FailedScheduling так: `node(s) had untolerated taint`, `Insufficient cpu`, `Insufficient memory`, `node(s) didn\'t match pod topology spread constraints`, `node(s) didn\'t match pod anti-affinity rules`.', 'The outcome of the scheduler’s checks (filters). In the FailedScheduling event it writes them as `node(s) had untolerated taint`, `Insufficient cpu`, `Insufficient memory`, `node(s) didn\'t match pod topology spread constraints`, `node(s) didn\'t match pod anti-affinity rules`.'), who: bi('Плагины фильтрации kube-scheduler: TaintToleration, NodeResourcesFit, PodTopologySpread, InterPodAffinity.', 'kube-scheduler’s filter plugins: TaintToleration, NodeResourcesFit, PodTopologySpread, InterPodAffinity.'), see: 'kubectl describe pod web-5 | grep -A3 Events' },
    score: { title: bi('Оценка узла', 'The node’s score'), what: bi('Баллы, по которым планировщик выбирает из подходящих узлов. Свободный по запросам узел получает больше; правила «по возможности» добавляют баллы с весом 2.', 'Points by which the scheduler chooses among the nodes that fit. A node with more room by requests gets more; best-effort rules add points with weight 2.'), who: bi('Плагины оценки kube-scheduler: NodeResourcesFit, PodTopologySpread, InterPodAffinity.', 'kube-scheduler’s score plugins: NodeResourcesFit, PodTopologySpread, InterPodAffinity.'), see: 'kube-scheduler --v=10' },
    pending: { title: bi('Ждут узла (Pending)', 'Waiting for a node (Pending)'), what: bi('Поды, которым планировщик не нашёл узла. Он будет пробовать снова, когда в кластере что-то изменится.', 'Pods the scheduler found no node for. It tries again when something in the cluster changes.'), who: bi('Статус Pending ставит API-сервер при создании, причину пишет kube-scheduler.', 'The API server sets Pending on creation; kube-scheduler writes the reason.'), see: 'kubectl get pods --field-selector status.phase=Pending' },
    nominated: { title: 'nominatedNodeName', what: bi('Поле статуса пода, в котором записан узел, где для него освобождают место вытеснением. Пока жертвы завершаются, планировщик не отдаёт это место другим подам.', 'A pod status field: the node where room is being freed for it by preemption. While the victims terminate, the scheduler keeps that room from other pods.'), who: bi('Плагин DefaultPreemption в kube-scheduler.', 'The DefaultPreemption plugin of kube-scheduler.'), see: 'kubectl get pod payments -o jsonpath={.status.nominatedNodeName}' },
    taint: { title: 'taint maintenance=true:NoSchedule', what: bi('Запрет (taint) на узле. Поды без подходящего исключения (toleration) на такой узел не встают.', 'A keep-out mark on the node: pods without a matching toleration do not land there.'), who: bi('Администратор командой kubectl taint.', 'An administrator, with kubectl taint.'), see: 'kubectl describe node worker-3 | grep Taints' },
    skew: { title: bi('Перекос между зонами', 'The skew between zones'), what: bi('Разница в числе подов web между самой заполненной и самой пустой зоной. Правило с maxSkew 1 не даёт ей стать больше единицы.', 'The difference in web pods between the fullest and the emptiest zone. A rule with maxSkew 1 keeps it from exceeding one.'), who: bi('Считает плагин PodTopologySpread по меткам подов и узлов.', 'The PodTopologySpread plugin counts it from pod and node labels.'), see: 'kubectl get pods -l app=web -o wide' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 576 } : { w: 800, h: 530 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    g.append(s('defs', {}, s('pattern', { id: 'x4-cordon', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, s('line', { x1: 0, y1: 0, x2: 0, y2: 8, class: 'hatch-line' }))));
    const colW = N ? 92 : 150, x0 = N ? 6 : 150, gap = N ? 4 : 10;
    const cx = (j: number) => x0 + j * (colW + gap);
    const zoneY = N ? 88 : 64, headY = N ? 124 : 106, fallY = N ? 82 : 56, barTop = N ? 166 : 160, barH = N ? 230 : 240, verdY = barTop + barH + 40;
    const bw = N ? 28 : 50, use = st.usage;
    const barX = (j: number, k: 0 | 1 | 2) => cx(j) + (N ? 4 + k * 32 : 8 + k * 56);
    const yOf = (part: number, whole: number) => (part / whole) * barH;
    // zones
    for (const [zi, z] of (['zone-a', 'zone-b'] as const).entries()) {
      const x = cx(zi * 2) - 2, w = 2 * colW + gap + 4;
      g.append(el(z, tetrisScene, '', rect(x, zoneY, w, barTop + barH + 18 - zoneY, 'x4-zone', 8),
        text(x + w / 2, zoneY + 16, N ? z : `topology.kubernetes.io/zone=${z}`, 'dx-small dx-mono', 0, 'middle')));
    }
    // queue
    const qx = N ? 6 : 12, qy = N ? 6 : 64;
    const queue = el('queue', tetrisScene, '', rect(qx, qy, N ? 378 : 124, N ? 44 : 220, 'box', 6),
      text(qx + 6, qy + 14, t(bi('Очередь', 'Queue')), 'dx-small dx-muted'));
    st.queue.forEach((p, i) => {
      const [x, y] = N ? [qx + 60 + i * 52, qy + 12] : [qx + 10, qy + 24 + i * 30];
      queue.append(rect(x, y, N ? 48 : 104, 24, p.app === 'payments' ? 'x4-pay' : 'x4-web', 4), text(x + (N ? 24 : 52), y + 16, p.name, 'dx-small dx-mono', 0, 'middle'));
    });
    g.append(queue);
    // pending pile
    const px = N ? 6 : 12, py = N ? 514 : 300, pw = N ? 378 : 124, ph = N ? 54 : 210;
    const pile = el('pending', tetrisScene, st.pending.length ? '' : 'pale', rect(px, py, pw, ph, st.pending.length ? 'box-err' : 'box', 6),
      text(px + 6, py + 14, t(bi('Ждут узла (Pending)', 'Waiting (Pending)')), 'dx-small'));
    st.pending.forEach((p, i) => {
      const [x, y] = N ? [px + 6 + (i % 6) * 62, py + 22 + Math.floor(i / 6) * 0] : [px + 10, py + 24 + i * 28];
      const cls = p.app === 'payments' ? 'x4-pay' : p.app === 'batch' ? 'x4-batch' : 'x4-web';
      pile.append(s('g', { class: v.animate ? 'dx-pop' : '' }, rect(x, y, N ? 58 : 104, 22, cls, 4), text(x + (N ? 29 : 52), y + 15, p.name, 'dx-small dx-mono', 0, 'middle')));
    });
    g.append(pile);
    // columns
    st.nodes.forEach((ps, j) => {
      const vd = st.verdicts?.[j];
      const pale = !!vd && !vd.ok && !!st.falling;
      const x = cx(j);
      const col = el(`node-${j}`, tetrisScene, pale ? 'pale' : '', rect(x, headY - 16, colW, barTop + barH + 14 - headY, 'x4-col', 6),
        text(x + colW / 2, headY, NODES[j].name, 'dx-mono dx-big', 0, 'middle'));
      g.append(col);
      if (st.tainted && NODES[j].zone === 'zone-b') {
        g.append(el('taint', tetrisScene, '', rect(x + 4, headY + 6, colW - 8, 18, 'box-warn', 4), text(x + colW / 2, headY + 19, N ? 'taint' : 'taint maintenance', 'dx-small dx-mono', 0, 'middle')));
        g.append(rect(x + 2, barTop - 4, colW - 4, barH + 8, 'x4-cordon', 2));
      }
      if (st.nominated === j) g.append(el('nominated', tetrisScene, 'dx-pop', rect(x + 4, headY + 6, colW - 8, 18, 'chip-hit', 4), text(x + colW / 2, headY + 19, N ? 'nominated' : 'nominatedNodeName', 'dx-small dx-mono', 0, 'middle')));
      const bars: [0 | 1 | 2, string, 'cpu' | 'mem' | 'use', number][] = [[0, 'bar-cpu', 'cpu', ALLOC.cpu], [1, 'bar-mem', 'mem', ALLOC.mem]];
      if (use) bars.push([2, 'bar-use', 'use', ALLOC.mem]);
      for (const [k, card, key, whole] of bars) {
        const bx = barX(j, k), w = key === 'use' ? (N ? 20 : 30) : bw;
        const bar = el(card, tetrisScene, pale ? 'pale' : '', rect(bx, barTop, w, barH, 'x4-bar', 2),
          text(bx + w / 2, barTop + barH + 13, key === 'cpu' ? t(bi('ЦП', 'CPU')) : key === 'mem' ? t(bi('память', 'mem')) : t(bi('факт', 'real')), 'dx-small dx-muted', 0, 'middle'));
        g.append(bar);
        let yb = barTop + barH;
        for (const p of ps) {
          const val = p[key];
          const hgt = val ? yOf(val, whole) : 4;
          const top = yb - hgt;
          const cls = `${p.app === 'web' ? 'x4-web' : p.app === 'batch' ? 'x4-batch' : p.app === 'cache' ? 'x4-cache' : 'x4-pay'}${st.victims.includes(p.name) ? ' x4-victim' : ''}`;
          const block = el(`pod-${p.app}`, tetrisScene, '', rect(bx + 1, Math.max(top, key === 'use' ? 0 : barTop) , w - 2, Math.max(2, Math.min(hgt, yb - (key === 'use' ? 0 : barTop)) - 1), cls, 2));
          if (hgt >= 14 && key !== 'use' && !(N && w < 30 && p.name.length > 5)) block.append(text(bx + w / 2, top + Math.min(hgt / 2 + 4, 16), p.name, 'dx-small dx-mono', 0, 'middle'));
          else if (!val && key === 'cpu') block.append(text(bx + w / 2, top - 4, p.name, 'dx-small dx-mono dx-muted', 0, 'middle'));
          if (st.drop === j && p === ps[ps.length - 1] && v.animate) {
            const m = mover([0, -(barTop - fallY + 40)], [0, 0], v, block);
            g.append(m);
          } else g.append(block);
          yb = top;
        }
        if (key === 'use' && yb < barTop) g.append(line([bx - 4, barTop], [bx + w + 4, barTop], 'line-max'));
      }
      // verdict under the column
      if (vd && st.falling) {
        if (vd.ok) {
          g.append(el('score', tetrisScene, 'dx-fade', text(x + colW / 2, verdY + 6, String(vd.score), 'x4-score', 0, 'middle'),
            text(x + colW / 2, verdY + 22, t(bi('баллов', 'points')), 'dx-small dx-muted', 0, 'middle')));
        } else {
          g.append(el('filter', tetrisScene, 'dx-fade', ...vd.why.map((w, i) => text(x + colW / 2, verdY + i * 28, t(CHIP[w]), 'dx-small dx-errt', N ? 13 : 22, 'middle', 12))));
        }
      }
    });
    // the falling pod
    if (st.falling) {
      const p = st.falling;
      const fx = N ? 150 : 400, fw = N ? 90 : 120;
      g.append(el(`pod-${p.app}`, tetrisScene, v.animate ? 'dx-pop' : '', rect(fx, fallY - 26, fw, 22, p.app === 'payments' ? 'x4-pay' : 'x4-web', 4),
        text(fx + fw / 2, fallY - 11, `${p.name} ↓`, 'dx-small dx-mono', 0, 'middle')));
    }
  },
  below(f) {
    const st = f.state;
    if (st.act !== 'web') {
      return h('div.dx-below', {}, h('p', {}, t(bi('У пакетных задач batch приоритет 1000, а приоритет пода payments задаёт ручка «Приоритет пода payments».', 'Batch jobs have priority 1000, and the “Priority of the payments pod” knob sets the priority of payments.'))));
    }
    const zc = zoneCounts(st.nodes);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Сколько подов web в каждой зоне', 'Web pods per zone'))),
      h('div.x4-zones', {},
        h('span', {}, 'zone-a: ', h('b', {}, String(zc['zone-a']))),
        h('span', {}, 'zone-b: ', h('b', {}, String(zc['zone-b']))),
        h('span', {}, t(bi('перекос: ', 'skew: ')), h('b', {}, String(Math.abs(zc['zone-a'] - zc['zone-b']))))));
  },
  delta(_prev, next, c) {
    if (c.kind === 'frame' || c.kind === 'action') return null;
    const web = next.filter((f) => f.state.act === 'web').at(-1)!.state;
    const zc = zoneCounts(web.nodes);
    const placed = zc['zone-a'] + zc['zone-b'];
    const pend = web.pending.length;
    const pay = next.at(-1)!.state.nodes.some((ps) => ps.some((x) => x.app === 'payments'));
    return {
      ru: `Теперь узел нашли ${podsRu(placed)} web${pend ? `, в Pending ждут ${pend}` : ''}, в зоне zone-a ${zc['zone-a']}, в зоне zone-b ${zc['zone-b']}. Под payments ${pay ? 'запускается после вытеснения' : 'остаётся в Pending'}.`,
      en: `Now ${placed} web pod${placed === 1 ? '' : 's'} found a node${pend ? `, ${pend} wait as Pending` : ''}; zone-a has ${zc['zone-a']}, zone-b ${zc['zone-b']}. The payments pod ${pay ? 'starts after preemption' : 'stays Pending'}.`,
    };
  },
};
