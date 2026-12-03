// The courses `deep` (Kubernetes Deep Dive, module 1) and `training` (its
// trainer): structure, portions, checks on every task, quiz items, the order
// of concepts inside the course and the parser of the process probe.

import { describe, expect, it } from 'vitest';
import { lintQuizItem, lintRegistry, type LintIssue } from '../src/core/lint';
import { registry } from '../src/core/registry';
import type { Lesson, Section } from '../src/core/types';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { DEEP_LESSONS, DEEP_MODULES, DEEP_QUIZ } from '../src/blocks/deep/index';
import { TRAINING_HOMEWORK, TRAINING_MODULES, TRAINING_TASKS } from '../src/blocks/training/index';
import { capBit, ownPid1, procs, hostNs, type DeepLabProps } from '../src/blocks/training/lab';

const M01 = ['intro', 'ns', 'pid1', 'rootfs', 'cgroups', 'net', 'boundaries', 'runtime', 'hardening', 'by-hand'];
const M05 = ['cni-plugin', 'node-routes', 'service-dnat', 'services', 'cluster-dns', 'netpol', 'gateway'];
const SLUGS = [...M01, ...M05];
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
  it('lists every lesson once, in the module order, with ids deep.<slug>', () => {
    expect(DEEP_LESSONS.map((l) => l.id)).toEqual(SLUGS.map((s) => `deep.${s}`));
    const ids = DEEP_MODULES.flatMap((m) => m.lessons);
    expect(ids).toEqual(DEEP_LESSONS.map((l) => l.id));
    expect(registry.blocks.get('deep')?.hidden).toBe(true);
  });

  it('has unique section ids and ends every lesson with the way to the trainer', () => {
    for (const l of DEEP_LESSONS) {
      const ids = l.sections.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      const last = l.sections[l.sections.length - 1];
      expect(last.kind, l.id).toBe('callout');
      expect(JSON.stringify(last), l.id).toContain(`#/lesson/training.${l.id.slice(5)}`);
    }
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
    for (const l of [...DEEP_LESSONS, ...TRAINING_TASKS, ...TRAINING_HOMEWORK]) {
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
    for (const l of DEEP_LESSONS) {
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
    const known = new Set(DEEP_CONCEPTS.map((c) => c.id));
    for (const c of DEEP_CONCEPTS) {
      expect(at.has(c.introducedIn), c.id).toBe(true);
      expect(DEEP_LESSONS[at.get(c.introducedIn)!].introduces, c.id).toContain(c.id);
    }
    for (const [i, l] of DEEP_LESSONS.entries()) {
      const links = [...JSON.stringify(l.sections).matchAll(/\[\[(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      for (const id of new Set([...links, ...l.uses])) {
        expect(known.has(id), `${l.id}: unknown concept ${id}`).toBe(true);
        const intro = DEEP_CONCEPTS.find((c) => c.id === id)!.introducedIn;
        expect(at.get(intro)!, `${l.id} links ${id} before ${intro}`).toBeLessThanOrEqual(i);
      }
    }
  });

  it('passes the content linter', () => {
    const mine = (w: string) => /\b(deep|training)\b|deep\.|training\./.test(w);
    const issues = lintRegistry(registry).filter((i) => i.level === 'error' && mine(i.where));
    expect(issues.map((i) => `${i.where}: ${i.msg}`).join('\n')).toBe('');
  });

  it('shows an explainer slot only when the explainer is registered', () => {
    for (const l of DEEP_LESSONS) {
      for (const s of l.sections) if (s.kind === 'explainer') expect(registry.explainers.has(s.explainer), `${l.id}/${s.id}`).toBe(true);
    }
  });
});

describe('training: the trainer course', () => {
  it('has a module of tasks and a module of homework labs for modules 1 and 5', () => {
    expect(TRAINING_MODULES).toHaveLength(4);
    expect(TRAINING_TASKS.map((l) => l.id)).toEqual(M01.map((s) => `training.${s}`));
    expect(TRAINING_MODULES[2].lessons).toEqual(M05.map((s) => `training.${s}`));
    expect(TRAINING_HOMEWORK.map((l) => l.id)).toEqual(['script', 'pod', 'netdebug', 'oom', 'init', 'layers'].map((s) => `training.hw.${s}`));
    expect(TRAINING_MODULES[3].lessons).toEqual(['m05-podnet', 'm05-ladder', 'm05-sites'].map((s) => `training.hw.${s}`));
    expect(registry.blocks.get('training')?.hidden).toBe(true);
  });

  it('links every trainer lesson back to an existing theory lesson and has a lab', () => {
    const all: Lesson[] = TRAINING_MODULES.flatMap((m) => m.lessons).map((id) => registry.lessons.get(id)!);
    for (const l of all) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && registry.lessons.has(back), `${l.id} → ${back}`).toBe(true);
      // a real machine (linux.lab) or a simulated cluster (terminal)
      expect(l.sections.flatMap(labsOf).length + l.sections.filter((s) => s.kind === 'terminal').length, l.id).toBeGreaterThan(0);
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
