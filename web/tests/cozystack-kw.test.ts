// The in-tab Cozystack (engine/cozystack-kw). The unit part always runs. The
// end-to-end part boots kube.wasm and cozy.wasm under Node, orders a Postgres
// through apps.cozystack.io and fails a node; it needs the built binaries and
// the bundle (tools/cozy-wasm/README.md), so it runs only on request:
//
//   COZYSTACK_KW=/w/out npx vitest run tests/cozystack-kw.test.ts
//
// with kube.wasm, wasm_exec.js, cozy.wasm and cozystack-bundle.json in that directory.

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { ChunkedDecoder, httpRequest, type ByteConn } from '../src/engine/cozystack-kw/http';
import { chartFor, metadataField, renderRelease, withLabels, type Bundle } from '../src/engine/cozystack-kw/helm';
import { identityHeaders, IDENTITIES, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-kw');

const enc = new TextEncoder();
const dec = new TextDecoder();

describe('cozystack-kw: HTTP over a Go program stream', () => {
  it('decodes chunked bodies split anywhere', () => {
    const wire = enc.encode('5\r\nhello\r\n6\r\n world\r\n0\r\n\r\n');
    for (let cut = 1; cut < wire.length; cut++) {
      const d = new ChunkedDecoder();
      const out = [...d.push(wire.subarray(0, cut)), ...d.push(wire.subarray(cut))];
      expect(dec.decode(Uint8Array.from(out.flatMap((b) => [...b])))).toBe('hello world');
      expect(d.done).toBe(true);
    }
  });

  it('streams a watch response and sends repeated headers', async () => {
    let sent = '';
    const dial = (onData: (b: Uint8Array) => void, onClose: (e?: string) => void): ByteConn => ({
      write: (b) => {
        sent += dec.decode(b);
        if (!sent.endsWith('\r\n\r\n')) return;
        setTimeout(() => onData(enc.encode('HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nTransfer-Encoding: chunked\r\n\r\n')), 0);
        setTimeout(() => onData(enc.encode('d\r\n{"type":"A"}\n\r\n')), 5);
        setTimeout(() => { onData(enc.encode('0\r\n\r\n')); onClose(); }, 10);
      },
      end() {},
      close() {},
    });
    const r = await httpRequest(dial, '/api/v1/pods?watch=1', { headers: identityHeaders(IDENTITIES.find((i) => i.id === 'root-admin')) });
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('{"type":"A"}\n');
    expect(sent).toContain('Impersonate-User: alice@example.org\r\n');
    expect(sent.match(/Impersonate-Group: /g)?.length).toBe(2);
  });
});

describe('cozystack-kw: helm-controller emulator', () => {
  const bundle = {
    tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' },
    charts: {
      postgres: { prefix: 'postgres-', manifest: 'kind: Cluster\nmetadata:\n  name: postgres-qqrelqq\n  namespace: qqnsqq\nspec:\n  instances: 97531\n  storage:\n    size: "97531Mi"\n' },
      tenant: { prefix: 'tenant-', manifest: 'kind: Namespace\nmetadata:\n  name: tenant-qqnsqq-qqrelqq\n' },
    },
  } as unknown as Bundle;

  it('picks the chart from the ExternalArtifact name', () => {
    expect(chartFor({ metadata: { name: 'postgres-db', namespace: 'tenant-root' }, spec: { chartRef: { name: 'cozystack-postgres-application-default-postgres' } } }, bundle)).toBe('postgres');
    expect(chartFor({ metadata: { name: 'redis-x', namespace: 'tenant-root' }, spec: { chartRef: { name: 'cozystack-redis-application-default-redis' } } }, bundle)).toBeUndefined();
  });

  it('substitutes the release name, namespace and values', () => {
    const pg = renderRelease({ metadata: { name: 'postgres-db', namespace: 'tenant-root' }, spec: { values: { replicas: 3, size: '5Gi' } } }, bundle.charts.postgres, bundle.tokens);
    expect(pg).toContain('name: postgres-db\n  namespace: tenant-root');
    expect(pg).toContain('instances: 3');
    expect(pg).toContain('size: "5Gi"');
    const tenant = renderRelease({ metadata: { name: 'tenant-dev', namespace: 'tenant-root' }, spec: {} }, bundle.charts.tenant, bundle.tokens);
    // A child of tenant-root is named tenant-<name> (goldens/1.8.0 transcript 02: tenant-academy).
    expect(tenant).toContain('name: tenant-dev');
  });

  it('reads metadata fields of large documents in linear time', () => {
    const big = `apiVersion: cilium.io/v2\nkind: CiliumNetworkPolicy\nmetadata:\n  name: allow-all\n  labels:\n${'    a: b\n'.repeat(400)}spec:\n${'  - x\n'.repeat(4000)}`;
    const t0 = performance.now();
    expect(metadataField(big, 'namespace')).toBeUndefined();
    expect(metadataField(big, 'name')).toBe('allow-all');
    expect(metadataField('kind: Role\nmetadata:\n  name: r\n  namespace: "cozy-public"\nrules: []', 'namespace')).toBe('cozy-public');
    expect(performance.now() - t0).toBeLessThan(200);
  });

  it('adds labels inside metadata, keeping existing ones', () => {
    const doc = 'apiVersion: v1\nkind: Secret\nmetadata:\n  name: s\n  labels:\n    a: b\ndata: {}';
    const out = withLabels(doc, { 'apps.cozystack.io/application.kind': 'Postgres', a: 'x' });
    expect(out).toBe('apiVersion: v1\nkind: Secret\nmetadata:\n  name: s\n  labels:\n    apps.cozystack.io/application.kind: "Postgres"\n    a: b\ndata: {}');
    expect(withLabels('kind: X\nmetadata:\n  name: y', { k: 'v' })).toBe('kind: X\nmetadata:\n  labels:\n    k: "v"\n  name: y');
  });
});

const DIR = process.env.COZYSTACK_KW ?? '';
const files = ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].map((f) => `${DIR}/${f}`);
const enabled = !!DIR && files.every((f) => existsSync(f));

describe.skipIf(!enabled)('cozystack-kw: Cozystack in kube.wasm, end to end', () => {
  let tab: CozystackTab;
  const timings: Record<string, number> = {};
  const t0 = performance.now();
  const ms = () => Math.round(performance.now() - t0);
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('TIMINGS', JSON.stringify({ ...tab?.marks, ...timings }));
    console.log('MEM', JSON.stringify({ kube: tab?.kube.memStats(), cozy: tab?.cozy.memStats(), kubeWasmBytes: tab?.loaded.kube.wasmMemoryBytes(), cozyWasmBytes: tab?.loaded.cozy.wasmMemoryBytes() }));
    console.log('LOG\n' + log.join('\n'));
  });

  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  };

  it('boots the platform with the real cozystack-api behind the aggregator', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    timings['compiled'] = ms();
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' },
      cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => { log.push(`${ms()} ${l}`); console.log('LOG', ms(), l); },
      onMark: (m, t) => console.log('MARK', m, t),
      stepMs: 300,
    });
    const r = await tab.kubectl(['api-resources', '--api-group=apps.cozystack.io', '-o', 'name']);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain('postgreses.apps.cozystack.io');
    expect(r.stdout).toContain('tenants.apps.cozystack.io');
    const nodes = await until('three Ready nodes', async () => {
      const out = await tab.kubectl(['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.metadata.name}={.status.conditions[?(@.type=="Ready")].status} {end}']);
      return out.stdout.trim().split(' ').filter((x) => x.endsWith('=True')).length === 3 && out.stdout;
    });
    expect(nodes).toContain('srv1=True');
  }, 300_000);

  it('serves the root tenant through core.cozystack.io and apps.cozystack.io', async () => {
    const alice = IDENTITIES.find((i) => i.id === 'root-admin')!;
    const tn = await tab.fetch('/apis/core.cozystack.io/v1alpha1/tenantnamespaces', {}, alice);
    expect(tn.status, await tn.clone().text()).toBe(200);
    expect(await tn.text()).toContain('tenant-root');
    await until('tenant-root ready', async () => {
      const t = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants/root');
      const body = await t.json();
      return (body.status?.conditions ?? []).some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True');
    });
  }, 120_000);

  it('orders a Postgres and walks it to Ready on three nodes', async () => {
    const alice = IDENTITIES.find((i) => i.id === 'root-admin')!;
    const tOrder = performance.now();
    const created = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'db' }, spec: { replicas: 2, size: '5Gi' } }),
    }, alice);
    expect(created.status, await created.clone().text()).toBe(201);
    await until('Postgres Ready', async () => {
      const r = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses/db', {}, alice);
      const body = await r.json();
      return (body.status?.conditions ?? []).some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True');
    });
    timings['postgres ready after order'] = Math.round(performance.now() - tOrder);
    const pods = await tab.kubectl(['get', 'pods', '-n', 'tenant-root', '-l', 'cnpg.io/cluster=postgres-db,cnpg.io/podRole=instance', '-o', 'jsonpath={range .items[*]}{.metadata.name}@{.spec.nodeName}:{.status.phase} {end}']);
    const placed = pods.stdout.trim().split(' ');
    expect(placed).toHaveLength(2);
    expect(new Set(placed.map((p) => p.split('@')[1].split(':')[0])).size).toBe(2);
    // Ready from the HelmRelease, WorkloadsReady from the WorkloadMonitor, as cozystack-api reports them.
    await until('WORKLOADS True', async () => /db\s+True\s+True/.test((await tab.kubectl(['get', 'postgreses.apps.cozystack.io', '-n', 'tenant-root'])).stdout), 30_000);
    const pvc = await until('claims bound', async () => {
      const r = await tab.kubectl(['get', 'pvc', '-n', 'tenant-root', '-o', 'jsonpath={.items[*].status.phase}']);
      return r.stdout.trim() === 'Bound Bound' && r.stdout;
    });
    expect(pvc).toBe('Bound Bound');
    const secret = await tab.kubectl(['get', 'secret', 'postgres-db-app', '-n', 'tenant-root', '-o', 'jsonpath={.data.username}']);
    expect(atob(secret.stdout)).toBe('app');
  }, 300_000);

  it('creates a child tenant with its namespace and access rules', async () => {
    // Only a super-administrator may create tenants (cozy:tenant:super-admin); an administrator is refused.
    const admin = IDENTITIES.find((i) => i.id === 'root-admin')!;
    const refused = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'dev' }, spec: {} }),
    }, admin);
    expect(refused.status).toBe(403);
    const alice = IDENTITIES.find((i) => i.id === 'root-super-admin')!;
    const r = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'dev' }, spec: {} }),
    }, alice);
    expect(r.status, await r.clone().text()).toBe(201);
    await until('tenant dev Ready', async () => {
      const t = await (await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants/dev', {}, alice)).json();
      return (t.status?.conditions ?? []).some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True');
    }, 60_000);
    const ns = await tab.kubectl(['get', 'ns', 'tenant-dev', '-o', 'jsonpath={.metadata.name}']);
    expect(ns.stdout).toBe('tenant-dev');
    const tn = await (await tab.fetch('/apis/core.cozystack.io/v1alpha1/tenantnamespaces', {}, alice)).text();
    expect(tn).toContain('tenant-dev');
    const rb = await tab.kubectl(['get', 'rolebinding', 'cozy:tenant:admin', '-n', 'tenant-dev', '-o', 'jsonpath={.subjects[*].name}']);
    expect(rb.stdout).toContain('tenant-dev-admin');
  }, 120_000);

  it('runs SQL through psql on PGlite in the terminal', async () => {
    const ready = await tab.kubectl(['get', 'clusters.postgresql.cnpg.io', 'postgres-db', '-n', 'tenant-root', '-o', 'jsonpath={.status.readyInstances}']);
    expect(ready.stdout, ready.stderr).toBe('2');
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const sh = new CozyShell(tab, () => IDENTITIES[0], splitArgs);
    // CloudNativePG's pg_hba asks every network client for a password; the owner's is in the Secret postgres-db-app.
    expect((await sh.exec('psql -h postgres-db-rw -U app app')).out).toContain('fe_sendauth: no password supplied');
    expect((await sh.exec('PGPASSWORD=wrong psql -h postgres-db-rw -U app app')).out).toContain('password authentication failed for user "app"');
    const owner = await tab.kubectl(['get', 'secret', 'postgres-db-app', '-n', 'tenant-root', '-o', 'jsonpath={.data.password}']);
    expect((await sh.exec(`PGPASSWORD=${atob(owner.stdout)} psql -h postgres-db-rw -U app app`)).out).toContain('psql (18');
    expect(sh.prompt()).toBe('app=> ');
    expect((await sh.exec('CREATE TABLE notes (id int, body text);')).out).toBe('CREATE TABLE\n');
    expect((await sh.exec("INSERT INTO notes VALUES (1, 'hello');")).out).toBe('INSERT 0 1\n');
    expect((await sh.exec('SELECT * FROM notes;')).out).toBe(' id | body  \n----+-------\n  1 | hello\n(1 row)\n\n');
    await sh.exec('\\q');
    const viaPod = await sh.exec('kubectl exec -it postgres-db-1 -n tenant-root -- psql');
    expect(viaPod.out).toContain('psql (18');
    expect((await sh.exec('SELECT count(*) FROM notes;')).out).toContain('(1 row)');
    await sh.exec('\\q');
    const nodes = await sh.exec('kubectl get nodes');
    expect(nodes.out).toMatch(/srv1\s+Ready\s+control-plane/);
  }, 120_000);

  it('denies a viewer the order, with the RBAC of the real tenant chart', async () => {
    const bob = IDENTITIES.find((i) => i.id === 'root-view')!;
    const list = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses', {}, bob);
    expect(list.status).toBe(200);
    const denied = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'nope' }, spec: {} }),
    }, bob);
    expect(denied.status).toBe(403);
  });

  it('fails over to the replica when the primary node stops answering', async () => {
    const primaryNode = (await tab.kubectl(['get', 'pods', '-n', 'tenant-root', '-l', 'cnpg.io/instanceRole=primary', '-o', 'jsonpath={.items[0].spec.nodeName}'])).stdout.trim();
    const tFail = performance.now();
    tab.nodes.fail(primaryNode);
    await until('node NotReady', async () => {
      const r = await tab.kubectl(['get', 'node', primaryNode, '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].status}']);
      return r.stdout.trim() === 'Unknown';
    }, 120_000);
    timings['node NotReady after failure'] = Math.round(performance.now() - tFail);
    const primary = await until('new primary', async () => {
      const r = await tab.kubectl(['get', 'clusters.postgresql.cnpg.io', 'postgres-db', '-n', 'tenant-root', '-o', 'jsonpath={.status.currentPrimary}']);
      return r.stdout.trim() === 'postgres-db-2' && r.stdout;
    }, 60_000);
    expect(primary).toBe('postgres-db-2');
    timings['failover after failure'] = Math.round(performance.now() - tFail);
  }, 200_000);
});
