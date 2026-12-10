// The GitOps part of the Cloud-90 lab: a git server in the tab with the
// duckeats repository, the git command line on an in-memory home directory
// (with ls, cat, cd, pwd, mkdir, rm, touch, sed -i and the edit editor),
// and Flux (CRDs, the flux command, the source and kustomize controllers)
// against the real kube-apiserver.

import type { CmdIO, Command, Lab, LabModule } from '../types';
import { FluxControllers } from './controllers';
import { FLUX_NS, KUSTOMIZE, SOURCE } from './crds';
import { Editor } from './editor';
import { FluxCli } from './flux-cli';
import { MemFS, parseSubst, sedLines } from './fs';
import { GitCli, GitServer } from './git';
import { DUCKEATS_FILES } from './seed';

/**
 * Raw keyboard access a terminal can give a command (for the editor). The
 * shell passes it on the CmdIO when it supports full-screen programs: keys()
 * delivers every chunk the terminal sends until the returned function is
 * called.
 */
export interface TtyIO extends CmdIO {
  keys?(onData: (data: string) => void): () => void;
}

export interface Gitops {
  fs: MemFS;
  server: GitServer;
  git: GitCli;
  controllers: FluxControllers;
  flux: FluxCli;
  commands: Record<string, Command>;
  facts(): Promise<Record<string, unknown>>;
  stop(): void;
}

export const REPO_URL = 'http://git.lab/duckeats.git';

/** Builds the module's state and commands; start() registers them with the lab. */
export async function createGitops(lab: Pick<Lab, 'kube' | 'log' | 'clock'>, opts: { waitMs?: number } = {}): Promise<Gitops> {
  const fs = new MemFS();
  const server = new GitServer(() => lab.clock());
  await server.seed('duckeats', DUCKEATS_FILES, 'Add duckeats manifests');
  const git = new GitCli(server, fs);
  const controllers = new FluxControllers(lab.kube, server, () => lab.clock(), (s) => lab.log(s));
  const flux = new FluxCli(lab.kube, controllers, opts.waitMs);

  const nofile = (cmd: string, p: string, io: CmdIO) => { io.err(`${cmd}: ${p}: No such file or directory\n`); return 1; };

  const commands: Record<string, Command> = {
    git: (args, io) => git.run(args, io),
    flux: (args, io) => flux.run(args, io),
    pwd: async (_a, io) => { io.out(fs.cwd + '\n'); return 0; },
    cd: async (args, io) => {
      const p = fs.resolve(args[0] ?? '~');
      if (!fs.isDir(p)) { io.err(`cd: ${args[0]}: ${fs.isFile(p) ? 'Not a directory' : 'No such file or directory'}\n`); return 1; }
      fs.cwd = p;
      return 0;
    },
    ls: async (args, io) => {
      const long = args.some((a) => /^-[a-zA-Z]*l/.test(a));
      const all = args.some((a) => /^-[a-zA-Z]*a/.test(a));
      const targets = args.filter((a) => !a.startsWith('-'));
      let code = 0;
      for (const t of targets.length ? targets : ['.']) {
        const p = fs.resolve(t);
        if (fs.isFile(p)) { io.out(long ? `-rw-r--r-- 1 student student ${String(fs.read(p)!.length).padStart(5)} Dec 10 09:00 ${t}\n` : t + '\n'); continue; }
        if (!fs.isDir(p)) { io.err(`ls: cannot access '${t}': No such file or directory\n`); code = 2; continue; }
        if (targets.length > 1) io.out(`${t}:\n`);
        const names = fs.list(p);
        if (all && git.wcAt(p)?.dir === p) names.unshift('.git/');
        if (all) names.unshift('./', '../');
        if (long) {
          io.out(`total ${names.length * 4}\n`);
          for (const n of names) {
            const dir = n.endsWith('/');
            const size = dir ? 4096 : fs.read(`${p}/${n}`)?.length ?? 0;
            io.out(`${dir ? 'drwxr-xr-x 2' : '-rw-r--r-- 1'} student student ${String(size).padStart(5)} Dec 10 09:00 ${dir ? `\x1b[1;34m${n.slice(0, -1)}\x1b[0m` : n}\n`);
          }
        } else if (names.length) io.out(names.map((n) => (n.endsWith('/') ? `\x1b[1;34m${n.slice(0, -1)}\x1b[0m` : n)).join('  ') + '\n');
      }
      return code;
    },
    cat: async (args, io) => {
      const files = args.filter((a) => !a.startsWith('-') || a === '-');
      if (!files.length && io.stdin !== undefined) { io.out(io.stdin); return 0; }
      let code = 0;
      for (const f of files) {
        const p = fs.resolve(f);
        if (fs.isDir(p)) { io.err(`cat: ${f}: Is a directory\n`); code = 1; continue; }
        const c = fs.read(p);
        if (c === undefined) code = nofile('cat', f, io);
        else io.out(c);
      }
      return code;
    },
    mkdir: async (args, io) => {
      for (const d of args.filter((a) => !a.startsWith('-'))) {
        const p = fs.resolve(d);
        if (fs.exists(p) && !args.includes('-p')) { io.err(`mkdir: cannot create directory '${d}': File exists\n`); return 1; }
        fs.mkdirp(p);
      }
      return 0;
    },
    touch: async (args) => {
      for (const f of args.filter((a) => !a.startsWith('-'))) { const p = fs.resolve(f); if (!fs.exists(p)) fs.write(p, ''); }
      return 0;
    },
    rm: async (args, io) => {
      const rec = args.some((a) => /^-[a-zA-Z]*[rR]/.test(a));
      const force = args.some((a) => /^-[a-zA-Z]*f/.test(a));
      let code = 0;
      for (const f of args.filter((a) => !a.startsWith('-'))) {
        const p = fs.resolve(f);
        if (fs.isDir(p) && !rec) { io.err(`rm: cannot remove '${f}': Is a directory\n`); code = 1; continue; }
        if (!fs.remove(p, rec)) {
          if (!force) { io.err(`rm: cannot remove '${f}': No such file or directory\n`); code = 1; }
          continue;
        }
        for (const [dir] of git.clones) if (p === dir) git.clones.delete(dir);
      }
      return code;
    },
    sed: async (args, io) => {
      let inPlace = false;
      const scripts: string[] = [];
      const files: string[] = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-i' || a.startsWith('-i') && a.length > 2 && !a.startsWith('-i.')) inPlace = true;
        else if (a.startsWith('-i.') || a === '--in-place') inPlace = true;
        else if (a === '-e') scripts.push(args[++i] ?? '');
        else if (a === '-E' || a === '-r') continue;
        else if (!scripts.length && !a.startsWith('-')) scripts.push(a);
        else if (!a.startsWith('-')) files.push(a);
      }
      if (!scripts.length) { io.err('Usage: sed [-i] -e script [file...]\n'); return 1; }
      const subs: { re: RegExp; repl: string }[] = [];
      for (const s of scripts) {
        const p = parseSubst(s);
        if (typeof p === 'string') { io.err(p + '\n'); return 1; }
        subs.push(p);
      }
      const apply = (t: string) => subs.reduce((acc, s) => sedLines(acc, s), t);
      if (!files.length) {
        if (io.stdin === undefined) { io.err('sed: no input files\n'); return 1; }
        io.out(apply(io.stdin));
        return 0;
      }
      for (const f of files) {
        const p = fs.resolve(f);
        const c = fs.read(p);
        if (c === undefined) { io.err(`sed: can't read ${f}: No such file or directory\n`); return 2; }
        if (inPlace) fs.write(p, apply(c));
        else io.out(apply(c));
      }
      return 0;
    },
    edit: async (args, io) => {
      const f = args.find((a) => !a.startsWith('-'));
      if (!f) { io.err('usage: edit <file>\n'); return 1; }
      const p = fs.resolve(f);
      if (fs.isDir(p)) { io.err(`edit: ${f}: Is a directory\n`); return 1; }
      const tty = io as TtyIO;
      if (!tty.keys) {
        // Not a full-screen terminal: take the new content from standard input (edit file <<EOF ... EOF).
        if (io.stdin === undefined) { io.err(`edit: this terminal cannot run a full-screen editor; change the file with sed -i 's/old/new/' ${f}\n`); return 1; }
        fs.write(p, io.stdin);
        return 0;
      }
      const ed = new Editor(fs.read(p) ?? '', f, io.cols, io.rows, !fs.isFile(p));
      io.out('\x1b[?1049h\x1b[2J');
      io.out(ed.render());
      return await new Promise<number>((resolve) => {
        const finish = () => { stop(); io.out('\x1b[2J\x1b[H\x1b[?1049l'); resolve(0); };
        const stop = tty.keys!((data) => {
          ed.cols = io.cols;
          ed.rows = io.rows;
          const r = ed.feed(data, (text) => fs.write(p, text));
          if (r) finish();
          else io.out(ed.render());
        });
        io.signal.addEventListener('abort', finish, { once: true });
      });
    },
  };
  commands.nano = commands.edit;
  commands.vi = commands.edit;
  commands.vim = commands.edit;

  const facts = async (): Promise<Record<string, unknown>> => {
    const repo = server.repos.get('duckeats')!;
    const head = server.head(repo)!;
    const wc = [...git.clones.values()].find((c) => c.repo === 'duckeats');
    const status = wc ? git.changes(wc) : undefined;
    const gr = await lab.kube.getOr(`/apis/${SOURCE}/namespaces/${FLUX_NS}/gitrepositories/duckeats`).catch(() => undefined);
    const ks = await lab.kube.getOr(`/apis/${KUSTOMIZE}/namespaces/${FLUX_NS}/kustomizations/duckeats`).catch(() => undefined);
    const rdy = (o: { status?: { conditions?: { type: string; status: string }[] } } | undefined) => o?.status?.conditions?.find((c) => c.type === 'Ready')?.status === 'True';
    const kust = head.tree.get('kustomization.yaml') ?? '';
    const hpa = head.tree.get('hpa.yaml') ?? '';
    return {
      repoHead: head.sha,
      repoRevision: `main@sha1:${head.sha}`,
      commits: repo.commits.size,
      lastCommitMessage: head.message,
      lastCommitAuthor: head.author,
      cloned: !!wc,
      cloneDir: wc?.dir,
      localHead: wc?.head,
      unpushedCommits: wc ? wc.head !== wc.remoteHead : false,
      dirtyFiles: status ? [...status.staged, ...status.unstaged].map(([, p]) => p).concat(status.untracked) : [],
      deploymentReplicasInGit: /^\s*replicas:\s*(\d+)/m.exec(head.tree.get('deployment.yaml') ?? '')?.[1] ?? null,
      hpaEnabledInGit: /^\s*-\s*hpa\.ya?ml/m.test(kust) && /^kind:\s*HorizontalPodAutoscaler/m.test(hpa),
      fluxInstalled: await controllers.installed().catch(() => false),
      gitRepositoryReady: rdy(gr),
      gitRepositoryRevision: gr?.status?.artifact?.revision ?? null,
      kustomizationReady: rdy(ks),
      kustomizationRevision: ks?.status?.lastAttemptedRevision ?? null,
      lastAppliedRevision: ks?.status?.lastAppliedRevision ?? null,
      appliedHead: ks?.status?.lastAppliedRevision === `main@sha1:${head.sha}`,
      inventory: (ks?.status?.inventory?.entries ?? []).map((e: { id: string }) => e.id),
      driftCorrections: controllers.stats.driftCorrections,
      lastDrift: controllers.stats.lastDrift ?? null,
      prunes: controllers.stats.prunes,
    };
  };

  return { fs, server, git, controllers, flux, commands, facts, stop: () => controllers.stop() };
}

const HELP: Record<string, string> = {
  git: 'git clone|status|diff|add|commit|push|pull|log|show|revert  work with the duckeats repository (http://git.lab/duckeats.git)',
  flux: 'flux install|create|get|reconcile|suspend|resume|events      Flux, the GitOps controllers',
  edit: 'edit <file>             a full-screen editor (Ctrl-S save, Ctrl-X exit)',
  nano: 'nano <file>             the same editor as edit',
  vi: 'vi <file>               the same editor as edit',
  vim: 'vim <file>              the same editor as edit',
  sed: "sed -i 's/old/new/' <file>  replace text in a file",
  ls: 'ls [-la] [dir]          list files',
  cat: 'cat <file>              print a file',
  cd: 'cd <dir>                change directory',
  pwd: 'pwd                     print the current directory',
  mkdir: 'mkdir [-p] <dir>        make a directory',
  touch: 'touch <file>            create an empty file',
  rm: 'rm [-rf] <path>         remove files',
};

let current: Gitops | undefined;

/** The running module (for the platform shell's prompt: gitops().fs.pretty()). */
export function gitops(): Gitops | undefined {
  return current;
}

export const startGitopsModule: LabModule = {
  name: 'gitops',
  async start(lab: Lab): Promise<void> {
    const g = await createGitops(lab);
    current = g;
    for (const [name, fn] of Object.entries(g.commands)) {
      try {
        lab.command(name, fn, HELP[name] ?? name);
      } catch (e) {
        // another module registered a command of the same name first (a shell builtin); keep theirs
        lab.log(`gitops: command ${name} not registered: ${String(e)}`);
      }
    }
    lab.facts('gitops', g.facts);
    g.controllers.start(1000);
  },
};
