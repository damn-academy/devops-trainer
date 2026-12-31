// fold.predict (contract §8.1): the learner sees a step in notation and picks
// the state it produces among three or four drawings. The wrong drawings are
// the step's recorded mistakes, folded by the engine, and generated variants
// (the mirror image, mountain for valley, the step left out). Candidates that
// look the same as the answer are dropped, so every option differs visibly.
// Graded like a single-choice question; with an `id` the result goes out as
// an `x.fold.result` event for exam boards.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { WidgetReg } from '../../../core/types';
import { bbox, pointInPolygon } from '../geom';
import { renderState, renderStep } from '../notation/render';
import { foldedPoly } from '../state';
import { foldSteps, mistakeState } from '../seq';
import type { FlatState, Op, Timeline, Vec2 } from '../types';
import { loadTimeline, mountAsync, paperOf } from './selfcheck';

interface PredictProps {
  id?: string;
  mode?: 'learn' | 'exam';
  model: string;
  /** The step whose result is asked (index into the expanded steps). */
  step: number;
  alternative?: string;
  prompt?: Bi;
  explain?: Bi;
}

export interface Candidate {
  state: FlatState;
  correct: boolean;
  why: Bi;
}

/** What a state looks like from above, sampled on a grid: the visible side and the layer count at each point. */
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
      out += top < 0 ? '.' : `${s.up[top] === s.colourUp ? 'c' : 'w'}${Math.min(count, 9)}`;
    }
  return out;
}

const swapOp = (op: Op): Op =>
  op.op === 'valley' ? { ...op, op: 'mountain' } : op.op === 'mountain' ? { ...op, op: 'valley' } : op.op === 'insideReverse' ? { ...op, op: 'outsideReverse' } : op.op === 'outsideReverse' ? { ...op, op: 'insideReverse' } : op;

const WHY = {
  mirror: bi('Это зеркальное отражение верного результата: складку сделали на другой стороне модели.', 'This is the mirror image of the right result: the fold was made on the other side of the model.'),
  swap: bi('Здесь сложили наоборот: горой вместо долины или долиной вместо горы, поэтому бумага ушла не на ту сторону.', 'Here the fold went the other way, a mountain for a valley or a valley for a mountain, so the paper went to the wrong side.'),
  skip: bi('Так модель выглядит до шага: складка ещё не сделана.', 'This is the model before the step: the fold has not been made yet.'),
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

/** The options of a prediction: the answer and up to three visibly different wrong states, in a stable shuffled order. */
export function predictCandidates(tl: Timeline, i: number, max = 4): Candidate[] {
  const st = tl.steps[i];
  const right: Candidate = { state: st.after, correct: true, why: WHY.right };
  const wrong: Candidate[] = [];
  (st.def.mistakes ?? []).forEach((m, k) => {
    try {
      wrong.push({ state: mistakeState(tl, i, k), correct: false, why: m.why });
    } catch {
      /* a mistake that cannot be folded is not an option */
    }
  });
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

export const predictWidget: WidgetReg = {
  id: 'fold.predict',
  mount(el, props, ctx) {
    const p = props as PredictProps;
    const exam = p.mode === 'exam' || !!ctx.exam;
    return mountAsync(el, async (root) => {
      const tl = await loadTimeline(p.model, p.alternative);
      const i = Math.max(0, Math.min(tl.steps.length - 1, p.step));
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
      (root.children[1] as HTMLElement).innerHTML = renderStep(tl, i, { ...paper, hideResult: true });
    });
  },
};

