// E3: Cozystack 1.8.0 packages/apps/postgres/{values.yaml,templates/db.yaml,
// backup.yaml}, api/backups/{v1alpha1,strategy/v1alpha1}, and
// internal/backupcontroller/{cnpgstrategy,backupjob,restorejob,plan}_controller.go.
// CNPG 1.30 phases are lowercase; Cozystack jobs use Succeeded; Velero 1.18
// Backup/Restore use Completed (the versions pinned by the release).
import { apiPath, now, type Kube, setCondition, type Obj } from '../client';
import { registerEmulator, registerFacts, registerState, type EmulatorEnv } from '../ext';
import { databaseTransactionOpen } from '../psql';
import { archiveChecksum, resourceArchive } from './backup-archive';
import { withStateMutation } from './barrier';
import { s3store } from '../apps/s3store';
import { archiveDatabase, backupID, databaseBackups, databaseRestores, expireDatabaseBackups, recoverDatabase, stopArchiving, takeDatabaseBackup, type ArchiveLocation } from './backup-data';

const CNPG = 'postgresql.cnpg.io/v1';
const GROUP = 'backups.cozystack.io/v1alpha1';
const STRATEGY = 'strategy.backups.cozystack.io/v1alpha1';
const PLUGIN = 'barman-cloud.cloudnative-pg.io';
const BARMAN = 'barmancloud.cnpg.io/v1';
const restored = new Set<string>();
export interface VMBackupData {
  save(namespace: string, application: Obj): Promise<unknown>;
  load(namespace: string, target: Obj, data: unknown): Promise<void>;
  matches(namespace: string, target: Obj, data: unknown): Promise<boolean>;
}
let vmData: VMBackupData | undefined;
/** A guest engine registers its actual disk/filesystem state here. */
export function registerVMBackupData(adapter: VMBackupData): void { vmData = adapter; }
const vmCopies = new Map<string, { application: Obj; disks: Obj[]; bucket: string; prefix: string; guestData?: unknown; checksum?: string }>();
const vmRestores = new Map<string, { source: string; target: string; dataMatched: boolean }>();
const schedules = new Map<string, number>();
const recoveryErrors = new Map<string, string>();
const configured = new Map<string, string>();
const keyOf = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`;
const appPlural = (kind: string) => ({ Postgres: 'postgreses', VMInstance: 'vminstances', VMDisk: 'vmdisks' })[kind];
const owner = (o: Obj) => [{ apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, uid: o.metadata.uid, controller: true, blockOwnerDeletion: true }];

/** CNPG must not provision an empty database while chart recovery is pending. */
export async function databaseRecoveryGate(kube: Kube, cluster: Obj): Promise<{ ready: boolean; error?: string }> {
  const hr = await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', cluster.metadata.namespace, cluster.metadata.name));
  const boot = hr?.spec?.values?.bootstrap;
  if (!boot?.enabled) return { ready: true };
  const id = `${cluster.metadata.uid}/${boot.oldName}/${boot.backupID ?? ''}/${boot.recoveryTime ?? ''}`;
  return { ready: restored.has(id), error: recoveryErrors.get(keyOf(cluster)) };
}

export function archiveLocation(destination: string, server: string): ArchiveLocation {
  const m = /^s3:\/\/([^/]+)(?:\/(.*))?$/.exec(destination);
  if (!m) throw new Error('invalid S3 destination path');
  return { bucket: m[1], prefix: [m[2]?.replace(/^\/+|\/+$/g, ''), server].filter(Boolean).join('/') };
}

// robfig/cron v3.0.1 parser.go (pinned by the backup controller): ranges,
// steps, lists, month/day names, descriptors and the day OR rule.
const CRON_ALIASES: Record<string, string> = { '@hourly': '0 0 * * * *', '@daily': '0 0 0 * * *', '@midnight': '0 0 0 * * *', '@weekly': '0 0 0 * * 0', '@monthly': '0 0 0 1 * *', '@yearly': '0 0 0 1 1 *', '@annually': '0 0 0 1 1 *' };
function cronFields(schedule: string, standard = false): string[] {
  if (CRON_ALIASES[schedule]) return CRON_ALIASES[schedule].split(' ');
  let fields = schedule.trim().split(/\s+/);
  const expected = standard ? 5 : 6;
  if (fields.length === 5 && !standard) fields = ['0', ...fields];
  if (fields.length !== expected) throw new Error(`expected exactly ${expected} fields, found ${fields.length}: [${fields.join(' ')}]`);
  return standard ? ['0', ...fields] : fields;
}
function cronRange(term: string, field: number): { low: number; high: number; step: number } {
  const min = field === 3 || field === 4 ? 1 : 0;
  const max = [59, 59, 23, 31, 12, 6][field];
  const names = field === 4 ? ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] : field === 5 ? ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] : [];
  const number = (s: string) => {
    const index = names.indexOf(s.toLowerCase());
    if (index >= 0) return index + (field === 4 ? 1 : 0);
    if (!/^\d+$/.test(s)) throw new Error(`failed to parse int from ${s}: strconv.Atoi: parsing "${s}": invalid syntax`);
    return Number(s);
  };
  const pieces = term.split('/');
  if (pieces.length > 2) throw new Error(`too many slashes: ${term}`);
  const [range, stride = '1'] = pieces;
  const bounds = range.split('-');
  if (bounds.length > 2) throw new Error(`too many hyphens: ${term}`);
  const any = range === '*' || range === '?';
  const low = any ? min : number(bounds[0]);
  const high = any ? max : bounds.length === 2 ? number(bounds[1]) : pieces.length === 2 ? max : low;
  const step = number(stride);
  if (low < min) throw new Error(`beginning of range (${low}) below minimum (${min}): ${term}`);
  if (high > max) throw new Error(`end of range (${high}) above maximum (${max}): ${term}`);
  if (low > high) throw new Error(`beginning of range (${low}) beyond end of range (${high}): ${term}`);
  if (!step) throw new Error(`step of range should be a positive number: ${term}`);
  return { low, high, step };
}
export function cronError(schedule: string, standard = false): string | undefined {
  try { cronFields(schedule, standard).forEach((p, i) => p.split(',').forEach((term) => cronRange(term, i))); return undefined; }
  catch (e) { return (e as Error).message; }
}
export function cronDue(schedule: string, date: Date): boolean {
  if (cronError(schedule)) return false;
  const parts = cronFields(schedule);
  const values = [date.getUTCSeconds(), date.getUTCMinutes(), date.getUTCHours(), date.getUTCDate(), date.getUTCMonth() + 1, date.getUTCDay()];
  const matches = parts.map((p, i) => p.split(',').some((term) => {
    const { low, high, step } = cronRange(term, i);
    return values[i] >= low && values[i] <= high && (values[i] - low) % step === 0;
  }));
  const restricted = (p: string) => p !== '*' && p !== '?';
  const day = restricted(parts[3]) && restricted(parts[5]) ? matches[3] || matches[5] : matches[3] && matches[5];
  return matches[0] && matches[1] && matches[2] && matches[4] && day;
}

function template(value: string, app: Obj, parameters: Obj): string {
  // text/template `{{ with .Application.metadata.<f> }}…{{ . }}…{{ end }}` (strategy-cnpg-default.yaml serverName).
  return value.replace(/{{\s*with\s+\.Application\.metadata\.(name|namespace|uid)\s*}}(.*?){{\s*end\s*}}/g, (_, field: string, body: string) => app.metadata[field] ? body.replace(/{{\s*\.\s*}}/g, app.metadata[field]) : '')
    .replace(/{{\s*\.Application\.metadata\.(name|namespace|uid)\s*}}/g, (_, field: string) => app.metadata[field] ?? '')
    .replace(/{{\s*\.Parameters\.(\w+)\s*}}/g, (_, field: string) => parameters[field] ?? '');
}

export function startBackups(env: EmulatorEnv) {
  const kube = env.client;
  let stopped = false;
  let active = false;
  const configurationErrors = new Map<string, string>();
  const list = async (version: string, plural: string): Promise<Obj[]> => (await kube.getOr(apiPath(version, plural)))?.items ?? [];
  const put = async (version: string, plural: string, object: Obj) => {
    const path = apiPath(version, plural, object.metadata.namespace, object.metadata.name);
    const current = await kube.getOr(path);
    if (!current) return kube.create(apiPath(version, plural, object.metadata.namespace), object);
    if (JSON.stringify(current.spec) !== JSON.stringify(object.spec)) return kube.merge(path, { spec: object.spec });
    return current;
  };
  // Velero 1.18 crds/backups.yaml and restores.yaml declare no status
  // subresource: the Velero server patches status on the object itself.
  const status = (version: string, plural: string, object: Obj, patch: Obj) => kube.merge(apiPath(version, plural, object.metadata.namespace, object.metadata.name, version === 'velero.io/v1' ? undefined : 'status'), { status: patch });
  const condition = (object: Obj, success: boolean, reason: string, message: string) => setCondition(object.status?.conditions, { type: 'Ready', status: success ? 'True' : 'False', reason, message });
  const credentials = async (ns: string, config: Obj): Promise<[string, string]> => {
    const c = config.s3Credentials ?? {};
    const secretName = c.accessKeyId?.name ?? c.secretRef?.name;
    if (!secretName) return ['', ''];
    const secret = await kube.getOr(apiPath('v1', 'secrets', ns, secretName));
    const decode = (key: string) => secret?.data?.[key] ? atob(secret.data[key]) : secret?.stringData?.[key] ?? '';
    return [decode(c.accessKeyId?.key ?? c.accessKeyIDKey ?? 'AWS_ACCESS_KEY_ID'), decode(c.secretAccessKey?.key ?? c.secretAccessKeyKey ?? 'AWS_SECRET_ACCESS_KEY')];
  };
  // The COSI driver writes a bucket's keys only into BucketAccess Secrets
  // (BucketInfo, COSI v1alpha1 spec.secretS3); the object store accepts them.
  const learnBucketCredentials = async (bucket: string) => {
    for (const s of (await kube.getOr(apiPath('v1', 'secrets')))?.items ?? []) {
      if (!s.data?.BucketInfo) continue;
      try {
        const info = JSON.parse(atob(s.data.BucketInfo));
        if (info?.spec?.bucketName === bucket && info.spec.secretS3?.accessKeyID) {
          s3store.setCredentials(bucket, info.spec.secretS3.accessKeyID, info.spec.secretS3.accessSecretKey);
          return;
        }
      } catch { /* not a COSI BucketInfo */ }
    }
  };
  const validate = async (ns: string, config: Obj, location: ArchiveLocation) => {
    // botocore ClientError format surfaced by barman-cloud-backup's S3 provider.
    if (!s3store.hasBucket(location.bucket)) throw new Error('An error occurred (NoSuchBucket) when calling the HeadBucket operation: The specified bucket does not exist');
    const [access, secret] = await credentials(ns, config);
    if (!s3store.hasCredentials(location.bucket)) await learnBucketCredentials(location.bucket);
    const failure = s3store.authenticationError(location.bucket, access, secret);
    if (failure) throw new Error(`An error occurred (${failure}) when calling the ListObjectsV2 operation: ${failure === 'InvalidAccessKeyId' ? 'The AWS Access Key Id you provided does not exist in our records.' : 'The request signature we calculated does not match the signature you provided. Check your key and signing method.'}`);
  };
  const configureChart = async (hr: Obj) => {
    if (!hr.metadata.name.startsWith('postgres-') || hr.metadata.deletionTimestamp) return;
    const ns = hr.metadata.namespace;
    const name = hr.metadata.name;
    const v = hr.spec?.values ?? {};
    const b = v.backup ?? {};
    const boot = v.bootstrap ?? {};
    const revision = JSON.stringify([b, boot]);
    if (configured.get(hr.metadata.uid) === revision) return;
    const cluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, name));
    if (!cluster) return;
    const clusterKey = `${ns}/${name}`;
    // With E1's real Helm rendering the chart itself writes the Secret, the
    // ObjectStores, the ScheduledBackup and the Cluster's plugins, bootstrap
    // and externalClusters (postgres/templates/db.yaml, backup.yaml,
    // backup-secret.yaml). Writing them here too would leave fields Helm can
    // no longer prune when backup is switched off. The emulator then only does
    // what CNPG and the barman-cloud plugin do with the live objects.
    if (cluster.metadata.annotations?.['meta.helm.sh/release-name'] === name) {
      const plugin = (cluster.spec?.plugins ?? []).find((p: Obj) => p.name === PLUGIN);
      const store = plugin && await kube.getOr(apiPath(BARMAN, 'objectstores', ns, plugin.parameters?.barmanObjectName));
      const recovery = cluster.spec?.bootstrap?.recovery;
      const external = recovery && (cluster.spec?.externalClusters ?? []).find((e: Obj) => e.name === recovery.source);
      const recoveryStore = external?.plugin && await kube.getOr(apiPath(BARMAN, 'objectstores', ns, external.plugin.parameters?.barmanObjectName));
      const live = JSON.stringify([revision, cluster.metadata.generation, store?.metadata?.generation ?? 0, recoveryStore?.metadata?.generation ?? 0]);
      if (configured.get(hr.metadata.uid) === live) return;
      const config = store?.spec?.configuration;
      if (config?.destinationPath) {
        const location = archiveLocation(config.destinationPath, plugin.parameters?.serverName || name);
        try { await validate(ns, config, location); archiveDatabase(clusterKey, location); }
        catch { stopArchiving(clusterKey); }
        expireDatabaseBackups(clusterKey, Number.parseFloat(store.spec.retentionPolicy || '30d'));
      } else if (!b.useSystemBucket) stopArchiving(clusterKey);
      const restoreKey = `${cluster.metadata.uid}/${boot.oldName}/${boot.backupID ?? ''}/${boot.recoveryTime ?? ''}`;
      if (boot.enabled && !restored.has(restoreKey)) {
        // The chart has not applied the recovery objects yet: try again on the next pass.
        if (!recoveryStore?.spec?.configuration) return;
        const location = archiveLocation(recoveryStore.spec.configuration.destinationPath, external.plugin.parameters?.serverName || boot.oldName);
        await validate(ns, recoveryStore.spec.configuration, location);
        // Without recoveryTime CloudNativePG has no recovery target and replays the
        // archive to its end after the base backup (as the RestoreJob path does).
        await recoverDatabase(`${ns}/${boot.oldName}`, clusterKey, { backupID: boot.backupID, targetTime: boot.recoveryTime ?? new Date().toISOString(), location });
        recoveryErrors.delete(clusterKey);
        restored.add(restoreKey);
      }
      configured.set(hr.metadata.uid, live);
      return;
    }
    const meta = (resourceName: string) => ({ name: resourceName, namespace: ns, ownerReferences: owner(hr) });
    const secretName = b.s3CredentialsSecret?.name || `${name}-s3-creds`;
    const accessKey = b.s3CredentialsSecret?.accessKeyIDKey || 'AWS_ACCESS_KEY_ID';
    const secretKey = b.s3CredentialsSecret?.secretAccessKeyKey || 'AWS_SECRET_ACCESS_KEY';
    const config = {
      destinationPath: b.destinationPath,
      endpointURL: b.endpointURL,
      s3Credentials: { accessKeyId: { name: secretName, key: accessKey }, secretAccessKey: { name: secretName, key: secretKey } },
    };
    if (!b.useSystemBucket && !b.s3CredentialsSecret?.name && b.s3AccessKey && b.s3SecretKey) {
      const secret = { apiVersion: 'v1', kind: 'Secret', metadata: meta(secretName), type: 'Opaque', data: { AWS_ACCESS_KEY_ID: btoa(b.s3AccessKey), AWS_SECRET_ACCESS_KEY: btoa(b.s3SecretKey) } };
      const old = await kube.getOr(apiPath('v1', 'secrets', ns, secretName));
      if (!old) await kube.create(apiPath('v1', 'secrets', ns), secret);
      else if (JSON.stringify(old.data) !== JSON.stringify(secret.data)) await kube.merge(apiPath('v1', 'secrets', ns, secretName), { data: secret.data });
    }
    const enabled = b.enabled && !b.useSystemBucket && b.destinationPath && (b.s3CredentialsSecret?.name || b.s3AccessKey && b.s3SecretKey);
    if (enabled) {
      await put(BARMAN, 'objectstores', { apiVersion: BARMAN, kind: 'ObjectStore', metadata: meta(name), spec: { configuration: config, retentionPolicy: b.retentionPolicy || '30d' } });
      const plugins = [{ name: PLUGIN, isWALArchiver: true, parameters: { barmanObjectName: name, ...(boot.newServerName ? { serverName: boot.newServerName } : {}) } }];
      if (JSON.stringify(cluster.spec.plugins) !== JSON.stringify(plugins)) await kube.merge(apiPath(CNPG, 'clusters', ns, name), { spec: { plugins } });
      const location = archiveLocation(b.destinationPath, boot.newServerName || name);
      try { await validate(ns, config, location); archiveDatabase(clusterKey, location); }
      catch { stopArchiving(clusterKey); }
      expireDatabaseBackups(clusterKey, Number.parseFloat(b.retentionPolicy || '30d'));
    } else if (!b.useSystemBucket) {
      stopArchiving(clusterKey);
      const oldStore = await kube.getOr(apiPath(BARMAN, 'objectstores', ns, name));
      if (oldStore?.metadata?.ownerReferences?.some((o: Obj) => o.uid === hr.metadata.uid)) {
        await kube.del(apiPath(BARMAN, 'objectstores', ns, name));
        const plugins = (cluster.spec.plugins ?? []).filter((p: Obj) => p.name !== PLUGIN);
        await kube.merge(apiPath(CNPG, 'clusters', ns, name), { spec: { plugins } });
      }
    }
    if (b.enabled && b.schedule && !b.useSystemBucket) {
      const fields = String(b.schedule).trim().split(/\s+/);
      const schedule = fields.length === 5 ? `0 ${fields.join(' ')}` : b.schedule;
      await put(CNPG, 'scheduledbackups', { apiVersion: CNPG, kind: 'ScheduledBackup', metadata: meta(name), spec: { schedule, backupOwnerReference: 'self', method: 'plugin', pluginConfiguration: { name: PLUGIN }, cluster: { name } } });
    } else await kube.del(apiPath(CNPG, 'scheduledbackups', ns, name));
    const restoreKey = `${cluster.metadata.uid}/${boot.oldName}/${boot.backupID ?? ''}/${boot.recoveryTime ?? ''}`;
    if (boot.enabled && !restored.has(restoreKey)) {
      const source = `${ns}/${boot.oldName}`;
      const location = archiveLocation(b.destinationPath, boot.serverName || boot.oldName);
      await validate(ns, config, location);
      await put(BARMAN, 'objectstores', { apiVersion: BARMAN, kind: 'ObjectStore', metadata: meta(`${name}-recovery`), spec: { configuration: config } });
      await kube.merge(apiPath(CNPG, 'clusters', ns, name), { spec: { bootstrap: { initdb: null, recovery: { source: boot.oldName, ...((boot.backupID || boot.recoveryTime) ? { recoveryTarget: { ...(boot.backupID ? { backupID: boot.backupID } : {}), ...(boot.recoveryTime ? { targetTime: boot.recoveryTime } : {}) } } : {}) } }, externalClusters: [{ name: boot.oldName, plugin: { name: PLUGIN, parameters: { barmanObjectName: `${name}-recovery`, serverName: boot.serverName || boot.oldName } } }] } });
      // Without recoveryTime CloudNativePG has no recovery target and replays the
      // archive to its end after the base backup (as the RestoreJob path does).
      await recoverDatabase(source, clusterKey, { backupID: boot.backupID, targetTime: boot.recoveryTime ?? new Date().toISOString(), location });
      recoveryErrors.delete(clusterKey);
      restored.add(restoreKey);
    }
    configured.set(hr.metadata.uid, revision);
  };
  const cnpgBackup = async (b: Obj) => {
    if (['completed', 'failed'].includes(b.status?.phase) || b.metadata.deletionTimestamp) return;
    const ns = b.metadata.namespace;
    const clusterName = b.spec?.cluster?.name;
    const c = await kube.getOr(apiPath(CNPG, 'clusters', ns, clusterName));
    if (!c || c.status?.phase !== 'Cluster in healthy state' || await databaseTransactionOpen(`${ns}/${clusterName}`)) return;
    const plugin = (c.spec?.plugins ?? []).find((p: Obj) => p.name === PLUGIN);
    const object = plugin && await kube.getOr(apiPath(BARMAN, 'objectstores', ns, plugin.parameters?.barmanObjectName));
    const config = object?.spec?.configuration;
    await status(CNPG, 'backups', b, { phase: 'running', startedAt: now(), instanceID: { podName: c.status.currentPrimary, containerID: 'postgres' } });
    try {
      if (!config) throw new Error('no backup configuration found');
      const location = archiveLocation(config.destinationPath, plugin.parameters?.serverName || clusterName);
      await validate(ns, config, location);
      const last = databaseBackups().filter((x) => x.cluster === `${ns}/${clusterName}`).at(-1);
      const at = Math.max(Date.now(), last ? Date.parse(last.id.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/, '$1-$2-$3T$4:$5:$6Z')) + 1000 : 0);
      const saved = await takeDatabaseBackup(`${ns}/${clusterName}`, location, backupID(at));
      await status(CNPG, 'backups', b, { phase: 'completed', stoppedAt: now(), backupId: saved.id, destinationPath: config.destinationPath, endpointURL: config.endpointURL, serverName: plugin.parameters?.serverName || clusterName, method: 'plugin', pluginMetadata: { backupId: saved.id } });
    } catch (e) { await status(CNPG, 'backups', b, { phase: 'failed', stoppedAt: now(), error: (e as Error).message }); }
  };
  const schedule = async (o: Obj, plan: boolean) => {
    if (o.spec?.suspend || o.metadata.deletionTimestamp) return;
    const key = `${plan ? 'plan' : 'cnpg'}/${o.metadata.uid}`;
    const time = Date.now();
    const previous = schedules.get(key) ?? time - 1000;
    const expression = plan ? o.spec?.schedule?.cron : o.spec?.schedule;
    const invalid = cronError(expression || '', plan);
    if (plan && invalid) {
      const message = `could not parse cron ${expression}: ${invalid}`;
      if (o.status?.conditions?.[0]?.message !== message) await status(GROUP, 'plans', o, { conditions: setCondition(o.status?.conditions, { type: 'Error', status: 'True', reason: 'Failed to parse cron spec', message }) });
      return;
    }
    if (invalid) return;
    if (plan && o.status?.conditions?.some((c: Obj) => c.type === 'Error' && c.status === 'True')) await status(GROUP, 'plans', o, { conditions: setCondition(o.status.conditions, { type: 'Error', status: 'False', reason: 'Cron spec is valid', message: 'The cron schedule has been successfully parsed' }) }).catch((e) => {
      const message = String(e);
      if (configurationErrors.get(o.metadata.uid) !== message) env.log(`backup schedule ${keyOf(o)}: ${message}`);
      configurationErrors.set(o.metadata.uid, message);
    });
    let due = !schedules.has(key) && o.spec?.immediate;
    // Catch ticks delayed by checkpoint compression; at most one job per cycle.
    for (let second = Math.max(Math.floor(previous / 1000) + 1, Math.floor(time / 1000) - 60); !due && second <= Math.floor(time / 1000); second++) due = cronDue(expression || '', new Date(second * 1000));
    schedules.set(key, time);
    if (!due) return;
    const name = `${o.metadata.name}-${Math.floor(time / 1000)}`;
    const spec = plan ? { applicationRef: o.spec.applicationRef, backupClassName: o.spec.backupClassName, planRef: { name: o.metadata.name } } : { cluster: o.spec.cluster, method: o.spec.method ?? 'plugin', pluginConfiguration: o.spec.pluginConfiguration ?? { name: PLUGIN } };
    await kube.ensure(apiPath(plan ? GROUP : CNPG, plan ? 'backupjobs' : 'backups', o.metadata.namespace), { apiVersion: plan ? GROUP : CNPG, kind: plan ? 'BackupJob' : 'Backup', metadata: { name, namespace: o.metadata.namespace, ownerReferences: owner(o) }, spec });
    if (!plan) await status(CNPG, 'scheduledbackups', o, { lastScheduleTime: now(), lastCheckTime: now() });
  };
  const defaultClass = async () => {
    // golden 11-backup.txt: the default class exists even without storage.
    const kinds: [string, string, string?][] = [['Postgres', 'CNPG'], ['MariaDB', 'MariaDB'], ['Etcd', 'Etcd'], ['ClickHouse', 'Altinity'], ['MongoDB', 'MongoDB'], ['RabbitMQ', 'Rabbitmq'], ['Redis', 'Redis'], ['Valkey', 'Redis'], ['Kubernetes', 'Kubernetes'], ['Kafka', 'Kafka'], ['VMInstance', 'Velero', 'velero-vminstance'], ['VMDisk', 'Velero', 'velero-vmdisk']];
    await kube.ensure(apiPath(GROUP, 'backupclasses'), { apiVersion: GROUP, kind: 'BackupClass', metadata: { name: 'cozy-default' }, spec: { strategies: kinds.map(([kind, strategy, suffix]) => ({ application: { apiGroup: 'apps.cozystack.io', kind }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: strategy, name: `cozy-default-${suffix ?? strategy.toLowerCase()}` } })) } });
  };
  // packages/system/backupstrategy-controller (1.8.0): bucket.yaml orders the
  // Bucket cozy-backups (user `system`) in tenant-root; once COSI has given its
  // BucketClaim a bucket name and the system user's credentials Secret exists,
  // the DefaultObjectsGate re-renders the chart and strategy-cnpg-default.yaml
  // creates the CNPG strategy cozy-default-cnpg with the bucket and the
  // endpoint (`https://` + the Secret's endpoint, _helpers.tpl).
  const defaultStrategies = async () => {
    const claim = await kube.getOr(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketclaims', 'tenant-root', 'bucket-cozy-backups'));
    const secret = await kube.getOr(apiPath('v1', 'secrets', 'tenant-root', 'bucket-cozy-backups-system-credentials'));
    const bucket = claim?.status?.bucketName;
    if (!bucket || !secret?.data?.endpoint) return;
    const endpoint = `https://${atob(secret.data.endpoint).trim().replace(/^https?:\/\//, '')}`;
    await put(STRATEGY, 'cnpgs', {
      apiVersion: STRATEGY, kind: 'CNPG', metadata: { name: 'cozy-default-cnpg', annotations: { 'backups.cozystack.io/endpoint': endpoint } },
      spec: { template: {
        serverName: '{{ .Application.metadata.namespace }}-{{ .Application.metadata.name }}{{ with .Application.metadata.uid }}-{{ . }}{{ end }}',
        barmanObjectStore: { destinationPath: `s3://${bucket}/{{ .Application.metadata.namespace }}/{{ .Application.metadata.name }}/`, endpointURL: endpoint, retentionPolicy: '30d', s3Credentials: { secretRef: { name: 'cozy-backups-creds' } }, data: { compression: 'gzip' }, wal: { compression: 'gzip' } },
      } },
    });
  };
  const job = async (j: Obj) => {
    if (['Succeeded', 'Failed'].includes(j.status?.phase) || j.metadata.deletionTimestamp) return;
    const ns = j.metadata.namespace;
    const application = j.spec.applicationRef;
    if (j.spec.backupClassName === 'cozy-default') {
      const source = await kube.getOr(apiPath('v1', 'secrets', 'tenant-root', 'bucket-cozy-backups-system-credentials'));
      if (!source) {
        // golden 11-backup.txt: no phase/message and no Events until credentials exist.
        const message = 'source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found';
        if (j.status?.conditions?.[0]?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: condition(j, false, 'CredentialsProjectionPending', message) });
        return;
      }
      // The backup controller projects the system bucket's keys into the
      // application's namespace as cozy-backups-creds (the secretRef of the default strategies).
      const keys = { AWS_ACCESS_KEY_ID: source.data?.accessKey ?? '', AWS_SECRET_ACCESS_KEY: source.data?.secretKey ?? '' };
      const projected = await kube.getOr(apiPath('v1', 'secrets', ns, 'cozy-backups-creds'));
      if (!projected) await kube.create(apiPath('v1', 'secrets', ns), { apiVersion: 'v1', kind: 'Secret', metadata: { name: 'cozy-backups-creds', namespace: ns }, type: 'Opaque', data: keys });
      else if (JSON.stringify(projected.data) !== JSON.stringify(keys)) await kube.merge(apiPath('v1', 'secrets', ns, 'cozy-backups-creds'), { data: keys });
    }
    const klass = await kube.getOr(apiPath(GROUP, 'backupclasses', undefined, j.spec.backupClassName));
    const entry = klass?.spec?.strategies?.find((s: Obj) => s.application.kind === application.kind && (!s.application.apiGroup || s.application.apiGroup === (application.apiGroup ?? 'apps.cozystack.io')));
    if (!entry || !appPlural(application.kind)) return;
    const app = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', appPlural(application.kind)!, ns, application.name));
    if (!app) return;
    const strategy = await kube.getOr(apiPath(STRATEGY, entry.strategyRef.kind === 'CNPG' ? 'cnpgs' : 'veleroes', undefined, entry.strategyRef.name));
    if (!strategy) return;
    const artifactName = j.metadata.name;
    if (entry.strategyRef.kind === 'CNPG') {
      const clusterName = `postgres-${application.name}`;
      const cluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, clusterName));
      if (!cluster || cluster.status?.phase !== 'Cluster in healthy state') return;
      const t = strategy.spec.template;
      const config = JSON.parse(template(JSON.stringify(t.barmanObjectStore), app, entry.parameters ?? {}));
      const c = config.s3Credentials;
      if (c?.secretRef) config.s3Credentials = { accessKeyId: { name: c.secretRef.name, key: c.accessKeyIDKey || 'AWS_ACCESS_KEY_ID' }, secretAccessKey: { name: c.secretRef.name, key: c.secretAccessKeyKey || 'AWS_SECRET_ACCESS_KEY' } };
      const retentionPolicy = config.retentionPolicy;
      delete config.retentionPolicy;
      const existing = (cluster.spec.plugins ?? []).find((p: Obj) => p.name === PLUGIN);
      const serverName = existing ? existing.parameters?.serverName || clusterName : t.serverName ? template(t.serverName, app, entry.parameters ?? {}) : `${clusterName}-${app.metadata.uid}`;
      await put(BARMAN, 'objectstores', { apiVersion: BARMAN, kind: 'ObjectStore', metadata: { name: clusterName, namespace: ns }, spec: { configuration: config, ...(retentionPolicy ? { retentionPolicy } : {}) } });
      const plugins = [{ name: PLUGIN, isWALArchiver: true, parameters: { barmanObjectName: clusterName, serverName } }];
      if (JSON.stringify(cluster.spec.plugins) !== JSON.stringify(plugins)) await kube.merge(apiPath(CNPG, 'clusters', ns, clusterName), { spec: { plugins } });
      const path = apiPath(CNPG, 'backups', ns, artifactName);
      let b = await kube.getOr(path);
      if (!b) b = await kube.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name: artifactName, namespace: ns, ownerReferences: owner(j) }, spec: { method: 'plugin', pluginConfiguration: { name: PLUGIN }, cluster: { name: clusterName } } });
      if (b.status?.phase === 'failed') {
        await status(GROUP, 'backupjobs', j, { phase: 'Failed', completedAt: now(), message: b.status.error }); return;
      }
      if (b.status?.phase !== 'completed') {
        if (j.status?.phase !== 'Running') await status(GROUP, 'backupjobs', j, { phase: 'Running', startedAt: now() });
        return;
      }
      const saved = databaseBackups().find((x) => x.cluster === `${ns}/${clusterName}` && x.id === b.status.backupId);
      if (!saved) return;
      await kube.ensure(apiPath(GROUP, 'backups', ns), { apiVersion: GROUP, kind: 'Backup', metadata: { name: artifactName, namespace: ns }, spec: { applicationRef: application, strategyRef: entry.strategyRef, takenAt: new Date(saved.at).toISOString(), driverMetadata: { backupID: saved.id, clusterName, serverName, destinationPath: config.destinationPath }, ...(j.spec.planRef ? { planRef: j.spec.planRef } : {}) }, status: { phase: 'Ready', artifact: { uri: `s3://${saved.bucket}/${saved.key}`, sizeBytes: s3store.get(saved.bucket, saved.key)?.size }, underlyingResources: { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', spec: app.spec } } });
      await status(GROUP, 'backupjobs', j, { phase: 'Succeeded', completedAt: now(), backupRef: { name: artifactName }, conditions: condition(j, true, 'BackupCompleted', 'cnpg.io Backup completed') });
    } else if (entry.strategyRef.kind === 'Velero') {
      const storageName = entry.parameters?.backupStorageLocationName || strategy.spec.template.spec.storageLocation;
      const storage = await kube.getOr(apiPath('velero.io/v1', 'backupstoragelocations', 'cozy-velero', storageName));
      const bucket = storage?.spec?.objectStorage?.bucket;
      if (!bucket || !s3store.hasBucket(bucket)) return;
      await kube.ensure(apiPath('v1', 'namespaces'), { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-velero' } });
      const name = `${ns}-${j.metadata.name}`;
      const object = await put('velero.io/v1', 'backups', { apiVersion: 'velero.io/v1', kind: 'Backup', metadata: { name, namespace: 'cozy-velero' }, spec: { ...strategy.spec.template.spec, includedNamespaces: [ns], storageLocation: storageName } });
      await status('velero.io/v1', 'backups', object, { phase: 'InProgress', startTimestamp: now() });
      const disks: Obj[] = [];
      if (application.kind === 'VMInstance') {
        for (const disk of app.spec?.disks ?? []) {
          const d = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', 'vmdisks', ns, disk.name));
          if (d) disks.push(d);
        }
      }
      const prefix = `${storage.spec.objectStorage.prefix ? `${storage.spec.objectStorage.prefix}/` : ''}backups/${name}`;
      const copy = { application: { apiVersion: app.apiVersion, kind: app.kind, metadata: { name: app.metadata.name, namespace: ns }, spec: structuredClone(app.spec) }, disks: disks.map((d) => ({ apiVersion: d.apiVersion, kind: d.kind, metadata: { name: d.metadata.name, namespace: ns }, spec: structuredClone(d.spec) })), bucket, prefix, guestData: await vmData?.save(ns, app) };
      const archive = await resourceArchive(Object.fromEntries([copy.application, ...copy.disks].map((resource) => [`resources/${resource.kind}/${resource.metadata.name}.json`, JSON.stringify(resource)])));
      const checksum = await archiveChecksum(archive);
      vmCopies.set(`${ns}/${artifactName}`, { ...copy, checksum });
      s3store.putBinary(bucket, `${prefix}/${name}.tar.gz`, archive, 'application/gzip');
      await status('velero.io/v1', 'backups', object, { phase: 'Completed', completionTimestamp: now(), progress: { totalItems: disks.length + 1, itemsBackedUp: disks.length + 1 } });
      await kube.ensure(apiPath(GROUP, 'backups', ns), { apiVersion: GROUP, kind: 'Backup', metadata: { name: artifactName, namespace: ns }, spec: { applicationRef: application, strategyRef: entry.strategyRef, takenAt: now(), driverMetadata: { veleroBackupName: name, veleroNamespace: 'cozy-velero' } }, status: { phase: 'Ready', artifact: { uri: `s3://${bucket}/${prefix}/${name}.tar.gz` }, underlyingResources: { apiVersion: app.apiVersion, kind: app.kind, dataVolumes: disks.map((d) => ({ dataVolumeName: `vm-disk-${d.metadata.name}`, applicationName: d.metadata.name })) } } });
      await status(GROUP, 'backupjobs', j, { phase: 'Succeeded', startedAt: j.status?.startedAt ?? now(), completedAt: now(), backupRef: { name: artifactName } });
    }
  };
  const restore = async (j: Obj) => {
    if (['Succeeded', 'Failed'].includes(j.status?.phase) || j.metadata.deletionTimestamp) return;
    const ns = j.metadata.namespace;
    const b = await kube.getOr(apiPath(GROUP, 'backups', ns, j.spec.backupRef.name));
    if (!b || b.status?.phase !== 'Ready') return;
    const target = j.spec.targetApplicationRef ?? b.spec.applicationRef;
    const plural = appPlural(target.kind);
    if (!plural) return;
    if (j.status?.phase !== 'Running') await status(GROUP, 'restorejobs', j, { phase: 'Running', startedAt: now() });
    try {
      if (target.kind === 'Postgres') {
        const source = `${ns}/${b.spec.driverMetadata.clusterName}`;
        const dest = `${ns}/postgres-${target.name}`;
        const restoreKey = `job/${j.metadata.uid}`;
        if (!restored.has(restoreKey)) {
          const spec = b.status?.underlyingResources?.spec ?? {};
          await kube.ensure(apiPath('apps.cozystack.io/v1alpha1', plural, ns), { apiVersion: 'apps.cozystack.io/v1alpha1', kind: target.kind, metadata: { name: target.name, namespace: ns }, spec: { ...spec, bootstrap: { enabled: false } } });
          // Without options.recoveryTime the CNPG strategy sets no recovery target, and
          // CloudNativePG replays the WAL archive to its end (the latest moment the
          // archive holds), not only the base backup.
          await recoverDatabase(source, dest, { backupID: b.spec.driverMetadata.backupID, targetTime: j.spec.options?.recoveryTime ?? j.spec.options?.targetTime ?? new Date().toISOString() });
          restored.add(restoreKey);
        }
        const cluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, `postgres-${target.name}`));
        if (cluster?.status?.phase !== 'Cluster in healthy state') return;
        await status(GROUP, 'restorejobs', j, { phase: 'Succeeded', completedAt: now() });
      } else {
        const copy = vmCopies.get(`${ns}/${b.metadata.name}`);
        if (!copy) throw new Error('backup artifact not found');
        const name = `${ns}-${j.metadata.name}`;
        const object = await put('velero.io/v1', 'restores', { apiVersion: 'velero.io/v1', kind: 'Restore', metadata: { name, namespace: 'cozy-velero' }, spec: { backupName: b.spec.driverMetadata.veleroBackupName, includedNamespaces: [ns] } });
        await status('velero.io/v1', 'restores', object, { phase: 'InProgress', startTimestamp: now() });
        const artifact = s3store.get(copy.bucket, `${copy.prefix}/${b.spec.driverMetadata.veleroBackupName}.tar.gz`);
        if (!artifact?.data) throw new Error('backup data not found in object store');
        if (!copy.checksum || await archiveChecksum(artifact.data) !== copy.checksum) throw new Error('backup archive checksum mismatch');
        for (const disk of copy.disks) await put('apps.cozystack.io/v1alpha1', 'vmdisks', disk);
        const targetObject = { ...copy.application, metadata: { name: target.name, namespace: ns } };
        await put('apps.cozystack.io/v1alpha1', plural, targetObject);
        if (copy.guestData !== undefined) {
          if (!vmData) throw new Error('guest backup data adapter is not registered');
          await vmData.load(ns, targetObject, copy.guestData);
        }
        await status('velero.io/v1', 'restores', object, { phase: 'Completed', completionTimestamp: now() });
        const actual = await kube.get(apiPath('apps.cozystack.io/v1alpha1', plural, ns, target.name));
        const dataMatched = JSON.stringify(actual.spec) === JSON.stringify(copy.application.spec) && (copy.guestData === undefined || !!vmData && await vmData.matches(ns, targetObject, copy.guestData));
        vmRestores.set(keyOf(j), { source: `${ns}/${b.spec.applicationRef.name}`, target: `${ns}/${target.name}`, dataMatched });
        if (!dataMatched) throw new Error('restored application does not match backup');
        await status(GROUP, 'restorejobs', j, { phase: 'Succeeded', completedAt: now() });
      }
    } catch (e) { await status(GROUP, 'restorejobs', j, { phase: 'Failed', completedAt: now(), message: (e as Error).message }); }
  };
  const reconcile = async () => {
    if (stopped || active) return;
    active = true;
    try {
      await defaultClass();
      await defaultStrategies();
      for (const hr of await list('helm.toolkit.fluxcd.io/v2', 'helmreleases')) {
        try { await configureChart(hr); configurationErrors.delete(hr.metadata.uid); }
        catch (e) {
          const message = (e as Error).message;
          if (configurationErrors.get(hr.metadata.uid) !== message) env.log(`backup configuration ${keyOf(hr)}: ${message}`);
          configurationErrors.set(hr.metadata.uid, message);
          if (hr.spec?.values?.bootstrap?.enabled) recoveryErrors.set(keyOf(hr), message);
        }
      }
      // Secret rotation is independent of HelmRelease generation. Validate
      // the live plugin coordinates without rewriting BackupClass-owned config.
      for (const cluster of await list(CNPG, 'clusters')) {
        const plugin = (cluster.spec?.plugins ?? []).find((p: Obj) => p.name === PLUGIN);
        const object = plugin && await kube.getOr(apiPath(BARMAN, 'objectstores', cluster.metadata.namespace, plugin.parameters?.barmanObjectName));
        if (!object?.spec?.configuration) { stopArchiving(keyOf(cluster)); continue; }
        try {
          const location = archiveLocation(object.spec.configuration.destinationPath, plugin.parameters?.serverName || cluster.metadata.name);
          await validate(cluster.metadata.namespace, object.spec.configuration, location);
          archiveDatabase(keyOf(cluster), location);
        } catch { stopArchiving(keyOf(cluster)); }
      }
      for (const object of await list(BARMAN, 'objectstores')) {
        if (object.spec?.retentionPolicy) expireDatabaseBackups(keyOf(object), Number.parseFloat(object.spec.retentionPolicy));
      }
      for (const [version, plural, plan] of [[CNPG, 'scheduledbackups', false], [GROUP, 'plans', true]] as const) {
        for (const item of await list(version, plural)) {
          try { await schedule(item, plan); }
          catch (e) {
            const message = (e as Error).message;
            if (configurationErrors.get(item.metadata.uid) !== message) env.log(`backup schedule ${keyOf(item)}: ${message}`);
            configurationErrors.set(item.metadata.uid, message);
          }
        }
      }
      for (const b of await list(CNPG, 'backups')) await cnpgBackup(b);
      for (const j of await list(GROUP, 'backupjobs')) await job(j);
      for (const j of await list(GROUP, 'restorejobs')) await restore(j);
    } catch (e) { env.log(`backups: ${(e as Error).message}`); }
    finally { active = false; }
  };
  let pending = false;
  const tick = () => {
    if (pending || stopped) return Promise.resolve();
    pending = true;
    return withStateMutation(reconcile).finally(() => { pending = false; });
  };
  const timer = setInterval(() => void tick(), env.stepMs ?? 1000);
  void tick();
  return { name: 'backups', stop() { stopped = true; clearInterval(timer); }, tick };
}

registerEmulator('backups', startBackups);
registerFacts('backups', async (tab) => {
  const collect = async (version: string, plural: string) => (await tab.client.getOr(apiPath(version, plural)))?.items ?? [];
  const cnpg = await collect(CNPG, 'backups');
  const cozy = await collect(GROUP, 'backups');
  const ref = (o: Obj) => ({ namespace: o.metadata.namespace, name: o.metadata.name, kind: o.spec?.applicationRef?.kind ?? '', app: o.spec?.applicationRef?.name ?? '', backupClassName: o.spec?.backupClassName ?? '' });
  return {
    backupJobs: (await collect(GROUP, 'backupjobs')).map((j: Obj) => ({ ...ref(j), phase: j.status?.phase ?? '', plan: j.spec?.planRef?.name ?? '' })),
    plans: (await collect(GROUP, 'plans')).map((p: Obj) => ({ ...ref(p), scheduleType: p.spec?.schedule?.type ?? '', cron: p.spec?.schedule?.cron ?? '' })),
    restoreJobs: (await collect(GROUP, 'restorejobs')).map((j: Obj) => ({ namespace: j.metadata.namespace, name: j.metadata.name, backup: j.spec?.backupRef?.name ?? '', target: j.spec?.targetApplicationRef?.name ?? '', recoveryTime: j.spec?.options?.recoveryTime ?? '', phase: j.status?.phase ?? '' })),
    backups: [...cnpg.map((b: Obj) => {
      const record = databaseBackups().find((x) => x.cluster === `${b.metadata.namespace}/${b.spec.cluster.name}` && x.id === b.status?.backupId);
      return { kind: 'Backup.postgresql.cnpg.io', namespace: b.metadata.namespace, name: b.metadata.name, app: b.spec.cluster.name.replace(/^postgres-/, ''), phase: b.status?.phase ?? '', bucket: record?.bucket ?? '', prefix: record?.prefix ?? '' };
    }), ...cozy.map((b: Obj) => {
      const uri = /^s3:\/\/([^/]+)\/(.*)$/.exec(b.status?.artifact?.uri ?? '');
      return { kind: 'Backup.backups.cozystack.io', namespace: b.metadata.namespace, name: b.metadata.name, app: b.spec.applicationRef.name, phase: b.status?.phase ?? '', bucket: uri?.[1] ?? '', prefix: uri?.[2]?.replace(/\/[^/]+$/, '') ?? '' };
    })],
    restores: [...databaseRestores(), ...vmRestores.values()],
  };
});
registerState('backup-controller', {
  async save() { return { configured: [...configured], restored: [...restored], vmCopies: [...vmCopies], vmRestores: [...vmRestores], schedules: [...schedules] }; },
  async load(data) {
    const d = data as { configured: [string, string][]; restored: string[]; vmCopies: [string, { application: Obj; disks: Obj[]; bucket: string; prefix: string; guestData?: unknown; checksum?: string }][]; vmRestores: [string, { source: string; target: string; dataMatched: boolean }][]; schedules: [string, number][] };
    restored.clear(); vmCopies.clear(); vmRestores.clear(); schedules.clear(); configured.clear();
    for (const [k, v] of d.configured ?? []) configured.set(k, v);
    for (const k of d.restored) restored.add(k);
    for (const [k, v] of d.vmCopies) vmCopies.set(k, v);
    for (const [k, v] of d.vmRestores) vmRestores.set(k, v);
    for (const [k, v] of d.schedules) schedules.set(k, v);
  },
});
