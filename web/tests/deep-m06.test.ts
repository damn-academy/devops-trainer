// Module 6 of the course `deep`: the structure of the module, the order of
// concepts, the reference solutions of the real-machine labs, the exam and
// the presenter layer.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section, Task, TerminalSetup } from '../src/core/types';
import { evaluateCheck } from '../src/core/check';
import { createSimMachine } from '../src/engine/terminal/shell';
import { M06_EXAM } from '../src/blocks/deep/m06/exam';
import { DEEP_LESSONS, DEEP_MODULES } from '../src/blocks/deep';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { M06_LESSONS, M06_MODULE, M06_PRACTICE, M06_THEORY } from '../src/blocks/deep/m06';
import { M06_CONCEPTS } from '../src/blocks/deep/m06/concepts';
import { PRESENTER } from '../src/blocks/deep/m06/presenter';
import type { DeepLabProps } from '../src/blocks/deep/lab';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { SOL_M06 } from './deep-sol-m06';

function labOf(s: Section): DeepLabProps | null {
  if (s.kind !== 'widget') return null;
  const p = s.props as Record<string, unknown>;
  return (s.widget === 'deep.step' ? p.lab : s.widget === 'linux.lab' ? p : null) as DeepLabProps | null;
}

describe('module 6: one course module', () => {
  const all = M06_LESSONS;

  it('is a module of the course deep: theory, practice lessons, the final lesson, the exam', () => {
    expect(DEEP_MODULES).toContain(M06_MODULE);
    expect(M06_MODULE.title.ru).toMatch(/^Модуль 6\. /);
    expect(M06_MODULE.lessons).toEqual([...M06_THEORY, ...M06_PRACTICE].map((l) => l.id).concat('deep.m06.final'));
    for (const l of all) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
    for (const l of M06_PRACTICE) expect(l.id).toMatch(/^deep\.m06\.lab-[a-z]+$/);
  });

  it('links only concepts introduced before it, and no kernel namespace or cgroup controller in the cluster lessons', () => {
    const KERNEL = ['deep.namespace', 'deep.controller'];
    const at = new Map(DEEP_LESSONS.map((l, i) => [l.id, i]));
    for (const l of all) {
      const links = [...JSON.stringify(l.sections).matchAll(/\[\[(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      const used = new Set([...l.uses, ...links]);
      for (const id of used) {
        const c = DEEP_CONCEPTS.find((x) => x.id === id);
        expect(c, `${l.id}: unknown concept ${id}`).toBeDefined();
        expect(at.get(c!.introducedIn)! <= at.get(l.id)!, `${l.id} uses ${id}, introduced later in ${c!.introducedIn}`).toBe(true);
      }
      const cluster = l.sections.some((s) => s.kind === 'terminal');
      // deep.csi-inside works on the node itself: the container runtime gives the container its own
      // mount namespace, so the kernel concept deep.namespace is the right link there.
      const kernel = l.id === 'deep.csi-inside' ? KERNEL.filter((id) => id !== 'deep.namespace') : KERNEL;
      if (cluster) for (const id of kernel) expect(links.includes(id), `${l.id} works in the cluster and links the kernel concept ${id}`).toBe(false);
    }
  });

  it('introduces every concept of the module in a theory lesson of the module, once', () => {
    const ids = M06_CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const theory = new Set(M06_THEORY.map((l) => l.id));
    for (const c of M06_CONCEPTS) expect(theory.has(c.introducedIn), c.id).toBe(true);
    for (const l of M06_THEORY) for (const id of l.introduces) expect(M06_CONCEPTS.find((c) => c.id === id)?.introducedIn, `${l.id}: ${id}`).toBe(l.id);
  });

  it('runs the static-disk, topology and snapshot CRD steps on the real clusters and keeps the rest in the simulator, with the reason', () => {
    const onReal = ['deep.pv-pvc/try-bind/bind', 'deep.pv-pvc/try-access/access', 'deep.pv-pvc/try-release/release', 'deep.pv-pvc/try-release/reuse', 'deep.volume-topology/try-topology/why', 'deep.volume-snapshots/try-crd/explain', 'deep.volume-snapshots/try-crd/reject', 'deep.volume-snapshots/try-crd/fix'];
    const seen: string[] = [];
    for (const l of all) for (const s of l.sections) if (s.kind === 'terminal') for (const t of s.tasks) {
      const key = `${l.id}/${s.id}/${t.id}`;
      if (onReal.includes(key)) {
        seen.push(key);
        expect(t.real, key).toEqual({});
      } else expect(t.real && 'simOnly' in t.real ? t.real.simOnly.ru : '', key).toMatch(/нет драйвера хранилища CSI, контроллера снимков и Velero/);
    }
    expect(seen.sort()).toEqual([...onReal].sort());
    const exam = M06_EXAM.tasks.flatMap((x) => (x.kind === 'task' ? [x] : []));
    for (const x of exam) expect(!!x.task.real && 'simOnly' in x.task.real, x.id).toBe(!['pending-mode', 'pending-size', 'pending-selector', 'beyond-reserve'].includes(x.id));
  });

  it('practises every goal of the real-machine lesson inline, on one machine', () => {
    for (const l of M06_THEORY) {
      const steps = l.sections.flatMap((s) => (s.kind === 'widget' && s.widget === 'deep.step' ? [s.props as { lab: DeepLabProps; tasks: string[] }] : []));
      if (!steps.length) continue;
      expect(new Set(steps.map((x) => x.lab.id)).size, l.id).toBe(1);
      const done = steps.flatMap((x) => x.tasks);
      expect(done, l.id).toEqual(steps[0].lab.tasks.map((g) => g.id));
    }
  });

  it('links every practice lesson back to a theory lesson and gives it a machine or a cluster', () => {
    for (const l of M06_PRACTICE) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
      expect(l.sections.some((s) => s.kind === 'terminal' || (s.kind === 'widget' && s.widget === 'linux.lab')), l.id).toBe(true);
    }
  });

  it('ends with the module quiz and a module exam that passes the exam linter', () => {
    const final = all.at(-1)!;
    expect(final.id).toBe('deep.m06.final');
    const quiz = final.sections.find((s) => s.kind === 'quiz');
    const items = quiz && quiz.kind === 'quiz' ? quiz.items.map((x) => registry.quiz.get(typeof x === 'string' ? x : x.id)!) : [];
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
    expect(items.some((q) => ['fill-command', 'predict-output', 'bugfind'].includes(q.kind))).toBe(true);
    const exam = registry.exams.get(M06_MODULE.exam!)!;
    expect(exam.id).toBe('deep.exam.m06');
    expect(JSON.stringify(final.sections)).toContain(`#/exam/${exam.id}`);
    expect(lintExam(exam)).toEqual([]);
    const picked = (seed: string) => pickTasks(exam, seed).map((t) => t.id);
    expect(new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => picked(seed).join(','))).size).toBeGreaterThan(1);
    // the weights of one variant: 100 in all, a critical task, a beyond task of 10 % or more
    const tasks = pickTasks(exam, 'a');
    expect(tasks.reduce((n, t) => n + t.weight, 0)).toBe(100);
    expect(tasks.some((t) => t.critical)).toBe(true);
    expect(tasks.some((t) => t.beyond && t.weight >= 10)).toBe(true);
    expect(exam.explain?.every((e) => e.keyPoints.length >= 2)).toBe(true);
  });

  it('has a reference solution for every real-machine lab, covering every goal in order', () => {
    const labs = new Map<string, DeepLabProps>();
    for (const l of all) for (const s of l.sections) { const lab = labOf(s); if (lab) labs.set(lab.id, lab); }
    expect([...labs.keys()].sort()).toEqual(Object.keys(SOL_M06).sort());
    for (const [id, lab] of labs) {
      expect(SOL_M06[id].map((x) => x.goal), id).toEqual(lab.tasks.map((t) => t.id));
      for (const g of lab.tasks) expect(g.prompt.ru.trim() && g.prompt.en.trim(), `${id}/${g.id}`).toBeTruthy();
      for (const p of lab.probes ?? []) expect(lab.machines.some((m) => m.name === p.on), `${id}: ${p.id}`).toBe(true);
    }
  });

  it('times every theory lesson from its presenter notes, and every note points at a section', () => {
    for (const l of M06_THEORY) {
      const notes = PRESENTER[l.id];
      expect(notes, l.id).toBeTruthy();
      const ids = new Set(l.sections.map((s) => s.id));
      for (const id of Object.keys(notes)) expect(ids.has(id), `${l.id}: note for missing section ${id}`).toBe(true);
      const lesson = all.find((x) => x.id === l.id)!;
      expect(lesson.minutes, l.id).toBe(lesson.sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0));
      expect(lesson.minutes, l.id).toBeGreaterThanOrEqual(25);
      expect(lesson.minutes, l.id).toBeLessThanOrEqual(60);
    }
  });
});

describe('module 6: restore tasks that must leave the running shop alone', () => {
  /** Walk a terminal: run the lines, optionally recreate the pod of `db` in `shop`, run the rest, and tell whether the check passes. */
  async function walk(setup: TerminalSetup, task: Task, before: string[], after: string[], recreate: boolean) {
    const m = await createSimMachine(setup);
    const start = await m.facts();
    for (const line of before) await m.exec(line);
    if (recreate) {
      await m.exec('kubectl -n shop delete pod -l app=db');
      await m.exec('kubectl -n shop rollout status deploy/db --timeout=180s');
    }
    for (const line of after) await m.exec(line);
    await m.exec('cluster ff 30s');
    return evaluateCheck(task.check, await m.facts(), start).pass;
  }
  /** The solution passes as is and fails once the running shop was touched. */
  async function recreatedShopFails(setup: TerminalSetup, task: Task, before: string[], after: string[]) {
    expect(await walk(setup, task, before, after, false)).toBe(true);
    expect(await walk(setup, task, before, after, true)).toBe(false);
  }

  it('fails the lab proof when the pod of db in shop was recreated', async () => {
    const lab = registry.lessons.get('deep.m06.lab-restore')!;
    const term = lab.sections.find((s) => s.kind === 'terminal');
    if (term?.kind !== 'terminal') throw new Error('no terminal');
    const task = term.tasks.find((t) => t.id === 'proof')!;
    await recreatedShopFails(term.setup, task, ['velero backup create shop-check --include-namespaces shop --default-volumes-to-fs-backup --wait'], [
      'velero restore create --from-backup shop-check --namespace-mappings shop:shop-test --wait',
      'kubectl -n shop-test rollout status deploy/db --timeout=180s',
      'kubectl -n shop-test exec deploy/db -- cat /data/orders.txt',
    ]);
  }, 120_000);

  it('fails exam variant restore-a when the pod of db in shop was recreated', async () => {
    const t = M06_EXAM.tasks.find((x) => x.id === 'restore-a');
    if (t?.kind !== 'task') throw new Error('no restore-a');
    await recreatedShopFails(t.setup, t.task, [], [
      'velero restore create --from-backup shop-daily --namespace-mappings shop:shop-audit --wait',
      'kubectl -n shop-audit rollout status deploy/db --timeout=180s',
      'kubectl -n shop-audit exec deploy/db -- cat /data/orders.txt',
    ]);
  }, 120_000);
});
