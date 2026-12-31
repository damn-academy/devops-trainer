// Module 2 of the course `deep` («От контейнера к поду: kubelet и жизнь
// пода»): structure, portions, checks on every task,
// quiz items, the order of concepts, the pure models of the living models and
// the check functions against recorded facts of a real kubelet.

import { describe, expect, it } from 'vitest';
import { lintQuizItem, type LintIssue } from '../src/core/lint';
import { registry } from '../src/core/registry';
import type { Facts, Lesson, Section } from '../src/core/types';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { DEEP_LESSONS } from '../src/blocks/deep/index';
import { M02_CONCEPTS, M02_EXAMS, M02_LESSONS, M02_MODULE, M02_QUIZ, M02_VISUALS } from '../src/blocks/deep/m02';
import { lintExam, pickExplain, pickTasks } from '../src/engine/quiz/exam';
import { backoffAfter, podLife } from '../src/blocks/deep/m02/explainers/pod-life';
import { stopPlan } from '../src/blocks/deep/m02/explainers/pod-order';
import { syncRun } from '../src/blocks/deep/m02/explainers/kubelet-sync';
import { STATIC_TASKS } from '../src/blocks/deep/m02/tasks-static-pod';
import { deleteSeconds, ORDER_TASKS } from '../src/blocks/deep/m02/tasks-pod-order';
import type { DeepLabProps } from '../src/blocks/deep/lab';

const SLUGS = ['static-pod', 'pod-life', 'pod-config', 'pod-order', 'pod-debug'];
const words = (s: string) => s.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;

function labsOf(s: Section): { lab: DeepLabProps; tasks: string[] }[] {
  if (s.kind !== 'widget') return [];
  const p = s.props as Record<string, unknown>;
  if (s.widget === 'deep.step') return [{ lab: p.lab as DeepLabProps, tasks: p.tasks as string[] }];
  if (s.widget === 'linux.lab') return [{ lab: p as unknown as DeepLabProps, tasks: (p.tasks as { id: string }[]).map((t) => t.id) }];
  return [];
}

const THEORY = M02_LESSONS.slice(0, 5);
const PRACTICE_IDS = ['deep.m02.lab-static', 'deep.m02.lab-broken', 'deep.m02.lab-shutdown', 'deep.m02.lab-noshell', 'deep.m02.final'];

describe('deep, module 2: the theory lessons', () => {
  it('is one course module of the course deep: five lessons, the practice lessons, the module quiz and the module exam', () => {
    expect(THEORY.map((l) => l.id)).toEqual(SLUGS.map((s) => `deep.${s}`));
    expect(M02_LESSONS.slice(5).map((l) => l.id)).toEqual(PRACTICE_IDS);
    expect(M02_MODULE.title.ru).toMatch(/^Модуль 2\. /);
    expect(M02_MODULE.lessons).toEqual(M02_LESSONS.map((l) => l.id));
    expect(M02_MODULE.exam).toBe('deep.exam.m02');
    for (const l of M02_LESSONS) expect(l.block, l.id).toBe('deep');
    const course = registry.blocks.get('deep')!;
    const at = course.lessons.indexOf(M02_LESSONS[0].id);
    expect(course.lessons.slice(at, at + M02_LESSONS.length)).toEqual(M02_LESSONS.map((l) => l.id));
    expect(JSON.stringify([...registry.blocks.values()].filter((b) => b.id !== 'deep').map((b) => b.lessons))).not.toContain('deep.m02');
  });

  it('has unique section ids, an idea portion right after the hook, and ends with the summary', () => {
    for (const l of THEORY) {
      const ids = l.sections.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      expect(ids.slice(0, 2), l.id).toEqual(['hook', 'idea']);
      expect(l.sections[l.sections.length - 1].id, l.id).toBe('summary');
    }
  });

  it('keeps portions small: no more than about four minutes of reading between two actions', () => {
    for (const l of THEORY) {
      let run = 0;
      for (const s of l.sections) {
        if (s.kind === 'text' || s.kind === 'callout') run += words(s.body.ru);
        else run = 0;
        expect(run, `${l.id}/${s.id}: ${run} words since the last action`).toBeLessThanOrEqual(650);
      }
    }
  });

  it('brings the first hands-on step before the fifth portion', () => {
    for (const l of THEORY) {
      const first = l.sections.findIndex((s) => labsOf(s).length > 0);
      expect(first, l.id).toBeGreaterThan(0);
      expect(first, l.id).toBeLessThanOrEqual(5);
    }
  });

  it('gives every living model and diagram a text before it and a how-to panel, and never puts two visuals side by side', () => {
    for (const l of M02_LESSONS) {
      l.sections.forEach((s, i) => {
        if (s.kind !== 'explainer') return;
        expect(registry.explainers.has(s.explainer), `${l.id}/${s.id}`).toBe(true);
        expect(s.howto?.ru, `${l.id}/${s.id} howto`).toBeTruthy();
        expect(l.sections[i - 1].kind, `${l.id}/${s.id} intro`).toBe('text');
        expect(l.sections[i + 1]?.kind, `${l.id}/${s.id} next`).not.toBe('explainer');
      });
      // A structural diagram is detail: never the first picture of a lesson.
      const first = l.sections.find((s) => s.kind === 'explainer');
      if (first && first.kind === 'explainer') expect(first.explainer.startsWith('deep.d.') && l.sections.filter((s) => s.kind === 'explainer').length > 1, l.id).toBe(false);
    }
  });

  it('uses only registered steps, one machine per lesson, and every task has a check and a human failure message', () => {
    for (const l of M02_LESSONS) {
      const labs = new Set<string>();
      for (const s of l.sections) {
        for (const { lab, tasks } of labsOf(s)) {
          labs.add(lab.id);
          const known = new Map(lab.tasks.map((t) => [t.id, t]));
          for (const id of tasks) {
            const g = known.get(id);
            expect(g, `${l.id}/${s.id}: task ${id}`).toBeTruthy();
            expect(g!.check, `${l.id}/${s.id}: task ${id} has no check`).toBeTruthy();
            expect(g!.prompt.ru.trim() && g!.prompt.en.trim(), `${l.id}/${s.id}: task ${id} prompt`).toBeTruthy();
            for (const f of g!.check.fail ?? []) expect(f.say.ru, `${l.id}/${id}`).toMatch(/[.!?»`)]$/);
          }
          for (const p of lab.probes ?? []) expect(lab.machines.some((m) => m.name === p.on), `${l.id}: probe ${p.id} on ${p.on}`).toBe(true);
          // The node without the API server only where the lesson is about the kubelet alone; every lab with the API boots it ready.
          for (const m of lab.machines) expect(m.profile, `${l.id}: ${m.name}`).toBe(['static-pod', 'm02.lab-static'].includes(lab.id) ? 'lab-kube' : 'lab-kube-api');
        }
      }
      if (l.id !== 'deep.m02.practice') expect(labs.size, l.id).toBeLessThanOrEqual(1);
    }
  });

  it('has valid quiz items, every one used, with the right answer spread over the slots', () => {
    const issues: LintIssue[] = [];
    for (const q of M02_QUIZ) lintQuizItem(q, q.id, issues);
    expect(issues.filter((i) => i.level === 'error').map((i) => `${i.where}: ${i.msg}`).join('\n')).toBe('');
    const used = new Set(M02_LESSONS.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []))));
    for (const q of M02_QUIZ) expect(used.has(q.id), `${q.id} is not used`).toBe(true);
    for (const q of M02_QUIZ) expect(q.id.startsWith('deep.q.m02-'), q.id).toBe(true);
  });

  it('introduces every module 2 concept in its lesson and links only concepts introduced before', () => {
    const lessons = DEEP_LESSONS;
    const at = new Map(lessons.map((l, i) => [l.id, i]));
    const all = DEEP_CONCEPTS;
    const known = new Map(all.map((c) => [c.id, c]));
    for (const c of M02_CONCEPTS) {
      expect(M02_LESSONS.some((l) => l.id === c.introducedIn), c.id).toBe(true);
      expect(lessons[at.get(c.introducedIn)!].introduces, c.id).toContain(c.id);
    }
    for (const l of M02_LESSONS) {
      const i = at.get(l.id)!;
      const links = [...JSON.stringify(l.sections).matchAll(/\[\[(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      for (const id of new Set([...links, ...l.uses])) {
        expect(known.has(id), `${l.id}: unknown concept ${id}`).toBe(true);
        expect(at.get(known.get(id)!.introducedIn)!, `${l.id} links ${id} too early`).toBeLessThanOrEqual(i);
      }
    }
  });

  it('registers three living models and two structural diagrams', () => {
    expect(M02_VISUALS.map((v) => v.id).sort()).toEqual(['deep.d.debug', 'deep.d.pod-config', 'deep.kubelet-sync', 'deep.pod-life', 'deep.pod-order']);
  });
});

describe('deep, module 2: practice, labs, quiz and exam', () => {
  it('links every lab back to a registered theory lesson', () => {
    const labs: Lesson[] = M02_LESSONS.filter((l) => l.id.startsWith('deep.m02.lab-'));
    expect(labs).toHaveLength(4);
    for (const l of labs) {
      const backs = [...JSON.stringify(l.sections).matchAll(/#\/lesson\/(deep\.[a-z0-9-]+)/g)].map((m) => m[1]);
      expect(backs.length, l.id).toBeGreaterThan(0);
      for (const b of backs) expect(registry.lessons.has(b), `${l.id} → ${b}`).toBe(true);
    }
  });

  it('ends with the final lesson: a module quiz of 4–6 items, and a module exam that passes the exam linter with variants', () => {
    const final = M02_LESSONS[M02_LESSONS.length - 1];
    expect(final.id).toBe('deep.m02.final');
    const sec = final.sections.find((s) => s.kind === 'quiz');
    const items = sec && sec.kind === 'quiz' ? sec.items.map((x) => (typeof x === 'string' ? registry.quiz.get(x)! : x)) : [];
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
    expect(items.some((q) => ['fill-command', 'predict-output', 'bugfind'].includes(q.kind))).toBe(true);
    const exam = M02_EXAMS[0];
    expect(registry.exams.get(exam.id)).toBeTruthy();
    expect(JSON.stringify(final.sections)).toContain(`#/exam/${exam.id}`);
    expect(lintExam(exam)).toEqual([]);
    const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => pickTasks(exam, seed).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
    expect(exam.inTab?.widget).toBe('linux.lab');
    // One oral question per pool, and the seed changes which.
    const asked = ['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => pickExplain(exam, seed));
    for (const qs of asked) expect(qs.map((q) => q.pool).sort()).toEqual(['static', 'stop']);
    expect(new Set(asked.map((qs) => qs.map((q) => q.id).join(','))).size).toBeGreaterThan(1);
  });
});

describe('the living models', () => {
  it('doubles the restart delay from ten seconds up to five minutes', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(backoffAfter)).toEqual([10, 20, 40, 80, 160, 300, 300]);
  });

  it('ends a crashing container in CrashLoopBackOff with a growing restart count', () => {
    const r = podLife({ exitAfter: 5, exitCode: 1, startup: 0, hangAfter: 0, policy: 'Always', startupProbe: false, liveness: false, readiness: false, dbDown: false });
    expect(r.restarts).toBeGreaterThanOrEqual(5);
    expect(r.phase).toBe('Running');
  });

  it('gives Succeeded for code 0 under OnFailure', () => {
    const r = podLife({ exitAfter: 5, exitCode: 0, startup: 0, hangAfter: 0, policy: 'OnFailure', startupProbe: false, liveness: false, readiness: false, dbDown: false });
    expect(r.phase).toBe('Succeeded');
    expect(r.restarts).toBe(0);
  });

  it('kills a slow starter without a startup probe and spares it with one', () => {
    const base = { exitAfter: 0, exitCode: 0, startup: 90, hangAfter: 0, policy: 'Always' as const, liveness: true, readiness: false, dbDown: false };
    expect(podLife({ ...base, startupProbe: false }).restarts).toBeGreaterThan(0);
    expect(podLife({ ...base, startupProbe: true }).restarts).toBe(0);
  });

  it('stops a pod in order: preStop, TERM, then the native sidecar, which ships the last line', () => {
    expect(stopPlan({ preStop: 5, grace: 30, handlesTerm: true, native: true })).toMatchObject({ termAt: 5, appCode: 0, shippedLast: true });
    expect(stopPlan({ preStop: 5, grace: 30, handlesTerm: true, native: false }).shippedLast).toBe(false);
    // A hook longer than the period: TERM when the period ends, two more seconds, and a handler makes it.
    expect(stopPlan({ preStop: 40, grace: 30, handlesTerm: true, native: true })).toMatchObject({ termAt: 30, appExitAt: 31, appCode: 0, shippedLast: true });
    expect(stopPlan({ preStop: 40, grace: 30, handlesTerm: false, native: true }).appCode).toBe(137);
    expect(stopPlan({ preStop: 0, grace: 10, handlesTerm: false, native: true })).toMatchObject({ appExitAt: 10, appCode: 137 });
  });

  it('sends the CRI calls in the kubelet’s order', () => {
    expect(syncRun(['put']).calls).toEqual(['RunPodSandbox', 'CreateContainer', 'StartContainer']);
    expect(syncRun(['put', 'kill']).calls.slice(3)).toEqual(['CreateContainer', 'StartContainer']);
    expect(syncRun(['put', 'edit']).calls.slice(3)).toEqual(['StopContainer', 'StopPodSandbox', 'RunPodSandbox', 'CreateContainer', 'StartContainer', 'RemovePodSandbox']);
    expect(syncRun(['put', 'remove']).calls.slice(3)).toEqual(['StopContainer', 'StopPodSandbox', 'RemovePodSandbox']);
    expect(syncRun(['put'], true).calls).toEqual(['RunPodSandbox', 'PullImage']);
  });
});

// ── checks against facts recorded on a real kubelet ──────────────────────

const facts = (reach: Record<string, string>, outs: string[] = []): Facts =>
  ({ reach: Object.fromEntries(Object.entries(reach).map(([k, v]) => [k, { exit: 0, out: v }])), term: { main: outs.map((out) => ({ cmd: '', out })) } }) as unknown as Facts;
const goal = (list: { id: string; check: { when?: unknown } }[], id: string) => list.find((g) => g.id === id)!.check.when as (f: Facts) => boolean;

describe('the checks of lesson 1', () => {
  const pods = JSON.stringify({ items: [{ id: 'sb1', metadata: { name: 'web-node-1', uid: 'u', attempt: 0 }, state: 'SANDBOX_READY', createdAt: '1' }] });
  const ctrs = (attempt: number) => JSON.stringify({ containers: [{ id: 'c1', podSandboxId: 'sb1', metadata: { name: 'web', attempt }, state: 'CONTAINER_RUNNING', labels: { 'io.kubernetes.pod.name': 'web-node-1' }, image: { image: 'busybox:1.37' } }] });
  const cri = (attempt: number) => `${pods}\n@@ctrs\n${ctrs(attempt)}`;

  it('passes write on a ready sandbox with a running web container', () => {
    expect(goal(STATIC_TASKS, 'write')(facts({ cri: cri(0), pod: '@file yes\n' }))).toBe(true);
    expect(goal(STATIC_TASKS, 'write')(facts({ cri: `{"items":[]}\n@@ctrs\n{"containers":[]}`, pod: '@file yes\n' }))).toBe(false);
  });

  it('passes restart only after a new attempt in the same sandbox', () => {
    expect(goal(STATIC_TASKS, 'restart')(facts({ cri: cri(0) }))).toBe(false);
    expect(goal(STATIC_TASKS, 'restart')(facts({ cri: cri(1) }))).toBe(true);
  });

  it('passes logs when both the plain log and the CRI log file were printed', () => {
    const f = facts({}, ['tick 10:15:02\ntick 10:15:07\n', '2026-12-03T10:15:02.123456789Z stdout F tick 10:15:02\n']);
    expect(goal(STATIC_TASKS, 'logs')(f)).toBe(true);
  });
});

describe('the checks of lesson 4', () => {
  it('reads the deletion time in the busybox and the bash format', () => {
    expect(deleteSeconds(facts({}, ['pod "web" deleted\nreal\t0m 5.62s\nuser\t0m 0.08s\n']))).toBeCloseTo(5.62);
    expect(deleteSeconds(facts({}, ['pod "web" deleted from default namespace\n\nreal\t0m5.412s\n']))).toBeCloseTo(5.412);
  });

  it('passes grace when the pod is gone, the delete took the hook’s time and bye was shown', () => {
    const f = facts({ pods: '{"items":[]}' }, ['pod "web" deleted\nreal\t0m 5.62s\n', '10:15:02\nbye\n']);
    expect(goal(ORDER_TASKS, 'grace')(f)).toBe(true);
  });
});
