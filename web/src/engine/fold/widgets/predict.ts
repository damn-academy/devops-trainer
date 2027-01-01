// fold.predict (contract §8.1): the learner sees a step in notation and picks
// the state it produces among three or four drawings. The wrong drawings are
// the step's recorded mistakes, folded by the engine, and generated variants
// (the mirror image, mountain for valley, the step left out). Candidates that
// look the same as the answer are dropped, so every option differs visibly.
// Graded like a single-choice question; with an `id` the result goes out as
// an `x.fold.result` event for exam boards.
//
// A second form asks about an op drawn on a given state instead of a model's
// step (request P2-17c): { start: { sheet, ops }, op, choices: Op[], show:
// 'unfolded' }. The options are the states each op of `choices` gives, opened
// out when `show` is 'unfolded'; after the answer every option shows the op
// that produced it, so the learner sees why the others differ.
//
// A model whose last steps cut the folded sheet and unfold it (request
// P2-17d): asked about the unfolding (`step: 'last'`), the wrong options are
// the sheets those cuts give when one of them is made as its recorded mistake
// or left out, each folded on to the asked step, and only these. With `cut: 'described'` the
// figure shows the folded sheet before the first cut with every cut drawn on
// it, rather than the diagram of the last step.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { WidgetCtx, WidgetReg } from '../../../core/types';
import { bbox, pointInPolygon } from '../geom';
import { renderState, renderStep } from '../notation/render';
import { applyOp } from '../ops/apply';
import { unfold } from '../ops/index';
import { foldedPoly, initialState } from '../state';
import { foldSteps, mistakeState } from '../seq';
import type { FlatState, Op, PaperDef, Timeline, Vec2 } from '../types';
import { loadTimeline, mountAsync, paperOf } from './selfcheck';

interface PredictProps {
  id?: string;
  mode?: 'learn' | 'exam';
  model?: string;
  /** The step whose result is asked (index into the expanded steps), or 'last'. */
  step?: number | 'last';
  /** The op form: the state to start from (a sheet and the ops folded on it). */
  start?: { sheet?: 'square' | Partial<PaperDef>; ops?: Op[] };
  /** The op form: the op drawn on the start state, and the ops whose results are the options. */
  op?: Op;
  choices?: Op[];
  /** 'unfolded': the options show the sheet opened out. */
  show?: 'unfolded' | 'folded';
  /** The model form: 'described' draws the cuts of the model's last steps on the folded sheet before them. */
  cut?: 'described';
  alternative?: string;
  prompt?: Bi;
  explain?: Bi;
}

export interface Candidate {
  state: FlatState;
  correct: boolean;
  why: Bi;
}

/** What a state looks like from above, sampled on a grid: whether there is paper at each point and which side shows. */
export function lookSignature(s: FlatState, frame: [Vec2, Vec2], n = 28): string {
  const [[x0, y0], [x1, y1]] = frame;
  const polys = s.FV.map((_, f) => foldedPoly(s, f));
  let out = '';
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const q: Vec2 = [x0 + ((i + 0.5) / n) * (x1 - x0), y0 + ((j + 0.5) / n) * (y1 - y0)];
      let top = -1;
      let count = 0;
      polys.forEach((p, f) => {
        if (!pointInPolygon(q, p)) return;
        count++;
        if (top < 0 || s.z[f] > s.z[top]) top = f;
      });
      // The layer count cannot be seen in a flat drawing, so only whether paper is there and which side shows count.
      out += top < 0 ? '.' : s.up[top] === s.colourUp ? 'c' : 'w';
      void count;
    }
  return out;
}

const swapOp = (op: Op): Op =>
  op.op === 'valley' ? { ...op, op: 'mountain' } : op.op === 'mountain' ? { ...op, op: 'valley' } : op.op === 'insideReverse' ? { ...op, op: 'outsideReverse' } : op.op === 'outsideReverse' ? { ...op, op: 'insideReverse' } : op;

const WHY = {
  mirror: bi('Это зеркальное отражение верного результата: складку сделали на другой стороне модели.', 'This is the mirror image of the right result: the fold was made on the other side of the model.'),
  swap: bi('Здесь сложили наоборот: горой вместо долины или долиной вместо горы, поэтому бумага ушла не на ту сторону.', 'Here the fold went the other way, a mountain for a valley or a valley for a mountain, so the paper went to the wrong side.'),
  skip: bi('Так модель выглядит до шага: складка ещё не сделана.', 'This is the model before the step: the fold has not been made yet.'),
  cutLeft: bi('Такой лист получится, если пропустить один из резов: на развёртке нет узора, который он даёт.', 'This is the sheet you get if one of the cuts is left out: the unfolded sheet lacks the pattern that cut makes.'),
  right: bi('Верно: так модель выглядит после шага.', 'Right: this is how the model looks after the step.'),
};

function shuffleSeed(key: string): () => number {
  let h0 = 2166136261;
  for (let i = 0; i < key.length; i++) h0 = Math.imul(h0 ^ key.charCodeAt(i), 16777619) >>> 0;
  return () => {
    h0 = Math.imul(h0 ^ (h0 >>> 15), 2246822507) >>> 0;
    h0 = Math.imul(h0 ^ (h0 >>> 13), 3266489909) >>> 0;
    return ((h0 ^= h0 >>> 16) >>> 0) / 4294967296;
  };
}

const cutOnly = (ops: Op[]) => ops.length > 0 && ops.every((op) => op.op === 'cut' || op.op === 'unfold');

/** The steps that cut or unfold the sheet and lead up to step i (with it), in order. */
export function cutRun(tl: Timeline, i: number): number[] {
  const run: number[] = [];
  for (let j = i; j >= 0 && cutOnly(tl.steps[j].def.do); j--) run.unshift(j);
  return run.some((j) => tl.steps[j].def.do.some((op) => op.op === 'cut')) ? run : [];
}

/** The state of step i when step j (in the cut run before it) is made as `ops` instead, the steps after it unchanged. */
function carried(tl: Timeline, j: number, i: number, ops: Op[]): FlatState {
  const defs = tl.steps.slice(j, i + 1).map((st, k) => ({ def: k === 0 ? { ...st.def, do: ops } : st.def }));
  return foldSteps(tl.steps[j].before, defs, j)[defs.length - 1].after;
}

/** The options of a prediction: the answer and up to three visibly different wrong states, in a stable shuffled order. */
export function predictCandidates(tl: Timeline, i: number, max = 4): Candidate[] {
  const st = tl.steps[i];
  const right: Candidate = { state: st.after, correct: true, why: WHY.right };
  const wrong: Candidate[] = [];
  // Cuts before the asked unfolding: each cut made as its mistake, then each cut left out.
  const run = cutRun(tl, i).filter((j) => j < i);
  for (const j of run)
    (tl.steps[j].def.mistakes ?? []).forEach((m) => {
      try {
        wrong.push({ state: carried(tl, j, i, m.do), correct: false, why: m.why });
      } catch {
        /* a mistake that cannot be folded is not an option */
      }
    });
  for (const j of run)
    if (tl.steps[j].def.do.every((op) => op.op === 'cut'))
      try {
        wrong.push({ state: carried(tl, j, i, []), correct: false, why: WHY.cutLeft });
      } catch {
        /* the sheet without this cut may not fold on */
      }
  (st.def.mistakes ?? []).forEach((m, k) => {
    try {
      wrong.push({ state: mistakeState(tl, i, k), correct: false, why: m.why });
    } catch {
      /* a mistake that cannot be folded is not an option */
    }
  });
  // An unfolded cut sheet is symmetric, so its mirror image is the same snowflake turned, and the sheet before
  // the unfolding is still folded: after a cut run only the cut mistakes above are options.
  const cutQuestion = run.length > 0 && wrong.length > 0;
  if (!cutQuestion) {
    // The mirror image of the answer about the vertical axis of its drawing, with the same side up.
    const [[ax0], [ax1]] = bbox(st.after.Vf);
    wrong.push({ state: { ...st.after, Vf: st.after.Vf.map(([x, y]) => [ax0 + ax1 - x, y] as Vec2) }, correct: false, why: WHY.mirror });
    if (st.def.do.some((op) => swapOp(op) !== op))
      try {
        wrong.push({ state: foldSteps(st.before, [{ def: { ...st.def, do: st.def.do.map(swapOp) } }], i)[0].after, correct: false, why: WHY.swap });
      } catch {
        /* the swapped fold may not exist */
      }
    wrong.push({ state: st.before, correct: false, why: WHY.skip });
  }
  const all = [right, ...wrong];
  const frame = bbox(all.flatMap((c) => c.state.Vf));
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const c of all) {
    const sig = lookSignature(c.state, frame);
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(c);
    if (out.length >= max) break;
  }
  const rnd = shuffleSeed(`${tl.model.id}/${i}`);
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}

const L = {
  prompt: bi('Что получится после этого шага? Выберите рисунок.', 'What will this step produce? Pick the drawing.'),
  option: (n: number) => bi(`Вариант ${n}`, `Option ${n}`),
  again: bi('Попробуйте другой вариант.', 'Try another option.'),
  chosen: bi('Ответ выбран; его можно изменить до конца экзамена.', 'Answer chosen; you can change it until the exam ends.'),
};

const OP_WHY = {
  right: bi('Верно: такую фигуру даёт разрез, нарисованный на клине. Под каждым вариантом показан разрез, который к нему ведёт.', 'Right: the cut drawn on the wedge gives this shape. Under each option you see the cut that leads to it.'),
  wrong: bi('Эту фигуру даёт другой разрез: он нарисован под рисунком. Сравните, где он начинается и где кончается.', 'A different cut gives this shape: it is drawn under the picture. Compare where it starts and where it ends.'),
  made: bi('Этот вариант даёт такой разрез', 'This option comes from this cut'),
  prompt: bi('Что получится, когда лист развернут? Выберите рисунок.', 'What appears when the sheet is unfolded? Pick the drawing.'),
};

const DEFAULT_PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' };

/** The options of the op form: the state each choice gives, opened out when asked, in a stable shuffled order. */
export function opCandidates(p: Pick<PredictProps, 'start' | 'op' | 'choices' | 'show'>): { start: FlatState; paper: PaperDef; options: { op: Op; state: FlatState; correct: boolean }[] } {
  const sheet = p.start?.sheet;
  const paper: PaperDef = { ...DEFAULT_PAPER, ...(typeof sheet === 'object' ? sheet : {}) };
  let start = initialState(paper);
  (p.start?.ops ?? []).forEach((op, k) => (start = applyOp(start, op, k).state));
  const key = (o: Op) => JSON.stringify(o);
  const choices = p.choices?.length ? p.choices : p.op ? [p.op] : [];
  const n = (p.start?.ops ?? []).length;
  const options = choices.map((op) => {
    let st = applyOp(start, op, n).state;
    if (p.show === 'unfolded') st = applyOp(st, unfold({ all: true }), n + 1).state;
    return { op, state: st, correct: !!p.op && key(op) === key(p.op) };
  });
  const rnd = shuffleSeed(key(p.op ?? choices[0] ?? { op: 'unfold' }));
  for (let k = options.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [options[k], options[j]] = [options[j], options[k]];
  }
  return { start, paper, options };
}

/** The folded sheet before the first of the cut steps, with the cut of every one of them drawn on it. */
export function describedCuts(tl: Timeline, cuts: number[], paper: { front: string; back: string }, size = 320): string {
  const start = tl.steps[cuts[0]].before;
  const marks = cuts.flatMap((j) => tl.steps[j].plans.flatMap((pl) => pl.marks));
  return renderState(start, { front: paper.front, back: paper.back, marks, size });
}

/** An op drawn on a state: the marks the engine makes for it. */
function opDrawing(start: FlatState, op: Op, paper: PaperDef, size: number, frame?: [Vec2, Vec2]): string {
  const marks = foldSteps(start, [{ def: { do: [op], say: bi('', '') } }], start.step)[0].plans.flatMap((pl) => pl.marks);
  return renderState(start, { front: paper.front, back: paper.back, marks, size, ...(frame ? { frame } : {}) });
}

function mountOpForm(root: HTMLElement, p: PredictProps, ctx: WidgetCtx, exam: boolean): void {
  const { start, paper, options } = opCandidates(p);
  const frame = bbox(options.flatMap((c) => c.state.Vf));
  const startFrame = bbox(start.Vf);
  const status = h('div', { role: 'status' });
  let answered = false;
  let firstScore: number | null = null;
  const made: HTMLElement[] = [];
  const opts = options.map((c, k) => {
    const b = h('button', { type: 'button', class: 'fold-opt', 'aria-pressed': 'false', 'aria-label': t(L.option(k + 1)) });
    b.innerHTML = renderState(c.state, { front: paper.front, back: paper.back, frame, size: 220 });
    b.append(h('span', {}, t(L.option(k + 1))));
    b.addEventListener('click', () => choose(k));
    const m = h('figure', { class: 'fold-fig', hidden: true });
    m.innerHTML = opDrawing(start, c.op, paper, 160, startFrame);
    m.append(h('figcaption', { class: 'fold-note' }, t(OP_WHY.made)));
    made.push(m);
    return h('div', {}, b, m);
  });
  const buttons = opts.map((d) => d.firstChild as HTMLButtonElement);
  const choose = (k: number) => {
    if (answered && !exam) return;
    const c = options[k];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    if (firstScore === null) firstScore = c.correct ? 1 : 0;
    if (p.id) ctx.record({ kind: 'x.fold.result', id: p.id, score: exam ? (c.correct ? 1 : 0) : firstScore, solved: c.correct });
    if (exam) {
      status.textContent = t(L.chosen);
      return;
    }
    buttons[k].classList.add(c.correct ? 'ok' : 'bad');
    status.replaceChildren(h('p', {}, t(c.correct ? OP_WHY.right : OP_WHY.wrong)));
    if (c.correct) {
      answered = true;
      made.forEach((m) => (m.hidden = false));
      if (p.explain) status.append(h('p', {}, t(p.explain)));
      ctx.complete();
    } else status.append(h('p', { class: 'fold-note' }, t(L.again)));
  };
  const fig = h('figure', { class: 'fold-fig' });
  fig.innerHTML = p.op ? opDrawing(start, p.op, paper, 320) : renderState(start, { front: paper.front, back: paper.back, size: 320 });
  root.replaceChildren(h('p', {}, t(p.prompt ?? (p.show === 'unfolded' ? OP_WHY.prompt : L.prompt))), fig, h('div', { class: 'fold-grid' }, opts), status);
}

export const predictWidget: WidgetReg = {
  id: 'fold.predict',
  mount(el, props, ctx) {
    const p = props as PredictProps;
    const exam = p.mode === 'exam' || !!ctx.exam;
    return mountAsync(el, async (root) => {
      if (!p.model) {
        mountOpForm(root, p, ctx, exam);
        return;
      }
      const tl = await loadTimeline(p.model, p.alternative);
      const i = p.step === 'last' ? tl.steps.length - 1 : Math.max(0, Math.min(tl.steps.length - 1, Number(p.step) || 0));
      const paper = paperOf(tl);
      const cands = predictCandidates(tl, i);
      const frame = bbox(cands.flatMap((c) => c.state.Vf));
      const status = h('div', { role: 'status' });
      let answered = false;
      let firstScore: number | null = null;
      const opts = cands.map((c, k) => {
        const b = h('button', { type: 'button', class: 'fold-opt', 'aria-pressed': 'false', 'aria-label': t(L.option(k + 1)) });
        b.innerHTML = renderState(c.state, { ...paper, frame, size: 220 });
        b.append(h('span', {}, t(L.option(k + 1))));
        b.addEventListener('click', () => choose(k));
        return b;
      });
      const choose = (k: number) => {
        if (answered && !exam) return;
        const c = cands[k];
        opts.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
        if (firstScore === null) firstScore = c.correct ? 1 : 0;
        if (p.id) ctx.record({ kind: 'x.fold.result', id: p.id, score: exam ? (c.correct ? 1 : 0) : firstScore, solved: c.correct });
        if (exam) {
          status.textContent = t(L.chosen);
          return;
        }
        opts[k].classList.add(c.correct ? 'ok' : 'bad');
        status.replaceChildren(h('p', {}, t(c.why)));
        if (c.correct) {
          answered = true;
          if (p.explain) status.append(h('p', {}, t(p.explain)));
          ctx.complete();
        } else status.append(h('p', { class: 'fold-note' }, t(L.again)));
      };
      root.replaceChildren(h('p', {}, t(p.prompt ?? L.prompt)), h('figure', { class: 'fold-fig' }), h('div', { class: 'fold-grid' }, opts), status);
      const cuts = p.cut === 'described' ? cutRun(tl, i).filter((j) => tl.steps[j].def.do.some((op) => op.op === 'cut')) : [];
      (root.children[1] as HTMLElement).innerHTML = cuts.length ? describedCuts(tl, cuts, paper) : renderStep(tl, i, { ...paper, hideResult: true });
    });
  },
};


