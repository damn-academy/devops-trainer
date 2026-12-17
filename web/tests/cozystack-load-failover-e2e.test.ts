// A learner's psql must not wait behind the platform's own bookkeeping: with
// the WAL archive on (backups to the platform bucket), a background `load`
// and a failover of the primary's node, a new psql session in the terminal
// still connects and answers within a minute (a cold PGlite takes about 20 s to open under Node). In the capstone's run 4 such a
// session waited 24 minutes. The test also logs how long the state barrier
// (state/barrier.ts) keeps a caller waiting while this goes on.
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-load-failover-e2e.test.ts --maxWorkers=1

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import type { ShellIO } from '../src/engine/cloudlab/shell';
import { apiPath } from '../src/engine/cozystack-kw/client';
import { withStateMutation } from '../src/engine/cozystack-kw/state/barrier';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-load-failover-e2e', 60 * 60_000);
const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && existsSync(`${DIR}/cozystack-bundle.json`);
const NS = 'tenant-academy';
const APPS = 'apps.cozystack.io/v1alpha1';
const until = async <T>(name: string, fn: () => Promise<T | false | undefined>, timeout = 600_000): Promise<T> => {
  const end = Date.now() + timeout;
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error(`timeout: ${name}`); await new Promise((r) => setTimeout(r, 1000)); }
};

describe.skipIf(!enabled)('psql stays responsive through load, WAL archiving and a failover', () => {
  let tab: CozystackTab;
  let sh: CozyShell;
  let ids: Identity[];
  let who = 'platform-admin';
  const logs: string[] = [];
  const t0 = Date.now();
  const files: Record<string, string> = { 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' };
  afterAll(() => { tab?.stop(); console.log(logs.filter((l) => /^(TIMING|BARRIER|\$)/.test(l)).join('\n')); });
  const run = async (line: string, keys: string[] = []) => {
    let out = '';
    const io = { out: (s: string) => { out += s; }, err: (s: string) => { out += s; }, clear: () => {}, signal: new AbortController().signal, cols: 200, rows: 50,
      keys: (fn: (d: string) => void) => { void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 50)); fn(k); } })(); return () => {}; } } as unknown as ShellIO;
    const started = Date.now();
    const code = await sh.run(line, io);
    logs.push(`$ ${line.slice(0, 80)} -> ${code} in ${Date.now() - started} ms`);
    return { code, out, ms: Date.now() - started };
  };
  /** How long a caller waits for the state barrier right now. */
  const barrier = async (label: string) => { const s = Date.now(); await withStateMutation(async () => {}); const ms = Date.now() - s; logs.push(`BARRIER ${label}: ${ms} ms`); return ms; };

  it('boots and prepares a Postgres archiving to the platform bucket', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((n) => WebAssembly.compile(readFileSync(`${DIR}/${n}.wasm`))));
    const platform = await import('../src/engine/cozystack-kw/platform');
    ids = platform.IDENTITIES;
    tab = await platform.bootCozystack({ kube: { wasmUrl: '', wasmModule: kube, wasmExecUrl: '' }, cozy, bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle, stepMs: 300, onLog: (l) => logs.push(`${Date.now() - t0} ${l}`) });
    const [{ CozyShell }, { splitArgs }] = await Promise.all([import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader')]);
    sh = new CozyShell(tab, () => ids.find((i) => i.id === who)!, splitArgs, { files: () => files });
    expect((await tab.kubectl(['patch', 'tenants.apps.cozystack.io', 'root', '-n', 'tenant-root', '--type', 'merge', '-p', '{"spec":{"seaweedfs":true}}'])).code).toBe(0);
    await tab.client.create(apiPath(APPS, 'buckets', 'tenant-root'), { apiVersion: APPS, kind: 'Bucket', metadata: { name: 'cozy-backups', namespace: 'tenant-root' }, spec: { users: { system: { readonly: false } } } });
    await tab.client.create(apiPath(APPS, 'tenants', 'tenant-root'), { apiVersion: APPS, kind: 'Tenant', metadata: { name: 'academy', namespace: 'tenant-root' }, spec: { resourceQuotas: { cpu: '64', memory: '128Gi', storage: '300Gi' } } });
    await until('namespace', async () => tab.client.getOr(`/api/v1/namespaces/${NS}`));
    await until('postgres created', async () => { try { await tab.client.create(apiPath(APPS, 'postgreses', NS), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'orders', namespace: NS }, spec: { replicas: 2, size: '2Gi', users: { web: {} }, databases: { orders: { roles: { admin: ['web'] } } }, backup: { enabled: true, useSystemBucket: true } } }); return true; } catch { return false; } });
    await until('healthy', async () => (await tab.client.getOr(apiPath('postgresql.cnpg.io/v1', 'clusters', NS, 'postgres-orders')))?.status?.phase === 'Cluster in healthy state');
    await until('system credentials', async () => tab.client.getOr(apiPath('v1', 'secrets', 'tenant-root', 'bucket-cozy-backups-system-credentials')));
    await tab.client.create(apiPath('backups.cozystack.io/v1alpha1', 'backupjobs', NS), { apiVersion: 'backups.cozystack.io/v1alpha1', kind: 'BackupJob', metadata: { name: 'first', namespace: NS }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: 'orders' }, backupClassName: 'cozy-default' } });
    await until('backup', async () => (await tab.client.get(apiPath('backups.cozystack.io/v1alpha1', 'backupjobs', NS, 'first'))).status?.phase === 'Succeeded');
  }, 900_000);

  it('answers psql within a minute during and after the load and the failover', async () => {
    who = 'academy-admin';
    const m = await run(`kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/${NS}/credentials/postgres-orders.web/mint -f credential-request.json`);
    const pw = /"password":\s*"([^"]+)"/.exec(m.out)![1];
    const probe = async (label: string) => {
      const c = await run('psql -h postgres-orders-rw.tenant-academy -U web orders', [`${pw}\r`]);
      const q = await run('SELECT count(*) FROM pg_class;');
      await run('\\q');
      logs.push(`TIMING ${label}: connect ${c.ms} ms, query ${q.ms} ms`);
      return c.ms + q.ms;
    };
    expect(await probe('idle')).toBeLessThan(60_000);
    expect((await run('load postgres orders --for 180s &')).code).toBe(0);
    await new Promise((r) => setTimeout(r, 60_000));
    await barrier('after 60 s of load');
    expect(await probe('under load')).toBeLessThan(60_000);
    const primary = (await tab.client.get(apiPath('postgresql.cnpg.io/v1', 'clusters', NS, 'postgres-orders'))).status.currentPrimary;
    const pod = await tab.client.get(`/api/v1/namespaces/${NS}/pods/${primary}`);
    who = 'platform-admin';
    await run(`node fail ${pod.spec.nodeName}`);
    await until('failed over', async () => (await tab.client.get(apiPath('postgresql.cnpg.io/v1', 'clusters', NS, 'postgres-orders'))).status.currentPrimary !== primary);
    await barrier('after the failover');
    await run(`node recover ${pod.spec.nodeName}`);
    who = 'academy-admin';
    await until('two instances', async () => (await tab.client.get(apiPath('postgresql.cnpg.io/v1', 'clusters', NS, 'postgres-orders'))).status.readyInstances === 2);
    await barrier('after the node came back');
    expect(await probe('after the failover')).toBeLessThan(60_000);
    await new Promise((r) => setTimeout(r, 120_000));
    await barrier('after the load ended');
    expect(await probe('after the load')).toBeLessThan(60_000);
  }, 1_800_000);
});
