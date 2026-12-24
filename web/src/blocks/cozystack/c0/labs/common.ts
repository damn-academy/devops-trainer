// Helpers and manifests shared by the C0 labs. Manifests are those of
// goldens/1.8.0/yaml; checks read CozyFacts (engine/cozystack-kw/lab-types.ts).

import { bi, type Bi } from '../../../../core/i18n';
import type { AppFact, CozyFacts, LabSetup, TypedFact } from '../../../../engine/cozystack-kw/lab-types';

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

/**
 * Lab 4b, the part «Заказ, который не стал готовым»: an order whose instance
 * asks for more CPU than tenant academy has (quota 8). The bootstrap job's pod
 * is refused with `exceeded quota` (goldens/1.8.0 transcript 08, the same
 * refusal in tenant teama), and lowering `resources.cpu` lets the job start.
 */
export const POSTGRES_LEDGER = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ledger
  namespace: tenant-academy
spec:
  replicas: 1
  size: 1Gi
  resources:
    cpu: "12"
    memory: 2Gi
`;

/** The manifests of the exam's diagnosis task (exam.ts, stuckTask), laid out in the home folder of the exam platform: each asks for more CPU or memory than any variant of the exam tenant's quota. */
export const STUCK_FILES: Record<string, string> = {
  'payroll.yaml': `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: payroll
  namespace: tenant-exam
spec:
  replicas: 1
  size: 1Gi
  resources:
    cpu: "12"
    memory: 1Gi
`,
  'invoices.yaml': `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: invoices
  namespace: tenant-exam
spec:
  replicas: 1
  size: 1Gi
  resources:
    cpu: "1"
    memory: 32Gi
`,
};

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

// Manifests with blanks for the learner to fill in (lab files): the same
// objects as above with the values left out. A blank is an empty string, so
// a manifest sent unfilled creates nothing the lab did not ask for: a Tenant
// is refused by cozystack-api (its quota does not parse), and any other
// application is accepted but fails at the chart install, because the
// values schema is enforced by Helm, not by cozystack-api (v1.8.0
// pkg/registry/apps/application/rest.go validates names, quotas and memory
// only). The comments are in the language of the page.

export const TENANT_ACADEMY_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: academy
  namespace: tenant-root
spec:
  resourceQuotas:
    cpu: ""       # впишите: восемь процессоров
    memory: ""    # впишите: 16 ГиБ памяти, записывается как 16Gi
    storage: ""   # впишите: 60 ГиБ для томов
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: academy
  namespace: tenant-root
spec:
  resourceQuotas:
    cpu: ""       # fill in: eight CPUs
    memory: ""    # fill in: 16 GiB of memory, written as 16Gi
    storage: ""   # fill in: 60 GiB for volumes
`);

export const TENANT_TEAMA_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: teama
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: ""       # впишите: два процессора
    memory: ""    # впишите: 4 ГиБ памяти
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: teama
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: ""       # fill in: two CPUs
    memory: ""    # fill in: 4 GiB of memory
`);

/** goldens/1.8.0 transcript 08: a child tenant asking for more than academy has. */
export const TENANT_TOOBIG = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: toobig
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: "20"
    memory: 64Gi
`;

export const POSTGRES_REPORTS_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: ""    # впишите: один экземпляр, число без кавычек
  size: ""        # впишите: том 5 ГиБ для каждого экземпляра
  users:
    analyst: {}
  databases:
    reports:
      roles:
        admin:
        - analyst
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: ""    # fill in: one instance, a number without quotes
  size: ""        # fill in: a 5 GiB volume for each instance
  users:
    analyst: {}
  databases:
    reports:
      roles:
        admin:
        - analyst
`);

export const VM_DISK_CIRROS_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: cirros
  namespace: tenant-academy
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: ""         # впишите: 1 ГиБ
  storageClass: ""    # впишите: класс, который хранит копии тома на трёх узлах
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: cirros
  namespace: tenant-academy
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: ""         # fill in: 1 GiB
  storageClass: ""    # fill in: the class that keeps copies of the volume on three nodes
`);

export const VM_INSTANCE_DEMO_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: demo
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: ""    # впишите: u1.small, один vCPU и 2 ГиБ памяти
  instanceProfile: cirros
  disks:
  - name: ""          # впишите: имя созданного вами VMDisk
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: demo
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: ""    # fill in: u1.small, one vCPU and 2 GiB of memory
  instanceProfile: cirros
  disks:
  - name: ""          # fill in: the name of the VMDisk you created
`);

const SUFFIX: Record<string, number> = { m: 1e-3, k: 1e3, M: 1e6, G: 1e9, T: 1e12, Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40 };

/**
 * A Kubernetes quantity as a number (`1000m` → 1, `2Gi` → 2147483648), or NaN.
 * A quota written `cpu: 1000m` or `memory: 2048Mi` is the same quota as
 * `1` and `2Gi`, and the platform accepts every form.
 */
export function quantity(v: unknown): number {
  const m = /^\s*([0-9]*\.?[0-9]+)\s*(m|k|M|G|T|Ki|Mi|Gi|Ti)?\s*$/.exec(String(v ?? ''));
  return m ? Number(m[1]) * (m[2] ? SUFFIX[m[2]]! : 1) : NaN;
}

/** Whether two quantities are equal (`2Gi` and `2048Mi`). */
export const sameQuantity = (a: unknown, b: unknown) => {
  const x = quantity(a);
  return !Number.isNaN(x) && Math.abs(x - quantity(b)) < 1e-9 * Math.max(1, x);
};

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

/**
 * Applications of earlier C0 labs that later labs no longer use, removed so that the shared
 * tenant has room in its quota for what the next lab orders: every C0 lab after module 3 runs on
 * the course's one platform (#250), and a learner who went through the course in order had filled
 * academy's eight CPUs by module 5 (teama 2, teamb 1, orders 1, ledger and audit from lab 4b, the
 * machine demo), so the second machine's import and the live migration of module 6 waited for a
 * quota that never freed (persona round 24.12.2026). Returns the names removed, for the notice.
 */
export async function clearForQuota(s: LabSetup, apps: [plural: string, name: string, label: string][]): Promise<string[]> {
  const removed: string[] = [];
  for (const [plural, name, label] of apps) {
    const path = [`${plural}.apps.cozystack.io`, name, '-n', NS];
    if ((await s.kubectl(['get', ...path, '-o', 'name'])).code !== 0) continue;
    await s.kubectl(['delete', ...path, '--wait=false']);
    await s.until(`${plural}/${name} removed`, async () => (await s.kubectl(['get', ...path, '-o', 'name'])).code !== 0);
    removed.push(label);
  }
  return removed;
}

/** The databases of lab 4b («Тот же заказ через kubectl») that no later lab uses. */
export const LAB4B_DATABASES: [string, string, string][] = [['postgreses', 'reports', 'Postgres reports'], ['postgreses', 'ledger', 'Postgres ledger'], ['postgreses', 'audit', 'Postgres audit']];

/** The notice of a lab that removed applications of earlier labs to make room in the quota. */
export function clearedNotice(removed: string[], ru: string, en: string): Bi {
  const list = removed.join(', ');
  return bi(
    `Лабораторная удалила из тенанта academy приложения прошлых лабораторных (${list}), ${ru}. Файлы манифестов в домашней папке остались.`,
    `The lab deleted applications of earlier labs (${list}) from the academy tenant ${en}. The manifest files in the home directory are still there.`,
  );
}
