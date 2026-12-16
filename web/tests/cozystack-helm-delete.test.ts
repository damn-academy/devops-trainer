import { describe, expect, it } from 'vitest';
import { startHelmEmulator, type Bundle } from '../src/engine/cozystack-kw/helm';
import type { Kube, Obj } from '../src/engine/cozystack-kw/client';

describe('E3 Helm deletion during reconciliation', () => {
  for (const chart of ['postgres', 'vm-instance', 'redis']) it(`does not lose deletion of ${chart} during apply`, async () => {
    let event: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void;
    let unblock!: () => void;
    let applying!: () => void;
    const started = new Promise<void>((resolve) => { applying = resolve; });
    const gate = new Promise<void>((resolve) => { unblock = resolve; });
    let hr: Obj = { metadata: { name: `${chart}-db`, namespace: 'tenant-root', generation: 1, finalizers: ['finalizers.fluxcd.io'] }, spec: { chartRef: { name: `cozystack-${chart}-application-default-${chart}` } } };
    const commands: string[][] = [];
    const kube = {
      // The emulator also watches Secrets and ConfigMaps for valuesFrom (E1).
      informer: (path: string, cb: typeof event) => { if (path.includes('helmreleases')) event = cb; return () => {}; },
      getOr: async () => structuredClone(hr),
      get: async () => ({ items: [] }),
      merge: async (_path: string, patch: Obj) => {
        if (patch.metadata) hr = { ...hr, metadata: { ...hr.metadata, ...patch.metadata } };
        return hr;
      },
      del: async () => {},
    } as unknown as Kube;
    const bundle = { charts: { [chart]: { prefix: `${chart}-`, manifest: 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: child\n' } }, tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' } } as unknown as Bundle;
    const emulator = startHelmEmulator(kube, async (args) => {
      commands.push(args);
      if (args[0] === 'apply') { applying(); await gate; }
      return { code: 0, stdout: '', stderr: '' };
    }, bundle, '1.8.0');
    try {
      event!('ADDED', structuredClone(hr));
      await started;
      hr.metadata.deletionTimestamp = new Date().toISOString();
      event!('MODIFIED', structuredClone(hr));
      unblock();
      await expect.poll(() => commands.some((args) => args[0] === 'delete'), { timeout: 2000 }).toBe(true);
      await expect.poll(() => hr.metadata.finalizers).toEqual([]);
    } finally { emulator.stop(); }
  });
});
