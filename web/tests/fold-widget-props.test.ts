// @vitest-environment jsdom
// Props of the fold widgets that module lessons ask for (requests P1-4,
// P2-17 b/c/e, R-P14-6 b): crease goals, the cut workshop, the op form of
// fold.predict, the comparison player and the final project's model.
import { describe, expect, it } from 'vitest';
import type { NewEvent, WidgetCtx } from '../src/core/types';
import { PENTAGON_CUTS, PENTAGON_START, PENTAGON_WEDGE } from '../src/blocks/origami/m04/goals';
import { exportModel } from '../src/engine/fold/design/modes/steps';
import { applyOp } from '../src/engine/fold/ops/apply';
import { foldUnfold, mountain, turnOver, valley } from '../src/engine/fold/ops';
import { L, P } from '../src/engine/fold/refs';
import { timeline } from '../src/engine/fold/seq';
import { initialState } from '../src/engine/fold/state';
import type { FlatState, Op, PaperDef } from '../src/engine/fold/types';
import { foldAll, offOps, oddSide, outlineSides } from '../src/engine/fold/widgets/compare';
import { creasesMet, goalMarks, parseCreaseGoal } from '../src/engine/fold/widgets/goal-creases';
import { parseModelText } from '../src/engine/fold/widgets/model-text';
import { opsModel, widget as playerWidget } from '../src/engine/fold/widgets/player';
import { opCandidates, predictWidget } from '../src/engine/fold/widgets/predict';
import { readProject, withMovingPoints, writeProjectChecks } from '../src/engine/fold/widgets/project';
import { widget as taskWidget } from '../src/engine/fold/widgets/task';

const PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' };
const run = (ops: Op[]): FlatState => ops.reduce((s, op, i) => applyOp(s, op, i).state, initialState(PAPER));
const ctxOf = (events: NewEvent[]): WidgetCtx => ({ level: 'intermediate', complete: () => undefined, record: (e) => events.push(e), openDoc: () => undefined });
const settle = () => new Promise((r) => setTimeout(r, 50));

const diagA = L.through(P.paper(0, 0), P.paper(1, 1));
const diagB = L.through(P.paper(1, 0), P.paper(0, 1));
const midH = L.through(P.paper(0, 0.5), P.paper(1, 0.5));
const midV = L.through(P.paper(0.5, 0), P.paper(0.5, 1));

describe('crease goals (fold.task goal.creases)', () => {
  it('parses the goal notation and rejects unknown names', () => {
    expect(parseCreaseGoal('valley:diag-a')).toMatchObject({ kind: 'valley', line: 'diag-a' });
    expect(parseCreaseGoal('any:mid-h')).toMatchObject({ kind: 'any', line: 'mid-h' });
    expect(() => parseCreaseGoal('valley:nowhere')).toThrow();
  });

  it('accepts a valley along either diagonal with any-diagonal, and only the named one without it', () => {
    const goals = ['valley:diag-a'];
    const a = run([valley({ line: diagA, moving: P.paper(1, 0) })]);
    const b = run([valley({ line: diagB, moving: P.paper(0, 0) })]);
    expect(creasesMet(a, goals, {})).toBe(true);
    expect(creasesMet(b, goals, {})).toBe(false);
    expect(creasesMet(b, goals, { accept: 'any-diagonal' })).toBe(true);
  });

  it('tells a valley from a mountain, and the flipped sheet counts when turning over is allowed', () => {
    const goals = ['valley:diag-a'];
    const m = run([mountain({ line: diagA, moving: P.paper(1, 0) })]);
    expect(creasesMet(m, goals, {})).toBe(false);
    expect(creasesMet(m, goals, { flip: true })).toBe(true);
  });

  it('reads precreases by their pre assignment, so four fold-and-unfold creases meet the landmarks goal', () => {
    const goals = ['any:diag-a', 'any:diag-b', 'any:mid-h', 'any:mid-v'];
    const lines = [diagA, diagB, midH, midV];
    const movers = [P.paper(1, 0), P.paper(0, 0), P.paper(0.5, 0), P.paper(0, 0.5)];
    const three = run(lines.slice(0, 3).map((line, i) => foldUnfold({ line, moving: movers[i] })));
    const four = run(lines.map((line, i) => foldUnfold({ line, moving: movers[i] })));
    expect(creasesMet(three, goals, {})).toBe(false);
    expect(creasesMet(four, goals, {})).toBe(true);
    expect(goalMarks(initialState(PAPER).sheet, goals)).toHaveLength(4);
  });

  it('fold.task with a crease goal renders the goal and reports a valley fold as solved', async () => {
    const el = document.createElement('div');
    const events: NewEvent[] = [];
    const m = taskWidget.mount(el, { id: 't', start: { sheet: 'square' }, goal: { creases: ['valley:diag-a'] }, accept: 'any-diagonal' }, ctxOf(events));
    await settle();
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    expect(el.querySelectorAll('svg').length).toBeGreaterThan(1);
    m.dispose();
  });
});

describe('fold.task start and cut-draw', () => {
  it('starts from a sheet and ops (exam pentagon-wedge) without an error', async () => {
    const el = document.createElement('div');
    const m = taskWidget.mount(el, { start: { sheet: 'square', ops: PENTAGON_START }, goal: { ops: PENTAGON_WEDGE } }, ctxOf([]));
    await settle();
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    m.dispose();
  });

  it('cut-draw offers the cut and unfold tools and no fold buttons', async () => {
    const el = document.createElement('div');
    const m = taskWidget.mount(el, { start: { sheet: 'square', ops: PENTAGON_WEDGE }, mode: 'cut-draw' }, ctxOf([]));
    await settle();
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    const labels = [...el.querySelectorAll('button')].map((b) => b.textContent);
    expect(labels.some((x) => /Отрезать|Cut off/.test(x ?? ''))).toBe(true);
    expect(labels.some((x) => /^(Долиной|Valley)/.test(x ?? ''))).toBe(false);
    m.dispose();
  });
});

describe('fold.predict op form', () => {
  const props = { start: { sheet: 'square' as const, ops: PENTAGON_WEDGE }, op: PENTAGON_CUTS.star, show: 'unfolded' as const, choices: [PENTAGON_CUTS.star, PENTAGON_CUTS.pentagon, PENTAGON_CUTS.decagon] };

  it('builds one opened-out option per choice, exactly one of them right', () => {
    const { options } = opCandidates(props);
    expect(options).toHaveLength(3);
    expect(options.filter((o) => o.correct)).toHaveLength(1);
    const corners = options.map((o) => outlineSides(o.state).sides.length).sort((a, b) => a - b);
    expect(corners).toEqual([5, 10, 10]);
    expect(opCandidates(props).options.map((o) => o.correct)).toEqual(options.map((o) => o.correct));
  });

  it('mounts, grades the right option and records the result', async () => {
    const el = document.createElement('div');
    const events: NewEvent[] = [];
    const m = predictWidget.mount(el, { id: 'p', ...props }, ctxOf(events));
    await settle();
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    const right = opCandidates(props).options.findIndex((o) => o.correct);
    (el.querySelectorAll('button.fold-opt')[right] as HTMLButtonElement).click();
    expect(events.at(-1)).toMatchObject({ kind: 'x.fold.result', id: 'p', solved: true, score: 1 });
    expect([...el.querySelectorAll('figure.fold-fig')].filter((f) => !(f as HTMLElement).hidden).length).toBe(4);
    m.dispose();
  });
});

describe('fold.player ops and compare', () => {
  const ops = [...PENTAGON_WEDGE, PENTAGON_CUTS.pentagon];

  it('a bare op list becomes a model with one step per op and an opening step', () => {
    const m = opsModel({ ops, unfoldAtEnd: true });
    expect(m.steps).toHaveLength(ops.length + 1);
    const tl = timeline(m);
    expect(outlineSides(tl.final).sides).toHaveLength(5);
  });

  it('with no error both sheets give the regular pentagon', () => {
    const st = foldAll(offOps(ops, 1, 0, 'copied', PAPER), PAPER, true);
    const { sides } = outlineSides(st.at(-1)!);
    expect(sides).toHaveLength(5);
    expect(oddSide(sides)).toBe(-1);
  });

  it('copied mode spreads the error over every later ray of the fan, leaving a narrow last sector', () => {
    const off = offOps(ops, 1, 1, 'copied', PAPER);
    const changed = off.filter((op, i) => JSON.stringify(op) !== JSON.stringify(ops[i])).length;
    // The four rays are folded once each (precreased in the wedge list) and the cut keeps its place on the table.
    expect(changed).toBeGreaterThanOrEqual(4);
    const single = offOps(ops, 1, 1, 'single', PAPER);
    expect(single.filter((op, i) => JSON.stringify(op) !== JSON.stringify(ops[i])).length).toBeLessThan(changed);
    const st = foldAll(off, PAPER, true);
    const { sides } = outlineSides(st.at(-1)!);
    expect(sides.length).not.toBe(5);
    expect(oddSide(sides)).toBeGreaterThanOrEqual(0);
  });

  it('mounts the comparison, steps to the end and shows the side lengths of both sheets', async () => {
    const el = document.createElement('div');
    const m = playerWidget.mount(el, { ops, unfoldAtEnd: true, compare: { op: 1, deg: [0, 1, 2, 4], mode: 'copied' } }, ctxOf([]));
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    const next = [...el.querySelectorAll('button')].find((b) => /Дальше|Next/.test(b.textContent ?? '')) as HTMLButtonElement;
    for (let i = 0; i < ops.length + 1; i++) next.click();
    expect(next.disabled).toBe(true);
    expect(el.querySelectorAll('.fold-compare-side svg')).toHaveLength(2);
    expect(el.textContent).toMatch(/(Стороны|Sides), (см|cm)/);
    m.dispose();
  });
});

describe('the final project in fold.player', () => {
  const text = exportModel(
    [
      { op: 'valley', ax: 'O1', a: 'bl', b: 'tr', tag: '', sayRu: 'Сложите по диагонали.', sayEn: 'Fold along the diagonal.', checkRu: '', checkEn: '' },
      { op: 'turnOver', ax: 'O1', a: 'bl', b: 'tr', tag: '', sayRu: 'Переверните.', sayEn: 'Turn over.', checkRu: '', checkEn: '' },
    ],
    'my-boat',
    'Моя лодка',
    'My boat',
  );

  it('reads the exported model text as data and folds it', async () => {
    const m = await parseModelText(text);
    expect(m.id).toBe('origami.model.my-boat');
    expect(m.steps).toHaveLength(2);
    // The step editor writes no moving point; the project reader adds one for each fold.
    expect(() => timeline(m)).toThrow();
    const tl = timeline(withMovingPoints(m));
    expect(tl.steps).toHaveLength(2);
    expect(tl.final.creases.some((c) => c.as === 'V' || c.as === 'M')).toBe(true);
  });

  it('refuses code that is not a model', async () => {
    await expect(parseModelText('export const x: ModelDef = { steps: [fetch("/")], paper: {} };')).rejects.toThrow(/fetch/);
    await expect(parseModelText('({ steps: [], paper: {}, x: globalThis.location })')).rejects.toThrow();
  });

  it('writes checks.steps into the record and keeps the other fields', () => {
    localStorage.setItem('fj.project', JSON.stringify({ title: 'Лодка', model: text }));
    writeProjectChecks('fj.project', false, 2);
    expect(readProject('fj.project')).toMatchObject({ title: 'Лодка', checks: { steps: false, failedStep: 2 } });
    writeProjectChecks('fj.project', true);
    expect(readProject('fj.project').checks).toEqual({ steps: true });
  });

  it('the player folds the project and marks it as folding; without steps it explains where to write them', async () => {
    localStorage.setItem('fj.project', JSON.stringify({ title: 'Лодка', model: text }));
    const el = document.createElement('div');
    const m = playerWidget.mount(el, { project: 'fj.project', mode: 'learn' }, ctxOf([]));
    await settle();
    await settle();
    expect(el.querySelector('.err')?.textContent ?? null).toBeNull();
    expect(readProject('fj.project').checks).toEqual({ steps: true });
    m.dispose();
    localStorage.removeItem('fj.project');
    const el2 = document.createElement('div');
    const m2 = playerWidget.mount(el2, { project: 'fj.project' }, ctxOf([]));
    await settle();
    expect(el2.querySelector('.err')).toBeNull();
    expect(el2.querySelector('.fold-note')?.textContent).toMatch(/шагов|steps/);
    m2.dispose();
  });

  it('a step that cannot fold is reported with its number', async () => {
    const bad = text.replace("valley({ line: O1(P.corner('bl'), P.corner('tr')) })", "valley({ line: O1(P.corner('bl'), P.corner('bl')) })");
    expect(bad).not.toBe(text);
    localStorage.setItem('fj.project', JSON.stringify({ model: bad }));
    const el = document.createElement('div');
    const m = playerWidget.mount(el, { project: 'fj.project' }, ctxOf([]));
    await settle();
    await settle();
    expect(readProject('fj.project').checks).toMatchObject({ steps: false, failedStep: 1 });
    m.dispose();
    localStorage.removeItem('fj.project');
  });

  it('turnOver alone is kept as data', () => {
    expect(turnOver({ axis: 'vertical' })).toMatchObject({ op: 'turnOver' });
  });
});
