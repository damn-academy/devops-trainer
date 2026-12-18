// Lazy operator CRDs. Every CRD costs kube-apiserver memory and start-up
// time in proportion to its schema: the 70 CRDs of the C1 catalog held about
// 250 MB of the Go heap and made a fresh boot spend 43 s establishing them
// (C1-STATUS.md, memory). The tab therefore registers the CRDs of a catalog
// operator when a release first renders an object of that operator's API
// groups, before Helm applies it, the way a platform installs an operator's
// package before its first application. Everything the boot itself needs
// (Cozystack, Flux, CloudNativePG, KubeVirt, backups, COSI) stays eager.

import { apisChanged } from './client';

type Kubectl = (args: string[], stdin?: string) => Promise<{ code: number; stdout: string; stderr: string }>;

/**
 * Groups registered together: an operator's own groups, and for tenant
 * clusters the Cluster API, Kamaji and etcd-operator groups whose objects
 * the controllers create from one another.
 */
export const CRD_FAMILIES: readonly (readonly string[])[] = [
  ['psmdb.percona.com'],
  ['kafka.strimzi.io'],
  ['rabbitmq.com'],
  ['k8s.mariadb.com'],
  ['clickhouse.altinity.com', 'clickhouse-keeper.altinity.com'],
  ['databases.spotahome.com'],
  ['kamaji.clastix.io', 'cluster.x-k8s.io', 'infrastructure.cluster.x-k8s.io', 'controlplane.cluster.x-k8s.io', 'etcd-operator.cozystack.io'],
];

/**
 * The family a catalog chart needs before it renders: kafka's templates
 * `lookup` their own Kafka object, which fails while its kind is unknown.
 */
export const CHART_GROUPS: Readonly<Record<string, string>> = {
  mongodb: 'psmdb.percona.com', kafka: 'kafka.strimzi.io', rabbitmq: 'rabbitmq.com', mariadb: 'k8s.mariadb.com',
  clickhouse: 'clickhouse.altinity.com', redis: 'databases.spotahome.com', kubernetes: 'kamaji.clastix.io', 'kubernetes-nodes': 'kamaji.clastix.io',
};

const familyOf = new Map<string, number>(CRD_FAMILIES.flatMap((groups, i) => groups.map((g) => [g, i] as const)));

const crdGroup = (doc: string) => /^ {2}group:\s*["']?([^\s"']+)/m.exec(doc)?.[1] ?? '';
const crdName = (doc: string) => /^metadata:[ \t]*\n(?: {2}.*\n| {4,}.*\n)*? {2}name:[ \t]*["']?([^\s"']+)/m.exec(doc)?.[1] ?? '';

/** Splits the bundle's CRDs into the ones the boot registers and the lazy families. */
export function splitCrds(crds: string): { eager: string[]; lazy: Map<number, string[]> } {
  const eager: string[] = [];
  const lazy = new Map<number, string[]>();
  for (const doc of crds.split(/^---\s*$/m).map((d) => d.trim()).filter(Boolean)) {
    const family = familyOf.get(crdGroup(doc));
    if (family === undefined) eager.push(doc);
    else lazy.set(family, [...(lazy.get(family) ?? []), doc]);
  }
  return { eager, lazy };
}

/** The API groups of rendered documents (`apiVersion: <group>/<version>`). */
export function documentGroups(docs: string[]): Set<string> {
  const groups = new Set<string>();
  for (const d of docs) {
    const m = /^apiVersion:\s*["']?([^/\s"']+)\//m.exec(d);
    if (m) groups.add(m[1]);
  }
  return groups;
}

export interface LazyCrds {
  /** Registers the families of these documents' groups and waits until their CRDs are Established. */
  ensureFor(docs: string[]): Promise<void>;
  /** Registers the family of one API group. */
  ensureGroup(group: string): Promise<void>;
  /** Families registered by this tab (or found registered after a restore). */
  installed(): string[];
}

export function lazyCrds(families: Map<number, string[]>, kubectl: Kubectl, log: (s: string) => void = () => {}): LazyCrds {
  const done = new Map<number, Promise<void>>();
  const ensureFamily = (family: number): Promise<void> => {
    const docs = families.get(family);
    if (!docs?.length) return Promise.resolve();
    let p = done.get(family);
    if (!p) {
      p = (async () => {
        const names = docs.map(crdName);
        const created = await kubectl(['create', '-f', '-'], docs.join('\n---\n'));
        // After a restore the saved store already has them.
        const other = created.stderr.split('\n').filter((l) => l.trim() && !/AlreadyExists|already exists|Warning:/.test(l));
        if (created.code !== 0 && other.length) throw new Error(`CRDs of ${CRD_FAMILIES[family].join(', ')}: ${other.join('\n')}`);
        const ready = await kubectl(['wait', '--for=condition=Established', '--timeout=120s', ...names.map((n) => `crd/${n}`)]);
        if (ready.code !== 0) throw new Error(`CRDs of ${CRD_FAMILIES[family].join(', ')} not established: ${ready.stderr}`);
        log(`registered the CRDs of ${CRD_FAMILIES[family].join(', ')}`);
        apisChanged();
      })();
      done.set(family, p);
      // A failed registration is retried by the next release that needs it.
      p.catch(() => done.delete(family));
    }
    return p;
  };
  return {
    async ensureFor(docs) {
      const wanted = new Set<number>();
      for (const g of documentGroups(docs)) { const f = familyOf.get(g); if (f !== undefined) wanted.add(f); }
      await Promise.all([...wanted].map(ensureFamily));
    },
    ensureGroup(group) {
      const f = familyOf.get(group);
      return f === undefined ? Promise.resolve() : ensureFamily(f);
    },
    installed: () => [...done.keys()].map((f) => CRD_FAMILIES[f][0]),
  };
}
