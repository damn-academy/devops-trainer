// Helpers of the C1 labs on the team's own cluster `front` (modules 9–12):
// the manifests of module 9 with their values, the checks on the tenant
// cluster facts, and the setup steps that bring a lab opened by a direct link
// to the state the earlier labs leave. Facts: engine/cozystack-kw/tenantk8s
// (E4), charts packages/apps/kubernetes and kubernetes-nodes of v1.8.0.

import type { CozyFacts, LabSetup, TenantClusterFact, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import { bi } from '../../../../core/i18n';
import { NS, TENANT_ACADEMY, app, isTrue } from '../../c0/labs/common';

export { NS, TENANT_ACADEMY, app, isTrue };

/** Module 9's cluster: two control plane instances, Kubernetes v1.35 (packages/apps/kubernetes/values.yaml). */
export const KUBERNETES_FRONT = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: tenant-academy
spec:
  version: v1.35
  controlPlane:
    replicas: 2
`;

/** The pool of module 9: the object is named <cluster>-<pool> (kubernetes-nodes templates/_helpers.tpl). */
export const NODES_FRONT_WORKERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 2
  maxReplicas: 3
  instanceType: u1.medium
`;

/** The quota the platform team gives academy for its cluster (lesson node-groups): front takes 17 CPU of limits and 2.345 of requests, and the tenant chart allows requests of a tenth of the cpu quota, so 32 left less than one CPU of requests for the databases. */
export const CLUSTER_QUOTA = { cpu: '48', memory: '96Gi', storage: '200Gi' };

/** The kubeconfig secret of a cluster (Kamaji admin-kubeconfig, read through tenantsecrets). */
export const FRONT_SECRET = 'kubernetes-front-admin-kubeconfig';

export const front = (c: CozyFacts): TenantClusterFact | undefined => (c.clusters ?? []).find((x) => x.name === 'front' && x.ns === NS);

/** Cluster front runs: control plane Ready and at least `nodes` Ready nodes. */
export const frontUp = (c: CozyFacts, nodes = 2): boolean => {
  const f = front(c);
  return !!f && f.controlPlane === 'Ready' && f.nodes.filter((n) => n.ready).length >= nodes;
};

export const deployment = (c: CozyFacts, name: string, ns = 'default') => front(c)?.inside.deployments.find((d) => d.name === name && d.ns === ns);

/**
 * Where a typed kubectl or flux line went. The context name comes from the
 * kubeconfig the learner used, and a real platform's secret may name it
 * otherwise, so goals only tell the platform (`management`, the tab's own
 * identity) from a cluster reached through a kubeconfig file. The lab's
 * tenant administrator kubeconfig for Flux (context `academy`) also points
 * at the platform.
 */
export const PLATFORM_CONTEXTS = ['management', 'academy'];
export type Where = 'platform' | 'cluster';
export const wentTo = (t: TypedFact): Where | undefined => (t.context === undefined ? undefined : PLATFORM_CONTEXTS.includes(t.context) ? 'platform' : 'cluster');

/** A command the learner typed in the platform cluster or in the team's cluster. */
export function typedIn(c: CozyFacts, where: Where, line: RegExp, test: (t: TypedFact) => boolean = (t) => t.exit === 0): TypedFact | undefined {
  return c.typed.find((t) => wentTo(t) === where && line.test(t.line) && test(t));
}

/** Lines of an output that look like `<name> ... Ready ...` rows of `kubectl get nodes`. */
export const readyRows = (out: string): number => out.split('\n').filter((l) => /^\S+\s+Ready\s/.test(l)).length;

const kubeTrue = 'jsonpath={.status.conditions[?(@.type=="Ready")].status}';

async function readyApp(s: LabSetup, plural: string, name: string): Promise<boolean> {
  const r = await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', kubeTrue]);
  return r.code === 0 && r.stdout.trim() === 'True';
}

async function exists(s: LabSetup, plural: string, name: string): Promise<boolean> {
  return (await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', 'name'])).code === 0;
}

/** Ready nodes of cluster front, as its own API server reports them. */
export async function frontNodesReady(s: LabSetup): Promise<number> {
  const r = await s.clusterKubectl('front', ['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.status.conditions[?(@.type=="Ready")].status}{"\\n"}{end}']);
  return r.code === 0 ? r.stdout.split('\n').filter((x) => x.trim() === 'True').length : 0;
}

/**
 * The applications modules 4-6 tried out and the cluster labs do not use:
 * before module 9 the team removes them and the platform team turns off the
 * tenant's own SeaweedFS of module 6 (m9/labs.ts says so). Measured in course
 * order (tests/cozystack-c1-walk-e2e.test.ts): with them the tenant holds
 * about 25 CPUs of limits and 2.5 CPUs of requests, and cluster front's 3.1
 * CPUs of requests no longer fit the 4.8 that a quota of 48 allows. Kafka's
 * and SeaweedFS's volume claims have no owner (deleteClaim: false, the
 * volume servers' claim templates) and go by name.
 */
const TRIAL_APPS: [string, string, string][] = [['mariadbs', 'billing', 'MariaDB'], ['clickhouses', 'analytics', 'ClickHouse'], ['rabbitmqs', 'jobs', 'RabbitMQ'], ['kafkas', 'events', 'Kafka']];
/**
 * Removes the trial applications, and tells the learner which ones it
 * removed: a learner who skipped module 9 found MariaDB billing gone in
 * module 10 with no word about it (personas C1 round 2, 18.12.2026).
 */
export async function clearTrialApps(s: LabSetup): Promise<void> {
  const removed: string[] = [];
  for (const [plural, name, kind] of TRIAL_APPS) {
    if ((await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', 'name'])).code !== 0) continue;
    await s.kubectl(['delete', `${plural}.apps.cozystack.io`, name, '-n', NS, '--wait=false']);
    await s.until(bi(`удалено ${plural}/${name}`, `${plural}/${name} removed`), async () => (await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', 'name'])).code !== 0);
    removed.push(`${kind} ${name}`);
  }
  const t = await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', 'jsonpath={.spec.seaweedfs}']);
  const store = t.code === 0 && t.stdout.trim() === 'true';
  if (removed.length || store) {
    const list = removed.join(', ');
    const ru = [list && `удалила из тенанта приложения, испытанные в модулях 4–6 (${list})`, store && 'выключила собственный SeaweedFS тенанта'].filter(Boolean).join(' и ');
    const en = [list && `deleted the applications tried out in modules 4 to 6 (${list}) from the tenant`, store && 'turned off the tenant’s own SeaweedFS'].filter(Boolean).join(' and ');
    s.notice(bi(
      `Лабораторная ${ru}, как это сделали перед модулем 9, чтобы в квоте хватило места для кластера front. Файлы заказов в домашней папке остались.`,
      `The lab ${en}, as was done before module 9, so that the quota has room for the front cluster. The order files in the home directory are still there.`,
    ));
  }
  if (store) {
    await s.kubectl(['patch', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '--type', 'merge', '-p', '{"spec":{"seaweedfs":false}}']);
    await s.until(bi('удалён SeaweedFS тенанта academy', 'SeaweedFS of academy removed'), async () => (await s.kubectl(['get', 'hr', 'seaweedfs', '-n', NS, '-o', 'name'])).code !== 0);
  }
  const claims = await s.kubectl(['get', 'pvc', '-n', NS, '-o', 'jsonpath={range .items[*]}{.metadata.name}{"\\n"}{end}']);
  for (const c of claims.stdout.split('\n').map((x) => x.trim()).filter((x) => /^data-\d+-kafka-events-|^data\d*-seaweedfs-/.test(x))) {
    await s.kubectl(['delete', 'pvc', c, '-n', NS, '--wait=false']);
  }
}

/** Tenant academy exists and has at least the quota the cluster needs. */
export async function ensureClusterQuota(s: LabSetup): Promise<void> {
  if ((await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', 'name'])).code !== 0) {
    await s.kubectl(['create', '--save-config', '-f', '-'], TENANT_ACADEMY);
  }
  const cur = await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', 'jsonpath={.spec.resourceQuotas.cpu}']);
  if (cur.code !== 0 || Number(cur.stdout.trim() || 0) < Number(CLUSTER_QUOTA.cpu)) {
    const r = await s.kubectl(['patch', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '--type', 'merge', '-p', JSON.stringify({ spec: { resourceQuotas: CLUSTER_QUOTA } })]);
    if (r.code) throw new Error(`quota of academy: ${r.stderr}`);
  }
  await clearTrialApps(s);
  await s.until(bi('тенант academy', 'tenant academy'), async () => (await s.kubectl(['get', 'tenants.apps.cozystack.io', 'academy', '-n', 'tenant-root', '-o', kubeTrue])).stdout.trim() === 'True');
  await s.until(bi('пространство имён tenant-academy', 'namespace tenant-academy'), async () => (await s.kubectl(['get', 'ns', NS, '-o', 'name'])).code === 0);
}

/** The admin kubeconfig of front from its secret, as `kubectl get tenantsecret … | base64 -d` gives it. */
export async function frontKubeconfig(s: LabSetup): Promise<string> {
  const r = await s.kubectl(['get', 'secret', FRONT_SECRET, '-n', NS, '-o', 'jsonpath={.data.super-admin\\.conf}']);
  if (r.code || !r.stdout.trim()) throw new Error(`kubeconfig of front: ${r.stderr}`);
  return atob(r.stdout.trim());
}

/**
 * Cluster front of module 9 when a lab is opened by a direct link: the
 * quota, the two applications, a running control plane with two Ready
 * nodes and `~/front.kubeconfig`. An existing cluster is kept as it is.
 */
export async function ensureFront(s: LabSetup): Promise<void> {
  await ensureClusterQuota(s);
  if (!(await exists(s, 'kuberneteses', 'front'))) await s.kubectl(['create', '--save-config', '-f', '-'], KUBERNETES_FRONT);
  if (!(await exists(s, 'kubernetesnodeses', 'front-workers'))) await s.kubectl(['create', '--save-config', '-f', '-'], NODES_FRONT_WORKERS);
  await s.until(bi('кластер front', 'cluster front'), async () => (await readyApp(s, 'kuberneteses', 'front')) && (await frontNodesReady(s)) >= 2, 900_000);
  if (!s.files['front.kubeconfig']) s.files['front.kubeconfig'] = await frontKubeconfig(s);
  // From module 10 on the lessons switch clusters with `kubectl --context front`: ~/.kube/config holds both.
  await s.mergeKubeconfig(s.files['front.kubeconfig']);
}

/** Deployment web and Service web of module 9 in cluster front (2 pods of nginx:1.27). */
export const WEB = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 80
`;

/** Deployment web with `replicas` ready pods in front (created from WEB if missing). */
export async function ensureWeb(s: LabSetup, replicas = 2): Promise<void> {
  if ((await s.clusterKubectl('front', ['get', 'deployment', 'web', '-n', 'default', '-o', 'name'])).code !== 0) {
    const r = await s.clusterKubectl('front', ['apply', '-f', '-'], WEB);
    if (r.code) throw new Error(`web in front: ${r.stderr}`);
  }
  // After module 11 Flux owns Deployment web and keeps the replicas Git records: then only wait for it to be ready.
  const flux = (await s.clusterKubectl('front', ['get', 'deployment', 'web', '-n', 'default', '-o', 'jsonpath={.metadata.labels.kustomize\\.toolkit\\.fluxcd\\.io/name}'])).stdout.trim();
  if (!flux) await s.clusterKubectl('front', ['scale', 'deployment', 'web', '-n', 'default', `--replicas=${replicas}`]);
  await s.until(bi('web в кластере front', 'web in front'), async () => {
    const r = await s.clusterKubectl('front', ['get', 'deployment', 'web', '-n', 'default', '-o', 'jsonpath={.spec.replicas} {.status.readyReplicas}']);
    const [want, ready] = r.stdout.trim().split(' ').map(Number);
    return flux ? want >= 1 && ready === want : ready === replicas;
  });
}

/** Ingress web of module 10 (lab front-https): the frontend's name with a certificate from the training CA. */
export const FRONT_HOST = 'front.academy.192-168-100-201.sslip.io';
export const WEB_INGRESS = `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: default
  annotations:
    cert-manager.io/cluster-issuer: academy-ca
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - ${FRONT_HOST}
    secretName: front-tls
  rules:
  - host: ${FRONT_HOST}
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
`;

/** Postgres `orders` of modules 2–3 (users web and report, database orders). */
export const POSTGRES_ORDERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 2Gi
  resourcesPreset: t1.micro
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin: [web]
        readonly: [report]
`;

/** A Postgres application of academy exists (created from `manifest` if missing) and its instances work. */
export async function ensurePostgres(s: LabSetup, name: string, manifest: string): Promise<void> {
  // Modules 10-12 run on the quota of module 9 (a direct link starts from an empty platform).
  await ensureClusterQuota(s);
  if ((await s.kubectl(['get', 'postgreses.apps.cozystack.io', name, '-n', NS, '-o', 'name'])).code !== 0) {
    await s.until(bi(`заказ ${name}`, `order ${name}`), async () => (await s.kubectl(['create', '--save-config', '-f', '-'], manifest)).code === 0, 120_000);
  }
  await waitPostgres(s, name);
}

export async function waitPostgres(s: LabSetup, name: string): Promise<void> {
  await s.until(bi(`база ${name}`, `database ${name}`), async () => {
    const r = await s.kubectl(['get', 'postgreses.apps.cozystack.io', name, '-n', NS, '-o', 'jsonpath={.status.conditions[?(@.type=="Ready")].status} {.status.conditions[?(@.type=="WorkloadsReady")].status}']);
    return r.stdout.trim() === 'True True';
  }, 900_000);
}
