// The worker machines of tenant clusters over time, for the C2 facts
// (C2-DESIGN «Факты для проверок», clusters: machine history). A rolling
// upgrade of a pool replaces its Machines one by one (controller.ts: maxSurge
// 1, the old worker stays until its replacement is ready), and the check of
// lab c2.cluster-upgrade reads from this record that the new node came up
// before the old one left. The record survives a reload with the platform.

import { apiPath, type Obj } from '../client';
import { registerEmulator, registerState } from '../ext';

const CAPI = 'cluster.x-k8s.io/v1beta1';

export interface MachineRecord { ns: string; cluster: string; name: string; pool: string; version: string; created: number; running?: number; deleted?: number }

const machines = new Map<string, MachineRecord>();

export function machineHistory(): MachineRecord[] { return [...machines.values()].map((m) => ({ ...m })); }

/** Folds one listing of Machines into the record: new ones appear, Running is stamped once, missing ones are marked deleted. */
export function observeMachines(items: Obj[], at: number): void {
  const seen = new Set<string>();
  for (const m of items) {
    const key = `${m.metadata.namespace}/${m.metadata.name}`;
    seen.add(key);
    let r = machines.get(key);
    if (!r) {
      r = { ns: m.metadata.namespace, cluster: m.spec?.clusterName ?? m.metadata.labels?.['cluster.x-k8s.io/cluster-name'] ?? '', name: m.metadata.name, pool: m.metadata.labels?.['cluster.x-k8s.io/deployment-name'] ?? m.metadata.ownerReferences?.find((o: Obj) => o.kind === 'MachineDeployment')?.name ?? '', version: m.spec?.version ?? '', created: at };
      machines.set(key, r);
    }
    if (m.status?.phase === 'Running' && r.running === undefined) r.running = at;
    if (m.metadata.deletionTimestamp && r.deleted === undefined) r.deleted = at;
  }
  for (const [key, r] of machines) if (!seen.has(key) && r.deleted === undefined) r.deleted = at;
}

registerEmulator('machine-history', ({ client, stepMs }) => {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    const list = await client.getOr(apiPath(CAPI, 'machines'));
    if (list) observeMachines(list.items ?? [], Date.now());
  };
  const timer = setInterval(() => void tick().catch(() => {}), stepMs ?? 1000);
  return { name: 'machine-history', stop() { stopped = true; clearInterval(timer); } };
});

registerState('machine-history', {
  async save() { return machineHistory(); },
  async load(data) { machines.clear(); for (const r of (data as MachineRecord[]) ?? []) machines.set(`${r.ns}/${r.name}`, r); },
});
