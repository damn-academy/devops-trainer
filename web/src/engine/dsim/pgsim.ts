// A small PostgreSQL for the containers of the postgres image: `psql` and
// `pg_dump` inside the container read and write the tables in the data
// directory ($PGDATA/base/tables.json), so the data lives in the volume and
// follows it. Enough SQL for the backup and restore exercises: CREATE TABLE,
// INSERT, COPY … FROM stdin (what pg_dump writes), SELECT with count(*),
// ORDER BY and LIMIT, TRUNCATE, DROP TABLE and the \dt meta-command. The
// session settings a dump starts with (SET, SELECT pg_catalog.set_config,
// ALTER TABLE … OWNER TO) are accepted and do nothing.

import type { CmdContext, FsApi } from '../../core/types';

export interface PgColumn {
  name: string;
  type: string;
  notNull?: boolean;
}

export interface PgTable {
  columns: PgColumn[];
  rows: string[][];
}

export interface PgData {
  tables: Record<string, PgTable>;
}

/** Where the tables of a data directory are kept. */
export const tablesPath = (dataDir: string) => `${dataDir.replace(/\/$/, '')}/base/tables.json`;

export function readTables(fs: FsApi, dataDir: string): PgData {
  const p = tablesPath(dataDir);
  if (!fs.exists(p)) return { tables: {} };
  try {
    return JSON.parse(fs.readFile(p)) as PgData;
  } catch {
    return { tables: {} };
  }
}

function writeTables(fs: FsApi, dataDir: string, d: PgData): void {
  const base = `${dataDir.replace(/\/$/, '')}/base`;
  if (!fs.exists(base)) fs.mkdir(base, { parents: true });
  fs.writeFile(tablesPath(dataDir), JSON.stringify(d));
}

class SqlError extends Error {}

const bare = (name: string) => name.replace(/^public\./i, '').replace(/^"|"$/g, '').toLowerCase();

/** Split a script into statements at semicolons outside quotes; COPY data blocks stay with their statement. */
function statements(text: string): string[] {
  const out: string[] = [];
  const lines = text.split('\n');
  let cur = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!cur.trim() && /^\s*(--|$)/.test(line)) continue;
    if (!cur.trim() && /^\s*\\/.test(line)) {
      out.push(line.trim());
      continue;
    }
    cur += (cur ? '\n' : '') + line;
    let q = false;
    for (const ch of line) if (ch === "'") q = !q;
    if (!q && /;\s*$/.test(line)) {
      if (/^\s*COPY\b[\s\S]*\bFROM\s+stdin\s*;\s*$/i.test(cur)) {
        const data: string[] = [];
        while (++i < lines.length && lines[i] !== '\\.') data.push(lines[i]);
        out.push(`${cur}\n${data.join('\n')}${data.length ? '\n' : ''}\\.`);
      } else out.push(cur);
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur);
  return out;
}

function splitTop(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let q = false;
  let cur = '';
  for (const ch of s) {
    if (ch === "'") q = !q;
    if (!q && ch === '(') depth++;
    if (!q && ch === ')') depth--;
    if (!q && depth === 0 && ch === ',') {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function literal(v: string): string {
  const t = v.trim();
  if (/^'.*'$/s.test(t)) return t.slice(1, -1).replace(/''/g, "'");
  if (/^null$/i.test(t)) return '\\N';
  return t;
}

const numeric = (type: string) => /^(int|integer|bigint|smallint|serial|bigserial|numeric|real|double)/i.test(type);

function table(d: PgData, name: string): PgTable {
  const t = d.tables[bare(name)];
  if (!t) throw new SqlError(`relation "${bare(name)}" does not exist`);
  return t;
}

function render(cols: string[], rows: string[][], right: boolean[], o: { tuplesOnly: boolean; unaligned: boolean }): string {
  const show = rows.map((r) => r.map((v) => (v === '\\N' ? '' : v)));
  if (o.unaligned) return show.map((r) => r.join('|')).join('\n') + (show.length ? '\n' : '');
  const w = cols.map((c, i) => Math.max(c.length, ...show.map((r) => r[i].length)));
  const cell = (v: string, i: number) => (right[i] ? v.padStart(w[i]) : v.padEnd(w[i]));
  const body = show.map((r) => ` ${r.map(cell).join(' | ')} `.replace(/\s+$/, ''));
  if (o.tuplesOnly) return body.join('\n') + (body.length ? '\n' : '') + '\n';
  const head = ` ${cols.map((c, i) => c.padStart(Math.floor((w[i] + c.length) / 2)).padEnd(w[i])).join(' | ')} `;
  const rule = w.map((n) => '-'.repeat(n + 2)).join('+');
  return [head, rule, ...body, `(${rows.length} ${rows.length === 1 ? 'row' : 'rows'})`, '', ''].join('\n');
}

/** Run one statement against the tables; returns what psql prints for it. */
function run(d: PgData, sql: string, o: { tuplesOnly: boolean; unaligned: boolean }): string {
  const s = sql.trim().replace(/;\s*$/, '');
  let m: RegExpExecArray | null;
  if (/^\\dt\b/.test(s)) {
    const names = Object.keys(d.tables).sort();
    if (!names.length) return 'Did not find any relations.\n';
    return render(['Schema', 'Name', 'Type', 'Owner'], names.map((n) => ['public', n, 'table', 'postgres']), [false, false, false, false], o).replace(/^/, '          List of relations\n');
  }
  if (/^\\q\b/.test(s)) return '';
  if (/^(SET|SELECT\s+pg_catalog\.set_config|ALTER\s+TABLE\s+\S+\s+OWNER\s+TO|COMMENT\s+ON)\b/i.test(s)) return /^SET/i.test(s) ? 'SET\n' : /^ALTER/i.test(s) ? 'ALTER TABLE\n' : /^COMMENT/i.test(s) ? 'COMMENT\n' : render(['set_config'], [['']], [false], o);
  if ((m = /^CREATE\s+TABLE\s+(IF\s+NOT\s+EXISTS\s+)?(\S+)\s*\(([\s\S]*)\)$/i.exec(s))) {
    const name = bare(m[2]);
    if (d.tables[name]) {
      if (m[1]) return 'CREATE TABLE\n';
      throw new SqlError(`relation "${name}" already exists`);
    }
    const columns = splitTop(m[3])
      .filter((c) => !/^(CONSTRAINT|PRIMARY\s+KEY|UNIQUE|FOREIGN\s+KEY|CHECK)\b/i.test(c))
      .map((c) => {
        const [col, ...rest] = c.split(/\s+/);
        const type = rest.join(' ').replace(/\s+(NOT\s+NULL|NULL|PRIMARY\s+KEY|DEFAULT\s+\S+|UNIQUE)\b.*$/i, '');
        return { name: col.replace(/"/g, '').toLowerCase(), type: type || 'text', notNull: /NOT\s+NULL|PRIMARY\s+KEY/i.test(c) };
      });
    d.tables[name] = { columns, rows: [] };
    return 'CREATE TABLE\n';
  }
  if ((m = /^DROP\s+TABLE\s+(IF\s+EXISTS\s+)?(\S+)$/i.exec(s))) {
    const name = bare(m[2]);
    if (!d.tables[name]) {
      if (m[1]) return `NOTICE:  table "${name}" does not exist, skipping\nDROP TABLE\n`;
      throw new SqlError(`table "${name}" does not exist`);
    }
    delete d.tables[name];
    return 'DROP TABLE\n';
  }
  if ((m = /^TRUNCATE\s+(TABLE\s+)?(\S+)$/i.exec(s))) {
    table(d, m[2]).rows = [];
    return 'TRUNCATE TABLE\n';
  }
  if ((m = /^INSERT\s+INTO\s+(\S+)\s*(\(([^)]*)\))?\s*VALUES\s*([\s\S]+)$/i.exec(s))) {
    const t = table(d, m[1]);
    const cols = m[3] ? m[3].split(',').map((c) => c.trim().replace(/"/g, '').toLowerCase()) : t.columns.map((c) => c.name);
    const tuples = splitTop(m[4]).map((v) => splitTop(v.replace(/^\(|\)$/g, '')));
    for (const tu of tuples) {
      if (tu.length !== cols.length) throw new SqlError('INSERT has more expressions than target columns');
      t.rows.push(t.columns.map((c) => (cols.includes(c.name) ? literal(tu[cols.indexOf(c.name)]) : '\\N')));
    }
    return `INSERT 0 ${tuples.length}\n`;
  }
  if ((m = /^COPY\s+(\S+)\s*(\(([^)]*)\))?\s+FROM\s+stdin;?\n([\s\S]*)\\\.$/i.exec(s))) {
    const t = table(d, m[1]);
    const cols = m[3] ? m[3].split(',').map((c) => c.trim().replace(/"/g, '').toLowerCase()) : t.columns.map((c) => c.name);
    const lines = m[4].split('\n').filter((l) => l !== '');
    for (const l of lines) {
      const vals = l.split('\t');
      t.rows.push(t.columns.map((c) => (cols.includes(c.name) ? vals[cols.indexOf(c.name)] ?? '\\N' : '\\N')));
    }
    return `COPY ${lines.length}\n`;
  }
  if ((m = /^SELECT\s+count\(\*\)\s+FROM\s+(\S+)$/i.exec(s))) {
    return render(['count'], [[String(table(d, m[1]).rows.length)]], [true], o);
  }
  if ((m = /^SELECT\s+([\s\S]+?)\s+FROM\s+(\S+)(?:\s+ORDER\s+BY\s+(\S+)(\s+DESC|\s+ASC)?)?(?:\s+LIMIT\s+(\d+))?$/i.exec(s))) {
    const t = table(d, m[2]);
    const names = m[1].trim() === '*' ? t.columns.map((c) => c.name) : m[1].split(',').map((c) => c.trim().toLowerCase());
    const idx = names.map((n) => {
      const i = t.columns.findIndex((c) => c.name === n);
      if (i < 0) throw new SqlError(`column "${n}" does not exist`);
      return i;
    });
    let rows = t.rows.slice();
    if (m[3]) {
      const k = t.columns.findIndex((c) => c.name === m![3].toLowerCase());
      if (k < 0) throw new SqlError(`column "${m[3]}" does not exist`);
      const num = numeric(t.columns[k].type);
      rows.sort((a, b) => (num ? Number(a[k]) - Number(b[k]) : a[k].localeCompare(b[k])));
      if (m[4] && /DESC/i.test(m[4])) rows.reverse();
    }
    if (m[5]) rows = rows.slice(0, Number(m[5]));
    return render(names, rows.map((r) => idx.map((i) => r[i])), idx.map((i) => numeric(t.columns[i].type)), o);
  }
  throw new SqlError(`syntax error at or near "${s.split(/\s+/)[0]}"`);
}

/** `psql`: -c SQL, -f file or a script on stdin; -t tuples only, -A unaligned, -v ON_ERROR_STOP=1 stops at the first error. */
export function psql(c: CmdContext, dataDir: string): number {
  const a = c.argv.slice(1);
  let sql: string | null = null;
  let file: string | null = null;
  let tuplesOnly = false;
  let unaligned = false;
  let stopOnError = false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '-c' || x === '--command') sql = a[++i] ?? '';
    else if (x === '-f' || x === '--file') file = a[++i] ?? '';
    else if (/^-[UdhpW]$/.test(x)) i++;
    else if (x === '-v' || x === '--set') stopOnError ||= /^ON_ERROR_STOP=(1|on)$/i.test(a[++i] ?? '');
    else if (/^-[a-zA-Z]+$/.test(x)) {
      if (x.includes('t')) tuplesOnly = true;
      if (x.includes('A')) unaligned = true;
    }
  }
  let text: string;
  if (sql !== null) text = sql.trim().endsWith(';') || sql.trim().startsWith('\\') ? sql : `${sql};`;
  else if (file) {
    if (!c.fs.exists(file)) {
      c.err(`psql: error: ${file}: No such file or directory\n`);
      return 1;
    }
    text = c.fs.readFile(file);
  } else text = c.stdin;
  const d = readTables(c.fs, dataDir);
  let code = 0;
  for (const st of statements(text)) {
    try {
      c.out(run(d, st, { tuplesOnly, unaligned }));
    } catch (e) {
      if (!(e instanceof SqlError)) throw e;
      c.err(`ERROR:  ${e.message}\n`);
      code = sql !== null ? 1 : code;
      if (stopOnError) {
        code = 3;
        break;
      }
    }
  }
  writeTables(c.fs, dataDir, d);
  return code;
}

/** `pg_dump`: the tables as SQL that psql rebuilds them from; -t limits it to tables, -a to the data. */
export function pgDump(c: CmdContext, dataDir: string): number {
  const a = c.argv.slice(1);
  const only: string[] = [];
  let dataOnly = false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '-t' || x === '--table') only.push(bare(a[++i] ?? ''));
    else if (/^--table=/.test(x)) only.push(bare(x.slice(8)));
    else if (x === '-a' || x === '--data-only') dataOnly = true;
    else if (/^-[UdhpfF]$/.test(x)) i++;
  }
  const d = readTables(c.fs, dataDir);
  const names = Object.keys(d.tables).sort().filter((n) => !only.length || only.includes(n));
  for (const n of only) {
    if (!d.tables[n]) {
      c.err(`pg_dump: error: no matching tables were found for pattern "${n}"\n`);
      return 1;
    }
  }
  const out = ['--', '-- PostgreSQL database dump', '--', '', "SET client_encoding = 'UTF8';", 'SET standard_conforming_strings = on;', "SELECT pg_catalog.set_config('search_path', '', false);", ''];
  for (const n of names) {
    const t = d.tables[n];
    if (!dataOnly) {
      out.push(`CREATE TABLE public.${n} (`, t.columns.map((col) => `    ${col.name} ${col.type}${col.notNull ? ' NOT NULL' : ''}`).join(',\n'), ');', '', `ALTER TABLE public.${n} OWNER TO postgres;`, '');
    }
    out.push(`COPY public.${n} (${t.columns.map((col) => col.name).join(', ')}) FROM stdin;`, ...t.rows.map((r) => r.join('\t')), '\\.', '');
  }
  out.push('--', '-- PostgreSQL database dump complete', '--', '');
  c.out(out.join('\n'));
  return 0;
}
