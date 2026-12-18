// GC regression uses the real kube-controller-manager and aggregated API.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { bootCozystack, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-gc');

const dir = process.env.COZYSTACK_KW;
describe.skipIf(!dir)('E3 dependency graph GC', () => {
  let tab: CozystackTab;
  afterAll(() => tab?.stop());
  it('collects children across repeated owner deletion without a discovery resync', async () => {
    vm.runInThisContext(readFileSync(`${dir}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((name) => WebAssembly.compile(readFileSync(`${dir}/${name}.wasm`))));
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmExecUrl: '', wasmModule: kube }, cozy, bundle: JSON.parse(readFileSync(`${dir}/cozystack-bundle.json`, 'utf8')), stepMs: 10, onLog: (line) => console.log(line) });
    // Cozystack v1.8.0 pkg/registry/core/tap/rest.go formerly emitted ADDED
    // events but no terminating bookmark, blocking the native GC graph sync.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 5000);
    let bookmark = false;
    try {
      const response = await tab.fetch('/apis/core.cozystack.io/v1alpha1/taps?watch=true&sendInitialEvents=true&allowWatchBookmarks=true&resourceVersion=0&resourceVersionMatch=NotOlderThan', { signal: abort.signal });
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffered = '';
      while (!bookmark) {
        const { done, value } = await reader.read();
        if (done) break;
        buffered += decoder.decode(value, { stream: true });
        let newline: number;
        while ((newline = buffered.indexOf('\n')) >= 0) {
          const event = JSON.parse(buffered.slice(0, newline));
          buffered = buffered.slice(newline + 1);
          if (event.type === 'BOOKMARK' && event.object.metadata.annotations?.['k8s.io/initial-events-end'] === 'true') bookmark = true;
        }
      }
      await reader.cancel();
    } finally { clearTimeout(timer); abort.abort(); }
    expect(bookmark, 'Tap WatchList must terminate its initial events').toBe(true);
    // Run after all aggregated discovery has registered, but before the next
    // dependency-graph discovery resync. Kubernetes GC follows UIDs, not names.
    for (let cycle = 0; cycle < 3; cycle++) {
      const name = `gc-owner-${cycle}`;
      const owner = await tab.client.create('/api/v1/namespaces/default/configmaps', { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name } });
      const child = await tab.client.create('/api/v1/namespaces/default/configmaps', { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: `${name}-child`, ownerReferences: [{ apiVersion: 'v1', kind: 'ConfigMap', name, uid: owner.metadata.uid, controller: true, blockOwnerDeletion: true }] } });
      await tab.client.del(`/api/v1/namespaces/default/configmaps/${name}`);
      const started = Date.now();
      while (await tab.client.getOr(`/api/v1/namespaces/default/configmaps/${child.metadata.name}`)) {
        expect(Date.now() - started, `GC cycle ${cycle}: dependency graph did not sync`).toBeLessThan(20_000);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      console.log(`GC cycle ${cycle}: ${Date.now() - started} ms`);
    }
  }, 180_000);
  it('collects the real Postgres and VM children before the next reconciliation cycle', async () => {
    const ns = 'tenant-root';
    const wait = async (check: () => Promise<boolean>, ms = 60_000) => {
      const end = Date.now() + ms;
      while (!await check()) {
        if (Date.now() > end) throw new Error('application children did not converge');
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    };
    const app = (plural: string, name?: string) => `/apis/apps.cozystack.io/v1alpha1/namespaces/${ns}/${plural}${name ? `/${name}` : ''}`;
    for (let cycle = 0; cycle < 2; cycle++) {
      const name = 'gc-repeat';
      for (const [plural, kind, spec] of [
        ['postgreses', 'Postgres', { replicas: 1, size: '1Gi' }],
        ['vmdisks', 'VMDisk', { source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } }, storage: '2Gi', storageClass: 'replicated' }],
        ['vminstances', 'VMInstance', { runStrategy: 'Always', instanceType: 'u1.small', instanceProfile: 'cirros', disks: [{ name }] }],
      ] as const) {
        await tab.client.create(app(plural), { apiVersion: 'apps.cozystack.io/v1alpha1', kind, metadata: { name }, spec });
        await wait(async () => (await tab.client.get(app(plural, name))).status?.conditions?.some((condition: { type: string; status: string }) => condition.type === 'Ready' && condition.status === 'True'));
      }
      for (const plural of ['vminstances', 'postgreses', 'vmdisks']) await tab.client.del(app(plural, name));
      const started = Date.now();
      await wait(async () => {
        const collections = [
          `/api/v1/namespaces/${ns}/pods`, `/api/v1/namespaces/${ns}/persistentvolumeclaims`, `/api/v1/namespaces/${ns}/services`,
          `/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters`, `/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachineinstances`, `/apis/cdi.kubevirt.io/v1beta1/namespaces/${ns}/datavolumes`,
        ];
        const items = (await Promise.all(collections.map((path) => tab.client.get(path)))).flatMap((list) => list.items);
        // Cozystack v1.8.0 postgres/templates/collation-repair.yaml: starter
        // hook Jobs use before-hook-creation and TTL 3600, not hook-succeeded.
        // Their live, deliberately retained Jobs still own their completed pods.
        const jobs = (await tab.client.get(`/apis/batch/v1/namespaces/${ns}/jobs`)).items;
        const retainedHooks = new Set(jobs.filter((job: { metadata: { annotations?: Record<string, string> }; spec?: { ttlSecondsAfterFinished?: number } }) =>
          job.metadata.annotations?.['helm.sh/hook'] && job.metadata.annotations['helm.sh/hook-delete-policy'] === 'before-hook-creation' && job.spec?.ttlSecondsAfterFinished === 3600,
        ).map((job: { metadata: { uid: string } }) => job.metadata.uid));
        return !items.some((object) => object.metadata.name.includes(`-${name}`) &&
          !(object.status?.phase === 'Succeeded' && object.metadata.ownerReferences?.some((owner: { kind: string; uid: string }) => owner.kind === 'Job' && retainedHooks.has(owner.uid))));
      }, 20_000);
      console.log(`Application GC cycle ${cycle}: ${Date.now() - started} ms`);
    }
  }, 240_000);

});
