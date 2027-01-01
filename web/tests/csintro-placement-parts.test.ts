// @vitest-environment jsdom
// The placement check of csintro goes part by part (plan §2,
// blocks/csintro/exams/placement.ts): six checks, each with 5–10 tasks per
// variant and the key tasks the plan names; a passed check credits only the
// lessons of its part; in part 5 a failed key task leaves only its module
// open. The platform side: Block.placementParts, PlacementTask.part, the
// part of a placement record (app/status.ts) and keysPerModule in
// scorePlacement (engine/quiz/placement.ts).

import { beforeEach, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { lintRegistry } from '../src/core/lint';
import { lessonStatus, placementDisposition } from '../src/app/status';
import { lintPlacement, scorePlacement, tasksOf, variantsOf } from '../src/engine/quiz/placement';
import { CSINTRO_CONCEPTS, moduleOfLesson } from '../src/blocks/csintro/concepts';
import type { PlacementTask } from '../src/core/types';

const block = registry.blocks.get('csintro')!;
const parts = block.placementParts ?? [];
const of = (part: string) => block.placement.filter((t) => t.part === part);

describe('csintro placement by parts', () => {
  it('has the six checks of the plan, and every lesson of modules 1–23 is in exactly one of them', () => {
    expect(parts.map((p) => p.id)).toEqual(['start', 'part1', 'part2', 'part3', 'part4', 'part5']);
    const inParts = parts.flatMap((p) => p.lessons);
    expect(new Set(inParts).size).toBe(inParts.length);
    const planned = block.lessons.filter((id) => moduleOfLesson(id) >= 1 && moduleOfLesson(id) <= 23);
    expect([...inParts].sort()).toEqual([...planned].sort());
    expect(block.placement.every((t) => parts.some((p) => p.id === t.part))).toBe(true);
  });

  it('gives each variant of each check 5–10 tasks, with no task id twice', () => {
    for (const p of parts) expect(lintPlacement(of(p.id), { career: true }), p.id).toEqual([]);
    expect(lintPlacement(block.placement, { career: true }).filter((x) => x.includes('duplicate'))).toEqual([]);
  });

  it('makes key exactly the tasks the plan names', () => {
    const keys = (part: string) => of(part).filter((t) => t.key).map((t) => t.id).sort();
    expect(keys('part1')).toEqual(['csintro.m02.pl-overflow', 'csintro.m03.pl-utf8', 'csintro.m04.pl-by-table']);
    expect(keys('part2')).toEqual(['csintro.m08.pl-memory-t', 'csintro.pl.postage', 'csintro.pl.steps']);
    expect(keys('part3')).toEqual(['csintro.m09.pl-growth', 'csintro.m11.pl-balanced', 'csintro.m12.pl-bfs']);
    expect(keys('part4')).toEqual(['csintro.m14.pl-swap', 'csintro.m15.pl-proof', 'csintro.m16.pl-implies']);
    // Part 5: one key task per module 17–23.
    expect(keys('part5').map((id) => id.split('.')[1])).toEqual(['m17', 'm18', 'm19', 'm20', 'm21', 'm22', 'm23']);
    // Key tasks stand in every variant.
    for (const p of parts) for (const v of variantsOf(of(p.id), 'intermediate')) expect(tasksOf(of(p.id), 'intermediate', v).filter((t) => t.key).length, `${p.id} v${v}`).toBe(of(p.id).filter((t) => t.key).length);
  });

  it('has practical key tasks where the plan asks for a program', () => {
    const kind = (id: string) => block.placement.find((t) => t.id === id)!.kind;
    for (const id of ['csintro.pl.unload', 'csintro.pl.postage', 'csintro.pl.steps', 'csintro.m12.pl-bfs', 'csintro.m14.pl-swap', 'csintro.m16.pl-implies']) expect(kind(id), id).toBe('widget');
  });

  it('lets a part-5 key task name every concept its module introduces', () => {
    for (const t of of('part5').filter((x) => x.key)) {
      const n = Number(t.id.split('.')[1].slice(1));
      const mine = CSINTRO_CONCEPTS.filter((c) => moduleOfLesson(c.introducedIn) === n).map((c) => c.id);
      for (const c of mine) expect(t.concepts, t.id).toContain(c);
    }
    expect(parts.find((p) => p.id === 'part5')?.keysPerModule).toBe(true);
  });

  it('passes the platform linter', () => {
    expect(lintRegistry(registry).filter((i) => i.level === 'error' && i.where.startsWith('block csintro'))).toEqual([]);
  });
});

describe('a part check credits its own part', () => {
  beforeEach(async () => { await store.init(new MemoryBackend()); await store.reset(); });

  const lesson = (id: string) => registry.lessons.get(id)!;
  const part1 = parts.find((p) => p.id === 'part1')!;
  const part2 = parts.find((p) => p.id === 'part2')!;

  it('credits the lessons of the passed part and leaves the other parts as they are', () => {
    store.record({ kind: 'placement.result', block: 'csintro', part: 'part1', claimed: 'intermediate', passed: true, score: 1, failed: [], concepts: [], gaps: [] });
    expect(part1.lessons.every((id) => lessonStatus(lesson(id)) === 'credited')).toBe(true);
    expect(part2.lessons.some((id) => lessonStatus(lesson(id)) === 'credited')).toBe(false);
    expect(placementDisposition(lesson(part2.lessons[0]))).toBeUndefined();
  });

  it('keeps the lessons on the holes of a part check open', () => {
    const hole = lesson(part1.lessons.find((id) => lesson(id).introduces.length)!);
    store.record({ kind: 'placement.result', block: 'csintro', part: 'part1', claimed: 'intermediate', passed: true, score: 0.9, failed: [], concepts: [], gaps: [hole.introduces[0]] });
    expect(placementDisposition(hole)).toBe('recommended');
  });
});

describe('keys per module', () => {
  const task = (id: string, key: boolean, concepts: string[]): PlacementTask => ({ id, kind: 'quiz', level: 'intermediate', key, concepts, item: { id, kind: 'mcq', prompt: { ru: '', en: '' }, options: [] } });
  const tasks = [task('a', true, ['x1', 'x2']), task('b', true, ['y']), ...['c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map((id) => task(id, false, [id]))];
  const answers = tasks.map((t) => ({ id: t.id, right: t.id !== 'a' }));

  it('fails the whole check on a failed key task by default', () => {
    expect(scorePlacement(tasks, answers).passed).toBe(false);
  });
  it('passes with keys per module and leaves the module of the failed key task as a gap', () => {
    const r = scorePlacement(tasks, answers, { keysPerModule: true });
    expect(r.passed).toBe(true);
    expect(r.gaps).toEqual(['x1', 'x2']);
  });
});
