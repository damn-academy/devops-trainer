// c1.change-app starts with orders alone in tenant academy: the database
// reports that c1.own-tenant leaves takes the CPUs of tenant-quota-allocated,
// and in the full walk the upgrade's init job was refused (6 of 6 CPUs).
import { describe, expect, it } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { LabSetup } from '../src/engine/cozystack-kw/lab-types';

const ready = { conditions: [{ type: 'Ready', status: 'True' }, { type: 'WorkloadsReady', status: 'True' }] };
function fakeSetup(): { p: LabSetup; objects: Map<string, Record<string, unknown>> } {
  const objects = new Map<string, Record<string, unknown>>([
    ['postgreses.apps.cozystack.io/orders', { spec: { resourcesPreset: 't1.micro', size: '2Gi', users: { web: {}, report: {} }, databases: { orders: { roles: { readonly: ['report'] } } } }, status: ready }],
    ['postgreses.apps.cozystack.io/reports', { spec: { resources: { cpu: '4' } }, status: ready }],
  ]);
  const p = {
    files: {}, reached: [],
    setEnv() {},
    async sql() {},
    async until(_what: string, fn: () => Promise<boolean>) { for (let i = 0; i < 50; i++) if (await fn()) return; throw new Error(`timed out: ${_what}`); },
    async kubectl(args: string[]) {
      const [verb, kind] = args;
      const name = args.find((a, i) => i > 1 && !a.startsWith('-') && args[i - 1] !== '-n' && args[i - 1] !== '-o' && args[i - 1] !== '-p' && args[i - 1] !== '--type');
      const key = `${kind}/${name}`;
      if (verb === 'get' && kind === 'secret') return { code: 0, stdout: btoa('pw'), stderr: '' };
      if (verb === 'create' && kind === '--raw') return { code: 0, stdout: '{"password":"pw"}', stderr: '' };
      if (verb === 'get') return objects.has(key) ? { code: 0, stdout: JSON.stringify(objects.get(key)), stderr: '' } : { code: 1, stdout: '', stderr: 'NotFound' };
      if (verb === 'delete') { objects.delete(key); return { code: 0, stdout: '', stderr: '' }; }
      return { code: 0, stdout: '', stderr: '' };
    },
  } as unknown as LabSetup;
  return { p, objects };
}

describe('c1.change-app setup', () => {
  it('removes the database reports left by c1.own-tenant', async () => {
    const { p, objects } = fakeSetup();
    await C1_LABS['c1.change-app'].setup!(p);
    expect(objects.has('postgreses.apps.cozystack.io/reports')).toBe(false);
    expect(objects.has('postgreses.apps.cozystack.io/orders')).toBe(true);
  }, 30_000);
});
