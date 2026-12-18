// Goals of C1 labs that personas of round 2 (18.12.2026) found counting the
// wrong solution or refusing the right one, checked on hand-made facts:
// db-external counts closed access in whatever order the steps went;
// restore-orders wants the time noted before the mistake (printed or kept in a
// variable) and a restore to a moment before it; bucket-exports counts the
// auditor's refusal only on its own bucket; front-git counts the drift back to
// whatever Git records. The labs' runs on the platform are the *-e2e tests.

import { describe, expect, it } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { CozyFacts, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const goal = (lab: string, id: string) => C1_LABS[lab].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const facts = (c: Partial<CozyFacts>): CozyFacts => ({ typed: [], apps: [], sql: {}, ...c } as unknown as CozyFacts);
const step = (c: Partial<CozyFacts>, done: [string, number][] = [], now = 100_000): CozyStepFacts => ({ c: facts(c), done: new Map(done), now });
const typed = (line: string, out: string, at: number, context?: string) => ({ line, out, at, exit: 0, who: 'academy-admin', ...(context ? { context } : {}) });

describe('c1.db-external closed', () => {
  const reports = (external: boolean) => ({ kind: 'Postgres', name: 'reports', ns: 'tenant-academy', spec: { external, users: { analyst: {} } } });
  const closed = goal('c1.db-external', 'closed');
  it('counts the access closed before the connection steps', () => {
    expect(closed.check(step({ apps: [reports(false)] as never, services: [] as never }, [['external', 1], ['address', 2]]))).toBe(true);
  });
  it('does not count before the access was opened, nor while the Service is there', () => {
    expect(closed.check(step({ apps: [reports(false)] as never, services: [] as never }))).toBe(false);
    expect(closed.check(step({ apps: [reports(false)] as never, services: [{ ns: 'tenant-academy', name: 'postgres-reports-external-write', type: 'LoadBalancer', addresses: ['10.0.0.9'] }] as never }, [['external', 1]]))).toBe(false);
  });
});

describe('c1.restore-orders time and restore', () => {
  const psql = (at: number) => typed('psql -h postgres-orders-rw.tenant-academy app', '', at);
  const insert = (at: number) => typed("psql> INSERT INTO orders (item) VALUES ('after-backup');", 'INSERT 0 1', at);
  const del = (at: number) => typed("psql> DELETE FROM orders WHERE item <> 'after-backup';", 'DELETE 5', at);
  const date = (line: string, at: number) => typed(line, '', at);
  const noted = goal('c1.restore-orders', 'time-noted');
  it('counts a printed date and a date kept in a variable between the row and the deletion', () => {
    expect(noted.check(step({ typed: [psql(1), insert(2), date('date -u +%Y-%m-%dT%H:%M:%SZ', 10), psql(20), del(21)] as never }))).toBe(true);
    expect(noted.check(step({ typed: [psql(1), insert(2), date('export T=$(date -u +%Y-%m-%dT%H:%M:%SZ)', 10)] as never }))).toBe(true);
  });
  it('does not count a date typed after the deletion', () => {
    expect(noted.check(step({ typed: [psql(1), insert(2), psql(20), del(21), date('date -u +%Y-%m-%dT%H:%M:%SZ', 30)] as never }))).toBe(false);
  });
  it('counts a restore only to a moment before the deletion', () => {
    const now = 100_000;
    const delAt = 50_000;
    const deletedWall = Date.now() - (now - delAt);
    const job = (t: number) => ({ namespace: 'tenant-academy', name: 'orders-to-restored', backup: 'orders-adhoc', target: 'orders-restored', recoveryTime: new Date(t).toISOString(), phase: 'Succeeded' });
    const c = (t: number) => ({ typed: [psql(1), insert(2), psql(delAt - 1), del(delAt)] as never, restoreJobs: [job(t)] });
    for (const id of ['restore-created', 'restore-succeeded']) {
      expect(goal('c1.restore-orders', id).check(step(c(deletedWall - 30_000), [], now)), id).toBe(true);
      expect(goal('c1.restore-orders', id).check(step(c(deletedWall + 30_000), [], now)), id).toBe(false);
    }
  });
});

describe('c1.bucket-exports readonly-refused', () => {
  const refused = goal('c1.bucket-exports', 'readonly-refused');
  const attempt = (result: string) => step({ credentialConnections: [{ ns: 'tenant-academy', app: 'exports', user: 'auditor', result, at: 1 }] as never });
  const denied = 'An error occurred (AccessDenied) when calling the PutObject operation: Access Denied';
  it('counts the refusal on the bucket the keys were issued for, not on another one', () => {
    expect(refused.check(attempt(denied))).toBe(true);
    expect(refused.check(attempt(`${denied} [bucket exports]`))).toBe(false);
  });
});

describe('c1.front-git drift', () => {
  const drift = goal('c1.front-git', 'drift');
  const commit = (sha: string, replicas: number) => ({ repo: 'team', sha, message: '', files: { 'front/web-deployment.yaml': `spec:\n  replicas: ${replicas}\n` } });
  const cluster = (replicas: number, revision: string) => ({ name: 'front', ns: 'tenant-academy', inside: { deployments: [{ name: 'web', ns: 'default', replicas, ready: replicas }], flux: [{ kind: 'Kustomization', name: 'front-apps', ns: 'flux-system', ready: true, revision }] } });
  const lines = (n: number) => [
    typed('kubectl --context front scale deployment web --replicas=5', 'deployment.apps/web scaled', 20, 'front'),
    typed('kubectl --context front get deployment web', `NAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    ${n}/${n}     ${n}            ${n}           9m`, 40, 'front'),
  ];
  it('counts the return to two pods when Git records two', () => {
    const c = { typed: lines(2) as never, clusters: [cluster(2, 'main@sha1:bbb')] as never, git: { applied: [], commits: [commit('aaa', 3), commit('bbb', 2)] } };
    expect(drift.check(step(c, [['applied', 10]]))).toBe(true);
  });
  it('still counts three pods when Git records three, and not a deployment left at five', () => {
    const three = { typed: lines(3) as never, clusters: [cluster(3, 'main@sha1:aaa')] as never, git: { applied: [], commits: [commit('aaa', 3)] } };
    expect(drift.check(step(three, [['applied', 10]]))).toBe(true);
    const five = { typed: lines(5) as never, clusters: [cluster(5, 'main@sha1:aaa')] as never, git: { applied: [], commits: [commit('aaa', 3)] } };
    expect(drift.check(step(five, [['applied', 10]]))).toBe(false);
  });
});

describe('core/before-reload', () => {
  it('waits for the registered work, but not longer than its limit', async () => {
    const { onBeforeReload, beforeReload } = await import('../src/core/before-reload');
    let saved = false;
    const off = onBeforeReload(() => new Promise((r) => setTimeout(() => { saved = true; r(undefined); }, 50)));
    await beforeReload(1000);
    expect(saved).toBe(true);
    off();
    const offSlow = onBeforeReload(() => new Promise(() => {}));
    const t0 = Date.now();
    await beforeReload(100);
    expect(Date.now() - t0).toBeLessThan(1000);
    offSlow();
  });
});
