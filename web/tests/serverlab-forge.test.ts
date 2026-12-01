// The server lab's training forge and runner (engine/serverlab/forge.ts,
// ci.ts): the simulator's commits are written as Git writes them, so a real
// Git reads them back with the same files, history and authors, and their
// ids are mapped both ways; a push of the learner's Git reaches the
// environment's forge before the pipeline starts, and the pipeline's jobs go
// to the environment's runner.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import '../src/core/registry';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';
import { ForgeProject, forgeRemote } from '../src/blocks/git-cicd/git/forge';
import { jobExecutor, type JobHost, type JobSpec } from '../src/blocks/git-cicd/ci/run';
import { a7Setup, A7_GOOD_CI } from '../src/blocks/git-cicd/content/cicd-k8s';
import { ServerForge } from '../src/engine/serverlab/forge';
import { ci } from '../src/blocks/git-cicd/content/common';

const hasGit = (() => { try { execFileSync('git', ['--version']); return true; } catch { return false; } })();

/** An exec that keeps the objects the forge writes and answers every script with success. */
function capture() {
  const objects = new Map<string, Buffer>();
  const scripts: string[] = [];
  const exec = async (cmd: string, stdin = '') => {
    scripts.push(cmd);
    for (const line of stdin.split('\n').filter(Boolean)) {
      const [oid, data] = line.split(' ');
      objects.set(oid, inflateSync(Buffer.from(data, 'base64')));
    }
    return { out: '', err: '', exit: 0 };
  };
  return { objects, scripts, exec };
}

describe('the server lab forge', () => {
  it('writes the simulator\'s commits as Git objects with their own ids, and maps them back', async () => {
    const m = await createSimMachine(a7Setup({ ci: A7_GOOD_CI }));
    await m.exec('cd ~/site');
    await m.exec('mkdir -p docs && echo "# Notes" > docs/notes.md && git add docs && git commit -q -m "Notes" && git tag v1');
    const forgeSim = new ForgeProject(m.rootFs, 'team/site');
    // The push target is the simulator's forge: take its tip into the forge's repository first.
    await m.exec('git push -q origin main v1');
    const c = capture();
    const forge = new ServerForge(c.exec);
    await forge.sync(forgeSim);
    for (const [oid, raw] of c.objects) expect(createHash('sha1').update(raw).digest('hex')).toBe(oid);
    const simHead = forgeSim.repo.branches().get('main')!;
    const realHead = forge.realOf(simHead);
    expect(realHead).not.toBe(simHead);
    expect(forge.simOf(realHead)).toBe(simHead);
    expect(forge.mapText(`revision: ${realHead}`)).toBe(`revision: ${simHead}`);
    const refs = c.scripts[c.scripts.length - 1];
    expect(refs).toContain(`update refs/heads/main ${realHead}`);
    expect(refs).toContain('refs/tags/v1');
    expect(refs).toContain('push -q --mirror --force');
    // A second sync of the same project writes nothing again.
    const before = c.objects.size;
    c.objects.clear();
    await forge.sync(forgeSim);
    expect(c.objects.size).toBe(0);
    expect(before).toBeGreaterThan(5);
    if (!hasGit) return;
    // Real Git reads the objects: a valid history with the simulator's files.
    const dir = mkdtempSync(join(tmpdir(), 'dt-forge-'));
    execFileSync('git', ['init', '-q', '--bare', dir]);
    const c2 = capture();
    await new ServerForge(c2.exec).sync(forgeSim);
    for (const [oid, raw] of c2.objects) {
      const d = join(dir, 'objects', oid.slice(0, 2));
      if (!existsSync(d)) mkdirSync(d);
      const { deflateSync } = await import('node:zlib');
      writeFileSync(join(d, oid.slice(2)), deflateSync(raw));
    }
    execFileSync('git', ['-C', dir, 'update-ref', 'refs/heads/main', realHead]);
    execFileSync('git', ['-C', dir, 'fsck', '--strict', '--no-dangling'], { stdio: 'pipe' });
    const log = execFileSync('git', ['-C', dir, 'log', '--format=%an|%s', 'main'], { encoding: 'utf8' }).trim().split('\n');
    expect(log[0]).toBe('Ada Lovelace|Notes');
    expect(execFileSync('git', ['-C', dir, 'show', 'main:docs/notes.md'], { encoding: 'utf8' })).toBe('# Notes\n');
    expect(execFileSync('git', ['-C', dir, 'show', 'main:.gitlab-ci.yml'], { encoding: 'utf8' })).toBe(A7_GOOD_CI);
  });

  it('carries a push to the remote forge before the pipeline, and runs the jobs on the remote runner', async () => {
    const m = await createSimMachine(a7Setup({ ci: A7_GOOD_CI, kubeconfigVar: true }));
    const order: string[] = [];
    forgeRemote(m).remote = {
      sync: async (f) => void order.push(`sync ${f.project}`),
      pushed: async () => { order.push('pushed'); return []; },
    };
    const ran: string[] = [];
    jobExecutor(m).executor = {
      host: async (job: JobSpec): Promise<JobHost> => {
        order.push(`job ${job.id}`);
        expect(job.env.KUBECONFIG).toBe('/builds/team/site.tmp/KUBECONFIG');
        const files = new Map<string, string>();
        return {
          write: (p, t) => void files.set(p, t),
          read: async (p) => files.get(p),
          list: async () => [],
          exec: async (line) => {
            ran.push(line);
            if (line.startsWith('docker push')) job.pushImage('registry.forge.edu/team/site', job.env.CI_COMMIT_SHORT_SHA, 'trainer/web:1.1');
            return { out: `ran ${line.split(' ')[0]}\n`, exit: 0 };
          },
          dispose: () => undefined,
        };
      },
    };
    await m.exec('cd ~/site');
    await m.exec('git commit -q --allow-empty -m deploy');
    await m.exec('git push -q');
    expect(order[0]).toBe('sync team/site');
    expect(order[order.length - 1]).toBe('pushed');
    expect(order.filter((x) => x.startsWith('job')).length).toBe(2);
    expect(ran).toContain('kubectl rollout status deployment/web --timeout=120s');
    const facts = await m.facts();
    const pipeline = ci(facts)!.pipelines.at(-1)!;
    expect(pipeline.jobs.map((j) => `${j.name}=${j.status}`)).toEqual(['build-image=success', 'deploy_staging=success', 'rollback_staging=skipped']);
    expect(stripAnsi(pipeline.jobs[1].log)).toContain('ran kubectl');
    expect(ci(facts)!.registry.some((r) => r.tag === pipeline.sha.slice(0, 8))).toBe(true);
  });
});
