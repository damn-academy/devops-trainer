// Terminal commands of the CloudNativePG module: psql (on the cluster's
// PGlite), cnpg (the kubectl-cnpg plugin: status, promote, backup) and mc
// (the MinIO client, to look into the backup bucket).

import { formatResult } from '../../cozystack-kw/psql';
import { apiPath, type Obj } from '../../cozystack-kw/client';
import type { CmdIO, Command, Lab } from '../types';
import { ConnError, parseConnInfo, reach, readOnlyTarget, resolveHost, type ConnInfo } from './connect';
import { lsnText, type Result } from './db';
import { CNPG, OPERATOR_VERSION, walName, type Operator } from './operator';
import { MINIO, type ObjectStore } from './objectstore';

const META: Record<string, string> = {
  '\\dt': `SELECT n.nspname AS "Schema", c.relname AS "Name", 'table' AS "Type", pg_get_userbyid(c.relowner) AS "Owner" FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2`,
  '\\l': `SELECT datname AS "Name", pg_get_userbyid(datdba) AS "Owner", pg_encoding_to_char(encoding) AS "Encoding" FROM pg_database WHERE datname NOT LIKE 'template%' ORDER BY 1`,
  '\\du': `SELECT rolname AS "Role name", CASE WHEN rolsuper THEN 'Superuser' ELSE '' END AS "Attributes" FROM pg_roles WHERE rolname !~ '^pg_' ORDER BY 1`,
};

function show(results: Result[], tuplesOnly: boolean): string {
  return results.map((r) => {
    if (tuplesOnly && r.fields.length) return r.rows.map((row) => ' ' + r.fields.map((f) => String(row[f.name] ?? '')).join(' | ')).join('\n') + '\n';
    return formatResult(r.fields, r.rows, r.command, r.affectedRows);
  }).join('');
}

/** psql [conninfo | dbname] [-h host] [-p port] [-U user] [-d dbname] [-c sql]... [-t]; SQL also from stdin. */
export function psqlCommand(op: Operator): Command {
  return async (args, io, lab) => {
    const c: ConnInfo = {};
    const sqls: string[] = [];
    let tuples = false;
    const pos: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      const val = () => args[++i] ?? '';
      if (a === '-h' || a === '--host') c.host = val();
      else if (a.startsWith('--host=')) c.host = a.slice(7);
      else if (a === '-p' || a === '--port') c.port = Number(val());
      else if (a === '-U' || a === '--username') c.user = val();
      else if (a.startsWith('--username=')) c.user = a.slice(11);
      else if (a === '-d' || a === '--dbname') pos.unshift(val());
      else if (a.startsWith('--dbname=')) pos.unshift(a.slice(9));
      else if (a === '-c' || a === '--command') sqls.push(val());
      else if (a.startsWith('--command=')) sqls.push(a.slice(10));
      else if (a === '-t' || a === '--tuples-only' || a === '-At' || a === '-tA') tuples = true;
      else if (a === '-A' || a === '-q' || a === '-X' || a === '-w' || a === '-W') continue;
      else if (a === '--help') {
        io.out('psql is the PostgreSQL interactive terminal.\n\nUsage:\n  psql [OPTION]... [DBNAME [USERNAME]]\n\n  -c, --command=COMMAND    run only single command (SQL or internal) and exit\n  -d, --dbname=DBNAME      database name to connect to\n  -h, --host=HOSTNAME      database server host\n  -p, --port=PORT          database server port\n  -U, --username=USERNAME  database user name\n  -t, --tuples-only        print rows only\n\nConnection strings work too: psql postgresql://app:PASSWORD@orders-db-rw.duckeats:5432/app\n');
        return 0;
      } else if (a.startsWith('-')) {
        io.err(`psql: error: unknown option "${a}"\n`);
        return 1;
      } else pos.push(a);
    }
    if (pos[0]) {
      const ci = parseConnInfo(pos[0]);
      if (ci) {
        Object.assign(c, Object.fromEntries(Object.entries(ci).filter(([k, v]) => v !== undefined && (c as Record<string, unknown>)[k] === undefined)));
        pos.shift();
      }
    }
    c.dbname ??= pos[0] ?? c.user ?? 'app';
    if (pos[1]) c.user ??= pos[1];
    c.user ??= 'app';
    if (!c.host) {
      io.err('psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n');
      return 2;
    }
    const t = resolveHost(op, c.host);
    if (!t) {
      io.err(`psql: error: could not translate host name "${c.host}" to address: Name or service not known\n`);
      return 2;
    }
    const pod = t.kind === 'pod' ? c.host.split('.')[0] : undefined;
    try {
      await reach(lab, t, c, pod);
    } catch (e) {
      io.err(`psql: error: ${e instanceof ConnError ? e.message : String(e)}\n`);
      return 2;
    }
    const db = t.st.db!;
    const ro = readOnlyTarget(t, pod);
    const run = async (sql: string): Promise<boolean> => {
      const cmd = sql.trim().split(/\s+/)[0];
      if (cmd.startsWith('\\')) {
        if (cmd === '\\conninfo') io.out(`You are connected to database "${c.dbname}" as user "${c.user}" on host "${c.host}" at port "${c.port ?? 5432}".\n`);
        else if (META[cmd]) {
          const [r] = await db.exec(META[cmd], { readOnlyTx: true });
          io.out(cmd === '\\dt' && !r.rows.length ? 'Did not find any relations.\n' : formatResult(r.fields, r.rows));
        } else if (cmd !== '\\q') io.err(`invalid command ${cmd}\nTry \\? for help.\n`);
        return true;
      }
      try {
        io.out(show(await db.exec(sql, { readOnlyTx: ro }), tuples));
        return true;
      } catch (e) {
        io.err(`ERROR:  ${(e as Error).message}\n`);
        return false;
      }
    };
    if (sqls.length) {
      for (const s of sqls) if (!(await run(s))) return 1;
      return 0;
    }
    if (io.stdin === undefined || io.stdin === '') {
      io.out(`psql (18.1)\nYou are connected to database "${c.dbname}" as user "${c.user}" on host "${c.host}" at port "${c.port ?? 5432}".\n`);
      io.err('This terminal runs psql without an interactive session: give the SQL with -c "...", or pipe it in, for example\n  echo "SELECT now();" | psql ...\n');
      return 0;
    }
    let buf = '';
    let rc = 0;
    for (const line of io.stdin.split('\n')) {
      if (!buf && line.trim().startsWith('\\')) {
        if (line.trim() === '\\q') break;
        await run(line);
        continue;
      }
      buf += (buf ? '\n' : '') + line;
      if (/;\s*$/.test(buf)) {
        if (!(await run(buf))) rc = 3;
        buf = '';
      }
    }
    if (buf.trim() && !(await run(buf))) rc = 3;
    return rc;
  };
}

function flags(args: string[]): { pos: string[]; ns?: string; opts: Record<string, string> } {
  const pos: string[] = [];
  const opts: Record<string, string> = {};
  let ns: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n' || a === '--namespace') ns = args[++i];
    else if (a.startsWith('--namespace=')) ns = a.slice(12);
    else if (a.startsWith('--') && a.includes('=')) opts[a.slice(2, a.indexOf('='))] = a.slice(a.indexOf('=') + 1);
    else if (a.startsWith('--')) opts[a.slice(2)] = args[i + 1] && !args[i + 1].startsWith('-') ? args[++i] : 'true';
    else pos.push(a);
  }
  return { pos, ns, opts };
}

async function findCluster(lab: Lab, name: string | undefined, ns: string | undefined, io: CmdIO): Promise<Obj | undefined> {
  if (!name) {
    io.err('Error: accepts 1 arg(s), received 0\n');
    return undefined;
  }
  if (ns) {
    const c = await lab.kube.getOr(apiPath(CNPG, 'clusters', ns, name));
    if (!c) io.err(`Error: while trying to get cluster: clusters.postgresql.cnpg.io "${name}" not found\n`);
    return c;
  }
  const all = ((await lab.kube.get(`/apis/${CNPG}/clusters`)).items ?? []) as Obj[];
  const found = all.filter((c) => c.metadata.name === name);
  const c = found.find((x) => x.metadata.namespace === 'default') ?? found[0];
  if (!c) io.err(`Error: while trying to get cluster: clusters.postgresql.cnpg.io "${name}" not found\n`);
  return c;
}

const ago = (iso?: string) => {
  if (!iso) return '';
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  return s < 120 ? `${s}s` : s < 7200 ? `${Math.round(s / 60)}m` : `${Math.round(s / 3600)}h`;
};
const utc = (iso?: string) => (iso ? new Date(iso).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' +0000 UTC') : '-');

function table(rows: string[][]): string {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => (r[i] ?? '').length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join('  ').trimEnd()).join('\n') + '\n';
}

async function status(op: Operator, lab: Lab, c: Obj, io: CmdIO) {
  const ns = c.metadata.namespace;
  const name = c.metadata.name;
  const st = op.clusters.get(`${ns}/${name}`);
  const s = c.status ?? {};
  const lsn = lsnText(st?.db?.lsn ?? 0);
  const tl = s.timelineID ?? st?.timeline ?? 1;
  const out: string[] = [];
  out.push('Cluster Summary');
  out.push(table([
    ['Name', `${ns}/${name}`],
    ['System ID:', st?.systemID ?? '-'],
    ['PostgreSQL Image:', s.image ?? c.spec?.imageName ?? '-'],
    ['Primary instance:', s.currentPrimary ?? '-'],
    ['Primary promotion time:', s.currentPrimaryTimestamp ? `${utc(s.currentPrimaryTimestamp)} (${ago(s.currentPrimaryTimestamp)})` : '-'],
    ['Status:', `${s.phase ?? '-'}${s.phaseReason ? ` ${s.phaseReason}` : ''}`],
    ['Instances:', String(c.spec?.instances ?? 1)],
    ['Ready instances:', String(s.readyInstances ?? 0)],
    ['Current Write LSN:', `${lsn} (Timeline: ${tl} - WAL File: ${walName(tl, st?.archive.seg ?? 1)})`],
  ]).trimEnd());
  out.push('');
  out.push('Continuous Backup status');
  if (!c.spec?.backup?.barmanObjectStore) out.push('Not configured');
  else {
    const arch = (s.conditions ?? []).find((x: Obj) => x.type === 'ContinuousArchiving');
    out.push(table([
      ['First Point of Recoverability:', s.firstRecoverabilityPoint ? utc(s.firstRecoverabilityPoint) : 'Not Available'],
      ['Last Successful Backup:', s.lastSuccessfulBackup ? utc(s.lastSuccessfulBackup) : 'Not Available'],
      ['Working WAL archiving:', arch?.status === 'True' ? 'OK' : arch ? `Failing: ${arch.message}` : 'Starting Up'],
      ['WALs waiting to be archived:', String(st?.db?.pending.length ? 1 : 0)],
      ['Last Archived WAL:', s.lastArchivedWAL ? `${s.lastArchivedWAL}   @   ${s.lastArchivedWALTime}` : '-'],
      ['Last Failed WAL:', s.lastFailedWAL ?? '-'],
    ]).trimEnd());
  }
  const pods = ((await lab.kube.get(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(`cnpg.io/cluster=${name},cnpg.io/podRole=instance`)}`)).items ?? []) as Obj[];
  const failed = new Set(lab.nodes.failed());
  const okPod = (p: Obj) => p.status?.phase === 'Running' && !failed.has(p.spec?.nodeName) && (p.status?.conditions ?? []).some((x: Obj) => x.type === 'Ready' && x.status === 'True');
  const replicas = pods.filter((p) => p.metadata.labels?.['cnpg.io/instanceRole'] !== 'primary');
  out.push('');
  out.push('Streaming Replication status');
  const streaming = replicas.filter(okPod);
  if (!streaming.length) out.push('Not available yet');
  else out.push(table([['Name', 'Sent LSN', 'Write LSN', 'Flush LSN', 'Replay LSN', 'Write Lag', 'Flush Lag', 'Replay Lag', 'State', 'Sync State', 'Sync Priority'], ...streaming.map((p) => [p.metadata.name, lsn, lsn, lsn, lsn, '00:00:00', '00:00:00', '00:00:00', 'streaming', 'async', '0'])]).trimEnd());
  out.push('');
  out.push('Instances status');
  out.push(table([['Name', 'Current LSN', 'Replication role', 'Status', 'QoS', 'Manager Version', 'Node'], ...pods.sort((a, b) => a.metadata.name.localeCompare(b.metadata.name)).map((p) => [
    p.metadata.name, okPod(p) ? lsn : '-', p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary' ? 'Primary' : 'Standby (async)',
    okPod(p) ? 'OK' : failed.has(p.spec?.nodeName) ? 'Failed: pod not reachable' : 'Not ready', p.status?.qosClass ?? 'BestEffort', OPERATOR_VERSION, p.spec?.nodeName ?? '-',
  ])]).trimEnd());
  io.out(out.join('\n') + '\n');
}

const CNPG_HELP = `A plugin to manage your CloudNativePG clusters

Usage:
  kubectl cnpg [command]

Available Commands:
  backup      Request an on-demand backup for a PostgreSQL Cluster
  promote     Promote the pod named [instance] to primary in the cluster [cluster]
  psql        Start a psql session targeting a CloudNativePG cluster
  status      Get the status of a PostgreSQL cluster

Flags:
  -n, --namespace string   the namespace of the cluster
`;

export function cnpgCommand(op: Operator, psql: Command): Command {
  return async (args, io, lab) => {
    const [sub, ...rest] = args;
    const { pos, ns, opts } = flags(rest);
    switch (sub) {
      case 'status': {
        const c = await findCluster(lab, pos[0], ns, io);
        if (!c) return 1;
        await status(op, lab, c, io);
        return 0;
      }
      case 'promote': {
        const c = await findCluster(lab, pos[0], ns, io);
        if (!c) return 1;
        let to = pos[1];
        if (!to) {
          io.err('Error: accepts 2 arg(s), received 1\n');
          return 1;
        }
        if (/^\d+$/.test(to)) to = `${c.metadata.name}-${to}`;
        try {
          io.out(`{"status":{"targetPrimary":"${to}"}}\nNode ${to} in cluster ${c.metadata.name} will be promoted\n`);
          await op.switchover(c.metadata.namespace, c.metadata.name, to);
        } catch (e) {
          io.err(`Error: ${(e as Error).message}\n`);
          return 1;
        }
        return 0;
      }
      case 'backup': {
        const c = await findCluster(lab, pos[0], ns, io);
        if (!c) return 1;
        const name = await op.requestBackup(c.metadata.namespace, c.metadata.name, opts['backup-name']);
        io.out(`backup/${name} created\n`);
        return 0;
      }
      case 'psql': {
        const c = await findCluster(lab, pos[0], ns, io);
        if (!c) return 1;
        const dash = rest.indexOf('--');
        const extra = dash >= 0 ? rest.slice(dash + 1) : [];
        const replica = opts.replica === 'true';
        return psql(['-h', `${c.metadata.name}-${replica ? 'ro' : 'rw'}.${c.metadata.namespace}`, '-U', 'postgres', 'app', ...extra], io, lab);
      }
      case undefined:
      case 'help':
      case '--help':
      case '-h':
        io.out(CNPG_HELP);
        return 0;
      default:
        io.err(`Error: unknown command "${sub}" for "kubectl-cnpg"\nRun 'kubectl cnpg --help' for usage.\n`);
        return 1;
    }
  };
}

/** mc ls [-r] [alias/bucket/prefix]: lists the backup bucket of the lab's MinIO. */
export function mcCommand(os: ObjectStore): Command {
  return async (args, io) => {
    const [sub, ...rest] = args;
    if (sub !== 'ls' && sub !== 'tree') {
      io.out('Usage: mc ls [--recursive] minio/backups[/PREFIX]\n');
      return sub ? 1 : 0;
    }
    const recursive = sub === 'tree' || rest.some((a) => a === '-r' || a === '--recursive');
    const target = rest.find((a) => !a.startsWith('-')) ?? 'minio';
    const parts = target.replace(/^(minio|backup|local)\/?/, '').split('/');
    const bucket = parts.shift() ?? '';
    if (!bucket) {
      io.out(`[${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC]     0B ${MINIO.bucket}/\n`);
      return 0;
    }
    if (bucket !== MINIO.bucket) {
      io.err(`mc: <ERROR> Unable to list folder. Bucket \`${bucket}\` does not exist.\n`);
      return 1;
    }
    const prefix = parts.join('/');
    const seen = new Set<string>();
    const lines: string[] = [];
    for (const k of os.store.keys(bucket)) {
      if (!k.startsWith(prefix)) continue;
      const rel = k.slice(prefix.length).replace(/^\//, '');
      if (!recursive && rel.includes('/')) {
        const dir = rel.slice(0, rel.indexOf('/') + 1);
        if (!seen.has(dir)) lines.push(`[${' '.repeat(23)}]     0B ${dir}`);
        seen.add(dir);
        continue;
      }
      const o = os.store.get(bucket, k)!;
      const size = o.body.length;
      const sz = size >= 1048576 ? `${(size / 1048576).toFixed(1)}MiB` : size >= 1024 ? `${(size / 1024).toFixed(1)}KiB` : `${size}B`;
      lines.push(`[${new Date(o.modified).toISOString().replace('T', ' ').slice(0, 19)} UTC] ${sz.padStart(7)} STANDARD ${rel}`);
    }
    io.out(lines.length ? lines.join('\n') + '\n' : '');
    return 0;
  };
}
