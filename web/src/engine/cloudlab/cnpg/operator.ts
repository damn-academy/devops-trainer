// The CloudNativePG operator, emulated on the lab's real Kubernetes. For every
// postgresql.cnpg.io/v1 Cluster it creates what the real operator creates
// (instance pods with anti-affinity, their claims, the -rw/-ro/-r Services,
// the -app Secret, the initdb/join/full-recovery Jobs) and walks the status
// through the operator's phases and conditions. The real kube-scheduler places
// the pods; the virtual kubelet runs them. When the primary's node stops
// answering, a replica is promoted and the -rw Service follows the role label.
// Backups and continuous WAL archiving go to object storage (objectstore.ts);
// a Cluster bootstrapped with recovery restores a base backup and replays the
// archived WAL up to recoveryTarget.targetTime.

import { apiPath, ApiError, setCondition, type Obj } from '../../cozystack-kw/client';
import type { Lab } from '../types';
import { Database, lsnText, type WalRecord } from './db';
import { getObject, listObjects, putObject, resolveTarget, type Barman, type Target } from './objectstore';
import { cronMatches } from './cron';

export const CNPG = 'postgresql.cnpg.io/v1';
export const OPERATOR_VERSION = '1.30.2';
export const IMAGE = 'ghcr.io/cloudnative-pg/postgresql:18.1-system-trixie';

export const PHASE = {
  primary: 'Setting up primary',
  replica: 'Creating a new replica',
  waiting: 'Waiting for the instances to become active',
  healthy: 'Cluster in healthy state',
  failover: 'Failing over',
  switchover: 'Switchover in progress',
  scaleDown: 'Scaling down replicas',
} as const;

export interface OperatorOptions {
  /** Pause between the operator's visible steps, ms. */
  stepMs?: number;
  /** How long a powered-off primary node is tolerated before the failover even if the node is still Ready, ms. */
  unreachableMs?: number;
  /** archive_timeout: how often pending WAL is shipped, ms. */
  archiveMs?: number;
}

export interface Snapshot {
  primary?: string;
  primaryNode?: string;
  primaryNodeReady: boolean;
  replicas: { name: string; node: string; ok: boolean }[];
}

export interface ClusterState {
  key: string;
  ns: string;
  name: string;
  uid: string;
  db?: Database;
  ready: boolean;
  provisioning: boolean;
  retryAt: number;
  failingOver: boolean;
  unreachableSince?: number;
  timeline: number;
  systemID: string;
  snap: Snapshot;
  archive: { config: string; target?: Target; error?: string; seg: number; lastFlush: number; lastWal?: string; lastWalTime?: string };
  appSecret?: { user: string; password: string };
  stops: (() => void)[];
}

const nowIso = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const microIso = () => new Date().toISOString().replace('Z', '000Z');
const hex8 = (n: number) => n.toString(16).toUpperCase().padStart(8, '0');
export const walName = (tl: number, seg: number) => `${hex8(tl)}${hex8(Math.floor(seg / 256))}${hex8(seg % 256)}`;
const b64 = (s: string) => btoa(s);

function password(): string {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
}

const isReady = (o: Obj | undefined) => (o?.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');

/** Parses recoveryTarget.targetTime the way Postgres reads recovery_target_time (no zone means UTC). */
export function parseTargetTime(s: string): number {
  let v = s.trim().replace(' ', 'T');
  if (/[+-]\d\d$/.test(v)) v += ':00';
  if (!/(Z|[+-]\d\d:?\d\d)$/i.test(v)) v += 'Z';
  const t = Date.parse(v);
  if (Number.isNaN(t)) throw new Error(`invalid recoveryTarget.targetTime ${JSON.stringify(s)}`);
  return t;
}

export function backupId(t: number): string {
  return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '');
}

export class Operator {
  readonly clusters = new Map<string, ClusterState>();
  private stops: (() => void)[] = [];
  private stepMs: number;
  private unreachableMs: number;
  private archiveMs: number;
  private busy = new Set<string>();
  private schedules = new Map<string, Obj>();
  private lastCron = 0;

  constructor(private lab: Lab, o: OperatorOptions = {}) {
    this.stepMs = o.stepMs ?? 2000;
    this.unreachableMs = o.unreachableMs ?? 45_000;
    this.archiveMs = o.archiveMs ?? 5000;
  }

  private sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  private get kube() { return this.lab.kube; }

  start(): void {
    this.stops.push(this.kube.informer(`/apis/${CNPG}/clusters`, (type, c) => {
      if (type === 'DELETED') void this.deleted(c);
      else void this.reconcile(c);
    }));
    this.stops.push(this.kube.informer(`/apis/${CNPG}/backups`, (type, b) => {
      if (type !== 'DELETED' && !b.status?.phase) void this.backup(b);
    }));
    this.stops.push(this.kube.informer(`/apis/${CNPG}/scheduledbackups`, (type, s) => {
      const key = `${s.metadata.namespace}/${s.metadata.name}`;
      if (type === 'DELETED') this.schedules.delete(key);
      else this.schedules.set(key, s);
    }));
    const tick = setInterval(() => void this.tick(), 1000);
    this.stops.push(() => clearInterval(tick));
  }

  stop(): void {
    for (const s of this.stops) s();
    for (const st of this.clusters.values()) for (const s of st.stops) s();
  }

  private async tick() {
    for (const st of [...this.clusters.values()]) {
      const c = await this.kube.getOr(apiPath(CNPG, 'clusters', st.ns, st.name)).catch(() => undefined);
      if (c && c.metadata.uid === st.uid) void this.reconcile(c);
    }
    await this.cron().catch((e) => this.lab.log(`scheduled backups: ${String(e)}`));
  }

  // ── helpers ──

  private owner(c: Obj) {
    return [{ apiVersion: CNPG, kind: 'Cluster', name: c.metadata.name, uid: c.metadata.uid, controller: true, blockOwnerDeletion: true }];
  }

  /** Creates an object; an object of the same name left by a deleted cluster of the same name is waited out first. */
  private async ensure(path: string, obj: Obj) {
    for (let i = 0; ; i++) {
      try {
        await this.kube.create(path, obj);
        return;
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) throw e;
      }
      const want = obj.metadata.ownerReferences?.[0]?.uid;
      if (!want) return;
      const cur = await this.kube.getOr(`${path}/${obj.metadata.name}`);
      if (cur && (cur.metadata.ownerReferences ?? []).some((o: Obj) => o.uid === want)) return;
      if (i > 600) throw new Error(`${obj.kind} ${obj.metadata.name} of a deleted cluster is still there`);
      await this.sleep(250);
    }
  }

  private async status(c: Obj, s: Obj) {
    await this.kube.merge(apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name, 'status'), { status: s });
  }

  private async fresh(c: Obj): Promise<Obj> {
    return (await this.kube.getOr(apiPath(CNPG, 'clusters', c.metadata.namespace, c.metadata.name))) ?? c;
  }

  async event(o: Obj, reason: string, message: string, type: 'Normal' | 'Warning' = 'Normal') {
    const t = nowIso();
    const ns = o.metadata.namespace;
    await this.kube.create(`/api/v1/namespaces/${ns}/events`, {
      apiVersion: 'v1', kind: 'Event',
      metadata: { name: `${o.metadata.name}.${Date.now().toString(16)}${Math.floor(Math.random() * 4096).toString(16)}`, namespace: ns },
      involvedObject: { apiVersion: o.apiVersion ?? CNPG, kind: o.kind ?? 'Cluster', name: o.metadata.name, namespace: ns, uid: o.metadata.uid, resourceVersion: o.metadata.resourceVersion },
      reason, message, type, count: 1, firstTimestamp: t, lastTimestamp: t,
      source: { component: 'cloudnative-pg' }, reportingComponent: 'cloudnative-pg', reportingInstance: 'cnpg-controller-manager',
    }).catch(() => {});
    this.lab.log(`${ns}/${o.metadata.name}: ${message}`);
  }

  private async pods(c: Obj): Promise<Obj[]> {
    const sel = encodeURIComponent(`cnpg.io/cluster=${c.metadata.name},cnpg.io/podRole=instance`);
    return ((await this.kube.get(`/api/v1/namespaces/${c.metadata.namespace}/pods?labelSelector=${sel}`)).items ?? []) as Obj[];
  }

  private async nodeReadiness(): Promise<Map<string, boolean>> {
    const nodes = ((await this.kube.get('/api/v1/nodes')).items ?? []) as Obj[];
    return new Map(nodes.map((n) => [n.metadata.name, isReady(n)]));
  }

  private instancePod(c: Obj, name: string, role: 'primary' | 'replica'): Obj {
    const cl = c.metadata.name;
    const labels = { 'cnpg.io/cluster': cl, 'cnpg.io/instanceName': name, 'cnpg.io/podRole': 'instance', 'cnpg.io/instanceRole': role, role, ...(c.spec?.inheritedMetadata?.labels ?? {}) };
    const required = c.spec?.affinity?.podAntiAffinityType === 'required';
    const term = { topologyKey: c.spec?.affinity?.topologyKey ?? 'kubernetes.io/hostname', labelSelector: { matchExpressions: [{ key: 'cnpg.io/cluster', operator: 'In', values: [cl] }, { key: 'cnpg.io/podRole', operator: 'In', values: ['instance'] }] } };
    const anti = c.spec?.affinity?.enablePodAntiAffinity === false ? undefined : required
      ? { podAntiAffinity: { requiredDuringSchedulingIgnoredDuringExecution: [term] } }
      : { podAntiAffinity: { preferredDuringSchedulingIgnoredDuringExecution: [{ weight: 100, podAffinityTerm: term }] } };
    return {
      apiVersion: 'v1', kind: 'Pod',
      metadata: { name, namespace: c.metadata.namespace, labels, annotations: { 'cnpg.io/operatorVersion': OPERATOR_VERSION, 'cnpg.io/podEnvHash': 'lab' }, ownerReferences: this.owner(c) },
      spec: {
        hostname: name, subdomain: `${cl}-any`,
        ...(anti ? { affinity: anti } : {}),
        ...(c.spec?.affinity?.nodeSelector ? { nodeSelector: c.spec.affinity.nodeSelector } : {}),
        ...(c.spec?.affinity?.tolerations ? { tolerations: c.spec.affinity.tolerations } : {}),
        containers: [{
          name: 'postgres', image: c.spec?.imageName ?? IMAGE, command: ['/controller/manager', 'instance', 'run'],
          ports: [{ name: 'postgresql', containerPort: 5432, protocol: 'TCP' }, { name: 'metrics', containerPort: 9187, protocol: 'TCP' }, { name: 'status', containerPort: 8000, protocol: 'TCP' }],
          resources: c.spec?.resources ?? {},
          readinessProbe: { httpGet: { path: '/readyz', port: 8000 }, periodSeconds: 10 },
          volumeMounts: [{ name: 'pgdata', mountPath: '/var/lib/postgresql/data' }],
        }],
        volumes: [{ name: 'pgdata', persistentVolumeClaim: { claimName: name } }],
        terminationGracePeriodSeconds: c.spec?.stopDelay ?? 1800,
      },
    };
  }

  private claim(c: Obj, name: string): Obj {
    return {
      apiVersion: 'v1', kind: 'PersistentVolumeClaim',
      metadata: { name, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceName': name, 'cnpg.io/pvcRole': 'PG_DATA' }, ownerReferences: this.owner(c) },
      spec: { accessModes: ['ReadWriteOnce'], resources: { requests: { storage: c.spec?.storage?.size ?? '1Gi' } }, storageClassName: c.spec?.storage?.storageClass ?? 'replicated' },
    };
  }

  /** Waits for the claim to bind; if no provisioner answers, provisions the volume as a CSI driver would. */
  private async bindClaim(ns: string, name: string) {
    for (let i = 0; i < 40; i++) {
      const pvc = await this.kube.getOr(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${name}`);
      if (!pvc || pvc.spec?.volumeName) return;
      if (i === 12) {
        await this.ensure('/api/v1/persistentvolumes', {
          apiVersion: 'v1', kind: 'PersistentVolume',
          metadata: { name: `pvc-${pvc.metadata.uid}`, annotations: { 'pv.kubernetes.io/provisioned-by': 'replicated.csi.lab' } },
          spec: {
            capacity: { storage: pvc.spec.resources?.requests?.storage ?? '1Gi' }, accessModes: pvc.spec.accessModes ?? ['ReadWriteOnce'],
            persistentVolumeReclaimPolicy: 'Delete', storageClassName: pvc.spec.storageClassName ?? '', volumeMode: 'Filesystem',
            claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', namespace: ns, name, uid: pvc.metadata.uid },
            csi: { driver: 'replicated.csi.lab', volumeHandle: `pvc-${pvc.metadata.uid}`, fsType: 'ext4' },
          },
        }).catch(() => {});
      }
      await this.sleep(250);
    }
  }

  private job(c: Obj, instance: string, kind: 'initdb' | 'join' | 'full-recovery'): Obj {
    const labels = { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/jobRole': kind, 'cnpg.io/instanceName': instance };
    return {
      apiVersion: 'batch/v1', kind: 'Job',
      metadata: { name: `${instance}-${kind}`, namespace: c.metadata.namespace, labels, ownerReferences: this.owner(c) },
      spec: { backoffLimit: 6, template: { metadata: { labels }, spec: { restartPolicy: 'Never', containers: [{ name: kind, image: c.spec?.imageName ?? IMAGE, command: ['/controller/manager', 'instance', kind === 'full-recovery' ? 'restore' : kind] }], volumes: [{ name: 'pgdata', persistentVolumeClaim: { claimName: instance } }] } } },
    };
  }

  private service(c: Obj, suffix: string, selector: Obj): Obj {
    return {
      apiVersion: 'v1', kind: 'Service',
      metadata: { name: `${c.metadata.name}-${suffix}`, namespace: c.metadata.namespace, labels: { 'cnpg.io/cluster': c.metadata.name }, annotations: { 'cnpg.io/operatorVersion': OPERATOR_VERSION }, ownerReferences: this.owner(c) },
      spec: { type: 'ClusterIP', selector, ports: [{ name: 'postgres', port: 5432, targetPort: 5432, protocol: 'TCP' }] },
    };
  }

  private secret(c: Obj, suffix: string, user: string, db: string, pw: string): Obj {
    const host = `${c.metadata.name}-rw`;
    const ns = c.metadata.namespace;
    return {
      apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/basic-auth',
      metadata: { name: `${c.metadata.name}-${suffix}`, namespace: ns, labels: { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/reload': 'true', 'cnpg.io/userType': suffix === 'app' ? 'app' : 'superuser' }, ownerReferences: this.owner(c) },
      data: {
        username: b64(user), user: b64(user), password: b64(pw), dbname: b64(db), host: b64(host), port: b64('5432'),
        uri: b64(`postgresql://${user}:${pw}@${host}.${ns}:5432/${db}`),
        'fqdn-uri': b64(`postgresql://${user}:${pw}@${host}.${ns}.svc.cluster.local:5432/${db}`),
        'jdbc-uri': b64(`jdbc:postgresql://${host}.${ns}:5432/${db}?password=${pw}&user=${user}`),
        pgpass: b64(`${host}:5432:${db}:${user}:${pw}\n`),
      },
    };
  }

  private async waitPod(ns: string, name: string): Promise<Obj> {
    for (let i = 0; i < 1200; i++) {
      const p = await this.kube.getOr(`/api/v1/namespaces/${ns}/pods/${name}`);
      if (p?.status?.phase === 'Running') return p;
      await this.sleep(250);
    }
    throw new Error(`instance ${name} did not start`);
  }

  private async waitJob(ns: string, name: string) {
    for (let i = 0; i < 1200; i++) {
      const j = await this.kube.getOr(`/apis/batch/v1/namespaces/${ns}/jobs/${name}`);
      if ((j?.status?.succeeded ?? 0) > 0) return;
      if (!j) throw new Error(`job ${name} disappeared`);
      await this.sleep(250);
    }
    throw new Error(`job ${name} did not complete`);
  }

  private stateOf(c: Obj): ClusterState {
    const key = `${c.metadata.namespace}/${c.metadata.name}`;
    let st = this.clusters.get(key);
    if (st && st.uid !== c.metadata.uid) {
      void this.drop(st);
      st = undefined;
    }
    if (!st) {
      st = {
        key, ns: c.metadata.namespace, name: c.metadata.name, uid: c.metadata.uid, ready: false, provisioning: false, retryAt: 0, failingOver: false,
        timeline: 1, systemID: String(7_400_000_000_000_000_000n + BigInt(Math.floor(Math.random() * 1e15))),
        snap: { primaryNodeReady: false, replicas: [] }, archive: { config: '', seg: 1, lastFlush: 0 }, stops: [],
      };
      this.clusters.set(key, st);
    }
    return st;
  }

  // ── reconcile ──

  async reconcile(c: Obj): Promise<void> {
    if (c.metadata.deletionTimestamp) return;
    const st = this.stateOf(c);
    if (this.busy.has(st.key)) return;
    this.busy.add(st.key);
    try {
      if (!st.ready) {
        if (this.lab.clock() < st.retryAt) return;
        await this.provision(c, st);
        return;
      }
      await this.archiving(c, st);
      await this.observe(c, st);
    } catch (e) {
      st.retryAt = this.lab.clock() + 10_000;
      const msg = e instanceof Error ? e.message : String(e);
      this.lab.log(`${st.key}: ${msg}`);
      if (!st.ready) await this.status(c, { phaseReason: msg }).catch(() => {});
    } finally {
      this.busy.delete(st.key);
    }
  }

  private names(c: Obj, n: number) {
    return Array.from({ length: n }, (_, i) => `${c.metadata.name}-${i + 1}`);
  }

  private async provision(c: Obj, st: ClusterState) {
    const ns = c.metadata.namespace;
    const n: number = c.spec?.instances ?? 1;
    const names = this.names(c, n);
    const recovery = c.spec?.bootstrap?.recovery;
    st.provisioning = true;
    await this.status(c, {
      phase: PHASE.primary, phaseReason: `Creating primary instance ${names[0]}${recovery ? ' (recovery)' : ''}`, instances: n, readyInstances: 0, latestGeneratedNode: 1, targetPrimary: names[0],
      instanceNames: [], writeService: `${c.metadata.name}-rw`, readService: `${c.metadata.name}-r`, image: c.spec?.imageName ?? IMAGE, timelineID: 1,
      cloudNativePGOperatorHash: 'lab', conditions: setCondition((await this.fresh(c)).status?.conditions, { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' }),
    });
    // The application user's secret: reuse a password the user brought in bootstrap.initdb.secret.
    const existing = await this.kube.getOr(`/api/v1/namespaces/${ns}/secrets/${c.metadata.name}-app`);
    if (existing) st.appSecret = { user: atob(existing.data?.username ?? b64('app')), password: atob(existing.data?.password ?? '') };
    else {
      st.appSecret = { user: c.spec?.bootstrap?.initdb?.owner ?? 'app', password: password() };
      await this.ensure(`/api/v1/namespaces/${ns}/secrets`, this.secret(c, 'app', st.appSecret.user, c.spec?.bootstrap?.initdb?.database ?? 'app', st.appSecret.password));
    }
    if (c.spec?.enableSuperuserAccess) await this.ensure(`/api/v1/namespaces/${ns}/secrets`, this.secret(c, 'superuser', 'postgres', '*', password()));
    await this.ensure(`/api/v1/namespaces/${ns}/services`, this.service(c, 'rw', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceRole': 'primary' }));
    await this.ensure(`/api/v1/namespaces/${ns}/services`, this.service(c, 'ro', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/instanceRole': 'replica' }));
    await this.ensure(`/api/v1/namespaces/${ns}/services`, this.service(c, 'r', { 'cnpg.io/cluster': c.metadata.name, 'cnpg.io/podRole': 'instance' }));
    this.onServices?.(st);

    for (let i = 1; i <= n; i++) {
      const name = names[i - 1];
      await this.ensure(`/api/v1/namespaces/${ns}/persistentvolumeclaims`, this.claim(c, name));
      await this.bindClaim(ns, name);
      if (i === 1) {
        const kind = recovery ? 'full-recovery' : 'initdb';
        await this.ensure(`/apis/batch/v1/namespaces/${ns}/jobs`, this.job(c, name, kind));
        await this.event(c, 'CreatingInstance', recovery ? `Primary instance (from backup)` : 'Primary instance (initdb)');
        if (!st.db) st.db = recovery ? await this.recover(c, st) : await Database.initdb(() => this.lab.clock());
        await this.waitJob(ns, `${name}-${kind}`);
      } else {
        await this.ensure(`/apis/batch/v1/namespaces/${ns}/jobs`, this.job(c, name, 'join'));
        await this.event(c, 'CreatingInstance', `Creating instance ${name}`);
        await this.waitJob(ns, `${name}-join`);
      }
      await this.ensure(`/api/v1/namespaces/${ns}/pods`, this.instancePod(c, name, i === 1 ? 'primary' : 'replica'));
      await this.waitPod(ns, name);
      await this.sleep(this.stepMs);
      const created = names.slice(0, i);
      const cur = await this.fresh(c);
      let conds = setCondition(cur.status?.conditions, { type: 'Initialized', status: 'True', reason: 'BootstrapCompleted', message: 'Cluster has been bootstrapped' });
      if (i > 1) conds = setCondition(conds, { type: 'ConsistentSystemID', status: 'True', reason: 'Unique', message: 'A single, unique system ID was found across reporting instances.' });
      conds = setCondition(conds, i < n ? { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' } : { type: 'Ready', status: 'True', reason: 'ClusterIsReady', message: 'Cluster is Ready' });
      await this.status(c, {
        phase: i < n ? PHASE.replica : PHASE.healthy, phaseReason: i < n ? `Creating replica ${names[i]}` : '',
        readyInstances: i, latestGeneratedNode: i, currentPrimary: names[0], currentPrimaryTimestamp: cur.status?.currentPrimaryTimestamp ?? microIso(),
        instanceNames: created, instancesStatus: { healthy: created }, healthyPVC: created, timelineID: st.timeline,
        instancesReportedState: Object.fromEntries(created.map((x, k) => [x, { isPrimary: k === 0, timeLineID: st.timeline }])),
        conditions: conds,
      });
    }
    st.ready = true;
    st.provisioning = false;
    this.lab.log(`${st.key}: ${PHASE.healthy}, ${n} instances`);
    await this.snapshot(await this.fresh(c), st);
  }

  /** Called once a cluster's Services exist: the module routes them to the database. */
  onServices?: (st: ClusterState) => void;

  private async recover(c: Obj, st: ClusterState): Promise<Database> {
    const rec = c.spec.bootstrap.recovery;
    const ns = c.metadata.namespace;
    let barman: Barman | undefined;
    let serverName: string;
    let only: string | undefined;
    if (rec.backup?.name) {
      const b = await this.kube.getOr(apiPath(CNPG, 'backups', ns, rec.backup.name));
      if (!b) throw new Error(`backup ${rec.backup.name} not found`);
      if (b.status?.phase !== 'completed') throw new Error(`backup ${rec.backup.name} is not completed`);
      barman = { destinationPath: b.status.destinationPath, endpointURL: b.status.endpointURL, s3Credentials: b.status.s3Credentials };
      serverName = b.status.serverName;
      only = b.status.backupID;
    } else {
      const ext = (c.spec.externalClusters ?? []).find((x: Obj) => x.name === rec.source);
      if (!ext) throw new Error(`missing external cluster ${JSON.stringify(rec.source ?? '')} in externalClusters`);
      if (!ext.barmanObjectStore) throw new Error(`external cluster ${ext.name} has no barmanObjectStore section`);
      barman = ext.barmanObjectStore as Barman;
      serverName = barman.serverName ?? ext.name;
    }
    const target = await resolveTarget(this.lab, ns, barman, serverName);
    const targetTime = rec.recoveryTarget?.targetTime ? parseTargetTime(rec.recoveryTarget.targetTime) : undefined;
    const infos: Obj[] = [];
    for (const k of await listObjects(this.lab, target, 'base/')) {
      if (!k.endsWith('/backup.info')) continue;
      infos.push(JSON.parse(await (await getObject(this.lab, target, k)).text()));
    }
    const candidates = infos.filter((i) => (!only || i.backupId === only) && (targetTime === undefined || i.endTime <= targetTime)).sort((a, b) => b.endLsn - a.endLsn);
    const base = candidates[0];
    if (!base) throw new Error(`no target backup found${targetTime !== undefined ? ` before ${new Date(targetTime).toISOString()}` : ''} in ${barman.destinationPath}/${serverName}`);
    this.lab.log(`${st.key}: restoring base backup ${base.backupId} of ${serverName}`);
    const db = await Database.restore(await getObject(this.lab, target, `base/${base.backupId}/data.tar.gz`), base.endLsn, () => this.lab.clock());
    const records: WalRecord[] = [];
    let tl = base.timeline ?? 1;
    for (const k of await listObjects(this.lab, target, 'wals/')) {
      const text = await (await getObject(this.lab, target, k)).text();
      const seg = /([0-9A-F]{24})$/.exec(k)?.[1];
      if (seg) tl = Math.max(tl, parseInt(seg.slice(0, 8), 16));
      for (const line of text.split('\n')) {
        if (!line) continue;
        const r = JSON.parse(line) as WalRecord;
        if (r.lsn > base.endLsn && (targetTime === undefined || r.t <= targetTime)) records.push(r);
      }
    }
    const n = await db.replay(records);
    st.timeline = tl + 1;
    await this.event(c, 'RecoveryCompleted', `Restored backup ${base.backupId} and replayed ${n} WAL records${targetTime !== undefined ? ` up to ${rec.recoveryTarget.targetTime}` : ''}`);
    return db;
  }

  /** Reads pods and nodes into the cluster's snapshot (used by the services between ticks). */
  private async snapshot(c: Obj, st: ClusterState): Promise<{ pods: Obj[]; ready: Map<string, boolean> }> {
    const [pods, ready] = await Promise.all([this.pods(c), this.nodeReadiness()]);
    const failed = new Set(this.lab.nodes.failed());
    const primary = pods.find((p) => p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary' && !p.metadata.deletionTimestamp);
    st.snap = {
      primary: primary?.metadata.name,
      primaryNode: primary?.spec?.nodeName,
      primaryNodeReady: !!primary && ready.get(primary.spec?.nodeName) === true,
      replicas: pods.filter((p) => p !== primary).map((p) => ({ name: p.metadata.name, node: p.spec?.nodeName ?? '', ok: p.status?.phase === 'Running' && !p.metadata.deletionTimestamp && ready.get(p.spec?.nodeName) === true && !failed.has(p.spec?.nodeName) })),
    };
    return { pods, ready };
  }

  /** Steady state: failover, lost pods, scaling, status. */
  private async observe(c: Obj, st: ClusterState) {
    const ns = c.metadata.namespace;
    const { pods, ready } = await this.snapshot(c, st);
    const failed = new Set(this.lab.nodes.failed());
    const byName = new Map(pods.map((p) => [p.metadata.name, p]));
    const healthy = (p: Obj | undefined) => !!p && !p.metadata.deletionTimestamp && p.status?.phase === 'Running' && ready.get(p.spec?.nodeName) === true && !failed.has(p.spec?.nodeName) && isReady(p);
    // A node that came back: its kubelet reports the instance's readiness probe again (the
    // virtual kubelet only reports pods once, so the operator relays the probe result).
    for (const p of pods) {
      const nd = p.spec?.nodeName;
      if (p.status?.phase !== 'Running' || p.metadata.deletionTimestamp || isReady(p) || ready.get(nd) !== true || failed.has(nd)) continue;
      const t = nowIso();
      await this.kube.merge(`/api/v1/namespaces/${ns}/pods/${p.metadata.name}/status`, { status: { conditions: [
        { type: 'PodReadyToStartContainers', status: 'True', lastTransitionTime: t }, { type: 'Initialized', status: 'True', lastTransitionTime: t },
        { type: 'Ready', status: 'True', lastTransitionTime: t }, { type: 'ContainersReady', status: 'True', lastTransitionTime: t }, { type: 'PodScheduled', status: 'True', lastTransitionTime: t },
      ] } }).catch(() => {});
      p.status.conditions = [{ type: 'Ready', status: 'True' }];
    }
    const instanceNames: string[] = c.status?.instanceNames ?? [];
    const primaryName: string = c.status?.currentPrimary ?? instanceNames[0];
    const primary = byName.get(primaryName);

    // Failover: the primary's pod is gone, or its node is NotReady, or the node has not answered for unreachableMs.
    const node = primary?.spec?.nodeName;
    if (node && failed.has(node)) st.unreachableSince ??= this.lab.clock();
    else st.unreachableSince = undefined;
    const lost = !primary || !!primary.metadata.deletionTimestamp || (node !== undefined && ready.get(node) === false) || (st.unreachableSince !== undefined && this.lab.clock() - st.unreachableSince >= this.unreachableMs);
    if (lost) {
      const candidate = instanceNames.map((n) => byName.get(n)).find((p) => p && p.metadata.name !== primaryName && healthy(p));
      if (candidate) {
        await this.promote(c, st, primaryName, candidate.metadata.name, 'failover');
        return;
      }
      if (!primary && instanceNames.includes(primaryName)) {
        // A single instance: bring the primary back on its claim.
        await this.ensure(`/api/v1/namespaces/${ns}/pods`, this.instancePod(c, primaryName, 'primary'));
      }
    }

    // Instances whose pod was deleted come back on their claim, as replicas.
    for (const n of instanceNames) {
      if (n === primaryName || byName.has(n)) continue;
      if (!(await this.kube.getOr(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${n}`))) await this.ensure(`/api/v1/namespaces/${ns}/persistentvolumeclaims`, this.claim(c, n));
      await this.ensure(`/api/v1/namespaces/${ns}/pods`, this.instancePod(c, n, 'replica'));
      await this.event(c, 'CreatingInstance', `Recreating instance ${n}`);
    }

    // Scaling.
    const want: number = c.spec?.instances ?? 1;
    if (want > instanceNames.length) {
      const next = (c.status?.latestGeneratedNode ?? instanceNames.length) + 1;
      const name = `${c.metadata.name}-${next}`;
      await this.status(c, { phase: PHASE.replica, phaseReason: `Creating replica ${name}`, instances: want, latestGeneratedNode: next });
      await this.ensure(`/api/v1/namespaces/${ns}/persistentvolumeclaims`, this.claim(c, name));
      await this.bindClaim(ns, name);
      await this.ensure(`/apis/batch/v1/namespaces/${ns}/jobs`, this.job(c, name, 'join'));
      await this.event(c, 'CreatingInstance', `Creating instance ${name}`);
      await this.waitJob(ns, `${name}-join`);
      await this.ensure(`/api/v1/namespaces/${ns}/pods`, this.instancePod(c, name, 'replica'));
      await this.waitPod(ns, name);
      await this.status(c, { instanceNames: [...instanceNames, name] });
      return;
    }
    if (want < instanceNames.length) {
      const victim = [...instanceNames].reverse().find((n) => n !== primaryName);
      if (victim) {
        await this.status(c, { phase: PHASE.scaleDown, phaseReason: `Scaling down: removing instance ${victim}`, instances: want, instanceNames: instanceNames.filter((n) => n !== victim) });
        await this.kube.del(`/api/v1/namespaces/${ns}/pods/${victim}`);
        await this.kube.del(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${victim}`);
        await this.event(c, 'ScaleDown', `Scaling down: removing instance ${victim}`);
        return;
      }
    }

    // Status from what is running.
    const ok = instanceNames.filter((n) => healthy(byName.get(n)));
    const bad = instanceNames.filter((n) => !ok.includes(n));
    const allOk = ok.length === instanceNames.length && healthy(primary);
    const phase = allOk ? PHASE.healthy : PHASE.waiting;
    const reason = allOk ? '' : bad.length ? `Instance ${bad[0]} is not ready` : '';
    if (c.status?.phase !== phase || c.status?.readyInstances !== ok.length || c.status?.phaseReason !== reason) {
      await this.status(c, {
        phase, phaseReason: reason, readyInstances: ok.length, instancesStatus: { healthy: ok, ...(bad.length ? { failed: bad } : {}) },
        instancesReportedState: Object.fromEntries(instanceNames.map((n) => [n, { isPrimary: n === primaryName, timeLineID: st.timeline, ip: byName.get(n)?.status?.podIP ?? '' }])),
        conditions: setCondition((await this.fresh(c)).status?.conditions, allOk ? { type: 'Ready', status: 'True', reason: 'ClusterIsReady', message: 'Cluster is Ready' } : { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' }),
      });
      if (allOk && c.status?.phase !== PHASE.healthy) this.lab.log(`${st.key}: ${PHASE.healthy}`);
    }
  }

  /** Moves the primary role: relabels the pods (the -rw Service follows) and opens a new timeline. */
  async promote(c: Obj, st: ClusterState, from: string, to: string, why: 'failover' | 'switchover') {
    const ns = c.metadata.namespace;
    st.failingOver = true;
    try {
      await this.status(c, {
        phase: why === 'failover' ? PHASE.failover : PHASE.switchover, phaseReason: `${why === 'failover' ? 'Failing over' : 'Switching over'} from ${from} to ${to}`, targetPrimary: to,
        targetPrimaryTimestamp: microIso(), conditions: setCondition((await this.fresh(c)).status?.conditions, { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' }),
      });
      await this.event(c, why === 'failover' ? 'FailingOver' : 'SwitchoverRequest', why === 'failover' ? `Current primary isn't healthy, initiating a failover to ${to}` : `Switchover from ${from} to ${to} requested`, why === 'failover' ? 'Warning' : 'Normal');
      // Archive what the old primary had written before the timeline changes.
      await this.flush(c, st, true).catch(() => {});
      await this.sleep(this.stepMs);
      if (await this.kube.getOr(`/api/v1/namespaces/${ns}/pods/${from}`)) await this.kube.merge(`/api/v1/namespaces/${ns}/pods/${from}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'replica', role: 'replica' } } }).catch(() => {});
      await this.kube.merge(`/api/v1/namespaces/${ns}/pods/${to}`, { metadata: { labels: { 'cnpg.io/instanceRole': 'primary', role: 'primary' } } });
      st.timeline += 1;
      st.archive.seg += 1;
      await this.status(c, { phase: PHASE.waiting, phaseReason: `Instance ${to} is the new primary`, currentPrimary: to, currentPrimaryTimestamp: microIso(), timelineID: st.timeline });
      await this.event(c, 'FailoverTarget', `Instance ${to} promoted to primary (timeline ${st.timeline})`);
      await this.snapshot(await this.fresh(c), st);
    } finally {
      st.failingOver = false;
    }
  }

  /** `kubectl cnpg promote`: a switchover to a named healthy instance. */
  async switchover(ns: string, name: string, to: string): Promise<void> {
    const c = await this.kube.get(apiPath(CNPG, 'clusters', ns, name));
    const st = this.clusters.get(`${ns}/${name}`);
    if (!st?.ready) throw new Error(`cluster ${name} is not ready`);
    if (!(c.status?.instanceNames ?? []).includes(to)) throw new Error(`instance ${to} not found in cluster ${name}`);
    if (c.status?.currentPrimary === to) throw new Error(`instance ${to} is already the primary`);
    while (this.busy.has(st.key)) await this.sleep(100);
    this.busy.add(st.key);
    try {
      await this.promote(c, st, c.status.currentPrimary, to, 'switchover');
    } finally {
      this.busy.delete(st.key);
    }
  }

  // ── continuous archiving ──

  private async archiving(c: Obj, st: ClusterState) {
    const b = c.spec?.backup?.barmanObjectStore as Barman | undefined;
    const db = st.db!;
    if (!b) {
      if (st.archive.config) {
        st.archive = { config: '', seg: st.archive.seg, lastFlush: 0 };
        db.archiving = false;
        db.pending = [];
      }
      return;
    }
    const config = JSON.stringify(b);
    if (config !== st.archive.config || (!st.archive.target && this.lab.clock() >= st.retryAt)) {
      st.archive.config = config;
      st.archive.target = undefined;
      db.archiving = true;
      try {
        st.archive.target = await resolveTarget(this.lab, c.metadata.namespace, b, b.serverName ?? c.metadata.name);
        await listObjects(this.lab, st.archive.target, 'wals/');
        st.archive.error = undefined;
        await this.status(c, { conditions: setCondition((await this.fresh(c)).status?.conditions, { type: 'ContinuousArchiving', status: 'True', reason: 'ContinuousArchivingSuccess', message: 'Continuous archiving is working' }) });
        this.lab.log(`${st.key}: continuous archiving to ${b.destinationPath} is working`);
      } catch (e) {
        await this.archiveFailed(c, st, e);
        st.retryAt = this.lab.clock() + 10_000;
        return;
      }
    }
    if (db.pending.length && this.lab.clock() - st.archive.lastFlush >= this.archiveMs) await this.flush(c, st, false);
  }

  private async archiveFailed(c: Obj, st: ClusterState, e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (st.archive.error === msg) return;
    st.archive.error = msg;
    await this.status(c, { lastFailedWAL: walName(st.timeline, st.archive.seg), lastFailedWALTime: nowIso(), conditions: setCondition((await this.fresh(c)).status?.conditions, { type: 'ContinuousArchiving', status: 'False', reason: 'ContinuousArchivingFailing', message: msg }) }).catch(() => {});
    await this.event(c, 'ContinuousArchivingFailing', `WAL archiving failed: ${msg}`, 'Warning');
  }

  /** Ships the pending WAL records as one segment. */
  async flush(c: Obj | undefined, st: ClusterState, force: boolean): Promise<void> {
    const db = st.db;
    const t = st.archive.target;
    if (!db || !t || (!db.pending.length && !force)) return;
    if (!db.pending.length) return;
    const recs = db.pending.splice(0);
    const name = walName(st.timeline, st.archive.seg);
    try {
      await putObject(this.lab, t, `wals/${name.slice(0, 16)}/${name}`, recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    } catch (e) {
      db.pending.unshift(...recs);
      if (c) await this.archiveFailed(c, st, e);
      return;
    }
    st.archive.seg += 1;
    st.archive.lastFlush = this.lab.clock();
    st.archive.lastWal = name;
    st.archive.lastWalTime = nowIso();
    if (st.archive.error && c) {
      st.archive.error = undefined;
      await this.status(c, { conditions: setCondition((await this.fresh(c)).status?.conditions, { type: 'ContinuousArchiving', status: 'True', reason: 'ContinuousArchivingSuccess', message: 'Continuous archiving is working' }) }).catch(() => {});
    }
    if (c) await this.status(c, { lastArchivedWAL: name, lastArchivedWALTime: st.archive.lastWalTime }).catch(() => {});
  }

  // ── backups ──

  private async backup(b: Obj) {
    const key = `backup:${b.metadata.namespace}/${b.metadata.name}`;
    if (this.busy.has(key)) return;
    this.busy.add(key);
    const ns = b.metadata.namespace;
    const path = apiPath(CNPG, 'backups', ns, b.metadata.name, 'status');
    const fail = async (msg: string) => {
      await this.kube.merge(path, { status: { phase: 'failed', error: msg, method: b.spec?.method ?? 'barmanObjectStore' } }).catch(() => {});
      await this.event({ ...b, kind: 'Backup' }, 'BackupFailed', `Backup ${b.metadata.name} failed: ${msg}`, 'Warning');
    };
    try {
      const cname = b.spec?.cluster?.name;
      const c = cname ? await this.kube.getOr(apiPath(CNPG, 'clusters', ns, cname)) : undefined;
      const st = c ? this.clusters.get(`${ns}/${cname}`) : undefined;
      if (!c || !st) return await fail(`unknown cluster ${JSON.stringify(cname ?? '')}`);
      const barman = c.spec?.backup?.barmanObjectStore as Barman | undefined;
      if (!barman) return await fail('cannot proceed with the backup as the cluster has no backup section');
      for (let i = 0; i < 600 && (!st.ready || !st.db); i++) await this.sleep(500);
      if (!st.db) return await fail('the cluster is not ready');
      const serverName = barman.serverName ?? cname;
      const target = st.archive.target ?? await resolveTarget(this.lab, ns, barman, serverName);
      const started = this.lab.clock();
      const id = backupId(started);
      const replica = st.snap.replicas.find((r) => r.ok)?.name ?? st.snap.primary ?? `${cname}-1`;
      const pod = await this.kube.getOr(`/api/v1/namespaces/${ns}/pods/${replica}`);
      const base = {
        method: 'barmanObjectStore', backupId: id, backupName: b.metadata.name, destinationPath: barman.destinationPath, endpointURL: barman.endpointURL, s3Credentials: barman.s3Credentials,
        serverName, online: true, instanceID: { podName: replica, ContainerID: pod?.status?.containerStatuses?.[0]?.containerID ?? '' },
      };
      await this.kube.merge(path, { status: { ...base, phase: 'started', startedAt: nowIso() } });
      await this.event({ ...b, kind: 'Backup' }, 'Starting', `Starting backup for cluster ${cname}`);
      // pg_backup_start forces a WAL switch: what was written before is archived first.
      if (st.archive.target) await this.flush(c, st, true);
      const beginWal = walName(st.timeline, st.archive.seg);
      await this.kube.merge(path, { status: { phase: 'running', beginWal, beginLSN: lsnText(st.db.lsn) } });
      const { data, lsn } = await st.db.baseBackup();
      const ended = this.lab.clock();
      await putObject(this.lab, target, `base/${id}/data.tar.gz`, data, 'application/gzip');
      const info = { backupId: id, backupName: b.metadata.name, serverName, beginTime: started, endTime: ended, endLsn: lsn, timeline: st.timeline, beginWal, endWal: beginWal, size: data.size, version: 180001, systemId: st.systemID };
      await putObject(this.lab, target, `base/${id}/backup.info`, JSON.stringify(info), 'application/json');
      await this.sleep(this.stepMs);
      await this.kube.merge(path, { status: { phase: 'completed', stoppedAt: nowIso(), endWal: beginWal, endLSN: lsnText(lsn), beginLSN: lsnText(lsn), backupLabelFile: b64(`START WAL LOCATION: ${lsnText(lsn)} (file ${beginWal})\nBACKUP METHOD: streamed\nBACKUP FROM: standby\nLABEL: Barman backup cloud ${id}\nSTART TIMELINE: ${st.timeline}\n`) } });
      const cur = await this.fresh(c);
      await this.status(c, {
        lastSuccessfulBackup: nowIso(), firstRecoverabilityPoint: cur.status?.firstRecoverabilityPoint ?? new Date(ended).toISOString().replace(/\.\d+Z$/, 'Z'),
        conditions: setCondition(cur.status?.conditions, { type: 'LastBackupSucceeded', status: 'True', reason: 'LastBackupSucceeded', message: '' }),
      });
      await this.event({ ...b, kind: 'Backup' }, 'Completed', `Backup ${id} completed (${(data.size / 1048576).toFixed(1)} MiB)`);
    } catch (e) {
      await fail(e instanceof Error ? e.message : String(e));
    } finally {
      this.busy.delete(key);
    }
  }

  /** Creates a Backup now, as `kubectl cnpg backup` does. */
  async requestBackup(ns: string, cluster: string, name?: string, labels: Record<string, string> = {}): Promise<string> {
    const n = name ?? `${cluster}-${new Date(this.lab.clock()).toISOString().replace(/[-:T]/g, '').slice(0, 14)}`;
    await this.kube.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name: n, namespace: ns, labels: { 'cnpg.io/cluster': cluster, ...labels } }, spec: { cluster: { name: cluster }, method: 'barmanObjectStore' } });
    return n;
  }

  private async cron() {
    const now = Math.floor(this.lab.clock() / 1000);
    const from = this.lastCron ? this.lastCron + 1 : now;
    this.lastCron = now;
    for (const s of this.schedules.values()) {
      if (s.spec?.suspend) continue;
      const ns = s.metadata.namespace;
      const cluster = s.spec?.cluster?.name;
      if (!cluster) continue;
      let fire = s.spec?.immediate && !s.status?.lastScheduleTime;
      for (let t = from; t <= now && !fire; t++) if (cronMatches(s.spec.schedule ?? '', new Date(t * 1000))) fire = true;
      if (!fire) continue;
      const name = `${s.metadata.name}-${new Date(now * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14)}`;
      await this.requestBackup(ns, cluster, name, { 'cnpg.io/scheduled-backup': s.metadata.name }).catch((e) => { if (!(e instanceof ApiError && e.status === 409)) throw e; });
      s.status = { ...(s.status ?? {}), lastScheduleTime: nowIso() };
      await this.kube.merge(apiPath(CNPG, 'scheduledbackups', ns, s.metadata.name, 'status'), { status: { lastScheduleTime: nowIso(), lastCheckTime: nowIso() } }).catch(() => {});
    }
  }

  // ── deletion ──

  private async deleted(c: Obj) {
    const st = this.clusters.get(`${c.metadata.namespace}/${c.metadata.name}`);
    if (!st || st.uid !== c.metadata.uid) return;
    await this.drop(st);
  }

  /** The cluster is gone: the last WAL is archived on shutdown, then the data is gone with it. */
  private async drop(st: ClusterState) {
    this.clusters.delete(st.key);
    for (const s of st.stops) s();
    st.stops = [];
    await this.flush(undefined, st, true).catch(() => {});
    await st.db?.close();
    st.db = undefined;
    this.lab.log(`${st.key}: cluster deleted, its database is gone`);
  }
}
