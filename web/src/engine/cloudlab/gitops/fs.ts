// The student's home directory in the tab: an in-memory file system with
// files and directories, a current directory, and the shell commands that
// work on it (ls, cat, cd, pwd, mkdir, rm, sed -i). The git working copies
// live here.

export const HOME = '/home/student';

export class MemFS {
  readonly files = new Map<string, string>();
  readonly dirs = new Set<string>(['/', '/home', HOME]);
  cwd = HOME;

  /** An absolute, normalised path for a path the student typed. */
  resolve(p: string, from = this.cwd): string {
    if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
    const parts = (p.startsWith('/') ? p : `${from}/${p}`).split('/');
    const out: string[] = [];
    for (const s of parts) {
      if (!s || s === '.') continue;
      if (s === '..') out.pop();
      else out.push(s);
    }
    return '/' + out.join('/');
  }

  isDir(p: string): boolean { return this.dirs.has(p); }
  isFile(p: string): boolean { return this.files.has(p); }
  exists(p: string): boolean { return this.isDir(p) || this.isFile(p); }

  mkdirp(p: string): void {
    const parts = p.split('/').filter(Boolean);
    let cur = '';
    for (const s of parts) {
      cur += '/' + s;
      this.dirs.add(cur);
    }
  }

  write(p: string, content: string): void {
    this.mkdirp(p.slice(0, p.lastIndexOf('/')) || '/');
    this.files.set(p, content);
  }

  read(p: string): string | undefined { return this.files.get(p); }

  /** Direct children of a directory, directories marked with a trailing slash. */
  list(dir: string): string[] {
    const prefix = dir === '/' ? '/' : dir + '/';
    const names = new Set<string>();
    for (const d of this.dirs) if (d !== dir && d.startsWith(prefix) && !d.slice(prefix.length).includes('/')) names.add(d.slice(prefix.length) + '/');
    for (const f of this.files.keys()) if (f.startsWith(prefix) && !f.slice(prefix.length).includes('/')) names.add(f.slice(prefix.length));
    return [...names].sort((a, b) => a.replace(/\/$/, '').localeCompare(b.replace(/\/$/, '')));
  }

  /** All files under a directory, as paths relative to it. */
  walk(dir: string): string[] {
    const prefix = dir + '/';
    return [...this.files.keys()].filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length)).sort();
  }

  remove(p: string, recursive = false): boolean {
    if (this.files.delete(p)) return true;
    if (!this.dirs.has(p) || !recursive) return false;
    const prefix = p + '/';
    for (const f of [...this.files.keys()]) if (f.startsWith(prefix)) this.files.delete(f);
    for (const d of [...this.dirs]) if (d === p || d.startsWith(prefix)) this.dirs.delete(d);
    return true;
  }

  /** The prompt form of the current directory (~ for home). */
  pretty(p = this.cwd): string {
    return p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p;
  }
}

/** Parses a sed script of the form s/old/new/[g] with any delimiter. */
export function parseSubst(script: string): { re: RegExp; repl: string } | string {
  if (script[0] !== 's' || script.length < 4) return `sed: -e expression #1, char 1: unknown command: \`${script[0] ?? ''}'`;
  const d = script[1];
  const parts: string[] = [];
  let cur = '';
  for (let i = 2; i < script.length; i++) {
    const c = script[i];
    if (c === '\\' && script[i + 1] === d) { cur += d; i++; continue; }
    if (c === d) { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  if (parts.length < 3) return `sed: -e expression #1, char ${script.length}: unterminated \`s' command`;
  const [pat, repl, flags] = parts;
  // sed speaks POSIX basic regular expressions; the common cases translate directly.
  const js = pat.replace(/\\\(/g, '\u0000').replace(/\\\)/g, '\u0001').replace(/(?<!\\)([()+?{}|])/g, '\\$1').replace(/\u0000/g, '(').replace(/\u0001/g, ')');
  try {
    return { re: new RegExp(js, flags.includes('g') ? 'g' : ''), repl: repl.replace(/\\(\d)/g, '$$$1').replace(/(?<!\\)&/g, '$$&').replace(/\\&/g, '&') };
  } catch (e) {
    return `sed: -e expression #1: ${(e as Error).message}`;
  }
}

export function sedLines(text: string, s: { re: RegExp; repl: string }): string {
  return text.split('\n').map((l) => l.replace(s.re, s.repl)).join('\n');
}
