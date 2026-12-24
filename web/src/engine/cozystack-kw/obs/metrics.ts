import { registerEmulator, registerFacts, registerState } from '../ext';
import type { Obj } from '../client';
import { podApp, emitFailure } from './logs';
import { onVolumeFull } from '../psql';

export interface MetricPoint { at: number; cpu: number; memory: number; disk: number; /** cnpg_backends_waiting_total of a Postgres primary. */ waiting?: number }
export interface PodMetrics { ns: string; app: string; pod: string; cpuLimit: number; memoryLimit: number; diskCapacity: number; /** Persistent volume claims the pod mounts (a pod without one has no volume chart). */ volumes?: number; points: MetricPoint[]; peak: MetricPoint }
export interface Alert { rule: string; ns: string; app: string; pod: string; state: 'pending' | 'firing' | 'resolved'; since: number; firedAt?: number; resolvedAt?: number }
type AppPeak = { ns: string; app: string; peakCPU: number; peakMemory: number; peakDisk: number; peakWaiting?: number; /** The fullest volume ratio at the last sample. */ currentDisk?: number };
const peaks = new Map<string, AppPeak>();
const starts = new Map<string, number>();
const series = new Map<string, PodMetrics>();
const alerts = new Map<string, Alert>();
const loads = new Map<string, number>();
const waiting = new Map<string, number>();
/** Who looked at which application on the Monitoring tab (obs/panel.ts), for lab goals. */
export const monitoringViews: { app: string; who: string; at: number; picked?: boolean }[] = [];
/** `picked`: the learner chose the application in the list, rather than seeing it among «All applications». */
export function recordMonitoringView(app: string, who: string, at = Date.now(), picked = false): void {
  monitoringViews.push({ app, who, at, ...(picked ? { picked } : {}) });
  if (monitoringViews.length > 200) monitoringViews.splice(0, monitoringViews.length - 200);
}
/** Volumes filled to the brim (a lab's starting state): used bytes by `<ns>/<pod>`; the ratio falls when the claim grows. */
const filled = new Map<string, number>();
export function fillVolume(ns: string, pod: string, usedBytes: number): void { filled.set(`${ns}/${pod}`, usedBytes); }
/** Whether the volume of a pod is full (writes fail with ENOSPC). */
export function volumeFull(ns: string, pod: string): boolean { const m = series.get(`${ns}/${pod}`); return (m?.points.at(-1)?.disk ?? 0) >= 1; }
/** Backends of a Postgres application waiting for a lock (load clients blocked by a LOCK TABLE), by `<ns>/<app>`. */
export function setWaiting(ns: string, app: string, n: number): void { if (n > 0) waiting.set(`${ns}/${app}`, n); else waiting.delete(`${ns}/${app}`); }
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
    if (!a || a.state === 'resolved') { a = { rule, ns: m.ns, app: m.app, pod: m.pod, state: 'pending', firedAt: a?.firedAt, resolvedAt: a?.resolvedAt, since: point.at }; alerts.set(key, a); }
    if (point.at - a.since >= duration && a.state !== 'firing') { a.state = 'firing'; a.firedAt = point.at; }
  } else if (a && a.state !== 'resolved') { a.state = 'resolved'; a.since = point.at; a.resolvedAt = point.at; }
}
/** Alert rules the tenant's own monitoring evaluates for Postgres (Cozystack v1.8.0
 * packages/system/postgres-operator/alerts/cnpg-default-alerts.yaml): BackendsWaiting,
 * `cnpg_backends_waiting_total > 300` for 1m. General Kubernetes rules (CPU throttling,
 * filling volumes) run in the root tenant's monitoring for the platform team, not here.
 * Units match the console's container_cpu_usage_seconds_total rate (cores),
 * container_memory_working_set_bytes and kubelet_volume_stats_used_bytes. */
export function samplePods(pods: Obj[], now = Date.now(), claims?: Obj[]): void {
  // A terminal's final boundary sample may follow a slightly late timer tick.
  now = Math.max(now, ...[...series.values()].map((m) => m.points.at(-1)?.at ?? 0));
  const alive = new Set<string>();
  for (const p of pods) {
    const ns = p.metadata.namespace, pod = p.metadata.name, app = podApp(p), key = `${ns}/${pod}`;
    // A Job's pods (initdb, join, preflight, collation-repair, etcd-defrag, bootstrap-token) are not an application's workload:
    // the dashboards of the tenant and the console's Metrics tab chart an application's own instances.
    if ((p.metadata.ownerReferences ?? []).some((o: Obj) => o.kind === 'Job') || p.metadata.labels?.['batch.kubernetes.io/job-name'] || p.metadata.labels?.['job-name']) continue;
    alive.add(key);
    if (p.status?.phase === 'Succeeded' || p.status?.phase === 'Failed') { series.delete(key); continue; }
    if (p.status?.phase !== 'Running') continue;
    const cpuLimit = (p.spec?.containers ?? []).reduce((n: number, c: Obj) => n + quantity(c.resources?.limits?.cpu, 1), 0) || 1;
    const memoryLimit = (p.spec?.containers ?? []).reduce((n: number, c: Obj) => n + quantity(c.resources?.limits?.memory, 256 * 1024 ** 2), 0) || 256 * 1024 ** 2;
    const claimNames = (p.spec?.volumes ?? []).map((v: Obj) => v.persistentVolumeClaim?.claimName).filter(Boolean);
    const diskCapacity = claims ? claims.filter((c) => c.metadata.namespace === ns && claimNames.includes(c.metadata.name)).reduce((sum, c) => sum + quantity(c.status?.capacity?.storage ?? c.spec?.resources?.requests?.storage, 1024 ** 3), 0) || 1024 ** 3 : series.get(key)?.diskCapacity ?? 1024 ** 3;
    const loadUntil = loads.get(`${ns}/${app}`) ?? 0;
    const loaded = loadUntil >= now;
    let m = series.get(key);
    if (!m) { m = { ns, app, pod, cpuLimit, memoryLimit, diskCapacity, points: [], peak: { at: now, cpu: 0, memory: 0, disk: 0 } }; series.set(key, m); }
    m.cpuLimit = cpuLimit; m.memoryLimit = memoryLimit; m.diskCapacity = diskCapacity; m.volumes = claimNames.length;
    const prev = m.points.at(-1);
    const elapsed = Math.max(0, now - (prev?.at ?? now)) / 5000;
    const activeElapsed = Math.max(0, Math.min(now, loadUntil) - Math.max(prev?.at ?? now, starts.get(`${ns}/${app}`) ?? now)) / 5000;
    const idleElapsed = Math.max(0, elapsed - activeElapsed);
    const blend = (target: number, old: number) => loaded ? target : old + (target - old) * (1 - Math.pow(.65, idleElapsed));
    const primary = !p.metadata.labels?.['cnpg.io/instanceRole'] || p.metadata.labels['cnpg.io/instanceRole'] === 'primary';
    const isPostgres = !!p.metadata.labels?.['cnpg.io/cluster'];
    const point: MetricPoint = { at: now, cpu: blend(cpuLimit * (loaded ? .95 : .03), prev?.cpu ?? cpuLimit * .03), memory: blend(memoryLimit * (loaded ? .75 : .18), prev?.memory ?? memoryLimit * .18), disk: filled.has(key) ? Math.min(1, filled.get(key)! / diskCapacity) : Math.max(.1, Math.min(1, (prev?.disk ?? .1) + .008 * activeElapsed - .003 * idleElapsed)), ...(isPostgres && primary ? { waiting: waiting.get(`${ns}/${app}`) ?? 0 } : {}) };
    m.points.push(point); if (m.points.length > 180) m.points.shift();
    m.peak = { at: now, cpu: Math.max(m.peak.cpu, point.cpu), memory: Math.max(m.peak.memory, point.memory), disk: Math.max(m.peak.disk, point.disk) };
    if (isPostgres) evaluate(m, point, 'BackendsWaiting', (point.waiting ?? 0) > 300, 60000);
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
    total.peakCPU += point.cpu; total.peakMemory += point.memory; total.peakDisk = Math.max(total.peakDisk, point.disk); total.peakWaiting = Math.max(total.peakWaiting ?? 0, point.waiting ?? 0);
    current.set(key, total);
  }
  for (const [key, total] of current) {
    const old = peaks.get(key);
    peaks.set(key, { ...total, currentDisk: total.peakDisk, peakCPU: Math.max(old?.peakCPU ?? 0, total.peakCPU), peakMemory: Math.max(old?.peakMemory ?? 0, total.peakMemory), peakDisk: Math.max(old?.peakDisk ?? 0, total.peakDisk), peakWaiting: Math.max(old?.peakWaiting ?? 0, total.peakWaiting ?? 0) });
  }
  for (const k of series.keys()) if (!alive.has(k)) series.delete(k);
  for (const a of alerts.values()) if (!alive.has(`${a.ns}/${a.pod}`) && a.state !== 'resolved') { a.state = 'resolved'; a.since = now; a.resolvedAt = now; }
  // Retain the interval for boundary evaluation; the next load overwrites it.
  // Records are bounded by the apps retained in the lab's peak history.
}
export function metricFacts() { return [...peaks.values()].map((p) => ({ ...p })); }
registerState('metrics', {
  async save() { return { series: [...series], alerts: [...alerts], loads: [...loads], peaks: [...peaks], starts: [...starts], waiting: [...waiting], views: [...monitoringViews], filled: [...filled] }; },
  async load(data) { const d = (data ?? {}) as { series: [string, PodMetrics][]; alerts: [string, Alert][]; loads: [string, number][]; peaks?: [string, AppPeak][]; starts?: [string, number][]; waiting?: [string, number][]; views?: typeof monitoringViews; filled?: [string, number][] }; filled.clear(); for (const [k, v] of d.filled ?? []) filled.set(k, v); series.clear(); alerts.clear(); loads.clear(); peaks.clear(); starts.clear(); waiting.clear(); for (const [k, v] of d.waiting ?? []) waiting.set(k, v); monitoringViews.splice(0, monitoringViews.length, ...(d.views ?? [])); for (const [k, v] of d.peaks ?? []) peaks.set(k, v); for (const [k, v] of d.starts ?? []) starts.set(k, v); for (const [k, v] of d.series ?? []) series.set(k, v); for (const [k, v] of d.alerts ?? []) alerts.set(k, v); for (const [k, v] of d.loads ?? []) loads.set(k, v); },
});
// psql refuses writes of a cluster whose instance volume is full (cluster key `<ns>/postgres-<name>`).
onVolumeFull((cluster) => { const [ns, app] = cluster.split('/'); return [...series.values()].some((m) => m.ns === ns && m.app === app && (m.points.at(-1)?.disk ?? 0) >= 1); });
registerFacts('metrics', async () => ({ metrics: metricFacts() }));
registerFacts('alerts', async () => ({ alerts: alertFacts(), monitoring: monitoringViews.map((v) => ({ ...v })) }));
registerEmulator('metrics', ({ client, log, stepMs }) => {
  let busy = false;
  const tick = async () => { if (busy) return; busy = true; try { const [pods, pvcs] = await Promise.all([client.get('/api/v1/pods'), client.get('/api/v1/persistentvolumeclaims')]); samplePods(pods.items ?? [], Date.now(), pvcs.items ?? []); } catch (e) { log(`metrics: ${e}`); } finally { busy = false; } };
  const timer = setInterval(() => void tick(), stepMs ?? 5000); void tick();
  return { name: 'metrics', stop: () => clearInterval(timer) };
});
