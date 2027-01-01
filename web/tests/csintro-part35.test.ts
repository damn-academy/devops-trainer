// The part 3 and part 5 exams of csintro: the toy computer programs of the
// part 5 exam pass their checks on fixed and generated cases while the wrong
// ones and the starters fail, the SQL queries pass in both languages while
// the wrong ones fail, the map picture of the part 3 exam exists, and every
// editor named by a task is in the exam widget. The Python tasks are run by
// csintro-content.test.ts through PART_TASKS.

import { existsSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { checkProgram } from '../src/engine/machine/check';
import { compareRows, librarySql, ordered, type Rows } from '../src/blocks/csintro/m22/sql-core';
import { PART5_MACHINES, PART5_SQL } from '../src/blocks/csintro/exams/part5-tasks';
import { EXAM_PART3 } from '../src/blocks/csintro/exams/part3';
import { EXAM_PART5 } from '../src/blocks/csintro/exams/part5';
import { pickTasks } from '../src/engine/quiz/exam';

describe('part 5 exam: toy computer programs', () => {
  for (const set of PART5_MACHINES) {
    it(`${set.task.id}: references pass, wrong programs and the starter fail`, () => {
      for (const seed of ['a', 'b', 'c', 'd'])
        for (const [i, src] of set.pass.entries()) {
          const r = checkProgram(set.task, src, seed);
          expect(r.errors, `${set.task.id} pass ${i}`).toEqual([]);
          expect(r.pass, `${set.task.id} pass ${i} seed ${seed}: ${JSON.stringify(r.cases.filter((c) => !c.pass))}`).toBe(true);
        }
      for (const [i, src] of set.fail.entries()) expect(checkProgram(set.task, src, 'a').pass, `${set.task.id} fail ${i}`).toBe(false);
      expect(checkProgram(set.task, set.starter, 'a').pass, `${set.task.id} starter`).toBe(false);
    });
  }
});

describe('part 5 exam: queries to the library', () => {
  it('the reference passes, the starter and the wrong queries fail, in both languages', async () => {
    for (const lang of ['ru', 'en'] as const) {
      const db = await PGlite.create();
      await db.exec(librarySql(lang));
      const run = async (q: string): Promise<Rows> => { const r = await db.query<Record<string, unknown>>(q); return { columns: r.fields.map((f) => f.name), rows: r.rows.map((row) => r.fields.map((f) => row[f.name])) }; };
      for (const t of PART5_SQL) {
        const want = await run(t.ref);
        expect(want.rows.length, t.id).toBeGreaterThan(1);
        expect(compareRows(await run(t.starter), want, ordered(t.ref)), `${t.id} starter`).not.toBeNull();
        for (const f of t.fail ?? []) expect(compareRows(await run(f), want, ordered(t.ref)), `${t.id} ${f}`).not.toBeNull();
      }
      await db.close();
    }
  }, 120000);
});

describe('part 3 and part 5 exams', () => {
  it('the map of the part 3 exam is a file of the site', () => {
    expect(existsSync(new URL('../public/media/csintro/exams/part3-map.svg', import.meta.url))).toBe(true);
  });
  it('every drawn variant has a block for each practical task and weights summing to 100', () => {
    for (const e of [EXAM_PART3, EXAM_PART5]) {
      const editors = Object.keys(((e.inTab?.props ?? {}) as { editors: Record<string, unknown> }).editors);
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
        const drawn = pickTasks(e, seed);
        expect(drawn.reduce((s, t) => s + t.weight, 0), `${e.id} ${seed}`).toBe(100);
        for (const t of drawn) if (t.kind === 'real') for (const g of t.real.goals ?? []) expect(editors, `${e.id} ${t.id}`).toContain(g.on);
      }
    }
  });
});
