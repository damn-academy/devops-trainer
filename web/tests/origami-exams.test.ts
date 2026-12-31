// The exams, level checks and final project of the origami course (package
// P14): every exam passes the platform's exam linter, seeds draw different
// variants, the reference solutions of the fold tasks are verified by an
// independent checker (exams/verify.ts), the board turns engine results into
// facts the exam page judges, and the level checks and module 19 keep their
// rules.

import { describe, expect, it } from 'vitest';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import type { Exam, Facts } from '../src/core/types';
import { ORIGAMI_EXAM_DEFS, ORIGAMI_P14_EXAMS, ORIGAMI_PART_LIST } from '../src/blocks/origami/exams';
import { solvedIn, toExam } from '../src/blocks/origami/exams/adapter';
import { factResult, joinResults, widgetProps } from '../src/blocks/origami/exams/board-logic';
import { ORIGAMI_PLACEMENT_DATA as ORIGAMI_PLACEMENT } from '../src/blocks/origami/exams/placement';
import { isFoldTask, type FoldTask } from '../src/blocks/origami/exams/types';
import { letters } from '../src/blocks/origami/exams/patterns';
import { goalReached, leaves, locallyFlat, packingValid, repairingFlips, runConstruction } from '../src/blocks/origami/exams/verify';
import { EXAM_MODELS } from '../src/blocks/origami/models/exam';
import { M19_LESSONS, M19_MODULE, M19_QUIZ } from '../src/blocks/origami/m19';
import { foldableScore, parseParts, RUBRIC } from '../src/blocks/origami/m19/project';

const foldTasks = (): FoldTask[] => ORIGAMI_EXAM_DEFS.flatMap((e) => e.tasks.filter(isFoldTask));
const SEEDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('origami exams', () => {
  it('seven exams: six part exams and the final', () => {
    expect(ORIGAMI_P14_EXAMS.map((e) => e.id)).toEqual(['origami.exam.part1', 'origami.exam.part2', 'origami.exam.part3', 'origami.exam.part4', 'origami.exam.part5', 'origami.exam.part6', 'origami.exam.final']);
    expect(ORIGAMI_PART_LIST.map((p) => p.after)).toEqual([4, 9, 11, 13, 16, 18]);
  });

  it.each(ORIGAMI_P14_EXAMS.map((e) => [e.id, e] as const))('%s passes lintExam', (_, exam) => {
    expect(lintExam(exam)).toEqual([]);
  });

  it.each(ORIGAMI_P14_EXAMS.map((e) => [e.id, e] as const))('%s: every seed has a critical task and weights of 100', (_, exam) => {
    for (const s of SEEDS) {
      const drawn = pickTasks(exam, s);
      expect(drawn.some((t) => t.critical)).toBe(true);
      expect(drawn.reduce((a, t) => a + t.weight, 0)).toBe(100);
    }
  });

  it.each(ORIGAMI_P14_EXAMS.filter((e) => e.tasks.some((t) => t.pool)).map((e) => [e.id, e] as const))('%s: seeds draw different variants', (_, exam) => {
    const variants = new Set(SEEDS.map((s) => pickTasks(exam, s).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
  });

  it('pass thresholds: 70% everywhere; the final is the capstone', () => {
    for (const e of ORIGAMI_P14_EXAMS) expect(e.pass).toBe(0.7);
    const final = ORIGAMI_P14_EXAMS.at(-1) as Exam;
    expect(final.kind).toBe('capstone');
    expect(final.tasks.filter((t) => t.critical).map((t) => t.pool)).toEqual(expect.arrayContaining(['a-read', 'c-assign', 'd-pack']));
  });

  it('exams with fold tasks carry the board, and each fold task becomes a real task judged on the board facts', () => {
    for (const def of ORIGAMI_EXAM_DEFS) {
      const exam = toExam(def);
      const folds = def.tasks.filter(isFoldTask);
      expect(!!exam.inTab).toBe(folds.length > 0);
      for (const f of folds) {
        const t = exam.tasks.find((x) => x.id === f.id);
        expect(t?.kind).toBe('real');
      }
    }
    const facts = (fold: Record<string, { solved: boolean; score: number }>) => ({ machines: { paper: { fold } } }) as unknown as Facts;
    expect(solvedIn(facts({ x: { solved: true, score: 1 } }), 'x')).toBe(true);
    expect(solvedIn(facts({ x: { solved: false, score: 0.5 } }), 'x')).toBe(false);
  });
});

describe('the exam board', () => {
  it('passes no reference solution to the engine widgets that do not need one', () => {
    for (const t of foldTasks()) {
      // fold.construct counts the learner's folds against the reference's length, so only it keeps the reference.
      if (t.fold.widget === 'fold.construct') continue;
      for (const w of widgetProps(t.id, t.fold, t.prompt)) expect(JSON.stringify(w.props)).not.toContain('reference');
    }
  });

  it('three predictions count only when all three are right', () => {
    const t = foldTasks().find((x) => x.fold.widget === 'fold.predict')!;
    const ids = widgetProps(t.id, t.fold).map((w) => String(w.props.id));
    expect(ids).toHaveLength(3);
    const parts = new Map(ids.map((id, i) => [id, { solved: i !== 1, score: i !== 1 ? 1 : 0 }]));
    expect(joinResults(t, parts).solved).toBe(false);
    parts.set(ids[1], { solved: true, score: 1 });
    expect(joinResults(t, parts)).toMatchObject({ solved: true, score: 1 });
  });

  it('a construction over its fold budget does not count', () => {
    const t = foldTasks().find((x) => x.fold.widget === 'fold.construct' && x.fold.maxFolds)!;
    const max = (t.fold as { maxFolds: number }).maxFolds;
    expect(joinResults(t, new Map([[t.id, { solved: true, score: 1, folds: max }]])).solved).toBe(true);
    expect(joinResults(t, new Map([[t.id, { solved: true, score: 1, folds: max + 1 }]])).solved).toBe(false);
  });

  it('reads the facts of fold.design and of a fold widget', () => {
    expect(factResult({ design: { design: { p: { pass: true, score: 1 } } } }, 'p')).toEqual({ solved: true, score: 1 });
    expect(factResult({ m: { fold: { q: { solved: false, score: 0.4 } } } }, 'q')).toEqual({ solved: false, score: 0.4 });
    expect(factResult({ m: { fold: {} } }, 'q')).toBeNull();
  });

  it('the packing task goes to fold.design in its exam mode', () => {
    const t = foldTasks().find((x) => x.fold.widget === 'fold.design')!;
    const [w] = widgetProps(t.id, t.fold, t.prompt);
    expect(w.props).toMatchObject({ mode: 'tasks', tasks: [{ kind: 'pack', id: t.id }] });
  });
});

describe('reference solutions', () => {
  it('assignment tasks: the reference folds flat, the untouched pattern does not count', () => {
    for (const t of foldTasks()) {
      if (t.fold.widget !== 'fold.cp' || t.fold.task.kind !== 'assign') continue;
      const task = t.fold.task;
      expect(locallyFlat(task.cp, [...task.reference]), t.id).toBe(true);
      expect(letters(task.cp).every((x) => x === 'U'), t.id).toBe(true);
      expect(locallyFlat(task.cp, letters(task.cp)), t.id).toBe(false);
    }
  });

  it('find tasks: the answer is the set of creases whose flip repairs the pattern', () => {
    for (const t of foldTasks()) {
      if (t.fold.widget !== 'fold.cp' || t.fold.task.kind !== 'find') continue;
      expect(repairingFlips(t.fold.task.cp, letters(t.fold.task.cp)).sort(), t.id).toEqual([...t.fold.task.answer].sort());
    }
  });

  it('constructions reach their goal within the fold budget', () => {
    for (const t of foldTasks()) {
      if (t.fold.widget !== 'fold.construct') continue;
      const r = runConstruction(t.fold.task);
      expect(goalReached(t.fold.task, r.lines), t.id).toBe(true);
      if (t.fold.maxFolds) expect(t.fold.task.reference.length, t.id).toBeLessThanOrEqual(t.fold.maxFolds);
    }
  });

  it('packings are valid at the required scale and every leaf is placed', () => {
    for (const t of foldTasks()) {
      if (t.fold.widget !== 'fold.design') continue;
      const { tree, minScale, reference } = t.fold;
      expect(Object.keys(reference.at).sort(), t.id).toEqual(leaves(tree).sort());
      expect(reference.scale, t.id).toBeGreaterThanOrEqual(minScale);
      expect(packingValid(tree, minScale, reference.at), t.id).toBe(true);
    }
  });

  it('fold and prediction tasks use hidden exam models and states inside them', () => {
    const byId = new Map(EXAM_MODELS.map((m) => [m.id, m]));
    for (const m of EXAM_MODELS) expect((m.catalog as { hidden?: boolean }).hidden, m.id).toBe(true);
    for (const t of foldTasks()) {
      if (t.fold.widget === 'fold.predict') {
        const m = byId.get(t.fold.model);
        expect(m, t.id).toBeDefined();
        expect(t.fold.step + t.fold.count, t.id).toBeLessThanOrEqual(m!.steps.length);
      }
      if (t.fold.widget === 'fold.task') {
        const m = byId.get(t.fold.goal.model);
        expect(m, t.id).toBeDefined();
        expect(t.fold.goal.step, t.id).toBeLessThanOrEqual(m!.steps.length);
        if (t.fold.start !== 'square') expect(t.fold.start.step, t.id).toBeLessThan(t.fold.goal.step);
      }
    }
  });
});

describe('level checks', () => {
  const levels = ['intermediate', 'experienced'] as const;
  it.each(levels)('%s: two variants of 6–10 tasks, at least half folding, at least two key folding tasks', (level) => {
    const own = ORIGAMI_PLACEMENT.filter((t) => t.level === level);
    const variants = [...new Set(own.map((t) => t.variant))].sort();
    expect(variants).toEqual([1, 2]);
    for (const v of variants) {
      const tasks = own.filter((t) => t.variant === v);
      expect(tasks.length).toBeGreaterThanOrEqual(6);
      expect(tasks.length).toBeLessThanOrEqual(10);
      expect(tasks.filter((t) => t.kind === 'fold').length * 2).toBeGreaterThanOrEqual(tasks.length);
      expect(tasks.filter((t) => t.kind === 'fold' && t.key).length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(ORIGAMI_PLACEMENT.map((t) => t.id)).size).toBe(ORIGAMI_PLACEMENT.length);
  });
});

describe('module 19', () => {
  it('introduces no concepts; lessons of 15–40 minutes; ends with the final exam', () => {
    for (const l of M19_LESSONS) {
      expect(l.introduces, l.id).toEqual([]);
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
    }
    expect(M19_MODULE.exam).toBe('origami.exam.final');
    expect(M19_MODULE.lessons).toEqual(M19_LESSONS.map((l) => l.id));
  });

  it('the module quiz has 4–6 items of at least two kinds', () => {
    expect(M19_QUIZ.length).toBeGreaterThanOrEqual(4);
    expect(M19_QUIZ.length).toBeLessThanOrEqual(6);
    expect(new Set(M19_QUIZ.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('the rubric has four criteria of four steps; foldability comes from the checks', () => {
    expect(RUBRIC.map((c) => c.id)).toEqual(['foldable', 'readable', 'intent', 'original']);
    for (const c of RUBRIC) expect(c.anchors).toHaveLength(4);
    expect(foldableScore(undefined)).toBe(0);
    expect(foldableScore({ flat: true })).toBe(1);
    expect(foldableScore({ steps: true })).toBe(2);
    expect(foldableScore({ flat: true, steps: true })).toBe(3);
  });

  it('parses the parts of the idea form', () => {
    expect(parseParts('хвост — 1\nухо — 0,3\nбез длины\nleg - 0.5')).toEqual([
      { name: 'хвост', length: 1 },
      { name: 'ухо', length: 0.3 },
      { name: 'leg', length: 0.5 },
    ]);
  });
});
