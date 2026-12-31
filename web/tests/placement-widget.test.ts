// Practical placement tasks in engine widgets (kind 'widget'): they count as
// practice in the placement contract, score like any other task, and the
// csintro helpers build them from a CsTask with its hidden tests.

import { describe, expect, it } from 'vitest';
import { bi } from '../src/core/i18n';
import type { PlacementTask } from '../src/core/types';
import { lintPlacement, scorePlacement } from '../src/engine/quiz/placement';
import { placeCode, placeWidget, type CsTask } from '../src/blocks/csintro/shared';
import { registry } from '../src/core/registry';
import { lintRegistry } from '../src/core/lint';

const TASK: CsTask = {
  id: 'pw.double',
  title: bi('Удвоение', 'Doubling'),
  prompt: bi('Напишите `double(x)`.', 'Write `double(x)`.'),
  starter: 'def double(x):\n    pass\n',
  tests: [{ kind: 'tests', fn: 'double', ref: 'def double(x):\n    return 2 * x\n', inputs: [[1], [2]] } as never],
};

const q = (id: string, key = false): PlacementTask => ({
  id, kind: 'quiz', level: 'intermediate', key, concepts: [],
  item: { id: `${id}.q`, kind: 'mcq', prompt: bi('?', '?'), options: [{ id: 'a', text: 'a', correct: true }] },
});

describe('placement tasks in widgets', () => {
  it('placeCode builds a widget task with the editor props and no tracer', () => {
    const p = placeCode(TASK, { level: 'intermediate', key: true, concepts: ['csintro.function'] });
    expect(p.kind).toBe('widget');
    if (p.kind !== 'widget') return;
    expect(p.widget).toBe('code');
    expect(p.id).toBe('pw.double');
    expect(p.prompt).toEqual(TASK.prompt);
    const props = p.props as { id: string; trace: unknown; task: { tests: unknown[] } };
    expect(props.id).toBe('pw.double');
    expect(props.trace).toBe(false);
    expect(props.task.tests).toHaveLength(1);
  });

  it('placeCode refuses a task without tests', () => {
    expect(() => placeCode({ ...TASK, tests: undefined }, { level: 'intermediate', key: false, concepts: [] })).toThrow(/no tests/);
  });

  it('widget tasks count as practical in the placement contract', () => {
    const widgets = [1, 2, 3].map((i) => placeWidget(`w${i}`, 'tm', { task: { id: `t${i}` } }, bi('Машина', 'Machine'), { level: 'intermediate', key: i < 3, concepts: [] }));
    const set = [...widgets, q('q1'), q('q2')];
    expect(lintPlacement(set)).toEqual([]);
    expect(lintPlacement([q('a'), q('b'), q('c'), q('d'), q('e')]).join('\n')).toMatch(/practical/);
  });

  it('a widget task scores like any other task, and a failed key fails the check', () => {
    const w = placeWidget('w', 'code', {}, bi('', ''), { level: 'intermediate', key: true, concepts: ['c.w'] });
    const set = [w, q('q1'), q('q2'), q('q3'), q('q4')];
    const all = set.map((t) => ({ id: t.id, right: true }));
    expect(scorePlacement(set, all).passed).toBe(true);
    const r = scorePlacement(set, all.map((a) => (a.id === 'w' ? { ...a, right: false } : a)));
    expect(r.passed).toBe(false);
    expect(r.keysOk).toBe(false);
    expect(r.gaps).toEqual(['c.w']);
  });

  it('the registry lint reports a widget task with an unknown widget', () => {
    const b = registry.blocks.get('csintro')!;
    const bad = placeWidget('pw.bad', 'no-such-widget', {}, bi('', ''), { level: 'intermediate', key: false, concepts: [] });
    b.placement.push(bad);
    try {
      expect(lintRegistry(registry).some((i) => i.where.endsWith('placement.pw.bad') && /unknown widget/.test(i.msg))).toBe(true);
    } finally {
      b.placement.pop();
    }
  });
});
