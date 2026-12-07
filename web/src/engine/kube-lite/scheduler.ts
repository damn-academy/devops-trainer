// kube-scheduler-lite (05 §5.4): filter → score → bind with the plugins of
// the default profile, their real names and order, and the real
// FailedScheduling message:
//   0/3 nodes are available: 1 node(s) had untolerated taint {k: v}, 2 Insufficient memory.
//   preemption: 0/3 nodes are available: 1 Preemption is not helpful for scheduling, 2 No preemption victims found for incoming pod.
// Filters: NodeUnschedulable, TaintToleration, NodeAffinity, NodePorts,
// NodeResourcesFit, (VolumeBinding as a PreFilter), PodTopologySpread,
// InterPodAffinity. Scores, each normalised to 0–100 and weighted as the
// default profile: TaintToleration 3, NodeAffinity 2, PodTopologySpread 2,
// InterPodAffinity 2, NodeResourcesFit 1, NodeResourcesBalancedAllocation 1,
// ImageLocality 1. When nothing fits, DefaultPreemption looks for
// lower-priority victims (PostFilter).

import type { Cluster } from './cluster';
import { pdbsFor, violatesBudget } from './disruption';
import { lookupImage } from './images';
import { delayedBinding, volumeBindingFilter, volumesPreBound } from './storage';
import { bytes, cpuMilli, iso, type Obj } from './util';

export interface FilterResult {
  node: string;
  ok: boolean;
  /** The reason in the FailedScheduling wording (several joined by ", "). */
  reason?: string;
  plugin?: string;
  /** Unschedulable (preemption could help) rather than UnschedulableAndUnresolvable. */
  resources?: boolean;
}

const MAX = 100;
const NONZERO_CPU = 100;
const NONZERO_MEM = 200 * 2 ** 20;

export function podRequests(spec: Obj): { cpu: number; memory: number } {
  let cpu = 0;
  let memory = 0;
  for (const c of spec?.containers ?? []) {
    const r = c.resources?.requests ?? c.resources?.limits ?? {};
    cpu += cpuMilli(r.cpu);
    memory += bytes(r.memory);
  }
  return { cpu, memory };
}

/** Requests as scoring sees them: a container without a request counts as 100m and 200Mi. */
function nonZeroRequests(spec: Obj): { cpu: number; memory: number } {
  let cpu = 0;
  let memory = 0;
  for (const c of spec?.containers ?? []) {
    const r = c.resources?.requests ?? c.resources?.limits ?? {};
    cpu += r.cpu === undefined ? NONZERO_CPU : cpuMilli(r.cpu);
    memory += r.memory === undefined ? NONZERO_MEM : bytes(r.memory);
  }
  return { cpu, memory };
}

export function tolerates(tolerations: Obj[] | undefined, taint: Obj): boolean {
  return (tolerations ?? []).some((t) => {
    if (t.effect && t.effect !== taint.effect) return false;
    if (t.operator === 'Exists') return !t.key || t.key === taint.key;
    return t.key === taint.key && (t.value ?? '') === (taint.value ?? '');
  });
}

function matchesNodeSelectorTerm(term: Obj, node: Obj): boolean {
  for (const e of term.matchExpressions ?? []) {
    const v = node.metadata.labels?.[e.key];
    if (e.operator === 'In' && !e.values?.includes(v)) return false;
    if (e.operator === 'NotIn' && e.values?.includes(v)) return false;
    if (e.operator === 'Exists' && v === undefined) return false;
    if (e.operator === 'DoesNotExist' && v !== undefined) return false;
    if (e.operator === 'Gt' && !(v !== undefined && Number(v) > Number(e.values?.[0]))) return false;
    if (e.operator === 'Lt' && !(v !== undefined && Number(v) < Number(e.values?.[0]))) return false;
  }
  for (const f of term.matchFields ?? []) {
    if (f.key !== 'metadata.name') continue;
    if (f.operator === 'In' && !f.values?.includes(node.metadata.name)) return false;
    if (f.operator === 'NotIn' && f.values?.includes(node.metadata.name)) return false;
  }
  return true;
}

/** nodeSelector and required node affinity (what NodeAffinity filters on). */
function nodeMatchesPod(pod: Obj, n: Obj): boolean {
  const sel = pod.spec.nodeSelector ?? {};
  if (Object.entries(sel).some(([k, v]) => n.metadata.labels?.[k] !== v)) return false;
  const terms: Obj[] | undefined = pod.spec.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution?.nodeSelectorTerms;
  return !terms?.length || terms.some((t) => matchesNodeSelectorTerm(t, n));
}

const terminal = (p: Obj) => p.status?.phase === 'Succeeded' || p.status?.phase === 'Failed';

/** Requested resources on a node by pods that are not finished. */
export function nodeUsage(c: Cluster, node: string): { cpu: number; memory: number; pods: number } {
  let cpu = 0;
  let memory = 0;
  let pods = 0;
  for (const p of c.list('Pod')) {
    if (p.spec.nodeName !== node || terminal(p)) continue;
    const r = podRequests(p.spec);
    cpu += r.cpu;
    memory += r.memory;
    pods++;
  }
  return { cpu, memory, pods };
}

// ── the scheduler's snapshot: nodes and the pods assigned to them ──

interface View {
  c: Cluster;
  nodes: Obj[];
  /** Assigned, not finished pods (the scheduler's informer skips Succeeded/Failed). */
  pods: Obj[];
  /** Pending pods nominated to a node by an earlier preemption. */
  nominated: Obj[];
}

function makeView(c: Cluster): View {
  const all = c.list('Pod');
  return { c, nodes: c.list('Node'), pods: all.filter((p) => p.spec.nodeName && !terminal(p)), nominated: all.filter((p) => !p.spec.nodeName && p.status?.nominatedNodeName && !p.metadata.deletionTimestamp) };
}

const prio = (p: Obj) => p.spec?.priority ?? 0;
const nodeOf = (v: View, name: string) => v.nodes.find((n) => n.metadata.name === name);

/** A pod (anti-)affinity term: namespaces and label selector against another pod. */
function termMatches(v: View, term: Obj, owner: Obj, other: Obj): boolean {
  const sel = term.labelSelector;
  if (!sel) return false;
  let nsOk: boolean;
  const list: string[] = term.namespaces ?? [];
  if (term.namespaceSelector) {
    const nsSel = term.namespaceSelector;
    const empty = !Object.keys(nsSel.matchLabels ?? {}).length && !(nsSel.matchExpressions ?? []).length;
    const nsObj = v.c.get('Namespace', undefined, other.metadata.namespace);
    nsOk = list.includes(other.metadata.namespace) || empty || labelsMatch(nsSel, nsObj?.metadata.labels);
  } else nsOk = list.length ? list.includes(other.metadata.namespace) : other.metadata.namespace === owner.metadata.namespace;
  return nsOk && labelsMatch(sel, other.metadata.labels);
}

/** A LabelSelector where {} selects everything (nil is handled by the caller). */
function labelsMatch(sel: Obj, labels: Obj | undefined): boolean {
  const l = labels ?? {};
  for (const [k, val] of Object.entries(sel.matchLabels ?? {})) if (l[k] !== val) return false;
  for (const e of sel.matchExpressions ?? []) {
    const has = e.key in l;
    if (e.operator === 'In' && !(has && e.values?.includes(l[e.key]))) return false;
    if (e.operator === 'NotIn' && has && e.values?.includes(l[e.key])) return false;
    if (e.operator === 'Exists' && !has) return false;
    if (e.operator === 'DoesNotExist' && has) return false;
  }
  return true;
}

function sameDomain(a: Obj | undefined, b: Obj | undefined, key: string): boolean {
  const x = a?.metadata.labels?.[key];
  return x !== undefined && x === b?.metadata.labels?.[key];
}

const required = (a: Obj | undefined): Obj[] => a?.requiredDuringSchedulingIgnoredDuringExecution ?? [];
const preferred = (a: Obj | undefined): Obj[] => a?.preferredDuringSchedulingIgnoredDuringExecution ?? [];

// ── PodTopologySpread ──

function spreadSelector(c: Cluster, constraint: Obj, pod: Obj): Obj {
  const sel = constraint.labelSelector ? { ...constraint.labelSelector, matchLabels: { ...(constraint.labelSelector.matchLabels ?? {}) } } : { matchLabels: {} };
  for (const k of constraint.matchLabelKeys ?? []) if (pod.metadata.labels?.[k] !== undefined) sel.matchLabels[k] = pod.metadata.labels[k];
  void c;
  return sel;
}

/** The system default constraints, for pods without their own that belong to a Service or a ReplicaSet/StatefulSet. */
function defaultSpread(c: Cluster, pod: Obj): Obj[] {
  const ml: Obj = {};
  for (const s of c.list('Service', pod.metadata.namespace)) {
    const sel = s.spec?.selector;
    if (sel && Object.keys(sel).length && Object.entries(sel).every(([k, v]) => pod.metadata.labels?.[k] === v)) Object.assign(ml, sel);
  }
  const ref = (pod.metadata.ownerReferences ?? []).find((r: Obj) => r.controller);
  if (ref && (ref.kind === 'ReplicaSet' || ref.kind === 'StatefulSet')) Object.assign(ml, c.get(ref.kind, pod.metadata.namespace, ref.name)?.spec?.selector?.matchLabels ?? {});
  if (!Object.keys(ml).length) return [];
  return [
    { maxSkew: 3, topologyKey: 'kubernetes.io/hostname', whenUnsatisfiable: 'ScheduleAnyway', labelSelector: { matchLabels: ml } },
    { maxSkew: 5, topologyKey: 'topology.kubernetes.io/zone', whenUnsatisfiable: 'ScheduleAnyway', labelSelector: { matchLabels: ml } },
  ];
}

/** Matching pods per topology domain over the nodes a constraint counts. */
function spreadCounts(v: View, pod: Obj, k: Obj): Map<string, number> {
  const sel = spreadSelector(v.c, k, pod);
  const counts = new Map<string, number>();
  for (const n of v.nodes) {
    const val = n.metadata.labels?.[k.topologyKey];
    if (val === undefined) continue;
    if ((k.nodeAffinityPolicy ?? 'Honor') === 'Honor' && !nodeMatchesPod(pod, n)) continue;
    if (k.nodeTaintsPolicy === 'Honor' && (n.spec?.taints ?? []).some((t: Obj) => (t.effect === 'NoSchedule' || t.effect === 'NoExecute') && !tolerates(pod.spec.tolerations, t))) continue;
    if (!counts.has(val)) counts.set(val, 0);
    for (const p of v.pods) if (p.spec.nodeName === n.metadata.name && p.metadata.namespace === pod.metadata.namespace && !p.metadata.deletionTimestamp && labelsMatch(sel, p.metadata.labels)) counts.set(val, counts.get(val)! + 1);
  }
  return counts;
}

// ── filters ──

function filterNode(v: View, pod: Obj, n: Obj): FilterResult {
  const name = n.metadata.name;
  if (n.spec?.unschedulable && !tolerates(pod.spec.tolerations, { key: 'node.kubernetes.io/unschedulable', effect: 'NoSchedule' })) return { node: name, ok: false, plugin: 'NodeUnschedulable', reason: 'node(s) were unschedulable' };
  const bad = (n.spec?.taints ?? []).find((t: Obj) => (t.effect === 'NoSchedule' || t.effect === 'NoExecute') && !tolerates(pod.spec.tolerations, t));
  if (bad) return { node: name, ok: false, plugin: 'TaintToleration', reason: `node(s) had untolerated taint {${bad.key}: ${bad.value ?? ''}}` };
  if (!nodeMatchesPod(pod, n)) return { node: name, ok: false, plugin: 'NodeAffinity', reason: "node(s) didn't match Pod's node affinity/selector" };
  const onNode = v.pods.filter((p) => p.spec.nodeName === name);
  const wantPorts = (pod.spec.containers ?? []).flatMap((ct: Obj) => (ct.ports ?? []).filter((p: Obj) => p.hostPort).map((p: Obj) => `${p.protocol ?? 'TCP'}/${p.hostPort}`));
  if (wantPorts.length && onNode.some((p) => (p.spec.containers ?? []).some((ct: Obj) => (ct.ports ?? []).some((x: Obj) => x.hostPort && wantPorts.includes(`${x.protocol ?? 'TCP'}/${x.hostPort}`)))))
    return { node: name, ok: false, plugin: 'NodePorts', reason: "node(s) didn't have free ports for the requested pod ports", resources: true };
  // NodeResourcesFit, with pods nominated here at the same or higher priority counted as if placed.
  const req = podRequests(pod.spec);
  const alloc = n.status?.allocatable ?? {};
  let cpu = 0;
  let memory = 0;
  let count = 0;
  for (const p of [...onNode, ...v.nominated.filter((x) => x.status.nominatedNodeName === name && x.metadata.uid !== pod.metadata.uid && prio(x) >= prio(pod))]) {
    const r = podRequests(p.spec);
    cpu += r.cpu;
    memory += r.memory;
    count++;
  }
  const short: string[] = [];
  if (count + 1 > Number(alloc.pods ?? 110)) short.push('Too many pods');
  if (req.cpu && cpu + req.cpu > cpuMilli(alloc.cpu)) short.push('Insufficient cpu');
  if (req.memory && memory + req.memory > bytes(alloc.memory)) short.push('Insufficient memory');
  if (short.length) return { node: name, ok: false, plugin: 'NodeResourcesFit', reason: short.join(', '), resources: true };
  // PodTopologySpread (DoNotSchedule).
  for (const k of (pod.spec.topologySpreadConstraints ?? []).filter((x: Obj) => (x.whenUnsatisfiable ?? 'DoNotSchedule') === 'DoNotSchedule')) {
    const val = n.metadata.labels?.[k.topologyKey];
    if (val === undefined) return { node: name, ok: false, plugin: 'PodTopologySpread', reason: "node(s) didn't match pod topology spread constraints (missing required label)" };
    const counts = spreadCounts(v, pod, k);
    let min = counts.size ? Math.min(...counts.values()) : 0;
    if (typeof k.minDomains === 'number' && counts.size < k.minDomains) min = 0;
    const self = labelsMatch(spreadSelector(v.c, k, pod), pod.metadata.labels) ? 1 : 0;
    if ((counts.get(val) ?? 0) + self - min > (k.maxSkew ?? 1)) return { node: name, ok: false, plugin: 'PodTopologySpread', reason: "node(s) didn't match pod topology spread constraints", resources: true };
  }
  // InterPodAffinity.
  const aff = pod.spec.affinity;
  const affTerms = required(aff?.podAffinity);
  if (affTerms.length) {
    const anyMatch = v.pods.some((q) => affTerms.some((t) => termMatches(v, t, pod, q)));
    const selfMatch = affTerms.every((t) => termMatches(v, t, pod, pod));
    const ok = affTerms.every((t) => n.metadata.labels?.[t.topologyKey] !== undefined && v.pods.some((q) => termMatches(v, t, pod, q) && sameDomain(nodeOf(v, q.spec.nodeName), n, t.topologyKey)));
    if (!ok && !(anyMatch === false && selfMatch && affTerms.every((t) => n.metadata.labels?.[t.topologyKey] !== undefined))) return { node: name, ok: false, plugin: 'InterPodAffinity', reason: "node(s) didn't match pod affinity rules" };
  }
  for (const t of required(aff?.podAntiAffinity)) {
    if (v.pods.some((q) => termMatches(v, t, pod, q) && sameDomain(nodeOf(v, q.spec.nodeName), n, t.topologyKey))) return { node: name, ok: false, plugin: 'InterPodAffinity', reason: "node(s) didn't match pod anti-affinity rules", resources: true };
  }
  for (const q of v.pods) {
    for (const t of required(q.spec.affinity?.podAntiAffinity)) {
      if (termMatches(v, t, q, pod) && sameDomain(nodeOf(v, q.spec.nodeName), n, t.topologyKey)) return { node: name, ok: false, plugin: 'InterPodAffinity', reason: "node(s) didn't satisfy existing pods anti-affinity rules", resources: true };
    }
  }
  return { node: name, ok: true };
}

/** Run every filter plugin for one pod on every node. */
export function filterNodes(c: Cluster, pod: Obj): FilterResult[] {
  const v = makeView(c);
  return v.nodes.map((n) => filterNode(v, pod, n));
}

// ── scores ──

function normalize(raw: Map<string, number>, reverse: boolean): Map<string, number> {
  const max = Math.max(0, ...raw.values());
  const out = new Map<string, number>();
  for (const [k, s] of raw) {
    if (max === 0) out.set(k, reverse ? MAX : 0);
    else out.set(k, reverse ? MAX - Math.floor((s * MAX) / max) : Math.floor((s * MAX) / max));
  }
  return out;
}

/** Plugin scores (0–100) per feasible node and the weighted total. */
export function scoreNodes(c: Cluster, pod: Obj, feasible: string[]): Map<string, { total: number; plugins: Record<string, number> }> {
  const v = makeView(c);
  const nodes = feasible.map((f) => nodeOf(v, f)!).filter(Boolean);
  const per: Record<string, Map<string, number>> = {};
  // TaintToleration: PreferNoSchedule taints the pod does not tolerate (fewer is better).
  per.TaintToleration = normalize(new Map(nodes.map((n) => [n.metadata.name, (n.spec?.taints ?? []).filter((t: Obj) => t.effect === 'PreferNoSchedule' && !tolerates((pod.spec.tolerations ?? []).filter((x: Obj) => !x.effect || x.effect === 'PreferNoSchedule'), t)).length])), true);
  // NodeAffinity: the weights of the preferred terms a node matches.
  const pref: Obj[] = pod.spec.affinity?.nodeAffinity?.preferredDuringSchedulingIgnoredDuringExecution ?? [];
  per.NodeAffinity = normalize(new Map(nodes.map((n) => [n.metadata.name, pref.filter((p) => matchesNodeSelectorTerm(p.preference ?? {}, n)).reduce((s, p) => s + (p.weight ?? 0), 0)])), false);
  // PodTopologySpread (ScheduleAnyway, or the system defaults).
  const own: Obj[] = pod.spec.topologySpreadConstraints ?? [];
  const soft = own.length ? own.filter((k) => k.whenUnsatisfiable === 'ScheduleAnyway') : defaultSpread(c, pod);
  {
    const raw = new Map<string, number>();
    const ignored = new Set<string>();
    for (const n of nodes) {
      let s = 0;
      for (const k of soft) {
        const val = n.metadata.labels?.[k.topologyKey];
        if (val === undefined) {
          if (own.length) ignored.add(n.metadata.name);
          continue;
        }
        const counts = spreadCounts(v, pod, k);
        s += (counts.get(val) ?? 0) * Math.log(counts.size + 2) + ((k.maxSkew ?? 1) - 1);
      }
      raw.set(n.metadata.name, Math.round(s));
    }
    const live = [...raw.entries()].filter(([k]) => !ignored.has(k)).map(([, s]) => s);
    const max = Math.max(0, ...live);
    const min = live.length ? Math.min(...live) : 0;
    per.PodTopologySpread = new Map([...raw.entries()].map(([k, s]) => [k, ignored.has(k) || !soft.length ? 0 : max === 0 ? MAX : Math.floor((MAX * (max + min - s)) / max)]));
  }
  // InterPodAffinity: preferred terms both ways, required affinity of existing pods with weight 1.
  {
    const raw = new Map<string, number>(nodes.map((n) => [n.metadata.name, 0]));
    const add = (q: Obj, key: string, w: number) => {
      const qn = nodeOf(v, q.spec.nodeName);
      for (const n of nodes) if (sameDomain(qn, n, key)) raw.set(n.metadata.name, raw.get(n.metadata.name)! + w);
    };
    const aff = pod.spec.affinity;
    for (const q of v.pods) {
      for (const t of preferred(aff?.podAffinity)) if (termMatches(v, t.podAffinityTerm ?? {}, pod, q)) add(q, t.podAffinityTerm.topologyKey, t.weight ?? 0);
      for (const t of preferred(aff?.podAntiAffinity)) if (termMatches(v, t.podAffinityTerm ?? {}, pod, q)) add(q, t.podAffinityTerm.topologyKey, -(t.weight ?? 0));
      const qa = q.spec.affinity;
      for (const t of required(qa?.podAffinity)) if (termMatches(v, t, q, pod)) add(q, t.topologyKey, 1);
      for (const t of preferred(qa?.podAffinity)) if (termMatches(v, t.podAffinityTerm ?? {}, q, pod)) add(q, t.podAffinityTerm.topologyKey, t.weight ?? 0);
      for (const t of preferred(qa?.podAntiAffinity)) if (termMatches(v, t.podAffinityTerm ?? {}, q, pod)) add(q, t.podAffinityTerm.topologyKey, -(t.weight ?? 0));
    }
    const vals = [...raw.values()];
    const max = Math.max(...vals, 0);
    const min = Math.min(...vals, 0);
    per.InterPodAffinity = new Map([...raw.entries()].map(([k, s]) => [k, max - min > 0 ? Math.floor((MAX * (s - min)) / (max - min)) : 0]));
  }
  // NodeResourcesFit (LeastAllocated) and NodeResourcesBalancedAllocation, on non-zero requests.
  const want = nonZeroRequests(pod.spec);
  per.NodeResourcesFit = new Map();
  per.NodeResourcesBalancedAllocation = new Map();
  for (const n of nodes) {
    let cpu = want.cpu;
    let mem = want.memory;
    for (const p of v.pods) {
      if (p.spec.nodeName !== n.metadata.name) continue;
      const r = nonZeroRequests(p.spec);
      cpu += r.cpu;
      mem += r.memory;
    }
    const ac = Math.max(1, cpuMilli(n.status?.allocatable?.cpu));
    const am = Math.max(1, bytes(n.status?.allocatable?.memory));
    const least = (req: number, cap: number) => (req > cap ? 0 : Math.floor(((cap - req) * MAX) / cap));
    per.NodeResourcesFit.set(n.metadata.name, Math.floor((least(cpu, ac) + least(mem, am)) / 2));
    const fc = Math.min(1, cpu / ac);
    const fm = Math.min(1, mem / am);
    per.NodeResourcesBalancedAllocation.set(n.metadata.name, Math.floor((1 - Math.abs(fc - fm) / 2) * MAX));
  }
  // ImageLocality: image sizes already on the node, spread over how many nodes have them.
  per.ImageLocality = new Map();
  const total = v.nodes.length || 1;
  const containers = (pod.spec.containers ?? []).length || 1;
  for (const n of nodes) {
    const sim = c.node(n.metadata.name);
    let sum = 0;
    for (const ct of pod.spec.containers ?? []) {
      const ref = String(ct.image);
      if (!sim?.images.includes(ref)) continue;
      const spread = c.nodes.filter((x) => x.images.includes(ref)).length / total;
      sum += (lookupImage(ref)?.size ?? 0) * spread;
    }
    const lo = 23 * 1024 * 1024;
    const hi = 1000 * 1024 * 1024 * containers;
    const clamped = Math.min(hi, Math.max(lo, sum));
    per.ImageLocality.set(n.metadata.name, Math.floor((MAX * (clamped - lo)) / (hi - lo)));
  }
  const WEIGHTS: Record<string, number> = { TaintToleration: 3, NodeAffinity: 2, PodTopologySpread: 2, InterPodAffinity: 2, NodeResourcesFit: 1, NodeResourcesBalancedAllocation: 1, ImageLocality: 1 };
  const out = new Map<string, { total: number; plugins: Record<string, number> }>();
  for (const n of nodes) {
    const plugins: Record<string, number> = {};
    let t = 0;
    for (const [k, w] of Object.entries(WEIGHTS)) {
      plugins[k] = per[k].get(n.metadata.name) ?? 0;
      t += plugins[k] * w;
    }
    out.set(n.metadata.name, { total: t, plugins });
  }
  return out;
}

/** The weighted score of one node (kept for callers that score a single node). */
export function scoreNode(c: Cluster, pod: Obj, node: Obj): number {
  return scoreNodes(c, pod, [node.metadata.name]).get(node.metadata.name)?.total ?? 0;
}

// ── the FailedScheduling message ──

function counted(items: string[]): string[] {
  const m = new Map<string, number>();
  for (const r of items) m.set(r, (m.get(r) ?? 0) + 1);
  // kube-scheduler sorts the formatted "<count> <reason>" strings (sort.Strings).
  return [...m.entries()].map(([r, n]) => `${n} ${r}`).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * The FailedScheduling message from filter results. `post` is the
 * PostFilter (preemption) part: undefined computes the usual "nothing to
 * preempt" tail, '' leaves it out (preemption nominated a node).
 */
export function failedMessage(results: FilterResult[], post?: string): string {
  const total = results.length;
  const reasons: string[] = [];
  for (const r of results) if (!r.ok && r.reason) for (const part of r.reason.split(', ')) reasons.push(part);
  const tail = post ?? `preemption: 0/${total} nodes are available: ${counted(results.filter((r) => !r.ok).map((r) => (r.resources ? 'No preemption victims found for incoming pod' : 'Preemption is not helpful for scheduling'))).join(', ')}.`;
  return `0/${total} nodes are available: ${counted(reasons).join(', ')}.${tail ? ` ${tail}` : ''}`;
}

/** The VolumeBinding PreFilter: a claim that does not exist or is not bound yet stops the pod before any node is looked at. */
export function volumeProblem(c: Cluster, pod: Obj): string | undefined {
  for (const v of pod.spec.volumes ?? []) {
    const name = v.persistentVolumeClaim?.claimName;
    if (!name) continue;
    const pvc = c.get('PersistentVolumeClaim', pod.metadata.namespace, name);
    if (!pvc) return `persistentvolumeclaim "${name}" not found`;
    if (pvc.status?.phase !== 'Bound' && !delayedBinding(c, pvc)) return 'pod has unbound immediate PersistentVolumeClaims';
  }
  return undefined;
}

// ── DefaultPreemption ──

const startOf = (p: Obj) => Date.parse(p.status?.startTime ?? p.metadata.creationTimestamp) || 0;
/** MoreImportantPod: higher priority first, then the one that started earlier. */
const moreImportant = (a: Obj, b: Obj) => prio(b) - prio(a) || startOf(a) - startOf(b);

interface Candidate {
  node: string;
  victims: Obj[];
  violations: number;
}

/** PostFilter: find victims; returns the chosen candidate or the message tail. */
function preempt(c: Cluster, v: View, pod: Obj, results: FilterResult[]): { cand?: Candidate; post: string } {
  if ((pod.spec.preemptionPolicy ?? 'PreemptLowerPriority') === 'Never') return { post: 'preemption: not eligible due to preemptionPolicy=Never.' };
  const nominated = pod.status?.nominatedNodeName;
  if (nominated && v.pods.some((p) => p.spec.nodeName === nominated && p.metadata.deletionTimestamp && prio(p) < prio(pod))) return { post: 'preemption: not eligible due to a terminating pod on the nominated node.' };
  const statuses: string[] = [];
  const cands: Candidate[] = [];
  for (const r of results) {
    if (r.ok) continue;
    if (!r.resources) {
      statuses.push('Preemption is not helpful for scheduling');
      continue;
    }
    const n = nodeOf(v, r.node)!;
    const lower = v.pods.filter((p) => p.spec.nodeName === r.node && prio(p) < prio(pod) && !p.metadata.deletionTimestamp);
    if (!lower.length) {
      statuses.push('No preemption victims found for incoming pod');
      continue;
    }
    const without = (gone: Obj[]): View => ({ ...v, pods: v.pods.filter((p) => !gone.includes(p)) });
    const all = filterNode(without(lower), pod, n);
    if (!all.ok) {
      for (const part of (all.reason ?? '').split(', ')) statuses.push(part);
      continue;
    }
    // Reprieve as many as possible, the ones whose removal would violate a budget first.
    const sorted = [...lower].sort(moreImportant);
    const spent = new Map<string, number>();
    const violating: Obj[] = [];
    const safe: Obj[] = [];
    for (const p of sorted) {
      if (violatesBudget(c, p, spent)) violating.push(p);
      else {
        safe.push(p);
        for (const b of pdbsFor(c, p)) spent.set(b.metadata.uid, (spent.get(b.metadata.uid) ?? 0) + 1);
      }
    }
    let victims = [...lower];
    let violations = 0;
    for (const p of [...violating, ...safe]) {
      const trial = victims.filter((x) => x !== p);
      if (filterNode(without(trial), pod, n).ok) victims = trial;
      else if (violating.includes(p)) violations++;
    }
    cands.push({ node: r.node, victims: victims.sort(moreImportant), violations });
  }
  if (!cands.length) return { post: `preemption: 0/${results.length} nodes are available: ${counted(statuses).join(', ')}.` };
  const key = (x: Candidate) => [
    x.violations,
    prio(x.victims[0]),
    x.victims.reduce((s, p) => s + prio(p) + 2 ** 31, 0),
    x.victims.length,
    -Math.min(...x.victims.filter((p) => prio(p) === prio(x.victims[0])).map(startOf)),
  ];
  cands.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  });
  return { cand: cands[0], post: '' };
}

/** One scheduling pass: every pending pod without a node. */
export function runScheduler(c: Cluster): void {
  const pods = c.list('Pod').filter((p) => !p.spec.nodeName && !p.metadata.deletionTimestamp && (p.spec.schedulerName ?? 'default-scheduler') === 'default-scheduler');
  // PrioritySort: higher priority first, then FIFO.
  pods.sort((a, b) => prio(b) - prio(a) || a.metadata.creationTimestamp.localeCompare(b.metadata.creationTimestamp));
  for (const p0 of pods) {
    const pod = c.get('Pod', p0.metadata.namespace, p0.metadata.name);
    if (!pod || pod.spec.nodeName) continue;
    const vol = volumeProblem(c, pod);
    const v = makeView(c);
    const results = vol ? [] : v.nodes.map((n) => filterNode(v, pod, n));
    if (!vol) volumeBindingFilter(c, pod, results);
    const fit = results.filter((r) => r.ok);
    if (vol || !fit.length) {
      const n = v.nodes.length;
      let msg: string;
      if (vol) msg = `0/${n} nodes are available: ${vol}. preemption: 0/${n} nodes are available: ${n} Preemption is not helpful for scheduling.`;
      else {
        const pre = preempt(c, v, pod, results);
        msg = failedMessage(results, pre.post);
        if (pre.cand) {
          const node = pre.cand.node;
          for (const victim of pre.cand.victims) {
            const fresh = c.get('Pod', victim.metadata.namespace, victim.metadata.name);
            if (!fresh) continue;
            const conds = (fresh.status?.conditions ?? []).filter((x: Obj) => x.type !== 'DisruptionTarget');
            const marked = c.putStatus(fresh, { ...fresh.status, conditions: [...conds, { type: 'DisruptionTarget', status: 'True', lastProbeTime: null, lastTransitionTime: iso(c.now), reason: 'PreemptionByScheduler', message: 'default-scheduler: preempting to accommodate a higher priority pod' }] });
            c.event(marked, 'Normal', 'Preempted', `Preempted by pod ${pod.metadata.uid} on node ${node}`, 'default-scheduler');
            c.delete('Pod', victim.metadata.namespace, victim.metadata.name);
          }
          const cur = c.get('Pod', pod.metadata.namespace, pod.metadata.name)!;
          c.putStatus(cur, { ...cur.status, nominatedNodeName: node });
        }
      }
      const cur = c.get('Pod', pod.metadata.namespace, pod.metadata.name)!;
      const cond = (cur.status?.conditions ?? []).find((x: Obj) => x.type === 'PodScheduled');
      if (!cond || cond.message !== msg) {
        c.putStatus(cur, { ...cur.status, phase: 'Pending', conditions: [{ type: 'PodScheduled', status: 'False', reason: 'Unschedulable', message: msg, lastProbeTime: null, lastTransitionTime: iso(c.now) }] });
      }
      const fresh = c.get('Pod', pod.metadata.namespace, pod.metadata.name)!;
      const last = c.eventsFor(fresh).filter((e) => e.reason === 'FailedScheduling').pop();
      // The scheduler retries; an unchanged message is re-reported about once a minute.
      if (!last || last.message !== msg || c.now - Date.parse(last.lastTimestamp) >= 60_000) c.event(fresh, 'Warning', 'FailedScheduling', msg, 'default-scheduler');
      continue;
    }
    // A node nominated by preemption is tried first and taken if it fits.
    let best: string;
    const nom = pod.status?.nominatedNodeName;
    if (nom && fit.some((r) => r.node === nom)) best = nom;
    else {
      const scores = scoreNodes(c, pod, fit.map((r) => r.node));
      const podsOn = (name: string) => v.pods.filter((p) => p.spec.nodeName === name).length;
      // Ties are random in kube-scheduler; here the emptier node, then the first, so runs repeat.
      best = fit.map((r) => r.node).sort((a, b) => scores.get(b)!.total - scores.get(a)!.total || podsOn(a) - podsOn(b))[0];
    }
    if (!volumesPreBound(c, pod, best)) continue;
    // The Binding subresource: nodeName is set by the API server on POST …/binding.
    const status = { ...pod.status, conditions: [{ type: 'PodScheduled', status: 'True', lastProbeTime: null, lastTransitionTime: iso(c.now) }] };
    delete status.nominatedNodeName;
    const bound = c.put({ ...pod, spec: { ...pod.spec, nodeName: best }, status });
    c.event(bound, 'Normal', 'Scheduled', `Successfully assigned ${pod.metadata.namespace}/${pod.metadata.name} to ${best}`, 'default-scheduler');
  }
}
