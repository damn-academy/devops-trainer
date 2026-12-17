// Tenant quota usage against the real kube-apiserver and kube-controller-manager.
// The API server runs quota admission before it notices that a name is taken,
// so a create that ends in 409 still adds the object's requests to the
// ResourceQuota status until the controller's full resync. Emulators that
// "ensured" their pods and claims every round inflated the capstone tenant's
// usage to 799/800Gi and 12.72/12.8 CPU while the live objects held ~110Gi.
// Kube.ensure now looks before it creates.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { bootCozystack, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-quota-e2e');

const dir = process.env.COZYSTACK_KW;
const NS = 'tenant-academy';
describe.skipIf(!dir)('tenant quota usage', () => {
  let tab: CozystackTab;
  afterAll(() => tab?.stop());
  const used = async () => (await tab.client.get(`/api/v1/namespaces/${NS}/resourcequotas/tenant-quota`)).status?.used ?? {};
  const until = async (what: string, fn: () => Promise<boolean>, ms = 120_000) => {
    const end = Date.now() + ms;
    while (!await fn()) { if (Date.now() > end) throw new Error(`timed out: ${what}: ${JSON.stringify(await used())}`); await new Promise((r) => setTimeout(r, 500)); }
  };
  const pvc = { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { name: 'data-member', namespace: NS }, spec: { accessModes: ['ReadWriteOnce'], resources: { requests: { storage: '4Gi' } } } };
  const pod = { apiVersion: 'v1', kind: 'Pod', metadata: { name: 'member', namespace: NS }, spec: { containers: [{ name: 'etcd', image: 'etcd', resources: { requests: { cpu: '100m', memory: '128Mi' }, limits: { cpu: '200m', memory: '256Mi' } } }] } };

  it('boots and gives tenant academy a quota', async () => {
    vm.runInThisContext(readFileSync(`${dir}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((name) => WebAssembly.compile(readFileSync(`${dir}/${name}.wasm`))));
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmExecUrl: '', wasmModule: kube }, cozy, bundle: JSON.parse(readFileSync(`${dir}/cozystack-bundle.json`, 'utf8')), stepMs: 200 });
    const r = await tab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'academy' }, spec: { resourceQuotas: { cpu: '8', memory: '16Gi', storage: '60Gi' } } }) });
    expect(r.status, await r.clone().text()).toBe(201);
    await until('tenant-quota', async () => !!(await tab.client.getOr(`/api/v1/namespaces/${NS}/resourcequotas/tenant-quota`))?.status?.used);
  }, 300_000);

  it('a create that ends in 409 still charges the quota (the API server behaviour this guards against)', async () => {
    await tab.client.create(`/api/v1/namespaces/${NS}/persistentvolumeclaims`, pvc);
    await until('one claim counted', async () => (await used())['requests.storage'] === '4Gi');
    for (let i = 0; i < 5; i++) await tab.client.create(`/api/v1/namespaces/${NS}/persistentvolumeclaims`, pvc).catch(() => {});
    expect((await used())['requests.storage']).not.toBe('4Gi');
    // Only the controller's resync (or a change of a claim) brings it back; delete and wait for a clean start.
    await tab.client.del(`/api/v1/namespaces/${NS}/persistentvolumeclaims/data-member`);
    await until('usage back to zero', async () => (await used())['requests.storage'] === '0', 360_000);
  }, 420_000);

  it('ensuring an existing claim and pod every round leaves the usage equal to the live objects', async () => {
    await tab.client.ensure(`/api/v1/namespaces/${NS}/persistentvolumeclaims`, pvc);
    await tab.client.ensure(`/api/v1/namespaces/${NS}/pods`, pod);
    await until('claim and pod counted', async () => { const u = await used(); return u['requests.storage'] === '4Gi' && u['requests.cpu'] === '100m'; });
    for (let i = 0; i < 20; i++) {
      expect(await tab.client.ensure(`/api/v1/namespaces/${NS}/persistentvolumeclaims`, pvc)).toBeUndefined();
      expect(await tab.client.ensure(`/api/v1/namespaces/${NS}/pods`, pod)).toBeUndefined();
    }
    const u = await used();
    expect(u['requests.storage']).toBe('4Gi');
    expect(u['requests.cpu']).toBe('100m');
  }, 180_000);
});
