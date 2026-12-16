// Reuse the profession's Git object model and CLI; only the shell adapter is new.
import { GitCli, GitServer } from '../../cloudlab/gitops/git';
import { HOME, MemFS } from '../../cloudlab/gitops/fs';
import { registerCommand, registerFacts, registerState } from '../ext';

export class RepositoryWorkspace {
  readonly fs = new MemFS();
  readonly server = new GitServer();
  readonly git = new GitCli(this.server, this.fs);
  private restoredFiles = false;
  private homeFiles?: () => Record<string, string>;
  bindFiles(files: () => Record<string, string>): void { this.homeFiles = files; if (this.restoredFiles) { this.pushFiles(files()); this.restoredFiles = false; } }
  private seeded?: Promise<unknown>;
  ready(): Promise<unknown> {
    return this.seeded ??= this.server.repos.has('team') ? Promise.resolve() : this.server.seed('team', { 'README.md': '# Team applications\n' }, 'Initialize team repository', 'Academy Team <team@example.org>');
  }
  path(file: string): string {
    const abs = this.fs.resolve(file);
    if (!abs.startsWith(HOME + '/')) throw new Error('path must be inside the home directory');
    return abs.slice(HOME.length + 1);
  }
  pullFiles(files: Record<string, string>): void {
    this.fs.files.clear();
    for (const [p, text] of Object.entries(files)) this.fs.write(`${HOME}/${p}`, text);
  }
  pushFiles(files: Record<string, string>): void {
    for (const p of Object.keys(files)) delete files[p];
    for (const [p, text] of this.fs.files) if (p.startsWith(HOME + '/')) files[p.slice(HOME.length + 1)] = text;
  }
  async save(): Promise<unknown> {
    await this.ready();
    if (this.homeFiles) this.pullFiles(this.homeFiles());
    return structuredClone({ repos: this.server.repos, clones: this.git.clones, user: this.git.user, files: this.fs.files, dirs: this.fs.dirs, cwd: this.fs.cwd });
  }
  async load(data: unknown): Promise<void> {
    const s = data as Awaited<ReturnType<typeof this.snapshot>>;
    if (!(s?.repos instanceof Map) || !(s.clones instanceof Map)) throw new Error('invalid Git state');
    this.server.repos.clear(); this.git.clones.clear(); this.fs.files.clear(); this.fs.dirs.clear();
    for (const [k, v] of s.repos) this.server.repos.set(k, v);
    for (const [k, v] of s.clones) this.git.clones.set(k, v);
    for (const [k, v] of s.files) this.fs.files.set(k, v);
    for (const p of s.dirs) this.fs.dirs.add(p);
    this.git.user = s.user; this.fs.cwd = s.cwd;
    this.seeded = Promise.resolve();
    if (this.homeFiles) this.pushFiles(this.homeFiles());
    else this.restoredFiles = true;
  }
  private snapshot() { return { repos: this.server.repos, clones: this.git.clones, user: this.git.user, files: this.fs.files, dirs: this.fs.dirs, cwd: this.fs.cwd }; }
}
export const workspace = new RepositoryWorkspace();
registerState('e4-git', workspace);
async function run(cmd: string, files: Record<string, string>, args: string[], io: { out(s: string): void; err(s: string): void }, _env: Record<string, string>): Promise<number> {
  await workspace.ready();
  workspace.pullFiles(files);
  try {
    if (cmd === 'git') {
      const before = workspace.fs.cwd;
      try {
        if (args[0] === '-C') { workspace.fs.cwd = workspace.fs.resolve(args[1]); args = args.slice(2); }
        return await workspace.git.run(args, io);
      } finally { workspace.fs.cwd = before; }
    }
    if (cmd === 'pwd') { io.out(`${workspace.fs.cwd}\n`); return 0; }
    if (cmd === 'cd') {
      const p = workspace.fs.resolve(args[0] ?? '~');
      if (!workspace.fs.isDir(p) || (p !== HOME && !p.startsWith(HOME + '/'))) throw new Error(`cd: ${args[0]}: No such directory`);
      workspace.fs.cwd = p; return 0;
    }
    for (const p of args.filter((a) => !a.startsWith('-'))) {
      const abs = `${HOME}/${workspace.path(p)}`;
      if (cmd === 'mkdir') workspace.fs.mkdirp(abs);
      else if (!workspace.fs.remove(abs, args.includes('-r') || args.includes('-rf'))) throw new Error(`rm: ${p}: No such file or directory`);
    }
    return 0;
  } catch (e) { io.err(`${(e as Error).message}\n`); return 1; }
  finally { workspace.pushFiles(files); }
}
for (const cmd of ['git', 'cd', 'pwd', 'mkdir', 'rm']) registerCommand({ names: [cmd], run: (ctx, args, io, env) => run(cmd, ctx.files(), args, io, env) });
registerFacts('e4-git', async () => {
  await workspace.ready();
  const { tenantClusters } = await import('../tenantk8s/controller');
  const applied = (await Promise.all([...tenantClusters.values()].map(async (c) => {
    const list = await c.runtime.client.getOr('/apis/kustomize.toolkit.fluxcd.io/v1/kustomizations');
    return (list?.items ?? []).map((k: any) => ({ cluster: `${c.ns}/${c.name}`, ns: k.metadata.namespace, name: k.metadata.name, revision: k.status?.lastAppliedRevision ?? '', ready: k.status?.conditions?.some((x: any) => x.type === 'Ready' && x.status === 'True') ?? false }));
  }))).flat();
  return { git: { applied, commits: [...workspace.server.repos.values()].flatMap((repo) => [...repo.commits.values()].map((c) => ({ repo: repo.name, sha: c.sha, message: c.message, files: Object.fromEntries(c.tree) }))) } };
});
