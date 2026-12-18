import { describe, expect, it, beforeEach, vi } from 'vitest';
import { appendLog, readLogs, applicationLog, emitActivity } from '../src/engine/cozystack-kw/obs/logs';
import { samplePods, raiseLoad, metricSeries, alertFacts, metricFacts, setWaiting, fillVolume, volumeFull, recordMonitoringView, monitoringViews } from '../src/engine/cozystack-kw/obs/metrics';
import { observabilityResponse } from '../src/engine/cozystack-kw/obs/proxy';
import { extensionCommand, stateParts } from '../src/engine/cozystack-kw/ext';
import { DEADLOCK_TIMEOUT, LoadClients, logSettings, postgresLoadBatch } from '../src/engine/cozystack-kw/obs/load';
import { setRoute, removeRoute } from '../src/engine/cozystack-kw/net/routes';
import '../src/engine/cozystack-kw/obs/access';
import { networkRequests, requestHttp } from '../src/engine/cozystack-kw/net/curl';
import { Kube } from '../src/engine/cozystack-kw/client';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
const pod = { metadata: { name: 'postgres-orders-1', namespace: 'tenant-academy', labels: { 'cnpg.io/cluster': 'postgres-orders' } }, spec: { containers: [{ resources: { limits: { cpu: '500m', memory: '256Mi' } } }] }, status: { phase: 'Running' } };
const admin = { id: 'platform-admin', user: 'admin', groups: ['system:masters'] };
const tab = { client: new Kube(async () => Response.json({ items: [pod], status: { allowed: false } })) } as unknown as CozystackTab;
beforeEach(async () => { await stateParts().get('logs')!.load({ buffers: [], opened: [] }); await stateParts().get('metrics')!.load({ series: [], alerts: [], loads: [] }); });
describe('E2 bounded logs and console proxy contract (Cozystack 1.8 proxy.ts)', () => {
  it('keeps PostgreSQL severity separate from the native message in CNPG records', () => {
    const line = JSON.parse(applicationLog('postgres', 'postgres-orders-1', 'FATAL: password authentication failed for user "web"'));
    expect(line.record.error_severity).toBe('FATAL');
    expect(line.record.message).toBe('password authentication failed for user "web"');
  });
  it('keeps a per-pod ring and restores structured state', async () => {
    for (let i = 0; i < 4100; i++) appendLog('tenant-academy', 'postgres-orders-1', 'postgres', `line ${i}`);
    expect(readLogs('tenant-academy')).toHaveLength(4096);
    expect(readLogs('tenant-academy')[0].line).toBe('line 4');
    const state = await stateParts().get('logs')!.save();
    await stateParts().get('logs')!.load(state);
    expect(readLogs('tenant-academy').at(-1)?.line).toBe('line 4099');
    expect(readLogs('tenant-other')).toEqual([]);
  });
  it('returns NDJSON to the real namespace and application log views', async () => {
    const line = applicationLog('postgres', 'postgres-orders-1', 'database system is ready to accept connections');
    appendLog('tenant-academy', 'postgres-orders-1', 'postgres', line);
    appendLog('tenant-academy', 'redis-cache-0', 'redis', 'Ready to accept connections');
    const ns = await observabilityResponse(tab, admin, '/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/query?query=*');
    expect((await ns!.text()).trim().split('\n')).toHaveLength(2);
    const app = await observabilityResponse(tab, admin, '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses/orders/log/select/logsql/query?query=*');
    const rows = (await app!.text()).trim().split('\n').map((s) => JSON.parse(s));
    expect(rows).toHaveLength(1); expect(rows[0]._msg).toBe(line);
    expect(JSON.parse(line).record.message).toBe('database system is ready to accept connections');
  });
  it('uses the pinned program timestamp formats and console stream filters', async () => {
    const at = new Date('2026-12-09T21:50:45.263Z');
    expect(applicationLog('sentinel', 'sentinel-0', 'Sentinel new configuration saved on disk', at)).toBe('1:X 09 Dec 2026 21:50:45.263 * Sentinel new configuration saved on disk');
    expect(applicationLog('clickhouse', 'chi-0', 'Ready for connections.', at)).toBe('2026.12.09 21:50:45.263000 [ 1 ] {} <Information> Application: Ready for connections.');
    appendLog('tenant-academy', 'postgres-orders-1', 'postgres', 'checkpoint starting: time');
    appendLog('tenant-academy', 'redis-cache-0', 'redis', 'Ready');
    const query = encodeURIComponent('{kubernetes_pod_name="postgres-orders-1",kubernetes_container_name="postgres"} (checkpoint)');
    const r = await observabilityResponse(tab, admin, `/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/query?query=${query}`);
    expect((await r!.text()).trim().split('\n')).toHaveLength(1);
  });
  it('generates source-shaped activity for each C1 server and filters severity', async () => {
    for (const kind of ['postgres', 'redis', 'sentinel', 'kafka', 'rabbitmq', 'mariadb', 'clickhouse', 'seaweedfs']) emitActivity('tenant-academy', `${kind}-app-0`, kind, kind);
    expect(readLogs('tenant-academy')).toHaveLength(8);
    expect(readLogs('tenant-academy', 'kafka-app-0')[0].line).toContain('DEBUG [kafka-scheduler-0] UnifiedLog:2262 - Flushing log up to offset');
    expect(readLogs('tenant-academy', 'clickhouse-app-0')[0].line).toContain('<Debug> executeQuery: (internal) SELECT 1');
    appendLog('tenant-academy', 'postgres-orders-1', 'postgres', applicationLog('postgres', 'postgres-orders-1', 'FATAL: password authentication failed for user "app"'));
    for (const query of ['level:error', 'error_severity:FATAL']) {
      const r = await observabilityResponse(tab, admin, `/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/query?query=${encodeURIComponent(query)}`);
      const lines = (await r!.text()).trim().split('\n');
      expect(lines).toHaveLength(1); expect(lines[0]).toContain('password authentication failed');
    }
  });
  it('denies a tenant without the source-defined logs authorization', async () => {
    const r = await observabilityResponse(tab, { id: 'other', user: 'other', groups: [] }, '/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/query');
    expect(r!.status).toBe(403);
  });
  it('writes ingress access lines for successful curl requests', async () => {
    setRoute({ id: 'access-test', ip: '10.0.0.11', port: 80, http: async () => ({ status: 200, body: 'ok', from: 'pod tenant-academy/web-0', ingress: { ns: 'tenant-academy', pod: 'academy-ingress-controller-0' } }) });
    try {
      await requestHttp('http://10.0.0.11/hello');
      const line = readLogs('tenant-academy', 'academy-ingress-controller-0')[0].line;
      expect(line).toContain('"GET /hello HTTP/1.1" 200 2');
      expect(line).toMatch(/\[\d{2}\/[A-Z][a-z]{2}\/\d{4}:/);
    } finally { removeRoute('access-test'); }
  });
  it('streams newly appended lines and cleans up on cancellation', async () => {
    const abort = new AbortController();
    const response = await observabilityResponse(tab, admin, '/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/tail?query=*', abort.signal);
    const reader = response!.body!.getReader();
    appendLog('tenant-academy', 'postgres-orders-1', 'postgres', 'next');
    expect(new TextDecoder().decode((await reader.read()).value)).toContain('next');
    await reader.cancel();
    expect(() => abort.abort()).not.toThrow();
    appendLog('tenant-academy', 'postgres-orders-1', 'postgres', 'after cancel');
  });
});
describe('E2 load and alerts', () => {
  it('aggregates simultaneous pod CPU and memory into application peaks', () => {
    const replica = structuredClone(pod);
    replica.metadata.name = 'postgres-orders-2';
    raiseLoad('tenant-academy', 'postgres-orders', 60000, 1000);
    samplePods([pod, replica], 1000);
    expect(metricFacts()[0].peakCPU).toBe(.95);
    expect(metricFacts()[0].peakMemory).toBe(metricSeries()[0].points[0].memory * 2);
    samplePods([replica], 70000);
    expect(metricFacts()[0].peakCPU).toBe(.95);
  });
  it('raises CPU under load and lowers it after, without inventing alert rules', () => {
    samplePods([pod], 1000);
    const idle = metricSeries()[0].points[0];
    raiseLoad('tenant-academy', 'postgres-orders', 65000, 1000);
    samplePods([pod], 1000);
    samplePods([pod], 61000);
    expect(metricSeries()[0].points.at(-1)!.cpu).toBeGreaterThan(idle.cpu);
    samplePods([pod], 71000);
    expect(metricSeries()[0].peak.cpu).toBe(.475);
    // CPU throttling and filling volumes are rules of the root tenant's monitoring, not of the tenant's Alerta.
    expect(alertFacts()).toEqual([]);
    samplePods([], 72000);
    expect(metricFacts()[0].peakCPU).toBe(.475);
  });
  it('fires the CloudNativePG rule BackendsWaiting after a minute above 300 waiting backends and resolves when they drain', () => {
    const primary = { ...pod, metadata: { ...pod.metadata, labels: { 'cnpg.io/cluster': 'postgres-orders', 'cnpg.io/instanceRole': 'primary' } } };
    const replica = { ...pod, metadata: { ...pod.metadata, name: 'postgres-orders-2', labels: { 'cnpg.io/cluster': 'postgres-orders', 'cnpg.io/instanceRole': 'replica' } } };
    setWaiting('tenant-academy', 'postgres-orders', 400);
    samplePods([primary, replica], 1000);
    expect(alertFacts()).toMatchObject([{ rule: 'BackendsWaiting', pod: 'postgres-orders-1', state: 'pending' }]);
    samplePods([primary, replica], 61000);
    expect(alertFacts()[0]).toMatchObject({ state: 'firing', firedAt: 61000 });
    expect(metricFacts()[0].peakWaiting).toBe(400);
    setWaiting('tenant-academy', 'postgres-orders', 0);
    samplePods([primary, replica], 66000);
    expect(alertFacts()[0]).toMatchObject({ state: 'resolved', firedAt: 61000 });
    setWaiting('tenant-academy', 'postgres-orders', 200);
    samplePods([primary, replica], 70000);
    expect(alertFacts()[0].state).toBe('resolved');
    setWaiting('tenant-academy', 'postgres-orders', 0);
  });
  it('keeps a filled volume full until its claim grows', () => {
    const claim = (size: string) => [{ metadata: { name: 'data', namespace: 'tenant-academy' }, spec: { resources: { requests: { storage: size } } }, status: { capacity: { storage: size } } }];
    const withVolume = { ...pod, spec: { ...pod.spec, volumes: [{ persistentVolumeClaim: { claimName: 'data' } }] } };
    fillVolume('tenant-academy', 'postgres-orders-1', 1024 ** 3);
    samplePods([withVolume], 1000, claim('1Gi'));
    expect(volumeFull('tenant-academy', 'postgres-orders-1')).toBe(true);
    expect(readLogs('tenant-academy', 'postgres-orders-1').some((l) => l.line.includes('No space left on device'))).toBe(true);
    samplePods([withVolume], 6000, claim('2Gi'));
    expect(volumeFull('tenant-academy', 'postgres-orders-1')).toBe(false);
    expect(metricSeries()[0].points.at(-1)!.disk).toBe(.5);
  });
  it('records which application the learner looked at on the Monitoring tab', () => {
    recordMonitoringView('tenant-academy/postgres-orders', 'academy-admin', 5);
    expect(monitoringViews.at(-1)).toEqual({ app: 'tenant-academy/postgres-orders', who: 'academy-admin', at: 5 });
  });
  it('returns Prometheus matrices with CPU in cores, scoped to application pods', async () => {
    samplePods([pod], 1000);
    const r = await observabilityResponse(tab, admin, '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses/orders/metrics/api/v1/query_range?query=container_cpu_usage_seconds_total&start=0&end=2');
    const data = await r!.json();
    expect(data.data.resultType).toBe('matrix');
    expect(data.data.result[0].values).toEqual([[1, '.015'.replace(/^\./, '0.')]]);
  });
  it('does not acknowledge SQL while the primary is unavailable and resumes after promotion', async () => {
    let ready = false, primary = 'postgres-orders-1';
    const client = new Kube(async (path) => Response.json(path.includes('/clusters/') ? { status: { currentPrimary: primary } } : { metadata: { name: primary }, status: { conditions: [{ type: 'Ready', status: ready ? 'True' : 'False' }] } }));
    const write = vi.fn(async () => {});
    expect(await postgresLoadBatch(client, 'tenant-academy', 'postgres-orders', write)).toBe(false);
    expect(write).not.toHaveBeenCalled();
    ready = true; primary = 'postgres-orders-2';
    expect(await postgresLoadBatch(client, 'tenant-academy', 'postgres-orders', write)).toBe(true);
    expect(write).toHaveBeenCalledOnce();
    expect(readLogs('tenant-academy', primary)[0].line).toContain('INSERT INTO load_requests');
  });
  it('runs HTTP load for its duration and records each real request', async () => {
    vi.useFakeTimers();
    setRoute({ id: 'load-test', ip: '10.0.0.10', port: 80, http: async () => ({ status: 200, body: 'ok', from: 'pod tenant-academy/web-abc-def' }) });
    const start = networkRequests.length;
    try {
      const result = extensionCommand('load')!.run({ tab, identity: () => admin } as never, ['http', 'http://10.0.0.10', '--for', '2s'], { out() {}, err() {}, signal: new AbortController().signal } as never, {});
      await vi.advanceTimersByTimeAsync(2000);
      expect(await result).toBe(0);
      expect(networkRequests.length - start).toBeGreaterThanOrEqual(3);
    } finally { removeRoute('load-test'); vi.useRealTimers(); }
  });
  it('registers load and rejects invalid durations without mutation', async () => {
    let error = '';
    const command = extensionCommand('load')!;
    const code = await command.run({} as never, ['postgres', 'orders', '--for', 'forever'], { err: (s: string) => { error += s; } } as never, {});
    expect(code).toBe(2); expect(error).toMatch(/Usage|Использование/); expect(metricSeries()).toEqual([]);
  });
  it('refuses more clients than max_connections and runs in the background with &', async () => {
    const command = extensionCommand('load')!;
    let maxConnections: string | undefined;
    const client = new Kube(async (path) => Response.json(
      path.includes('/clusters/postgres-orders') ? { status: { currentPrimary: 'postgres-orders-1' } }
        : path.includes('/helmreleases/postgres-orders') ? { spec: { values: { postgresql: { parameters: maxConnections ? { max_connections: maxConnections } : {} } } } }
          : path.endsWith('/pods/postgres-orders-1') ? { metadata: { name: 'postgres-orders-1' }, status: { conditions: [{ type: 'Ready', status: 'False' }] } }
            : { items: [] }));
    const ctx = { tab: { client }, identity: () => ({ id: 'academy-admin', user: 'erin@example.org', groups: ['tenant-academy-admin'] }), allowed: async () => true } as never;
    let out = '';
    const io = { out: (x: string) => { out += x; }, err: (x: string) => { out += x; }, signal: new AbortController().signal } as never;
    expect(await command.run(ctx, ['postgres', 'orders', '--clients', '400', '--for', '60s'], io, {})).toBe(1);
    expect(out).toContain('sorry, too many clients already (max_connections = 100)');
    // With max_connections raised the check passes; the primary is not Ready here, so the load stops at once.
    maxConnections = '500'; out = '';
    expect(await command.run(ctx, ['postgres', 'orders', '--clients', '400', '--for', '60s', '&'], io, {})).toBe(1);
    expect(out).toMatch(/Postgres is unavailable|Postgres недоступен/);
  });
});

describe('C1 load-alert: the clients of a load, their log lines and the Monitoring tab', () => {
  it('gives every client its own backend, at most ten statements a second, and logs a waiting statement once, when it was sent', () => {
    const pool = new LoadClients(400, 0);
    expect(pool.interval).toBe(40_000);
    const first = pool.round(1000, false);
    expect(first.logged.length).toBeGreaterThanOrEqual(10);
    expect(first.logged.length).toBeLessThanOrEqual(11);
    expect(new Set(first.logged.map((l) => l.pid)).size).toBe(first.logged.length);
    expect(first.rows).toBe(first.logged.length);
    // The lock: each client's next statement is logged as it is sent and then waits; nothing more from it.
    let logged = 0;
    for (let t = 2000; t <= 60_000; t += 1000) { const r = pool.round(t, true); expect(r.rows).toBe(0); logged += r.logged.length; }
    expect(pool.waiting.size).toBe(400);
    expect(logged).toBe(400);
    // COMMIT: every waiting statement completes, and the clients go on.
    const after = pool.round(61_000, false);
    expect(after.rows).toBe(400 + after.logged.length);
    expect(pool.waiting.size).toBe(0);
  });
  it('reports a lock wait as PostgreSQL 18 does with log_lock_waits: after deadlock_timeout, then when acquired', () => {
    const pool = new LoadClients(10, 0);
    pool.round(500, false);
    const first = pool.round(1000, true);
    expect(first.waits).toEqual([]);
    const later = pool.round(3000, true);
    const waiting = later.waits.filter((w) => w.kind === 'waiting');
    expect(waiting.length).toBeGreaterThan(0);
    for (const w of waiting) expect(w.ms).toBe(DEADLOCK_TIMEOUT);
    expect(pool.queue().length).toBe(pool.waiting.size);
    const commit = pool.round(9000, false);
    const acquired = commit.waits.filter((w) => w.kind === 'acquired');
    expect(acquired.map((w) => w.pid).sort()).toEqual(waiting.map((w) => w.pid).sort());
    for (const w of acquired) expect(w.ms).toBeGreaterThan(DEADLOCK_TIMEOUT);
  });
  it('logs statements only under log_statement = mod or all, and lock waits only under log_lock_waits (both off in PostgreSQL 18)', async () => {
    expect(logSettings(undefined)).toEqual({ statements: false, lockWaits: false });
    expect(logSettings({ log_statement: 'mod', log_lock_waits: 'on' })).toEqual({ statements: true, lockWaits: true });
    const client = new Kube(async (path) => Response.json(path.includes('/clusters/') ? { status: { currentPrimary: 'postgres-locks-1' } } : { metadata: { name: 'postgres-locks-1' }, status: { conditions: [{ type: 'Ready', status: 'True' }] } }));
    const at = new Date(5000);
    await postgresLoadBatch(client, 'tenant-academy', 'postgres-locks', async () => {}, () => [{ pid: 4101, at }], logSettings({}), () => [{ pid: 4101, at, ms: 1000, kind: 'waiting' }]);
    expect(readLogs('tenant-academy', 'postgres-locks-1')).toEqual([]);
    await postgresLoadBatch(client, 'tenant-academy', 'postgres-locks', async () => {}, () => [{ pid: 4101, at }], { ...logSettings({ log_lock_waits: 'on' }), holder: 2001, relation: 'relation 16390 of database 16384', queue: () => [4101, 4102] }, () => [{ pid: 4101, at, ms: 1000, kind: 'waiting' }]);
    const records = readLogs('tenant-academy', 'postgres-locks-1').map((l) => JSON.parse(l.line).record);
    expect(records).toHaveLength(1);
    expect(records[0].message).toMatch(/^process 4101 still waiting for RowExclusiveLock on relation 16390 of database 16384 after 1000\.\d{3} ms$/);
    expect(records[0].detail).toBe('Process holding the lock: 2001. Wait queue: 4101, 4102.');
    expect(records[0].query).toBe('INSERT INTO load_requests VALUES (now());');
    expect(records[0].process_id).toBe('4101');
  });
  it('writes the process_id of the backend into the CNPG record', () => {
    emitActivity('tenant-academy', 'postgres-orders-1', 'postgres', 'postgres', { query: 'INSERT INTO load_requests VALUES (now());', pid: 4123 });
    const record = JSON.parse(readLogs('tenant-academy', 'postgres-orders-1').at(-1)!.line).record;
    expect(record.process_id).toBe('4123');
    expect(record.message).toBe('statement: INSERT INTO load_requests VALUES (now());');
  });
  it('charts no Job pods and no finished pods, and the waiting backends of the primary only', () => {
    const replica = { ...pod, metadata: { ...pod.metadata, name: 'postgres-orders-2', labels: { 'cnpg.io/cluster': 'postgres-orders', 'cnpg.io/instanceRole': 'replica' } } };
    const job = { ...pod, metadata: { name: 'postgres-orders-2-join-5kt2m', namespace: 'tenant-academy', labels: { 'cnpg.io/cluster': 'postgres-orders' }, ownerReferences: [{ kind: 'Job', name: 'postgres-orders-2-join' }] } };
    const initdb = { ...pod, metadata: { ...pod.metadata, name: 'postgres-orders-1-initdb-abcde', labels: { 'cnpg.io/cluster': 'postgres-orders' } }, status: { phase: 'Succeeded' } };
    samplePods([pod, replica, job, initdb], 1000);
    expect(metricSeries().map((m) => m.pod).sort()).toEqual(['postgres-orders-1', 'postgres-orders-2']);
    expect(metricSeries().find((m) => m.pod === 'postgres-orders-1')!.points.at(-1)!.waiting).toBe(0);
    expect(metricSeries().find((m) => m.pod === 'postgres-orders-2')!.points.at(-1)!.waiting).toBeUndefined();
    // Neither pod mounts a claim here, so neither has a volume chart.
    expect(metricSeries().every((m) => m.volumes === 0)).toBe(true);
  });
});
