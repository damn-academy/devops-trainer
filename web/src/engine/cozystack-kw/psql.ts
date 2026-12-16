// A psql prompt on PGlite (Postgres compiled to WebAssembly): every
// emulated CloudNativePG cluster of the tab gets a real Postgres database in
// the page's memory, so the learner's SQL runs on a real server. The output
// follows psql's aligned format.

import type { PGlite } from '@electric-sql/pglite';
import type { Obj } from './client';

const dbs = new Map<string, Promise<PGlite>>();
const identifier = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** Cozystack postgres/templates/init-script.yaml: database owner/admin/readonly roles. */
export async function configurePostgres(cluster: string, values: Obj): Promise<void> {
  const pg = await databaseFor(cluster);
  const role = async (name: string, login = false) => {
    if (!(await pg.query('SELECT 1 FROM pg_roles WHERE rolname=$1', [name])).rows.length) await pg.exec(`CREATE ROLE ${identifier(name)} ${login ? 'LOGIN' : 'NOLOGIN'}`);
  };
  for (const [name, settings] of Object.entries(values.users ?? {}) as [string, Obj][]) {
    await role(name, true);
    await pg.exec(`ALTER ROLE ${identifier(name)} ${settings.replication ? 'REPLICATION' : 'NOREPLICATION'} ${settings.bypassRls ? 'BYPASSRLS' : 'NOBYPASSRLS'}`);
  }
  for (const [name, settings] of Object.entries(values.databases ?? {}) as [string, Obj][]) {
    const admin = `${name}_admin`, reader = `${name}_readonly`, schema = `db_${name}`;
    await role(admin); await role(reader);
    if (!(await pg.query('SELECT 1 FROM pg_database WHERE datname=$1', [name])).rows.length) await pg.exec(`CREATE DATABASE ${identifier(name)} OWNER ${identifier(admin)}`);
    await pg.exec(`CREATE SCHEMA IF NOT EXISTS ${identifier(schema)} AUTHORIZATION ${identifier(admin)}; GRANT USAGE ON SCHEMA ${identifier(schema)} TO ${identifier(reader)}; GRANT SELECT ON ALL TABLES IN SCHEMA ${identifier(schema)} TO ${identifier(reader)}`);
    for (const user of Object.keys(values.users ?? {})) {
      await pg.exec(`REVOKE ${identifier(admin)}, ${identifier(reader)} FROM ${identifier(user)}`);
      if ((settings.roles?.admin ?? []).includes(user)) {
        await pg.exec(`GRANT ${identifier(admin)} TO ${identifier(user)}; ALTER DEFAULT PRIVILEGES FOR ROLE ${identifier(user)} IN SCHEMA ${identifier(schema)} GRANT SELECT ON TABLES TO ${identifier(reader)}`);
      } else if ((settings.roles?.readonly ?? []).includes(user)) await pg.exec(`GRANT ${identifier(reader)} TO ${identifier(user)}`);
    }
  }
}

/** The database of a cluster (created on first use, kept for the tab's life). */
export function databaseFor(cluster: string): Promise<PGlite> {
  let db = dbs.get(cluster);
  if (!db) {
    db = import('@electric-sql/pglite').then(async ({ PGlite }) => {
      const pg = await PGlite.create();
      await pg.exec(`CREATE ROLE app LOGIN; CREATE DATABASE app OWNER app;`).catch(() => {});
      return pg;
    });
    dbs.set(cluster, db);
  }
  return db;
}

/** Tables and their row counts in every database opened so far, by "<namespace>/<cluster>" (the lab facts). */
export async function sqlFacts(): Promise<Record<string, Record<string, number>>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [key, p] of dbs) {
    const db = await p.catch(() => undefined);
    if (!db) continue;
    const tables = await db.query<{ s: string; t: string }>(`SELECT n.nspname AS s, c.relname AS t FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema')`).catch(() => ({ rows: [] as { s: string; t: string }[] }));
    const counts: Record<string, number> = {};
    for (const { s, t } of tables.rows) {
      const r = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM "${s.replace(/"/g, '""')}"."${t.replace(/"/g, '""')}"`).catch(() => ({ rows: [{ n: 0 }] }));
      counts[s === 'public' ? t : `${s}.${t}`] = Number(r.rows[0]?.n ?? 0);
    }
    out[key] = counts;
  }
  return out;
}

/** int2, int4, int8, oid, float4, float8, numeric */
const NUMERIC = new Set([21, 23, 20, 26, 700, 701, 1700]);

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().replace('T', ' ').replace(/\.\d+Z$/, '+00');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** One result in psql's aligned format, with the row count footer. */
export function formatResult(fields: { name: string; dataTypeID?: number }[], rows: Record<string, unknown>[], command?: string, affected?: number): string {
  if (!fields.length) {
    if (!command) return '';
    if (command === 'INSERT') return `INSERT 0 ${affected ?? 0}\n`;
    if (/^(UPDATE|DELETE|SELECT|MOVE|FETCH|COPY)$/.test(command)) return `${command} ${affected ?? 0}\n`;
    return `${command}\n`;
  }
  const names = fields.map((f) => f.name);
  const data = rows.map((r) => names.map((n) => cell(r[n])));
  const width = names.map((n, i) => Math.max(n.length, ...data.map((d) => d[i].length)));
  const center = (s: string, w: number) => {
    const left = Math.floor((w - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(w - s.length - left);
  };
  const lines = [
    ' ' + names.map((n, i) => center(n, width[i])).join(' | ') + ' ',
    width.map((w) => '-'.repeat(w + 2)).join('+'),
    // Numbers are right-aligned, as psql does.
    ...data.map((d) => ' ' + d.map((c, i) => (NUMERIC.has(fields[i].dataTypeID ?? 0) ? c.padStart(width[i]) : c.padEnd(width[i]))).join(' | ').replace(/\s+$/, '')),
    `(${rows.length} ${rows.length === 1 ? 'row' : 'rows'})`,
  ];
  return lines.join('\n') + '\n\n';
}

const META: Record<string, string> = {
  '\\dt': `SELECT n.nspname AS "Schema", c.relname AS "Name", 'table' AS "Type", pg_get_userbyid(c.relowner) AS "Owner" FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2`,
  '\\l': `SELECT datname AS "Name", pg_get_userbyid(datdba) AS "Owner", pg_encoding_to_char(encoding) AS "Encoding" FROM pg_database ORDER BY 1`,
  '\\du': `SELECT rolname AS "Role name", CASE WHEN rolsuper THEN 'Superuser' ELSE '' END AS "Attributes" FROM pg_roles WHERE rolname !~ '^pg_' ORDER BY 1`,
};

export interface PsqlSession {
  prompt(): string;
  /** Runs one input line; returns the output and whether the session ended. */
  line(input: string): Promise<{ out: string; quit: boolean }>;
}

export function psqlSession(cluster: string, user: string, dbname: string, host: string, managed = false): PsqlSession {
  let buffer = '';
  return {
    prompt: () => `${dbname}${buffer ? '-' : '='}> `,
    async line(input) {
      const t = input.trim();
      if (!buffer && t.startsWith('\\')) {
        const [cmd] = t.split(/\s+/);
        if (cmd === '\\q') return { out: '', quit: true };
        if (cmd === '\\conninfo') return { out: `You are connected to database "${dbname}" as user "${user}" on host "${host}" at port "5432".\n`, quit: false };
        if (cmd === '\\?') return { out: 'General\n  \\q                     quit psql\n  \\conninfo              information about the current connection\nInformational\n  \\dt                    list tables\n  \\l                     list databases\n  \\du                    list roles\n', quit: false };
        const sql = META[cmd];
        if (!sql) return { out: `invalid command ${cmd}\nTry \\? for help.\n`, quit: false };
        const db = await databaseFor(cluster);
        const r = await db.query<Record<string, unknown>>(sql);
        if (cmd === '\\dt' && !r.rows.length) return { out: 'Did not find any relations.\n', quit: false };
        return { out: formatResult(r.fields, r.rows), quit: false };
      }
      buffer += (buffer ? '\n' : '') + input;
      if (!/;\s*$/.test(buffer)) return { out: '', quit: false };
      const sql = buffer;
      buffer = '';
      const db = await databaseFor(cluster);
      try {
        const results = managed ? await db.transaction(async (tx) => {
          await tx.exec(`SET LOCAL search_path TO ${identifier(`db_${dbname}`)}; SET LOCAL ROLE ${identifier(user)}`);
          return tx.exec(sql);
        }) : await db.exec(sql);
        return { out: results.map((r) => formatResult(r.fields, r.rows as Record<string, unknown>[], commandOf(sql, r.fields.length), r.affectedRows)).join(''), quit: false };
      } catch (e) {
        return { out: `ERROR:  ${(e as Error).message}\n`, quit: false };
      }
    },
  };
}

function commandOf(sql: string, fields: number): string | undefined {
  if (fields) return undefined;
  const m = /^\s*(create|drop|alter)\s+(\w+)|^\s*(\w+)/i.exec(sql.replace(/^\s*--.*$/gm, ''));
  if (!m) return undefined;
  return (m[1] ? `${m[1]} ${m[2]}` : m[3]).toUpperCase();
}
