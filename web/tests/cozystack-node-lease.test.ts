// The virtual kubelets renew their node leases on a timer of their own: a
// slow pass that brings a node's pods back (a pod list and a status write per
// pod on a platform busy with earlier labs' applications) must not hold the
// renewals back, or the leases expire and the servers go NotReady in turn
// with nothing wrong (personas C1 round 2, 18.12.2026).

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Kube } from '../src/engine/cozystack-kw/client';
import { startNodes } from '../src/engine/cozystack-kw/nodes';

describe('node leases', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('are renewed every 5 s for all three servers while the heal pass hangs', async () => {
    vi.useFakeTimers();
    const renewals: string[] = [];
    let hang = false;
    const kube = {
      ensure: async () => ({}),
      merge: async (path: string) => { if (path.includes('/leases/')) renewals.push(path.split('/').at(-1)!); return {}; },
      del: async () => ({}),
      get: async () => ({ items: [] }),
      // The heal pass reads the Node and waits for ever once `hang` is set; the lease read answers at once.
      getOr: async (path: string) => {
        if (path.includes('/leases/')) return { spec: {} };
        if (hang) return new Promise(() => {});
        return { status: { conditions: [{ type: 'Ready', status: 'True' }] } };
      },
      informer: () => () => {},
    } as unknown as Kube;
    const sim = await startNodes(kube);
    hang = true;
    renewals.length = 0;
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.advanceTimersByTimeAsync(5_000);
    for (const n of ['srv1', 'srv2', 'srv3']) expect(renewals.filter((x) => x === n).length, n).toBeGreaterThanOrEqual(3);
    sim.stop();
  });
});
