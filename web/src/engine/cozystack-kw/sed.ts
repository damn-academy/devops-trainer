// A small sed for the lab terminal: the scripts the courses show and a
// learner types to change a YAML file in place. Commands `s/re/repl/flags`
// (flags g, i, p and a number), `p` and `d`, each with an optional address
// (a line number, `$`, `/re/`, or a range of two), `!` to negate it, several
// commands joined with `;` or given with -e. Options -n, -i, -E/-r.
// Basic regular expressions are translated to JavaScript ones; with -E the
// expression is taken as it is.

export interface SedResult { out: string; error?: string }

type Addr = { line: number } | { last: true } | { re: RegExp };
interface Cmd {
  from?: Addr;
  to?: Addr;
  negate: boolean;
  op: 's' | 'p' | 'd';
  re?: RegExp;
  repl?: string;
  global?: boolean;
  nth?: number;
  print?: boolean;
}

/** BRE to a JavaScript pattern: \( \) \{ \} \+ \? \| are the operators, the bare ones are literal. */
function bre(src: string): string {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\' && i + 1 < src.length) {
      const n = src[++i];
      if ('(){}+?|'.includes(n)) out += n;
      else out += `\\${n}`;
    } else if ('(){}+?|'.includes(c)) out += `\\${c}`;
    else out += c;
  }
  return out;
}

function regex(src: string, extended: boolean, flags = ''): RegExp {
  try { return new RegExp(extended ? src : bre(src), flags); }
  catch { throw new Error(`sed: -e expression: invalid regular expression: ${src}`); }
}

/** Reads text up to the unescaped delimiter; returns it and the index after the delimiter. */
function until(script: string, from: number, delim: string): [string, number] {
  let s = '';
  for (let i = from; i < script.length; i++) {
    const c = script[i];
    if (c === '\\' && i + 1 < script.length) {
      // An escaped delimiter is the delimiter itself; other escapes stay for the regex.
      if (script[i + 1] === delim) s += delim;
      else s += c + script[i + 1];
      i++;
    } else if (c === delim) return [s, i + 1];
    else s += c;
  }
  throw new Error(`sed: -e expression: unterminated \`s' command`);
}

function parse(script: string, extended: boolean): Cmd[] {
  const cmds: Cmd[] = [];
  let i = 0;
  const ws = () => { while (i < script.length && /[\s;]/.test(script[i])) i++; };
  const addr = (): Addr | undefined => {
    if (/\d/.test(script[i] ?? '')) {
      const m = /^\d+/.exec(script.slice(i))!;
      i += m[0].length;
      return { line: Number(m[0]) };
    }
    if (script[i] === '$') { i++; return { last: true }; }
    if (script[i] === '/') {
      const [re, next] = until(script, i + 1, '/');
      i = next;
      return { re: regex(re, extended) };
    }
    return undefined;
  };
  for (ws(); i < script.length; ws()) {
    const cmd: Cmd = { negate: false, op: 'p' };
    cmd.from = addr();
    if (cmd.from && script[i] === ',') { i++; cmd.to = addr(); if (!cmd.to) throw new Error('sed: -e expression: unexpected `,\''); }
    while (script[i] === ' ') i++;
    if (script[i] === '!') { cmd.negate = true; i++; }
    const op = script[i++];
    if (op === 'p' || op === 'd') cmd.op = op;
    else if (op === 's') {
      const delim = script[i++];
      if (!delim || /[\s\\\n]/.test(delim)) throw new Error('sed: -e expression: unterminated `s\' command');
      const [re, a] = until(script, i, delim);
      const [repl, b] = until(script, a, delim);
      i = b;
      const flags = /^[gip0-9]*/.exec(script.slice(i))![0];
      i += flags.length;
      cmd.op = 's';
      cmd.re = regex(re, extended, `g${flags.includes('i') ? 'i' : ''}`);
      cmd.global = flags.includes('g');
      cmd.nth = Number(flags.replace(/\D/g, '')) || 1;
      cmd.print = flags.includes('p');
      // sed's replacement: & is the match, \1…\9 the groups, \n a newline; JavaScript's $ is literal here.
      cmd.repl = repl.replace(/\$/g, '$$$$').replace(/\\([0-9&n\\])|&/g, (m, g: string | undefined) => (m === '&' ? '$&' : g === '&' ? '&' : g === 'n' ? '\n' : g === '\\' ? '\\' : `$${g}`));
    } else throw new Error(`sed: -e expression: unknown command: \`${op ?? ''}'`);
    cmds.push(cmd);
  }
  return cmds;
}

/** Runs a sed script over text; -n suppresses the automatic print. */
export function sed(scripts: string[], text: string, opts: { quiet?: boolean; extended?: boolean } = {}): string {
  const cmds = scripts.flatMap((s) => parse(s, !!opts.extended));
  const lines = text.replace(/\n$/, '').split('\n');
  if (text === '') lines.length = 0;
  const active = cmds.map(() => false);
  const out: string[] = [];
  lines.forEach((orig, n) => {
    let line = orig;
    let deleted = false;
    const isLast = n === lines.length - 1;
    const hit = (a: Addr) => ('line' in a ? a.line === n + 1 : 'last' in a ? isLast : a.re.test(line));
    for (const [k, c] of cmds.entries()) {
      let match: boolean;
      if (!c.from) match = true;
      else if (!c.to) match = hit(c.from);
      else if (active[k]) {
        match = true;
        if (hit(c.to) || ('line' in c.to && c.to.line <= n + 1)) active[k] = false;
      } else if (hit(c.from)) {
        match = true;
        active[k] = !('line' in c.to && c.to.line <= n + 1) && !(('last' in c.to) && isLast);
      } else match = false;
      if (match === c.negate) continue;
      if (c.op === 'd') { deleted = true; break; }
      if (c.op === 'p') { out.push(line); continue; }
      let count = 0;
      let changed = false;
      line = line.replace(c.re!, (...m) => {
        count++;
        if (c.global ? count < (c.nth ?? 1) : count !== (c.nth ?? 1)) return m[0];
        changed = true;
        const groups = m.slice(1, -2) as (string | undefined)[];
        return c.repl!.replace(/\$(\$|&|\d)/g, (_x, g: string) => (g === '$' ? '$' : g === '&' ? m[0] : groups[Number(g) - 1] ?? ''));
      });
      if (changed && c.print) out.push(line);
    }
    if (!deleted && !opts.quiet) out.push(line);
  });
  return out.length ? `${out.join('\n')}\n` : '';
}

/** Splits sed's arguments into options, scripts and files. */
export function sedArgs(args: string[]): { quiet: boolean; inPlace: boolean; extended: boolean; scripts: string[]; files: string[] } {
  const r = { quiet: false, inPlace: false, extended: false, scripts: [] as string[], files: [] as string[] };
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-e' || a === '--expression') { r.scripts.push(args[++i] ?? ''); continue; }
    if (a.startsWith('--expression=')) { r.scripts.push(a.slice(13)); continue; }
    if (a === '-n' || a === '--quiet' || a === '--silent') { r.quiet = true; continue; }
    if (a === '-i' || a.startsWith('--in-place')) { r.inPlace = true; continue; }
    if (a === '-E' || a === '-r' || a === '--regexp-extended') { r.extended = true; continue; }
    if (/^-[nEri]+$/.test(a)) {
      if (a.includes('n')) r.quiet = true;
      if (a.includes('i')) r.inPlace = true;
      if (/[Er]/.test(a)) r.extended = true;
      continue;
    }
    if (a.startsWith('-') && a !== '-') throw new Error(`sed: invalid option -- '${a.replace(/^-+/, '')}'`);
    rest.push(a);
  }
  if (!r.scripts.length) {
    const s = rest.shift();
    if (s === undefined) throw new Error('Usage: sed [-n] [-i] [-E] [-e script] script [file...]');
    r.scripts.push(s);
  }
  r.files = rest;
  return r;
}

/** sed after a pipe; null when the command is not sed. */
export function sedFilter(argv: string[], input: string): string | null {
  if (argv[0] !== 'sed') return null;
  const a = sedArgs(argv.slice(1));
  if (a.inPlace) throw new Error('sed: no input files');
  return sed(a.scripts, input, a);
}
