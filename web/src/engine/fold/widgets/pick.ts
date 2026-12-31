// fold.pick: a question with pictures drawn by the fold engine. The prompt
// may carry a figure (a diagram step, a folded state), and each option is a
// picture, a sentence, or both. The learner picks one; every option then shows
// why it is right or wrong. Pictures come from the same steps as the diagrams
// and «Смотреть сборку», so a question can never disagree with the course.
//
// Props: {
//   id?, prompt: Bi, figure?: Pic, explain?: Bi,
//   options: { pic?: Pic, text?: Bi, correct?: true, why: Bi }[]
// }
// Pic is one of:
//   { model, step, as: 'diagram' }  the diagram of step `step` (1-based) as drawn on the model's sheet;
//   { model, step, as: 'state' }    the paper after `step` steps (0 is the start, 'last' the model);
//   { ops, as: 'diagram' }          the diagram of the last op of the list, after the ones before it;
//   { ops, as: 'state' | 'unfolded' } the paper after the ops, folded or opened out;
//   { ops, as: 'behind' }           the paper after the ops, seen from the back.
// Ops paper: { paper?: Partial<PaperDef> } next to `ops` (white side up by default).

import { h } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { shuffle } from '../../quiz/shuffle';
import { fromBehind, renderState, renderStep } from '../notation/render';
import { applyOp } from '../ops/apply';
import { unfold } from '../ops/index';
import { timeline } from '../seq';
import type { Op, PaperDef, Timeline } from '../types';
import { findModel } from '../view3d/support';
import { opsModel } from './player';
import '../fold.css';

export type Pic =
  | { model: string; step: number | 'last'; as: 'diagram' | 'state' }
  | { ops: Op[]; paper?: Partial<PaperDef>; as: 'diagram' | 'state' | 'unfolded' | 'behind' };

export interface PickOption {
  pic?: Pic;
  text?: Bi;
  correct?: boolean;
  why: Bi;
}

export interface PickProps {
  id?: string;
  prompt: Bi;
  figure?: Pic;
  options: PickOption[];
  explain?: Bi;
  /** 'exam': no reasons, no second try; the board reads the recorded result. */
  mode?: 'lesson' | 'exam';
}

const T = {
  right: bi('Верно.', 'Right.'),
  wrong: bi('Не совсем.', 'Not quite.'),
  again: bi('Попробовать ещё раз', 'Try again'),
  option: (n: number): Bi => bi(`Вариант ${n}`, `Option ${n}`),
};

/** The SVG of a picture. */
export async function drawPic(p: Pic): Promise<string> {
  const L = lang();
  if ('model' in p) {
    const model = await findModel({ model: p.model });
    const tl = timeline(model);
    const N = tl.steps.length;
    if (p.as === 'diagram') {
      const i = p.step === 'last' ? N - 1 : Math.max(0, Math.min(N - 1, Number(p.step) - 1));
      return renderStep(tl, i, { lang: L, hideResult: true });
    }
    const k = p.step === 'last' ? N : Math.max(0, Math.min(N, Number(p.step)));
    const s = k === 0 ? tl.start : tl.steps[k - 1].after;
    return renderState(s, { front: model.paper.front, back: model.paper.back, lang: L });
  }
  // The same blue as the cup the learner has just folded, unless a question asks for another paper.
  const model = opsModel({ ops: p.ops, paper: { front: 'paper.blue', ...p.paper } });
  const tl: Timeline = timeline(model);
  if (p.as === 'diagram') return renderStep(tl, tl.steps.length - 1, { lang: L, hideResult: true, number: undefined });
  let s = tl.final;
  if (p.as === 'unfolded') {
    try {
      s = applyOp(s, unfold({ all: true }), tl.steps.length).state;
    } catch {
      /* nothing folded: the sheet is already open */
    }
  }
  if (p.as === 'behind') s = fromBehind(s);
  return renderState(s, { front: model.paper.front, back: model.paper.back, lang: L });
}

export function mountPick(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const p = rawProps as PickProps;
  const root = h('div', { class: 'fold-pick' });
  el.append(root);
  const order = p.id ? shuffle(p.options.map((_, i) => i), p.id) : p.options.map((_, i) => i);
  const pictured = p.options.some((o) => o.pic);
  const fig = p.figure ? h('div', { class: 'fold-pick-figure' }) : null;
  const list = h('div', { class: `fold-pick-options${pictured ? ' is-pictures' : ''}`, role: 'radiogroup', 'aria-label': t(p.prompt) });
  const verdict = h('p', { class: 'fold-pick-verdict', 'aria-live': 'polite' });
  const againBtn = h('button', { type: 'button', class: 'btn small ghost', hidden: true, onclick: () => reset() }, t(T.again)) as HTMLButtonElement;
  root.append(...([h('p', { class: 'fold-pick-prompt' }, t(p.prompt)), fig, list, verdict, againBtn].filter(Boolean) as HTMLElement[]));
  const exam = p.mode === 'exam' || !!ctx.exam;
  let answered = false;
  let disposed = false;
  const buttons: HTMLButtonElement[] = [];
  const whys: HTMLElement[] = [];

  if (fig && p.figure)
    drawPic(p.figure)
      .then((svg) => !disposed && (fig.innerHTML = svg))
      .catch((e: Error) => fig.replaceChildren(h('p', { class: 'err' }, e.message)));

  order.forEach((idx, n) => {
    const o = p.options[idx];
    const pic = o.pic ? h('span', { class: 'fold-pick-pic' }) : null;
    const why = h('span', { class: 'fold-pick-why', hidden: true }, t(o.why));
    const b = h(
      'button',
      { type: 'button', class: 'fold-pick-option', role: 'radio', 'aria-checked': 'false', 'aria-label': o.text ? t(o.text) : t(T.option(n + 1)), onclick: () => answer(idx, n) },
      h('span', { class: 'fold-pick-no', 'aria-hidden': 'true' }, String(n + 1)),
      pic,
      o.text ? h('span', { class: 'fold-pick-text' }, t(o.text)) : null,
      why,
    ) as HTMLButtonElement;
    if (pic && o.pic)
      drawPic(o.pic)
        .then((svg) => !disposed && (pic.innerHTML = svg))
        .catch((e: Error) => pic.replaceChildren(h('span', { class: 'err' }, e.message)));
    buttons.push(b);
    whys.push(why);
    list.append(b);
  });

  function answer(idx: number, n: number): void {
    if (answered) return;
    answered = true;
    const ok = !!p.options[idx].correct;
    order.forEach((j, m) => {
      const b = buttons[m];
      b.classList.add(p.options[j].correct ? 'is-right' : m === n ? 'is-wrong' : 'is-other');
      b.setAttribute('aria-checked', String(m === n));
      b.setAttribute('aria-disabled', 'true');
      if (!exam && (m === n || p.options[j].correct)) whys[m].hidden = false;
    });
    if (exam) {
      // In an exam the choice is recorded and only the chosen option is marked, without the verdict.
      buttons.forEach((b) => b.classList.remove('is-right', 'is-wrong', 'is-other'));
      buttons[n].classList.add('is-chosen');
    } else {
      verdict.textContent = `${t(ok ? T.right : T.wrong)}${p.explain ? ` ${t(p.explain)}` : ''}`;
      verdict.className = `fold-pick-verdict ${ok ? 'ok' : 'err'}`;
    }
    if (p.id) ctx.record({ kind: 'x.fold.result', id: p.id, score: ok ? 1 : 0, solved: ok, folds: 0 });
    if (ok && !exam) ctx.complete();
    if (!ok && !exam) againBtn.hidden = false;
  }

  function reset(): void {
    answered = false;
    againBtn.hidden = true;
    verdict.textContent = '';
    verdict.className = 'fold-pick-verdict';
    buttons.forEach((b, m) => {
      b.classList.remove('is-right', 'is-wrong', 'is-other');
      b.setAttribute('aria-checked', 'false');
      b.removeAttribute('aria-disabled');
      whys[m].hidden = true;
    });
  }

  return {
    dispose() {
      disposed = true;
      root.remove();
    },
    describe: () => `${t(p.prompt)} ${verdict.textContent ?? ''}`,
  };
}

export const widget: WidgetReg = { id: 'fold.pick', mount: mountPick };
