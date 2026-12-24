import { registerEmulator, registerFacts, registerState } from '../ext';
import type { Obj } from '../client';

export interface LogLine { ns: string; pod: string; container: string; line: string; at: string }
const buffers = new Map<string, LogLine[]>();
const opened: { ns: string; app?: string; query: string; who: string; at: number; pods?: string[]; lines?: string[] }[] = [];
const subscribers = new Set<(line: LogLine) => void>();
// A database under the load of many clients logs a statement per client (obs/load.ts): the lines of the
// statements that waited for a lock must outlive the load that runs on after it.
const LIMIT = 4096;
const CHAR_BUDGET = 4 * 1024 * 1024;
let characters = 0, sinceCount = 0;
const size = (l: LogLine) => l.line.length + l.pod.length + l.container.length + l.ns.length + l.at.length;
/** Keeps the logs within the budget; `added` counts one new line without walking every buffer (a full count every 200 lines). */
function trimBudget(added?: number): void {
  if (added === undefined || ++sinceCount >= 200) { characters = [...buffers.values()].reduce((n, rows) => n + rows.reduce((s, l) => s + size(l), 0), 0); sinceCount = 0; }
  else characters += added;
  while (characters > CHAR_BUDGET && buffers.size) {
    const key = buffers.keys().next().value!, rows = buffers.get(key)!;
    for (const l of rows) characters -= size(l);
    buffers.delete(key);
  }
}
export function appendLog(ns: string, pod: string, container: string, line: string, at = new Date().toISOString()): void {
  const key = `${ns}/${pod}`;
  const rows = buffers.get(key) ?? [];
  rows.push({ ns, pod, container, line: line.slice(0, 4096), at });
  if (rows.length > LIMIT) rows.splice(0, rows.length - LIMIT);
  buffers.set(key, rows);
  if (buffers.size > 128) buffers.delete(buffers.keys().next().value!);
  trimBudget(size(rows[rows.length - 1]));
  for (const sub of subscribers) {
    try { sub(rows[rows.length - 1]); } catch { subscribers.delete(sub); }
  }
}
export function readLogs(ns: string, pod?: string, container?: string): LogLine[] {
  return [...buffers.values()].flat().filter((l) => l.ns === ns && (!pod || l.pod === pod) && (!container || l.container === container)).sort((a, b) => a.at.localeCompare(b.at));
}
export function subscribeLogs(fn: (line: LogLine) => void): () => void { subscribers.add(fn); return () => subscribers.delete(fn); }
/**
 * A log query the console sent, with the pods it was narrowed to and the last
 * lines it returned (clipped), so that a lab can judge what the learner saw
 * rather than the words of the filter (review round 24.12.2026: a filter that
 * found nothing counted, and picking the database pod did not).
 */
export function recordLogView(ns: string, app: string | undefined, query: string, who: string, seen?: { pods?: string[]; lines?: string[] }): void {
  opened.push({ ns, app, query, who, at: Date.now(), ...(seen?.pods?.length ? { pods: seen.pods } : {}), ...(seen ? { lines: (seen.lines ?? []).slice(-50).map((l) => l.slice(0, 600)) } : {}) });
  if (opened.length > 256) opened.shift();
}
export function logFacts() { return opened.map((x) => ({ ...x })); }
export function podApp(pod: Obj): string {
  return pod.metadata.labels?.['app.kubernetes.io/instance'] ?? pod.metadata.labels?.['cnpg.io/cluster'] ?? pod.metadata.name.replace(/-[a-z0-9]+-[a-z0-9]+$/, '').replace(/-\d+$/, '');
}

/** Envelopes verified against the pinned sources (see each branch). */
export function applicationLog(kind: string, pod: string, message: string, now = new Date(), pid = 28): string {
  const iso = now.toISOString(), date = iso.slice(0, 10), time = iso.slice(11, 23);
  // golden screenshots/09-logs.png: CNPG JSON envelope and PostgreSQL record.
  if (kind === 'postgres') return JSON.stringify({ level: 'info', ts: iso, logger: 'postgres', msg: 'record', logging_pod: pod, record: { log_time: `${date} ${time} UTC`, process_id: String(pid), error_severity: message.startsWith('FATAL') ? 'FATAL' : message.startsWith('ERROR') ? 'ERROR' : 'LOG', message: message.replace(/^(?:FATAL|ERROR):\s*/, '') } });
  // redis 8.4.0 src/server.c serverLogRaw, also golden 09-logs.png sentinel.
  if (kind === 'redis' || kind === 'sentinel') {
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getUTCMonth()];
    return `1:${kind === 'sentinel' ? 'X' : 'M'} ${date.slice(8)} ${month} ${date.slice(0, 4)} ${time} * ${message}`;
  }
  // Strimzi 1.3.1 cluster-operator/src/main/resources/default-logging/KafkaCluster.properties,
  // pinned by Cozystack kafka-operator; Kafka 4.3.1 KafkaRaftServer.scala:97.
  if (kind === 'kafka') return `${date} ${time.slice(0, 8)} INFO  [main] KafkaRaftServer:97 - [KafkaRaftServer nodeId=0] ${message}`;
  // RabbitMQ 4.2.4 deps/rabbitmq_prelaunch/src/rabbit_logger_text_fmt.erl format_prefix.
  if (kind === 'rabbitmq') return `${date} ${time}000+00:00 [info] <0.1.0> ${message}`;
  // MariaDB 11.8.5 sql/log.cc print_buffer_to_file: %d-%02d-%02d %2d:%02d:%02d %lu [%s].
  if (kind === 'mariadb') return `${date} ${String(now.getUTCHours()).padStart(2, ' ')}${time.slice(2, 8)} 0 [Note] ${message}`;
  // ClickHouse v25.8.32.4-lts src/Loggers/OwnPatternFormatter.cpp formatExtended.
  if (kind === 'clickhouse') return `${date.replaceAll('-', '.')} ${time}000 [ 1 ] {} <Information> Application: ${message}`;
  // SeaweedFS 4.48 weed/glog/glog.go formatHeader; weed/command/filer.go:448.
  if (kind === 'seaweedfs') return `I${date.slice(5).replace('-', '')} ${time}000 filer.go:448 ${message}`;
  return message;
}
/** A PostgreSQL record with the fields CNPG copies from the csvlog row (detail, query) besides the message. */
export function emitPostgresRecord(ns: string, pod: string, at: Date, pid: number, fields: { message: string; detail?: string; query?: string }): void {
  const env = JSON.parse(applicationLog('postgres', pod, fields.message, at, pid));
  if (fields.detail) env.record.detail = fields.detail;
  if (fields.query) env.record.query = fields.query;
  appendLog(ns, pod, 'postgres', JSON.stringify(env), at.toISOString());
}
/** Activity records for clients/operators; call when the corresponding operation
 * happens, rather than emitting fake connection activity from an idle server.
 * Kafka, ClickHouse and SeaweedFS activity records use verbose logging levels. */
export function emitActivity(ns: string, pod: string, container: string, kind: string, details: { query?: string; path?: string; offset?: number; at?: Date; /** The PostgreSQL backend that ran the query (process_id). */ pid?: number } = {}): void {
  const now = details.at ?? new Date();
  let line: string;
  // PostgreSQL 17 src/backend/tcop/postgres.c exec_simple_query log_statement.
  if (kind === 'postgres') line = applicationLog(kind, pod, `statement: ${details.query ?? 'SELECT 1'}`, now, details.pid);
  // Redis 8.4.0 src/rdb.c backgroundSaveDoneHandlerDisk.
  else if (kind === 'redis') line = applicationLog(kind, pod, 'Background saving terminated with success', now);
  // golden screenshots/09-logs.png; redis sentinel.c sentinelFlushConfig.
  else if (kind === 'sentinel') line = applicationLog(kind, pod, 'Sentinel new configuration saved on disk', now);
  // Kafka 4.3.1 storage/.../UnifiedLog.java flush (DEBUG).
  else if (kind === 'kafka') line = applicationLog(kind, pod, `Flushing log up to offset ${details.offset ?? 1} (exclusive) with recovery point ${details.offset ?? 1}, last flushed: ${now.getTime() - 1000},  current time: ${now.getTime()}, unflushed: 1`, now).replace('INFO  [main] KafkaRaftServer:97 - [KafkaRaftServer nodeId=0]', 'DEBUG [kafka-scheduler-0] UnifiedLog:2262 -');
  // RabbitMQ 4.2.4 deps/rabbit/src/rabbit_reader.erl start_connection.
  else if (kind === 'rabbitmq') line = applicationLog(kind, pod, 'accepting AMQP connection 10.0.0.1:45000 -> 10.244.0.2:5672', now);
  // MariaDB 11.8.5 storage/innobase/buf/buf0dump.cc buf_dump.
  else if (kind === 'mariadb') line = applicationLog(kind, pod, 'InnoDB: Dumping buffer pool(s) to /var/lib/mysql/ib_buffer_pool', now);
  // ClickHouse v25.8.32.4-lts src/Interpreters/executeQuery.cpp internal query trace.
  else if (kind === 'clickhouse') line = applicationLog(kind, pod, `(internal) ${details.query ?? 'SELECT 1'} (stage: Complete)`, now).replace('<Information> Application:', '<Debug> executeQuery:');
  // SeaweedFS 4.48 weed/filer/filer.go:344 CreateEntry, V(4).
  else if (kind === 'seaweedfs') line = applicationLog(kind, pod, `CreateEntry ${details.path ?? '/buckets/artifacts/object'}: created`, now).replace('filer.go:448', 'filer.go:344');
  else return;
  appendLog(ns, pod, container, line, now.toISOString());
}
const startup: Record<string, string> = {
  postgres: 'database system is ready to accept connections', redis: 'Ready to accept connections', sentinel: 'Sentinel ID is 0000000000000000000000000000000000000001',
  kafka: 'Kafka Server started', rabbitmq: 'Server startup complete', mariadb: 'ready for connections.', clickhouse: 'Ready for connections.', seaweedfs: 'Start Seaweed Filer',
};
export function emitFailure(ns: string, pod: string, kind: string, reason: 'disk' | 'password' | 'quota' | 'bucket', user = 'app'): void {
  // PostgreSQL backend/libpq/auth.c and storage/file/fd.c; Kubernetes ResourceQuota admission; AWS S3 client connection failure.
  const messages = { disk: 'ERROR: could not write to file: No space left on device', password: `FATAL: password authentication failed for user "${user}"`, quota: 'exceeded quota: tenant-quota', bucket: 'Could not connect to the endpoint URL' };
  appendLog(ns, pod, kind, applicationLog(kind, pod, messages[reason]));
}
registerState('logs', {
  async save() { return { buffers: [...buffers], opened }; },
  async load(data) { const d = (data ?? {}) as { buffers: [string, LogLine[]][]; opened: typeof opened }; buffers.clear(); for (const [k, v] of d.buffers ?? []) buffers.set(k, v.slice(-LIMIT)); opened.splice(0, opened.length, ...(d.opened ?? []).slice(-256)); trimBudget(); },
});
registerFacts('logs', async () => ({ logs: logFacts() }));
registerEmulator('logs', ({ client, stepMs, log }) => {
  const seen = new Map<string, number>();
  const seenEvents = new Set<string>();
  let busy = false;
  const tick = async () => {
    if (busy) return; busy = true;
    try {
      const pods: Obj[] = (await client.get('/api/v1/pods')).items ?? [];
      const alive = new Set(pods.map((p) => `${p.metadata.namespace}/${p.metadata.name}`));
      // Bound retained logs without deleting routes' synthetic ingress buffers.
      for (const k of buffers.keys()) if (!alive.has(k) && !k.includes('/ingress-nginx') && buffers.size > 1000) buffers.delete(k);
      for (const p of pods) {
        if (p.status?.phase !== 'Running') continue;
        for (const c of p.spec?.containers ?? []) {
          const image = `${c.image} ${c.name}`.toLowerCase();
          const kind = c.name.includes('sentinel') ? 'sentinel' : Object.keys(startup).find((k) => image.includes(k));
          if (!kind) continue;
          const key = `${p.metadata.uid}/${c.name}`;
          if (!seen.has(key)) {
            seen.set(key, Date.now());
            if (kind === 'postgres') appendLog(p.metadata.namespace, p.metadata.name, c.name, JSON.stringify({ level: 'info', ts: new Date().toISOString(), logger: 'instance-manager', msg: 'Starting CloudNativePG Instance Manager', logging_pod: p.metadata.name }));
            appendLog(p.metadata.namespace, p.metadata.name, c.name, applicationLog(kind, p.metadata.name, startup[kind]));
          } else if (Date.now() - seen.get(key)! > (kind === 'postgres' ? 300_000 : 60_000) && ['postgres', 'redis', 'sentinel'].includes(kind)) {
            // PostgreSQL's checkpoint_timeout is 5 min by default, and the checkpointer has a pid of its own
            // (personas C1 round 2: a checkpoint every 30 s, with the pid of the client backends).
            // Golden 09-logs.png checkpoint and sentinel configuration messages;
            // Redis 8.4.0 src/rdb.c backgroundSaveDoneHandlerDisk.
            const message = kind === 'postgres' ? 'checkpoint starting: time' : kind === 'sentinel' ? 'Sentinel new configuration saved on disk' : 'Background saving terminated with success';
            appendLog(p.metadata.namespace, p.metadata.name, c.name, applicationLog(kind, p.metadata.name, message, new Date(), kind === 'postgres' ? 24 : 28));
            seen.set(key, Date.now());
          }
        }
      }
      // The event text is the actual quota admission / COSI controller message
      // (goldens 08-quota.txt and 06-bucket.txt), never a guessed quota value.
      const events = (await client.get('/api/v1/events')).items ?? [];
      for (const event of events) {
        if (!/exceeded quota|bucketclasses.*not found|bucket.*unreachable/i.test(event.message ?? '')) continue;
        const key = `${event.metadata.uid}/${event.count ?? 1}`;
        if (seenEvents.has(key)) continue;
        seenEvents.add(key);
        const ns = event.metadata.namespace, owner = event.involvedObject?.name ?? 'controller';
        const target = pods.find((p) => p.metadata.namespace === ns && (p.metadata.name === owner || podApp(p) === owner));
        appendLog(ns, target?.metadata.name ?? owner, target?.spec?.containers?.[0]?.name ?? 'controller', event.message);
      }
      if (seenEvents.size > 2048) seenEvents.clear();
    } catch (e) { log(`logs: ${e}`); } finally { busy = false; }
  };
  const timer = setInterval(() => void tick(), stepMs ?? 5000); void tick();
  return { name: 'logs', stop() { clearInterval(timer); } };
});
