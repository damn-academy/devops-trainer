// Commands of the platform itself: power a node off and on, `nuke` for the
// finale, a plain `curl` over the in-tab service network (a module may
// register a richer one under the same name), and the files the learner
// starts with.

import { NODES } from '../cozystack-kw/nodes';
import { ApiError, type Obj } from '../cozystack-kw/client';
import { DUCKEATS_FILES } from './gitops/seed';
import type { LabTab } from './platform';
import type { CmdIO } from './types';

/** The namespace of the DuckEats app and its database. */
export const APP_NS = 'duckeats';
/** The CloudNativePG cluster with the orders. */
export const DB_CLUSTER = 'orders-db';

/** Part 1: the Deployment hello as a file, to apply over the one created with kubectl create. */
export const HELLO_YAML = `# The same Deployment as "kubectl create deployment hello --image=nginx",
# written as a file. Change replicas and apply the file again.
apiVersion: apps/v1
kind: Deployment
metadata:
  name: hello
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: hello
  template:
    metadata:
      labels:
        app: hello
    spec:
      containers:
        - name: nginx
          image: nginx
`;

/** Part 3: DuckEats as its developer runs it, the same manifests that part 4 puts into git. */
export const APP_YAML = `${DUCKEATS_FILES['deployment.yaml']}---
${DUCKEATS_FILES['service.yaml']}`;

/** The lab's own commands for help: what each simulates and its real-world equivalent. */
export const LAB_ONLY_HELP: Record<string, string> = {
  node: 'simulates a server losing power or coming back (real life: a pulled power cable, or stopping the machine in the cloud console)',
  nuke: `deletes the ${APP_NS} namespace and narrates it (real life: kubectl delete namespace ${APP_NS})`,
  load: 'controls the load that hey started (real life: Ctrl+C on the load generator; status is its report)',
  dashboard: 'a live view of traffic, latency, CPU and replicas, q quits (real life: a Grafana dashboard)',
  edit: 'a small full-screen editor, Ctrl+S saves, Ctrl+X exits (real life: nano or vim)',
  nano: 'the same editor as edit',
  vi: 'the same editor as edit',
  vim: 'the same editor as edit',
};

export const DB_YAML = `# A PostgreSQL cluster managed by the CloudNativePG operator:
# one primary and two replicas, each on its own node.
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: ${DB_CLUSTER}
  namespace: ${APP_NS}
spec:
  instances: 3
  storage:
    size: 1Gi
`;

/** Where the backups go: the in-tab object storage. */
export const BACKUP_PATH = 's3://backups/';
export const S3_ENDPOINT = 'http://minio.backup.svc:9000';
const CREDS = `apiVersion: v1
kind: Secret
metadata:
  name: backup-creds
  namespace: ${APP_NS}
stringData:
  ACCESS_KEY_ID: BACKUPLAB
  ACCESS_SECRET_KEY: backup-lab-secret
`;

export const BACKUP_YAML = `# Continuous backup of ${DB_CLUSTER} to object storage: base backups plus
# the write-ahead log, so the database can be restored to any moment.
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: ${DB_CLUSTER}
  namespace: ${APP_NS}
spec:
  instances: 3
  storage:
    size: 1Gi
  backup:
    barmanObjectStore:
      destinationPath: ${BACKUP_PATH}
      endpointURL: ${S3_ENDPOINT}
      s3Credentials:
        accessKeyId:
          name: backup-creds
          key: ACCESS_KEY_ID
        secretAccessKey:
          name: backup-creds
          key: ACCESS_SECRET_KEY
---
${CREDS}`;

export const BACKUP_NOW_YAML = `# Take a base backup now.
apiVersion: postgresql.cnpg.io/v1
kind: Backup
metadata:
  name: ${DB_CLUSTER}-base
  namespace: ${APP_NS}
spec:
  cluster:
    name: ${DB_CLUSTER}
`;

export const RESTORE_YAML = `# Recreate ${DB_CLUSTER} from object storage, replaying the write-ahead log
# up to targetTime. Set it to a moment before the nuke (UTC, see \`date\`).
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: ${DB_CLUSTER}
  namespace: ${APP_NS}
spec:
  instances: 3
  storage:
    size: 1Gi
  bootstrap:
    recovery:
      source: ${DB_CLUSTER}
      recoveryTarget:
        targetTime: "2026-12-10T21:00:00Z"
  externalClusters:
  - name: ${DB_CLUSTER}
    barmanObjectStore:
      serverName: ${DB_CLUSTER}
      destinationPath: ${BACKUP_PATH}
      endpointURL: ${S3_ENDPOINT}
      s3Credentials:
        accessKeyId:
          name: backup-creds
          key: ACCESS_KEY_ID
        secretAccessKey:
          name: backup-creds
          key: ACCESS_SECRET_KEY
---
${CREDS}`;

const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); res(); });
});

const RED = '\x1b[31m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const OFF = '\x1b[0m';

export function registerPlatformCommands(tab: LabTab): void {
  tab.files.write('hello.yaml', HELLO_YAML);
  tab.files.write('app.yaml', APP_YAML);
  tab.files.write('db.yaml', DB_YAML);
  tab.files.write('backup.yaml', BACKUP_YAML);
  tab.files.write('backup-now.yaml', BACKUP_NOW_YAML);
  tab.files.write('restore.yaml', RESTORE_YAML);

  tab.command('node', async (args, io) => {
    const [action, name] = args;
    const names = NODES.map((n) => n.name);
    if (!['off', 'on'].includes(action) || !names.includes(name)) {
      io.err(`usage: node off|on <${names.join('|')}>\n`);
      return 2;
    }
    if (action === 'off') {
      if (tab.nodes.failed().includes(name)) {
        io.out(`${name} is already powered off.\n`);
        return 0;
      }
      tab.nodes.fail(name);
      tab.log(`${RED}node ${name} powered off${OFF}`);
      io.out(`${DIM}[lab] This command simulates a server losing power; kubectl has no such command, and in real life the power fails or someone pulls the cable.${OFF}\n`);
      io.out(`${BOLD}${name}: power off.${OFF} Its kubelet stops renewing the node Lease and its pods stop answering.\n`);
      io.out(`The node lifecycle controller marks ${name} NotReady about 20 seconds after the last heartbeat (the lab shortens this; Kubernetes waits 40-50 seconds by default).\n`);
      io.out(`${DIM}watch it: kubectl get nodes -w${OFF}\n`);
      return 0;
    }
    if (!tab.nodes.failed().includes(name)) {
      io.out(`${name} is already on.\n`);
      return 0;
    }
    await tab.nodes.recover(name);
    tab.log(`node ${name} powered on`);
    io.out(`${name}: power on. The kubelet reports Ready again.\n`);
    return 0;
  }, 'node off|on <srv1|srv2|srv3>   [lab] power a node off (it stops answering) or back on');

  tab.command('nuke', async (args, io) => nuke(tab, args, io), `nuke                       [lab] delete the ${APP_NS} namespace and the ${DB_CLUSTER} database (the finale)`);

  tab.command('curl', async (args, io) => {
    let method = 'GET';
    let data: string | undefined;
    let url = '';
    let include = false;
    const headers: Record<string, string> = {};
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-X' || a === '--request') method = args[++i] ?? method;
      else if (a === '-d' || a === '--data' || a === '--data-raw') { data = args[++i]; if (method === 'GET') method = 'POST'; }
      else if (a === '-H' || a === '--header') { const [k, ...v] = (args[++i] ?? '').split(':'); headers[k.trim()] = v.join(':').trim(); }
      else if (a === '-i' || a === '--include') include = true;
      else if (a === '-s' || a === '-S' || a === '-sS' || a === '-f' || a === '-fsS') continue;
      else if (!a.startsWith('-')) url = a;
    }
    if (!url) {
      io.err('curl: try \'curl http://<service>.<namespace>/path\'\n');
      return 2;
    }
    if (data && !Object.keys(headers).some((h) => h.toLowerCase() === 'content-type')) headers['Content-Type'] = data.trim().startsWith('{') ? 'application/json' : 'application/x-www-form-urlencoded';
    try {
      const r = await tab.fetch(url, { method, headers, body: data, signal: io.signal });
      if (include) {
        io.out(`HTTP/1.1 ${r.status} ${r.statusText}\n`);
        r.headers.forEach((v, k) => io.out(`${k}: ${v}\n`));
        io.out('\n');
      }
      const text = await r.text();
      io.out(text.endsWith('\n') || !text ? text : `${text}\n`);
      return r.ok ? 0 : 22;
    } catch (e) {
      io.err(`curl: ${(e as Error).message}\n`);
      return 7;
    }
  }, 'curl [-X M] [-d DATA] [-i] <url>   HTTP request to a service in the cluster, e.g. curl http://web.default');
}

/** Deletes the app namespace with its database and waits until both are gone, telling what happens. */
async function nuke(tab: LabTab, args: string[], io: CmdIO): Promise<number> {
  const ns = args.find((a) => !a.startsWith('-')) ?? APP_NS;
  const k = tab.kube;
  const nsObj = await k.getOr(`/api/v1/namespaces/${ns}`);
  if (!nsObj) {
    io.out(`There is no namespace ${ns}: nothing to delete.\n`);
    return 1;
  }
  const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const count = async (path: string) => ((await k.getOr(path))?.items ?? []).length as number;
  const clusters: Obj[] = ((await k.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters`).catch(() => undefined))?.items ?? []);
  const [deploys, podsN, svcs, secrets, pvcs] = await Promise.all([
    count(`/apis/apps/v1/namespaces/${ns}/deployments`), count(`/api/v1/namespaces/${ns}/pods`), count(`/api/v1/namespaces/${ns}/services`),
    count(`/api/v1/namespaces/${ns}/secrets`), count(`/api/v1/namespaces/${ns}/persistentvolumeclaims`),
  ]);
  io.out(`${DIM}[lab] In a real cluster the same is: kubectl delete namespace ${ns}${OFF}\n`);
  io.out(`${RED}${BOLD}NUKE${OFF} ${RED}namespace ${ns}${OFF}\n`);
  io.out(`  about to delete: ${many(deploys, 'deployment')}, ${many(podsN, 'pod')}, ${many(svcs, 'service')}, ${many(secrets, 'secret')}, ${many(pvcs, 'volume')}`);
  io.out(clusters.length ? `, Postgres cluster${clusters.length > 1 ? 's' : ''} ${clusters.map((c) => c.metadata.name).join(', ')} with every row in ${clusters.length > 1 ? 'them' : 'it'}.\n` : '.\n');
  for (let i = 3; i > 0; i--) {
    io.out(`  ${i}…\r`);
    await sleep(700, io.signal);
    if (io.signal.aborted) {
      io.out('\n  aborted, nothing deleted.\n');
      return 130;
    }
  }
  // The last moment with all the orders, for the point-in-time restore.
  const before = new Date(tab.clock() - 5000);
  const pg = before.toISOString().replace(/\.\d+Z$/, 'Z');
  tab.files.write('restore.yaml', RESTORE_YAML.replace(/targetTime: ".*"/, `targetTime: "${pg}"`));
  tab.log(`${RED}nuke: deleting namespace ${ns}${OFF}`);
  for (const c of clusters) {
    await k.del(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/${c.metadata.name}`);
    io.out(`  ${RED}deleted${OFF} cluster.postgresql.cnpg.io/${c.metadata.name}\n`);
  }
  await k.del(`/api/v1/namespaces/${ns}`);
  io.out(`  ${RED}deleted${OFF} namespace/${ns}; the namespace controller now removes everything in it\n`);
  const t0 = Date.now();
  for (;;) {
    if (io.signal.aborted) return 130;
    const left = await k.getOr(`/api/v1/namespaces/${ns}`).catch((e) => (e instanceof ApiError ? undefined : Promise.reject(e)));
    if (!left || left.metadata.uid !== nsObj.metadata.uid) break;
    const p = await count(`/api/v1/namespaces/${ns}/pods`).catch(() => 0);
    io.out(`  terminating… ${p} pods left (${Math.round((Date.now() - t0) / 1000)} s)   \r`);
    if (Date.now() - t0 > 120_000) {
      io.out(`\n  namespace ${ns} is still terminating; check: kubectl get ns ${ns} -o yaml\n`);
      return 1;
    }
    await sleep(1000, io.signal);
  }
  io.out(`\n${BOLD}Gone.${OFF} The app, its database and every order in it no longer exist in this cluster.\n`);
  io.out(`What is left: the desired state in git, and the backups in object storage.\n`);
  io.out(`${DIM}restore.yaml now restores to ${pg}, five seconds before the nuke: cat restore.yaml${OFF}\n`);
  tab.log(`${RED}nuke: namespace ${ns} deleted${OFF}`);
  return 0;
}
