// The HorizontalPodAutoscaler controller. kube.wasm is built with a trimmed
// kube-controller-manager that leaves the HPA controller out (tools/kube-wasm,
// patch 0003), so this file runs the upstream algorithm in JavaScript
// (pkg/controller/podautoscaler: replica_calculator.go and the behavior
// normalization of horizontal.go) on the same inputs the real controller
// reads: the HPA object, the target's scale subresource, the pods and their
// metrics from metrics.k8s.io. It writes what the real controller writes:
// spec.replicas of the scale subresource, the HPA status with its conditions,
// and SuccessfulRescale events.

import type { Obj } from '../../cozystack-kw/client';
import { cpuMilli } from './model';

export const SYNC_PERIOD_MS = 15_000;
const TOLERANCE = 0.1;
const CPU_INIT_PERIOD_MS = 5 * 60_000;
const DELAY_OF_INITIAL_READINESS_MS = 30_000;

export interface PodMetric {
  /** CPU usage of the pod, millicores. */
  cpu: number;
  /** When the metric was taken and over which window, ms. */
  timestamp: number;
  windowMs: number;
}

export interface ScaleInfo {
  replicas: number;
  selector: string;
}

/** What the controller reads and writes; module.ts binds it to the cluster. */
export interface HpaDeps {
  now(): number;
  listHpas(): Promise<Obj[]>;
  getScale(hpa: Obj): Promise<ScaleInfo | undefined>;
  setScale(hpa: Obj, replicas: number): Promise<void>;
  listPods(namespace: string, selector: string): Promise<Obj[]>;
  podMetrics(namespace: string, selector: string): Promise<Map<string, PodMetric>>;
  writeStatus(hpa: Obj, status: Obj): Promise<void>;
  event(hpa: Obj, reason: string, message: string, type?: 'Normal' | 'Warning'): Promise<void>;
}

interface Recommendation { t: number; replicas: number }
interface ScaleEvent { t: number; change: number }
interface HpaMemory { recs: Recommendation[]; up: ScaleEvent[]; down: ScaleEvent[] }

const ts = (ms: number) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');

function podReadyCondition(pod: Obj): Obj | undefined {
  return (pod.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
}

function cpuRequest(pod: Obj): number | undefined {
  let sum = 0;
  for (const c of pod.spec?.containers ?? []) {
    const r = c.resources?.requests?.cpu;
    if (r === undefined) return undefined;
    sum += cpuMilli(r);
  }
  return sum;
}

export interface CalcResult {
  replicas: number;
  utilization: number;
  rawUsage: number;
  error?: string;
}

/** replica_calculator.go: GetResourceReplicas for a target utilization. */
export function calcReplicas(currentReplicas: number, targetUtilization: number, pods: Obj[], metrics: Map<string, PodMetric>, now: number): CalcResult {
  if (!pods.length) return { replicas: currentReplicas, utilization: 0, rawUsage: 0, error: 'no pods returned by selector while calculating replica count' };
  const ready: string[] = [];
  const unready = new Set<string>();
  const missing = new Set<string>();
  const requests = new Map<string, number>();
  for (const p of pods) {
    const name = p.metadata.name;
    if (p.metadata.deletionTimestamp || p.status?.phase === 'Failed') continue;
    const req = cpuRequest(p);
    if (req === undefined) return { replicas: currentReplicas, utilization: 0, rawUsage: 0, error: `missing request for cpu in container of pod ${name}` };
    requests.set(name, req);
    if (p.status?.phase === 'Pending') { unready.add(name); continue; }
    const m = metrics.get(name);
    if (!m) { missing.add(name); continue; }
    const cond = podReadyCondition(p);
    const start = p.status?.startTime ? Date.parse(p.status.startTime) : now;
    let isUnready: boolean;
    if (start + CPU_INIT_PERIOD_MS > now) {
      const lt = cond?.lastTransitionTime ? Date.parse(cond.lastTransitionTime) : start;
      isUnready = !cond || cond.status === 'False' || m.timestamp < lt + m.windowMs;
    } else {
      const lt = cond?.lastTransitionTime ? Date.parse(cond.lastTransitionTime) : start;
      isUnready = !cond || (cond.status === 'False' && start + DELAY_OF_INITIAL_READINESS_MS > lt);
    }
    if (isUnready) unready.add(name);
    else ready.push(name);
  }
  if (!ready.length) return { replicas: currentReplicas, utilization: 0, rawUsage: 0, error: 'did not receive metrics for targeted pods (pods might be unready)' };
  let usage = 0;
  let request = 0;
  for (const n of ready) {
    usage += metrics.get(n)!.cpu;
    request += requests.get(n)!;
  }
  const utilization = Math.round((usage * 100) / request);
  const ratio = (usage / request) / (targetUtilization / 100);
  const rawUsage = Math.round(usage / ready.length);
  const rebalanceIgnored = unready.size > 0 && ratio > 1;
  if (!rebalanceIgnored && missing.size === 0) {
    if (Math.abs(1 - ratio) <= TOLERANCE) return { replicas: currentReplicas, utilization, rawUsage };
    return { replicas: Math.ceil(ratio * ready.length), utilization, rawUsage };
  }
  // Missing pods count as using their whole request on scale down and nothing on scale up; unready pods count as idle on scale up.
  let u2 = usage;
  let r2 = request;
  for (const n of missing) {
    r2 += requests.get(n)!;
    if (ratio < 1) u2 += requests.get(n)!;
  }
  if (rebalanceIgnored) for (const n of unready) r2 += requests.get(n)!;
  const newRatio = (u2 / r2) / (targetUtilization / 100);
  if (Math.abs(1 - newRatio) <= TOLERANCE || (ratio < 1 && newRatio > 1) || (ratio > 1 && newRatio < 1)) return { replicas: currentReplicas, utilization, rawUsage };
  const counted = ready.length + missing.size + (rebalanceIgnored ? unready.size : 0);
  const replicas = Math.ceil(newRatio * counted);
  if ((newRatio < 1 && replicas > currentReplicas) || (newRatio > 1 && replicas < currentReplicas)) return { replicas: currentReplicas, utilization, rawUsage };
  return { replicas, utilization, rawUsage };
}

interface Policy { type: 'Pods' | 'Percent'; value: number; periodSeconds: number }
interface Rules { stabilizationWindowSeconds: number; selectPolicy: 'Max' | 'Min' | 'Disabled'; policies: Policy[] }

/** The defaults of autoscaling/v2, overlaid with the HPA's spec.behavior. */
export function behaviorRules(hpa: Obj): { up: Rules; down: Rules } {
  const b = hpa.spec?.behavior ?? {};
  const up: Rules = { stabilizationWindowSeconds: 0, selectPolicy: 'Max', policies: [{ type: 'Pods', value: 4, periodSeconds: 15 }, { type: 'Percent', value: 100, periodSeconds: 15 }] };
  const down: Rules = { stabilizationWindowSeconds: 300, selectPolicy: 'Max', policies: [{ type: 'Percent', value: 100, periodSeconds: 15 }] };
  const merge = (d: Rules, s: Obj | undefined): Rules => ({
    stabilizationWindowSeconds: s?.stabilizationWindowSeconds ?? d.stabilizationWindowSeconds,
    selectPolicy: s?.selectPolicy ?? d.selectPolicy,
    policies: s?.policies?.length ? s.policies : d.policies,
  });
  return { up: merge(up, b.scaleUp), down: merge(down, b.scaleDown) };
}

function changeInPeriod(events: ScaleEvent[], periodSeconds: number, now: number): number {
  return events.filter((e) => e.t > now - periodSeconds * 1000).reduce((s, e) => s + e.change, 0);
}

export class HpaController {
  private memory = new Map<string, HpaMemory>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private running = false;

  constructor(private deps: HpaDeps) {}

  start(periodMs = SYNC_PERIOD_MS): void {
    this.timer = setInterval(() => void this.syncAll(), periodMs);
  }
  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async syncAll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (const h of await this.deps.listHpas()) await this.sync(h).catch(() => {});
    } finally {
      this.running = false;
    }
  }

  private mem(hpa: Obj): HpaMemory {
    const key = `${hpa.metadata.namespace}/${hpa.metadata.name}`;
    let m = this.memory.get(key);
    if (!m) this.memory.set(key, (m = { recs: [], up: [], down: [] }));
    return m;
  }

  async sync(hpa: Obj): Promise<void> {
    const now = this.deps.now();
    const ns = hpa.metadata.namespace;
    const ref = hpa.spec?.scaleTargetRef ?? {};
    const minR: number = hpa.spec?.minReplicas ?? 1;
    const maxR: number = hpa.spec?.maxReplicas ?? 1;
    const target = (hpa.spec?.metrics ?? []).find((m: Obj) => m.type === 'Resource' && m.resource?.name === 'cpu' && m.resource?.target?.type === 'Utilization');
    const conds: Obj[] = [];
    const cond = (type: string, status: string, reason: string, message: string) => {
      const prev = (hpa.status?.conditions ?? []).find((c: Obj) => c.type === type);
      conds.push({ type, status, reason, message, lastTransitionTime: prev && prev.status === status ? prev.lastTransitionTime : ts(now) });
    };
    const scale = await this.deps.getScale(hpa);
    if (!scale) {
      cond('AbleToScale', 'False', 'FailedGetScale', `the HPA controller was unable to get the target's current scale: ${ref.kind ?? 'Deployment'}/${ref.name} not found`);
      await this.deps.writeStatus(hpa, { currentReplicas: hpa.status?.currentReplicas ?? 0, desiredReplicas: hpa.status?.desiredReplicas ?? 0, conditions: conds });
      return;
    }
    const current = scale.replicas;
    cond('AbleToScale', 'True', 'SucceededGetScale', 'the HPA controller was able to get the target\'s current scale');
    if (current === 0 && minR > 0) {
      cond('ScalingActive', 'False', 'ScalingDisabled', 'scaling is disabled since the replica count of the target is zero');
      await this.deps.writeStatus(hpa, { currentReplicas: 0, desiredReplicas: 0, conditions: conds });
      return;
    }
    let desired = current;
    let currentMetrics: Obj[] = [];
    let reason = '';
    if (target) {
      const goal: number = target.resource.target.averageUtilization ?? 80;
      const pods = await this.deps.listPods(ns, scale.selector);
      const metrics = await this.deps.podMetrics(ns, scale.selector).catch(() => new Map<string, PodMetric>());
      const r = calcReplicas(current, goal, pods, metrics, now);
      if (r.error) {
        cond('ScalingActive', 'False', 'FailedGetResourceMetric', `the HPA was unable to compute the replica count: failed to get cpu utilization: ${r.error}`);
        await this.deps.event(hpa, 'FailedGetResourceMetric', `failed to get cpu utilization: ${r.error}`, 'Warning');
        await this.deps.writeStatus(hpa, { currentReplicas: current, desiredReplicas: hpa.status?.desiredReplicas ?? current, currentMetrics: hpa.status?.currentMetrics ?? null, conditions: conds });
        return;
      }
      desired = r.replicas;
      currentMetrics = [{ type: 'Resource', resource: { name: 'cpu', current: { averageUtilization: r.utilization, averageValue: `${r.rawUsage}m` } } }];
      reason = `cpu resource utilization (percentage of request) ${desired > current ? 'above' : 'below'} target`;
      cond('ScalingActive', 'True', 'ValidMetricFound', 'the HPA was able to successfully calculate a replica count from cpu resource utilization (percentage of request)');
    }

    // Behavior: stabilization windows, then rate limits of the policies, then min/max.
    const m = this.mem(hpa);
    const rules = behaviorRules(hpa);
    let up = desired;
    let down = desired;
    for (const rec of m.recs) {
      if (rec.t > now - rules.up.stabilizationWindowSeconds * 1000) up = Math.min(up, rec.replicas);
      if (rec.t > now - rules.down.stabilizationWindowSeconds * 1000) down = Math.max(down, rec.replicas);
    }
    m.recs.push({ t: now, replicas: desired });
    const keep = Math.max(rules.up.stabilizationWindowSeconds, rules.down.stabilizationWindowSeconds, 60) * 1000;
    m.recs = m.recs.filter((r) => r.t > now - keep);
    let stabilized = current;
    if (stabilized < up) stabilized = up;
    if (stabilized > down) stabilized = down;
    let limited = stabilized;
    let limitedReason = '';
    if (stabilized > current) {
      let limit = rules.up.selectPolicy === 'Min' ? Infinity : -Infinity;
      for (const p of rules.up.policies) {
        const start = current - changeInPeriod(m.up, p.periodSeconds, now) + changeInPeriod(m.down, p.periodSeconds, now);
        const proposed = p.type === 'Pods' ? start + p.value : Math.ceil(start * (1 + p.value / 100));
        limit = rules.up.selectPolicy === 'Min' ? Math.min(limit, proposed) : Math.max(limit, proposed);
      }
      if (rules.up.selectPolicy === 'Disabled') limit = current;
      if (limited > limit) { limited = limit; limitedReason = 'ScaleUpLimit'; }
    } else if (stabilized < current) {
      let limit = rules.down.selectPolicy === 'Min' ? -Infinity : Infinity;
      for (const p of rules.down.policies) {
        const start = current + changeInPeriod(m.down, p.periodSeconds, now) - changeInPeriod(m.up, p.periodSeconds, now);
        const proposed = p.type === 'Pods' ? start - p.value : Math.floor(start * (1 - p.value / 100));
        limit = rules.down.selectPolicy === 'Min' ? Math.max(limit, proposed) : Math.min(limit, proposed);
      }
      if (rules.down.selectPolicy === 'Disabled') limit = current;
      if (limited < limit) { limited = limit; limitedReason = 'ScaleDownLimit'; }
    }
    if (limited > maxR) { limited = maxR; limitedReason = 'TooManyReplicas'; }
    if (limited < minR) { limited = minR; limitedReason = 'TooFewReplicas'; }
    if (limitedReason === 'TooManyReplicas') cond('ScalingLimited', 'True', 'TooManyReplicas', 'the desired replica count is more than the maximum replica count');
    else if (limitedReason === 'TooFewReplicas') cond('ScalingLimited', 'True', 'TooFewReplicas', 'the desired replica count is less than the minimum replica count');
    else if (limitedReason) cond('ScalingLimited', 'True', limitedReason, 'the desired replica count is limited by the scaling policy');
    else cond('ScalingLimited', 'False', 'DesiredWithinRange', 'the desired count is within the acceptable range');
    if (stabilized === current && desired < current && !limitedReason) {
      const i = conds.findIndex((c) => c.type === 'AbleToScale');
      conds[i] = { ...conds[i], reason: 'ScaleDownStabilized', message: 'recent recommendations were higher than current one, applying the highest recent recommendation' };
    }

    let lastScaleTime = hpa.status?.lastScaleTime;
    if (limited !== current) {
      await this.deps.setScale(hpa, limited);
      if (limited > current) m.up.push({ t: now, change: limited - current });
      else m.down.push({ t: now, change: current - limited });
      m.up = m.up.filter((e) => e.t > now - 600_000);
      m.down = m.down.filter((e) => e.t > now - 600_000);
      lastScaleTime = ts(now);
      const why = limited > current ? (reason || 'Current number of replicas below Spec.MinReplicas') : target ? 'All metrics below target' : 'Current number of replicas above Spec.MaxReplicas';
      await this.deps.event(hpa, 'SuccessfulRescale', `New size: ${limited}; reason: ${why}`);
    }
    await this.deps.writeStatus(hpa, { currentReplicas: current, desiredReplicas: limited, currentMetrics, lastScaleTime, conditions: conds, observedGeneration: hpa.metadata.generation });
  }
}
