// The git server of the tab (http://git.lab/<repo>.git) and a subset of the
// git command line that works on clones in the student's MemFS: clone,
// status, diff, add, rm, restore, commit, push, pull, log, revert, show.
// Commits are snapshots of the whole tree; ids are SHA-1 hashes of the
// commit text, so they look and behave like real ones.

import { HOME, MemFS } from './fs';

export type Tree = Map<string, string>;

export interface Commit {
  sha: string;
  parent?: string;
  tree: Tree;
  message: string;
  author: string;
  time: number;
}

export interface Repo {
  name: string;
  commits: Map<string, Commit>;
  branches: Map<string, string>;
}

export async function sha1(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function makeCommit(tree: Tree, message: string, author: string, time: number, parent?: string): Promise<Commit> {
  const body = [...tree].map(([p, c]) => `${p}\0${c}`).join('\n');
  const sha = await sha1(`tree ${await sha1(body)}\nparent ${parent ?? ''}\nauthor ${author} ${time}\n\n${message}`);
  return { sha, parent, tree: new Map(tree), message, author, time };
}

export const GIT_HOST = 'git.lab';

export class GitServer {
  readonly repos = new Map<string, Repo>();
  constructor(readonly clock: () => number = () => Date.now()) {}

  async seed(name: string, files: Record<string, string>, message: string, author = 'DuckEats Platform Team <platform@duckeats.example>'): Promise<Repo> {
    const c = await makeCommit(new Map(Object.entries(files)), message, author, this.clock());
    const repo: Repo = { name, commits: new Map([[c.sha, c]]), branches: new Map([['main', c.sha]]) };
    this.repos.set(name, repo);
    return repo;
  }

  /** A commit on top of a branch, as a push from someone else would make it (null removes a file). */
  async commitFiles(name: string, files: Record<string, string | null>, message: string, author = 'Academy Team <team@example.org>', branch = 'main'): Promise<Commit> {
    let repo = this.repos.get(name);
    if (!repo) repo = await this.seed(name, {}, 'Initialize repository', author);
    const parent = repo.branches.get(branch);
    const tree: Tree = new Map(parent ? repo.commits.get(parent)?.tree : []);
    for (const [path, text] of Object.entries(files)) {
      if (text === null) tree.delete(path); else tree.set(path, text);
    }
    // Nothing to commit: the branch already holds these files.
    const head = parent ? repo.commits.get(parent) : undefined;
    if (head && head.tree.size === tree.size && [...tree].every(([k, v]) => head.tree.get(k) === v)) return head;
    const c = await makeCommit(tree, message, author, this.clock(), parent);
    repo.commits.set(c.sha, c);
    repo.branches.set(branch, c.sha);
    return c;
  }

  /** The repository of a URL such as http://git.lab/duckeats.git, or undefined. */
  lookup(url: string): Repo | undefined {
    const m = /^(?:https?|ssh):\/\/(?:git@)?([^/]+)\/(.+?)(?:\.git)?\/?$/.exec(url.trim());
    if (!m || m[1] !== GIT_HOST) return undefined;
    return this.repos.get(m[2]);
  }

  head(repo: Repo, branch = 'main'): Commit | undefined {
    const sha = repo.branches.get(branch);
    return sha ? repo.commits.get(sha) : undefined;
  }
}

/** A clone in the student's file system. */
export interface WorkingCopy {
  dir: string;
  url: string;
  repo: string;
  branch: string;
  head: string;
  /** What origin/main pointed to at the last fetch or push. */
  remoteHead: string;
  index: Tree;
  commits: Map<string, Commit>;
}

const C = { red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', bold: '\x1b[1m', reset: '\x1b[0m', boldCyan: '\x1b[1;36m', boldGreen: '\x1b[1;32m', boldRed: '\x1b[1;31m' };

/** A line diff (LCS) in unified format with three lines of context. */
export function unifiedDiff(path: string, a: string | undefined, b: string | undefined, color = true): string {
  const col = (c: string, s: string) => (color ? c + s + C.reset : s);
  const A = a === undefined ? [] : a.replace(/\n$/, '').split('\n');
  const B = b === undefined ? [] : b.replace(/\n$/, '').split('\n');
  const n = A.length, m = B.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  type Op = { t: ' ' | '-' | '+'; s: string; ai: number; bi: number };
  const ops: Op[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { ops.push({ t: ' ', s: A[i], ai: i, bi: j }); i++; j++; }
    else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { ops.push({ t: '-', s: A[i], ai: i, bi: j }); i++; }
    else { ops.push({ t: '+', s: B[j], ai: i, bi: j }); j++; }
  }
  const head = [col(C.bold, `diff --git a/${path} b/${path}`)];
  if (a === undefined) head.push(col(C.bold, 'new file mode 100644'));
  if (b === undefined) head.push(col(C.bold, 'deleted file mode 100644'));
  head.push(col(C.bold, `--- ${a === undefined ? '/dev/null' : 'a/' + path}`), col(C.bold, `+++ ${b === undefined ? '/dev/null' : 'b/' + path}`));
  const out: string[] = [];
  let k = 0;
  while (k < ops.length) {
    if (ops[k].t === ' ') { k++; continue; }
    const start = Math.max(0, k - 3);
    let end = k;
    // extend the hunk while changes are within six lines of each other
    for (;;) {
      while (end < ops.length && ops[end].t !== ' ') end++;
      let next = end;
      while (next < ops.length && ops[next].t === ' ') next++;
      if (next < ops.length && next - end <= 6) { end = next; continue; }
      end = Math.min(ops.length, end + 3);
      break;
    }
    const hunk = ops.slice(start, end);
    const aLen = hunk.filter((o) => o.t !== '+').length;
    const bLen = hunk.filter((o) => o.t !== '-').length;
    const aStart = aLen ? hunk[0].ai + 1 : hunk[0].ai;
    const bStart = bLen ? hunk[0].bi + 1 : hunk[0].bi;
    out.push(col(C.cyan, `@@ -${aStart},${aLen} +${bStart},${bLen} @@`));
    for (const o of hunk) out.push(o.t === '-' ? col(C.red, '-' + o.s) : o.t === '+' ? col(C.green, '+' + o.s) : ' ' + o.s);
    k = end;
  }
  return out.length ? [...head, ...out].join('\n') + '\n' : '';
}

function countChanges(a: string | undefined, b: string | undefined): { ins: number; del: number } {
  const d = unifiedDiff('x', a, b, false).split('\n').filter((l) => !/^(\+\+\+|---) /.test(l));
  return { ins: d.filter((l) => l.startsWith('+')).length, del: d.filter((l) => l.startsWith('-')).length };
}

export type GitIO = { out(s: string): void; err(s: string): void };

export class GitCli {
  readonly clones = new Map<string, WorkingCopy>();
  user = { name: 'Student', email: 'student@git.lab' };

  constructor(readonly server: GitServer, readonly fs: MemFS) {}

  /** The working copy that contains a directory. */
  wcAt(dir = this.fs.cwd): WorkingCopy | undefined {
    for (const wc of this.clones.values()) if (dir === wc.dir || dir.startsWith(wc.dir + '/')) return wc;
    return undefined;
  }

  private worktree(wc: WorkingCopy): Tree {
    const t: Tree = new Map();
    for (const rel of this.fs.walk(wc.dir)) t.set(rel, this.fs.read(`${wc.dir}/${rel}`)!);
    return t;
  }

  private headTree(wc: WorkingCopy): Tree {
    return wc.commits.get(wc.head)?.tree ?? new Map();
  }

  /** Paths the student gave, relative to the working copy root. */
  private paths(wc: WorkingCopy, args: string[]): string[] | 'all' {
    if (!args.length || args.includes('.') && this.fs.cwd === wc.dir || args.includes('-A') || args.includes('--all')) return 'all';
    const out: string[] = [];
    for (const a of args) {
      if (a.startsWith('-')) continue;
      const abs = this.fs.resolve(a);
      const rel = abs === wc.dir ? '' : abs.slice(wc.dir.length + 1);
      out.push(rel);
    }
    return out;
  }

  private matches(sel: string[] | 'all', path: string): boolean {
    return sel === 'all' || sel.some((s) => s === '' || path === s || path.startsWith(s + '/'));
  }

  private ahead(wc: WorkingCopy): number {
    let n = 0;
    for (let c = wc.commits.get(wc.head); c && c.sha !== wc.remoteHead; c = c.parent ? wc.commits.get(c.parent) : undefined) n++;
    return n;
  }

  async run(args: string[], io: GitIO): Promise<number> {
    const [sub, ...rest] = args;
    if (!sub || sub === '--help' || sub === 'help') {
      io.out('usage: git <command> [<args>]\n\n  clone     Clone a repository into a new directory\n  status    Show the working tree status\n  diff      Show changes between the working tree, the index and commits\n  add       Add file contents to the index\n  rm        Remove files from the working tree and from the index\n  restore   Restore working tree files\n  commit    Record changes to the repository\n  push      Update the remote branch\n  pull      Fetch and integrate the remote branch\n  log       Show commit logs\n  show      Show a commit\n  revert    Revert a commit\n');
      return sub ? 0 : 1;
    }
    if (sub === '--version' || sub === 'version') { io.out('git version 2.52.0\n'); return 0; }
    if (sub === 'config') return this.config(rest, io);
    if (sub === 'clone') return this.clone(rest, io);
    if (sub === 'init') { io.err('fatal: this lab uses the repository on the git server; clone it with: git clone http://git.lab/duckeats.git\n'); return 128; }
    const wc = this.wcAt();
    if (!wc) { io.err('fatal: not a git repository (or any of the parent directories): .git\n'); return 128; }
    switch (sub) {
      case 'status': return this.status(wc, rest, io);
      case 'diff': return this.diff(wc, rest, io);
      case 'add': return this.add(wc, rest, io);
      case 'rm': return this.rm(wc, rest, io);
      case 'restore': case 'checkout': return this.restore(wc, rest, io);
      case 'commit': return this.commit(wc, rest, io);
      case 'push': return this.push(wc, rest, io);
      case 'pull': case 'fetch': return this.pull(wc, sub, io);
      case 'log': return this.log(wc, rest, io);
      case 'show': return this.show(wc, rest, io);
      case 'revert': return this.revert(wc, rest, io);
      case 'branch': io.out(`* ${C.green}${wc.branch}${C.reset}\n`); return 0;
      case 'remote': io.out(rest.includes('-v') ? `origin\t${wc.url} (fetch)\norigin\t${wc.url} (push)\n` : 'origin\n'); return 0;
      case 'rev-parse': io.out((rest.includes('--short') ? wc.head.slice(0, 7) : wc.head) + '\n'); return 0;
      default: io.err(`git: '${sub}' is not a git command. See 'git --help'.\n`); return 1;
    }
  }

  private config(args: string[], io: GitIO): number {
    const a = args.filter((x) => !x.startsWith('--'));
    const key = a[0];
    const val = a.slice(1).join(' ');
    if (key === 'user.name') { if (val) this.user.name = val; else io.out(this.user.name + '\n'); return 0; }
    if (key === 'user.email') { if (val) this.user.email = val; else io.out(this.user.email + '\n'); return 0; }
    return 0;
  }

  private async clone(args: string[], io: GitIO): Promise<number> {
    const pos = args.filter((a) => !a.startsWith('-'));
    const url = pos[0];
    if (!url) { io.err('fatal: You must specify a repository to clone.\n'); return 129; }
    const repo = this.server.lookup(url);
    if (!repo) {
      const host = /^\w+:\/\/([^/]+)/.exec(url)?.[1];
      if (host && host !== GIT_HOST) io.err(`Cloning into '${url.split('/').pop()!.replace(/\.git$/, '')}'...\nfatal: unable to access '${url}': Could not resolve host: ${host}\n`);
      else io.err(`Cloning into '${url.split('/').pop()!.replace(/\.git$/, '')}'...\nremote: Repository not found.\nfatal: repository '${url}' not found\n`);
      return 128;
    }
    const name = pos[1] ?? repo.name;
    const dir = this.fs.resolve(name);
    if (this.fs.exists(dir) && (this.fs.isFile(dir) || this.fs.list(dir).length)) { io.err(`fatal: destination path '${name}' already exists and is not an empty directory.\n`); return 128; }
    const head = this.server.head(repo)!;
    io.out(`Cloning into '${name}'...\n`);
    const objects = repo.commits.size * 2 + head.tree.size;
    io.out(`remote: Enumerating objects: ${objects}, done.\nremote: Counting objects: 100% (${objects}/${objects}), done.\nremote: Compressing objects: 100% (${head.tree.size}/${head.tree.size}), done.\nremote: Total ${objects} (delta 0), reused 0 (delta 0), pack-reused 0\nReceiving objects: 100% (${objects}/${objects}), done.\n`);
    this.fs.mkdirp(dir);
    for (const [p, c] of head.tree) this.fs.write(`${dir}/${p}`, c);
    this.clones.set(dir, { dir, url, repo: repo.name, branch: 'main', head: head.sha, remoteHead: head.sha, index: new Map(head.tree), commits: new Map(repo.commits) });
    return 0;
  }

  /** Staged (index vs HEAD), unstaged (worktree vs index) and untracked paths. */
  changes(wc: WorkingCopy): { staged: [string, string][]; unstaged: [string, string][]; untracked: string[] } {
    const head = this.headTree(wc);
    const work = this.worktree(wc);
    const staged: [string, string][] = [];
    const unstaged: [string, string][] = [];
    const untracked: string[] = [];
    for (const p of new Set([...head.keys(), ...wc.index.keys()])) {
      const h = head.get(p), i = wc.index.get(p);
      if (h === undefined) staged.push(['new file', p]);
      else if (i === undefined) staged.push(['deleted', p]);
      else if (h !== i) staged.push(['modified', p]);
    }
    for (const p of wc.index.keys()) {
      const w = work.get(p);
      if (w === undefined) unstaged.push(['deleted', p]);
      else if (w !== wc.index.get(p)) unstaged.push(['modified', p]);
    }
    for (const p of work.keys()) if (!wc.index.has(p)) untracked.push(p);
    const by = (a: [string, string], b: [string, string]) => a[1].localeCompare(b[1]);
    return { staged: staged.sort(by), unstaged: unstaged.sort(by), untracked: untracked.sort() };
  }

  private rel(wc: WorkingCopy, p: string): string {
    const abs = `${wc.dir}/${p}`;
    const cwd = this.fs.cwd;
    if (abs.startsWith(cwd + '/')) return abs.slice(cwd.length + 1);
    const up = cwd.slice(wc.dir.length).split('/').filter(Boolean).length;
    return '../'.repeat(up) + p;
  }

  private status(wc: WorkingCopy, args: string[], io: GitIO): number {
    const { staged, unstaged, untracked } = this.changes(wc);
    if (args.includes('-s') || args.includes('--short') || args.includes('--porcelain')) {
      const codes = new Map<string, [string, string]>();
      const letter = (k: string) => (k === 'new file' ? 'A' : k === 'deleted' ? 'D' : 'M');
      for (const [k, p] of staged) codes.set(p, [letter(k), ' ']);
      for (const [k, p] of unstaged) codes.set(p, [codes.get(p)?.[0] ?? ' ', letter(k)]);
      for (const p of untracked) codes.set(p, ['?', '?']);
      for (const [p, [x, y]] of [...codes].sort((a, b) => a[0].localeCompare(b[0]))) io.out(`${x === '?' ? C.red + '??' + C.reset : C.green + x + C.reset + C.red + y + C.reset} ${this.rel(wc, p)}\n`);
      return 0;
    }
    let s = `On branch ${wc.branch}\n`;
    const ahead = this.ahead(wc);
    s += ahead ? `Your branch is ahead of 'origin/${wc.branch}' by ${ahead} commit${ahead > 1 ? 's' : ''}.\n  (use "git push" to publish your local commits)\n` : `Your branch is up to date with 'origin/${wc.branch}'.\n`;
    if (staged.length) s += `\nChanges to be committed:\n  (use "git restore --staged <file>..." to unstage)\n${staged.map(([k, p]) => `\t${C.green}${(k + ':').padEnd(12)}${this.rel(wc, p)}${C.reset}\n`).join('')}`;
    if (unstaged.length) s += `\nChanges not staged for commit:\n  (use "git add${unstaged.some(([k]) => k === 'deleted') ? '/rm' : ''} <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n${unstaged.map(([k, p]) => `\t${C.red}${(k + ':').padEnd(12)}${this.rel(wc, p)}${C.reset}\n`).join('')}`;
    if (untracked.length) s += `\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n${untracked.map((p) => `\t${C.red}${this.rel(wc, p)}${C.reset}\n`).join('')}`;
    if (!staged.length && !unstaged.length && !untracked.length) s += '\nnothing to commit, working tree clean\n';
    else if (!staged.length) s += `\n${unstaged.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing added to commit but untracked files present (use "git add" to track)'}\n`;
    io.out(s);
    return 0;
  }

  private diff(wc: WorkingCopy, args: string[], io: GitIO): number {
    const cached = args.includes('--cached') || args.includes('--staged');
    const rest = args.filter((a) => !a.startsWith('-'));
    let a: Tree, b: Tree;
    if (rest.length && /^(HEAD|[0-9a-f]{4,40})/.test(rest[0]) && !this.fs.exists(this.fs.resolve(rest[0]))) {
      const c = this.resolveRev(wc, rest.shift()!);
      if (!c) { io.err(`fatal: ambiguous argument: unknown revision or path not in the working tree.\n`); return 128; }
      a = c.tree;
      b = cached ? wc.index : this.worktree(wc);
    } else if (cached) { a = this.headTree(wc); b = wc.index; }
    else {
      a = wc.index;
      b = new Map();
      const work = this.worktree(wc);
      for (const p of wc.index.keys()) if (work.has(p)) b.set(p, work.get(p)!);
    }
    const sel = this.paths(wc, rest);
    let out = '';
    for (const p of [...new Set([...a.keys(), ...b.keys()])].sort()) if (this.matches(sel, p) && a.get(p) !== b.get(p)) out += unifiedDiff(p, a.get(p), b.get(p));
    io.out(out);
    return 0;
  }

  private add(wc: WorkingCopy, args: string[], io: GitIO): number {
    const pos = args.filter((a) => !a.startsWith('-'));
    if (!pos.length && !args.includes('-A') && !args.includes('--all')) { io.err('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\n'); return 0; }
    const sel = this.paths(wc, args);
    const work = this.worktree(wc);
    if (sel !== 'all') {
      for (const s of sel) {
        const known = [...work.keys(), ...wc.index.keys()].some((p) => this.matches([s], p));
        if (!known) { io.err(`fatal: pathspec '${pos[sel.indexOf(s)] ?? s}' did not match any files\n`); return 128; }
      }
    }
    for (const p of new Set([...work.keys(), ...wc.index.keys()])) {
      if (!this.matches(sel, p)) continue;
      if (work.has(p)) wc.index.set(p, work.get(p)!);
      else wc.index.delete(p);
    }
    return 0;
  }

  private rm(wc: WorkingCopy, args: string[], io: GitIO): number {
    const cached = args.includes('--cached');
    const sel = this.paths(wc, args.filter((a) => a !== '-r'));
    if (sel === 'all') { io.err('usage: git rm [<options>] [--] <file>...\n'); return 129; }
    const hit = [...wc.index.keys()].filter((p) => this.matches(sel, p));
    if (!hit.length) { io.err(`fatal: pathspec '${args.filter((a) => !a.startsWith('-'))[0]}' did not match any files\n`); return 128; }
    for (const p of hit) {
      wc.index.delete(p);
      if (!cached) this.fs.remove(`${wc.dir}/${p}`);
      io.out(`rm '${p}'\n`);
    }
    return 0;
  }

  private restore(wc: WorkingCopy, args: string[], io: GitIO): number {
    const staged = args.includes('--staged') || args.includes('-S');
    const sel = this.paths(wc, args.filter((a) => a !== '--'));
    if (sel !== 'all' && !sel.length) { io.err('fatal: you must specify path(s) to restore\n'); return 128; }
    const head = this.headTree(wc);
    for (const p of new Set([...head.keys(), ...wc.index.keys()])) {
      if (!this.matches(sel, p)) continue;
      if (staged) {
        if (head.has(p)) wc.index.set(p, head.get(p)!);
        else wc.index.delete(p);
      } else if (wc.index.has(p)) this.fs.write(`${wc.dir}/${p}`, wc.index.get(p)!);
    }
    return 0;
  }

  private parseMessage(args: string[]): { message?: string; all: boolean } {
    let message: string | undefined;
    let all = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-m' || a === '--message') message = (message ? message + '\n\n' : '') + (args[++i] ?? '');
      else if (a.startsWith('--message=')) message = a.slice(10);
      else if (a === '-a' || a === '--all') all = true;
      else if (/^-[a-z]+$/.test(a) && a.includes('m')) {
        if (a.includes('a')) all = true;
        message = args[++i] ?? '';
      }
    }
    return { message, all };
  }

  private async commit(wc: WorkingCopy, args: string[], io: GitIO): Promise<number> {
    const { message, all } = this.parseMessage(args);
    if (all) {
      const work = this.worktree(wc);
      for (const p of [...wc.index.keys()]) {
        if (work.has(p)) wc.index.set(p, work.get(p)!);
        else wc.index.delete(p);
      }
    }
    const { staged, unstaged, untracked } = this.changes(wc);
    if (!staged.length) {
      let s = `On branch ${wc.branch}\n`;
      if (unstaged.length) s += `Changes not staged for commit:\n${unstaged.map(([k, p]) => `\t${C.red}${(k + ':').padEnd(12)}${this.rel(wc, p)}${C.reset}\n`).join('')}\nno changes added to commit (use "git add" and/or "git commit -a")\n`;
      else if (untracked.length) s += `Untracked files:\n${untracked.map((p) => `\t${C.red}${this.rel(wc, p)}${C.reset}\n`).join('')}\nnothing added to commit but untracked files present (use "git add" to track)\n`;
      else s += 'nothing to commit, working tree clean\n';
      io.out(s);
      return 1;
    }
    if (message === undefined) { io.err('Aborting commit: this terminal has no editor for commit messages; give one with -m "message".\n'); return 1; }
    if (!message.trim()) { io.err('Aborting commit due to empty commit message.\n'); return 1; }
    const head = this.headTree(wc);
    const c = await makeCommit(wc.index, message, `${this.user.name} <${this.user.email}>`, this.server.clock(), wc.head);
    wc.commits.set(c.sha, c);
    wc.head = c.sha;
    let ins = 0, del = 0;
    const modes: string[] = [];
    for (const [k, p] of staged) {
      const d = countChanges(head.get(p), wc.index.get(p));
      ins += d.ins; del += d.del;
      if (k === 'new file') modes.push(` create mode 100644 ${p}`);
      if (k === 'deleted') modes.push(` delete mode 100644 ${p}`);
    }
    const parts = [`${staged.length} file${staged.length > 1 ? 's' : ''} changed`];
    if (ins) parts.push(`${ins} insertion${ins > 1 ? 's' : ''}(+)`);
    if (del) parts.push(`${del} deletion${del > 1 ? 's' : ''}(-)`);
    io.out(`[${wc.branch} ${c.sha.slice(0, 7)}] ${message.split('\n')[0]}\n ${parts.join(', ')}\n${modes.map((m) => m + '\n').join('')}`);
    return 0;
  }

  private async push(wc: WorkingCopy, args: string[], io: GitIO): Promise<number> {
    const repo = this.server.repos.get(wc.repo);
    if (!repo) { io.err(`fatal: repository '${wc.url}' not found\n`); return 128; }
    const remote = repo.branches.get(wc.branch);
    if (remote === wc.head) { io.err('Everything up-to-date\n'); return 0; }
    // fast-forward only: the remote head must be an ancestor of ours
    let ok = false;
    const sent: Commit[] = [];
    for (let c = wc.commits.get(wc.head); c; c = c.parent ? wc.commits.get(c.parent) : undefined) {
      if (c.sha === remote) { ok = true; break; }
      sent.push(c);
    }
    if (!ok && remote) {
      io.err(`To ${wc.url}\n ${C.red}! [rejected]${C.reset}        ${wc.branch} -> ${wc.branch} (fetch first)\nerror: failed to push some refs to '${wc.url}'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. Integrate the remote changes (e.g. 'git pull') before pushing again.\n`);
      return 1;
    }
    const n = sent.length * 3;
    io.err(`Enumerating objects: ${n + 2}, done.\nCounting objects: 100% (${n + 2}/${n + 2}), done.\nDelta compression using up to 4 threads\nCompressing objects: 100% (${n}/${n}), done.\nWriting objects: 100% (${n}/${n}), ${(n * 0.21 + 0.3).toFixed(2)} KiB | ${(n * 0.21 + 0.3).toFixed(2)} MiB/s, done.\nTotal ${n} (delta ${sent.length}), reused 0 (delta 0), pack-reused 0\n`);
    for (const c of sent) repo.commits.set(c.sha, c);
    repo.branches.set(wc.branch, wc.head);
    const old = wc.remoteHead;
    wc.remoteHead = wc.head;
    io.err(`To ${wc.url}\n   ${old.slice(0, 7)}..${wc.head.slice(0, 7)}  ${wc.branch} -> ${wc.branch}\n`);
    void args;
    return 0;
  }

  private pull(wc: WorkingCopy, sub: string, io: GitIO): number {
    const repo = this.server.repos.get(wc.repo)!;
    const remote = repo.branches.get(wc.branch)!;
    for (const [k, c] of repo.commits) wc.commits.set(k, c);
    if (sub === 'fetch') { if (remote !== wc.remoteHead) io.err(`From ${wc.url}\n   ${wc.remoteHead.slice(0, 7)}..${remote.slice(0, 7)}  ${wc.branch}     -> origin/${wc.branch}\n`); wc.remoteHead = remote; return 0; }
    if (remote === wc.head) { io.out('Already up to date.\n'); wc.remoteHead = remote; return 0; }
    let ff = false;
    for (let c = wc.commits.get(remote); c; c = c.parent ? wc.commits.get(c.parent) : undefined) if (c.sha === wc.head) { ff = true; break; }
    if (!ff) { io.err('fatal: Not possible to fast-forward, aborting.\n'); return 128; }
    const { staged, unstaged } = this.changes(wc);
    if (staged.length || unstaged.length) { io.err('error: Your local changes to the following files would be overwritten by merge. Please commit your changes or stash them before you merge.\nAborting\n'); return 1; }
    const from = this.headTree(wc);
    const to = wc.commits.get(remote)!.tree;
    for (const p of from.keys()) if (!to.has(p)) this.fs.remove(`${wc.dir}/${p}`);
    for (const [p, c] of to) this.fs.write(`${wc.dir}/${p}`, c);
    io.out(`Updating ${wc.head.slice(0, 7)}..${remote.slice(0, 7)}\nFast-forward\n`);
    wc.head = remote;
    wc.remoteHead = remote;
    wc.index = new Map(to);
    return 0;
  }

  private resolveRev(wc: WorkingCopy, rev: string): Commit | undefined {
    const m = /^(HEAD|origin\/main|main|[0-9a-f]{4,40})((?:~\d*|\^)*)$/.exec(rev);
    if (!m) return undefined;
    let sha: string | undefined = m[1] === 'HEAD' || m[1] === 'main' ? wc.head : m[1] === 'origin/main' ? wc.remoteHead : [...wc.commits.keys()].find((k) => k.startsWith(m[1]));
    for (const step of m[2].match(/~\d*|\^/g) ?? []) {
      const times = step === '^' || step === '~' ? 1 : Number(step.slice(1));
      for (let i = 0; i < times && sha; i++) sha = wc.commits.get(sha)?.parent;
    }
    return sha ? wc.commits.get(sha) : undefined;
  }

  private decorate(wc: WorkingCopy, sha: string): string {
    const refs: string[] = [];
    if (sha === wc.head) refs.push(`${C.boldCyan}HEAD -> ${C.boldGreen}${wc.branch}${C.reset}`);
    if (sha === wc.remoteHead) refs.push(`${C.boldRed}origin/${wc.branch}${C.reset}`, `${C.boldRed}origin/HEAD${C.reset}`);
    return refs.length ? ` ${C.yellow}(${C.reset}${refs.join(`${C.yellow}, ${C.reset}`)}${C.yellow})${C.reset}` : '';
  }

  private log(wc: WorkingCopy, args: string[], io: GitIO): number {
    const oneline = args.includes('--oneline');
    let max = Infinity;
    for (let i = 0; i < args.length; i++) {
      const m = /^-n?(\d+)$/.exec(args[i]);
      if (m) max = Number(m[1]);
      if (args[i] === '-n') max = Number(args[++i]);
    }
    let out = '';
    let n = 0;
    for (let c = wc.commits.get(wc.head); c && n < max; c = c.parent ? wc.commits.get(c.parent) : undefined, n++) {
      if (oneline) out += `${C.yellow}${c.sha.slice(0, 7)}${C.reset}${this.decorate(wc, c.sha)} ${c.message.split('\n')[0]}\n`;
      else out += `${C.yellow}commit ${c.sha}${C.reset}${this.decorate(wc, c.sha)}\nAuthor: ${c.author}\nDate:   ${new Date(c.time).toUTCString().replace(/ GMT$/, ' +0000')}\n\n${c.message.split('\n').map((l) => '    ' + l).join('\n')}\n\n`;
    }
    io.out(out);
    return 0;
  }

  private show(wc: WorkingCopy, args: string[], io: GitIO): number {
    const c = this.resolveRev(wc, args.find((a) => !a.startsWith('-')) ?? 'HEAD');
    if (!c) { io.err('fatal: bad revision\n'); return 128; }
    const p = c.parent ? wc.commits.get(c.parent)?.tree ?? new Map<string, string>() : new Map<string, string>();
    let out = `${C.yellow}commit ${c.sha}${C.reset}${this.decorate(wc, c.sha)}\nAuthor: ${c.author}\nDate:   ${new Date(c.time).toUTCString().replace(/ GMT$/, ' +0000')}\n\n${c.message.split('\n').map((l) => '    ' + l).join('\n')}\n\n`;
    for (const path of [...new Set([...p.keys(), ...c.tree.keys()])].sort()) if (p.get(path) !== c.tree.get(path)) out += unifiedDiff(path, p.get(path), c.tree.get(path));
    io.out(out);
    return 0;
  }

  private async revert(wc: WorkingCopy, args: string[], io: GitIO): Promise<number> {
    const c = this.resolveRev(wc, args.find((a) => !a.startsWith('-')) ?? '');
    if (!c) { io.err('usage: git revert <commit>\n'); return 129; }
    const { staged, unstaged } = this.changes(wc);
    if (staged.length || unstaged.length) { io.err('error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.\nfatal: revert failed\n'); return 128; }
    const parent = c.parent ? wc.commits.get(c.parent)!.tree : new Map<string, string>();
    const tree = new Map(this.headTree(wc));
    for (const p of new Set([...parent.keys(), ...c.tree.keys()])) {
      if (parent.get(p) === c.tree.get(p)) continue;
      if (parent.has(p)) tree.set(p, parent.get(p)!);
      else tree.delete(p);
    }
    for (const p of this.headTree(wc).keys()) if (!tree.has(p)) this.fs.remove(`${wc.dir}/${p}`);
    for (const [p, v] of tree) this.fs.write(`${wc.dir}/${p}`, v);
    wc.index = new Map(tree);
    const subject = c.message.split('\n')[0];
    const msg = `Revert "${subject}"\n\nThis reverts commit ${c.sha}.`;
    const before = this.headTree(wc);
    const r = await makeCommit(tree, msg, `${this.user.name} <${this.user.email}>`, this.server.clock(), wc.head);
    wc.commits.set(r.sha, r);
    wc.head = r.sha;
    const files = [...new Set([...before.keys(), ...tree.keys()])].filter((p) => before.get(p) !== tree.get(p));
    io.out(`[${wc.branch} ${r.sha.slice(0, 7)}] Revert "${subject}"\n ${files.length} file${files.length === 1 ? '' : 's'} changed\n`);
    return 0;
  }
}

export { HOME };
