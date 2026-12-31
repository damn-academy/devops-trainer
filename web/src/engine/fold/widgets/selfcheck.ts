// fold.selfcheck (contract §7): after a step the learner compares their paper
// with the reference drawing, which can also be seen from behind, and answers
// «Да» or «Нет, иначе». «Нет» opens the step's mistake gallery: every
// `mistakes[i]` folded by the engine and drawn beside the reference, with why
// it happens and how to undo it. The answer is stored as an event and never
// graded. The helpers at the top are shared by the text widgets of the engine.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { loadAllModels } from '../models';
import { fromBehind, renderState, renderStep, SHEET_CSS } from '../notation/render';
import { getModel, mistakeState, timeline } from '../seq';
import type { FlatState, Timeline } from '../types';

// ── Shared helpers ─────────────────────────────────────────────────────────

/** The CSS of the engine's text widgets, injected once per document. */
export const TEXT_CSS = `${SHEET_CSS}
.fold-w{display:grid;gap:14px;max-width:760px;margin-inline:auto;overflow-wrap:anywhere}
.fold-w *{box-sizing:border-box;min-width:0}
.fold-w :is(p,h3,h4){margin:0}
.fold-w .fold-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.fold-w .btn{min-height:32px}
.fold-w .fold-fig{margin:0;display:grid;gap:6px;justify-items:center}
.fold-w .fold-fig svg{width:100%;max-width:340px;height:auto}
.fold-w .fold-fig figcaption{font-size:.92em;text-align:center}
.fold-w .fold-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.fold-w .fold-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;align-items:start;border-top:1px solid var(--line,#ddd);padding-top:12px}
.fold-w .fold-opt{display:grid;gap:6px;justify-items:center;padding:8px;border:1px solid var(--line,#ccc);border-radius:var(--r,8px);background:var(--bg,#fff);color:inherit;font:inherit;cursor:pointer;min-height:44px}
.fold-w .fold-opt svg{width:100%;height:auto;pointer-events:none}
.fold-w .fold-opt[aria-pressed=true]{border-color:var(--ink,#111);box-shadow:inset 0 0 0 2px var(--ink,#111)}
.fold-w .fold-opt.ok{border-color:#2e8b47;box-shadow:inset 0 0 0 2px #2e8b47}
.fold-w .fold-opt.bad{border-color:#b3261e;box-shadow:inset 0 0 0 2px #b3261e}
.fold-w [role=status]:empty{display:none}
.fold-w .fold-note{font-size:.92em;opacity:.85}
.fold-w [hidden]{display:none!important}`;

export function ensureTextCss(doc: Document = document): void {
  if (doc.getElementById('fold-text-css')) return;
  const st = doc.createElement('style');
  st.id = 'fold-text-css';
  st.textContent = TEXT_CSS;
  doc.head.append(st);
}

/** An element holding an SVG string. */
export function svgBox(svg: string, cls = 'fold-svgbox'): HTMLElement {
  const d = h('div', { class: cls });
  d.innerHTML = svg;
  return d;
}

export function figure(svg: string, caption?: Bi | string): HTMLElement {
  const f = h('figure', { class: 'fold-fig' });
  f.innerHTML = svg;
  if (caption) f.append(h('figcaption', {}, typeof caption === 'string' ? caption : t(caption)));
  return f;
}

/** The model's timeline, loading the model files on first use. */
export async function loadTimeline(id: string, alternative?: string): Promise<Timeline> {
  if (!getModel(id)) await loadAllModels();
  const m = getModel(id);
  if (!m) throw new Error(`fold: no model '${id}'`);
  return timeline(m, alternative);
}

/** Mounts after the model loads; shows a short line while it loads and the reason when it cannot. */
export function mountAsync(el: HTMLElement, build: (root: HTMLElement) => Promise<(() => void) | void>): Mounted {
  ensureTextCss();
  const root = h('section', { class: 'fold-w' }, h('p', { class: 'fold-note' }, t(bi('Загружаем модель…', 'Loading the model…'))));
  el.append(root);
  let cleanup: (() => void) | void;
  let gone = false;
  build(root)
    .then((c) => {
      if (gone) c?.();
      else cleanup = c;
    })
    .catch((e: unknown) => {
      root.replaceChildren(h('p', { role: 'alert' }, t(bi('Модель не удалось загрузить: ', 'The model could not be loaded: ')) + (e instanceof Error ? e.message : String(e))));
    });
  return {
    dispose() {
      gone = true;
      cleanup?.();
      root.remove();
    },
    describe: () => root.innerText ?? root.textContent ?? '',
  };
}

export const paperOf = (tl: Timeline) => ({ front: tl.model.paper.front, back: tl.model.paper.back });

// ── The self-check ─────────────────────────────────────────────────────────

const L = {
  ask: bi('Ваша модель выглядит так?', 'Does your model look like this?'),
  yes: bi('Да', 'Yes'),
  no: bi('Нет, иначе', 'No, it looks different'),
  behind: bi('Посмотреть сзади', 'View from behind'),
  front: bi('Посмотреть спереди', 'View from the front'),
  reference: bi('Так должно получиться', 'This is how it should look'),
  good: bi('Отлично, переходите к следующему шагу.', 'Good, go on to the next step.'),
  gallery: bi('Сравните свою модель с частыми ошибками этого шага. Если узнали свою, разверните последнюю складку и сложите шаг ещё раз.', 'Compare your model with the usual mistakes of this step. If you recognise yours, unfold the last fold and do the step again.'),
  noMistakes: bi('Для этого шага типичных ошибок не записано. Сравните свою бумагу со схемой шага: совпадают ли линия сгиба и направление стрелки? Разверните последнюю складку и повторите шаг.', 'No typical mistakes are recorded for this step. Compare your paper with the step diagram: do the fold line and the arrow match? Unfold the last fold and repeat the step.'),
  mistake: bi('Так бывает, если ошибиться', 'This happens after a mistake'),
  undo: bi('Как исправить: разверните последнюю складку и повторите шаг: ', 'How to fix it: unfold the last fold and repeat the step: '),
};

export interface SelfcheckOptions {
  /** Called with the learner's answer. */
  onAnswer?(ok: boolean): void;
}

/** The self-check of one step of a timeline; the player mounts it under its stage. */
export function mountSelfcheck(el: HTMLElement, tl: Timeline, i: number, ctx: Pick<WidgetCtx, 'record'>, opt: SelfcheckOptions = {}): Mounted {
  ensureTextCss();
  const st = tl.steps[i];
  const paper = paperOf(tl);
  const root = h('section', { class: 'fold-w fold-selfcheck' });
  let behind = false;
  const ref = h('div');
  const draw = (s: FlatState) => renderState(behind ? fromBehind(s) : s, { ...paper, title: t(L.reference) });
  const paint = () => ref.replaceChildren(figure(draw(st.after), L.reference));
  paint();
  const turn = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false' }, t(L.behind));
  turn.addEventListener('click', () => {
    behind = !behind;
    turn.setAttribute('aria-pressed', String(behind));
    turn.textContent = t(behind ? L.front : L.behind);
    paint();
    if (!gallery.hidden) fillGallery();
  });
  const status = h('p', { role: 'status' });
  const gallery = h('div', { class: 'fold-gallery', hidden: true });
  const answer = (ok: boolean) => {
    ctx.record({ kind: 'x.fold.selfcheck', model: tl.model.id, step: i, ok });
    opt.onAnswer?.(ok);
    status.textContent = ok ? t(L.good) : '';
    gallery.hidden = ok;
    if (!ok) fillGallery();
  };
  const fillGallery = () => {
    const ms = st.def.mistakes ?? [];
    gallery.replaceChildren(h('p', {}, t(ms.length ? L.gallery : L.noMistakes)));
    if (!ms.length) {
      gallery.append(figure(renderStep(tl, i, paper)));
      return;
    }
    ms.forEach((m, k) => {
      let svg: string;
      try {
        svg = draw(mistakeState(tl, i, k));
      } catch {
        svg = '';
      }
      const pair = h('div', { class: 'fold-pair' }, figure(draw(st.after), L.reference));
      if (svg) pair.append(figure(svg, L.mistake));
      pair.append(h('p', {}, t(m.why)), h('p', { class: 'fold-note' }, t(L.undo) + t(st.def.say)));
      gallery.append(pair);
    });
  };
  const yes = h('button', { type: 'button', class: 'btn primary' }, t(L.yes));
  const no = h('button', { type: 'button', class: 'btn' }, t(L.no));
  yes.addEventListener('click', () => answer(true));
  no.addEventListener('click', () => answer(false));
  root.append(ref, h('div', { class: 'fold-row' }, turn), h('p', {}, t(L.ask)), h('div', { class: 'fold-row' }, yes, no), status, gallery);
  el.append(root);
  return {
    dispose: () => root.remove(),
    describe: () => `${t(L.ask)} ${t(st.def.check ?? st.def.say)}`,
  };
}

interface SelfcheckProps {
  model: string;
  step: number;
  alternative?: string;
}

export const selfcheckWidget: WidgetReg = {
  id: 'fold.selfcheck',
  mount(el, props, ctx) {
    const p = props as SelfcheckProps;
    let inner: Mounted | undefined;
    const outer = mountAsync(el, async (root) => {
      const tl = await loadTimeline(p.model, p.alternative);
      const i = Math.max(0, Math.min(tl.steps.length - 1, p.step ?? tl.steps.length - 1));
      root.replaceChildren();
      inner = mountSelfcheck(root, tl, i, ctx, { onAnswer: (ok) => ok && ctx.complete() });
      return () => inner?.dispose();
    });
    return { dispose: () => outer.dispose(), describe: () => inner?.describe?.() ?? outer.describe?.() ?? '' };
  },
};
