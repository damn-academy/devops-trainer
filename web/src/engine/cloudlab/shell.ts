// The command interpreter of a terminal pane: real kubectl against the
// kube-apiserver of the tab, `watch`, a few shell built-ins and pipes into
// grep/head/tail/wc, and dispatch to the commands that modules register.
// Output streams through CmdIO; Ctrl+C aborts the running command.

import { ANNOTATED } from './annotations';
import { LAB_ONLY_HELP } from './commands';
import type { LabTab } from './platform';
import type { CmdIO } from './types';

export interface ShellIO extends CmdIO {
  clear(): void;
}

const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const OFF = '\x1b[0m';

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((res) => {
  if (signal.aborted) return res();
  const t = setTimeout(res, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); res(); }, { once: true });
});

/** Cuts a line to n visible columns, keeping ANSI colour codes intact. */
export function cut(line: string, n: number): string {
  let out = '';
  let seen = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\x1b') {
      const m = /^\x1b\[[0-9;]*[A-Za-z]/.exec(line.slice(i));
      if (m) { out += m[0]; i += m[0].length - 1; continue; }
    }
    if (seen >= n) break;
    out += line[i];
    seen++;
  }
  return out;
}

/** Every command line typed in any pane, newest last; the steps read it. */
export const typed: { line: string; at: number; exit?: number; term?: number }[] = [];

/** Told the name of a file the learner printed with cat, when the workshop explains it line by line. */
export const shown: { listener?: (name: string) => void } = {};

/** Splits a line at unquoted pipes. */
export function splitPipes(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q: string | null = null;
  for (const c of line) {
    if (q) {
      if (c === q) q = null;
      cur += c;
    } else if (c === '"' || c === "'") {
      q = c;
      cur += c;
    } else if (c === '|') {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  out.push(cur.trim());
  return out.filter((s, i) => s || i === 0);
}

/**
 * GNU grep on texts: -i, -v, -n, -c, -l, -o, -q, -s, -h/-H, -w, -x, -E, -F, -e, -A/-B/-C with
 * the `--` separator between groups. Without -E or -F the pattern is a basic
 * regular expression, where `+ ? | ( ) { }` are plain characters unless escaped.
 * The exit code is GNU grep's: 0 with a match, 1 without, 2 on an error.
 */
export function grep(args: string[], stdin: string, read?: (name: string) => string | undefined): { out: string; err: string; code: number } {
  let ignore = false, invert = false, number = false, count = false, list = false, word = false, whole = false, fixed = false, extended = false;
  let only = false, quiet = false, silent = false;
  let before = 0, after = 0, names: boolean | undefined;
  const patterns: string[] = [];
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    const val = (v: string | undefined) => { const n = Number(v); if (!Number.isInteger(n) || n < 0) throw new Error(`grep: ${v}: invalid context length argument`); return n; };
    if (x === '--') { rest.push(...args.slice(i + 1)); break; }
    if (x === '-e' || x === '--regexp') { patterns.push(args[++i] ?? ''); continue; }
    if (/^-[ABC]$/.test(x)) { const n = val(args[++i]); if (x !== '-B') after = n; if (x !== '-A') before = n; continue; }
    if (/^-[ABC]\d+$/.test(x)) { const n = val(x.slice(2)); if (x[1] !== 'B') after = n; if (x[1] !== 'A') before = n; continue; }
    if (/^--(after|before)-context=/.test(x)) { const n = val(x.split('=')[1]); if (x.startsWith('--after')) after = n; else before = n; continue; }
    if (/^--context=/.test(x)) { before = after = val(x.split('=')[1]); continue; }
    const long: Record<string, () => void> = { '--ignore-case': () => { ignore = true; }, '--invert-match': () => { invert = true; }, '--line-number': () => { number = true; }, '--count': () => { count = true; }, '--files-with-matches': () => { list = true; }, '--word-regexp': () => { word = true; }, '--line-regexp': () => { whole = true; }, '--fixed-strings': () => { fixed = true; }, '--extended-regexp': () => { extended = true; }, '--no-filename': () => { names = false; }, '--with-filename': () => { names = true; }, '--only-matching': () => { only = true; }, '--quiet': () => { quiet = true; }, '--silent': () => { quiet = true; }, '--no-messages': () => { silent = true; } };
    if (long[x]) { long[x](); continue; }
    // --color/--colour only colour a terminal; any other long option GNU grep does not know is an error, not a pattern.
    if (/^--colou?r(=\w+)?$/.test(x)) continue;
    if (/^--[a-z]/.test(x)) return { out: '', err: `grep: unrecognized option '${x}'\nUsage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n`, code: 2 };
    if (/^-[a-zA-Z]+$/.test(x)) {
      for (const f of x.slice(1)) {
        if (f === 'i') ignore = true; else if (f === 'v') invert = true; else if (f === 'n') number = true; else if (f === 'c') count = true;
        else if (f === 'l') list = true; else if (f === 'w') word = true; else if (f === 'x') whole = true; else if (f === 'F') fixed = true;
        else if (f === 'E') extended = true; else if (f === 'G') extended = false; else if (f === 'h') names = false; else if (f === 'H') names = true;
        else if (f === 'o') only = true; else if (f === 'q') quiet = true; else if (f === 's') silent = true;
        else return { out: '', err: `grep: invalid option -- '${f}'\nUsage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n`, code: 2 };
      }
      continue;
    }
    rest.push(x);
  }
  if (!patterns.length) {
    if (!rest.length) return { out: '', err: "Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n", code: 2 };
    patterns.push(rest.shift()!);
  }
  // Basic regular expressions (GNU grep's default): \+ \? \| \( \) \{ \} are the operators, the bare characters literal.
  const bre = (p: string) => p.replace(/\\([+?|(){}])|([+?|(){}])/g, (_m, esc: string, bare: string) => (esc ? esc : `\\${bare}`));
  const source = patterns.flatMap((p) => p.split('\n')).map((p) => (fixed ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : extended ? p : bre(p)))
    .map((p) => (whole ? `^(?:${p})$` : word ? `(?<![\\w])(?:${p})(?![\\w])` : p)).join('|');
  let re: RegExp;
  try { re = new RegExp(source, ignore ? 'i' : ''); }
  catch { return { out: '', err: 'grep: Unmatched ( or \\(\n', code: 2 }; }
  let err = '';
  const inputs: { name?: string; text: string }[] = [];
  if (!rest.length || !read) inputs.push({ text: stdin });
  for (const name of read ? rest : []) {
    const text = read!(name);
    if (text === undefined) { if (!silent) err += `grep: ${name}: No such file or directory\n`; else err += ' '; }
    else inputs.push({ name, text });
  }
  const prefix = names ?? rest.length > 1;
  let out = '';
  let any = false;
  for (const input of inputs) {
    const lines = input.text.replace(/\n$/, '').split('\n');
    if (input.text === '') lines.length = 0;
    const hit = lines.map((l) => re.test(l) !== invert);
    const n = hit.filter(Boolean).length;
    if (n) any = true;
    const tag = (sep: string) => (prefix && input.name ? `${input.name}${sep}` : '');
    if (quiet) continue;
    if (list) { if (n) out += `${input.name ?? '(standard input)'}\n`; continue; }
    if (count) { out += `${tag(':')}${n}\n`; continue; }
    if (only) {
      // -o prints every non-empty match on its own line, without context; with -v there is nothing to print.
      if (invert) continue;
      const all = new RegExp(re.source, `${re.flags}g`);
      lines.forEach((l, i) => {
        for (const m of l.matchAll(all)) if (m[0]) out += `${tag(':')}${number ? `${i + 1}:` : ''}${m[0]}\n`;
      });
      continue;
    }
    let last = -1;
    lines.forEach((l, i) => {
      if (!hit[i]) return;
      const from = Math.max(0, i - before, last + 1);
      if ((before || after) && last >= 0 && from > last + 1) out += '--\n';
      for (let j = from; j < i; j++) out += `${tag('-')}${number ? `${j + 1}-` : ''}${lines[j]}\n`;
      out += `${tag(':')}${number ? `${i + 1}:` : ''}${l}\n`;
      last = i;
      for (let j = i + 1; j <= Math.min(lines.length - 1, i + after) && !hit[j]; j++) { out += `${tag('-')}${number ? `${j + 1}-` : ''}${lines[j]}\n`; last = j; }
    });
  }
  // -q exits 0 on the first match even when a file was missing; -s hides that message but keeps the exit code 2.
  if (quiet && any) return { out: '', err: '', code: 0 };
  return { out, err: err.trim() ? err : '', code: err ? 2 : any ? 0 : 1 };
}

/** grep, head, tail, wc after a pipe; null when the command is not a filter. */
export function filter(argv: string[], text: string): string | null {
  const [cmd, ...a] = argv;
  const lines = text.replace(/\n$/, '').split('\n');
  const num = (def: number) => {
    const i = a.findIndex((x) => x === '-n');
    if (i >= 0) return Number(a[i + 1]);
    const short = a.find((x) => /^-\d+$/.test(x));
    return short ? Number(short.slice(1)) : def;
  };
  const join = (l: string[]) => (l.length ? `${l.join('\n')}\n` : '');
  switch (cmd) {
    case 'grep': return grep(a, text).out;
    case 'head': return join(lines.slice(0, num(10)));
    case 'tail': return join(lines.slice(-num(10)));
    case 'wc': return `${a.includes('-l') ? lines.filter((l, i) => l || i < lines.length - 1).length : text.split(/\s+/).filter(Boolean).length}\n`;
    case 'sort': return join([...lines].sort());
    default: return null;
  }
}

/** Blanks the age columns (AGE, LAST SEEN, FIRST SEEN) of a kubectl table row, found by the header's column positions. */
export function watchAges(head: string): (row: string) => string {
  const cols = [...head.matchAll(/\S+(?: \S+)*/g)].map((m) => ({ name: m[0], start: m.index! }));
  const spans = cols.map((c, i) => ({ ...c, end: cols[i + 1]?.start ?? Infinity })).filter((c) => /^(AGE|LAST SEEN|FIRST SEEN)$/.test(c.name));
  return (row) => spans.reduce((r, c) => r.slice(0, c.start) + ' '.repeat(Math.max(0, Math.min(r.length, c.end) - c.start)) + r.slice(Math.min(r.length, c.end)), row);
}

/** Whether a kubectl get lists events, which have no name column to key a watch on. */
export const isEventsGet = (args: string[]): boolean => args.some((a) => /^(events?|ev)(\.events\.k8s\.io)?$/.test(a));

const BUILTINS = ['help', 'clear', 'history', 'echo', 'ls', 'cat', 'sleep', 'watch', 'kubectl', 'k', 'date'];

export class LabShell {
  readonly history: string[] = [];

  /** term: the number of the terminal this shell runs in, recorded with every line typed. */
  constructor(private tab: LabTab, private split: (line: string) => string[], private term = 1) {}

  complete(line: string): string[] {
    const words = line.split(/\s+/);
    const word = words.at(-1) ?? '';
    const first = words.length <= 1;
    const pool = first
      ? [...BUILTINS, ...this.tab.commands.keys()]
      : ['get', 'describe', 'delete', 'apply', 'create', 'scale', 'top', 'logs', 'pods', 'nodes', 'deployments', 'services', 'events', 'hpa', 'clusters', 'namespaces', '-n', '-o', 'wide', 'yaml', '--all-namespaces', '-A', '-w', 'srv1', 'srv2', 'srv3', 'off', 'on', ...this.tab.files.list()];
    return [...new Set(pool)].filter((w) => w.startsWith(word) && word.length > 0);
  }

  /** Runs one command line; resolves with its exit code. */
  async run(line: string, io: ShellIO): Promise<number> {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return 0;
    if (trimmed !== this.history.at(-1)) this.history.push(trimmed);
    const rec: { line: string; at: number; exit?: number; term?: number } = { line: trimmed, at: Date.now(), term: this.term };
    typed.push(rec);
    const stages = splitPipes(trimmed);
    let code: number;
    if (stages.length === 1) {
      const argv = this.split(stages[0]);
      code = await this.one(argv, io);
      if (argv[0] === 'cat' && code === 0) this.explainFiles(argv.slice(1), io);
    } else {
      let buf = '';
      const cap: ShellIO = { ...io, out: (s) => { buf += s; }, err: (s) => io.err(s), clear: () => {} };
      code = await this.one(this.split(stages[0]), cap);
      for (const st of stages.slice(1)) {
        const argv = this.split(st);
        const r = filter(argv, buf);
        if (r === null) {
          io.err(`${argv[0]}: only grep, head, tail, wc and sort work after a pipe here\n`);
          return 127;
        }
        buf = r;
      }
      io.out(buf);
    }
    rec.exit = code;
    return code;
  }

  private async one(argv: string[], io: ShellIO): Promise<number> {
    const [cmd, ...args] = argv;
    if (!cmd) return 0;
    const reg = this.tab.commands.get(cmd);
    if (reg) {
      try {
        return await reg.fn(args, io, this.tab);
      } catch (e) {
        io.err(`${cmd}: ${(e as Error).message ?? String(e)}\n`);
        return 1;
      }
    }
    switch (cmd) {
      case 'help': return this.help(io);
      case 'clear': io.clear(); return 0;
      case 'history': this.history.forEach((h, i) => io.out(`${String(i + 1).padStart(5)}  ${h}\n`)); return 0;
      case 'echo': io.out(`${args.join(' ')}\n`); return 0;
      case 'date': io.out(`${new Date(this.tab.clock()).toUTCString()}\n`); return 0;
      case 'ls': io.out(this.tab.files.list().join('  ') + '\n'); return 0;
      case 'cat': {
        let code = 0;
        for (const f of args) {
          const t = this.tab.files.read(f);
          if (t === undefined) {
            io.err(`cat: ${f}: No such file or directory\n`);
            code = 1;
          } else io.out(t.endsWith('\n') ? t : `${t}\n`);
        }
        return code;
      }
      case 'sleep': await sleep(Number(args[0] ?? 1) * 1000, io.signal); return io.signal.aborted ? 130 : 0;
      case 'watch': return this.watch(args, io);
      case 'k':
      case 'kubectl': return this.kubectl(args, io);
      case 'exit':
      case 'logout': io.out('This terminal stays open; close the tab to leave the lab.\n'); return 0;
      default:
        io.err(`${cmd}: command not found (type help)\n`);
        return 127;
    }
  }

  /** After cat of a file the workshop explains, say where its line-by-line explanation is and open it. */
  private explainFiles(args: string[], io: ShellIO): void {
    for (const a of args) {
      const name = a.split('/').pop() ?? a;
      if (!ANNOTATED[name]) continue;
      io.out(`${DIM}Every line of ${name} is explained in the panel that opened on the left; click a line there to read what it means.${OFF}\n`);
      shown.listener?.(name);
    }
  }

  private help(io: ShellIO): number {
    const rows: [string, string][] = [
      ['kubectl <args>', 'the real kubectl, against the cluster in this tab (k is short for it)'],
      ['kubectl get ... -w', 'keep watching and print a line on every change; Ctrl+C stops'],
      ['watch [-n SEC] <command>', 'run a command every 2 seconds, full screen; Ctrl+C stops it'],
      ['ls, cat <file>', 'the files in your home folder'],
      ['history, clear, echo, sleep, date', 'the usual shell built-ins'],
      ['<cmd> | grep|head|tail|wc|sort', 'filter the output of a command'],
    ];
    io.out(`${BOLD}Real tools${OFF} ${DIM}(they work as on any Linux machine with access to a cluster)${OFF}\n`);
    for (const [c, d] of rows) io.out(`  ${c.padEnd(34)} ${DIM}${d}${OFF}\n`);
    const entries = [...this.tab.commands].sort(([a], [b]) => a.localeCompare(b));
    for (const [name, e] of entries) {
      if (LAB_ONLY_HELP[name] || name === 'kubectl-logs') continue;
      const [c, ...d] = e.help.split(/\s{2,}/);
      io.out(`  ${c.padEnd(34)} ${DIM}${d.join(' ')}${OFF}\n`);
    }
    io.out(`\n${BOLD}Lab commands${OFF} ${DIM}(not real programs: each simulates something; the real-world equivalent is in parentheses)${OFF}\n`);
    for (const [name, e] of entries) {
      if (!LAB_ONLY_HELP[name]) continue;
      const [c] = e.help.split(/\s{2,}/);
      io.out(`  ${c.padEnd(34)} ${DIM}${LAB_ONLY_HELP[name]}${OFF}\n`);
    }
    io.out(`\n${DIM}Terminals: the button with a plus above the terminals, or Ctrl+B then c, opens another one; Ctrl+B and a digit switch terminals. Ctrl+C stops a running command. The Up and Down arrows step through the history.${OFF}\n`);
    return 0;
  }

  private async kubectl(args: string[], io: ShellIO): Promise<number> {
    const w = args.findIndex((a) => a === '-w' || a === '--watch' || a === '--watch-only');
    if (w >= 0 && args[0] === 'get') return this.kubectlWatch(args.filter((_, i) => i !== w), args[w] === '--watch-only', io);
    // kubectl plugins: kubectl <name> runs the command kubectl-<name>, as kubectl does with binaries on PATH.
    const plugin = args[0] && !args[0].startsWith('-') ? this.tab.commands.get(`kubectl-${args[0]}`) : undefined;
    if (plugin) return plugin.fn(args.slice(1), io, this.tab);
    // kube.wasm runs one kubectl at a time: a delete that waited for the pod to go would
    // hold a watch in another terminal, which then never shows the pod as Terminating.
    if (args[0] === 'delete' && !args.some((a) => a.startsWith('--wait'))) args = [...args, '--wait=false'];
    if (args[0] === 'edit') {
      io.err('kubectl edit needs an editor; here, change the file and kubectl apply -f it, or use kubectl patch / kubectl scale\n');
      return 1;
    }
    if (args[0] === 'exec' || args[0] === 'attach' || args[0] === 'port-forward' || args[0] === 'proxy') {
      const reg = args[0] === 'exec' && args.includes('psql') ? this.tab.commands.get('psql') : undefined;
      if (reg) return reg.fn(args.slice(args.indexOf('psql') + 1), io, this.tab);
      io.err(`kubectl ${args[0]}: the pods of this lab run no containers you can enter; use the lab commands (type help)\n`);
      return 1;
    }
    // Files live in the learner's home (the gitops module's file system): hand them to kubectl as stdin.
    let stdin = io.stdin;
    const fi = args.findIndex((a) => a === '-f' || a === '--filename' || a.startsWith('--filename=') || (a.startsWith('-f') && a.length > 2 && !a.startsWith('--')));
    if (fi >= 0 && this.tab.homeFs) {
      const a = args[fi];
      const path = a === '-f' || a === '--filename' ? args[fi + 1] : a.startsWith('--filename=') ? a.slice(11) : a.slice(2);
      if (path && path !== '-' && !/^https?:/.test(path)) {
        const text = this.tab.files.read(path);
        if (text === undefined) {
          io.err(`error: the path "${path}" does not exist\n`);
          return 1;
        }
        stdin = text;
        args = a === '-f' || a === '--filename' ? [...args.slice(0, fi), '-f', '-', ...args.slice(fi + 2)] : [...args.slice(0, fi), '-f', '-', ...args.slice(fi + 1)];
      }
    }
    const r = await this.tab.kubectl(args, stdin);
    io.out(r.stdout);
    // The lab's own service controller writes v1 Endpoints, so the API server warns about them on
    // commands that never mention Endpoints; the warning would only puzzle the learner.
    const err = r.stderr.replace(/^Warning: v1 Endpoints is deprecated[^\n]*\n?/gm, '');
    if (err) io.err(err);
    return r.code;
  }

  /** kubectl get -w: kubectl's own watch would hold the in-process kubectl; print rows as they change instead. */
  private async kubectlWatch(args: string[], only: boolean, io: ShellIO): Promise<number> {
    // Rows are compared in their "plain" form, computed with the header of the poll that
    // printed them: a column widens when an age goes from 99s to 100s, so the positions differ.
    const seen = new Map<string, { row: string; plain: string }>();
    let first = true;
    let headed = false;
    io.out(`${DIM}Watching: a new line appears whenever an object changes. Ctrl+C stops watching; the cluster and the app keep running.${OFF}\n`);
    while (!io.signal.aborted) {
      const r = await this.tab.kubectl(args);
      if (r.code !== 0) {
        io.err(r.stderr || r.stdout);
        return r.code;
      }
      const out = r.stdout.replace(/\n$/, '');
      // Nothing yet ("No resources found"): kubectl -w prints the header with the first row, so wait.
      const lines = out ? out.split('\n') : [];
      const [head = '', ...rows] = lines;
      if (rows.length && !headed && (!first || !only)) {
        io.out(`${head}\n`);
        headed = true;
      }
      const ages = watchAges(head);
      const plain = (row: string) => ages(row).replace(/\s+/g, ' ').trim();
      const events = isEventsGet(args);
      const now = new Map<string, { row: string; plain: string }>();
      for (const row of rows) {
        // An age column changes every second, so it is left out of the comparison;
        // events have no name, so the whole line without its ages is the key.
        const p = plain(row);
        const k = events ? p : row.split(/\s+/).slice(0, args.includes('-A') || args.includes('--all-namespaces') ? 2 : 1).join(' ');
        now.set(k, { row, plain: p });
        const before = seen.get(k);
        if ((before === undefined || before.plain !== p) && (!first || !only)) io.out(`${row}\n`);
      }
      if (!events) for (const [k, v] of seen) if (!now.has(k)) io.out(`${v.row.replace(/\s+\S+$/, '')}  ${DIM}(deleted)${OFF}\n`);
      seen.clear();
      for (const [k, v] of now) seen.set(k, v);
      first = false;
      await sleep(1000, io.signal);
    }
    return 130;
  }

  private async watch(args: string[], io: ShellIO): Promise<number> {
    let every = 2;
    let i = 0;
    while (i < args.length && args[i].startsWith('-')) {
      if (args[i] === '-n') every = Math.max(0.5, Number(args[++i]) || 2);
      i++;
    }
    const line = args.slice(i).map((a) => (/\s/.test(a) ? `'${a}'` : a)).join(' ');
    if (!line) {
      io.err('usage: watch [-n SEC] <command>\n');
      return 2;
    }
    if (/^watch\b/.test(line)) {
      io.err('watch: not inside another watch\n');
      return 2;
    }
    while (!io.signal.aborted) {
      let buf = '';
      const cap: ShellIO = { ...io, out: (s) => { buf += s; }, err: (s) => { buf += s; }, clear: () => {} };
      await this.runQuiet(line, cap);
      if (io.signal.aborted) break;
      io.clear();
      // Like watch(1): the header and every line are cut at the pane's width, so nothing wraps.
      const clock = new Date(this.tab.clock()).toLocaleTimeString();
      let head = `Every ${every.toFixed(1)}s: ${line}`;
      const room = Math.max(10, io.cols - clock.length - 2);
      if (head.length > room) head = `${head.slice(0, room - 1)}…`;
      io.out(`${DIM}${head}${' '.repeat(Math.max(1, io.cols - head.length - clock.length))}${clock}${OFF}\n\n`);
      const rows = buf.replace(/\n$/, '').split('\n').slice(0, Math.max(1, io.rows - 3));
      io.out(rows.map((r) => cut(r, io.cols)).join('\n') + '\n');
      await sleep(every * 1000, io.signal);
    }
    return 130;
  }

  /** Runs a line without recording it in the history (for watch). */
  private async runQuiet(line: string, io: ShellIO): Promise<number> {
    const stages = splitPipes(line);
    let buf = '';
    const cap: ShellIO = { ...io, out: (s) => { buf += s; } };
    const code = await this.one(this.split(stages[0]), stages.length > 1 ? cap : io);
    if (stages.length > 1) {
      for (const st of stages.slice(1)) buf = filter(this.split(st), buf) ?? buf;
      io.out(buf);
    }
    return code;
  }
}
