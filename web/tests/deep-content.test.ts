// The course `deep` (Kubernetes Deep Dive): the structure of its modules
// (theory lessons with practice inline, practice lessons, the final lesson
// with the module quiz, the module exam), portions, checks on every task, quiz items,
// the order of concepts inside the course and the parser of the process probe.

import { describe, expect, it } from 'vitest';
import { lintQuizItem, lintRegistry, type LintIssue } from '../src/core/lint';
import { registry } from '../src/core/registry';
import type { Section } from '../src/core/types';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { DEEP_EXAMS, DEEP_LESSONS, DEEP_MODULES, DEEP_QUIZ } from '../src/blocks/deep';
import { M01_PRACTICE, M01_THEORY } from '../src/blocks/deep/m01';
import { M04_PRACTICE, M04_THEORY } from '../src/blocks/deep/m04';

const CONCEPTS = DEEP_CONCEPTS;
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { taskOnSim } from '../src/app/real-engine';
import { capBit, ownPid1, procs, hostNs, type DeepLabProps } from '../src/blocks/deep/lab';

const THEORY = ['intro', 'ns', 'pid1', 'rootfs', 'cgroups', 'net', 'boundaries', 'runtime', 'hardening'];
const PRACTICE = ['by-hand', 'm01.lab-script', 'm01.lab-pod', 'm01.lab-netdebug', 'm01.lab-oom', 'm01.lab-init', 'm01.lab-layers'];
const M04 = ['rollout', 'stateful', 'batch', 'scheduling', 'spread', 'priority', 'drain', 'pressure', 'm04.practice', 'm04.lab-rollout', 'm04.lab-pending', 'm04.lab-maintenance', 'm04.lab-batch', 'm04.final'];
const words = (s: string) => s.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;

/** Every lab of a section: deep.step carries { lab, tasks }, linux.lab carries the lab itself. */
function labsOf(s: Section): { lab: DeepLabProps; tasks: string[] }[] {
  if (s.kind !== 'widget') return [];
  const p = s.props as Record<string, unknown>;
  if (s.widget === 'deep.step') return [{ lab: p.lab as DeepLabProps, tasks: p.tasks as string[] }];
  if (s.widget === 'linux.lab') return [{ lab: p as unknown as DeepLabProps, tasks: (p.tasks as { id: string }[]).map((t) => t.id) }];
  return [];
}

describe('deep: the theory course', () => {
  it('lists every module once: theory, practice lessons, the final lesson', () => {
    expect(DEEP_MODULES[0].lessons).toEqual([...THEORY, ...PRACTICE, 'm01.final'].map((s) => `deep.${s}`));
    expect(DEEP_MODULES.find((m) => m.title.ru.startsWith('Модуль 4.'))!.lessons).toEqual(M04.map((s) => `deep.${s}`));
    expect(DEEP_MODULES[0].title.ru).toBe('Модуль 1. Контейнеризация изнутри');
    // Modules in course order, numbered from 1 without gaps.
    expect(DEEP_MODULES.map((m) => m.title.ru.match(/^Модуль (\d+)\./)?.[1])).toEqual(DEEP_MODULES.map((_, i) => String(i + 1)));
    expect(registry.blocks.has('training')).toBe(false);
    // Every lesson of the course is in exactly one course module, in course order.
    const ids = DEEP_MODULES.flatMap((m) => m.lessons);
    expect(ids).toEqual(DEEP_LESSONS.map((l) => l.id));
    expect(registry.blocks.get('deep')?.hidden).toBe(true);
  });

  it('has unique section ids and links nowhere outside the course', () => {
    for (const l of DEEP_LESSONS) {
      const ids = l.sections.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      expect(JSON.stringify(l.sections), l.id).not.toMatch(/#\/(lesson|course)\/training/);
    }
  });

  it('practises every goal of a theory lesson inline, on the lesson machine', () => {
    for (const l of M01_THEORY) {
      const steps = l.sections.flatMap(labsOf);
      if (!steps.length) continue;
      const lab = steps[0].lab;
      const done = new Set(steps.flatMap((x) => x.tasks));
      for (const g of lab.tasks) expect(done.has(g.id), `${l.id}: goal ${g.id} has no step`).toBe(true);
    }
  });

  it('links every practice lesson back to its theory lesson and gives it a lab', () => {
    for (const l of M01_PRACTICE.filter((x) => x.id !== 'deep.by-hand')) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
      expect(l.sections.flatMap(labsOf).length, l.id).toBeGreaterThan(0);
    }
  });

  it('ends every module with the module quiz and a module exam that passes the exam linter', () => {
    for (const m of DEEP_MODULES) {
      const final = registry.lessons.get(m.lessons[m.lessons.length - 1])!;
      expect(final.id, m.title.ru).toMatch(/^deep\.m\d\d\.final$/);
      const quiz = final.sections.find((s) => s.kind === 'quiz');
      const items = quiz && quiz.kind === 'quiz' ? quiz.items.map((x) => registry.quiz.get(typeof x === 'string' ? x : x.id)!) : [];
      expect(items.length).toBeGreaterThanOrEqual(4);
      expect(items.length).toBeLessThanOrEqual(6);
      expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
      expect(items.some((q) => ['fill-command', 'predict-output', 'bugfind'].includes(q.kind))).toBe(true);
      const exam = DEEP_EXAMS.find((e) => e.id === m.exam)!;
      expect(exam, m.title.ru).toBeTruthy();
      expect(JSON.stringify(final.sections)).toContain(`#/exam/${exam.id}`);
      expect(lintExam(exam), exam.id).toEqual([]);
      // Two variants that differ: a retake gets another one.
      const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => pickTasks(exam, seed).map((t) => t.id).join(',')));
      expect(variants.size).toBeGreaterThan(1);
    }
    // Module 1 runs on a Linux machine in the tab; module 4 gives every task a cluster of its own.
    expect(DEEP_EXAMS.find((e) => e.id === 'deep.exam.m01')!.inTab?.widget).toBe('linux.lab');
  });

  it('keeps portions small: no more than about four minutes of reading between two actions', () => {
    // 4 minutes at ~150 words a minute of technical Russian; a figure counts as reading too.
    for (const l of DEEP_LESSONS) {
      let run = 0;
      for (const s of l.sections) {
        if (s.kind === 'text' || s.kind === 'callout') run += words(s.body.ru);
        else run = 0;
        expect(run, `${l.id}/${s.id}: ${run} words since the last action`).toBeLessThanOrEqual(650);
      }
    }
  });

  it('uses only registered steps: every task id of a step exists in its lab, and every lab task has a check', () => {
    for (const l of DEEP_LESSONS) {
      for (const s of l.sections) {
        for (const { lab, tasks } of labsOf(s)) {
          const known = new Map(lab.tasks.map((t) => [t.id, t]));
          for (const id of tasks) {
            const g = known.get(id);
            expect(g, `${l.id}/${s.id}: task ${id}`).toBeTruthy();
            expect(g!.check, `${l.id}/${s.id}: task ${id} has no check`).toBeTruthy();
            expect(g!.prompt.ru.trim() && g!.prompt.en.trim(), `${l.id}/${s.id}: task ${id} prompt`).toBeTruthy();
          }
          for (const p of lab.probes ?? []) expect(lab.machines.some((m) => m.name === p.on), `${l.id}: probe ${p.id} on ${p.on}`).toBe(true);
        }
      }
    }
  });

  it('keeps one machine per lesson: all steps of a theory lesson share one lab', () => {
    for (const l of M01_THEORY) {
      const labs = new Set(l.sections.flatMap(labsOf).map((x) => x.lab.id));
      expect(labs.size, `${l.id}: ${[...labs].join(', ')}`).toBeLessThanOrEqual(1);
    }
  });

  it('has valid quiz items, every one used in a lesson', () => {
    const issues: LintIssue[] = [];
    for (const q of DEEP_QUIZ) lintQuizItem(q, q.id, issues);
    expect(issues.filter((i) => i.level === 'error').map((i) => `${i.where}: ${i.msg}`).join('\n')).toBe('');
    const used = new Set(DEEP_LESSONS.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []))));
    for (const q of DEEP_QUIZ) expect(used.has(q.id), `${q.id} is not used`).toBe(true);
    for (const id of used) expect(registry.quiz.has(id), `${id} is not registered`).toBe(true);
  });

  it('introduces every concept in the course before linking it', () => {
    const at = new Map(DEEP_LESSONS.map((l, i) => [l.id, i]));
    const known = new Set(CONCEPTS.map((c) => c.id));
    for (const c of CONCEPTS) {
      expect(at.has(c.introducedIn), c.id).toBe(true);
      expect(DEEP_LESSONS[at.get(c.introducedIn)!].introduces, c.id).toContain(c.id);
    }
    for (const [i, l] of DEEP_LESSONS.entries()) {
      const links = [...JSON.stringify(l.sections).matchAll(/\[\[(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      for (const id of new Set([...links, ...l.uses])) {
        expect(known.has(id), `${l.id}: unknown concept ${id}`).toBe(true);
        const intro = CONCEPTS.find((c) => c.id === id)!.introducedIn;
        expect(at.get(intro)!, `${l.id} links ${id} before ${intro}`).toBeLessThanOrEqual(i);
      }
    }
  });

  it('passes the content linter', () => {
    const mine = (w: string) => /\bdeep\b|deep\./.test(w);
    const issues = lintRegistry(registry).filter((i) => i.level === 'error' && mine(i.where));
    expect(issues.map((i) => `${i.where}: ${i.msg}`).join('\n')).toBe('');
  });

  it('shows an explainer slot only when the explainer is registered', () => {
    for (const l of DEEP_LESSONS) {
      for (const s of l.sections) if (s.kind === 'explainer') expect(registry.explainers.has(s.explainer), `${l.id}/${s.id}`).toBe(true);
    }
  });

  it('closes every lesson in the simulator: a step it cannot check at all shows what a real cluster printed', () => {
    // A step closes in the simulator when a goal there can be checked, or, with
    // no such goal, on "Read it, next" under the recorded output of every goal.
    const unreadable: string[] = [];
    for (const l of DEEP_LESSONS) {
      for (const s of l.sections) {
        if (s.kind !== 'terminal' || s.tasks.some((x) => taskOnSim(x).runs)) continue;
        for (const x of s.tasks) if (!(x.real && 'sample' in x.real && x.real.sample?.trim())) unreadable.push(`${l.id}/${s.id}/${x.id}`);
      }
    }
    expect(unreadable).toEqual([]);
  });
});

describe('deep module 4: workloads and scheduling', () => {
  it('ends every theory lesson with the way to the module practice', () => {
    for (const l of M04_THEORY) {
      const last = l.sections[l.sections.length - 1];
      expect(last.id, l.id).toBe('practice');
      expect(JSON.stringify(last), l.id).toContain('#/lesson/deep.m04.practice');
    }
  });

  it('practises in terminals inline and leaves the practice lessons without ready commands', () => {
    for (const l of M04_THEORY) expect(l.sections.some((s) => s.kind === 'terminal'), l.id).toBe(true);
    for (const l of M04_PRACTICE) {
      const terms = l.sections.filter((s) => s.kind === 'terminal');
      expect(terms.length, l.id).toBeGreaterThan(0);
      for (const t of terms) if (t.kind === 'terminal') for (const g of t.tasks) expect(g.chips, `${l.id}/${t.id}/${g.id}`).toBeUndefined();
    }
  });

  it('links every lab back to its theory lesson', () => {
    for (const l of M04_PRACTICE.filter((x) => x.id.includes('.lab-'))) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
    }
  });

  it('keeps the reference diagrams in «Подробнее»', () => {
    for (const l of M04_THEORY) {
      for (const s of l.sections) if (s.kind === 'explainer' && s.explainer.startsWith('deep.d.')) expect(s.detail, `${l.id}/${s.id}`).toBe(true);
    }
  });
});

describe('the process probe parser', () => {
  const sample = [
    '@svc 300',
    '@tree',
    '  1     0',
    ' 300     1',
    ' 301   300',
    ' 400     1',
    ' 401   400',
    ' 402   401',
    '@end',
    '@p 301',
    'Name:\tsleep',
    'State:\tS (sleeping)',
    'PPid:\t300',
    'Uid:\t0\t0\t0\t0',
    'NSpid:\t301',
    'ns pid=4026531836 mnt=4026531841 ',
    'cg /',
    'cmd sleep 5',
    '@p 402',
    'Name:\tsleep',
    'State:\tS (sleeping)',
    'PPid:\t401',
    'Uid:\t0\t0\t0\t0',
    'NSpid:\t402\t1',
    'CapEff:\t000001ffffffffff',
    'CapBnd:\t000001ffffffefff',
    'Seccomp:\t0',
    'NoNewPrivs:\t1',
    'ns pid=4026532200 mnt=4026531841 uts=4026532201 ',
    'cg /lab',
    'cmd sleep 1000 ',
    '@host pid=4026531836 mnt=4026531841 uts=4026531838 ',
  ].join('\n');
  const f = { reach: { ps: { exit: 0, out: sample } } } as never;

  it('leaves out the service shell and its children and reads every field', () => {
    const list = procs(f);
    expect(list.map((p) => p.pid)).toEqual([402]);
    const p = list[0];
    expect(p).toMatchObject({ ppid: 401, name: 'sleep', state: 'S', uid: 0, nspid: [402, 1], cgroup: '/lab', cmd: 'sleep 1000', seccomp: 0, noNewPrivs: 1 });
    expect(ownPid1(p)).toBe(true);
    expect(p.ns.pid).not.toBe(hostNs(f).pid);
    expect(p.ns.mnt).toBe(hostNs(f).mnt);
    expect(capBit(p.capBnd, 12)).toBe(false);
    expect(capBit(p.capEff, 12)).toBe(true);
  });
});
