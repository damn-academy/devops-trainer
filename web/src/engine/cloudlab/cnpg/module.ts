// CloudNativePG in the cloud lab: the real CRDs (postgresql.cnpg.io Cluster,
// Backup, ScheduledBackup of CNPG 1.30.2, without descriptions), the
// emulated operator (operator.ts), MinIO for backups at
// http://minio.backup.svc:9000, the psql, cnpg (kubectl cnpg) and mc
// commands, and the facts the lab's steps check.
//
// Applications reach a cluster's database through its Services: an HTTP
// request to http://<cluster>-rw.<ns>.svc:5432/sql with basic auth of the
// cluster's -app secret and a JSON body {"query": "...", "params": [...]}
// answers {"command", "rowCount", "fields", "rows"}; pgQuery() below does it
// from a connection URI.

import { ApiError, type Obj } from '../../cozystack-kw/client';
import type { Lab, LabModule } from '../types';
import crds from './crds.json';
import { cnpgCommand, mcCommand, psqlCommand } from './commands';
import { ConnError, parseConnInfo, reach, readOnlyTarget, type Kind } from './connect';
import { CNPG, Operator, type ClusterState, type OperatorOptions } from './operator';
import { MINIO, objectStore, type ObjectStore } from './objectstore';

export { MINIO, MINIO_URL } from './objectstore';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function applyCrds(lab: Lab) {
  for (const crd of crds as Obj[]) {
    try {
      await lab.kube.create('/apis/apiextensions.k8s.io/v1/customresourcedefinitions', crd);
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 409)) throw e;
    }
  }
  for (const crd of crds as Obj[]) {
    for (let i = 0; ; i++) {
      const cur = await lab.kube.get(`/apis/apiextensions.k8s.io/v1/customresourcedefinitions/${crd.metadata.name}`);
      if ((cur.status?.conditions ?? []).some((c: Obj) => c.type === 'Established' && c.status === 'True')) break;
      if (i > 300) throw new Error(`CRD ${crd.metadata.name} is not established`);
      await new Promise((r) => setTimeout(r, 100));
    }
  }
}

async function ensure(lab: Lab, path: string, obj: Obj) {
  try {
    await lab.kube.create(path, obj);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 409)) throw e;
  }
}

/** Namespace backup with a MinIO Deployment, its Service and the root credentials. */
async function deployMinio(lab: Lab, os: ObjectStore) {
  const ns = MINIO.namespace;
  const labels = { app: 'minio' };
  await ensure(lab, '/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: ns } });
  await ensure(lab, `/api/v1/namespaces/${ns}/secrets`, {
    apiVersion: 'v1', kind: 'Secret', metadata: { name: 'minio-creds', namespace: ns },
    stringData: { ACCESS_KEY_ID: MINIO.accessKeyId, ACCESS_SECRET_KEY: MINIO.secretAccessKey },
  });
  await ensure(lab, `/apis/apps/v1/namespaces/${ns}/deployments`, {
    apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'minio', namespace: ns, labels },
    spec: {
      replicas: 1, selector: { matchLabels: labels },
      template: {
        metadata: { labels },
        spec: { containers: [{ name: 'minio', image: 'quay.io/minio/minio:RELEASE.2025-09-07T16-13-09Z', args: ['server', '/data'], ports: [{ name: 's3', containerPort: 9000 }], env: [{ name: 'MINIO_ROOT_USER', valueFrom: { secretKeyRef: { name: 'minio-creds', key: 'ACCESS_KEY_ID' } } }, { name: 'MINIO_ROOT_PASSWORD', valueFrom: { secretKeyRef: { name: 'minio-creds', key: 'ACCESS_SECRET_KEY' } } }] }] },
      },
    },
  });
  await ensure(lab, `/api/v1/namespaces/${ns}/services`, {
    apiVersion: 'v1', kind: 'Service', metadata: { name: MINIO.service, namespace: ns, labels },
    spec: { selector: labels, ports: [{ name: 's3', port: MINIO.port, targetPort: 9000, protocol: 'TCP' }] },
  });
  lab.serve({ namespace: ns, service: MINIO.service }, os.handle);
}

function basic(req: Request): { user?: string; password?: string } {
  const h = req.headers.get('authorization') ?? '';
  const m = /^Basic\s+(.+)$/i.exec(h);
  if (!m) return {};
  const [user, ...pw] = atob(m[1]).split(':');
  return { user, password: pw.join(':') };
}

/** The SQL-over-HTTP endpoint of one Service of a cluster. */
function sqlHandler(lab: Lab, st: ClusterState, kind: Kind) {
  return async (req: Request): Promise<Response> => {
    const u = new URL(req.url);
    if (req.method !== 'POST') return json(405, { error: 'POST a JSON body {"query": "...", "params": []} to /sql' });
    const { user, password } = basic(req);
    if (!user) return json(401, { error: 'no password supplied: use the credentials of the cluster\'s -app secret' });
    let body: { query?: string; params?: unknown[] };
    try {
      body = await req.json();
    } catch {
      return json(400, { error: 'the body is not JSON' });
    }
    if (!body.query) return json(400, { error: 'missing "query"' });
    const t = { st, kind, host: u.hostname };
    try {
      await reach(lab, t, { user, password, port: Number(u.port) || 5432 });
    } catch (e) {
      return json(503, { error: e instanceof ConnError ? e.message : String(e) });
    }
    try {
      const r = await st.db!.query(body.query, body.params ?? [], { readOnlyTx: readOnlyTarget(t) });
      return json(200, { command: r.command ?? 'SELECT', rowCount: r.fields.length ? r.rows.length : (r.affectedRows ?? 0), fields: r.fields, rows: r.rows });
    } catch (e) {
      return json(400, { error: (e as Error).message, code: (e as { code?: string }).code });
    }
  };
}

/**
 * Runs one SQL statement on a cluster from a connection URI (the uri key of
 * the -app secret), through the lab's service network. Throws on errors.
 */
export async function pgQuery(lab: Lab, uri: string, query: string, params: unknown[] = []): Promise<{ command: string; rowCount: number; fields: { name: string }[]; rows: Record<string, unknown>[] }> {
  const c = parseConnInfo(uri);
  if (!c?.host) throw new Error(`invalid connection string: ${uri}`);
  const host = c.host.split('.').length === 2 ? `${c.host}.svc` : c.host;
  const r = await lab.fetch(`http://${host}:${c.port ?? 5432}/sql`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Basic ${btoa(`${c.user ?? 'app'}:${c.password ?? ''}`)}` }, body: JSON.stringify({ query, params }),
  });
  const b = await r.json();
  if (!r.ok) throw new Error(b.error ?? `HTTP ${r.status}`);
  return b;
}

let current: Operator | undefined;
/** The running operator (tests and other modules' diagnostics). */
export const cnpgOperator = () => current;

export function cnpgModule(o: OperatorOptions = {}): LabModule {
  return {
    name: 'cnpg',
    async start(lab: Lab) {
      await applyCrds(lab);
      const os = objectStore();
      await deployMinio(lab, os);
      const op = new Operator(lab, o);
      current = op;
      op.onServices = (st) => {
        if (st.stops.length) return;
        for (const kind of ['rw', 'ro', 'r'] as const) st.stops.push(lab.serve({ namespace: st.ns, service: `${st.name}-${kind}` }, sqlHandler(lab, st, kind)));
      };
      op.start();
      const psql = psqlCommand(op);
      lab.command('psql', psql, 'psql - run SQL on a CloudNativePG cluster: psql postgresql://app:PASSWORD@pg-rw.default:5432/app -c "SELECT 1"');
      const cnpg = cnpgCommand(op, psql);
      lab.command('cnpg', cnpg, 'cnpg status|promote|backup|psql CLUSTER - the CloudNativePG kubectl plugin');
      lab.command('kubectl-cnpg', cnpg, 'kubectl cnpg status|promote|backup|psql CLUSTER');
      lab.command('mc', mcCommand(os), 'mc ls [-r] minio/backups[/PREFIX] - list the backup bucket');
      lab.facts('cnpg', () => facts(lab, op));
    },
  };
}

/** The module with the lab's timings. */
export const startCnpgModule: LabModule = cnpgModule();

async function facts(lab: Lab, op: Operator): Promise<Record<string, unknown>> {
  const list = ((await lab.kube.get(`/apis/${CNPG}/clusters`)).items ?? []) as Obj[];
  const backups = ((await lab.kube.get(`/apis/${CNPG}/backups`)).items ?? []) as Obj[];
  const clusters = await Promise.all(list.map(async (c) => {
    const ns = c.metadata.namespace;
    const name = c.metadata.name;
    const pods = ((await lab.kube.get(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(`cnpg.io/cluster=${name},cnpg.io/podRole=instance`)}`)).items ?? []) as Obj[];
    const primary = pods.find((p) => p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary');
    const mine = backups.filter((b) => b.spec?.cluster?.name === name && b.metadata.namespace === ns).sort((a, b) => (a.metadata.creationTimestamp ?? '').localeCompare(b.metadata.creationTimestamp ?? ''));
    const last = mine[mine.length - 1];
    const st = op.clusters.get(`${ns}/${name}`);
    const orders = st?.db && !st.db.closed ? await st.db.count('orders').catch(() => null) : null;
    const arch = (c.status?.conditions ?? []).find((x: Obj) => x.type === 'ContinuousArchiving');
    return {
      namespace: ns, name, phase: c.status?.phase ?? '', ready: (c.status?.conditions ?? []).some((x: Obj) => x.type === 'Ready' && x.status === 'True'),
      instances: c.spec?.instances ?? 1, readyInstances: c.status?.readyInstances ?? 0,
      primary: c.status?.currentPrimary ?? primary?.metadata.name ?? '', primaryNode: primary?.spec?.nodeName ?? '',
      timeline: c.status?.timelineID ?? 1,
      pods: pods.map((p) => ({ name: p.metadata.name, node: p.spec?.nodeName ?? '', role: p.metadata.labels?.['cnpg.io/instanceRole'] ?? '', phase: p.status?.phase ?? '' })),
      nodes: [...new Set(pods.map((p) => p.spec?.nodeName).filter(Boolean))],
      backupConfigured: !!c.spec?.backup?.barmanObjectStore, archiving: arch?.status === 'True',
      lastArchivedWALTime: c.status?.lastArchivedWALTime ?? '',
      lastBackup: last ? { name: last.metadata.name, phase: last.status?.phase ?? '', time: last.status?.stoppedAt ?? last.status?.startedAt ?? '' } : null,
      lastSuccessfulBackup: c.status?.lastSuccessfulBackup ?? '',
      recoveredFrom: c.spec?.bootstrap?.recovery ? (c.spec.bootstrap.recovery.source ?? c.spec.bootstrap.recovery.backup?.name ?? '') : '',
      recoveryTargetTime: c.spec?.bootstrap?.recovery?.recoveryTarget?.targetTime ?? '',
      orders,
    };
  }));
  return {
    clusters,
    backups: backups.map((b) => ({ namespace: b.metadata.namespace, name: b.metadata.name, cluster: b.spec?.cluster?.name ?? '', phase: b.status?.phase ?? '', time: b.status?.stoppedAt ?? '' })),
  };
}

