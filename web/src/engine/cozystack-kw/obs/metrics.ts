import { registerEmulator, registerFacts, registerState } from '../ext';
import type { Obj } from '../client';
import { podApp, emitFailure } from './logs';

export interface MetricPoint { at: number; cpu: number; memory: number; disk: number }
export interface PodMetrics { ns: string; app: string; pod: string; cpuLimit: number; memoryLimit: number; diskCapacity: number; points: MetricPoint[]; peak: MetricPoint }
export interface Alert { rule: string; ns: string; app: string; pod: string; state: 'pending' | 'firing' | 'resolved'; since: number; firedAt?: number; resolvedAt?: number }
type AppPeak = { ns: string; app: string; peakCPU: number; peakMemory: number; peakDisk: number };
const peaks = new Map<string, AppPeak>();
const starts = new Map<string, number>();
const series = new Map<string, PodMetrics>();
const alerts = new Map<string, Alert>();
const loads = new Map<string, number>();
export function metricSeries(): PodMetrics[] { return [...series.values()]; }
export function alertFacts(): Alert[] { return [...alerts.values()].map((x) => ({ ...x })); }
export function raiseLoad(ns: string, app: string, durationMs: number, now = Date.now()): void { loads.set(`${ns}/${app}`, now + durationMs); starts.set(`${ns}/${app}`, now); }
export function quantity(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  const m = /^(\d+(?:\.\d+)?)(m|Ki|Mi|Gi|Ti)?$/.exec(String(value));
  const scales: Record<string, number> = { m: .001, Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4 };
  return m ? Number(m[1]) * (scales[m[2]] ?? 1) : fallback;
}
function evaluate(m: PodMetrics, point: MetricPoint, rule: string, high: boolean, duration: number): void {
  const key = `${m.ns}/${m.pod}/${rule}`;
  let a = alerts.get(key);
  if (high) {
    if (!a || a.state === 'resolved') { a = { rule, ns: m.ns, app: m.app, pod: m.pod, state: 'pending', firedAt: a?.firedAt, resolvedAt: a?.resolvedAt, since: rule === 'CPUHigh' ? starts.get(`${m.ns}/${m.app}`) ?? point.at : point.at }; alerts.set(key, a); }
    if (point.at - a.since >= duration && a.state !== 'firing') { a.state = 'firing'; a.firedAt = point.at; }
  } else if (a && a.state !== 'resolved') { a.state = 'resolved'; a.since = point.at; a.resolvedAt = point.at; }
}
/** Lab rules: CPU >80% of its limit for 60 seconds; PVC usage >90%. Units
 * match the console's container_cpu_usage_seconds_total rate (cores),
 * container_memory_working_set_bytes and kubelet_volume_stats_used_bytes. */
export function samplePods(pods: Obj[], now = Date.now(), claims?: Obj[]): void {
  // A terminal's final boundary sample may follow a slightly late timer tick.
  now = Math.max(now, ...[...series.values()].map((m) => m.points.at(-1)?.at ?? 0));
  const alive = new Set<string>();
  for (const p of pods) {
    const ns = p.metadata.namespace, pod = p.metadata.name, app = podApp(p), key = `${ns}/${pod}`;
    alive.add(key);
    if (p.status?.phase !== 'Running') continue;
    const cpuLimit = (p.spec?.containers ?? []).reduce((n: number, c: Obj) => n + quantity(c.resources?.limits?.cpu, 1), 0) || 1;
    const memoryLimit = (p.spec?.containers ?? []).reduce((n: number, c: Obj) => n + quantity(c.resources?.limits?.memory, 256 * 1024 ** 2), 0) || 256 * 1024 ** 2;
    const claimNames = (p.spec?.volumes ?? []).map((v: Obj) => v.persistentVolumeClaim?.claimName).filter(Boolean);
    const diskCapacity = claims ? claims.filter((c) => c.metadata.namespace === ns && claimNames.includes(c.metadata.name)).reduce((sum, c) => sum + quantity(c.status?.capacity?.storage ?? c.spec?.resources?.requests?.storage, 1024 ** 3), 0) || 1024 ** 3 : series.get(key)?.diskCapacity ?? 1024 ** 3;
    const loadUntil = loads.get(`${ns}/${app}`) ?? 0;
    const loaded = loadUntil >= now;
    let m = series.get(key);
    if (!m) { m = { ns, app, pod, cpuLimit, memoryLimit, diskCapacity, points: [], peak: { at: now, cpu: 0, memory: 0, disk: 0 } }; series.set(key, m); }
    m.cpuLimit = cpuLimit; m.memoryLimit = memoryLimit; m.diskCapacity = diskCapacity;
    const prev = m.points.at(-1);
    const elapsed = Math.max(0, now - (prev?.at ?? now)) / 5000;
    const activeElapsed = Math.max(0, Math.min(now, loadUntil) - Math.max(prev?.at ?? now, starts.get(`${ns}/${app}`) ?? now)) / 5000;
    const idleElapsed = Math.max(0, elapsed - activeElapsed);
    const blend = (target: number, old: number) => loaded ? target : old + (target - old) * (1 - Math.pow(.65, idleElapsed));
    const point = { at: now, cpu: blend(cpuLimit * (loaded ? .95 : .03), prev?.cpu ?? cpuLimit * .03), memory: blend(memoryLimit * (loaded ? .75 : .18), prev?.memory ?? memoryLimit * .18), disk: Math.max(.1, Math.min(1, (prev?.disk ?? .1) + .008 * activeElapsed - .003 * idleElapsed)) };
    m.points.push(point); if (m.points.length > 180) m.points.shift();
    m.peak = { at: now, cpu: Math.max(m.peak.cpu, point.cpu), memory: Math.max(m.peak.memory, point.memory), disk: Math.max(m.peak.disk, point.disk) };
    evaluate(m, point, 'CPUHigh', point.cpu > cpuLimit * .8, 60000);
    evaluate(m, point, 'PVCNearlyFull', claimNames.length > 0 && point.disk > .9, 0);
    if (point.disk >= 1 && (prev?.disk ?? 0) < 1) emitFailure(ns, pod, app.split('-')[0], 'disk');
  }
  // Application CPU/memory are the sum of simultaneous pod samples, not
  // the sum of unrelated historical pod peaks. Disk is the fullest volume ratio.
  const current = new Map<string, AppPeak>();
  for (const m of series.values()) {
    const point = m.points.at(-1);
    if (!alive.has(`${m.ns}/${m.pod}`) || point?.at !== now) continue;
    const key = `${m.ns}/${m.app}`;
    const total = current.get(key) ?? { ns: m.ns, app: m.app, peakCPU: 0, peakMemory: 0, peakDisk: 0 };
    total.peakCPU += point.cpu; total.peakMemory += point.memory; total.peakDisk = Math.max(total.peakDisk, point.disk);
    current.set(key, total);
  }
  for (const [key, total] of current) {
    const old = peaks.get(key);
    peaks.set(key, { ...total, peakCPU: Math.max(old?.peakCPU ?? 0, total.peakCPU), peakMemory: Math.max(old?.peakMemory ?? 0, total.peakMemory), peakDisk: Math.max(old?.peakDisk ?? 0, total.peakDisk) });
  }
  for (const k of series.keys()) if (!alive.has(k)) series.delete(k);
  for (const a of alerts.values()) if (!alive.has(`${a.ns}/${a.pod}`) && a.state !== 'resolved') { a.state = 'resolved'; a.since = now; a.resolvedAt = now; }
  // Retain the interval for boundary evaluation; the next load overwrites it.
  // Records are bounded by the apps retained in the lab's peak history.
}
export function metricFacts() { return [...peaks.values()].map((p) => ({ ...p })); }
registerState('metrics', {
  async save() { return { series: [...series], alerts: [...alerts], loads: [...loads], peaks: [...peaks], starts: [...starts] }; },
  async load(data) { const d = (data ?? {}) as { series: [string, PodMetrics][]; alerts: [string, Alert][]; loads: [string, number][]; peaks?: [string, AppPeak][]; starts?: [string, number][] }; series.clear(); alerts.clear(); loads.clear(); peaks.clear(); starts.clear(); for (const [k, v] of d.peaks ?? []) peaks.set(k, v); for (const [k, v] of d.starts ?? []) starts.set(k, v); for (const [k, v] of d.series ?? []) series.set(k, v); for (const [k, v] of d.alerts ?? []) alerts.set(k, v); for (const [k, v] of d.loads ?? []) loads.set(k, v); },
});
registerFacts('metrics', async () => ({ metrics: metricFacts() }));
registerFacts('alerts', async () => ({ alerts: alertFacts() }));
registerEmulator('metrics', ({ client, log, stepMs }) => {
  let busy = false;
  const tick = async () => { if (busy) return; busy = true; try { const [pods, pvcs] = await Promise.all([client.get('/api/v1/pods'), client.get('/api/v1/persistentvolumeclaims')]); samplePods(pods.items ?? [], Date.now(), pvcs.items ?? []); } catch (e) { log(`metrics: ${e}`); } finally { busy = false; } };
  const timer = setInterval(() => void tick(), stepMs ?? 5000); void tick();
  return { name: 'metrics', stop: () => clearInterval(timer) };
});
