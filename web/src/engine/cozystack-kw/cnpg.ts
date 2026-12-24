// The CloudNativePG operator, emulated: for every postgresql.cnpg.io Cluster
// it creates what the real operator creates (instance pods with their
// claims, the -rw/-ro/-r Services, the -app and -superuser Secrets, the
// initdb and join Jobs) and walks the Cluster's status through the phases
// the operator reports. The real kube-scheduler places the pods on the three
// nodes; the virtual kubelet (nodes.ts) runs them. When the node of the
// primary stops answering, a replica is promoted, as CNPG's failover does.
// The timeline follows a live Cozystack v1.8.0 stand (goldens/1.8.0/
// stand-recheck-2026-12-24/01-postgres-primary-node-failure.txt): once the
// node is NotReady the old primary is labelled unhealthy, so -rw has no pod
// for about 21 s, then the replica is promoted; the Cluster keeps «Failing
// over» until Kubernetes evicts the pod on the lost node, then «Waiting for
// the instances to become active» until the node is back.
// It also plays cozystack-controller's part for the application's
// WorkloadMonitor (status.operational from the ready instances).
//
// Phase names, condition reasons and messages match a real Cozystack 1.8.0
// (course plan goldens/1.8.0: transcripts/03-postgres.txt and
// yaml/live/cnpg-cluster-postgres-orders.yaml, recorded 2026-12-09).

import { databaseRecoveryGate } from './state/backups';
import { apiPath, Kube, setCondition, type Obj } from './client';
import { quantityBytes, quantityCores } from './tenant';
import { registerState } from './ext';
import { withStateMutation } from './state/barrier';
import { dropDatabase, onServerSetting } from './psql';

const CNPG = 'postgresql.cnpg.io/v1';
/** Steps of stepMs the promotion takes after the primary's node is NotReady: 14 × 1.5 s ≈ 21 s, as on the stand. */
const PROMOTE_STEPS = 14;
export const PHASE = {
  primary: 'Setting up primary',
  replica: 'Creating a new replica',
  waiting: 'Waiting for the instances to become active',
  healthy: 'Cluster in healthy state',
  failover: 'Failing over',
  upgrading: 'Upgrading cluster',
  restartingPrimary: 'Primary instance is being restarted without a switchover',
} as const;

const b64 = (s: string) => btoa(s);

/** The image an instance pod runs: spec.imageName, else the operator's default. */
const targetImage = (c: Obj): string => c.spec?.imageName ?? 'ghcr.io/cloudnative-pg/postgresql:18';

/**
 * Pod resources compared by value: the API server stores a Pod's quantities
 * in canonical form (0.5 becomes 500m, 1024Mi becomes 1Gi), while the
 * Cluster keeps them as written, so a text comparison would restart the
 * instances for ever (CNPG compares parsed quantities too).
 */
export function sameResources(a: Obj | undefined, b: Obj | undefined): boolean {
  const value = (q: unknown) => { const s = String(q); return s.endsWith('m') && !s.endsWith('Mi') ? quantityCores(s) : quantityBytes(s); };
  for (const part of ['requests', 'limits']) {
    const x = a?.[part] ?? {}, y = b?.[part] ?? {};
    const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
    for (const k of keys) if (!(k in x) || !(k in y) || value(x[k]) !== value(y[k])) return false;
  }
  return true;
}
function password(): string {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
}

export interface CnpgEmulator {
  stop(): void;
  /** Database credentials of a cluster (for the psql prompt). */
  clusters(): string[];
  /** Failovers (a primary lost with its node) and switchovers (a primary handed over before maintenance) by "<namespace>/<cluster>". */
  history(key: string): { failovers: number; switchovers: number };
}

// E3: counters are facts and must not restart on reload.
const hist = new Map<string, { failovers: number; switchovers: number }>();
/**
 * Parameters of the postmaster context (PostgreSQL 18 guc_tables.c
 * PGC_POSTMASTER): a changed value takes effect only after a restart, so
 * CloudNativePG 1.30 restarts the instances (postgresql_conf: «If the change
 * involves a parameter requiring a restart, the operator will perform a
 * rolling upgrade»), replicas first, the primary in place.
 */
export const RESTART_PARAMETERS = new Set(['max_connections', 'shared_buffers', 'max_wal_senders', 'max_worker_processes', 'max_locks_per_transaction', 'max_pred_locks_per_transaction', 'max_prepared_transactions', 'max_replication_slots', 'wal_level', 'wal_buffers', 'wal_log_hints', 'huge_pages', 'max_files_per_process', 'superuser_reserved_connections', 'reserved_connections', 'track_commit_timestamp', 'max_logical_replication_workers', 'autovacuum_max_workers', 'track_activity_query_size', 'shared_preload_libraries']);
/** The restart-context parameters each instance (namespace/pod) started with. */
const loaded = new Map<string, Record<string, string>>();
/**
 * Besides the parameters, the CNPG-I plugins of the Cluster (keys `plugin:<name>`):
 * a plugin such as barman-cloud injects its sidecar into the instance pods, so
 * adding or removing one changes the pod spec, and CloudNativePG replaces the
 * instances one by one (cluster_upgrade.go). In Cozystack 1.8.0 the CNPG backup
 * driver adds barman-cloud to the live Cluster at the first BackupJob
 * (packages/apps/postgres/values.yaml, backup.schedule), and the job stays
 * Running through that restart. The emulator keeps the pod's containers as
 * they are: the sidecar's container is not drawn, only its restart.
 */
const restartParameters = (c: Obj): Record<string, string> => Object.fromEntries([
  ...Object.entries((c.spec?.postgresql?.parameters ?? {}) as Record<string, unknown>).filter(([k]) => RESTART_PARAMETERS.has(k.toLowerCase())).map(([k, v]) => [k.toLowerCase(), String(v)]),
  ...((c.spec?.plugins ?? []) as Obj[]).filter((p) => p.enabled !== false).map((p) => [`plugin:${p.name}`, 'on']),
].sort(([a], [b]) => String(a).localeCompare(String(b))));
const pluginsDiffer = (a: Record<string, string>, b: Record<string, string>) => JSON.stringify(Object.keys(a).filter((k) => k.startsWith('plugin:'))) !== JSON.stringify(Object.keys(b).filter((k) => k.startsWith('plugin:')));
const sameParameters = (a: Record<string, string>, b: Record<string, string>) => JSON.stringify(a) === JSON.stringify(b);
/**
 * Whether an instance of the Cluster still runs with an older pod spec or
 * parameters than the Cluster asks for, i.e. the rolling restart has not
 * finished (a backup waits for it, as the plugin's sidecar takes the backup).
 */
export function restartPending(c: Obj): boolean {
  const wanted = restartParameters(c);
  const n = Number(c.spec?.instances ?? 1);
  for (let i = 1; i <= n; i++) {
    const have = loaded.get(`${c.metadata.namespace}/${c.metadata.name}-${i}`);
    if (have && !sameParameters(have, wanted)) return true;
  }
  return false;
}
/** Primaries by cluster key, for the SHOW of a parameter in psql. */
const primaries = new Map<string, string>();
onServerSetting((cluster, name) => {
  const pod = primaries.get(cluster);
  return pod ? loaded.get(`${cluster.split('/')[0]}/${pod}`)?.[name] : undefined;
});
registerState('cnpg', {
  async save() { return { hist: [...hist], loaded: [...loaded], primaries: [...primaries] }; },
  async load(data) {
    hist.clear(); loaded.clear(); primaries.clear();
    // Older saves kept only the counters, as an array.
    const d = (Array.isArray(data) ? { hist: data } : data ?? {}) as { hist?: [string, { failovers: number; switchovers: number }][]; loaded?: [string, Record<string, string>][]; primaries?: [string, string][] };
    for (const [key, value] of d.hist ?? []) hist.set(key, value);
    for (const [key, value] of d.loaded ?? []) loaded.set(key, value);
    for (const [key, value] of d.primaries ?? []) primaries.set(key, value);
  },
});

export function startCnpg(kube: Kube, onLog: (s: string) => void = () => {}, stepMs = 1500): CnpgEmulator {
  const busy = new Set<string>();
  const bump = (c: Obj, k: 'failovers' | 'switchovers') => {
    const key = `${c.metadata.namespace}/${c.metadata.name}`;
    const h = hist.get(key) ?? { failovers: 0, switchovers: 0 };
    h[k]++;
    hist.set(key, h);
  };
  const known = new Map<string, Obj>();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const owner = (c: Obj) => [{ apiVersion: CNPG, kind: 'Cluster', name: c.metadata.name, uid: c.metadata.uid, controller: true, blockOwnerDeletion: true }];
  const setStatus = async (c: Obj, s: Obj) => {
    const path = apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name, 'status');
    const cur = await kube.get(apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name));
    await kube.merge(path, { status: { ...s } });
    return cur;
  };
  const podsOf = async (c: Obj): Promise<Obj[]> => (await kube.get(`/api/v1/namespaces/${c.metadata.namespace}/pods?labelSelector=${encodeURIComponent(`cnpg.io/cluster=${c.metadata.name},cnpg.io/podRole=instance`)}`)).items ?? [];

  const instancePod = (c: Obj, i: number, role: 'primary' | 'replica'): Obj => {
    const name = `${c.metadata.name}-${i}`;
    const labels = { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceName': name, 'cnpg.io/podRole': 'instance', 'cnpg.io/instanceRole': role, role, ...(c.spec?.inheritedMetadata?.labels ?? {}) };
    return {
      apiVersion: 'v1', kind: 'Pod',
      metadata: { name, namespace: c.metadata.namespace, labels, annotations: { 'cnpg.io/operatorVersion': '1.30.0', 'cnpg.io/podSpec': '{}' }, ownerReferences: owner(c) },
      spec: {
        hostname: name, subdomain: `${c.metadata.name}-any`,
        affinity: { podAntiAffinity: { preferredDuringSchedulingIgnoredDuringExecution: [{ weight: 100, podAffinityTerm: { topologyKey: 'kubernetes.io/hostname', labelSelector: { matchExpressions: [{ key: 'cnpg.io/cluster', operator: 'In', values: [c.metadata.name] }, { key: 'cnpg.io/podRole', operator: 'In', values: ['instance'] }] } } }] } },
        containers: [{ name: 'postgres', image: targetImage(c), ports: [{ name: 'postgresql', containerPort: 5432 }, { name: 'metrics', containerPort: 9187 }], resources: c.spec?.resources ?? {} }],
        volumes: [{ name: 'pgdata', persistentVolumeClaim: { claimName: name } }],
        terminationGracePeriodSeconds: 1800,
      },
    };
  };
  const claim = (c: Obj, i: number): Obj => ({
    apiVersion: 'v1', kind: 'PersistentVolumeClaim',
    metadata: { name: `${c.metadata.name}-${i}`, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceName': `${c.metadata.name}-${i}`, 'cnpg.io/pvcRole': 'PG_DATA' }, ownerReferences: owner(c) },
    spec: { accessModes: ['ReadWriteOnce'], resources: { requests: { storage: c.spec?.storage?.size ?? '1Gi' } }, ...(c.spec?.storage?.storageClass ? { storageClassName: c.spec.storage.storageClass } : {}) },
  });
  // CloudNativePG pkg/specs/jobs.go: bootstrap jobs run with the Cluster's resources, so the tenant
  // quota refuses an initdb pod as large as the instance (golden 08, job/postgres-big-1-initdb).
  const job = (c: Obj, i: number, kind: 'initdb' | 'join'): Obj => ({
    apiVersion: 'batch/v1', kind: 'Job',
    metadata: { name: `${c.metadata.name}-${i}-${kind}`, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/jobRole': kind }, ownerReferences: owner(c) },
    spec: { backoffLimit: 6, template: { metadata: { labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/jobRole': kind } }, spec: { restartPolicy: 'Never', containers: [{ name: kind, image: c.spec?.imageName ?? 'ghcr.io/cloudnative-pg/postgresql:18', command: ['/controller/manager', 'instance', kind], resources: c.spec?.resources ?? {} }] } } },
  });
  const service = (c: Obj, suffix: string, selector: Obj): Obj => ({
    apiVersion: 'v1', kind: 'Service',
    metadata: { name: `${c.metadata.name}-${suffix}`, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name }, ownerReferences: owner(c) },
    spec: { type: 'ClusterIP', selector, ports: [{ name: 'postgres', port: 5432, targetPort: 5432, protocol: 'TCP' }] },
  });
  const secret = (c: Obj, suffix: string, user: string, db: string): Obj => {
    const pw = password();
    const host = `${c.metadata.name}-rw`;
    return {
      apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/basic-auth',
      metadata: { name: `${c.metadata.name}-${suffix}`, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/reload': 'true' }, ownerReferences: owner(c) },
      data: {
        username: b64(user), password: b64(pw), dbname: b64(db), host: b64(host), port: b64('5432'),
        uri: b64(`postgresql://${user}:${pw}@${host}.${c.metadata.namespace}:5432/${db}`),
        'jdbc-uri': b64(`jdbc:postgresql://${host}.${c.metadata.namespace}:5432/${db}?password=${pw}&user=${user}`),
        pgpass: b64(`${host}:5432:${db}:${user}:${pw}\n`),
      },
    };
  };
  const waitRunning = async (c: Obj, name: string) => {
    for (let i = 0; i < 600; i++) {
      const p = await kube.getOr(`/api/v1/namespaces/${c.metadata.namespace}/pods/${name}`);
      if (p?.status?.phase === 'Running' || p?.status?.phase === 'Succeeded') return p;
      await sleep(250);
    }
    throw new Error(`pod ${name} did not start`);
  };
  const waitJob = async (c: Obj, name: string) => {
    for (let i = 0; i < 600; i++) {
      const j = await kube.getOr(`/apis/batch/v1/namespaces/${c.metadata.namespace}/jobs/${name}`);
      if ((j?.status?.succeeded ?? 0) > 0) return;
      await sleep(250);
    }
    throw new Error(`job ${name} did not complete`);
  };
  // Look before creating (Kube.ensure): a create that ends in 409 still charges the tenant quota.
  const ensure = (path: string, obj: Obj) => kube.ensure(path, obj);

  const conditionsFor = (c: Obj, ready: boolean, reason: string, message: string) => setCondition(c.status?.conditions, { type: 'Ready', status: ready ? 'True' : 'False', reason, message });
  // The conditions a real cluster reports after i of n instances are up (goldens/1.8.0/yaml/live/cnpg-cluster-postgres-orders.yaml).
  const progressConditions = (c: Obj, i: number, n: number) => {
    let conds = setCondition(c.status?.conditions, { type: 'Initialized', status: 'True', reason: 'BootstrapCompleted', message: 'Cluster has been bootstrapped' });
    if (i > 1) conds = setCondition(conds, { type: 'ConsistentSystemID', status: 'True', reason: 'Unique', message: 'A single, unique system ID was found across reporting instances.' });
    return setCondition(conds, i < n ? { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' } : { type: 'Ready', status: 'True', reason: 'ClusterIsReady', message: 'Cluster is Ready' });
  };

  /** Creates the cluster from nothing: primary, then one replica at a time. */
  const provision = async (c: Obj) => {
    const ns = c.metadata.namespace;
    const n: number = c.spec?.instances ?? 1;
    const names = Array.from({ length: n }, (_, i) => `${c.metadata.name}-${i + 1}`);
    let cur = await setStatus(c, { phase: PHASE.primary, phaseReason: `Creating primary instance ${names[0]}`, instances: n, readyInstances: 0, latestGeneratedNode: 1, targetPrimary: names[0], instanceNames: [], writeService: `${c.metadata.name}-rw`, readService: `${c.metadata.name}-r`, image: c.spec?.imageName, conditions: conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready') });
    await ensure(`/api/v1/namespaces/${ns}/secrets`, secret(c, 'app', 'app', 'app'));
    if (c.spec?.enableSuperuserAccess) await ensure(`/api/v1/namespaces/${ns}/secrets`, secret(c, 'superuser', 'postgres', '*'));
    await ensure(`/api/v1/namespaces/${ns}/services`, service(c, 'rw', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceRole': 'primary' }));
    await ensure(`/api/v1/namespaces/${ns}/services`, service(c, 'ro', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceRole': 'replica' }));
    await ensure(`/api/v1/namespaces/${ns}/services`, service(c, 'r', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/podRole': 'instance' }));
    for (let i = 1; i <= n; i++) {
      await ensure(`/api/v1/namespaces/${ns}/persistentvolumeclaims`, claim(c, i));
      // A restored instance already completed bootstrap; do not recreate its hook job.
      if (!await kube.getOr(`/api/v1/namespaces/${ns}/pods/${c.metadata.name}-${i}`)) {
        const want = job(c, i, i === 1 ? 'initdb' : 'join');
        // A bootstrap job left from an earlier spec is not replaced: CloudNativePG 1.30.0 waits while a
        // job has no completion and deletes only completed ones (cluster_controller.go, runningJobNames;
        // cluster_cleanup.go), and a Job's pod template is immutable. A pending order whose initdb pod the
        // quota refuses stays pending after its size is lowered; it is deleted and ordered again (ФАК-1/9).
        await ensure(`/apis/batch/v1/namespaces/${ns}/jobs`, want);
        await waitJob(c, `${c.metadata.name}-${i}-${i === 1 ? 'initdb' : 'join'}`);
        // CloudNativePG removes a bootstrap job once it succeeded: a ready cluster lists no
        // initdb or join pod (goldens/1.8.0/transcripts/03-postgres.txt, pods after Ready).
        await kube.del(`/apis/batch/v1/namespaces/${ns}/jobs/${want.metadata.name}`, { propagationPolicy: 'Background' }).catch(() => {});
      }
      await ensure(`/api/v1/namespaces/${ns}/pods`, instancePod(c, i, i === 1 ? 'primary' : 'replica'));
      await waitRunning(c, `${c.metadata.name}-${i}`);
      await sleep(stepMs);
      const created = names.slice(0, i);
      cur = await setStatus(cur, {
        phase: i < n ? PHASE.replica : PHASE.healthy, phaseReason: i < n ? `Creating replica ${names[i]}` : '',
        readyInstances: i, latestGeneratedNode: i, currentPrimary: names[0], currentPrimaryTimestamp: cur.status?.currentPrimaryTimestamp ?? new Date().toISOString().replace('Z', '000Z'),
        instanceNames: created, instancesStatus: { healthy: created }, healthyPVC: created, instancesReportedState: Object.fromEntries(await Promise.all(created.map(async (x, k) => [x, { ip: (await kube.getOr(`/api/v1/namespaces/${ns}/pods/${x}`))?.status?.podIP ?? '', isPrimary: k === 0, timeLineID: 1 }]))),
        conditions: progressConditions(cur, i, n),
      });
    }
    // enablePDB (the default): the primary may not be evicted while the cluster is healthy.
    await ensure(`/apis/policy/v1/namespaces/${ns}/poddisruptionbudgets`, {
      apiVersion: 'policy/v1', kind: 'PodDisruptionBudget',
      metadata: { name: `${c.metadata.name}-primary`, namespace: ns, labels: { 'cnpg.io/cluster': c.metadata.name }, ownerReferences: owner(c) },
      spec: { minAvailable: 1, selector: { matchLabels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceRole': 'primary' } } },
    });
    onLog(`${ns}/${c.metadata.name}: ${PHASE.healthy}, ${n} instances`);
  };

  /** Promotes a healthy replica when the primary's node is NotReady. */
  const failover = async (c: Obj) => {
    const pods = await podsOf(c);
    const nodes = (await kube.get('/api/v1/nodes')).items as Obj[];
    const ready = new Set(nodes.filter((n) => (n.status?.conditions ?? []).some((x: Obj) => x.type === 'Ready' && x.status === 'True')).map((n) => n.metadata.name));
    const primary = pods.find((p) => p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary');
    if (!primary || ready.has(primary.spec.nodeName)) return;
    const candidate = pods.find((p) => p !== primary && ready.has(p.spec.nodeName));
    if (!candidate) return;
    const ns = c.metadata.namespace;
    await setStatus(c, { phase: PHASE.failover, phaseReason: `Failing over from ${primary.metadata.name} to ${candidate.metadata.name}`, targetPrimary: candidate.metadata.name, conditions: conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready') });
    // The lost primary leaves -rw at once; promoting the replica took about 21 s on the stand.
    await kube.merge(`/api/v1/namespaces/${ns}/pods/${primary.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'unhealthy', role: 'unhealthy' } } });
    await sleep(stepMs * PROMOTE_STEPS);
    // The lost instance keeps «unhealthy» (so -ro has no pod) until it rejoins as a replica.
    await kube.merge(`/api/v1/namespaces/${ns}/pods/${candidate.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'primary', role: 'primary' } } });
    const healthy = pods.filter((p) => ready.has(p.spec.nodeName)).map((p) => p.metadata.name);
    const timeline = (c.status?.timelineID ?? 1) + 1;
    await withStateMutation(async () => {
      await setStatus(c, {
        phase: PHASE.failover, phaseReason: `Instance ${primary.metadata.name} is not ready`, currentPrimary: candidate.metadata.name, currentPrimaryTimestamp: new Date().toISOString().replace('Z', '000Z'), timelineID: timeline,
        readyInstances: healthy.length, instancesStatus: { healthy, failed: pods.filter((p) => !ready.has(p.spec.nodeName)).map((p) => p.metadata.name) },
        conditions: conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready'),
      });
      bump(c, 'failovers');
    });
    onLog(`${ns}/${c.metadata.name}: failed over to ${candidate.metadata.name}`);
  };

  /**
   * The instance manager's routine work on a running cluster: an instance
   * pod that was evicted (kubectl drain) is created again with its claim; a
   * primary on a node that was cordoned hands over to a ready replica on
   * another node (CNPG's switchover before node maintenance); the phase goes
   * back to healthy once every instance is ready again.
   */
  const maintain = async (c: Obj) => {
    const ns = c.metadata.namespace;
    const n: number = c.spec?.instances ?? 1;
    const pods = (await podsOf(c)).filter((p) => !p.metadata.deletionTimestamp);
    const nodes = (await kube.get('/api/v1/nodes')).items as Obj[];
    const readyNodes = new Set(nodes.filter((x) => (x.status?.conditions ?? []).some((y: Obj) => y.type === 'Ready' && y.status === 'True')).map((x) => x.metadata.name));
    const cordoned = new Set(nodes.filter((x) => x.spec?.unschedulable).map((x) => x.metadata.name));
    const podReady = (p: Obj) => p.status?.phase === 'Running' && readyNodes.has(p.spec?.nodeName) && (p.status?.conditions ?? []).some((y: Obj) => y.type === 'Ready' && y.status === 'True');
    const primaryName: string = c.status?.currentPrimary ?? `${c.metadata.name}-1`;
    primaries.set(`${ns}/${c.metadata.name}`, primaryName);
    // An instance that became ready runs with the parameters the Cluster had when it started.
    const wanted = restartParameters(c);
    for (const p of pods) if (podReady(p) && !loaded.has(`${ns}/${p.metadata.name}`)) loaded.set(`${ns}/${p.metadata.name}`, wanted);
    for (const p of pods) {
      if (p.metadata.labels?.['cnpg.io/instanceRole'] === 'unhealthy' && p.metadata.name !== primaryName && podReady(p)) {
        await kube.merge(`/api/v1/namespaces/${ns}/pods/${p.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'replica', role: 'replica' } } });
      }
    }
    const pending = (p: Obj) => !sameParameters(loaded.get(`${ns}/${p.metadata.name}`) ?? wanted, wanted);
    // CNPG rolling updates replace ready replicas before the primary. Never
    // restart a second instance while a replacement is still becoming ready.
    if (pods.length === n && pods.every(podReady)) {
      const stale = [...pods].sort((a, b) => Number(a.metadata.name === primaryName) - Number(b.metadata.name === primaryName)).find((p) => {
        const container = p.spec.containers.find((x: Obj) => x.name === 'postgres');
        return container?.image !== targetImage(c) || !sameResources(container?.resources, c.spec.resources) || pending(p);
      });
      if (stale) {
        // CNPG 1.30.0 cluster_upgrade.go and specs/podspec_diff.go; a pending restart (pg_settings.pending_restart) of a parameter.
        const container = stale.spec.containers.find((x: Obj) => x.name === 'postgres');
        const image = container?.image;
        const reason = image !== targetImage(c) ? `the instance is using a different image: ${image} -> ${targetImage(c)}` : !sameResources(container?.resources, c.spec.resources) ? 'original and target PodSpec differ in containers: container postgres differs in resources' : pluginsDiffer(loaded.get(`${ns}/${stale.metadata.name}`) ?? wanted, wanted) ? 'original and target PodSpec differ in containers' : 'Postgres needs a restart to apply some configuration changes';
        loaded.delete(`${ns}/${stale.metadata.name}`);
        await setStatus(c, { phase: stale.metadata.name === primaryName ? PHASE.restartingPrimary : PHASE.upgrading, phaseReason: `Restarting instance ${stale.metadata.name}, because: ${reason}`, conditions: conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready') });
        await kube.del(apiPath('v1', 'pods', ns, stale.metadata.name), { gracePeriodSeconds: 0 });
        return;
      }
    }
    for (let i = 1; i <= n; i++) {
      const name = `${c.metadata.name}-${i}`;
      const volumePath = apiPath('v1', 'persistentvolumeclaims', ns, name);
      const volume = await kube.getOr(volumePath);
      if (!volume) await ensure(apiPath('v1', 'persistentvolumeclaims', ns), claim(c, i));
      else if (quantityBytes(c.spec.storage.size) > quantityBytes(volume.spec.resources.requests.storage)) {
        await kube.merge(volumePath, { spec: { resources: { requests: { storage: c.spec.storage.size } } } });
      }
      if (pods.some((p) => p.metadata.name === name)) continue;
      if ((await kube.getOr(`/api/v1/namespaces/${ns}/pods/${name}`))?.metadata?.deletionTimestamp) continue;
      await ensure(`/api/v1/namespaces/${ns}/pods`, instancePod(c, i, name === primaryName ? 'primary' : 'replica'));
      onLog(`${ns}/${name}: instance pod created again`);
    }
    const primary = pods.find((p) => p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary');
    if (primary && cordoned.has(primary.spec?.nodeName) && c.status?.phase === PHASE.healthy) {
      const candidate = pods.find((p) => p !== primary && podReady(p) && !cordoned.has(p.spec?.nodeName));
      if (candidate) {
        await setStatus(c, { phase: 'Switchover in progress', phaseReason: `Switching over to ${candidate.metadata.name}`, targetPrimary: candidate.metadata.name });
        await sleep(stepMs);
        await kube.merge(`/api/v1/namespaces/${ns}/pods/${candidate.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'primary', role: 'primary' } } });
        await kube.merge(`/api/v1/namespaces/${ns}/pods/${primary.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'replica', role: 'replica' } } });
        await withStateMutation(async () => {
          await setStatus(c, { phase: PHASE.healthy, phaseReason: '', currentPrimary: candidate.metadata.name, currentPrimaryTimestamp: new Date().toISOString().replace('Z', '000Z'), timelineID: (c.status?.timelineID ?? 1) + 1 });
          bump(c, 'switchovers');
        });
        onLog(`${ns}/${c.metadata.name}: switched over to ${candidate.metadata.name}, ${primary.spec.nodeName} is cordoned`);
        return;
      }
    }
    const readyPods = pods.filter(podReady).map((p) => p.metadata.name).sort();
    const all = readyPods.length === n;
    // After a failover the lost instance's pod still exists until Kubernetes evicts it: the phase stays «Failing over» till then.
    const want = all ? PHASE.healthy : c.status?.phase === PHASE.failover && pods.length === n ? PHASE.failover : PHASE.waiting;
    if (c.status?.phase !== want || c.status?.readyInstances !== readyPods.length) {
      await setStatus(c, {
        phase: want, phaseReason: all ? '' : `Instance ${pods.find((p) => !podReady(p))?.metadata.name ?? `${c.metadata.name}-${n}`} is not ready`,
        readyInstances: readyPods.length, instancesStatus: { healthy: readyPods, ...(all ? {} : { failed: pods.filter((p) => !podReady(p)).map((p) => p.metadata.name) }) },
        ...(all ? { image: c.spec.imageName } : {}),
        conditions: all ? setCondition(c.status?.conditions, { type: 'Ready', status: 'True', reason: 'ClusterIsReady', message: 'Cluster is Ready' }) : conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready'),
      });
    }
  };

  const run = async (c: Obj) => {
    const key = `${c.metadata.namespace}/${c.metadata.name}`;
    known.set(key, c);
    if (busy.has(key) || c.metadata.deletionTimestamp) return;
    busy.add(key);
    try {
      // A chart recovery must finish before CNPG provisions an instance;
      // otherwise an empty database could report Ready after failed recovery.
      const recovery = await databaseRecoveryGate(kube, c);
      if (!recovery.ready) {
        if (c.status?.conditions?.find((x: Obj) => x.type === 'Ready')?.status !== 'False' || (recovery.error && c.status?.phaseReason !== recovery.error)) {
          await setStatus(c, { conditions: conditionsFor(c, false, 'ClusterIsNotReady', 'Cluster Is Not Ready'), ...(recovery.error ? { phaseReason: recovery.error } : {}) });
        }
        return;
      }
      if (!c.status?.phase || c.status.phase === PHASE.primary || c.status.phase === PHASE.replica) await provision(c);
      else if ((c.status.phase === PHASE.failover && c.status.currentPrimary !== c.status.targetPrimary) || c.status.phase === 'Switchover in progress') {
        // Resume the recorded promotion, including a snapshot between the two role patches.
        const target = c.status.targetPrimary;
        const pods = await podsOf(c);
        if (target && pods.some((p) => p.metadata.name === target)) {
          for (const pod of pods) {
            const role = pod.metadata.name === target ? 'primary' : 'replica';
            await kube.merge(`/api/v1/namespaces/${c.metadata.namespace}/pods/${pod.metadata.name}`, { metadata: { labels: { 'cnpg.io/instanceRole': role, role } } });
          }
          await withStateMutation(async () => {
            await setStatus(c, { currentPrimary: target, phase: PHASE.waiting });
            bump(c, c.status.phase === PHASE.failover ? 'failovers' : 'switchovers');
          });
        } else await setStatus(c, { phase: PHASE.waiting });
      }
      else if ([PHASE.healthy, PHASE.waiting, PHASE.failover, PHASE.upgrading, PHASE.restartingPrimary].includes(c.status.phase)) {
        const before = c.status.currentPrimary;
        await failover(c);
        const cur = await kube.getOr(apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name));
        if (cur && cur.status?.currentPrimary === before) await maintain(cur);
      }
    } catch (e) {
      onLog(`${key}: ${String(e)}`);
    } finally {
      busy.delete(key);
    }
  };

  /**
   * The Workload objects cozystack-controller 1.8.0 keeps for a monitor
   * (workloadmonitor_controller.go reconcilePodForMonitor and
   * reconcilePVCForMonitor): `pod-<pod>` with the sum of the containers'
   * requests and the pod's readiness, `pvc-<claim>` with its capacity under
   * `<class>.storageclass.storage.k8s.io/requests.storage` and whether it is
   * bound, each owned by its pod or claim (goldens 03-postgres.txt, `kubectl
   * get workloads`; personas C1 round 2: the lesson's command printed «No
   * resources found»).
   */
  const written = new Map<string, string>();
  const workloadsOf = async (m: Obj, pods: Obj[], sel: string) => {
    const ns = m.metadata.namespace;
    const claims = ((await kube.get(`/api/v1/namespaces/${ns}/persistentvolumeclaims?labelSelector=${encodeURIComponent(sel)}`).catch(() => ({ items: [] }))).items ?? []) as Obj[];
    const items: [string, Obj, string, Record<string, string>, boolean][] = [
      ...pods.map((p): [string, Obj, string, Record<string, string>, boolean] => {
        const res: Record<string, number> = {};
        for (const c of p.spec?.containers ?? []) for (const [k, v] of Object.entries((c.resources?.requests ?? {}) as Record<string, string>)) res[k] = (res[k] ?? 0) + (k === 'cpu' ? quantityCores(v) * 1000 : quantityBytes(v));
        const out = Object.fromEntries(Object.entries(res).map(([k, v]) => [k, k === 'cpu' ? `${Math.round(v)}m` : String(Math.round(v))]));
        return [`pod-${p.metadata.name}`, p, 'Pod', out, (p.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')];
      }),
      ...claims.map((c): [string, Obj, string, Record<string, string>, boolean] => [`pvc-${c.metadata.name}`, c, 'PersistentVolumeClaim',
        Object.fromEntries(Object.entries((c.status?.capacity ?? {}) as Record<string, string>).map(([k, v]) => [`${c.spec?.storageClassName || 'default'}.storageclass.storage.k8s.io/requests.${k}`, v])), c.status?.phase === 'Bound']),
    ];
    for (const [name, owner, kind, resources, ready] of items) {
      const obj = {
        apiVersion: 'cozystack.io/v1alpha1', kind: 'Workload',
        metadata: { name, namespace: ns, labels: { ...(owner.metadata.labels ?? {}), 'workloads.cozystack.io/monitor': m.metadata.name }, ownerReferences: [{ apiVersion: 'v1', kind, name: owner.metadata.name, uid: owner.metadata.uid }] },
        status: { kind: m.spec?.kind, type: m.spec?.type, resources, operational: ready },
      };
      const key = `${ns}/${name}`;
      const sig = JSON.stringify([owner.metadata.uid, obj.status]);
      if (written.get(key) === sig) continue;
      const path = apiPath('cozystack.io/v1alpha1', 'workloads', ns, name);
      const cur = await kube.getOr(path);
      if (!cur) await kube.create(apiPath('cozystack.io/v1alpha1', 'workloads', ns), obj);
      else await kube.merge(path, { metadata: { labels: obj.metadata.labels, ownerReferences: obj.metadata.ownerReferences }, status: obj.status });
      written.set(key, sig);
    }
  };

  // WorkloadMonitor (cozystack-controller's reconciler): the pods its selector
  // matches are counted, and the workload is operational while at least
  // minReplicas of them are ready.
  const monitors = async () => {
    const list = (await kube.get('/apis/cozystack.io/v1alpha1/workloadmonitors')).items as Obj[];
    for (const m of list) {
      const sel = Object.entries(m.spec?.selector ?? {}).map(([k, v]) => `${k}=${v}`).join(',');
      if (!sel) continue;
      const pods = ((await kube.get(`/api/v1/namespaces/${m.metadata.namespace}/pods?labelSelector=${encodeURIComponent(sel)}`)).items ?? []) as Obj[];
      const live = pods.filter((p) => p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed');
      const observed = live.length;
      const available = live.filter((p) => (p.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')).length;
      // A DataVolume the monitor selects must have finished its import (dataVolumesMessage in the controller).
      const dvs = ((await kube.get(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${m.metadata.namespace}/datavolumes?labelSelector=${encodeURIComponent(sel)}`).catch(() => ({ items: [] }))).items ?? []) as Obj[];
      // Golden 06: a bucket's zero-replica monitor also checks BucketClaim readiness.
      const claim = m.spec?.kind === 'bucket' ? await kube.getOr(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketclaims', m.metadata.namespace, m.metadata.name)) : undefined;
      const verdict = bucketClaimVerdict(m.spec?.kind === 'bucket' ? claim ?? { metadata: { name: m.metadata.name }, spec: {} } : undefined);
      const operational = available >= (m.spec?.minReplicas ?? 1) && dvs.every((d) => d.status?.phase === 'Succeeded') && !verdict.message;
      await workloadsOf(m, live, sel).catch(() => {});
      if (m.status?.operational === operational && m.status?.availableReplicas === available && m.status?.observedReplicas === observed && (m.status?.reason ?? '') === verdict.reason && (m.status?.message ?? '') === verdict.message) continue;
      await kube.merge(apiPath('cozystack.io/v1alpha1', 'workloadmonitors', m.metadata.namespace, m.metadata.name, 'status'), { status: { operational, observedReplicas: observed, availableReplicas: available, reason: verdict.reason || null, message: verdict.message || null } }).catch(() => {});
    }
  };
  const tick = setInterval(() => {
    void monitors().catch(() => {});
    for (const c of known.values()) void kube.getOr(apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name)).then((cur) => cur && run(cur));
  }, 3000);

  const stop = kube.informer(`/apis/${CNPG}/clusters`, (type, c) => {
    if (type === 'DELETED') {
      const key = `${c.metadata.namespace}/${c.metadata.name}`;
      known.delete(key);
      primaries.delete(key);
      for (const k of [...loaded.keys()]) if (k.startsWith(`${c.metadata.namespace}/${c.metadata.name}-`)) loaded.delete(k);
      void dropDatabase(key).catch((error) => onLog(`${key}: database cleanup: ${String(error)}`));
    }
    else void run(c);
  });
  return {
    stop() {
      clearInterval(tick);
      stop();
    },
    clusters: () => [...known.keys()],
    history: (key) => ({ ...(hist.get(key) ?? { failovers: 0, switchovers: 0 }) }),
  };
}

/**
 * The BucketClaim part of a WorkloadMonitor's status, as cozystack-controller
 * 1.8.0 writes it (workloadmonitor_controller.go bucketClaimsMessage and
 * WorkloadMonitorReasonBucketClaimNotReady); cozystack-api copies the reason
 * and message into the application's WorkloadsReady condition (golden 06).
 */
export function bucketClaimVerdict(claim: Obj | undefined): { reason: string; message: string } {
  if (!claim || claim.status?.bucketReady === true) return { reason: '', message: '' };
  const cls = claim.spec?.bucketClassName;
  return { reason: 'BucketClaimNotReady', message: cls ? `BucketClaim ${claim.metadata.name} of bucket class ${cls} is not provisioned` : `BucketClaim ${claim.metadata.name} is not provisioned` };
}
