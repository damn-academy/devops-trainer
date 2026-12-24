import { describe, expect, it, vi } from 'vitest';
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
      // helm-controller events of the release (helmEvent).
      create: async () => ({}),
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

describe('helm-controller retries of a failing release', () => {
  it('backs off instead of re-rendering a broken chart every few seconds', async () => {
    vi.useFakeTimers();
    let event!: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void;
    let hr: Obj = { metadata: { name: 'redis-cache', namespace: 'tenant-root', generation: 1, finalizers: ['finalizers.fluxcd.io'] }, spec: { chartRef: { name: 'cozystack-redis-application-default-redis' } } };
    const kube = {
      informer: (path: string, cb: typeof event) => { if (path.includes('helmreleases')) event = cb; return () => {}; },
      getOr: async () => structuredClone(hr),
      get: async () => ({ items: [] }),
      merge: async (_path: string, patch: Obj) => { if (patch.status) hr = { ...hr, status: { ...hr.status, ...patch.status } }; return hr; },
      del: async () => {},
      // helm-controller events of the release (helmEvent).
      create: async () => ({}),
    } as unknown as Kube;
    let applies = 0;
    const bundle = { charts: { redis: { prefix: 'redis-', manifest: 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: child\n' } }, tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' } } as unknown as Bundle;
    const emulator = startHelmEmulator(kube, async (args) => {
      if (args[0] === 'apply') { applies++; throw new Error('The Deployment "ui" is invalid: image: Required value'); }
      return { code: 0, stdout: '', stderr: '' };
    }, bundle, '1.8.0');
    try {
      event('ADDED', structuredClone(hr));
      await vi.advanceTimersByTimeAsync(10 * 60_000);
      // 10 s, 20 s, 40 s, … capped at 5 minutes: about 7 attempts in 10 minutes, not 60.
      expect(applies).toBeGreaterThan(2);
      expect(applies).toBeLessThan(12);
    } finally { emulator.stop(); vi.useRealTimers(); }
  });
});

describe('deleting a release whose Helm action is in flight', () => {
  // Live v1.8.0 (golden workshop-2026-12-23/02-oversized-order-fix.txt:91–111): a database
  // stuck on its initdb job was deleted during the 'upgrade' action and stayed listed for six
  // minutes; helm-controller uninstalled it only after that action had timed out.
  it('uninstalls only after the running action ends, not at the moment of deletion', async () => {
    vi.useFakeTimers();
    let event!: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void;
    let hr: Obj = { metadata: { name: 'postgres-reports', namespace: 'tenant-academy', generation: 1, finalizers: ['finalizers.fluxcd.io'] }, spec: { chartRef: { name: 'cozystack-redis-application-default-redis' }, install: { timeout: '10m0s' } } };
    const deletes: string[][] = [];
    const kube = {
      informer: (path: string, cb: typeof event) => { if (path.includes('helmreleases')) event = cb; return () => {}; },
      // The CloudNativePG Cluster never becomes Ready: its initdb job is refused by the quota.
      getOr: async (path: string) => path.includes('/clusters/') ? { metadata: { name: 'postgres-reports', namespace: 'tenant-academy' }, spec: { instances: 1 }, status: { conditions: [] } } : structuredClone(hr),
      get: async () => ({ items: [] }),
      merge: async (_path: string, patch: Obj) => {
        if (patch.metadata) hr = { ...hr, metadata: { ...hr.metadata, ...patch.metadata } };
        if (patch.status) hr = { ...hr, status: { ...hr.status, ...patch.status } };
        return hr;
      },
      del: async () => {},
      create: async () => ({}),
    } as unknown as Kube;
    const manifest = 'apiVersion: postgresql.cnpg.io/v1\nkind: Cluster\nmetadata:\n  name: postgres-reports\nspec:\n  instances: 1\n';
    const bundle = { charts: { redis: { prefix: 'redis-', manifest } }, tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' } } as unknown as Bundle;
    const emulator = startHelmEmulator(kube, async (args) => {
      if (args[0] === 'delete') deletes.push(args);
      return { code: 0, stdout: '', stderr: '' };
    }, bundle, '1.8.0');
    try {
      event('ADDED', structuredClone(hr));
      await vi.advanceTimersByTimeAsync(2 * 60_000);
      expect(hr.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.message).toBe("Running 'install' action with timeout of 10m0s");
      hr.metadata.deletionTimestamp = new Date().toISOString();
      event('MODIFIED', structuredClone(hr));
      await vi.advanceTimersByTimeAsync(5 * 60_000);
      // Still being deleted: the finalizer holds the release, nothing was uninstalled.
      expect(deletes).toEqual([]);
      expect(hr.metadata.finalizers).toEqual(['finalizers.fluxcd.io']);
      await vi.advanceTimersByTimeAsync(4 * 60_000);
      expect(deletes.length).toBeGreaterThan(0);
      expect(hr.metadata.finalizers).toEqual([]);
    } finally { emulator.stop(); vi.useRealTimers(); }
  });
});
