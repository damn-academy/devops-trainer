import { afterEach, describe, expect, it } from 'vitest';
import { stateParts } from '../src/engine/cozystack-kw/ext';
import { startNodes } from '../src/engine/cozystack-kw/nodes';
import { startCnpg } from '../src/engine/cozystack-kw/cnpg';
import { startKubevirt } from '../src/engine/cozystack-kw/kubevirt';
import type { Kube } from '../src/engine/cozystack-kw/client';

const stops: (() => void)[] = [];
afterEach(async () => {
  stops.splice(0).forEach((stop) => stop());
  for (const key of ['nodes', 'cnpg', 'kubevirt']) await stateParts().get(key)!.load(undefined);
});

describe('E3 emulator state', () => {
  it('does not reset restored nodes or renew a powered-off node lease', async () => {
    const writes: string[] = [];
    const kube = {
      ensure: async (path: string) => { writes.push(path); return undefined; },
      merge: async (path: string) => { writes.push(path); return {}; },
      getOr: async (path: string) => path.includes('/nodes/') ? { status: { conditions: [{ type: 'Ready', status: 'True' }] } } : {},
      informer: () => () => {},
    } as unknown as Kube;
    await stateParts().get('nodes')!.load({ down: ['srv2'], ipNext: [['srv1', 23]], volumes: 7 });
    const sim = await startNodes(kube);
    stops.push(() => sim.stop());
    expect(sim.failed()).toEqual(['srv2']);
    expect(writes.some((p) => p.endsWith('/nodes/srv1/status'))).toBe(false);
    expect(writes.some((p) => p.endsWith('/leases/srv2'))).toBe(false);
    expect(writes.some((p) => p.endsWith('/leases/srv1'))).toBe(true);
    expect(await stateParts().get('nodes')!.save()).toEqual({ down: ['srv2'], ipNext: [['srv1', 23]], volumes: 7 });
  });

  it('retains failovers and migration history without replaying transitions', async () => {
    const kube = { informer: () => () => {} } as unknown as Kube;
    await stateParts().get('cnpg')!.load([['tenant-root/postgres-db', { failovers: 2, switchovers: 1 }]]);
    await stateParts().get('kubevirt')!.load([['original-uid', { nodes: ['srv1', 'srv3'], migrations: 1, interrupted: false }]]);
    const cnpg = startCnpg(kube);
    const kv = startKubevirt(kube);
    stops.push(() => cnpg.stop(), () => kv.stop());
    expect(cnpg.history('tenant-root/postgres-db')).toEqual({ failovers: 2, switchovers: 1 });
    expect(kv.history('original-uid')).toEqual({ nodes: ['srv1', 'srv3'], migrations: 1, interrupted: false, vmMigrations: 1 });
  });
});
