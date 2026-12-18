// E3: physical PGlite checkpoints implement the tab's base backup and WAL
// replay. They preserve actual rows (including volatile SQL values), not SQL
// statement re-execution. Object keys follow Barman cloud.py's server/base
// and server/wals layouts; the archive payload is PGlite's portable data dir.
import { databaseTransactionOpen, inspectDatabase, dumpDatabaseTar, observeDatabaseWrites, observeDatabaseClose, restoreDatabase } from '../psql';
import { s3store } from '../apps/s3store';
import { applyDelta, encodeDelta, gunzip, gzip } from './backup-delta';
import { registerState } from '../ext';

export interface ArchiveLocation { bucket: string; prefix: string }
export interface DatabaseBackup extends ArchiveLocation {
  id: string; cluster: string; at: number; key: string; fingerprint: string;
}
interface Checkpoint { at: number; key: string; fingerprint: string; bucket: string; parent?: { key: string; bucket: string } }
const latest = new Map<string, { key: string; bucket: string; data: Uint8Array }>();
observeDatabaseClose((cluster) => latest.delete(cluster));
const segments = new Map<string, number>();
const archives = new Map<string, ArchiveLocation>();
const bases = new Map<string, DatabaseBackup>();
const checkpoints = new Map<string, Checkpoint[]>();
const restored = new Map<string, { source: string; target: string; dataMatched: boolean; at: number }>();

export function archiveDatabase(cluster: string, location: ArchiveLocation): void {
  const old = archives.get(cluster);
  if (old && (old.bucket !== location.bucket || old.prefix !== location.prefix)) latest.delete(cluster);
  archives.set(cluster, location);
}
export function stopArchiving(cluster: string): void { archives.delete(cluster); }
export function databaseBackups(): DatabaseBackup[] { return [...bases.values()]; }
export function databaseRestores() { return [...restored.values()]; }
async function fingerprint(cluster: string): Promise<string> {
  const tables = await inspectDatabase<{ schema: string; name: string }>(cluster, "SELECT schemaname AS schema, tablename AS name FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2");
  const contents: unknown[] = [];
  const quote = (s: string) => '"' + s.replace(/"/g, '""') + '"';
  for (const t of tables.rows) {
    const rows = await inspectDatabase(cluster, `SELECT * FROM ${quote(t.schema)}.${quote(t.name)}`);
    contents.push([t.schema, t.name, rows.rows.map((r) => JSON.stringify(r)).sort()]);
  }
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(contents)));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function backupID(at: number): string { return new Date(at).toISOString().replace(/[-:]/g, '').slice(0, 15); }

/** Replaces a stored plain tar with its gzip copy, unless the object changed meanwhile. */
async function compressStored(bucket: string, key: string, tar: Blob): Promise<void> {
  try {
    const gz = await gzip(new Uint8Array(await tar.arrayBuffer()));
    if (s3store.get(bucket, key)?.data === tar) s3store.putBinary(bucket, key, gz, 'application/gzip');
  } catch { /* the tar stays: restores read either form */ }
}

export async function takeDatabaseBackup(cluster: string, location: ArchiveLocation, id = backupID(Date.now())): Promise<DatabaseBackup> {
  if (!s3store.hasBucket(location.bucket)) throw new Error('The specified bucket does not exist');
  if (await databaseTransactionOpen(cluster)) throw new Error('database has an open transaction');
  // The data directory as it is: compressing 37 MB (and decompressing it again for the
  // archive baseline) under the state barrier took ten minutes in the course walk, and every
  // database write and checkpoint waited behind it. The object is compressed afterwards,
  // outside the barrier, and gunzip reads either form.
  const raw = await dumpDatabaseTar(cluster);
  const data = new Blob([raw as Uint8Array<ArrayBuffer>], { type: 'application/x-tar' });
  const at = Date.now();
  const key = `${location.prefix}/base/${id}/data.tar.gz`;
  s3store.putBinary(location.bucket, key, data, 'application/x-tar');
  void compressStored(location.bucket, key, data);
  // Barman BackupInfo's backup.info is key=value, not a JSON status document.
  s3store.put(location.bucket, `${location.prefix}/base/${id}/backup.info`, `backup_id=${id}\nstatus=DONE\nbegin_time=${new Date(at).toISOString()}\nend_time=${new Date(at).toISOString()}\n`);
  const backup = { ...location, cluster, id, at, key, fingerprint: await fingerprint(cluster) };
  bases.set(`${cluster}/${id}`, backup);
  latest.set(cluster, { key, bucket: location.bucket, data: raw });
  archives.set(cluster, location);
  await checkpoint(cluster, at, { data: raw, fingerprint: backup.fingerprint });
  return backup;
}

/** Counters of the archive's work, for diagnosing a slow terminal (tests read them). */
export const archiveStats = { checkpoints: 0, materialized: 0, full: 0, ms: 0, bytes: 0, dumpMs: 0, deltaMs: 0, fingerprintMs: 0, stage: '' };
async function checkpoint(cluster: string, at: number, seed?: { data: Uint8Array; fingerprint: string }): Promise<void> {
  const started = Date.now();
  try { await writeCheckpoint(cluster, at, seed); } finally { archiveStats.ms += Date.now() - started; }
}
async function writeCheckpoint(cluster: string, at: number, seed?: { data: Uint8Array; fingerprint: string }): Promise<void> {
  const location = archives.get(cluster);
  if (!location || !s3store.hasBucket(location.bucket)) return;
  const items = checkpoints.get(cluster) ?? [];
  // Barman cloud WAL archive: <server>/wals/<first 16 hex>/<24 hex>.gz.
  const sequence = (segments.get(cluster) ?? 0) + 1;
  segments.set(cluster, sequence);
  const segment = `0000000100000000${sequence.toString(16).toUpperCase().padStart(8, '0')}`;
  const key = `${location.prefix}/wals/${segment.slice(0, 16)}/${segment}.gz`;
  let prior = latest.get(cluster);
  if (!prior && items.length) {
    const previous = items.at(-1)!;
    if (previous.bucket === location.bucket && previous.key.startsWith(`${location.prefix}/wals/`)) { archiveStats.materialized++; prior = { key: previous.key, bucket: previous.bucket, data: await materialize(cluster, previous.key, previous.bucket) }; }
  }
  // A segment is stored as a delta to the previous one, so reading it back
  // replays its whole chain. Every MAX_CHAIN segments the archive stores the
  // full database instead, which keeps a restore (and the first write after
  // the baseline was lost) bounded however long the load ran.
  if (prior && chainDepth(cluster, prior.key, prior.bucket) >= MAX_CHAIN) prior = undefined;
  let t = Date.now();
  const current = seed?.data ?? await dumpDatabaseTar(cluster);
  archiveStats.dumpMs += Date.now() - t; archiveStats.bytes = current.length;
  archiveStats.checkpoints++;
  if (!prior) archiveStats.full++;
  t = Date.now();
  const payload = prior ? await encodeDelta(prior.data, current) : await gzip(current);
  archiveStats.deltaMs += Date.now() - t;
  t = Date.now();
  const print = seed?.fingerprint ?? await fingerprint(cluster);
  archiveStats.fingerprintMs += Date.now() - t;
  s3store.putBinary(location.bucket, key, payload, 'application/gzip');
  items.push({ at, key, bucket: location.bucket, fingerprint: print, ...(prior ? { parent: { key: prior.key, bucket: prior.bucket } } : {}) });
  latest.set(cluster, { key, bucket: location.bucket, data: current });
  checkpoints.set(cluster, items);
}
observeDatabaseWrites(checkpoint);

const MAX_CHAIN = 32;
/** How many deltas lie between this archived object and a full copy of the database. */
function chainDepth(cluster: string, key: string, bucket: string): number {
  const index = new Map((checkpoints.get(cluster) ?? []).map((c) => [`${c.bucket}/${c.key}`, c]));
  let depth = 0;
  for (let c = index.get(`${bucket}/${key}`); c?.parent && depth <= MAX_CHAIN; c = index.get(`${c.parent.bucket}/${c.parent.key}`)) depth++;
  return depth;
}
/** The delta-chain depths of a cluster's archived WAL segments, oldest first (tests). */
export function walChainDepths(cluster: string): number[] {
  return (checkpoints.get(cluster) ?? []).filter((c) => c.key.includes('/wals/')).map((c) => chainDepth(cluster, c.key, c.bucket));
}
/** Whether the last archived content is kept in memory, so the next segment needs no replay (tests). */
export function hasArchiveBaseline(cluster: string): boolean { return latest.has(cluster); }
/** The time of the last WAL segment (or base backup) of `cluster` in the bucket of `backupID`: the latest moment recovery can reach. */
export function latestRecoverable(cluster: string, backupID?: string): number | undefined {
  const base = databaseBackups().find((b) => b.cluster === cluster && (!backupID || b.id === backupID));
  if (!base) return undefined;
  const wals = (checkpoints.get(cluster) ?? []).filter((c) => c.at >= base.at && c.bucket === base.bucket && c.key.startsWith(`${base.prefix}/wals/`));
  return Math.max(base.at, ...wals.map((c) => c.at));
}

async function materialize(cluster: string, key: string, bucket: string): Promise<Uint8Array> {
  // The newest segment is kept in memory as the archive's baseline: a restore to the end of
  // the archive (a RestoreJob without recoveryTime, the most common one) needs no replay. In the
  // course walk replaying from the compressed base under load took more than ten minutes while
  // the backups reconcile held the state barrier.
  const newest = latest.get(cluster);
  if (newest && newest.key === key && newest.bucket === bucket) return newest.data;
  const index = new Map((checkpoints.get(cluster) ?? []).map((c) => [`${c.bucket}/${c.key}`, c]));
  const deltas: Blob[] = [];
  const visited = new Set<string>();
  for (;;) {
    const id = `${bucket}/${key}`;
    if (visited.has(id)) throw new Error('cyclic database archive chain');
    visited.add(id);
    const object = s3store.get(bucket, key);
    if (!object?.data) throw new Error('backup data not found in object store');
    const checkpoint = index.get(id);
    if (!checkpoint?.parent) {
      let data = await gunzip(object.data);
      for (const delta of deltas.reverse()) data = await applyDelta(data, delta);
      return data;
    }
    deltas.push(object.data);
    key = checkpoint.parent.key; bucket = checkpoint.parent.bucket;
  }
}

export async function recoverDatabase(source: string, target: string, options: { backupID?: string; targetTime?: string; location?: ArchiveLocation } = {}): Promise<DatabaseBackup> {
  const time = options.targetTime ? Date.parse(options.targetTime) : undefined;
  if (time !== undefined && !Number.isFinite(time)) throw new Error('invalid recovery target time');
  const selected = databaseBackups().filter((b) => b.cluster === source && (!options.location || b.bucket === options.location.bucket && b.prefix === options.location.prefix) && (!options.backupID || b.id === options.backupID) && (time === undefined || b.at <= time)).sort((a, b) => b.at - a.at)[0];
  if (!selected) throw new Error('no target backup found');
  // A base backup restore is intentionally fixed at that backup. PITR chooses
  // the last committed physical checkpoint at or before the requested time.
  const wal = time === undefined ? undefined : (checkpoints.get(source) ?? []).filter((c) => c.at >= selected.at && c.at <= time && c.bucket === selected.bucket && c.key.startsWith(`${selected.prefix}/wals/`)).at(-1);
  const object = s3store.get(wal?.bucket ?? selected.bucket, wal?.key ?? selected.key);
  if (!object?.data) throw new Error('backup data not found in object store');
  const stage = (what: string) => { archiveStats.stage = `${new Date().toISOString().slice(11, 19)} recover ${target}: ${what}`; };
  stage(wal ? 'replaying the archive' : 'loading the base backup');
  // PGlite loads the tar as it is; compressing 30 MB here held the barrier for minutes under load.
  await restoreDatabase(target, wal ? new Blob([await materialize(source, wal.key, wal.bucket) as Uint8Array<ArrayBuffer>], { type: 'application/x-tar' }) : object.data);
  stage('reading the restored database');
  const dataMatched = await fingerprint(target) === (wal?.fingerprint ?? selected.fingerprint);
  stage('done');
  restored.set(target, { source, target, dataMatched, at: time ?? selected.at });
  if (!dataMatched) throw new Error('restored database contents do not match the archived checkpoint');
  return selected;
}

export function expireDatabaseBackups(cluster: string, days: number, at = Date.now()): void {
  if (!Number.isFinite(days) || days <= 0) return;
  const list = databaseBackups().filter((b) => b.cluster === cluster).sort((a, b) => b.at - a.at);
  // Barman recovery window: retain the base immediately before the cutoff
  // as well as every newer base, so the whole retained window is recoverable.
  const boundary = list.find((b) => b.at < at - days * 86400000);
  for (const b of boundary ? list.filter((b) => b.at < boundary.at) : []) {
    for (const o of s3store.list(b.bucket, `${b.prefix}/base/${b.id}/`)) s3store.delete(b.bucket, o.key);
    bases.delete(`${cluster}/${b.id}`);
  }
  const oldest = databaseBackups().filter((b) => b.cluster === cluster).sort((a, b) => a.at - b.at)[0];
  const location = archives.get(cluster);
  if (oldest && location) {
    const keep = (checkpoints.get(cluster) ?? []).filter((c) => {
      if (c.at >= oldest.at) return true;
      s3store.delete(c.bucket, c.key); return false;
    });
    checkpoints.set(cluster, keep);
  }
}

registerState('backup-data', {
  async save() { return { segments: [...segments], archives: [...archives], bases: [...bases], checkpoints: [...checkpoints], restored: [...restored] }; },
  async load(data) {
    const d = data as { segments: [string, number][]; archives: [string, ArchiveLocation][]; bases: [string, DatabaseBackup][]; checkpoints: [string, Checkpoint[]][]; restored: [string, ReturnType<typeof databaseRestores>[number]][] };
    archives.clear(); bases.clear(); checkpoints.clear(); restored.clear(); segments.clear(); latest.clear();
    for (const [k, v] of d.segments ?? []) segments.set(k, v);
    for (const [k, v] of d.archives) archives.set(k, v);
    for (const [k, v] of d.bases) bases.set(k, v);
    for (const [k, v] of d.checkpoints) checkpoints.set(k, v);
    for (const [k, v] of d.restored) restored.set(k, v);
  },
});
