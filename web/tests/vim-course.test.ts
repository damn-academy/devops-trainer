// @vitest-environment jsdom
// The Vim and Neovim course (hidden): product and module wiring, the key
// trainer's drills replayed through applyDrill, and the practice goals of the
// v86 labs judged on facts recorded from the real editors. With
// VIM_TRACE_OUT set, the drills and the quiz items that ask "what do these
// keys leave" are written out for scripts/vim-course-traces.mjs, which
// replays them in the real Vim and Neovim.

import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { PRODUCTS, visibleProducts } from '../src/core/products';
import { evaluateCheck } from '../src/core/check';
import { checkDrill } from '../src/engine/editor-drill/check';
import { applyDrill } from '../src/engine/editor-drill/session';
import type { Facts, Task } from '../src/core/types';
import { VIM_COURSE_DRILLS } from '../src/blocks/vim/drills';
import { KEY_CASES } from '../src/blocks/vim/quiz-cases';
import { VIM_MODULES } from '../src/blocks/vim/structure';
import { GOAL_CASES } from './fixtures/vim-course-goals';
import { GOAL_SOLUTIONS } from './fixtures/vim-course-solutions';

beforeAll(() => {
  const rect = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} } as DOMRect;
  const list = Object.assign([], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect ??= () => rect;
  Range.prototype.getClientRects ??= () => list;
  (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame ??= (fn: () => void) => setTimeout(fn, 0);
});

describe('course wiring', () => {
  it('is a hidden course product with a hidden block of the same id', () => {
    const p = PRODUCTS.find((x) => x.id === 'vim');
    expect(p?.kind).toBe('course');
    expect(p?.hidden).toBe(true);
    expect(visibleProducts('course').map((x) => x.id)).not.toContain('vim');
    expect(registry.blocks.get('vim')?.hidden).toBe(true);
  });

  it('lists every lesson of the block once, in module order', () => {
    const ids = VIM_MODULES.flatMap((m) => m.lessons);
    expect(registry.blocks.get('vim')!.lessons).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('names every module exam that a lesson links to', () => {
    for (const id of ['vim.exam.m0', 'vim.exam.m1']) expect(registry.exams.get(id)?.block).toBe('vim');
  });
});

describe('shortcut trainer drills', () => {
  for (const drill of VIM_COURSE_DRILLS) {
    it(`${drill.id}: the reference solution reaches the target in the trainer`, () => {
      const st = applyDrill(drill.engine, drill.start, drill.solution);
      expect(checkDrill(drill, st).mismatches.map((m) => m.message.en)).toEqual([]);
    });
  }
});

describe('lab goals on facts recorded from the real editors', () => {
  const task = (lesson: string, section: string, id: string): Task => {
    const s = registry.lessons.get(lesson)?.sections.find((x) => x.id === section);
    const t = s && s.kind === 'widget' ? (s.props as { tasks: Task[] }).tasks.find((x) => x.id === id) : undefined;
    if (!t) throw new Error(`no task ${lesson}/${section}/${id}`);
    return t;
  };
  it('has recorded facts for every solution', () => {
    expect(GOAL_CASES.map((c) => `${c.lesson}/${c.task}/${c.name}`).sort()).toEqual(GOAL_SOLUTIONS.map((c) => `${c.lesson}/${c.task}/${c.name}`).sort());
  });
  for (const c of GOAL_CASES) {
    it(`${c.lesson} ${c.task}: ${c.name}`, () => {
      const r = evaluateCheck(task(c.lesson, c.section ?? 'lab', c.task).check, c.facts as unknown as Facts);
      expect(r.pass).toBe(c.pass);
    });
  }
});

if (process.env.VIM_TRACE_OUT) {
  it('writes the trace cases', () => {
    const cases = [
      ...VIM_COURSE_DRILLS.map((d) => ({ id: d.id, start: d.start, keys: d.solution, target: d.target })),
      ...KEY_CASES,
      ...GOAL_SOLUTIONS.map((g) => {
        const s = registry.lessons.get(g.lesson)?.sections.find((x) => x.id === (g.section ?? 'lab'));
        const setup = s && s.kind === 'widget' ? ((s.props as { setup?: string[] }).setup ?? []) : [];
        return { goal: { lesson: g.lesson, section: g.section, task: g.task, name: g.name, pass: g.pass }, editor: g.editor, file: g.file, keys: g.keys, setup };
      }),
    ];
    writeFileSync(process.env.VIM_TRACE_OUT!, JSON.stringify(cases, null, 1));
  });
}
