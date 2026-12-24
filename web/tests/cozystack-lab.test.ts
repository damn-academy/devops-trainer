// Unit tests of the Cozystack lab stage's pieces that need no platform: the
// facts helpers, the recorder, the CirrOS console, the tenant objects, and
// every goal of every C0 lab on hand-made facts (each goal is false on an
// empty platform and true on a state that reaches it).

import { describe, expect, it } from 'vitest';
import { C0_LABS } from '../src/blocks/cozystack/c0/labs';
import { mebi, milli, pluralOf, podRequests } from '../src/engine/cozystack-kw/facts';
import { GuestConsole } from '../src/engine/cozystack-kw/guest';
import type { AppFact, CozyFacts, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';
import { orderedByConsole, orderedByKubectl } from '../src/engine/cozystack-kw/record';
import { tenantNamespace, tenantObjects, tenantQuota } from '../src/engine/cozystack-kw/tenant';
import { computePools, enforcedHard, formatLike, milliOf, ownedNamespace } from '../src/engine/cozystack-kw/quota';
import { packageStatus, platformPackageSource, sourceStatus } from '../src/engine/cozystack-kw/packages';
import { QUOTA_REFUSAL } from '../src/blocks/cozystack/c0/labs/tenant';

const NODES = ['srv1', 'srv2', 'srv3'];
const T = { status: 'True' as const };

function empty(): CozyFacts {
  return {
    nodes: NODES.map((name) => ({ name, ready: true, unschedulable: false, off: false, cpu: 8000, memoryMi: 16384, cpuRequested: 0, memoryRequestedMi: 0, pods: 0, volumes: 0 })),
    tenants: [{ name: 'root', parentNs: 'tenant-root', namespace: 'tenant-root', ready: true, quotas: {}, nsExists: true, nsLabels: {}, quotaObject: null }],
    apps: [], releases: [{ name: 'tenant-root', ns: 'tenant-root', ready: T }], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [],
    storageClasses: ['local', 'replicated'], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] },
  };
}

const typed = (line: string, out: string, who = 'platform-admin', exit = 0): TypedFact => ({ line, out, who, exit, at: 1 });
const pgApp = (name: string, extra: Partial<AppFact> = {}): AppFact => ({ kind: 'Postgres', name, ns: 'tenant-academy', ready: T, workloadsReady: T, spec: {}, managers: [], deleting: false, ...extra });

/** A state in which every goal of the lab is reached (done: the goals reached before, for goals that depend on earlier ones). */
const REACHED: Record<string, () => CozyFacts> = {
  'c0.first-look': () => ({
    ...empty(),
    typed: [
      typed('kubectl get nodes -o wide', 'NAME STATUS\nsrv1 Ready\nsrv2 Ready\nsrv3 Ready\n'),
      typed('kubectl describe node srv1', 'Name: srv1\nAllocatable:\n  cpu: 8\n'),
      typed('kubectl get applicationdefinitions', 'NAME AGE\npostgres     1m\nvm-instance  1m\n'),
      typed('kubectl api-resources --api-group=apps.cozystack.io', 'postgreses ...\ntenants ...\n'),
    ],
    console: { requests: [{ method: 'GET', path: '/apis/cozystack.io/v1alpha1/applicationdefinitions', who: 'platform-admin', at: 2 }], pages: [{ path: '/marketplace', who: 'platform-admin', at: 2 }] },
  }),
  'c0.inspect': () => ({
    ...empty(),
    typed: [
      typed('kubectl get storageclass', 'NAME PROVISIONER\nlocal (default) linstor\nreplicated linstor\n'),
      typed('kubectl get crd | grep cozystack.io', 'applicationdefinitions.cozystack.io 2026\n'),
      typed('kubectl get packages.cozystack.io', 'NAME VARIANT READY STATUS\ncozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)\n'),
      typed('kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml', 'spec:\n  variants:\n  - dependsOn:\n    - cozystack.networking\n    - cozystack.postgres-operator\n'),
      typed('kubectl get hr -n tenant-root tenant-root', 'NAME AGE READY STATUS\ntenant-root   5m    True    Helm install succeeded\n'),
      typed('kubectl explain postgres.spec', 'FIELDS:\n  replicas <integer>\n  size <string>\n'),
    ],
  }),
  'c0.tenant': () => {
    const f = empty();
    f.tenants.push(
      { name: 'academy', parentNs: 'tenant-root', namespace: 'tenant-academy', ready: true, quotas: { cpu: '8', memory: '16Gi', storage: '60Gi' }, nsExists: true, nsLabels: { 'namespace.cozystack.io/ingress': 'tenant-root' }, quotaObject: { 'limits.cpu': '8', 'limits.memory': '16Gi', 'requests.storage': '60Gi' } },
      { name: 'teama', parentNs: 'tenant-academy', namespace: 'tenant-academy-teama', ready: true, quotas: { cpu: '2', memory: '4Gi' }, nsExists: true, nsLabels: {}, quotaObject: {}, allocatedQuota: { 'requests.storage': '60Gi' } },
      { name: 'teamb', parentNs: 'tenant-academy', namespace: 'tenant-academy-teamb', ready: true, quotas: { cpu: '1', memory: '2Gi' }, nsExists: true, nsLabels: {}, quotaObject: {} },
    );
    f.apps.push({ kind: 'Tenant', name: 'teama', ns: 'tenant-academy', ready: T, workloadsReady: null, spec: {}, managers: [], createdBy: 'dana@example.org', via: 'kubectl', deleting: false });
    f.typed.push(
      typed('kubectl get namespace tenant-academy --show-labels', 'tenant-academy Active 1m namespace.cozystack.io/ingress=tenant-root,x=y\n'),
      typed('kubectl get resourcequota -n tenant-academy', 'NAME REQUEST LIMIT\ntenant-quota requests.cpu: 0/800m\n'),
      typed('kubectl apply -f tenant-teama.yaml', 'Error from server (Forbidden): error when creating "STDIN": tenants.apps.cozystack.io "teama" is forbidden: User "erin@example.org" cannot create resource "tenants" in API group "apps.cozystack.io"\n', 'academy-admin', 1),
      typed('kubectl get resourcequota -n tenant-academy-teama', 'NAME REQUEST LIMIT\ntenant-quota-allocated requests.storage: 0/60Gi\n', 'academy-super-admin'),
      typed('kubectl apply -f tenant-toobig.yaml', `The Tenant "toobig" is invalid: \n* spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of 6; ${QUOTA_REFUSAL}\n`, 'academy-super-admin', 1),
    );
    return f;
  },
  'c0.postgres-console': () => ({
    ...empty(),
    apps: [pgApp('orders', { via: 'console', createdBy: 'erin@example.org' })],
    postgres: [{ name: 'orders', ns: 'tenant-academy', instances: 2, readyInstances: 2, phase: 'Cluster in healthy state', primary: 'postgres-orders-1', primaryNode: 'srv1', nodes: ['srv1', 'srv2'], failovers: 0 }],
    sql: { 'tenant-academy/postgres-orders': { items: 1 } },
    typed: [
      typed('kubectl get pods -n tenant-academy -o wide', 'postgres-orders-1 1/1 Running srv1\npostgres-orders-2 1/1 Running srv2\n'),
      // A watch stopped with Ctrl+C, which printed the row with both conditions True.
      typed('kubectl get postgreses.apps.cozystack.io -n tenant-academy -w', 'NAME     READY     WORKLOADS   AGE   VERSION\norders   Unknown   True        11s   746fab0ad290\norders   True      True        40s   746fab0ad290\n', 'academy-admin', 130),
    ],
  }),
  'c0.postgres-kubectl': () => ({
    ...empty(),
    apps: [pgApp('audit', { via: 'kubectl', spec: { replicas: 2, size: '1Gi' } }), pgApp('ledger', { via: 'kubectl', spec: { replicas: 1, size: '1Gi', resources: { cpu: '1', memory: '2Gi' } } })],
    tenants: [...empty().tenants, { name: 'academy', parentNs: 'tenant-root', namespace: 'tenant-academy', ready: true, quotas: { cpu: '8', memory: '16Gi', storage: '60Gi' }, nsExists: true, nsLabels: {}, quotaObject: null }],
    // The password goals read the Credentials API: one mint, then a sign-in it accepted.
    credentials: [{ ns: 'tenant-academy', app: 'reports', kind: 'Postgres', user: 'analyst', state: 'Minted', mints: 1, revokes: 0, connections: [{ ns: 'tenant-academy', app: 'reports', kind: 'Postgres', user: 'analyst', result: 'ok', at: 1 }] }],
    typed: [
      { ...typed('kubectl get events -n tenant-academy', 'LAST SEEN   TYPE      REASON         OBJECT                              MESSAGE\n10s         Warning   FailedCreate   job/postgres-ledger-1-initdb   Error creating: pods "postgres-ledger-1-initdb-abcde" is forbidden: exceeded quota: tenant-academy, requested: requests.cpu=12, used: requests.cpu=2, limited: requests.cpu=8\n'), context: 'management' },
      typed('kubectl get svc -n tenant-academy', 'NAME TYPE\npostgres-reports-r    ClusterIP\npostgres-reports-ro   ClusterIP\npostgres-reports-rw   ClusterIP\n'),
      typed('kubectl get credentials.core.cozystack.io -n tenant-academy', 'NAME                       APPLICATION        USER      ORIGIN      AGE\npostgres-reports.analyst   Postgres/reports   analyst   NotIssued   1m\n'),
      typed('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json', '{"kind":"CredentialRequest","status":{"username":"analyst","password":"x"}}\n'),
      typed('psql -h postgres-reports-rw.tenant-academy -U analyst reports', 'psql (18.1, server 18.1)\n'),
    ],
  }),
  'c0.vm': () => ({
    ...empty(),
    apps: [
      { kind: 'VMDisk', name: 'cirros', ns: 'tenant-academy', ready: T, workloadsReady: T, spec: {}, managers: [], deleting: false },
      { kind: 'VMInstance', name: 'demo', ns: 'tenant-academy', ready: T, workloadsReady: T, spec: { instanceType: 'u1.small' }, managers: [], deleting: false },
      { kind: 'VMDisk', name: 'cirros2', ns: 'tenant-academy', ready: T, workloadsReady: T, spec: { storage: '2Gi' }, managers: [], deleting: false },
      { kind: 'VMInstance', name: 'demo2', ns: 'tenant-academy', ready: T, workloadsReady: T, spec: { instanceType: 'u1.small', disks: [{ name: 'cirros2' }] }, managers: [], deleting: false },
    ],
    dataVolumes: [{ name: 'vm-disk-cirros', ns: 'tenant-academy', phase: 'Succeeded', progress: '100.0%' }],
    pvcs: [
      { name: 'vm-disk-cirros', ns: 'tenant-academy', phase: 'Bound', storageClass: 'replicated', size: '1Gi', replicaNodes: ['srv1', 'srv2', 'srv3'] },
      { name: 'vm-disk-cirros2', ns: 'tenant-academy', phase: 'Bound', storageClass: 'replicated', size: '2Gi', replicaNodes: ['srv1', 'srv2', 'srv3'] },
    ],
    vms: [
      { name: 'demo', ns: 'tenant-academy', uid: 'u', phase: 'Running', ready: true, node: 'srv2', migrations: 0, nodesSeen: ['srv2'], interrupted: false },
      { name: 'demo2', ns: 'tenant-academy', uid: 'v', phase: 'Running', ready: true, node: 'srv3', migrations: 0, nodesSeen: ['srv3'], interrupted: false },
    ],
    vmConsole: { sessions: [{ ns: 'tenant-academy', vm: 'vm-instance-demo', loggedIn: true, user: 'cirros', at: 3 }] },
  }),
  'c0.node-maintenance': () => ({
    ...empty(),
    apps: [pgApp('orders')],
    postgres: [{ name: 'orders', ns: 'tenant-academy', instances: 2, readyInstances: 2, phase: 'Cluster in healthy state', primary: 'postgres-orders-2', primaryNode: 'srv3', nodes: ['srv3', 'srv1'], failovers: 1, switchovers: 1 }],
    vms: [{ name: 'demo', ns: 'tenant-academy', uid: 'u', phase: 'Running', ready: true, node: 'srv3', migrations: 1, nodesSeen: ['srv1', 'srv3'], interrupted: false }],
  }),
};

/** Per-goal overrides for goals that hold only at a moment the final state no longer shows. */
const MOMENT: Record<string, (f: CozyFacts) => CozyFacts> = {
  'c0.postgres-kubectl/created': (f) => ({ ...f, apps: [pgApp('reports', { via: 'kubectl', spec: { replicas: 1, size: '5Gi' } })] }),
  'c0.postgres-kubectl/ready': (f) => ({ ...f, apps: [pgApp('reports', { via: 'kubectl', spec: { replicas: 1, size: '5Gi' } })], typed: [...f.typed, typed('kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w', 'NAME      READY   WORKLOADS   AGE   VERSION\nreports   True    True        30s   746fab0ad290\n', 'academy-admin', -1)] }),
  'c0.node-maintenance/drained': (f) => ({ ...f, nodes: f.nodes.map((n) => (n.name === 'srv1' ? { ...n, unschedulable: true } : n)), pods: [{ name: 'postgres-orders-1', ns: 'tenant-academy', node: '', phase: 'Pending', ready: false, labels: {}, deleting: false }] }),
  'c0.node-maintenance/failover': (f) => ({ ...f, nodes: f.nodes.map((n) => (n.name === 'srv1' ? { ...n, off: true, ready: false } : n)) }),
  'c0.node-maintenance/own-drained': (f) => ({ ...f, nodes: f.nodes.map((n) => (n.name === 'srv3' ? { ...n, unschedulable: true } : n)), vms: f.vms.map((v) => ({ ...v, node: 'srv2', migrations: 2, nodesSeen: ['srv1', 'srv3', 'srv2'] })) }),
};

const step = (c: CozyFacts, done: string[] = []): CozyStepFacts => ({ c, done: new Map(done.map((d) => [d, 1])), now: 10 });

describe('cozystack lab: helpers', () => {
  it('reads quantities and pod requests', () => {
    expect(milli('250m')).toBe(250);
    expect(milli('1')).toBe(1000);
    expect(milli('0.05')).toBe(50);
    expect(mebi('2Gi')).toBe(2048);
    expect(mebi('268435456')).toBe(256);
    expect(podRequests({ spec: { containers: [{ resources: { requests: { cpu: '100m', memory: '2294Mi' } } }, { resources: { requests: { cpu: '0.05' } } }] } })).toEqual({ cpu: 150, mem: 2294 });
    expect(pluralOf('Postgres')).toBe('postgreses');
    expect(pluralOf('VMInstance')).toBe('vminstances');
  });

  it('names counts on the Servers panel in the right form', async () => {
    const [{ countOf }, { setLang, lang }] = await Promise.all([import('../src/engine/cozystack-kw/widget'), import('../src/core/i18n')]);
    const was = lang();
    const pods: [string, string, string] = ['под', 'пода', 'подов'];
    const vols: [string, string, string] = ['том', 'тома', 'томов'];
    setLang('ru');
    expect([1, 2, 5, 11, 12, 21, 22, 25, 101, 111].map((n) => countOf(n, pods, ['pod', 'pods']))).toEqual(
      ['1\u00a0под', '2\u00a0пода', '5\u00a0подов', '11\u00a0подов', '12\u00a0подов', '21\u00a0под', '22\u00a0пода', '25\u00a0подов', '101\u00a0под', '111\u00a0подов']);
    expect(countOf(1, vols, ['volume', 'volumes'])).toBe('1\u00a0том');
    expect(countOf(0, vols, ['volume', 'volumes'])).toBe('0\u00a0томов');
    setLang('en');
    expect(countOf(1, vols, ['volume', 'volumes'])).toBe('1\u00a0volume');
    expect(countOf(3, vols, ['volume', 'volumes'])).toBe('3\u00a0volumes');
    setLang(was);
  });

  it('fails a release whose hook Job failed, as helm-controller does', async () => {
    const { hookJobResult, failedRelease, durationMs } = await import('../src/engine/cozystack-kw/helm');
    expect(hookJobResult(undefined, 'j')).toEqual({ done: true });
    expect(hookJobResult({ status: { active: 1, failed: 1 } }, 'j')).toEqual({ done: false });
    expect(hookJobResult({ status: { succeeded: 1, conditions: [{ type: 'SuccessCriteriaMet', status: 'True' }, { type: 'Complete', status: 'True' }] } }, 'j')).toEqual({ done: true });
    expect(hookJobResult({ status: { failed: 7, conditions: [{ type: 'Failed', status: 'True', reason: 'BackoffLimitExceeded' }] } }, 'postgres-orders-init-job'))
      .toEqual({ done: true, error: 'job postgres-orders-init-job failed: BackoffLimitExceeded' });
    const f = failedRelease({ action: 'install', ns: 'tenant-academy', name: 'postgres-orders', chart: 'postgres@0.0.0+abc', phase: 'post-install', error: 'job postgres-orders-init-job failed: BackoffLimitExceeded', gen: 1 });
    expect(f.ready).toMatchObject({ type: 'Ready', status: 'False', reason: 'InstallFailed' });
    expect(f.released).toMatchObject({ type: 'Released', status: 'False', reason: 'InstallFailed' });
    expect(f.ready.message).toBe('Helm install failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+abc: failed post-install: 1 error occurred:\n\t* job postgres-orders-init-job failed: BackoffLimitExceeded');
    expect(f.history).toMatchObject({ action: 'install', status: 'failed', version: 1, chartName: 'postgres', chartVersion: '0.0.0+abc' });
    expect(failedRelease({ action: 'upgrade', ns: 'n', name: 'r', chart: 'c@1', phase: 'post-upgrade', error: 'timed out waiting for the condition', gen: 2, previous: { version: 3, firstDeployed: 'x' } }).history).toMatchObject({ status: 'failed', version: 4, firstDeployed: 'x' });
    // The HelmRelease CRD requires both digests in every history entry; without them the status update got 422.
    expect(f.history).toMatchObject({ configDigest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/), digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) });
    expect([durationMs('10m0s'), durationMs('5m'), durationMs('300s'), durationMs('1h30m'), durationMs('')]).toEqual([600_000, 300_000, 300_000, 5_400_000, 600_000]);
  });

  it('lists each subject of a tenant RoleBinding once, keeping its last place', async () => {
    const { uniqueSubjects } = await import('../src/engine/cozystack-kw/helm');
    const doc = 'kind: RoleBinding\nmetadata:\n  name: cozy:tenant:admin\nsubjects:\n\n  - kind: ServiceAccount\n    name: tenant-root\n    namespace: tenant-root\n  - kind: Group\n    name: tenant-root-admin\n    apiGroup: rbac.authorization.k8s.io\n  - kind: ServiceAccount\n    name: tenant-academy\n    namespace: tenant-academy\n  - kind: ServiceAccount\n    name: tenant-root\n    namespace: tenant-root\n  - kind: Group\n    name: tenant-root-admin\n    apiGroup: rbac.authorization.k8s.io\nroleRef:\n  kind: Role\n  name: cozy:tenant:admin';
    const out = uniqueSubjects(`${doc}\n---\nkind: ConfigMap\nmetadata:\n  name: x`);
    expect([...out.matchAll(/name: (tenant-\S+)/g)].map((m) => m[1])).toEqual(['tenant-academy', 'tenant-root', 'tenant-root-admin']);
    expect(out).toContain('roleRef:\n  kind: Role');
    expect(out).toContain('---\nkind: ConfigMap');
  });

  it('puts kubectl drain output back in the order kubectl printed it', async () => {
    const { drainOrder } = await import('../src/engine/cozystack-kw/shell');
    const out = 'node/srv2 cordoned\nevicting pod ns/virt-launcher-a\nevicting pod ns/web-1\npod/web-1 evicted\npod/virt-launcher-a evicted\nnode/srv2 drained\n';
    const err = 'Warning: ignoring DaemonSet-managed Pods: x/y\nerror when evicting pods/"virt-launcher-a" -n "ns" (will retry after 5s): admission webhook "virt-launcher-eviction-interceptor.kubevirt.io" denied the request: Eviction triggered evacuation of VMI "ns/a"\nerror when evicting pods/"virt-launcher-a" -n "ns" (will retry after 5s): admission webhook "virt-launcher-eviction-interceptor.kubevirt.io" denied the request: Eviction triggered evacuation of VMI "ns/a"\n';
    const [merged, rest] = drainOrder(out, err);
    expect(merged.trim().split('\n').map((l) => l.slice(0, 26))).toEqual([
      'node/srv2 cordoned', 'Warning: ignoring DaemonSet-managed Pods: x/y', 'evicting pod ns/virt-launc', 'evicting pod ns/web-1', 'pod/web-1 evicted',
      'error when evicting pods/"', 'error when evicting pods/"', 'pod/virt-launcher-a evicte', 'node/srv2 drained',
    ].map((l) => l.slice(0, 26)));
    expect(rest).toBe('');
  });

  it('tells console orders from kubectl orders', () => {
    expect(orderedByKubectl('postgres.apps.cozystack.io/reports created\nservice/x created\n')).toEqual([{ kind: 'postgres', name: 'reports' }]);
    expect(orderedByKubectl('tenant.apps.cozystack.io/academy unchanged\n')).toEqual([]);
    expect(orderedByConsole('POST', '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses')).toEqual({ ns: 'tenant-academy', plural: 'postgreses' });
    expect(orderedByConsole('GET', '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses')).toBeNull();
    expect(orderedByConsole('POST', '/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses/orders')).toBeNull();
  });

  it('names tenant namespaces and quotas as the tenant chart of 1.8.0 does', () => {
    expect(tenantNamespace('academy', 'tenant-root')).toBe('tenant-academy');
    expect(tenantNamespace('teama', 'tenant-academy')).toBe('tenant-academy-teama');
    const q = tenantQuota({ cpu: '8', memory: '16Gi', storage: '60Gi' });
    expect(q).toMatchObject({ 'limits.cpu': '8', 'limits.memory': '16Gi', 'requests.cpu': '0.8', 'requests.memory': '17179869184', 'requests.storage': '60Gi' });
    const docs = tenantObjects(
      { metadata: { name: 'tenant-academy', namespace: 'tenant-root' }, spec: { values: { resourceQuotas: { cpu: '8', memory: '16Gi', storage: '60Gi' } } } },
      { ingress: 'tenant-root', monitoring: 'tenant-root', etcd: 'tenant-root', seaweedfs: 'tenant-root', gateway: '', host: 'example.org' },
    ).join('\n---\n');
    expect(docs).toContain('namespace.cozystack.io/ingress: "tenant-root"');
    expect(docs).toContain('namespace.cozystack.io/host: "academy.example.org"');
    expect(docs).toContain('tenant.cozystack.io/tenant-academy: ""');
    expect(docs).toContain('name: tenant-quota');
  });

  it('logs in to the CirrOS console and leaves it with Ctrl+]', () => {
    let user = '';
    const g = new GuestConsole({ vmi: 'vm-instance-demo', ip: '10.244.1.5', mac: '02:00:00:00:00:01', memoryMi: 2048, diskGi: 1 }, { onLogin: (u) => { user = u; } });
    expect(g.start()).toBe('Successfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.\r\n');
    expect(g.key('\r')).toContain("login as 'cirros' user. default password: 'gocubsgo'. use 'sudo' for root.\r\ncirros login: ");
    g.key('cirros\r');
    expect(g.key('wrong\r')).toContain('Login incorrect');
    g.key('cirros\r');
    expect(g.key('gocubsgo\r')).toContain('$ ');
    expect(user).toBe('cirros');
    expect(g.key('hostname\r')).toContain('cirros');
    expect(g.key('ip a\r')).toContain('inet 10.244.1.5/16');
    g.key('\x1d');
    expect(g.done).toBe(true);
  });
});

describe('cozystack lab: C0 goals on hand-made facts', () => {
  it('has the eight labs of the design note', () => {
    expect(Object.keys(C0_LABS).sort()).toEqual(['c0.exam', 'c0.first-look', 'c0.inspect', 'c0.node-maintenance', 'c0.postgres-console', 'c0.postgres-kubectl', 'c0.tenant', 'c0.vm']);
    expect(C0_LABS['c0.exam'].parts).toEqual([]);
  });

  for (const lab of Object.values(C0_LABS).filter((l) => l.parts.length)) {
    const goals = lab.parts.flatMap((p) => p.goals);
    it(`${lab.id}: every goal has text, a hint and a sample, and none holds on an empty platform`, () => {
      expect(lab.sample?.command).toBeTruthy();
      for (const g of goals) {
        expect(g.text.ru && g.text.en && g.hint.ru && g.hint.en, `${lab.id}/${g.id}`).toBeTruthy();
        expect(g.check(step(empty())), `${lab.id}/${g.id}`).toBe(false);
      }
    });
    it(`${lab.id}: every goal holds on a state that reaches it`, () => {
      const before: string[] = [];
      for (const g of goals) {
        const base = REACHED[lab.id]();
        const f = MOMENT[`${lab.id}/${g.id}`]?.(base) ?? base;
        expect(g.check(step(f, before)), `${lab.id}/${g.id}`).toBe(true);
        before.push(g.id);
      }
    });
  }

  it('does not take a typed line alone for a goal about the cluster', () => {
    const f = REACHED['c0.first-look']();
    f.nodes[1] = { ...f.nodes[1], ready: false };
    const nodes = C0_LABS['c0.first-look'].parts[0].goals[0];
    expect(nodes.check(step(f))).toBe(false);
    const t = REACHED['c0.tenant']();
    t.apps = t.apps.map((a) => ({ ...a, createdBy: 'admin' }));
    const teama = C0_LABS['c0.tenant'].parts[2].goals[1];
    expect(teama.check(step(t))).toBe(false);
  });

  it('does not count a migration that stopped the machine', () => {
    const f = REACHED['c0.node-maintenance']();
    f.vms[0] = { ...f.vms[0], interrupted: true };
    const g = C0_LABS['c0.node-maintenance'].parts[0].goals[1];
    expect(g.check(step(f))).toBe(false);
  });
});

describe('cozystack lab: tenant quota controller and package status', () => {
  it('splits the quota of academy as transcripts 02 and 08 show', () => {
    const declared = new Map<string, Record<string, number>>([
      ['tenant-academy', { 'limits.cpu': milliOf('8'), 'requests.cpu': milliOf('800m'), 'limits.memory': milliOf('16Gi'), 'requests.memory': milliOf('17179869184'), 'requests.storage': milliOf('60Gi') }],
      ['tenant-academy-teama', { 'limits.cpu': milliOf('2'), 'requests.cpu': milliOf('200m'), 'limits.memory': milliOf('4Gi'), 'requests.memory': milliOf('4294967296') }],
    ]);
    const pools = computePools(['tenant-root', 'tenant-academy', 'tenant-academy-teama'], declared);
    const academy = pools.get('tenant-academy')!;
    expect(academy.members).toEqual(['tenant-academy', 'tenant-academy-teama']);
    const own = enforcedHard(academy, 'tenant-academy', new Map());
    expect(formatLike(own['requests.cpu'], '800m')).toBe('600m');
    expect(formatLike(own['limits.cpu'], '8')).toBe('6');
    expect(formatLike(own['limits.memory'], '16Gi')).toBe('12Gi');
    expect(formatLike(own['requests.memory'], '17179869184')).toBe('12884901888');
    expect(formatLike(own['requests.storage'], '60Gi')).toBe('60Gi');
    const teama = enforcedHard(academy, 'tenant-academy-teama', new Map([['tenant-academy', { 'requests.storage': milliOf('8Gi') }]]));
    expect(Object.keys(teama)).toEqual(['requests.storage']);
    expect(formatLike(teama['requests.storage'], '60Gi')).toBe('52Gi');
    expect(ownedNamespace('tenant-root', 'tenant-root')).toBe('tenant-root');
    expect(ownedNamespace('tenant-academy', 'tenant-teama')).toBe('tenant-academy-teama');
  });

  it('writes the package status of transcript 01', () => {
    const src = { metadata: { name: 'cozystack.capi-provider-bootstrap-kubeadm' }, spec: { variants: [{ name: 'default', components: [{ name: 'a', install: {} }] }, { name: 'kubevirt', components: [{ name: 'a', install: {} }] }] } };
    expect(sourceStatus(src).variants).toBe('default,kubevirt');
    expect(sourceStatus(src).conditions[0].message).toBe('reconciliation succeeded, generated 2 artifact(s)');
    const bucket = { spec: { variants: [{ name: 'default', components: [{ name: 'a', install: {} }, { name: 'b' }, { name: 'c' }] }] } };
    expect(packageStatus({ spec: { variant: 'default' } }, bucket).conditions[0].message).toBe('reconciliation succeeded, generated 1 helmrelease(s)');
    expect(packageStatus({ metadata: { name: 'cozystack.cozystack-platform' }, spec: { variant: 'isp-full' } }, platformPackageSource()).conditions[0].message).toBe('reconciliation succeeded, generated 1 helmrelease(s)');
  });
});
