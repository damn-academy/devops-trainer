// Course C2, engine work item 9 (C2-DESIGN.ru.md «Квоты»): a parent tenant shrunk
// below what its children hold, on the real kube.wasm and cozy.wasm under Node.
// Each assertion quotes the line of
// goldens/1.8.0/stand-c2-2026-12-24/01-tenant-tree-quotas.txt it reproduces
// (c2rec → acme → dev of the golden is vellum → nordline → dev of the course).
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-quota-e2e.test.ts --maxWorkers=1

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-quota-e2e', 30 * 60_000);

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const AS_CUSTOMER = ['--as=ops@nordline.example.net', '--as-group=tenant-vellum-nordline-super-admin', '--as-group=system:authenticated'];

describe.skipIf(!enabled)('C2: shrinking a parent tenant below its children', () => {
  let tab: CozystackTab;
  const log: string[] = [];
  afterAll(() => {
    tab?.stop();
    console.log('LOG\n' + log.slice(-150).join('\n'));
  });
  const k = async (...args: string[]) => {
    const r = await tab.kubectl(args);
    return { ...r, out: r.stdout + r.stderr };
  };
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  };
  const tenant = (ns: string, name: string, quota: string) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: ${name}\n  namespace: ${ns}\nspec:\n  resourceQuotas: ${quota}\n`;
  const quota = async (ns: string, name: string) => (await k('get', 'resourcequota', '-n', ns, name, '-o', 'jsonpath={.spec.hard}')).stdout;
  const hard = async (ns: string, name: string) => { const s = await quota(ns, name); return s ? JSON.parse(s) as Record<string, string> : undefined; };

  it('builds the tree of golden 01', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' }, cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => log.push(l), stepMs: 300,
    });
    expect((await tab.kubectl(['apply', '-f', '-'], tenant('tenant-root', 'vellum', '{cpu: "44", memory: 100Gi, storage: 600Gi}'))).code).toBe(0);
    await until('tenant-vellum', async () => (await k('get', 'ns', 'tenant-vellum')).code === 0, 180_000);
    // golden 01: «tenant.apps.cozystack.io/orders created», «…/analytics created», «…/acme created»
    const tree = tenant('tenant-vellum', 'orders', '{cpu: "4", memory: 8Gi, storage: 40Gi}') + '---\n'
      + tenant('tenant-vellum', 'analytics', '{cpu: "2", memory: 4Gi, storage: 20Gi, services.loadbalancers: "0"}') + '---\n'
      + tenant('tenant-vellum', 'nordline', '{cpu: "6", memory: 12Gi, storage: 60Gi}');
    expect((await tab.kubectl(['apply', '-f', '-'], tree)).stdout).toBe('tenant.apps.cozystack.io/orders created\ntenant.apps.cozystack.io/analytics created\ntenant.apps.cozystack.io/nordline created\n');
    await until('tenant-vellum-nordline', async () => (await k('get', 'ns', 'tenant-vellum-nordline')).code === 0, 180_000);
    // golden 01: «tenant-quota-allocated … limits.cpu: 1750m/32, limits.memory: 1673741824/76Gi», «requests.storage: …/480Gi»
    const own = await until('pool of vellum', async () => { const h = await hard('tenant-vellum', 'tenant-quota-allocated'); return h?.['limits.cpu'] === '32' && h; }, 180_000);
    expect([own['limits.memory'], own['requests.storage'], own['requests.cpu']]).toEqual(['76Gi', '480Gi', '3200m']);
    expect((await tab.kubectl(['apply', '-f', '-', ...AS_CUSTOMER], tenant('tenant-vellum-nordline', 'dev', '{cpu: "2", memory: 4Gi, storage: 20Gi, pods: "10"}'))).code).toBe(0);
    await until('tenant-vellum-nordline-dev', async () => (await k('get', 'ns', 'tenant-vellum-nordline-dev')).code === 0, 180_000);
    // golden 01 (after the return to 6 CPU): «tenant-quota-allocated requests.cpu: 0/400m, requests.memory: 0/8589934592, requests.storage: 0/40Gi  limits.cpu: 0/4, limits.memory: 0/8Gi»
    const nordline = await until('pool of nordline', async () => { const h = await hard('tenant-vellum-nordline', 'tenant-quota-allocated'); return h?.['limits.cpu'] === '4' && h; }, 180_000);
    expect(nordline).toEqual(expect.objectContaining({ 'requests.cpu': '400m', 'requests.memory': '8589934592', 'requests.storage': '40Gi', 'limits.memory': '8Gi' }));
  }, 900_000);

  it('accepts the shrink, leaves the parent a zero pool and refuses the child more', async () => {
    // golden 01: «kubectl patch tenant -n tenant-c2rec acme --type merge -p '{"spec":{"resourceQuotas":{"cpu":"1",…}}}'» → «tenant.apps.cozystack.io/acme patched»
    const shrink = await k('patch', 'tenant', '-n', 'tenant-vellum', 'nordline', '--type', 'merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"1","memory":"12Gi","storage":"60Gi"}}}');
    expect(shrink.out).toBe('tenant.apps.cozystack.io/nordline patched\n');
    // golden 01: «tenant-quota requests.cpu: 0/100m, … limits.cpu: 0/1, limits.memory: 0/12Gi»
    await until('quota of nordline', async () => (await hard('tenant-vellum-nordline', 'tenant-quota'))?.['limits.cpu'] === '1', 180_000);
    expect((await hard('tenant-vellum-nordline', 'tenant-quota'))!['requests.cpu']).toBe('100m');
    // golden 01: «tenant-quota-allocated requests.cpu: 0/0, requests.memory: 0/8589934592, requests.storage: 0/40Gi  limits.cpu: 0/0, limits.memory: 0/8Gi»
    const pool = await until('zero pool', async () => { const h = await hard('tenant-vellum-nordline', 'tenant-quota-allocated'); return h?.['limits.cpu'] === '0' && h; }, 180_000);
    expect(pool).toEqual(expect.objectContaining({ 'requests.cpu': '0', 'requests.memory': '8589934592', 'requests.storage': '40Gi', 'limits.memory': '8Gi' }));
    // golden 01: «tenant-quota pods: 0/10, requests.cpu: 0/200m, … limits.cpu: 0/2, limits.memory: 0/4Gi» — the child keeps its 2 CPU
    expect(await hard('tenant-vellum-nordline-dev', 'tenant-quota')).toEqual(expect.objectContaining({ pods: '10', 'requests.cpu': '200m', 'limits.cpu': '2', 'limits.memory': '4Gi' }));
    // golden 01: «acme True <none>» — the shrunk tenant stays Ready
    expect((await k('get', 'tenant', '-n', 'tenant-vellum', 'nordline', '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].status}')).stdout).toBe('True');
    // golden 01: «The Tenant "dev" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 3 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace tenant-c2rec-acme (it allows 1, 0 already allocated to other sub-tenants, 0 currently in use by its pool); …»
    const more = await k('patch', 'tenant', '-n', 'tenant-vellum-nordline', 'dev', '--type', 'merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"3","memory":"4Gi","storage":"20Gi","pods":"10"}}}', ...AS_CUSTOMER);
    expect(more.code).toBe(1);
    expect(more.out).toContain('The Tenant "dev" is invalid: spec.resourceQuotas[cpu]: Forbidden: requested 3 exceeds the remaining "cpu" quota of 1 of the tenant owning namespace tenant-vellum-nordline (it allows 1, 0 already allocated to other sub-tenants, 0 currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left');
    // golden 01: the return to 6 CPU → «tenant-quota-allocated requests.cpu: 0/400m, … limits.cpu: 0/4»
    expect((await k('patch', 'tenant', '-n', 'tenant-vellum', 'nordline', '--type', 'merge', '-p', '{"spec":{"resourceQuotas":{"cpu":"6","memory":"12Gi","storage":"60Gi"}}}')).out).toBe('tenant.apps.cozystack.io/nordline patched\n');
    await until('pool back', async () => (await hard('tenant-vellum-nordline', 'tenant-quota-allocated'))?.['limits.cpu'] === '4', 180_000);
    expect((await hard('tenant-vellum-nordline', 'tenant-quota-allocated'))!['requests.cpu']).toBe('400m');
  }, 600_000);
});
