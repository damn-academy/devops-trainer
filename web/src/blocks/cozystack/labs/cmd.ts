// Reading the commands the learner typed, for the lab goals of courses C1
// and C2 that must look at a command rather than at the platform's state. A goal should first judge
// by state or by the output the learner saw; where it has to read the line,
// it reads it through these helpers, which accept what a shell and kubectl
// accept: flags in any order, `-n ns` before or after the verb, `--flag=value`
// and `--flag value`, quoted arguments, `VAR=value` before the command, and
// the command anywhere in a compound line (`a; b`, `a && b`, `a | b`).
// Content imports no engine code, so the parser is self-contained.

import type { CozyFacts, TypedFact } from '../../../engine/cozystack-kw/lab-types';

/** The words of one simple command as the shell passes them on: quotes removed, `VAR=value` prefixes dropped. */
export type Argv = string[];

/**
 * Splits a typed line into simple commands at `;`, `&&`, `||`, `|` and
 * newlines outside quotes and `$( … )`, and each into words. Lines typed in a
 * psql session (recorded as `psql> …`) are not shell lines and give nothing.
 */
export function commandsOf(line: string): Argv[] {
  if (line.startsWith('psql> ')) return [];
  const out: Argv[] = [];
  let words: string[] = [];
  let cur = '';
  let has = false;
  let q: '' | '"' | "'" = '';
  let depth = 0;
  const word = () => { if (has) words.push(cur); cur = ''; has = false; };
  const end = () => {
    word();
    while (words.length > 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) words = words.slice(1);
    if (words.length && !(words.length === 1 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]))) out.push(words);
    words = [];
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q === "'") { if (c === "'") q = ''; else cur += c; continue; }
    if (q === '"') {
      if (c === '"' && depth === 0) q = '';
      else if (c === '\\' && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) cur += line[++i];
      else cur += c;
      continue;
    }
    if (depth > 0) { cur += c; if (c === '(') depth++; else if (c === ')') depth--; continue; }
    if (c === '$' && line[i + 1] === '(') { cur += '$('; i++; depth = 1; has = true; continue; }
    if (c === '"' || c === "'") { q = c; has = true; continue; }
    if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; continue; }
    if (c === ';' || c === '\n' || c === '|' || (c === '&' && line[i + 1] === '&')) {
      if ((c === '|' && line[i + 1] === '|') || c === '&') i++;
      end();
      continue;
    }
    if (c === '>' || c === '<') { word(); // a redirection: skip its target
      if (line[i + 1] === '>' || line[i + 1] === '&') i++;
      while (line[i + 1] === ' ') i++;
      let j = i + 1;
      while (j < line.length && !/[\s;|&]/.test(line[j])) j++;
      i = j - 1;
      continue;
    }
    if (/\s/.test(c)) { word(); continue; }
    cur += c;
    has = true;
  }
  end();
  return out;
}

/** kubectl flags that take a value as the next word. */
const KUBECTL_VALUE = new Set([
  '-n', '--namespace', '-o', '--output', '-l', '--selector', '--kubeconfig', '--context', '--cluster', '--user',
  '-f', '--filename', '-p', '--patch', '--type', '--as', '--as-group', '-c', '--container', '--tail', '--since',
  '--field-selector', '-L', '--label-columns', '--raw', '--for', '--timeout', '--sort-by', '--template', '--replicas',
  '-k', '--kustomize', '--subresource', '--max-log-requests', '--since-time', '--grace-period', '--server', '-s', '--token',
]);

/** One kubectl command of a typed line. */
export interface KubectlCall {
  /** The verb (get, describe, events, logs, apply…), lower case. */
  verb: string;
  /** Words after the verb that are not flags or flag values: the resource type, names, `type/name`. */
  args: string[];
  /** Flags by their long name without dashes (namespace, output, selector, kubeconfig, context, filename, raw…); a repeated flag keeps every value. */
  flags: Map<string, string[]>;
  /** The namespace (-n, --namespace, -nfoo, --namespace=foo), when given. */
  ns?: string;
  /** All words of the command. */
  argv: Argv;
}

const LONG: Record<string, string> = { n: 'namespace', o: 'output', l: 'selector', f: 'filename', p: 'patch', c: 'container', L: 'label-columns', k: 'kustomize', s: 'server', A: 'all-namespaces', w: 'watch' };

/** Parses the words of a kubectl (or `k`) command; null for any other command. */
export function parseKubectl(argv: Argv): KubectlCall | null {
  if (argv[0] !== 'kubectl' && argv[0] !== 'k') return null;
  const flags = new Map<string, string[]>();
  const put = (k: string, v: string) => { const name = k.length === 1 ? LONG[k] ?? k : k; flags.set(name, [...(flags.get(name) ?? []), v]); };
  const rest: string[] = [];
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { rest.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) put(a.slice(2, eq), a.slice(eq + 1));
      else if (KUBECTL_VALUE.has(a)) put(a.slice(2), argv[++i] ?? '');
      else put(a.slice(2), 'true');
    } else if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) {
      const short = a.slice(0, 2);
      if (KUBECTL_VALUE.has(short)) put(short.slice(1), a.length > 2 ? a.slice(2).replace(/^=/, '') : argv[++i] ?? '');
      else for (const ch of a.slice(1)) put(ch, 'true');
    } else rest.push(a);
  }
  if (!rest.length) return null;
  const ns = flags.get('namespace')?.at(-1);
  return { verb: rest[0].toLowerCase(), args: rest.slice(1), flags, ns, argv };
}

/** Every kubectl command of a typed line. */
export const kubectlCalls = (line: string): KubectlCall[] => commandsOf(line).map(parseKubectl).filter((k): k is KubectlCall => !!k);

/** A flag's last value. */
export const flag = (k: KubectlCall, name: string) => k.flags.get(name)?.at(-1);

/**
 * Whether the call reads a resource of one of `types` (short and long names,
 * with or without the API group), with get or describe, by type and optional
 * name or as `type/name`.
 */
export function readsResource(k: KubectlCall, types: string[], verbs = ['get', 'describe']): boolean {
  if (!verbs.includes(k.verb)) return false;
  const want = new Set(types.map((x) => x.toLowerCase()));
  const first = (k.args[0] ?? '').toLowerCase();
  return first.split(',').some((part) => {
    const type = part.split('/')[0];
    return want.has(type) || want.has(type.split('.')[0]);
  });
}

/** Typed facts (as `who`, when given) one of whose kubectl commands satisfies `test`; the output must contain each of `out`. */
export function kubectlTyped(c: CozyFacts, test: (k: KubectlCall, x: TypedFact) => boolean, out: (string | RegExp)[] = [], who?: string): TypedFact[] {
  return c.typed.filter((x) => (!who || x.who === who)
    && kubectlCalls(x.line).some((k) => test(k, x))
    && out.every((o) => (typeof o === 'string' ? x.out.includes(o) : o.test(x.out))));
}

/** Whether a command of the line is `name` (psql, kafka-topics.sh, lsblk…), with any path before it. */
export const runsCommand = (line: string, name: string | RegExp) => commandsOf(line).some((a) => (typeof name === 'string' ? a[0]?.split('/').pop() === name : name.test(a[0]?.split('/').pop() ?? '')));

// ---------------------------------------------------------------------------
// psql: queries typed in an interactive session and queries passed with -c.

export interface PsqlQuery {
  /** The SQL text. */
  sql: string;
  /** What the learner saw: the session line's output, or the whole output of `psql -c`. */
  out: string;
  at: number;
  who: string;
  /** The psql command line that opened the session or ran the query. */
  opener: string;
  /** The user and host given on that line (-U, --username, user=; -h, --host, host=), when given. */
  user?: string;
  host?: string;
  via: 'session' | '-c';
  fact: TypedFact;
}

/** The connection words of a psql command: user, host and the -c queries. */
export function parsePsql(argv: Argv): { user?: string; host?: string; db?: string; commands: string[] } | null {
  if (argv[0]?.split('/').pop() !== 'psql') return null;
  let user: string | undefined;
  let host: string | undefined;
  let db: string | undefined;
  const commands: string[] = [];
  const conninfo = (w: string) => {
    for (const kv of w.trim().split(/\s+/)) {
      const m = /^([a-z_]+)=(.*)$/.exec(kv);
      if (!m) continue;
      if (m[1] === 'user') user = m[2]; else if (m[1] === 'host' || m[1] === 'hostaddr') host = m[2]; else if (m[1] === 'dbname') db = m[2];
    }
  };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    const uri = /^postgres(?:ql)?:\/\/(?:([^:@/]+)(?::[^@/]*)?@)?([^:/?]+)(?::\d+)?(?:\/([^?]*))?/.exec(a);
    if (uri) { user = uri[1] ?? user; host = uri[2]; db = uri[3] || db; continue; }
    if (!a.startsWith('-') && /^[a-z_]+=/.test(a)) { conninfo(a); continue; }
    if (a === '-c' || a === '--command') commands.push(argv[++i] ?? '');
    else if (a.startsWith('--command=')) commands.push(a.slice(10));
    else if (a.startsWith('-c') && a.length > 2) commands.push(a.slice(2));
    else if (a === '-U' || a === '--username') user = argv[++i];
    else if (a.startsWith('--username=')) user = a.slice(11);
    else if (a.startsWith('-U') && a.length > 2) user = a.slice(2);
    else if (a === '-h' || a === '--host') host = argv[++i];
    else if (a.startsWith('--host=')) host = a.slice(7);
    else if (a.startsWith('-h') && a.length > 2) host = a.slice(2);
    else if (a === '-d' || a === '--dbname') db = argv[++i];
    else if (a === '-p' || a === '--port' || a === '-f' || a === '--file' || a === '-v' || a === '--set') i++;
    else if (!a.startsWith('-')) db = db ?? a;
  }
  return { user, host, db, commands };
}

/**
 * Every SQL query the learner ran through psql, oldest first: lines typed in
 * a session that psql opened (the recorder marks them `psql> `) and queries
 * given with -c. `host` filters by the host on the psql line.
 */
export function psqlQueries(c: CozyFacts, host?: RegExp): PsqlQuery[] {
  const out: PsqlQuery[] = [];
  let open: { line: string; user?: string; host?: string } | null = null;
  for (const x of [...c.typed].sort((a, b) => a.at - b.at)) {
    if (x.line.startsWith('psql> ')) {
      if (open && (!host || host.test(open.host ?? open.line))) out.push({ sql: x.line.slice(6).trim(), out: x.out, at: x.at, who: x.who, opener: open.line, user: open.user, host: open.host, via: 'session', fact: x });
      continue;
    }
    open = null;
    for (const argv of commandsOf(x.line)) {
      const p = parsePsql(argv);
      if (!p) continue;
      if (!p.commands.length) { if (x.exit === 0 || x.exit === -1) open = { line: x.line, user: p.user, host: p.host }; continue; }
      if (host && !host.test(p.host ?? x.line)) continue;
      for (const sql of p.commands) out.push({ sql: sql.trim(), out: x.out, at: x.at, who: x.who, opener: x.line, user: p.user, host: p.host, via: '-c', fact: x });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Common reads the labs look for.

/** `kubectl events`, `kubectl get events` (ev, event, events.k8s.io) or `kubectl describe events`. */
export const readsEvents = (k: KubectlCall) => k.verb === 'events' || readsResource(k, ['events', 'event', 'ev']);

/** `kubectl get|describe resourcequota|resourcequotas|quota`. */
export const readsQuota = (k: KubectlCall) => readsResource(k, ['resourcequota', 'resourcequotas', 'quota']);

/** Typed facts that read events (as `who`), whose output has each of `out`. */
export const typedEvents = (c: CozyFacts, out: (string | RegExp)[] = [], who?: string) => kubectlTyped(c, readsEvents, out, who);

/** Typed facts that read a ResourceQuota (as `who`), whose output has each of `out`. */
export const typedQuota = (c: CozyFacts, out: (string | RegExp)[] = [], who?: string) => kubectlTyped(c, readsQuota, out, who);
