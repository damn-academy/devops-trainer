// E2 acceptance through the real 1.8 API and the console host, not an API mock.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { bootCozystack, IDENTITIES, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { consoleHost } from '../src/engine/cozystack-kw/console';
import { checkPassword, credentialFacts } from '../src/engine/cozystack-kw/credentials';
import { CozyShell } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import { requestHttp } from '../src/engine/cozystack-kw/net/curl';
import { readLogs } from '../src/engine/cozystack-kw/obs/logs';
import type { Obj } from '../src/engine/cozystack-kw/client';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-e2');
const dir = process.env.COZYSTACK_KW ?? '';
const enabled = !!dir && existsSync(`${dir}/cozy.wasm`);
const ns = 'tenant-academy';
const base = `/apis/core.cozystack.io/v1alpha1/namespaces/${ns}/credentials`;
async function until<T>(fn: () => Promise<T>, timeout = 90000): Promise<NonNullable<T>> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { const v = await fn(); if (v) return v as NonNullable<T>; await new Promise((r) => setTimeout(r, 300)); }
  throw new Error('E2 condition timed out');
}
describe.skipIf(!enabled)('C1 E2: real platform contracts', () => {
  let tab: CozystackTab;
  let issuedPassword = '';
  const admin = IDENTITIES.find((x) => x.id === 'academy-admin')!;
  const viewer = IDENTITIES.find((x) => x.id === 'academy-view')!;
  afterAll(() => tab?.stop());
  it('boots and orders an application with a managed app user', async () => {
    vm.runInThisContext(readFileSync(`${dir}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube.wasm', 'cozy.wasm'].map((f) => WebAssembly.compile(readFileSync(`${dir}/${f}`))));
    tab = await bootCozystack({ kube: { wasmModule: kube, wasmUrl: '', wasmExecUrl: '' }, cozy, bundle: JSON.parse(readFileSync(`${dir}/cozystack-bundle.json`, 'utf8')), stepMs: 300, onMark: (mark, ms) => console.log('E2 boot', mark, ms), onLog: (line) => { if (line.startsWith('network:')) console.log(line); } });
    const tenant = await tab.kubectl(['apply', '-f', '-'], 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: academy\n  namespace: tenant-root\nspec: {}\n');
    expect(tenant.code, tenant.stderr).toBe(0);
    await until(async () => (await tab.client.getOr(`/api/v1/namespaces/${ns}`))?.metadata.name);
    await until(async () => (await tab.client.getOr(`/apis/rbac.authorization.k8s.io/v1/namespaces/${ns}/rolebindings/cozy:tenant:admin`))?.metadata.name);
    const created = await consoleHost(tab, () => admin).fetch(`/apis/apps.cozystack.io/v1alpha1/namespaces/${ns}/postgreses`, {
      method: 'POST', headers: [['Content-Type', 'application/json']], body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'orders' }, spec: { replicas: 1, size: '1Gi', users: { app: {}, web: {} } } }),
    });
    expect(created.status, await created.clone().text()).toBe(201);
    await until(async () => {
      const list = await tab.client.get(base);
      return list.items?.length === 2 && list.items.every((x: Obj) => x.status?.history?.length);
    });
  }, 300000);
  it('console lists, mints, revokes and remints; rejected passwords and counters match golden 04', async () => {
    const host = consoleHost(tab, () => admin);
    const get = async () => (await (await host.fetch(`${base}/postgres-orders.web`)).json()) as Obj;
    expect((await get()).status.password.origin).toBe('NotIssued');
    const operation = async (op: string) => {
      const credential = await get();
      const r = await host.fetch(`${base}/postgres-orders.web/${op}`, { method: 'POST', headers: [['Content-Type', 'application/json']], body: JSON.stringify({ apiVersion: 'core.cozystack.io/v1alpha1', kind: 'CredentialRequest', spec: { preconditions: { resourceVersion: credential.metadata.resourceVersion } } }) });
      expect(r.status, await r.clone().text()).toBe(201);
      return (await r.json()).status;
    };
    const first = await operation('mint');
    expect(first.username).toBe('web'); expect(first.password).toHaveLength(32);
    const request = { ns, kind: 'Postgres', app: 'orders', user: 'web', password: first.password, error: 'FATAL:  password authentication failed for user "web"' };
    expect(await checkPassword(tab.client, request)).toBe(true);
    await until(async () => (await get()).status.password.origin === 'Minted');
    const revoked = await operation('revoke');
    expect(revoked.password).toBeUndefined();
    expect(await checkPassword(tab.client, request)).toBe(false);
    await until(async () => (await get()).status.password.origin === 'Revoked');
    const second = await operation('mint');
    expect(second.password).not.toBe(first.password);
    issuedPassword = second.password;
    expect(await checkPassword(tab.client, request)).toBe(false);
    expect(await checkPassword(tab.client, { ...request, password: second.password })).toBe(true);
    await until(async () => (await get()).status.password.origin === 'Minted');
    await until(async () => (await credentialFacts(tab.client)).find((x: Obj) => x.user === 'web' && x.mints === 2 && x.revokes === 1));
    const forbidden = await consoleHost(tab, () => viewer).fetch(`${base}/postgres-orders.web/mint`, { method: 'POST', headers: [['Content-Type', 'application/json']], body: '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}' });
    expect(forbidden.status).toBe(403);
  }, 120000);
  it('projects only allowed tenant Secrets, including an E4 kubeconfig', async () => {
    for (const name of ['kubernetes-front-admin-kubeconfig', 'kubernetes-front-private']) {
      await tab.client.create(`/api/v1/namespaces/${ns}/secrets`, { apiVersion: 'v1', kind: 'Secret', metadata: { name, labels: { 'apps.cozystack.io/application.group': 'apps.cozystack.io', 'apps.cozystack.io/application.kind': 'Kubernetes', 'apps.cozystack.io/application.name': 'front' } }, data: { value: btoa('test kubeconfig') } });
    }
    const path = `/apis/core.cozystack.io/v1alpha1/namespaces/${ns}/tenantsecrets`;
    await until(async () => {
      const r = await consoleHost(tab, () => admin).fetch(path);
      const items: Obj[] = (await r.json()).items ?? [];
      expect(items.some((s) => s.metadata.name.endsWith('.account'))).toBe(false);
      expect(items.some((s) => s.metadata.name === 'kubernetes-front-private')).toBe(false);
      return items.some((s) => s.metadata.name === 'kubernetes-front-admin-kubeconfig');
    });
  }, 120000);
  it('routes real Deployment/Service/Ingress objects and exposes scoped console logs', async () => {
    const applied = await tab.kubectl(['apply', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'List', items: [
      { apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'web', namespace: ns }, spec: { replicas: 1, selector: { matchLabels: { app: 'web' } }, template: { metadata: { labels: { app: 'web' } }, spec: { containers: [{ name: 'nginx', image: 'nginx:1.28', ports: [{ containerPort: 80 }] }] } } } },
      { apiVersion: 'v1', kind: 'Service', metadata: { name: 'web', namespace: ns }, spec: { selector: { app: 'web' }, ports: [{ port: 80 }] } },
      { apiVersion: 'networking.k8s.io/v1', kind: 'Ingress', metadata: { name: 'web', namespace: ns }, spec: { ingressClassName: 'tenant-root', tls: [{ hosts: ['web.academy.example.org'], secretName: 'web-tls' }], rules: [{ host: 'web.academy.example.org', http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } },
      { apiVersion: 'v1', kind: 'Service', metadata: { name: 'postgres-orders-external-write', namespace: ns }, spec: { type: 'LoadBalancer', selector: { 'cnpg.io/cluster': 'postgres-orders', 'cnpg.io/instanceRole': 'primary' }, ports: [{ port: 5432 }] } },
    ] }));
    expect(applied.code, applied.stderr).toBe(0);
    await until(async () => { try { return (await requestHttp('https://web.academy.example.org')).status === 200; } catch { return false; } });
    expect((await requestHttp('https://web.academy.example.org')).body).toContain('Welcome to nginx!');
    const address = await until(async () => (await tab.client.get(`/api/v1/namespaces/${ns}/services/postgres-orders-external-write`)).status?.loadBalancer?.ingress?.[0]?.ip);
    await until(async () => Number((await tab.client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/postgres-orders`))?.status?.readyInstances) > 0);
    const shell = new CozyShell(tab, () => admin, splitArgs);
    let output = '';
    const io = { out: (s: string) => { output += s; }, err: (s: string) => { output += s; }, clear() {}, cols: 120, rows: 40, signal: new AbortController().signal };
    expect(await shell.run(`PGPASSWORD=wrong psql -h ${address} -p 5432 -U app app`, io)).toBe(2);
    expect(output).toContain('password authentication failed for user "app"');
    output = '';
    expect(await shell.run(`PGPASSWORD=${issuedPassword} psql -h ${address} -p 5432 -U web orders`, io)).toBe(0);
    expect(output).toContain('psql (18');
    await shell.run('\\q', io);
    await tab.client.merge(`/api/v1/namespaces/${ns}/services/postgres-orders-external-write`, { spec: { type: 'ClusterIP' } });
    await until(async () => !(await tab.client.get(`/api/v1/namespaces/${ns}/services/postgres-orders-external-write`)).status?.loadBalancer?.ingress?.length);
    expect(await shell.run(`PGPASSWORD=${issuedPassword} psql -h ${address} -p 5432 -U web orders`, io)).toBe(2);
    await until(async () => readLogs(ns, 'postgres-orders-1').length > 0);
    const response = await consoleHost(tab, () => admin).fetch(`/apis/cozystack.io/v1alpha1/namespaces/${ns}/logs/select/logsql/query?query=*&limit=100`);
    expect(response.status, await response.clone().text()).toBe(200);
    expect(await response.text()).toContain('postgres-orders-1');
    const refusal = await tab.fetch(`/api/v1/namespaces/${ns}/pods/postgres-orders-1/log`, {}, admin);
    expect(refusal.status).toBe(403);
    await tab.client.merge(`/api/v1/namespaces/${ns}/services/web`, { spec: { selector: { app: 'missing' } } });
    expect((await requestHttp('https://web.academy.example.org')).status).toBe(503);
  }, 180000);
  it('adding and removing users reconciles Credentials and account Secrets', async () => {
    const path = `/apis/apps.cozystack.io/v1alpha1/namespaces/${ns}/postgreses/orders`;
    await tab.client.merge(path, { spec: { users: { web: null, analyst: {} } } });
    await until(async () => {
      const list: Obj[] = (await tab.client.get(base)).items ?? [];
      return list.some((x) => x.spec.user === 'analyst') && !list.some((x) => x.spec.user === 'web');
    });
    await until(async () => !await tab.client.getOr(`/api/v1/namespaces/${ns}/secrets/postgres-orders.web.account`));
  }, 180000);
});
