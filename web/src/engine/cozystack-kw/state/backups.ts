// E3: Cozystack 1.8.0 packages/apps/postgres/{values.yaml,templates/db.yaml,
// backup.yaml}, api/backups/{v1alpha1,strategy/v1alpha1}, and
// internal/backupcontroller/{cnpgstrategy,backupjob,restorejob,plan}_controller.go
// and factory/backupjob.go. The Velero strategy (VMInstance, VMDisk) is in velero.ts.
// CNPG 1.30 phases are lowercase; Cozystack jobs use Succeeded; Velero 1.18
// Backup/Restore use Completed (the versions pinned by the release).
import { apiPath, now, type Kube, setCondition, type Obj } from '../client';
import { registerEmulator, registerFacts, registerState, type EmulatorEnv } from '../ext';
import { databaseTransactionOpen } from '../psql';
import { restartPending } from '../cnpg';
import { VELERO_NS, veleroDriver, veleroState, type VMGuestData } from './velero';
import { withStateMutation } from './barrier';
import { s3store } from '../apps/s3store';
import { archiveDatabase, backupID, databaseBackups, databaseRestores, expireDatabaseBackups, latestRecoverable, recoverDatabase, stopArchiving, takeDatabaseBackup, type ArchiveLocation } from './backup-data';

const CNPG = 'postgresql.cnpg.io/v1';
const GROUP = 'backups.cozystack.io/v1alpha1';
const STRATEGY = 'strategy.backups.cozystack.io/v1alpha1';
const PLUGIN = 'barman-cloud.cloudnative-pg.io';
// driverMetadata keys of the CNPG strategy (cnpgstrategy_controller.go of v1.8.0).
const CNPG_MD = { backup: 'cnpg.io/backup-name', server: 'cnpg.io/server-name', destination: 'cnpg.io/destination-path', endpoint: 'cnpg.io/endpoint-url', cluster: 'cnpg.io/cluster-name', major: 'cnpg.io/major-version' } as const;
/** cnpgImageMajor (cnpgstrategy_controller.go:2645, v1.8.0): the major version in an image tag, `…/postgresql:18.1-standard-trixie` → 18; 0 when there is none. */
export const imageMajor = (image: string | undefined): number => {
  const name = String(image ?? '').split('/').pop()!.split('@')[0];
  const m = /:(\d+)/.exec(name);
  return m ? Number(m[1]) : 0;
};
/**
 * The major version the strategy records for a backup (cnpgstrategy_controller.go:1808, from the
 * cnpg.io Backup's status.majorVersion, which CloudNativePG always fills): the cluster's image,
 * else the application's spec.version, else the operator's default image (postgresql:18, cnpg.ts).
 */
const backupMajorOf = (cluster: Obj, app: Obj): number => imageMajor(cluster.spec?.imageName) || appMajor(app.spec?.version) || 18;
/** postgresAppMajorVersion (cnpgstrategy_controller.go:2919): spec.version `v16` → 16; 0 when empty or not in that form. */
export const appMajor = (version: unknown): number => { const v = Number(String(version ?? '').replace(/^v/, '')); return Number.isInteger(v) && v > 0 ? v : 0; };
const BARMAN = 'barmancloud.cnpg.io/v1';
/**
 * The re-bootstrapped target gets a new owner password: CloudNativePG creates the Secret
 * <cluster>-app anew with a generated password, and neither the password the target had
 * before nor the source's opens it (live run workshop-2026-12-23/17-restore-owner-password.txt).
 */
async function newOwnerPassword(kube: Kube, ns: string, cluster: string): Promise<void> {
  const path = `/api/v1/namespaces/${ns}/secrets/${cluster}-app`;
  const secret = await kube.getOr(path);
  const old = secret?.data?.password ? atob(secret.data.password) : '';
  if (!old) return;
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  const pw = btoa(String.fromCharCode(...a)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
  const data = Object.fromEntries(Object.entries(secret!.data as Record<string, string>).map(([k, v]) => [k, btoa(atob(v).split(old).join(pw))]));
  await kube.merge(path, { data });
}

const restored = new Set<string>();
export type { VMGuestData as VMBackupData } from './velero';
let vmData: VMGuestData | undefined;
/** A guest engine registers its actual disk/filesystem state here. */
export function registerVMBackupData(adapter: VMGuestData): void { vmData = adapter; }
const schedules = new Map<string, number>();
const recoveryErrors = new Map<string, string>();
const configured = new Map<string, string>();
/**
 * Target Clusters (namespace/name/uid) a RestoreJob purged for a recovery that has not converged:
 * CloudNativePG must not provision them again (live run 09-backup-restore.txt, a recovery target
 * past the archive left the target in "Setting up primary" with no ready instance).
 */
const purged = new Set<string>();
/** The CloudNativePG Cluster phase when its recovery cannot find the base backup (stand-c2-2026-12-30/08). */
const UNRECOVERABLE = 'Cluster is unrecoverable and needs manual intervention';
const purgeKey = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}/${o.metadata.uid}`;
const keyOf = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`;
const appPlural = (kind: string) => ({ Postgres: 'postgreses', VMInstance: 'vminstances', VMDisk: 'vmdisks', Redis: 'redises' } as Record<string, string>)[kind];
/**
 * The Redis strategy CRD (packages/system/backupstrategy-controller/definitions/
 * strategy.backups.cozystack.io_redis.yaml of v1.8.0): cluster-scoped, plural `redis`. Bundles
 * built before tools/cozy-wasm/bundle.mjs kept it lack it, so the emulator installs it with the
 * same names when it is missing; its schema keeps spec.template as given.
 */
const REDIS_CRD = {
  apiVersion: 'apiextensions.k8s.io/v1', kind: 'CustomResourceDefinition', metadata: { name: 'redis.strategy.backups.cozystack.io' },
  spec: { group: 'strategy.backups.cozystack.io', names: { kind: 'Redis', listKind: 'RedisList', plural: 'redis', singular: 'redis' }, scope: 'Cluster',
    versions: [{ name: 'v1alpha1', served: true, storage: true, subresources: { status: {} }, schema: { openAPIV3Schema: { type: 'object', properties: { spec: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true }, status: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } } } } }] },
};
/** values.yaml of backupstrategy-controller (v1.8.0): the image and the deadline of the Redis strategy's Job. */
const REDIS_BACKUP_IMAGE = 'ghcr.io/cozystack/cozystack/redis-backup:v1.8.0@sha256:4124b15f9be05a7d8072f8da704ab8c83360195d3b59523a5ab0fd19d3387591';
/** redisstrategy_controller.go redisObjectKey: one object per BackupJob. */
export const redisObjectKey = (ns: string, app: string, job: string) => `${ns}/${app}/${job}.rdb`;
const REDIS_OBJECT_MD = 'redis.strategy.backups.cozystack.io/object';
// backup_controller.go:27 and :33: the finalizers of a Backup.
const BACKUP_FINALIZER = 'backups.cozystack.io/cleanup';
const LEGACY_VELERO_FINALIZER = 'backups.cozystack.io/cleanup-velero';
// restorejob_controller.go: every RestoreJob carries this finalizer until its cleanup ran.
const RESTORE_FINALIZER = 'backups.cozystack.io/cleanup';
const owner = (o: Obj) => [{ apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, uid: o.metadata.uid, controller: true, blockOwnerDeletion: true }];

/** CNPG must not provision an empty database while chart recovery is pending. */
export async function databaseRecoveryGate(kube: Kube, cluster: Obj): Promise<{ ready: boolean; error?: string }> {
  const hr = await kube.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', cluster.metadata.namespace, cluster.metadata.name));
  const boot = hr?.spec?.values?.bootstrap;
  if (purged.has(purgeKey(cluster))) return { ready: false };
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
/**
 * robfig/cron v3 Parse: a leading `CRON_TZ=<zone>` or `TZ=<zone>` names the
 * time zone the fields are read in (parser.go, «Extract timezone if present»);
 * without it they are read in time.Local, which is UTC in the controller's
 * container. A zone time.LoadLocation does not know is an error, and the
 * backup-controller image of v1.8.0 has no time zone database, so every zone
 * but UTC is unknown: «could not parse cron: provided bad location
 * Etc/GMT-3: unknown time zone Etc/GMT-3», the same for Europe/Moscow, and the
 * Plan never fires (stand-c2-2026-12-30/09-redis-backup-plan-tls.txt).
 */
function cronZone(schedule: string): { spec: string; zone: string } {
  const s = schedule.trim();
  if (!/^(CRON_TZ|TZ)=/.test(s)) return { spec: s, zone: 'UTC' };
  const i = s.indexOf(' '), eq = s.indexOf('=');
  const zone = i < 0 ? s.slice(eq + 1) : s.slice(eq + 1, i);
  // time.LoadLocation answers "" and "UTC" without the database.
  if (zone !== '' && zone !== 'UTC') throw new Error(`provided bad location ${zone}: unknown time zone ${zone}`);
  return { spec: i < 0 ? '' : s.slice(i).trim(), zone: 'UTC' };
}
function cronFields(schedule: string, standard = false): string[] {
  const { spec } = cronZone(schedule);
  if (CRON_ALIASES[spec]) return CRON_ALIASES[spec].split(' ');
  let fields = spec.split(/\s+/).filter(Boolean);
  const expected = standard ? 5 : 6;
  if (fields.length === 5 && !standard) fields = ['0', ...fields];
  if (fields.length !== expected) throw new Error(`expected exactly ${expected} fields, found ${fields.length}: [${fields.join(' ')}]`);
  return standard ? ['0', ...fields] : fields;
}
/** Seconds, minutes, hours, day of month, month and weekday of a moment in a time zone. */
function zonedParts(date: Date, zone: string): number[] {
  if (zone === 'UTC') return [date.getUTCSeconds(), date.getUTCMinutes(), date.getUTCHours(), date.getUTCDate(), date.getUTCMonth() + 1, date.getUTCDay()];
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return [Number(p.second), Number(p.minute), Number(p.hour), Number(p.day), Number(p.month), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)];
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
  const values = zonedParts(date, cronZone(schedule).zone);
  const matches = parts.map((p, i) => p.split(',').some((term) => {
    const { low, high, step } = cronRange(term, i);
    return values[i] >= low && values[i] <= high && (values[i] - low) % step === 0;
  }));
  const restricted = (p: string) => p !== '*' && p !== '?';
  const day = restricted(parts[3]) && restricted(parts[5]) ? matches[3] || matches[5] : matches[3] && matches[5];
  return matches[0] && matches[1] && matches[2] && matches[4] && day;
}

/**
 * The first moment after `from` (whole minutes, within eight days) at which a
 * plan's standard schedule fires, in UTC: lab checks compare this, so that
 * `0 23 * * *` and `CRON_TZ=UTC 0 23 * * *` count as the same plan.
 */
export function cronNextRun(schedule: string, from: Date): Date | undefined {
  if (cronError(schedule, true)) return undefined;
  const start = Math.floor(from.getTime() / 60_000) * 60_000 + 60_000;
  for (let t = start; t < start + 8 * 86400_000; t += 60_000) if (cronDue(schedule, new Date(t))) return new Date(t);
  return undefined;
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
  const velero = veleroDriver(kube, env.log, () => vmData);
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
    if (!c || c.status?.phase !== 'Cluster in healthy state' || restartPending(c) || await databaseTransactionOpen(`${ns}/${clusterName}`)) return;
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
    // cozystack v1.8.0 plan_controller.go writes the reason «Failed to parse cron spec», which the Plan
    // CRD's reason pattern rejects: the Plan keeps an empty status and the refusal shows only in the
    // controller's log, as on the stand (goldens/1.8.0/stand-luks-2026-12-24/09-plan-invalid-cron.txt).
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
    let at = Math.floor(time / 1000);
    // Catch ticks delayed by checkpoint compression; at most one job per cycle.
    for (let second = Math.max(Math.floor(previous / 1000) + 1, Math.floor(time / 1000) - 60); !due && second <= Math.floor(time / 1000); second++) {
      due = cronDue(expression || '', new Date(second * 1000));
      if (due) at = second;
    }
    schedules.set(key, time);
    if (!due) return;
    // factory/backupjob.go names a Plan's job <plan>-<scheduled time in Unix minutes>.
    const name = plan ? `${o.metadata.name}-${Math.floor(at / 60)}` : `${o.metadata.name}-${Math.floor(time / 1000)}`;
    const spec = plan ? { applicationRef: { ...o.spec.applicationRef, apiGroup: o.spec.applicationRef?.apiGroup ?? 'apps.cozystack.io' }, backupClassName: o.spec.backupClassName, planRef: { name: o.metadata.name } } : { cluster: o.spec.cluster, method: o.spec.method ?? 'plugin', pluginConfiguration: o.spec.pluginConfiguration ?? { name: PLUGIN } };
    await kube.ensure(apiPath(plan ? GROUP : CNPG, plan ? 'backupjobs' : 'backups', o.metadata.namespace), { apiVersion: plan ? GROUP : CNPG, kind: plan ? 'BackupJob' : 'Backup', metadata: { name, namespace: o.metadata.namespace, ownerReferences: owner(o) }, spec });
    if (!plan) await status(CNPG, 'scheduledbackups', o, { lastScheduleTime: now(), lastCheckTime: now() });
  };
  const defaultClass = async () => {
    // golden 11-backup.txt: the default class exists even without storage.
    const kinds: [string, string, string?][] = [['Postgres', 'CNPG'], ['MariaDB', 'MariaDB'], ['Etcd', 'Etcd'], ['ClickHouse', 'Altinity'], ['MongoDB', 'MongoDB'], ['RabbitMQ', 'Rabbitmq'], ['Redis', 'Redis'], ['Valkey', 'Redis'], ['Kubernetes', 'Kubernetes'], ['Kafka', 'Kafka'], ['VMInstance', 'Velero', 'velero-vminstance'], ['VMDisk', 'Velero', 'velero-vmdisk']];
    if (!(await kube.getOr(apiPath('apiextensions.k8s.io/v1', 'customresourcedefinitions', undefined, REDIS_CRD.metadata.name)))) await kube.create(apiPath('apiextensions.k8s.io/v1', 'customresourcedefinitions'), REDIS_CRD).catch(() => {});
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
    // velero-bsl.yaml and strategy-velero-{vminstance,vmdisk}-default.yaml (velero.bslEnabled: true).
    await kube.ensure(apiPath('v1', 'namespaces'), { apiVersion: 'v1', kind: 'Namespace', metadata: { name: VELERO_NS } });
    await put('velero.io/v1', 'backupstoragelocations', {
      apiVersion: 'velero.io/v1', kind: 'BackupStorageLocation', metadata: { name: 'cozy-default', namespace: VELERO_NS, annotations: { 'backups.cozystack.io/endpoint': endpoint } },
      spec: { provider: 'aws', default: false, objectStorage: { bucket, prefix: 'velero' }, credential: { name: 'cozy-backups-creds', key: 'cloud' }, config: { region: 'us-east-1', s3ForcePathStyle: 'true', s3Url: endpoint } },
    });
    const selectors = (prefix: string) => [
      { matchLabels: { 'app.kubernetes.io/instance': `${prefix}-{{ .Application.metadata.name }}` } },
      { matchLabels: { 'apps.cozystack.io/application.kind': '{{ .Application.kind }}', 'apps.cozystack.io/application.name': '{{ .Application.metadata.name }}' } },
    ];
    const common = { includeClusterResources: false, storageLocation: 'cozy-default', snapshotVolumes: true, snapshotMoveData: true, ttl: '720h0m0s', itemOperationTimeout: '24h0m0s' };
    const vmResources = ['helmreleases.helm.toolkit.fluxcd.io', 'virtualmachines.kubevirt.io', 'virtualmachineinstances.kubevirt.io', 'pods', 'persistentvolumeclaims', 'configmaps', 'secrets', 'controllerrevisions.apps'];
    await put(STRATEGY, 'veleroes', {
      apiVersion: STRATEGY, kind: 'Velero', metadata: { name: 'cozy-default-velero-vminstance', annotations: { 'backups.cozystack.io/endpoint': endpoint } },
      spec: { template: {
        restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-instance'), includedResources: vmResources, includeClusterResources: false, excludedResources: ['datavolumes.cdi.kubevirt.io'] },
        spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-instance'), includedResources: [...vmResources.slice(0, 4), 'datavolumes.cdi.kubevirt.io', ...vmResources.slice(4)], ...common },
      } },
    });
    // strategy-redis-default.yaml, gated on the CRD being established: a one-shot Job per
    // BackupJob that dumps the master's RDB snapshot to the platform bucket.
    if (await kube.getOr(apiPath('apiextensions.k8s.io/v1', 'customresourcedefinitions', undefined, REDIS_CRD.metadata.name))) await put(STRATEGY, 'redis', {
      apiVersion: STRATEGY, kind: 'Redis', metadata: { name: 'cozy-default-redis', annotations: { 'backups.cozystack.io/endpoint': endpoint } },
      spec: { template: { spec: {
        restartPolicy: 'Never', activeDeadlineSeconds: 3600,
        volumes: [{ name: 'redis-ca', secret: { secretName: '{{ .Release.Prefix | default "redis-" }}{{ .Release.Name }}.ca-cert', optional: true } }],
        containers: [{
          name: 'redis-backup', image: REDIS_BACKUP_IMAGE, imagePullPolicy: 'IfNotPresent',
          volumeMounts: [{ name: 'redis-ca', mountPath: '/etc/redis-ca', readOnly: true }],
          env: [
            { name: 'REDIS_PASSWORD', valueFrom: { secretKeyRef: { name: '{{ .Release.Prefix | default "redis-" }}{{ .Release.Name }}-auth', key: 'password', optional: true } } },
            ...['S3_ENDPOINT', 'S3_BUCKET', 'S3_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'].map((name) => ({ name, valueFrom: { secretKeyRef: { name: 'cozy-backups-creds', key: name, optional: true } } })),
          ],
          command: ['/bin/sh', '-c'], args: ['redis-cli --rdb /tmp/dump.rdb && curl --upload-file /tmp/dump.rdb "$S3_ENDPOINT/$S3_BUCKET/{{ .Backup.ObjectKey }}"'],
          resources: { requests: { cpu: '10m', memory: '64Mi', 'ephemeral-storage': '256Mi' }, limits: { cpu: '1', memory: '1Gi', 'ephemeral-storage': '4Gi' } },
        }],
      } } },
    });
    const diskResources = ['helmreleases.helm.toolkit.fluxcd.io', 'persistentvolumeclaims', 'configmaps'];
    await put(STRATEGY, 'veleroes', {
      apiVersion: STRATEGY, kind: 'Velero', metadata: { name: 'cozy-default-velero-vmdisk', annotations: { 'backups.cozystack.io/endpoint': endpoint } },
      spec: { template: {
        restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-disk'), includedResources: diskResources, includeClusterResources: false },
        spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-disk'), includedResources: diskResources, ...common },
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
    if (!klass) {
      // internal/backupcontroller/backupjob_controller.go of v1.8.0, recorded on a live stand
      // (goldens 1.8.0 workshop-labs-2026-12-24/01-backupjob-wrong-class.txt): one condition,
      // Ready=False BackupClassNotFound, no phase and no event; the reconciler requeues every
      // 30 seconds and keeps the condition (and its lastTransitionTime) as it is.
      const message = `BackupClass "${j.spec.backupClassName}" not found; the platform may still be bootstrapping`;
      const ready = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
      if (ready?.reason !== 'BackupClassNotFound' || ready?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: condition(j, false, 'BackupClassNotFound', message) });
      return;
    }
    const entry = klass?.spec?.strategies?.find((s: Obj) => s.application.kind === application.kind && (s.application.apiGroup || 'apps.cozystack.io') === (application.apiGroup || 'apps.cozystack.io'));
    if (!entry) {
      // backupclass_resolver.go ErrNoMatchingStrategy → backupjob_controller.go:115–117 markBackupJobFailed (reason BackupFailed).
      const message = `BackupClass "${j.spec.backupClassName}" does not bind a strategy for Kind "${application.kind}"; see https://cozystack.io/docs/v1/operations/services/backup-classes/`;
      await status(GROUP, 'backupjobs', j, { phase: 'Failed', completedAt: now(), message, conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'BackupFailed', message }) });
      return;
    }
    if (!appPlural(application.kind)) return;
    if (entry.strategyRef.kind === 'Velero') {
      await velero.backupJob(j, entry.strategyRef, entry.parameters ?? {});
      return;
    }
    if (entry.strategyRef.kind === 'Redis') { await redisJob(j, entry); return; }
    const app = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', appPlural(application.kind)!, ns, application.name));
    if (!app) return;
    const strategy = await kube.getOr(apiPath(STRATEGY, 'cnpgs', undefined, entry.strategyRef.name));
    if (!strategy) return;
    const artifactName = j.metadata.name;
    if (entry.strategyRef.kind === 'CNPG') {
      const clusterName = `postgres-${application.name}`;
      const cluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, clusterName));
      if (!cluster) return;
      // cnpgstrategy_controller.go of v1.8.0 (live run 09-backup-restore.txt): the job that attached
      // the plugin waits with PluginRolledOut=False and Ready=False, both WaitingForPluginRollout,
      // and no phase, until every instance restarted with it.
      const rollout = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'PluginRolledOut');
      if (rollout && rollout.status !== 'True') {
        if (cluster.status?.phase !== 'Cluster in healthy state' || restartPending(cluster)) {
          const message = `cnpg.io/Cluster ${ns}/${clusterName} is in phase "${cluster.status?.phase ?? ''}": ${cluster.status?.phaseReason || 'Some instances are not yet active. Please wait.'}`;
          const ready = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
          if (ready?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'WaitingForPluginRollout', message }) });
          return;
        }
        const conditions = setCondition((j.status?.conditions ?? []).filter((x: Obj) => x.type !== 'Ready'), { type: 'PluginRolledOut', status: 'True', reason: 'PluginRolledOut', message: `every instance of cnpg.io/Cluster ${ns}/${clusterName} restarted with the barman-cloud plugin` });
        j = await status(GROUP, 'backupjobs', j, { conditions }) ?? { ...j, status: { ...j.status, conditions } };
      }
      if (cluster.status?.phase !== 'Cluster in healthy state') return;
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
      // Only an attach of a missing plugin starts the rollout wait; the API may default fields of a plugin
      // already there, and rewriting it does not restart the instances.
      const missing = !(cluster.spec.plugins ?? []).some((p: Obj) => p.name === PLUGIN);
      if (!missing && JSON.stringify(cluster.spec.plugins) !== JSON.stringify(plugins)) await kube.merge(apiPath(CNPG, 'clusters', ns, clusterName), { spec: { plugins } });
      if (missing) {
        await kube.merge(apiPath(CNPG, 'clusters', ns, clusterName), { spec: { plugins } });
        const message = `attached the barman-cloud plugin to cnpg.io/Cluster ${ns}/${clusterName}, waiting for its instances to roll`;
        await status(GROUP, 'backupjobs', j, { conditions: setCondition(setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'WaitingForPluginRollout', message }), { type: 'PluginRolledOut', status: 'False', reason: 'WaitingForPluginRollout', message }) });
        return;
      }
      // The strategy creates the cnpg.io Backup with GenerateName "<job>-" (live run 09-backup-restore.txt:
      // orders-adhoc-nc2rx); the suffix here comes from the job's uid in the alphabet of apiserver's names.
      const alphabet = 'bcdfghjklmnpqrstvwxz2456789';
      const suffix = [...j.metadata.uid.replace(/-/g, '').slice(-5)].map((ch: string) => alphabet[parseInt(ch, 16) % alphabet.length]).join('');
      const path = apiPath(CNPG, 'backups', ns, `${artifactName}-${suffix}`);
      let b = await kube.getOr(path);
      if (!b) b = await kube.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name: `${artifactName}-${suffix}`, namespace: ns, ownerReferences: owner(j) }, spec: { method: 'plugin', pluginConfiguration: { name: PLUGIN }, cluster: { name: clusterName } } });
      if (b.status?.phase === 'failed') {
        await status(GROUP, 'backupjobs', j, { phase: 'Failed', completedAt: now(), message: b.status.error }); return;
      }
      if (b.status?.phase !== 'completed') {
        const message = `waiting for cnpg.io/Backup ${ns}/${b.metadata.name}, phase "${b.status?.phase ?? ''}"`;
        const ready = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
        if (j.status?.phase !== 'Running' || ready?.message !== message) await status(GROUP, 'backupjobs', j, { ...(j.status?.phase !== 'Running' ? { phase: 'Running', startedAt: now() } : {}), conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'WaitingForCNPGBackup', message }) });
        return;
      }
      const saved = databaseBackups().find((x) => x.cluster === `${ns}/${clusterName}` && x.id === b.status.backupId);
      if (!saved) return;
      // spec.takenAt is the backup's start rounded down to the second, and status.takenAt stays empty
      // (stand-c2-2026-12-30/08: spec.takenAt=2026-12-30T08:53:28Z for a backup that began at 08:53:28.139).
      await kube.ensure(apiPath(GROUP, 'backups', ns), { apiVersion: GROUP, kind: 'Backup', metadata: { name: artifactName, namespace: ns }, spec: { applicationRef: application, strategyRef: entry.strategyRef, takenAt: new Date(Math.floor(saved.at / 1000) * 1000).toISOString().replace(/\.000Z$/, 'Z'), driverMetadata: { [CNPG_MD.backup]: b.metadata.name, [CNPG_MD.server]: serverName, [CNPG_MD.destination]: config.destinationPath, [CNPG_MD.endpoint]: config.endpointURL ?? '', [CNPG_MD.cluster]: clusterName, [CNPG_MD.major]: String(backupMajorOf(cluster, app)) }, ...(j.spec.planRef ? { planRef: j.spec.planRef } : {}) }, status: { phase: 'Ready', artifact: { uri: `cnpg://${serverName}/${b.metadata.name}` }, underlyingResources: { apiVersion: GROUP, kind: 'CNPGBackupSnapshot', databases: app.spec.databases ?? {}, users: app.spec.users ?? {}, flavor: app.spec.flavor ?? 'postgresql', ...(cluster.spec?.imageName ? { imageName: cluster.spec.imageName } : {}) } } });
      await status(GROUP, 'backupjobs', j, { phase: 'Succeeded', completedAt: now(), backupRef: { name: artifactName }, conditions: condition(j, true, 'BackupCompleted', 'cnpg.io Backup completed') });
    }
  };
  /**
   * redisstrategy_controller.go reconcileRedis (v1.8.0): phase Running with startedAt on the first
   * pass; StrategyNotReady while the strategy object is missing; Failed when the application is gone;
   * Ready=False ApplicationNotReady while the app reports Ready=False and no Job exists yet; then the
   * batch/v1 Job `<job>-backup` (owned by the BackupJob, labelled with it), and once it completes the
   * Backup named after the job with the object key in its driver metadata, phase Ready and the artifact
   * s3://<bucket>/<ns>/<app>/<job>.rdb (redis_artifact_size.go), and the BackupJob Succeeded with
   * Ready=True BackupCompleted "redis backup Job completed". A failed Job fails the BackupJob.
   */
  const redisJob = async (j: Obj, entry: Obj) => {
    const ns = j.metadata.namespace, application = j.spec.applicationRef;
    const fail = (message: string) => status(GROUP, 'backupjobs', j, { phase: 'Failed', completedAt: now(), message, conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'BackupFailed', message }) });
    if (!j.status?.startedAt) { await status(GROUP, 'backupjobs', j, { phase: 'Running', startedAt: now() }); return; }
    const strategy = await kube.getOr(apiPath(STRATEGY, 'redis', undefined, entry.strategyRef.name));
    if (!strategy) {
      const message = `Strategy "${entry.strategyRef.name}" referenced by BackupClass "${j.spec.backupClassName}" is not yet provisioned; the platform may still be initialising backup storage`;
      const ready = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
      if (ready?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'StrategyNotReady', message }) });
      return;
    }
    const app = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', 'redises', ns, application.name));
    if (!app) { await fail(`${application.kind} application not found or kind not registered: ${ns}/${application.name}`); return; }
    const jobName = `${j.metadata.name}-backup`;
    const jobPath = apiPath('batch/v1', 'jobs', ns, jobName);
    let batch = await kube.getOr(jobPath);
    if (!batch) {
      const ready = (app.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
      if (ready?.status === 'False') {
        const message = `${application.kind} application ${ns}/${application.name} is not ready (${ready.reason ?? ''}: ${ready.message ?? ''})`;
        const cur = (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready');
        if (cur?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'ApplicationNotReady', message }) });
        return;
      }
      const objectKey = redisObjectKey(ns, application.name, j.metadata.name);
      // The template's own fields (.Release.Prefix, .Release.Name, .Backup.ObjectKey; renderRedisTemplate).
      const render = (v: unknown): unknown => (typeof v === 'string' ? v.replace(/\{\{ \.Release\.Prefix \| default "redis-" \}\}/g, 'redis-').replace(/\{\{ \.Release\.Name \}\}/g, application.name).replace(/\{\{ \.Backup\.ObjectKey \}\}/g, objectKey) : Array.isArray(v) ? v.map(render) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, render(x)])) : v);
      const pod = render(strategy.spec.template) as Obj;
      const labels = { 'backups.cozystack.io/owned-by.BackupJobName': j.metadata.name, 'backups.cozystack.io/owned-by.BackupJobNamespace': ns, 'redis.strategy.backups.cozystack.io/mode': 'backup' };
      batch = await kube.create(apiPath('batch/v1', 'jobs', ns), { apiVersion: 'batch/v1', kind: 'Job', metadata: { name: jobName, namespace: ns, labels, ownerReferences: owner(j) }, spec: { backoffLimit: 0, template: { metadata: { labels }, spec: pod.spec } } });
      return;
    }
    const done = (batch.status?.conditions ?? []).find((x: Obj) => (x.type === 'Complete' || x.type === 'Failed') && x.status === 'True');
    if (!done) return;
    if (done.type === 'Failed') { await fail(done.message || 'redis backup Job reported Failed'); return; }
    const objectKey = redisObjectKey(ns, application.name, j.metadata.name);
    const claim = await kube.getOr(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketclaims', 'tenant-root', 'bucket-cozy-backups'));
    const bucket: string = claim?.status?.bucketName ?? 'cozy-backups';
    // The dump the Job uploaded: an RDB file starts with the magic REDIS and the format version (11 for Redis 7.2+).
    const saved = s3store.put(bucket, objectKey, `REDIS0011\u00fa\tredis-ver\u00057.2.4\u00ff`, 'application/octet-stream');
    await kube.ensure(apiPath(GROUP, 'backups', ns), { apiVersion: GROUP, kind: 'Backup', metadata: { name: j.metadata.name, namespace: ns }, spec: { applicationRef: application, strategyRef: entry.strategyRef, takenAt: now(), driverMetadata: { [REDIS_OBJECT_MD]: objectKey }, ...(j.spec.planRef ? { planRef: j.spec.planRef } : {}) }, status: { phase: 'Ready', artifact: { uri: `s3://${bucket}/${objectKey}`, sizeBytes: saved.size } } });
    await status(GROUP, 'backupjobs', j, { phase: 'Succeeded', completedAt: now(), backupRef: { name: j.metadata.name }, conditions: condition(j, true, 'BackupCompleted', 'redis backup Job completed') });
  };
  /** Deletes the target's instances and keeps CloudNativePG from provisioning it (see `purged`). */
  const purgeTarget = async (cluster: Obj) => {
    purged.add(purgeKey(cluster));
    const ns = cluster.metadata.namespace, name = cluster.metadata.name;
    await kube.merge(apiPath(CNPG, 'clusters', ns, name, 'status'), { status: { phase: 'Setting up primary', phaseReason: `Creating primary instance ${name}-1`, readyInstances: 0, instancesStatus: {}, conditions: setCondition(cluster.status?.conditions, { type: 'Ready', status: 'False', reason: 'ClusterIsNotReady', message: 'Cluster Is Not Ready' }) } });
    const pods: Obj[] = (await kube.get(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(`cnpg.io/cluster=${name},cnpg.io/podRole=instance`)}`)).items ?? [];
    for (const pod of pods) await kube.del(`/api/v1/namespaces/${ns}/pods/${pod.metadata.name}`).catch(() => {});
  };
  /** restorejob_controller.go markRestoreJobFailed: phase Failed, the message, and Ready=False with reason RestoreFailed. */
  const failRestore = async (j: Obj, message: string, reason = 'RestoreFailed') => {
    await status(GROUP, 'restorejobs', j, { phase: 'Failed', completedAt: now(), message, conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason, message }) });
  };
  const restore = async (j: Obj) => {
    const path = apiPath(GROUP, 'restorejobs', j.metadata.namespace, j.metadata.name);
    if (j.metadata.deletionTimestamp) {
      if (!(j.metadata.finalizers ?? []).includes(RESTORE_FINALIZER)) return;
      await velero.cleanup(j);
      await kube.merge(path, { metadata: { finalizers: j.metadata.finalizers.filter((f: string) => f !== RESTORE_FINALIZER) } });
      return;
    }
    if (!(j.metadata.finalizers ?? []).includes(RESTORE_FINALIZER)) j = await kube.merge(path, { metadata: { finalizers: [...(j.metadata.finalizers ?? []), RESTORE_FINALIZER] } });
    if (['Succeeded', 'Failed'].includes(j.status?.phase)) return;
    const ns = j.metadata.namespace;
    const b = await kube.getOr(apiPath(GROUP, 'backups', ns, j.spec.backupRef.name));
    if (b?.spec?.strategyRef?.kind === 'Velero') { await velero.restoreJob(j, b); return; }
    if (!b || b.status?.phase !== 'Ready') return;
    const target = j.spec.targetApplicationRef ?? b.spec.applicationRef;
    const plural = appPlural(target.kind);
    if (!plural) return;
    if (j.status?.phase !== 'Running') j = await status(GROUP, 'restorejobs', j, { phase: 'Running', startedAt: now() }) ?? j;
    try {
      // cnpgstrategy_controller.go:1913–1920 (v1.8.0): the target application must exist; a deleted
      // app is not ordered anew (golden 03, 18:36:52: Failed at once, Ready=False/RestoreFailed).
      if (target.kind === 'Postgres' && !(await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', plural, ns, target.name)))) {
        await failRestore(j, `target Postgres application not found: ${ns}/${target.name} (deploy it before requesting a copy restore)`);
        return;
      }
      if (target.kind === 'Postgres') {
        const md = b.spec.driverMetadata ?? {};
        // cnpgstrategy_controller.go:2021–2047 (v1.8.0): a physical restore opens only on the major
        // version that wrote the data files, so before the purge the strategy compares the backup's
        // major version (driver metadata, else the snapshot's image) with the target's spec.version
        // and fails with MajorVersionMismatch, leaving the target untouched; an unknown side skips the check.
        if (!(j.status?.conditions ?? []).some((x: Obj) => x.type === 'TargetPurged')) {
          const app = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', plural, ns, target.name));
          const backupMajor = Number(md[CNPG_MD.major]) > 0 ? Number(md[CNPG_MD.major]) : imageMajor(b.status?.underlyingResources?.imageName);
          const targetMajor = appMajor(app?.spec?.version);
          if (backupMajor && targetMajor && backupMajor !== targetMajor) {
            await failRestore(j, `Backup ${b.metadata.namespace}/${b.metadata.name} was taken on PostgreSQL ${backupMajor} and cannot be restored into ${ns}/${target.name}, which runs PostgreSQL ${targetMajor} (spec.version="${app?.spec?.version}"): a physical restore needs the same major version; the target was left untouched`, 'MajorVersionMismatch');
            return;
          }
        }
        const source = `${ns}/${md[CNPG_MD.cluster] ?? md.clusterName}`;
        // The CNPG strategy finds the base backup through the cnpg.io Backup named in
        // the driver metadata (cnpgstrategy_controller.go); Backups saved by an older
        // tab still carry the emulator's own backupID key.
        const cnpgBackup = md[CNPG_MD.backup] ? await kube.getOr(apiPath(CNPG, 'backups', ns, md[CNPG_MD.backup])) : undefined;
        const backupID: string = cnpgBackup?.status?.backupId ?? md.backupID;
        const dest = `${ns}/postgres-${target.name}`;
        const restoreKey = `job/${j.metadata.uid}`;
        // A recoveryTime past the last archived WAL: CloudNativePG replays the whole archive and
        // PostgreSQL stops with "recovery ended before configured recovery target was reached".
        // The CNPG strategy of 1.8.0 keeps the job Running without a reason, and only when the
        // restore deadline runs out sets RecoveryConverged=False and fails it RecoveryTargetUnreachable (30 min, or
        // spec.options.restoreTimeoutSeconds) runs out (cnpgstrategy_controller.go); a segment that
        // reaches the bucket meanwhile lets the recovery converge. Before, the tab restored the end
        // of the archive and reported Succeeded (personas C1 round 2, 18.12.2026).
        const wanted = j.spec.options?.recoveryTime ?? j.spec.options?.targetTime;
        const reachable = latestRecoverable(source, backupID);
        // restorejob_controller.go / cnpgstrategy_controller.go of v1.8.0 (live run 09-backup-restore.txt):
        // the strategy checks the archive, deletes the target Cluster for the chart to bootstrap again,
        // and records both before the recovery converges or fails.
        const targetCluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, `postgres-${target.name}`));
        if (!(j.status?.conditions ?? []).some((x: Obj) => x.type === 'TargetPurged')) {
          const endWal = cnpgBackup?.status?.endWal ? `, endWal="${cnpgBackup.status.endWal}"` : '';
          let conditions = setCondition(j.status?.conditions, { type: 'WALArchiveReady', status: 'True', reason: 'ArchiveCaughtUp', message: `cnpg.io/Backup ${ns}/${md[CNPG_MD.backup] ?? j.spec.backupRef.name} phase=completed${endWal}` });
          conditions = setCondition(conditions, { type: 'TargetPurged', status: 'True', reason: 'ClusterPurged', message: `Cluster ${ns}/postgres-${target.name} deleted; awaiting chart-rendered re-bootstrap` });
          j = await status(GROUP, 'restorejobs', j, { conditions }) ?? { ...j, status: { ...j.status, conditions } };
        }
        if (!restored.has(restoreKey) && wanted && reachable !== undefined && Date.parse(wanted) > reachable) {
          const deadline = Number(j.spec.options?.restoreTimeoutSeconds) > 0 ? Number(j.spec.options.restoreTimeoutSeconds) * 1000 : 30 * 60_000;
          const started = Date.parse(j.status?.startedAt ?? new Date().toISOString());
          const late = Date.now() - started > deadline;
          // Before the deadline the strategy of 1.8.0 records nothing: the FATAL of the
          // recovery pod only explains a failure the deadline has declared
          // (cnpgstrategy_controller.go:2361–2393).
          // The purged target stays without an instance: the recovery pods fail, and nothing brings
          // the old database back, so after this error the target is deleted and restored anew.
          if (targetCluster && !purged.has(purgeKey(targetCluster))) await purgeTarget(targetCluster);
          if (!late) return;
          const msg = `point-in-time recovery target ${wanted} is past the latest WAL archived to object storage: over the ${deadline / 60_000}m0s restore window recovery kept replaying all available WAL without reaching it and PostgreSQL gave up ("recovery ended before configured recovery target was reached"; most recent recovery pod: postgres-${target.name}-1-full-recovery). Pick a recoveryTime inside the recoverable window - see the PITR docs on discovering the earliest/latest restorable time.`;
          const conditions = setCondition(setCondition(j.status?.conditions ?? [], { type: 'RecoveryConverged', status: 'False', reason: 'RecoveryTargetUnreachable', message: msg }), { type: 'Ready', status: 'False', reason: 'RecoveryTargetUnreachable', message: msg });
          await status(GROUP, 'restorejobs', j, { phase: 'Failed', completedAt: now(), message: msg, conditions });
          return;
        }
        // A recoveryTime before the base backup's real start, such as spec.takenAt, which is rounded down to the
        // second: barman answers «no target backup found», the full-recovery pod fails again and again, the
        // CloudNativePG Cluster reports «Cluster is unrecoverable and needs manual intervention», and the
        // RestoreJob stays Running with no error (stand-c2-2026-12-30/08, restore job at2, watched for 20 minutes).
        const base = databaseBackups().find((x) => x.cluster === source && x.id === backupID);
        if (!restored.has(restoreKey) && wanted && base && Date.parse(wanted) < base.at) {
          if (targetCluster && !purged.has(purgeKey(targetCluster))) await purgeTarget(targetCluster);
          const now2 = targetCluster ? await kube.getOr(apiPath(CNPG, 'clusters', ns, targetCluster.metadata.name)) : undefined;
          if (now2 && now2.status?.phase !== UNRECOVERABLE) await kube.merge(apiPath(CNPG, 'clusters', ns, now2.metadata.name, 'status'), { status: { phase: UNRECOVERABLE, phaseReason: 'no target backup found' } }).catch(() => {});
          return;
        }
        if (targetCluster && purged.delete(purgeKey(targetCluster))) {
          // A later restore into a purged target lets CloudNativePG provision it again.
          await kube.merge(apiPath(CNPG, 'clusters', ns, targetCluster.metadata.name, 'status'), { status: { phase: 'Setting up primary' } });
        }
        if (!restored.has(restoreKey)) {
          // The snapshot of the source's databases and users (kind CNPGBackupSnapshot; a tab saved before
          // kept the whole spec): cnpgstrategy_controller.go replaces, not merges, the target's
          // spec.databases and spec.users with them (live run 09: a target ordered without users got web and report).
          const ur = b.status?.underlyingResources ?? {};
          const spec = ur.spec ?? { databases: ur.databases ?? {}, users: ur.users ?? {} };
          const plain = (m: Obj | undefined) => m ?? {};
          const current = await kube.getOr(apiPath('apps.cozystack.io/v1alpha1', plural, ns, target.name));
          if (current) {
            const replace = (have: Obj | undefined, want: Obj) => ({ ...Object.fromEntries(Object.keys(plain(have)).map((k) => [k, null])), ...want });
            if (JSON.stringify(plain(current.spec?.users)) !== JSON.stringify(plain(spec.users)) || JSON.stringify(plain(current.spec?.databases)) !== JSON.stringify(plain(spec.databases)))
              await kube.merge(apiPath('apps.cozystack.io/v1alpha1', plural, ns, target.name), { spec: { users: replace(current.spec?.users, plain(spec.users)), databases: replace(current.spec?.databases, plain(spec.databases)) } });
          }
          // Without options.recoveryTime the CNPG strategy sets no recovery target, and
          // CloudNativePG replays the WAL archive to its end (the latest moment the
          // archive holds), not only the base backup.
          await recoverDatabase(source, dest, { backupID, targetTime: j.spec.options?.recoveryTime ?? j.spec.options?.targetTime ?? new Date().toISOString() });
          await newOwnerPassword(kube, ns, `postgres-${target.name}`);
          restored.add(restoreKey);
        }
        const cluster = await kube.getOr(apiPath(CNPG, 'clusters', ns, `postgres-${target.name}`));
        if (cluster?.status?.phase !== 'Cluster in healthy state') return;
        // The strategy of v1.8.0 does not wait for the chart's init-job to set the generated passwords on
        // the recovered roles: the application's Credentials start NotIssued (live run 09-backup-restore.txt).
        let conditions = setCondition(j.status?.conditions, { type: 'RecoveryConverged', status: 'True', reason: 'RecoveryConverged', message: `target cnpg.io Cluster ${ns}/postgres-${target.name} reached a healthy state` });
        conditions = setCondition(conditions, { type: 'Ready', status: 'True', reason: 'RestoreCompletedCredentialsPending', message: "target cnpg.io Cluster reached a healthy state and spec.bootstrap.enabled was cleared; the app's post-upgrade init-job reconciles the generated passwords onto the recovered roles on the next HelmRelease reconcile (this RestoreJob does not wait for it - confirm by logging in as an application user)" });
        await status(GROUP, 'restorejobs', j, { phase: 'Succeeded', completedAt: now(), conditions });
      }
    } catch (e) { await failRestore(j, (e as Error).message); }
  };
  /**
   * backup_controller.go (v1.8.0): every Backup carries the finalizer backups.cozystack.io/cleanup,
   * and deleting it cleans up what its driver made: the cnpg.io Backup named in the driver metadata,
   * or the Velero backup and its archive. A tenant's namespace going away deletes its Backups, so
   * offboarding a customer leaves no VM backup of it (golden 12).
   */
  const backupObject = async (b: Obj) => {
    const path = apiPath(GROUP, 'backups', b.metadata.namespace, b.metadata.name);
    const finalizers: string[] = b.metadata.finalizers ?? [];
    if (!b.metadata.deletionTimestamp) {
      if (!finalizers.includes(BACKUP_FINALIZER)) await kube.merge(path, { metadata: { finalizers: [...finalizers, BACKUP_FINALIZER] } }).catch(() => {});
      return;
    }
    if (!finalizers.includes(BACKUP_FINALIZER) && !finalizers.includes(LEGACY_VELERO_FINALIZER)) return;
    const md = b.spec?.driverMetadata ?? {};
    if (b.spec?.strategyRef?.kind === 'CNPG') {
      if (md[CNPG_MD.backup]) await kube.del(apiPath(CNPG, 'backups', b.metadata.namespace, md[CNPG_MD.backup])).catch(() => {});
    } else if (md['velero.io/backup-name']) await velero.deleteBackup(md['velero.io/backup-namespace'] || VELERO_NS, md['velero.io/backup-name']);
    await kube.merge(path, { metadata: { finalizers: finalizers.filter((f) => f !== BACKUP_FINALIZER && f !== LEGACY_VELERO_FINALIZER), resourceVersion: b.metadata.resourceVersion } }).catch(() => {});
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
      for (const b of await list(GROUP, 'backups')) await backupObject(b);
      await velero.server();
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
    backupJobs: (await collect(GROUP, 'backupjobs')).map((j: Obj) => ({ ...ref(j), phase: j.status?.phase ?? '', plan: j.spec?.planRef?.name ?? '', reason: (j.status?.conditions ?? []).find((x: Obj) => x.type === 'Ready')?.reason ?? '' })),
    plans: (await collect(GROUP, 'plans')).map((p: Obj) => ({ ...ref(p), scheduleType: p.spec?.schedule?.type ?? '', cron: p.spec?.schedule?.cron ?? '' })),
    // C2: where a restore goes (Velero's options.targetNamespace) and why it failed (restorejob_controller.go markRestoreJobFailed).
    restoreJobs: (await collect(GROUP, 'restorejobs')).map((j: Obj) => {
      const ready = (j.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
      return { namespace: j.metadata.namespace, name: j.metadata.name, backup: j.spec?.backupRef?.name ?? '', target: j.spec?.targetApplicationRef?.name ?? '', recoveryTime: j.spec?.options?.recoveryTime ?? '', phase: j.status?.phase ?? '', targetNamespace: j.spec?.options?.targetNamespace ?? j.metadata.namespace, reason: ready?.reason ?? '', message: j.status?.message ?? ready?.message ?? '' };
    }),
    backupClasses: (await collect(GROUP, 'backupclasses')).map((c: Obj) => ({ name: c.metadata.name, kinds: (c.spec?.strategies ?? []).map((x: Obj) => String(x.application?.kind ?? '')) })),
    backups: [...cnpg.map((b: Obj) => {
      const record = databaseBackups().find((x) => x.cluster === `${b.metadata.namespace}/${b.spec.cluster.name}` && x.id === b.status?.backupId);
      return { kind: 'Backup.postgresql.cnpg.io', namespace: b.metadata.namespace, name: b.metadata.name, app: b.spec.cluster.name.replace(/^postgres-/, ''), phase: b.status?.phase ?? '', bucket: record?.bucket ?? '', prefix: record?.prefix ?? '' };
    }), ...cozy.map((b: Obj) => {
      const md = b.spec?.driverMetadata ?? {};
      const dest = /^s3:\/\/([^/]+)\/(.*?)\/?$/.exec(md[CNPG_MD.destination] ?? '');
      const legacy = /^s3:\/\/([^/]+)\/(.*)$/.exec(b.status?.artifact?.uri ?? '');
      return { kind: 'Backup.backups.cozystack.io', namespace: b.metadata.namespace, name: b.metadata.name, app: b.spec.applicationRef.name, phase: b.status?.phase ?? '', bucket: dest?.[1] ?? legacy?.[1] ?? '', prefix: dest?.[2] ?? legacy?.[2]?.replace(/\/[^/]+$/, '') ?? '', takenAt: b.spec?.takenAt ?? '' };
    })],
    restores: [...databaseRestores(), ...veleroState.restores.values()],
  };
});
registerState('backup-controller', {
  async save() { return { configured: [...configured], restored: [...restored], purged: [...purged], veleroCopies: [...veleroState.copies], veleroRestores: [...veleroState.restores], schedules: [...schedules] }; },
  async load(data) {
    const d = data as { configured: [string, string][]; restored: string[]; veleroCopies?: [string, typeof veleroState.copies extends Map<string, infer V> ? V : never][]; veleroRestores?: [string, { source: string; target: string; dataMatched: boolean }][]; schedules: [string, number][] };
    restored.clear(); veleroState.copies.clear(); veleroState.restores.clear(); schedules.clear(); configured.clear();
    for (const [k, v] of d.configured ?? []) configured.set(k, v);
    for (const k of d.restored) restored.add(k);
    purged.clear();
    for (const k of (data as { purged?: string[] }).purged ?? []) purged.add(k);
    for (const [k, v] of d.veleroCopies ?? []) veleroState.copies.set(k, v);
    for (const [k, v] of d.veleroRestores ?? []) veleroState.restores.set(k, v);
    for (const [k, v] of d.schedules) schedules.set(k, v);
  },
});
