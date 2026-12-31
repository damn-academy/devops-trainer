// The simulator lab c2.capacity «Обзор ёмкости» (C2-DESIGN «Модуль 8»): a
// model of Vellum's cluster of six nodes with the tenants of Vellum and its
// customers, and the request of a new customer for 40 CPUs and 200 GiB. The
// learner counts the request in what the scheduler reserves (requests, not
// limits), checks the memory with room to free one node, sizes the quota with
// room for a migration pod and picks a decision (a smaller quota, new nodes,
// moving a tenant to another site). For «a smaller quota» the learner lowers
// the quota of the customer's tenant in the model, and the model shows what
// the tenant then holds and whether it fits with one node freed. Goals are checked against the numbers the
// learner enters and the decision the model then carries.
//
// The rules of the model are those of Cozystack v1.8.0: a tenant quota and an
// application's resources turn into limits and requests by the allocation
// ratios of the platform package, resources.cpuAllocationRatio 10 and
// memoryAllocationRatio 1 (packages/core/platform/values.yaml:943–945,
// packages/library/cozy-lib/templates/_resources.tpl:1–9 and its sanitize
// helper): requests.cpu = limits.cpu / 10, memory requests = limits; a
// machine's virt-launcher pod asks 1/10 of its vCPUs (golden
// stand-luks-2026-12-24/05: u1.small, limits.cpu 1, requests.cpu 100m); a
// live migration runs a second pod as large as the first, so the tenant
// quota needs room for a whole machine pod (the same golden: 2316Mi more
// were needed). u1.large, u1.xlarge and u1.2xlarge give 4 GiB per vCPU
// (packages/system/kubevirt-instancetypes/templates/instancetypes.yaml:2213,
// :2358, :2097; u1.xlarge: 4 vCPUs, 16 GiB). Modelled: the six nodes of 32 CPUs and 120 GiB allocatable, the
// pods and their placement; the model rounds a machine pod to the memory of
// its type and leaves out virt-launcher's own overhead (268Mi for the 2 GiB
// machine of live-2026-12-17/claim2), so its sums stay whole.

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { GoalFacts, Stage, WorkshopPart } from '../../../../engine/workshop/types';
import { load, save } from './store';
import type { SimLab } from './types';

export const CAPACITY_ID = 'c2.capacity';
export const CPU_RATIO = 10;
export const NODE = { cpu: 32, memory: 120 };
export const NODE_NAMES = ['srv1', 'srv2', 'srv3', 'srv4', 'srv5', 'srv6'];

export interface Pod { tenant: string; name: string; memory: number; cpuLimit: number; cpuRequest: number; node: string; /** A DaemonSet pod: it does not move off a freed node, it leaves with it. */ daemon?: boolean }

const vm = (tenant: string, name: string, vcpu: number, node: string): Pod => ({ tenant, name, memory: vcpu * 4, cpuLimit: vcpu, cpuRequest: vcpu / CPU_RATIO, node });
// The platform's share of a node is two pods: the DaemonSets (node-exporter, Cilium, Kube-OVN, the LINSTOR satellite),
// which leave with a freed node, and the platform's other pods, which move (review round 29.12.2026, СХЕ-1/3).
const sys = (node: string): Pod[] => [
  { tenant: 'tenant-root', name: `ds-${node}`, memory: 10, cpuLimit: 3, cpuRequest: 1.5, node, daemon: true },
  { tenant: 'tenant-root', name: `platform-${node}`, memory: 8, cpuLimit: 3, cpuRequest: 1.5, node },
];

/** The pods of the model: the platform's share on each node, the machines and clusters of the tenants. */
export const PODS: Pod[] = [
  ...NODE_NAMES.flatMap(sys),
  // Team «Заказы»: six u1.xlarge machines.
  vm('tenant-vellum-orders', 'orders-1', 4, 'srv1'), vm('tenant-vellum-orders', 'orders-2', 4, 'srv1'), vm('tenant-vellum-orders', 'orders-3', 4, 'srv3'),
  vm('tenant-vellum-orders', 'orders-4', 4, 'srv4'), vm('tenant-vellum-orders', 'orders-5', 4, 'srv5'), vm('tenant-vellum-orders', 'orders-6', 4, 'srv6'),
  // Team «Аналитика»: four u1.2xlarge machines and one u1.xlarge.
  vm('tenant-vellum-analytics', 'analytics-1', 8, 'srv1'), vm('tenant-vellum-analytics', 'analytics-2', 8, 'srv2'), vm('tenant-vellum-analytics', 'analytics-3', 8, 'srv4'),
  vm('tenant-vellum-analytics', 'analytics-4', 8, 'srv5'), vm('tenant-vellum-analytics', 'analytics-5', 4, 'srv6'),
  // Customer Nordline: seven u1.xlarge machines.
  vm('tenant-vellum-nordline', 'nordline-1', 4, 'srv2'), vm('tenant-vellum-nordline', 'nordline-2', 4, 'srv2'), vm('tenant-vellum-nordline', 'nordline-3', 4, 'srv3'),
  vm('tenant-vellum-nordline', 'nordline-4', 4, 'srv3'), vm('tenant-vellum-nordline', 'nordline-5', 4, 'srv4'), vm('tenant-vellum-nordline', 'nordline-6', 4, 'srv5'),
  vm('tenant-vellum-nordline', 'nordline-7', 4, 'srv6'),
  // The Kubernetes cluster front of team «Витрина»: eight u1.large workers and its control plane pods.
  vm('tenant-vellum-front', 'front-w1', 2, 'srv1'), vm('tenant-vellum-front', 'front-w2', 2, 'srv2'), vm('tenant-vellum-front', 'front-w3', 2, 'srv3'),
  vm('tenant-vellum-front', 'front-w4', 2, 'srv3'), vm('tenant-vellum-front', 'front-w5', 2, 'srv4'), vm('tenant-vellum-front', 'front-w6', 2, 'srv5'),
  vm('tenant-vellum-front', 'front-w7', 2, 'srv6'), vm('tenant-vellum-front', 'front-w8', 2, 'srv6'),
  { tenant: 'tenant-vellum-front', name: 'front-control-plane', memory: 6, cpuLimit: 6, cpuRequest: 0.6, node: 'srv2' },
];

/** The new customer: ten u1.xlarge machines, and the quota it asks for. */
export const REQUEST = { tenant: 'tenant-vellum-altair', machines: 10, vcpu: 4, memory: 16, quotaCpu: 40, quotaMemory: 200 };
export const PLANNED = { cpu: REQUEST.machines * REQUEST.vcpu, memory: REQUEST.machines * REQUEST.memory };
export const LARGEST_MACHINE = { cpu: REQUEST.vcpu, memory: REQUEST.memory };

export const sum = (pods: Pod[], k: 'memory' | 'cpuLimit' | 'cpuRequest') => Math.round(pods.reduce((n, p) => n + p[k], 0) * 100) / 100;
export const USED_MEMORY = sum(PODS, 'memory');
export const CAPACITY_MEMORY = NODE.memory * NODE_NAMES.length;
/** Free memory by requests now, and with one node freed (every node is the same size). */
export const FREE_NOW = CAPACITY_MEMORY - USED_MEMORY;
export const FREE_N1 = CAPACITY_MEMORY - NODE.memory - USED_MEMORY;
/**
 * What the five other nodes really have free once a node is freed: its DaemonSet pod (10 GiB, as on every node) leaves
 * with it, so 80 GiB rather than 70. The field asks for N-1 headroom as the platform counts it: KubeMemoryOvercommit
 * (packages/system/monitoring-agents/alerts/kubernetes-resources.yaml:25–35, v1.8.0) compares the requests of all pods
 * with the allocatable memory less the largest node, DaemonSet pods included, so FREE_N1 is the answer and this number
 * gets its own explanation (persona round 29.12.2026, p31 Arvid: the model showed 80 and the check took only 70 in silence).
 */
export const DAEMON_MEMORY = sum(PODS.filter((p) => p.daemon && p.node === NODE_NAMES[0]), 'memory');
export const FREE_N1_ON_NODES = FREE_N1 + DAEMON_MEMORY;

export type Decision = '' | 'smaller' | 'nodes' | 'move';

export interface CapState {
  cpuRequest: string;
  freeNow: string;
  freeN1: string;
  verdictCpu: '' | 'yes' | 'no';
  verdictMemory: '' | 'yes' | 'no';
  quotaCpu: string;
  quotaMemory: string;
  decision: Decision;
  /** For «smaller»: the reduced quota of the customer's tenant, CPU limit and memory. */
  smallCpu: string;
  smallMemory: string;
  nodes: number;
  move: string;
  /** The node the model frees, to see where its pods go. */
  drain: string;
  /** The new customer's machines are put on the nodes (as many as its quota runs). */
  altair?: boolean;
}

export type CapFacts = GoalFacts & { s: CapState };

export const emptyCap = (): CapState => ({ cpuRequest: '', freeNow: '', freeN1: '', verdictCpu: '', verdictMemory: '', quotaCpu: '', quotaMemory: '', decision: '', smallCpu: '', smallMemory: '', nodes: 1, move: '', drain: '' });

/** A number the learner typed: «4», «4,5», «4000m», «190Gi», «190 ГиБ». */
export function num(v: string): number | null {
  const s = v.trim().replace(',', '.').replace(/\s+/g, '').replace(/(gib|gi|гиб|гб)$/i, '');
  if (!s) return null;
  const m = s.match(/^(-?\d+(?:\.\d+)?)(m?)$/i);
  if (!m) return null;
  return m[2] ? Number(m[1]) / 1000 : Number(m[1]);
}

const near = (v: string, want: number) => { const n = num(v); return n !== null && Math.abs(n - want) < 0.01; };

export const cpuRequestRight = (s: CapState) => near(s.cpuRequest, REQUEST.quotaCpu / CPU_RATIO);
export const freeRight = (s: CapState) => near(s.freeNow, FREE_NOW) && near(s.freeN1, FREE_N1);
export const verdictRight = (s: CapState) => s.verdictCpu === 'yes' && s.verdictMemory === 'no';
export const headroomRight = (s: CapState) => {
  const c = num(s.quotaCpu);
  const m = num(s.quotaMemory);
  return c !== null && m !== null && c >= PLANNED.cpu + LARGEST_MACHINE.cpu && m >= PLANNED.memory + LARGEST_MACHINE.memory;
};

/** The model after the decision: the cluster's memory, what stays on it and what the new customer gets. */
export function after(s: CapState): { capacity: number; n1: number; used: number; quota: number; fits: boolean } {
  const nodes = NODE_NAMES.length + (s.decision === 'nodes' ? Math.max(0, Math.floor(s.nodes)) : 0);
  const capacity = nodes * NODE.memory;
  const used = s.decision === 'move' && s.move ? USED_MEMORY - sum(PODS.filter((p) => p.tenant === s.move), 'memory') : USED_MEMORY;
  const quota = s.decision === 'smaller' ? (num(s.smallMemory) ?? REQUEST.quotaMemory) : (num(s.quotaMemory) ?? REQUEST.quotaMemory);
  const n1 = capacity - NODE.memory;
  return { capacity, n1, used, quota, fits: used + quota <= n1 };
}

/**
 * How many machines of the requested type a tenant quota runs while it keeps
 * room for the second pod of one of them during a live migration: the quota
 * must hold every machine pod and one more of the same size, by CPU limit and
 * by memory alike.
 */
export function machinesFor(cpu: number, memory: number): number {
  return Math.max(0, Math.min(Math.floor(cpu / REQUEST.vcpu + 1e-9), Math.floor(memory / REQUEST.memory + 1e-9)) - 1);
}

/** The reduced quota of the customer's tenant, if both fields hold numbers. */
export function smallQuota(s: CapState): { cpu: number; memory: number; machines: number } | null {
  const c = num(s.smallCpu);
  const m = num(s.smallMemory);
  if (c === null || m === null || c <= 0 || m <= 0) return null;
  return { cpu: c, memory: m, machines: machinesFor(c, m) };
}

/** For «smaller»: a quota below the request that still runs at least one machine with room for its migration. */
export function smallerRight(s: CapState): boolean {
  const q = smallQuota(s);
  return q !== null && q.machines >= 1 && q.memory < REQUEST.quotaMemory;
}

/** The machines of the new customer the model puts on the nodes: what its quota runs with room for one migration. */
export function altairMachines(s: CapState): number {
  if (s.decision === 'smaller') return smallQuota(s)?.machines ?? 0;
  const c = num(s.quotaCpu), m = num(s.quotaMemory);
  return c !== null && m !== null && c > 0 && m > 0 ? machinesFor(c, m) : REQUEST.machines;
}
const altairPods = (n: number): Pod[] => Array.from({ length: n }, (_, i) => ({ tenant: REQUEST.tenant, name: `altair-${i + 1}`, memory: REQUEST.memory, cpuLimit: REQUEST.vcpu, cpuRequest: REQUEST.vcpu / CPU_RATIO, node: '' }));

export interface Layout {
  /** Node → the pods standing on it before the drain (the cluster's own and the customer's). */
  on: Map<string, Pod[]>;
  /** The pods of the freed node and where they went. */
  placed: [Pod, string][];
  /** DaemonSet pods that left with the freed node. */
  gone: Pod[];
  /** Pods that found no node: the customer's machines that did not fit, and pods of the freed node. */
  stuck: Pod[];
}

/**
 * The model's placement: the customer's machines go first (they run before the
 * maintenance), then the pods of the freed node move, the largest first, and
 * each pod goes to the fullest node that still has room for it (modelled; the
 * scheduler scores nodes its own way). DaemonSet pods do not move.
 */
export function layout(opts: { drain?: string; extraNodes?: number; gone?: string; altair?: number }): Layout {
  const names = [...NODE_NAMES, ...Array.from({ length: opts.extraNodes ?? 0 }, (_, i) => `new${i + 1}`)];
  const pods = PODS.filter((p) => p.tenant !== opts.gone);
  const on = new Map(names.map((n) => [n, pods.filter((p) => p.node === n)]));
  const free = new Map(names.map((n) => [n, NODE.memory - sum(on.get(n)!, 'memory')]));
  const fit = (p: Pod) => {
    const target = [...free].sort((a, b) => a[1] - b[1]).find(([, f]) => f >= p.memory);
    if (target) free.set(target[0], target[1] - p.memory);
    return target?.[0];
  };
  const stuck: Pod[] = [];
  for (const p of altairPods(opts.altair ?? 0)) {
    const n = fit(p);
    if (n) on.get(n)!.push({ ...p, node: n }); else stuck.push(p);
  }
  const placed: [Pod, string][] = [];
  const gone: Pod[] = [];
  if (opts.drain) {
    free.delete(opts.drain);
    for (const p of [...on.get(opts.drain)!].sort((a, b) => b.memory - a.memory)) {
      if (p.daemon) { gone.push(p); continue; }
      const n = fit(p);
      if (n) placed.push([p, n]); else stuck.push(p);
    }
  }
  return { on, placed, gone, stuck };
}

/** Where the pods of a freed node go, before the order. */
export function drainPlan(node: string, extraNodes = 0, gone = ''): { placed: [Pod, string][]; stuck: Pod[]; gone: Pod[] } {
  const l = layout({ drain: node, extraNodes, gone });
  return { placed: l.placed, stuck: l.stuck, gone: l.gone };
}

const layoutOf = (s: CapState, drain: string, altair = altairMachines(s)) => layout({ drain, extraNodes: s.decision === 'nodes' ? Math.max(0, Math.floor(s.nodes)) : 0, gone: s.decision === 'move' ? s.move : '', altair });

/**
 * The first node whose maintenance leaves a pod without room once the customer's
 * machines run: the sums of the decision can fit while a 16 GiB machine finds
 * no node with 16 GiB free in one piece.
 */
export function placementShort(s: CapState): { node: string; stuck: Pod[] } | null {
  for (const n of NODE_NAMES) {
    const l = layoutOf(s, n);
    if (l.stuck.length) return { node: n, stuck: l.stuck };
  }
  return null;
}

export const decisionRight = (s: CapState) => s.decision !== '' && (s.decision !== 'move' || !!s.move) && (s.decision !== 'smaller' || smallerRight(s)) && headroomRight(s) && after(s).fits && !placementShort(s);

const choiceWhy = (s: CapState): Bi | undefined => {
  if (!s.decision) return undefined;
  if (!headroomRight(s)) return bi('Сначала задайте квоту с запасом на миграцию в части 2: решение проверяется с этой квотой.', 'First set the quota with room for a migration in part 2: the decision is checked with that quota.');
  if (s.decision === 'move' && !s.move) return bi('Выберите тенант, который переезжает на другую площадку.', 'Pick the tenant that moves to another site.');
  const a = after(s);
  if (s.decision === 'smaller') {
    const q = smallQuota(s);
    if (!q) return bi('Задайте уменьшенную квоту тенанта клиента: лимит процессора и память.', 'Set the reduced quota of the customer’s tenant: the CPU limit and the memory.');
    if (q.memory >= REQUEST.quotaMemory) return bi(`Квота ${q.memory}\u00a0ГиБ не меньше той, что просит клиент. Уменьшите её.`, `A quota of ${q.memory} GiB is not smaller than the one the customer asks for. Reduce it.`);
    if (q.machines < 1) return bi(`В квоте ${q.cpu}\u00a0процессоров и ${q.memory}\u00a0ГиБ не помещается даже одна машина \`u1.xlarge\` вместе с подом назначения её миграции: для этого нужно ${2 * REQUEST.vcpu}\u00a0процессоров и ${2 * REQUEST.memory}\u00a0ГиБ.`, `A quota of ${q.cpu} CPUs and ${q.memory} GiB does not hold even one \`u1.xlarge\` machine together with the target pod of its migration: that takes ${2 * REQUEST.vcpu} CPUs and ${2 * REQUEST.memory} GiB.`);
    if (!a.fits) return bi(`При освобождённом узле свободно ${FREE_N1}\u00a0ГиБ, а квота ${a.quota}\u00a0ГиБ больше. Уменьшите квоту ещё.`, `With one node freed ${FREE_N1} GiB are free, and the quota of ${a.quota} GiB is larger. Reduce the quota further.`);
  }
  if (!a.fits) return bi(`После решения занято ${a.used}\u00a0ГиБ и квота клиента ${a.quota}\u00a0ГиБ, вместе ${a.used + a.quota}\u00a0ГиБ, а при освобождённом узле остаётся ${a.n1}\u00a0ГиБ: не хватает ${a.used + a.quota - a.n1}\u00a0ГиБ.`, `After the decision ${a.used} GiB are taken and the customer’s quota is ${a.quota} GiB, together ${a.used + a.quota} GiB, while with one node freed ${a.n1} GiB remain: ${a.used + a.quota - a.n1} GiB short.`);
  const short = placementShort(s);
  if (short) {
    const names = short.stuck.map((p) => `${p.name} (${p.memory}\u00a0ГиБ)`).join(', ');
    const namesEn = short.stuck.map((p) => `${p.name} (${p.memory} GiB)`).join(', ');
    return bi(`По сумме памяти места хватает с запасом ${a.n1 - a.used - a.quota}\u00a0ГиБ, но при освобождении узла ${short.node} поды ${names} не находят себе узла: свободная память разбита по узлам кусками меньше этих подов. Включите «Машины „Альтаира“ на узлах», освободите ${short.node} и посмотрите сами, затем выберите решение с бо́льшим запасом.`, `By the sum of memory there is room with ${a.n1 - a.used - a.quota} GiB to spare, but when ${short.node} is freed, ${namesEn} find no node: the free memory is split over the nodes in pieces smaller than these pods. Turn on “Altair’s machines on the nodes”, free ${short.node} and see for yourself, then pick a decision with more headroom.`);
  }
  return undefined;
};

export const CAPACITY_PARTS: WorkshopPart<CapFacts>[] = [
  {
    id: 'count',
    title: bi('Сколько места на самом деле свободно', 'How much room is really free'),
    minutes: '15',
    body: [
      bi(
        'Новый клиент «Альтаир» просит тенант с квотой 40\u00a0процессоров и 200\u00a0ГиБ памяти под десять машин `u1.xlarge`. В модели кластера «Веллума», которая на широком экране стоит справа от шагов, а на телефоне под ними, показаны шесть узлов по 32\u00a0процессора и 120\u00a0ГиБ, которые можно отдать подам, и поды тенантов с их запросами и лимитами.',
        'A new customer, Altair, asks for a tenant with a quota of 40 CPUs and 200 GiB of memory for ten `u1.xlarge` machines. The model of Vellum’s cluster, to the right of the steps on a wide screen and below them on a phone, shows six nodes of 32 CPUs and 120 GiB that pods can be given, and the pods of the tenants with their requests and limits.',
      ),
      bi(
        'Посчитайте, сколько процессора скедулер зарезервирует под квоту клиента, сколько памяти свободно по запросам сейчас и сколько останется, если один узел освободить для обслуживания. Запас на освобождение узла считайте так же, как правило `KubeMemoryOvercommit` платформы: ёмкость всех узлов, кроме одного, минус запросы всех подов. Затем решите, хватит ли места по процессору и по памяти.',
        'Work out how much CPU the scheduler will reserve for the customer’s quota, how much memory is free by requests now and how much remains if one node is freed for maintenance. Count the headroom for a freed node the way the platform’s `KubeMemoryOvercommit` rule does: the capacity of all nodes but one less the requests of all pods. Then decide whether there is room by CPU and by memory.',
      ),
    ],
    goals: [
      {
        id: 'cpu',
        text: bi('Запрос процессора по квоте клиента посчитан', 'The CPU request of the customer’s quota is worked out'),
        hint: bi('Квота тенанта задаёт лимиты, а запрос процессора платформа получает делением лимита на `cpuAllocationRatio`, который по умолчанию равен 10.', 'A tenant quota sets limits, and the platform gets the CPU request by dividing the limit by `cpuAllocationRatio`, which is 10 by default.'),
        check: (f) => cpuRequestRight(f.s),
        why: (f) => (near(f.s.cpuRequest, REQUEST.quotaCpu) ? bi('40\u00a0процессоров — это лимиты квоты. Скедулер резервирует запросы, а они в 10\u00a0раз меньше.', '40 CPUs are the quota’s limits. The scheduler reserves requests, which are ten times smaller.') : f.s.cpuRequest.trim() ? bi('Это число не получается из квоты в 40\u00a0процессоров и коэффициента 10.', 'This number does not follow from a quota of 40 CPUs and a ratio of 10.') : undefined),
      },
      {
        id: 'free',
        text: bi('Свободная память посчитана сейчас и с освобождённым узлом', 'Free memory is worked out now and with one node freed'),
        hint: bi('Сложите запросы памяти всех подов из таблицы узлов и вычтите из памяти шести узлов. Если один узел освобождают, его поды переезжают на остальные пять, поэтому из ёмкости уходит целый узел, а запросы всех подов, в том числе подов DaemonSet, вычитают по-прежнему: так запас на один узел считает правило `KubeMemoryOvercommit` платформы.', 'Add up the memory requests of all pods from the nodes table and subtract them from the memory of six nodes. When one node is freed, its pods move to the other five, so a whole node leaves the capacity, while the requests of all pods, DaemonSet pods included, are still subtracted: this is how the platform’s `KubeMemoryOvercommit` rule counts N-1 headroom.'),
        check: (f) => freeRight(f.s),
        why: (f) => (near(f.s.freeN1, FREE_N1_ON_NODES) ? bi(`Столько, ${FREE_N1_ON_NODES}\u00a0ГиБ, модель показывает свободным на пяти оставшихся узлах, потому что под DaemonSet освобождённого узла уходит вместе с ним. Запас на освобождение узла правило \`KubeMemoryOvercommit\` считает иначе: ёмкость всех узлов, кроме одного, минус запросы всех подов, в том числе ${DAEMON_MEMORY}\u00a0ГиБ пода DaemonSet. Этот запас и спрашивает поле.`, `That is what the model shows free on the five remaining nodes, ${FREE_N1_ON_NODES} GiB, because the DaemonSet pod of the freed node leaves with it. The \`KubeMemoryOvercommit\` rule counts N-1 headroom differently: the capacity of all nodes but one less the requests of all pods, the ${DAEMON_MEMORY} GiB of the DaemonSet pod included. That headroom is what the field asks for.`) : near(f.s.freeN1, FREE_NOW) ? bi('Во втором поле стоит свободная память при всех шести узлах. При освобождённом узле из ёмкости уходит 120\u00a0ГиБ, а поды остаются.', 'The second field holds the free memory with all six nodes. With one node freed, 120 GiB leave the capacity while the pods stay.') : f.s.freeNow.trim() && !near(f.s.freeNow, FREE_NOW) ? bi('Свободная память сейчас посчитана неверно: проверьте сумму запросов по узлам.', 'The free memory now is wrong: check the sum of requests over the nodes.') : undefined),
      },
      {
        id: 'verdict',
        text: bi('Решено, хватает ли места по процессору и по памяти', 'It is decided whether there is room by CPU and by memory'),
        hint: bi('Сравните запрос процессора клиента со свободными запросами процессора, а его 200\u00a0ГиБ — со свободной памятью при освобождённом узле.', 'Compare the customer’s CPU request with the free CPU requests, and its 200 GiB with the memory left free when one node is drained.'),
        check: (f) => verdictRight(f.s),
        why: (f) => (f.s.verdictMemory === 'yes' ? bi(`Квота клиента в 200\u00a0ГиБ больше ${FREE_N1}\u00a0ГиБ, которые остаются при освобождённом узле: после такого заказа узел для обслуживания освободить не получится.`, `The customer’s quota of 200 GiB is more than the ${FREE_N1} GiB left with one node freed: after such an order no node could be freed for maintenance.`) : f.s.verdictCpu === 'no' ? bi('Запросы процессора заняты меньше чем на одну шестую, а клиент добавит к ним 4\u00a0процессора.', 'Less than one sixth of the CPU requests is taken, and the customer adds 4 CPUs to them.') : undefined),
      },
    ],
  },
  {
    id: 'headroom',
    title: bi('Квота с местом под миграцию', 'A quota with room for a migration'),
    minutes: '10',
    body: [
      bi(
        'Десять машин `u1.xlarge` по 4\u00a0процессора и 16\u00a0ГиБ займут ровно 40\u00a0процессоров лимитов. Когда платформенная команда освобождает узел, машина клиента переезжает живой миграцией, а на время переезда в тенанте работают два её пода, и второй просит столько же, сколько первый.',
        'Ten `u1.xlarge` machines of 4 CPUs and 16 GiB take exactly 40 CPUs of limits. When the platform team frees a node, a customer’s machine moves by live migration, and for the duration of the move two of its pods run in the tenant, the second asking as much as the first.',
      ),
      bi('Предложите квоту, с которой десять машин клиента работают и при этом переезжают при обслуживании узла.', 'Propose a quota with which the customer’s ten machines run and still move during node maintenance.'),
    ],
    goals: [
      {
        id: 'headroom',
        text: bi('Квота клиента оставляет место для пода назначения миграции', 'The customer’s quota leaves room for a migration target pod'),
        hint: bi('К плану клиента прибавьте одну самую большую машину: её процессоры к лимиту процессора и её память к памяти.', 'Add one more machine of the largest type to the customer’s plan: its CPUs to the CPU limit and its memory to the memory.'),
        check: (f) => headroomRight(f.s),
        why: (f) => {
          const c = num(f.s.quotaCpu);
          if (c !== null && c < PLANNED.cpu + LARGEST_MACHINE.cpu) return bi(`С квотой ${c}\u00a0процессоров для второго пода машины не хватит лимита процессора: миграция останется в Pending с условием \`migrationRejectedByResourceQuota\`.`, `With a quota of ${c} CPUs the machine’s second pod lacks CPU limit: the migration stays Pending with the condition \`migrationRejectedByResourceQuota\`.`);
          const m = num(f.s.quotaMemory);
          if (m !== null && m < PLANNED.memory + LARGEST_MACHINE.memory) return bi(`С квотой ${m}\u00a0ГиБ десять машин и под назначения миграции одной из них не помещаются по памяти.`, `With a quota of ${m} GiB the ten machines and the migration target pod of one of them do not fit by memory.`);
          return undefined;
        },
      },
    ],
  },
  {
    id: 'decision',
    title: bi('Решение', 'The decision'),
    minutes: '15',
    body: [
      bi(
        'Выберите решение и задайте его в модели: уменьшить квоту тенанта клиента, добавить узлы или перевести один из тенантов на другую площадку «Веллума». Когда вы уменьшаете квоту, модель пересчитывает ёмкость и показывает, сколько машин клиента в неё поместится вместе с местом под миграцию одной из них. Флажок «Машины „Альтаира“ на узлах» ставит машины клиента на узлы, а переключатель «Освободить узел» показывает, куда переедут поды выбранного узла и каким не хватит места.',
        'Pick a decision and set it in the model: reduce the quota of the customer’s tenant, add nodes or move one of the tenants to another Vellum site. When you reduce the quota, the model recounts the capacity and shows how many of the customer’s machines it holds together with room for the migration of one of them. The “Altair’s machines on the nodes” box puts the customer’s machines on the nodes, and the “Free a node” switch shows where the pods of the chosen node would go and which of them find no room.',
      ),
    ],
    goals: [
      {
        id: 'decision',
        text: bi('Выбрано решение, при котором квота клиента помещается с запасом на освобождение узла', 'A decision is chosen with which the customer’s quota fits with N-1 headroom'),
        hint: bi('Сравните сумму занятой памяти и квоты клиента с памятью всех узлов, кроме одного. Новый узел добавляет 120\u00a0ГиБ, а переезд тенанта освобождает его запросы. Чтобы увидеть решение на узлах, поставьте машины «Альтаира» на узлы и освободите любой узел.', 'Compare the sum of the used memory and the customer’s quota with the memory of every node but one. A new node adds 120 GiB, and moving a tenant frees its requests. To see the decision on the nodes, put Altair’s machines on the nodes and free any node.'),
        check: (f) => decisionRight(f.s),
        why: (f) => choiceWhy(f.s),
      },
    ],
  },
];

const U = {
  title: bi('Кластер «Веллума»: модель ёмкости', 'Vellum’s cluster: a capacity model'),
  nodes: bi('Узлы: запросы памяти и процессора', 'Nodes: memory and CPU requests'),
  memory: bi('память', 'memory'),
  cpuReq: bi('запросы процессора', 'CPU requests'),
  cpuLim: bi('лимиты процессора', 'CPU limits'),
  tenants: bi('Тенанты', 'Tenants'),
  tenantCols: [bi('Тенант', 'Tenant'), bi('Подов', 'Pods'), bi('Запросы памяти, ГиБ', 'Memory requests, GiB'), bi('Лимиты процессора', 'CPU limits'), bi('Запросы процессора', 'CPU requests')],
  request: bi('Заявка клиента «Альтаир»', 'Altair’s order'),
  requestText: bi('Тенант `tenant-vellum-altair` с квотой 40\u00a0процессоров и 200\u00a0ГиБ памяти под десять машин `u1.xlarge` (4\u00a0процессора и 16\u00a0ГиБ каждая).', 'A tenant `tenant-vellum-altair` with a quota of 40 CPUs and 200 GiB of memory for ten `u1.xlarge` machines (4 CPUs and 16 GiB each).'),
  calc: bi('Ваш расчёт', 'Your numbers'),
  cpuRequest: bi('Запрос процессора по квоте клиента, процессоров', 'CPU request of the customer’s quota, CPUs'),
  freeNow: bi('Свободно памяти по запросам сейчас, ГиБ', 'Memory free by requests now, GiB'),
  freeN1: bi('Свободно памяти при освобождённом узле, ГиБ', 'Memory free with one node freed, GiB'),
  verdictCpu: bi('Хватает места по процессору', 'There is room by CPU'),
  verdictMemory: bi('Хватает места по памяти с запасом на узел', 'There is room by memory with a node to spare'),
  yes: bi('да', 'yes'),
  no: bi('нет', 'no'),
  quota: bi('Квота, которую вы предлагаете', 'The quota you propose'),
  quotaCpu: bi('Процессоры (лимит)', 'CPUs (limit)'),
  quotaMemory: bi('Память, ГиБ', 'Memory, GiB'),
  decision: bi('Решение', 'Decision'),
  worse: bi('Цель отмечена за прежнее решение, а с решением, которое задано сейчас, квота клиента не помещается с запасом на освобождение узла.', 'The goal was ticked for the earlier decision, and with the decision set now the customer’s quota does not fit with N-1 headroom.'),
  smaller: bi('Уменьшить квоту тенанта клиента', 'Reduce the quota of the customer’s tenant'),
  smallCpu: bi('новый лимит процессора', 'new CPU limit'),
  smallMemory: bi('новая квота памяти, ГиБ', 'new memory quota, GiB'),
  smallEffect: bi('С квотой {c}\u00a0процессоров и {m}\u00a0ГиБ в тенанте `tenant-vellum-altair` работают {n} из {r}\u00a0машин `u1.xlarge` из заявки, и остаётся место для пода назначения миграции одной из них.', 'With a quota of {c} CPUs and {m} GiB the tenant `tenant-vellum-altair` runs {n} of the {r} `u1.xlarge` machines in the order and keeps room for the migration target pod of one of them.'),
  quotaRow: bi('tenant-vellum-altair (квота)', 'tenant-vellum-altair (quota)'),
  addNodes: bi('Добавить узлы', 'Add nodes'),
  move: bi('Перевести тенант на другую площадку', 'Move a tenant to another site'),
  // The extra field of a decision is named in full: «Добавить узлы» and «сколько:» read as one glued word «узлысколько» (persona p34 Горан, 31.12.2026).
  howMany: bi('Сколько узлов', 'How many nodes'),
  which: bi('Какой тенант', 'Which tenant'),
  drain: bi('Освободить узел', 'Free a node'),
  noDrain: bi('не освобождать', 'none'),
  stuck: bi('не помещаются', 'do not fit'),
  movesTo: bi('переедет на', 'moves to'),
  altair: bi('Машины «Альтаира» на узлах', 'Altair’s machines on the nodes'),
  legendOwn: bi('поды, которые стоят на узле', 'pods already on the node'),
  legendIn: bi('переехали с освобождённого узла', 'moved in from the freed node'),
  legendAlt: bi('машины «Альтаира»', 'Altair’s machines'),
  // The bar says in words what its colours show (accessibility review C2, 30.12.2026, ДОС-7/3).
  barSplit: bi('{n}: {total} из {max}\u00a0ГиБ; поды, которые стоят на узле, {own}\u00a0ГиБ; переехали с освобождённого узла {in}\u00a0ГиБ; машины «Альтаира» {alt}\u00a0ГиБ', '{n}: {total} of {max} GiB; pods already on the node {own} GiB; moved in from the freed node {in} GiB; Altair’s machines {alt} GiB'),
  movedFrom: bi('с {n}', 'from {n}'),
  freed: bi('освобождён: поды переезжают, поды DaemonSet уходят вместе с узлом', 'freed: its pods move, DaemonSet pods leave with the node'),
  leaves: bi('уходит вместе с узлом', 'leaves with the node'),
  fitsAll: bi('Всем подам нашлось место на других узлах.', 'Every pod found room on the other nodes.'),
  afterLine: bi('После решения: ёмкость {c}\u00a0ГиБ, при освобождённом узле {n}\u00a0ГиБ, занято {u}\u00a0ГиБ, а вместе с квотой клиента {q}\u00a0ГиБ.', 'After the decision: capacity {c} GiB, with one node freed {n} GiB, used {u} GiB, and {q} GiB together with the customer’s quota.'),
  // The model's free memory with a node freed, next to the N-1 headroom the field asks for (persona round p31).
  freeLine: bi('На оставшихся узлах свободно {f}\u00a0ГиБ, потому что поды DaemonSet освобождённого узла ушли вместе с ним. Запас на освобождение узла правило KubeMemoryOvercommit считает по запросам всех подов, в том числе этих: {n}\u00a0ГиБ.', 'The remaining nodes have {f} GiB free, because the DaemonSet pods of the freed node left with it. The KubeMemoryOvercommit rule counts N-1 headroom by the requests of all pods, these included: {n} GiB.'),
};

const fmt = (n: number) => String(Math.round(n * 100) / 100);

export function capacityStage(onComplete: () => void, ids: string[]): Stage<CapFacts> {
  const saved = load<CapState>(CAPACITY_ID);
  const s: CapState = { ...emptyCap(), ...(saved?.state ?? {}) };
  const restored = new Map<string, number>(saved?.done ?? []);
  const t0 = Date.now();
  let root: HTMLElement | null = null;
  let lastDone = new Map<string, number>();
  let completed = false;
  const status = h('p.small.csim-status', { role: 'status', 'aria-live': 'polite' });
  const persist = () => save(CAPACITY_ID, s, lastDone);
  // The fields and switches are built once; a change redraws only the parts that depend on it. A redraw of the
  // whole panel on `change` lost the field the learner had just clicked, and with it the number typed there
  // (review round 29.12.2026, СХЕ-7/2).
  const nodesBox = h('div.csim-nodes');
  const planBox = h('div.csim-plan');
  const tenantsBody = h('tbody');
  const effectBox = h('div.csim-effect-slot');
  const afterBox = h('div.csim-after-slot');

  const field = (label: Bi, key: 'cpuRequest' | 'freeNow' | 'freeN1' | 'quotaCpu' | 'quotaMemory' | 'smallCpu' | 'smallMemory') => {
    const inp = h('input', { type: 'text', inputmode: 'decimal', value: s[key], 'aria-label': t(label), size: 6, 'data-k': key }) as HTMLInputElement;
    inp.addEventListener('input', () => { s[key] = inp.value; persist(); });
    inp.addEventListener('change', () => refresh());
    return h('label.csim-field', {}, h('span', {}, t(label)), inp);
  };
  const yesNo = (label: Bi, key: 'verdictCpu' | 'verdictMemory') => {
    const name = `csim-${key}`;
    const opt = (v: 'yes' | 'no', l: Bi) => {
      const r = h('input', { type: 'radio', name, value: v, checked: s[key] === v ? true : undefined }) as HTMLInputElement;
      r.addEventListener('change', () => { s[key] = v; persist(); });
      return h('label', {}, r, ` ${t(l)}`);
    };
    return h('fieldset.csim-yesno', {}, h('legend', {}, t(label)), opt('yes', U.yes), opt('no', U.no));
  };
  const extraNodes = () => (s.decision === 'nodes' ? Math.max(0, Math.floor(s.nodes)) : 0);
  const tenants = [...new Set(PODS.map((p) => p.tenant))];

  /** The nodes with their bars: the node's own pods, the pods moved in from a freed node, the customer's machines. */
  const drawNodes = () => {
    clear(nodesBox);
    clear(planBox);
    const l = layout({ drain: s.drain || undefined, extraNodes: extraNodes(), gone: s.decision === 'move' ? s.move : '', altair: s.altair ? altairMachines(s) : 0 });
    for (const [n, pods] of l.on) {
      const drained = s.drain === n;
      const own = drained ? [] : pods.filter((p) => p.tenant !== REQUEST.tenant);
      const alt = drained ? [] : pods.filter((p) => p.tenant === REQUEST.tenant);
      const incoming = l.placed.filter(([, to]) => to === n).map(([p]) => p);
      const all = [...own, ...alt, ...incoming];
      const w = (x: number) => `width:${(Math.max(0, x) / NODE.memory) * 100}%`;
      const mOwn = sum(own, 'memory'), mAlt = sum(alt, 'memory'), mIn = sum(incoming, 'memory');
      const split = t(U.barSplit).replace('{n}', n).replace('{total}', fmt(mOwn + mAlt + mIn)).replace('{max}', String(NODE.memory)).replace('{own}', fmt(mOwn)).replace('{in}', fmt(mIn)).replace('{alt}', fmt(mAlt));
      const bar = h('div.csim-bar', { role: 'img', 'aria-label': split },
        h('span.csim-bar-used', { style: w(mOwn) }), h('span.csim-bar-alt', { style: w(mAlt) }), h('span.csim-bar-in', { style: w(Math.min(mIn, NODE.memory - mOwn - mAlt)) }));
      nodesBox.append(h('div.csim-node', { 'data-drained': drained ? '1' : undefined },
        h('b', {}, n), bar,
        h('span.small', {}, `${t(U.memory)} ${fmt(sum(all, 'memory'))}/${NODE.memory} · ${t(U.cpuReq)} ${fmt(sum(all, 'cpuRequest'))}/${NODE.cpu} · ${t(U.cpuLim)} ${fmt(sum(all, 'cpuLimit'))}`),
        h('span.small.muted.csim-pods', {}, drained ? t(U.freed) : all.map((p) => `${p.name} ${p.memory}${incoming.includes(p) ? ` (${t(U.movedFrom).replace('{n}', s.drain)})` : ''}`).join(', '))));
    }
    if (!s.drain && !l.stuck.length) return;
    const parts: (HTMLElement | string)[] = [];
    if (l.placed.length) parts.push(l.placed.map(([p, to]) => `${p.name} ${t(U.movesTo)} ${to}`).join('; '));
    if (l.gone.length) parts.push(`${parts.length ? '; ' : ''}${l.gone.map((p) => `${p.name} ${t(U.leaves)}`).join('; ')}`);
    if (l.stuck.length) parts.push(h('b.csim-bad', {}, ` · ${t(U.stuck)}: ${l.stuck.map((p) => `${p.name} ${p.memory}`).join(', ')}`));
    else parts.push(` · ${t(U.fitsAll)}`);
    planBox.append(h('p.small.csim-planline', {}, ...parts));
    if (s.drain) {
      let left = 0, used = 0;
      for (const [n, pods] of l.on) {
        if (n === s.drain) continue;
        left += NODE.memory;
        used += sum(pods, 'memory') + sum(l.placed.filter(([, to]) => to === n).map(([p]) => p), 'memory');
      }
      const free = left - used - sum(l.stuck, 'memory');
      planBox.append(h('p.small.csim-freeline', {}, t(U.freeLine).replace('{f}', fmt(free)).replace('{n}', fmt(free - sum(l.gone, 'memory')))));
    }
  };

  const drawTenants = () => {
    clear(tenantsBody);
    for (const tn of tenants) { const ps = PODS.filter((p) => p.tenant === tn); tenantsBody.append(h('tr', {}, h('td', {}, tn), h('td.csim-num', {}, String(ps.length)), h('td.csim-num', {}, fmt(sum(ps, 'memory'))), h('td.csim-num', {}, fmt(sum(ps, 'cpuLimit'))), h('td.csim-num', {}, fmt(sum(ps, 'cpuRequest'))))); }
    // The customer's tenant, counted by its whole quota: the customer may fill it at any time.
    const a = after(s);
    const c = s.decision === 'smaller' ? smallQuota(s)?.cpu ?? REQUEST.quotaCpu : num(s.quotaCpu) ?? REQUEST.quotaCpu;
    tenantsBody.append(h('tr.csim-quota', {}, h('td', {}, t(U.quotaRow)), h('td.csim-num', {}, '—'), h('td.csim-num', {}, fmt(a.quota)), h('td.csim-num', {}, fmt(c)), h('td.csim-num', {}, fmt(c / CPU_RATIO))));
  };

  const drawDecision = () => {
    clear(effectBox);
    clear(afterBox);
    const q = s.decision === 'smaller' ? smallQuota(s) : null;
    if (q) effectBox.append(h('p.small.csim-effect', {}, t(U.smallEffect).replace(/`/g, '').replace('{c}', fmt(q.cpu)).replace('{m}', fmt(q.memory)).replace('{n}', String(q.machines)).replace('{r}', String(REQUEST.machines))));
    const a = after(s);
    if (s.decision) afterBox.append(h('p.small', {}, t(U.afterLine).replace('{c}', fmt(a.capacity)).replace('{n}', fmt(a.n1)).replace('{u}', fmt(a.used)).replace('{q}', fmt(a.used + a.quota))));
    // Personas p31 Арвид and p34 Горан (31.12.2026): a reached goal stays reached in every course, so after the decision
    // was made worse (fewer nodes, none at all) the goal stayed ticked without a word. The model now says it.
    if (lastDone?.has('decision') && !decisionRight(s)) {
      const why = choiceWhy(s);
      afterBox.append(h('p.small.csim-warn', { role: 'status' }, `${t(U.worse)}${why ? ` ${t(why).replace(/`/g, '')}` : ''}`));
    }
  };

  const refresh = () => { drawNodes(); drawTenants(); drawDecision(); };

  const build = () => {
    if (!root) return;
    clear(root);
    root.append(h('div.csim-top', {}, h('b', {}, t(U.title))), status);

    const drainSel = h('select', { 'aria-label': t(U.drain) }, h('option', { value: '' }, t(U.noDrain)), ...NODE_NAMES.map((n) => h('option', { value: n, selected: s.drain === n ? true : undefined }, n))) as HTMLSelectElement;
    drainSel.addEventListener('change', () => { s.drain = drainSel.value; persist(); refresh(); });
    const altBox = h('input', { type: 'checkbox', checked: s.altair ? true : undefined }) as HTMLInputElement;
    altBox.addEventListener('change', () => { s.altair = altBox.checked; persist(); refresh(); });
    const legend = h('p.csim-legend', {}, h('span', {}, h('i.csim-bar-used'), t(U.legendOwn)), h('span', {}, h('i.csim-bar-in'), t(U.legendIn)), h('span', {}, h('i.csim-bar-alt'), t(U.legendAlt)));
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.nodes)), legend, nodesBox,
      h('div.csim-views', {}, h('label.small', {}, `${t(U.drain)}: `, drainSel), h('label.small', {}, altBox, ` ${t(U.altair)}`)), planBox));

    root.append(h('details.csim-box', {}, h('summary', {}, t(U.tenants)), h('table.csim-table', {},
      h('thead', {}, h('tr', {}, ...U.tenantCols.map((c) => h('th', {}, t(c))))), tenantsBody)));

    // Request and the learner's numbers.
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.request)), h('p', {}, t(U.requestText).replace(/`/g, ''))));
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.calc)), field(U.cpuRequest, 'cpuRequest'), field(U.freeNow, 'freeNow'), field(U.freeN1, 'freeN1'), yesNo(U.verdictCpu, 'verdictCpu'), yesNo(U.verdictMemory, 'verdictMemory')));
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.quota)), field(U.quotaCpu, 'quotaCpu'), field(U.quotaMemory, 'quotaMemory')));

    // Decision.
    const smallCpu = field(U.smallCpu, 'smallCpu'), smallMemory = field(U.smallMemory, 'smallMemory');
    const dec = (v: Decision, label: Bi, extraEl?: HTMLElement) => {
      const r = h('input', { type: 'radio', name: 'csim-decision', value: v, checked: s.decision === v ? true : undefined }) as HTMLInputElement;
      r.addEventListener('change', () => {
        s.decision = v;
        syncExtras();
        // Reducing starts from the quota proposed in part 2, so the learner lowers it rather than types a new one.
        if (v === 'smaller' && !s.smallCpu.trim() && !s.smallMemory.trim()) {
          s.smallCpu = s.quotaCpu; s.smallMemory = s.quotaMemory;
          smallCpu.querySelector('input')!.value = s.smallCpu;
          smallMemory.querySelector('input')!.value = s.smallMemory;
        }
        persist(); refresh();
      });
      return h('div.csim-decision', {}, h('label', {}, r, ` ${t(label)}`), extraEl ?? '');
    };
    const nodesIn = h('input', { type: 'number', min: 0, max: 6, value: String(s.nodes), 'aria-label': t(U.howMany), size: 3 }) as HTMLInputElement;
    nodesIn.addEventListener('change', () => { s.nodes = Math.max(0, Math.min(6, Number(nodesIn.value) || 0)); persist(); refresh(); });
    const moveSel = h('select', { 'aria-label': t(U.which) }, h('option', { value: '' }, '—'), ...tenants.filter((x) => x !== 'tenant-root').map((x) => h('option', { value: x, selected: s.move === x ? true : undefined }, x))) as HTMLSelectElement;
    moveSel.addEventListener('change', () => { s.move = moveSel.value; persist(); refresh(); });
    // The field of a decision takes input only when its decision is chosen: on a phone the number field of
    // «Добавить узлы» was the next field after the calculation and caught what the learner typed (Горан).
    function syncExtras() { nodesIn.disabled = s.decision !== 'nodes'; moveSel.disabled = s.decision !== 'move'; }
    syncExtras();
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.decision)),
      dec('smaller', U.smaller, h('span.small', {}, smallCpu, smallMemory)), effectBox, dec('nodes', U.addNodes, h('label.small', {}, ` ${t(U.howMany)}: `, nodesIn)), dec('move', U.move, h('label.small', {}, ` ${t(U.which)}: `, moveSel)),
      afterBox));
    refresh();
  };

  return {
    async boot() {},
    mount() { root = h('div.csim-stage', { 'aria-label': t(U.title) }); return root; },
    async attached() { build(); },
    async facts(done) {
      for (const [k, v] of restored) if (!done.has(k)) done.set(k, v);
      restored.clear();
      const had = lastDone.has('decision');
      lastDone = done;
      persist();
      // The line under the decision depends on the reached goals too (the warning when a decision got worse).
      if (root && had !== done.has('decision')) drawDecision();
      if (!completed && ids.every((id) => done.has(id))) { completed = true; onComplete(); }
      return { done, now: Date.now() - t0, s: { ...s } };
    },
    clock: () => Date.now() - t0,
    isCommand: () => false,
    type() {},
    announce(goal) { status.textContent = `✓ ${goal}`; },
    dispose() { persist(); root = null; },
  };
}

export const CAPACITY: SimLab<CapFacts> = {
  id: CAPACITY_ID,
  title: bi('Обзор ёмкости', 'A capacity review'),
  intro: bi(
    'Новый клиент просит тенант на 40\u00a0процессоров и 200\u00a0ГиБ. Вы считаете на модели кластера «Веллума» из шести узлов, хватит ли места по запросам процессора и по памяти с запасом на освобождение одного узла, задаёте квоту с местом под миграцию машины и выбираете решение: уменьшить квоту клиента, добавить узлы или перевести тенант на другую площадку.',
    'A new customer asks for a tenant of 40 CPUs and 200 GiB. On a model of Vellum’s six-node cluster you work out whether there is room by CPU requests and by memory with N-1 headroom, set a quota with room for a machine’s migration and pick a decision: reduce the customer’s quota, add nodes or move a tenant to another site.',
  ),
  note: bi('Это модель кластера с правилами Cozystack 1.8.0, а не работающая платформа, поэтому лабораторная идёт и на телефоне. Ваши числа сохраняются в браузере.', 'This is a model of a cluster with the rules of Cozystack 1.8.0, not a running platform, so the lab works on a phone as well. Your numbers are saved in the browser.'),
  parts: CAPACITY_PARTS,
  stage: (onComplete) => capacityStage(onComplete, CAPACITY_PARTS.flatMap((p) => p.goals.map((g) => g.id))),
};
