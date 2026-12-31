// fold.vm: the valley and mountain explainer of the first lesson. Two small
// 3D sheets lie on the table side by side and bend in a loop: the left one
// towards the viewer into a V (a valley), the right one away into a Λ (a
// mountain). Under each is the same fold as a diagram draws it, with the line
// and the arrow, and one sentence. «Перевернуть листы» turns both sheets over
// in the air: the valley becomes a mountain and the mountain a valley, and the
// diagrams and sentences swap with them.
//
// Props: { front?: paper token, back?: paper token }.

import { calm, h } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import type { Frame } from '../anim';
import { restFrame } from '../anim';
import { renderStep } from '../notation/render';
import { applyOp } from '../ops/apply';
import { foldUnfold, mountain, valley } from '../ops/index';
import { timeline } from '../seq';
import { initialState } from '../state';
import type { FlatState, ModelDef, PaperDef } from '../types';
import { Stage } from '../view3d/stage';
import { paintOf } from '../view3d/support';
import type { Vec3 } from '../view3d/math';
import { foldIcon } from './guided';
import '../fold.css';

const T = {
  valley: bi('Долина', 'Valley'),
  mountain: bi('Гора', 'Mountain'),
  valleySay: bi(
    'Правую половину листа поднимают и кладут поверх листа, и бумага прогибается впадиной, буквой V. На схеме такой сгиб рисуют пунктиром, а стрелка с залитым наконечником показывает, что бумага ложится сверху.',
    'The right half of the sheet is lifted and laid over the sheet, and the paper dips into a trough, a V. A diagram draws this fold as a dashed line, and an arrow with a filled head shows that the paper comes over the top.',
  ),
  mountainSay: bi(
    'Правую половину листа уводят назад, под лист, и бумага встаёт гребнем, буквой Λ. На столе это делают так: лист переворачивают, складывают долиной и переворачивают обратно. На схеме такой сгиб рисуют штрихом с двумя точками, а стрелка с полым наконечником показывает, что бумага уходит за лист.',
    'The right half of the sheet is taken back, under the sheet, and the paper rises into a ridge, a Λ. On a table you do it like this: turn the sheet over, valley fold it and turn it back. A diagram draws this fold as a dash and two dots, and an arrow with a hollow head shows that the paper goes behind the sheet.',
  ),
  flip: bi('Перевернуть оба листа', 'Turn both sheets over'),
  nowLooks: (k: Bi): Bi => bi(`Лист перевернули, и теперь сверху видна ${k.ru.toLowerCase()}`, `The sheet is turned over, and from above it now shows a ${k.en.toLowerCase()}`),
  unflip: bi('Вернуть листы как было', 'Turn the sheets back'),
  flipped: bi(
    'Листы перевернули, а сгибы не трогали. Сгиб долиной с обратной стороны выглядит сгибом горой, а сгиб горой выглядит сгибом долиной: название сгиба зависит от того, с какой стороны на него смотрят.',
    'The sheets were turned over and the folds left alone. A valley fold seen from the back is a mountain fold, and a mountain fold is a valley fold: the name of a fold depends on the side you look at it from.',
  ),
  stage: (k: Bi): Bi => bi(`Лист на столе сгибается: ${k.ru.toLowerCase()}`, `A sheet on the table bends: ${k.en.toLowerCase()}`),
  you: bi('вы смотрите сверху', 'you look from above'),
};

interface Panel {
  stage: Stage;
  kind: 'valley' | 'mountain';
  title: HTMLElement;
  say: HTMLElement;
  pic: HTMLElement;
  icon: HTMLElement;
  badge: HTMLElement;
}

/** The sheet with one crease across the middle, unfolded: both halves bend about it. */
function creasedSheet(paper: PaperDef): FlatState {
  const s0 = initialState(paper);
  return applyOp(s0, foldUnfold({ line: { k: 'now', a: [0.5, 0], b: [0.5, 1] }, moving: { k: 'now', x: 0.8, y: 0.5 }, as: 'valley' }), 0).state;
}

/**
 * The bent sheet: each half rises (valley) or sinks (mountain) about the
 * crease by the angle `a`; `turn` ∈ [0, 1] turns the whole sheet over about
 * the line across the crease, as a hand turns a page.
 */
function bentFrame(s: FlatState, kind: 'valley' | 'mountain', a: number, turn: number): Frame {
  const base = restFrame(s);
  const sg = kind === 'valley' ? 1 : -1;
  const b = Math.PI * turn;
  const layer = base.layers[0];
  return {
    ...base,
    layers: [
      {
        ...layer,
        point: (f, q): Vec3 => {
          const p = layer.point(f, q);
          // Bend about the crease x = 0.5: both halves rise (valley) or sink (mountain).
          const d = p[0] - 0.5;
          const x0 = d * Math.cos(a);
          const z = p[2] + sg * Math.abs(d) * Math.sin(a);
          // Turn over about the crease line itself: the V becomes a Λ.
          return [0.5 + x0 * Math.cos(b) - z * Math.sin(b), p[1], x0 * Math.sin(b) + z * Math.cos(b)];
        },
      },
    ],
  };
}

function diagramOf(kind: 'valley' | 'mountain', paper: PaperDef): string {
  const op = (kind === 'valley' ? valley : mountain)({ line: { k: 'now', a: [0.5, 0], b: [0.5, 1] }, moving: { k: 'now', x: 0.9, y: 0.5 } });
  const model = { id: `origami.inline.vm-${kind}`, title: bi('', ''), paper, steps: [{ do: [op], say: bi('', '') }] } as unknown as ModelDef;
  try {
    return renderStep(timeline(model), 0, { lang: lang(), hideResult: true });
  } catch {
    return '';
  }
}

export function mountVm(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = (rawProps ?? {}) as { front?: string; back?: string };
  const paper: PaperDef = { shape: 'square', sizeCm: [15, 15], front: props.front ?? 'paper.blue', back: props.back ?? 'paper.white', start: 'colour-up' };
  const sheet = creasedSheet(paper);
  const paint = paintOf({ paper });
  const diagrams = { valley: diagramOf('valley', { ...paper, start: 'white-up' }), mountain: diagramOf('mountain', { ...paper, start: 'white-up' }) };
  let flipped = false;
  let turn = 0;
  let turnGoal = 0;
  let raf = 0;
  let t0 = 0;
  let holdUntil = 0;
  const still = calm();

  const root = h('div', { class: 'fold-vm' });
  const panels: Panel[] = (['valley', 'mountain'] as const).map((kind) => {
    const stage = new Stage({ paint, label: t(T.stage(kind === 'valley' ? T.valley : T.mountain)) });
    stage.orbitEnabled = false;
    stage.zoomEnabled = false;
    // Low and a little from the side, so the V and the Λ read in profile.
    stage.setView(0.18, -1.32);
    stage.frameOn([sheet]);
    // Room for the bent halves, which rise above and below the flat sheet.
    stage.zoomBy(0.8);
    const icon = h('span', { class: 'fold-vm-icon' });
    const title = h('h4', { class: 'fold-vm-title' });
    const pic = h('div', { class: 'fold-vm-pic' });
    const say = h('p', { class: 'fold-vm-say' });
    const badge = h('p', { class: 'fold-vm-badge', 'aria-live': 'polite' });
    const card = h('figure', { class: 'fold-vm-card' }, h('div', { class: 'fold-vm-head' }, icon, title), h('div', { class: 'fold-vm-stagebox' }, stage.el, badge), pic, h('figcaption', {}, say));
    root.append(card);
    return { stage, kind, title, say, pic, icon, badge };
  });
  const note = h('p', { class: 'fold-vm-note', 'aria-live': 'polite' });
  const flipBtn = h('button', { type: 'button', class: 'btn fold-vm-flip', 'aria-pressed': 'false', onclick: () => flip() }, t(T.flip)) as HTMLButtonElement;
  const wrap = h('div', { class: 'fold-vm-wrap' }, root, h('div', { class: 'fold-vm-bar' }, flipBtn), note);
  el.append(wrap);

  // The cards keep their text, so the page does not move; a badge on each sheet says what it looks like now.
  for (const p of panels) {
    p.title.textContent = t(p.kind === 'valley' ? T.valley : T.mountain);
    p.say.textContent = t(p.kind === 'valley' ? T.valleySay : T.mountainSay);
    p.pic.innerHTML = diagrams[p.kind];
    p.icon.replaceChildren(foldIcon(p.kind, 28));
  }
  function label(): void {
    for (const p of panels) {
      // After turning over, the valley sheet shows a mountain and the mountain sheet a valley.
      const shown: 'valley' | 'mountain' = flipped ? (p.kind === 'valley' ? 'mountain' : 'valley') : p.kind;
      p.badge.textContent = flipped ? t(T.nowLooks(shown === 'valley' ? T.valley : T.mountain)) : '';
      p.badge.hidden = !flipped;
    }
    note.textContent = flipped ? t(T.flipped) : '';
    flipBtn.textContent = t(flipped ? T.unflip : T.flip);
    flipBtn.setAttribute('aria-pressed', String(flipped));
  }

  function draw(now: number): void {
    raf = 0;
    if (!t0) t0 = now;
    const k = now < holdUntil ? 0.45 : ((now - t0) / 3200) % 1;
    // One whole bend seen: the section counts as watched.
    if (now - t0 > 3400) done();
    // Bend up to 55°, hold, open, hold: a slow breath.
    const a = still ? 0.6 : 0.75 * (k < 0.35 ? Math.sin((k / 0.35) * Math.PI / 2) : k < 0.6 ? 1 : k < 0.9 ? Math.cos(((k - 0.6) / 0.3) * Math.PI / 2) : 0);
    const dt = turnGoal - turn;
    turn = Math.abs(dt) < 0.01 ? turnGoal : turn + Math.sign(dt) * 0.025;
    for (const p of panels) p.stage.show(bentFrame(sheet, p.kind, a * 0.96, still ? turnGoal : turn));
    if (!still || turn !== turnGoal) raf = requestAnimationFrame(draw);
  }

  let seen = false;
  const done = () => {
    if (seen || ctx.exam) return;
    seen = true;
    ctx.complete();
  };

  function flip(): void {
    done();
    flipped = !flipped;
    // While the sheets turn over they stay bent, so the V visibly becomes a Λ.
    holdUntil = performance.now() + 2600;
    turnGoal = flipped ? 1 : 0;
    label();
    if (still) draw(performance.now());
    else if (!raf) raf = requestAnimationFrame(draw);
  }

  label();
  raf = requestAnimationFrame(draw);
  return {
    dispose() {
      cancelAnimationFrame(raf);
      panels.forEach((p) => p.stage.dispose());
      wrap.remove();
    },
    describe: () => panels.map((p) => `${p.title.textContent}: ${p.say.textContent}`).join(' ') + (flipped ? ` ${note.textContent}` : ''),
  };
}

export const widget: WidgetReg = { id: 'fold.vm', mount: mountVm };
