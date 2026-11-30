import { expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseCi } from '../../git-cicd/ci/config';
import { jobScript } from './ci';

it('reuses repository objects and provider cache without leaking files between jobs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dt-ci-cache-'));
  try {
    // A tiny repository of its own: the test must not depend on how this checkout was made
    // (a copy without .git, a shallow clone in CI, a worktree).
    const repo = join(dir, 'origin');
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=lab', '-c', 'user.email=lab@example.com', '-c', 'init.defaultBranch=main', ...args], { cwd: repo, encoding: 'utf8' }).trim();
    await mkdir(repo);
    await writeFile(join(repo, 'main.tf'), 'terraform {}\n');
    git('init', '-q');
    git('add', 'main.tf');
    git('commit', '-q', '-m', 'init');
    const sha = git('rev-parse', 'HEAD');
    const pipeline = { repo: 'test', sha, env: { TF_PLUGIN_CACHE_DIR: join(dir, 'providers') } };
    const first = parseCi('first:\n  script:\n    - touch stray\n    - touch "$TF_PLUGIN_CACHE_DIR/provider"\n').config!.jobs[0];
    const second = parseCi('second:\n  script:\n    - test ! -e stray\n    - test -e "$TF_PLUGIN_CACHE_DIR/provider"\n').config!.jobs[0];
    for (const job of [first, second]) {
      const script = jobScript(pipeline, job, join(dir, 'work'), repo, join(dir, 'artifacts'));
      expect(execFileSync('sh', ['-c', script], { encoding: 'utf8', timeout: 30_000, maxBuffer: 1_000_000 })).toContain('Job succeeded');
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});
