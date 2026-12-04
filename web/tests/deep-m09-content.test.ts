// Module 9 of Kubernetes Deep Dive: every terminal step of its lessons and
// labs, and every exam task variant, is false at the start and passes after
// its reference solution in the simulator (goals are judged after each line,
// and a goal once done stays done, as in the widgets). Structural rules of
// the module: concepts resolve, labs show no command chips, every exam task
// has a pool, every task that stays in the simulator says why.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import '../src/core/registry';
import type { ExamTask, Lesson, Section, Task, TerminalSection, TerminalSetup } from '../src/core/types';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';
import { DEEP_CONCEPTS } from '../src/blocks/deep/concepts';
import { M09_CONCEPTS } from '../src/blocks/deep/m09/concepts';
import { M09_EXAMS, M09_LESSONS, M09_QUIZ } from '../src/blocks/deep/m09';
import { SOL_M09, SOL_M09_EXAM } from './deep-sol-m09';

const terminals = (l: Lesson) => l.sections.filter((s: Section): s is TerminalSection => s.kind === 'terminal');

async function judge(setup: TerminalSetup, tasks: Task[], sol: Record<string, string[]>): Promise<{ id: string; atStart: boolean; pass: boolean; out: string }[]> {
  const m = await createSimMachine(setup);
  const start = await m.facts();
  const res: { id: string; atStart: boolean; pass: boolean; out: string }[] = [];
  const done = new Set<string>();
  const atStart = Object.fromEntries(tasks.map((t) => [t.id, evaluateCheck(t.check, start, start).pass]));
  let out = '';
  for (const t of tasks) {
    for (const line of sol[t.id] ?? []) {
      out += `$ ${line}\n${stripAnsi((await m.exec(line)).out)}`;
      const f = await m.facts();
      for (const u of tasks) if (!done.has(u.id) && evaluateCheck(u.check, f, start).pass) done.add(u.id);
    }
    res.push({ id: t.id, atStart: atStart[t.id], pass: done.has(t.id), out });
  }
  return res;
}

describe('module 9: reference solutions pass in the simulator', () => {
  for (const l of M09_LESSONS) {
    for (const s of terminals(l)) {
      it(`${l.id} / ${s.id}`, async () => {
        const sol = SOL_M09[l.id]?.[s.id];
        expect(sol, `no solution for ${l.id}/${s.id}`).toBeDefined();
        const res = await judge(s.setup!, s.tasks!, sol!);
        for (const r of res) {
          expect(r.atStart, `${s.id}/${r.id} holds at the start`).toBe(false);
          expect(r.pass, `${s.id}/${r.id} fails after its solution:\n${r.out.slice(-3000)}`).toBe(true);
        }
      }, 60_000);
    }
  }

  for (const exam of M09_EXAMS) {
    for (const t of exam.tasks.filter((x: ExamTask) => x.kind !== 'quiz')) {
      it(`${exam.id} / ${t.id}`, async () => {
        const task = (t as { task: Task }).task;
        const sol = SOL_M09_EXAM[t.id];
        expect(sol, `no solution for ${t.id}`).toBeDefined();
        const res = await judge((t as { setup: TerminalSetup }).setup, [task], { [task.id]: sol! });
        expect(res[0].atStart, `${t.id} holds at the start`).toBe(false);
        expect(res[0].pass, `${t.id} fails after its solution:\n${res[0].out.slice(-3000)}`).toBe(true);
      }, 60_000);
    }
  }
});

describe('module 9: structure', () => {
  const known = new Set([...DEEP_CONCEPTS, ...M09_CONCEPTS].map((c) => c.id));
  it('every concept a lesson, task or quiz item names exists', () => {
    for (const l of M09_LESSONS) {
      for (const c of [...l.introduces, ...(l.uses ?? [])]) expect(known.has(c), `${l.id}: ${c}`).toBe(true);
      for (const s of terminals(l)) for (const t of s.tasks ?? []) for (const c of t.concepts ?? []) expect(known.has(c), `${l.id}/${s.id}/${t.id}: ${c}`).toBe(true);
    }
    for (const q of M09_QUIZ) for (const c of q.concepts ?? []) expect(known.has(c), `${q.id}: ${c}`).toBe(true);
  });
  it('every concept of the module is introduced by the lesson it names', () => {
    const ids = new Set(M09_LESSONS.map((l) => l.id));
    for (const c of M09_CONCEPTS) expect(ids.has(c.introducedIn), c.id).toBe(true);
  });
  it('gives every section of a lesson its own id', () => {
    for (const l of M09_LESSONS) {
      const ids = l.sections.map((s) => s.id);
      expect(ids.length, l.id).toBe(new Set(ids).size);
    }
  });
  it('every task stays in the simulator with a reason on both the tab cluster and the company server', () => {
    for (const l of M09_LESSONS) for (const s of terminals(l)) for (const t of s.tasks ?? []) {
      const r = t.real as { simOnly?: { ru: string }; onServer?: { simOnly?: { ru: string } } } | undefined;
      expect(r?.simOnly?.ru, `${l.id}/${t.id}`).toBeTruthy();
      expect(r?.onServer?.simOnly?.ru, `${l.id}/${t.id}`).toBeTruthy();
    }
  });
  it('labs and exams show no command chips', () => {
    for (const l of M09_LESSONS) for (const s of terminals(l)) for (const t of s.tasks ?? []) expect(t.chips, `${l.id}/${t.id}`).toBeUndefined();
  });
  it('every exam task has a pool and the exam has critical tasks', () => {
    for (const e of M09_EXAMS) {
      for (const t of e.tasks) expect(t.pool, `${e.id}/${t.id}`).toBeTruthy();
      expect(e.tasks.some((t) => t.critical)).toBe(true);
    }
  });
  it('every quiz item a lesson lists is in the bank', () => {
    const bank = new Set(M09_QUIZ.map((q) => q.id));
    for (const l of M09_LESSONS) for (const s of l.sections) if (s.kind === 'quiz') for (const it of s.items) {
      const id = typeof it === 'string' ? it : it.id;
      expect(bank.has(id), `${l.id}: ${id}`).toBe(true);
    }
  });
});
