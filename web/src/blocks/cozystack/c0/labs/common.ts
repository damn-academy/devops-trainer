// Helpers and manifests shared by the C0 labs. Manifests are those of
// goldens/1.8.0/yaml; checks read CozyFacts (engine/cozystack-kw/lab-types.ts).

import type { AppFact, CozyFacts, TypedFact } from '../../../../engine/cozystack-kw/lab-types';

export const NS = 'tenant-academy';

export const TENANT_ACADEMY = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: academy
  namespace: tenant-root
spec:
  resourceQuotas:
    cpu: "8"
    memory: 16Gi
    storage: 60Gi
`;

export const TENANT_TEAMA = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: teama
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
`;

export const POSTGRES_ORDERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  resourcesPreset: t1.micro
`;

export const POSTGRES_REPORTS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: 1
  size: 5Gi
`;

export const VM_DISK_CIRROS = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: cirros
  namespace: tenant-academy
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;

export const VM_INSTANCE_DEMO = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: demo
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: u1.small
  instanceProfile: cirros
  disks:
  - name: cirros
`;

/** A command the learner typed that succeeded and matches `line`, whose output has every one of `out`. */
export function typedOk(c: CozyFacts, line: RegExp, out: (string | RegExp)[] = [], who?: string): TypedFact | undefined {
  return c.typed.find((t) => t.exit === 0 && line.test(t.line) && (!who || t.who === who) && out.every((o) => (typeof o === 'string' ? t.out.includes(o) : o.test(t.out))));
}

export function app(c: CozyFacts, kind: string, name: string, ns = NS): AppFact | undefined {
  return c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns && !a.deleting);
}

export const isTrue = (a: AppFact | undefined, cond: 'ready' | 'workloadsReady' = 'ready') => a?.[cond]?.status === 'True';

export const release = (c: CozyFacts, name: string, ns = NS) => c.releases.find((r) => r.name === name && r.ns === ns);

export const allNodesReady = (c: CozyFacts) => c.nodes.length === 3 && c.nodes.every((n) => n.ready && !n.off);

/** A live (not deleting, not finished) pod. */
export const livePods = (c: CozyFacts) => c.pods.filter((p) => !p.deleting && p.phase !== 'Succeeded' && p.phase !== 'Failed');
