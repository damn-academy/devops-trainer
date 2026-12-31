// The guided mode of fold.task: the widget knows the folds that lead to the
// goal and takes the learner through them one at a time on a large 3D sheet.
// For a fold it asks the learner to touch the point that moves (a pulsing
// marker on the paper), then the point where it lands (or to drag the first
// point onto the second), then to choose «Поверх листа — сгиб долиной» or «Под
// лист — сгиб горой». A wrong choice is shown on the sheet: the flap starts to move the way
// the learner chose and a bubble says why that is not this fold. A right one
// folds the paper and shows the step as a diagram draws it. Turning over and
// rotating are one button each; any other operation is shown by «Показать».
//
// The folds come from a timeline: a model's steps between the start and the
// goal, or the start ops and goal ops of an op task folded as an inline model.

import { calm, h } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { WidgetCtx } from '../../../core/types';
import { frameAt, opFrame, restFrame, stepDuration } from '../anim';
import { renderState, renderStep } from '../notation/render';
import { facesAt } from '../state';
import type { Mark, PaperDef, Timeline, TimelineStep, Vec2 } from '../types';
import { Stage } from '../view3d/stage';
import { extent, paintOf } from '../view3d/support';
import type { Vec3 } from '../view3d/math';

export interface GuideSpec {
  tl: Timeline;
  /** Steps [from, to) of the timeline are guided. */
  from: number;
  to: number;
  paper: PaperDef;
}

type Kind = 'valley' | 'mountain' | 'precrease';

/** What the learner does in one step. */
type Plan =
  | { do: 'fold'; kind: Kind; from: Vec2; to: Vec2; line: [Vec2, Vec2] | null }
  | { do: 'turn' }
  | { do: 'rotate' }
  | { do: 'show' };

const T = {
  stepOf: (i: number, n: number): Bi => bi(`Шаг ${i} из ${n}`, `Step ${i} of ${n}`),
  tapFrom: (name: Bi): Bi => bi(`Нажмите на ${name.ru}: эту часть листа вы сейчас согнёте.`, `Tap ${name.en}: this is the part of the sheet you are about to fold.`),
  tapTo: (name: Bi): Bi =>
    bi(`Теперь нажмите на ${name.ru}: сюда ляжет первая точка. Можно и перетащить первую точку сюда пальцем или мышью.`, `Now tap ${name.en}: the first point lands here. You can also drag the first point here with a finger or the mouse.`),
  choose: bi('Оранжевая линия показывает, где пройдёт сгиб. Куда положить эту часть листа: поверх листа или назад, под лист?', 'The orange line shows where the fold goes. Where does this part of the sheet go: over the sheet, or back under it?'),
  chooseOne: bi('Оранжевая линия показывает, где пройдёт сгиб. Сложите по ней и сразу разверните.', 'The orange line shows where the fold goes. Fold along it and unfold at once.'),
  valleyBtn: bi('Поверх листа — сгиб долиной', 'Over the sheet — valley fold'),
  mountainBtn: bi('Под лист — сгиб горой', 'Under the sheet — mountain fold'),
  precreaseBtn: bi('Сложить и развернуть', 'Fold and unfold'),
  turnBtn: bi('Перевернуть лист', 'Turn the sheet over'),
  rotateBtn: bi('Повернуть лист', 'Rotate the sheet'),
  turnSay: bi('Переверните лист слева направо, как страницу книги: то, что лежало сверху, окажется снизу. Нажмите кнопку, и лист на экране перевернётся так же.', 'Turn the sheet over from left to right, like the page of a book: what lay on top ends up underneath. Press the button, and the sheet on the screen turns over the same way.'),
  rotateSay: bi('Поверните лист на столе, не переворачивая его. Нажмите кнопку, и лист на экране повернётся так же.', 'Rotate the sheet on the table without turning it over. Press the button, and the sheet on the screen rotates the same way.'),
  showBtn: bi('Показать этот шаг', 'Show this step'),
  showSay: bi('Этот шаг сложнее одного сгиба. Нажмите «Показать этот шаг» и повторите движение на своём листе.', 'This step is more than one fold. Press “Show this step” and repeat the movement on your sheet.'),
  wrongPoint: bi('Это другая точка. Нужна та, что мигает оранжевым.', 'That is another point. You need the one blinking orange.'),
  dropMiss: bi('Угол нужно отпустить на мигающей точке. Попробуйте ещё раз.', 'Let go of the corner on the blinking point. Try again.'),
  wrongValley: bi(
    'Не туда: так часть листа ушла бы назад, под лист, а в этом шаге её кладут поверх листа. Это сгиб долиной: выберите «Поверх листа».',
    'Not this way: the part of the sheet would go back, under the sheet, but in this step it is laid over the sheet. This is a valley fold: choose “Over the sheet”.',
  ),
  wrongMountain: bi(
    'Не туда: так часть листа легла бы поверх листа, а в этом шаге её убирают назад, под лист. Это сгиб горой: выберите «Под лист».',
    'Not this way: the part of the sheet would be laid over the sheet, but in this step it goes back, under the sheet. This is a mountain fold: choose “Under the sheet”.',
  ),
  doneValley: bi(
    'Получилось. На схеме этот шаг нарисован так: пунктир — линия сгиба долиной, стрелка с залитым наконечником показывает, куда ложится бумага.',
    'Done. A diagram draws this step like this: the dashed line is the valley fold line, and the arrow with a filled head shows where the paper goes.',
  ),
  doneMountain: bi(
    'Получилось. На схеме этот шаг нарисован так: штрих с двумя точками — линия сгиба горой, стрелка с полым наконечником показывает, что бумага уходит назад.',
    'Done. A diagram draws this step like this: a dash and two dots is the mountain fold line, and the arrow with a hollow head shows that the paper goes behind.',
  ),
  donePre: bi('Получилось: на листе осталась линия сгиба. На схеме такой шаг рисуют стрелкой с двумя наконечниками.', 'Done: the sheet keeps a crease. A diagram draws such a step as an arrow with two heads.'),
  doneOther: bi('Шаг сделан. Так он выглядит на схеме.', 'Step done. This is how a diagram draws it.'),
  repeatMove: bi('Сделайте то же со своим листом.', 'Do the same with your own sheet.'),
  finishedModel: (name: Bi): Bi => bi(`Готово: модель «${name.ru}» сложена. Сравните её со своей.`, `Done: the ${name.en.toLowerCase()} is folded. Compare it with yours.`),
  repeatPaper: bi('Повторите то же на своём листе и проглаживайте сгиб ногтем.', 'Do the same on your own sheet and crease the fold with a fingernail.'),
  next: bi('Следующий шаг ›', 'Next step ›'),
  again: bi('Начать сначала', 'Start again'),
  finalPic: bi('Так готовая модель выглядит на схеме.', 'This is how a diagram draws the finished model.'),
  turnIt: bi('Модель на экране можно покрутить мышью или пальцем и рассмотреть со всех сторон.', 'You can turn the model on the screen with the mouse or a finger and look at it from every side.'),
  finished: bi('Готово: вы сложили всё, что требовало задание.', 'Finished: you have folded everything the task asked for.'),
  free: bi('Сложить самостоятельно, без подсказок', 'Fold on my own, without guidance'),
  diagram: bi('Так этот шаг рисуют на схеме: лист перед движением и стрелка, которая показывает движение.', 'This is how a diagram draws the step: the sheet before the movement and an arrow that shows the movement.'),
  diagramLater: bi('Когда вы сложите этот шаг, здесь появится его рисунок на схеме.', 'Once you fold this step, its drawing in the diagram appears here.'),
  stage: bi('Объёмный лист бумаги на столе. Мигающие точки можно нажимать.', 'A 3D sheet of paper on the table. The blinking points can be tapped.'),
};

/** What the learner does in a timeline step. */
export function planOf(step: TimelineStep): Plan {
  if (step.plans.length === 1) {
    const marks: Mark[] = step.plans[0].marks;
    const arrow = marks.find((m) => m.symbol === 'arrow-valley' || m.symbol === 'arrow-mountain' || m.symbol === 'arrow-fold-unfold');
    const ln = marks.find((m) => m.symbol === 'valley-line' || m.symbol === 'mountain-line');
    const anim = step.plans[0].anim.kind;
    if (arrow?.a && arrow.b && (anim === 'rigid' || arrow.symbol === 'arrow-fold-unfold')) {
      const kind: Kind = arrow.symbol === 'arrow-valley' ? 'valley' : arrow.symbol === 'arrow-mountain' ? 'mountain' : 'precrease';
      return { do: 'fold', kind, from: arrow.a, to: arrow.b, line: ln?.a && ln.b ? [ln.a, ln.b] : null };
    }
    if (marks.some((m) => m.symbol === 'turn-over')) return { do: 'turn' };
    if (marks.some((m) => m.symbol === 'rotate')) return { do: 'rotate' };
  }
  return { do: 'show' };
}

/**
 * A plain name of a point of the folded paper for the caption, in the
 * accusative after «Нажмите на» / “Tap”: a corner by its place on the outline
 * («левый нижний угол»), else a point by its side («точку слева»).
 */
export function pointName(s: TimelineStep['before'], q: Vec2): Bi {
  const [lo, hi] = extent(s);
  const w = hi[0] - lo[0] || 1;
  const hgt = hi[1] - lo[1] || 1;
  const fx = (q[0] - lo[0]) / w;
  const fy = (q[1] - lo[1]) / hgt;
  const hx = fx < 0.2 ? 'l' : fx > 0.8 ? 'r' : 'c';
  const vy = fy < 0.2 ? 'b' : fy > 0.8 ? 't' : 'm';
  const corner = isCorner(s, q);
  if (corner) {
    const RU: Record<string, string> = {
      lb: 'левый нижний угол', rb: 'правый нижний угол', lt: 'левый верхний угол', rt: 'правый верхний угол',
      cb: 'нижний угол', ct: 'верхний угол', lm: 'левый угол', rm: 'правый угол', cm: 'угол в середине',
    };
    const EN: Record<string, string> = {
      lb: 'the bottom left corner', rb: 'the bottom right corner', lt: 'the top left corner', rt: 'the top right corner',
      cb: 'the bottom corner', ct: 'the top corner', lm: 'the left corner', rm: 'the right corner', cm: 'the corner in the middle',
    };
    return bi(RU[hx + vy], EN[hx + vy]);
  }
  return onOutline(s, q) ? bi('мигающую точку на краю листа', 'the blinking point on the edge of the paper') : bi('мигающую точку', 'the blinking point');
}

/** Whether q lies on the folded outline (an edge of the convex hull). */
function onOutline(s: TimelineStep['before'], q: Vec2): boolean {
  const pts = s.Vf.filter((p, i, a) => a.findIndex((r) => Math.hypot(r[0] - p[0], r[1] - p[1]) < 1e-7) === i);
  const hull = convexHull(pts);
  return hull.some((a, i) => {
    const b = hull[(i + 1) % hull.length];
    const ab: Vec2 = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(ab[0], ab[1]) || 1;
    const cross = Math.abs(ab[0] * (q[1] - a[1]) - ab[1] * (q[0] - a[0])) / l;
    const t = (ab[0] * (q[0] - a[0]) + ab[1] * (q[1] - a[1])) / (l * l);
    return cross < 1e-4 && t > -1e-4 && t < 1 + 1e-4;
  });
}

/** Whether q is a corner of the folded outline: a vertex of its convex hull with an angle well under 180°. */
function isCorner(s: TimelineStep['before'], q: Vec2): boolean {
  const pts = s.Vf.filter((p, i, a) => a.findIndex((r) => Math.hypot(r[0] - p[0], r[1] - p[1]) < 1e-7) === i);
  const hull = convexHull(pts);
  const n = hull.length;
  for (let i = 0; i < n; i++) {
    const p = hull[i];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5) continue;
    const a = hull[(i + n - 1) % n];
    const b = hull[(i + 1) % n];
    const u: Vec2 = [a[0] - p[0], a[1] - p[1]];
    const v: Vec2 = [b[0] - p[0], b[1] - p[1]];
    const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1);
    return cos > -0.985;
  }
  return false;
}

function convexHull(P: Vec2[]): Vec2[] {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Vec2[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 1e-12) lower.pop();
    lower.push(q);
  }
  const upper: Vec2[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 1e-12) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const SVGNS = 'http://www.w3.org/2000/svg';

/** The pictogram of a button: the sheet seen from the side bending towards the viewer (V) or away (Λ). */
export function foldIcon(kind: 'valley' | 'mountain', size = 40): SVGSVGElement {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'fold-icon');
  const path = (d: string, attrs: Record<string, string>) => {
    const e = document.createElementNS(SVGNS, 'path');
    e.setAttribute('d', d);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.append(e);
  };
  // The eye of the viewer sits at the top: towards you is up.
  if (kind === 'valley') {
    path('M5 12 L20 30 L35 12', { fill: 'none', stroke: 'currentColor', 'stroke-width': '3.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    path('M31 5 L35 12 L28 13', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  } else {
    path('M5 28 L20 10 L35 28', { fill: 'none', stroke: 'currentColor', 'stroke-width': '3.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    path('M31 35 L35 28 L28 27', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  }
  return svg;
}

export interface GuidedHandle {
  dispose(): void;
  describe(): string;
}

export function buildGuided(root: HTMLElement, g: GuideSpec, ctx: WidgetCtx, o: { prompt?: Bi; onFree?: () => void; onSolved?: () => void }): GuidedHandle {
  const { tl } = g;
  const paint = paintOf({ paper: g.paper });
  const total = g.to - g.from;
  let i = g.from;
  let phase: 'from' | 'to' | 'choose' | 'busy' | 'done' | 'single' = 'from';
  let anim = 0;
  let disposed = false;

  const stage = new Stage({ paint, label: t(T.stage) });
  stage.orbitEnabled = false;
  stage.zoomEnabled = false;
  const overlay = document.createElementNS(SVGNS, 'svg');
  overlay.setAttribute('class', 'fold-guide-overlay');
  const marks = h('div', { class: 'fold-guide-marks' });
  const bubble = h('div', { class: 'fold-guide-bubble', role: 'status', hidden: true });
  stage.el.append(overlay, marks, bubble);

  const counter = h('span', { class: 'fold-counter' });
  const say = h('p', { class: 'fold-say fold-say-big' });
  const instr = h('p', { class: 'fold-guide-instr', 'aria-live': 'polite' });
  const bar = h('div', { class: 'fold-guide-bar' }, h('div', { class: 'fold-bar-row' }, counter), say, instr);
  const choices = h('div', { class: 'fold-guide-choices' });
  const nextBtn = h('button', { type: 'button', class: 'btn primary fold-guide-next', hidden: true, onclick: () => advance() }, t(T.next)) as HTMLButtonElement;
  const pic = h('div', { class: 'fold-step-pic fold-step-pic-watch' });
  const picLabel = h('p', { class: 'small muted fold-watch-label' });
  const picBox = h('div', { class: 'fold-watch-side' }, picLabel, pic);
  const tools = h(
    'div',
    { class: 'fold-tools' },
    h('button', { type: 'button', class: 'btn small ghost', onclick: () => restart() }, t(T.again)),
    o.onFree ? h('button', { type: 'button', class: 'btn small ghost', onclick: () => o.onFree?.() }, t(T.free)) : null,
  );
  root.append(
    ...([
      o.prompt && !(tl.model.id.startsWith('origami.inline.') && g.to - g.from === 1) ? h('p', { class: 'fold-task-prompt' }, t(o.prompt)) : null,
      bar,
      h('div', { class: 'fold-watch' }, stage.el, picBox),
      choices,
      nextBtn,
      tools,
    ].filter(Boolean) as HTMLElement[]),
  );

  const step = (): TimelineStep => tl.steps[i];
  const state = () => (i < tl.steps.length ? tl.steps[i].before : tl.final);

  /** The 3D point of a folded point q of the state on top of the stack. */
  const at3 = (q: Vec2): Vec3 => {
    const s = state();
    const f = facesAt(s, q, false)[0];
    const fr = restFrame(s);
    return f === undefined ? [q[0], q[1], 0] : fr.layers[0].point(f, q);
  };

  // ── Markers ────────────────────────────────────────────────────────────
  type Marker = { el: HTMLElement; q: Vec2 };
  let markers: Marker[] = [];
  let lineSeg: [Vec2, Vec2] | null = null;
  let drag: { x: number; y: number } | null = null;

  function layout(): void {
    for (const m of markers) {
      const p = stage.project(at3(m.q));
      if (!p) continue;
      m.el.style.left = `${p[0]}px`;
      m.el.style.top = `${p[1]}px`;
    }
    overlay.replaceChildren();
    overlay.setAttribute('width', String(stage.el.clientWidth));
    overlay.setAttribute('height', String(stage.el.clientHeight));
    if (lineSeg) {
      const [a, b] = lineSeg.map((q) => stage.project(at3(q)));
      if (a && b) {
        const d = [b[0] - a[0], b[1] - a[1]];
        const len = Math.hypot(d[0], d[1]) || 1;
        const k = 18 / len;
        const ln = document.createElementNS(SVGNS, 'line');
        ln.setAttribute('x1', String(a[0] - d[0] * k));
        ln.setAttribute('y1', String(a[1] - d[1] * k));
        ln.setAttribute('x2', String(b[0] + d[0] * k));
        ln.setAttribute('y2', String(b[1] + d[1] * k));
        ln.setAttribute('class', 'fold-guide-line');
        overlay.append(ln);
      }
    }
    if (drag && markers[0]) {
      const a = stage.project(at3(markers[0].q));
      if (a) {
        const ln = document.createElementNS(SVGNS, 'line');
        ln.setAttribute('x1', String(a[0]));
        ln.setAttribute('y1', String(a[1]));
        ln.setAttribute('x2', String(drag.x));
        ln.setAttribute('y2', String(drag.y));
        ln.setAttribute('class', 'fold-guide-drag');
        overlay.append(ln);
      }
    }
  }
  stage.onRender = layout;

  function marker(q: Vec2, cls: string, onTap: () => void, label: string, draggable = false): Marker {
    const el = h('button', { type: 'button', class: `fold-guide-mark ${cls}`, 'aria-label': label });
    let down: { x: number; y: number } | null = null;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      down = { x: e.clientX, y: e.clientY };
      if (draggable) el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!down || !draggable) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
      const r = stage.el.getBoundingClientRect();
      drag = { x: e.clientX - r.left, y: e.clientY - r.top };
      layout();
    });
    el.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      const wasDrag = !!drag;
      const r = stage.el.getBoundingClientRect();
      const pt = { x: e.clientX - r.left, y: e.clientY - r.top };
      drag = null;
      down = null;
      if (!wasDrag) return onTap();
      dropAt(pt);
    });
    el.addEventListener('click', (e) => {
      // Keyboard activation (Enter, Space) arrives as a click without pointer events.
      if ((e as MouseEvent).detail === 0) onTap();
    });
    marks.append(el);
    return { el, q };
  }

  function clearMarks(): void {
    markers = [];
    marks.replaceChildren();
    lineSeg = null;
    drag = null;
  }

  function dropAt(pt: { x: number; y: number }): void {
    const p = step() && planOf(step());
    if (!p || p.do !== 'fold') return;
    const target = stage.project(at3(p.to));
    if (target && Math.hypot(target[0] - pt.x, target[1] - pt.y) < 40) {
      phase = 'to';
      tapTo();
    } else {
      hint(t(T.dropMiss));
      layout();
    }
  }

  /** A bubble at the bottom of the stage, so the paper it talks about stays in view. */
  function hint(text: string, _near?: Vec2): void {
    bubble.textContent = text;
    bubble.hidden = false;
  }

  // ── Steps ──────────────────────────────────────────────────────────────

  function showStep(): void {
    cancelAnimationFrame(anim);
    clearMarks();
    bubble.hidden = true;
    choices.replaceChildren();
    nextBtn.hidden = true;
    picLabel.textContent = t(T.diagramLater);
    pic.replaceChildren();
    const s = state();
    stage.show(restFrame(s));
    stage.frameOn(i < tl.steps.length ? [tl.steps[i].before, tl.steps[i].after] : [s]);
    if (i >= g.to) {
      phase = 'done';
      counter.textContent = t(T.stepOf(total, total));
      say.textContent = t(g.to >= tl.steps.length && !tl.model.id.startsWith('origami.inline.') ? T.finishedModel(tl.model.title) : T.finished);
      stage.orbitEnabled = true;
      instr.textContent = t(T.turnIt);
      // The finished paper as a diagram draws it, so the right column is never left with a stale promise.
      try {
        pic.innerHTML = renderState(s, { front: g.paper.front, back: g.paper.back, lang: lang() });
        picLabel.textContent = t(T.finalPic);
      } catch {
        picLabel.textContent = '';
        pic.replaceChildren();
      }
      instr.className = 'fold-guide-instr ok';
      o.onSolved?.();
      return;
    }
    counter.textContent = t(T.stepOf(i - g.from + 1, total));
    const st = step();
    // An inline model's step says only «along the marked line»; the task's own prompt says it better.
    say.textContent = t(o.prompt && tl.model.id.startsWith('origami.inline.') && g.to - g.from === 1 ? o.prompt : st.def.say);
    instr.className = 'fold-guide-instr';
    const p = planOf(st);
    if (p.do === 'fold') {
      phase = 'from';
      instr.textContent = t(T.tapFrom(pointName(s, p.from)));
      markers.push(marker(p.from, 'is-target', () => tapFrom(), t(pointName(s, p.from)), true));
      layout();
      return;
    }
    phase = 'single';
    const label = p.do === 'turn' ? T.turnBtn : p.do === 'rotate' ? T.rotateBtn : T.showBtn;
    instr.textContent = p.do === 'show' ? t(T.showSay) : p.do === 'turn' ? t(T.turnSay) : p.do === 'rotate' ? t(T.rotateSay) : '';
    choices.append(h('button', { type: 'button', class: 'btn primary fold-guide-choice', onclick: () => play(false) }, t(label)));
  }

  function tapFrom(): void {
    if (phase !== 'from') return;
    const p = planOf(step());
    if (p.do !== 'fold') return;
    phase = 'to';
    bubble.hidden = true;
    const s = state();
    markers[0].el.classList.replace('is-target', 'is-picked');
    markers.push(
      marker(p.to, 'is-target', () => tapTo(), t(pointName(s, p.to))),
    );
    instr.textContent = t(T.tapTo(pointName(s, p.to)));
    layout();
  }

  function tapTo(): void {
    if (phase !== 'to') return;
    const p = planOf(step());
    if (p.do !== 'fold') return;
    phase = 'choose';
    bubble.hidden = true;
    markers.forEach((m) => m.el.classList.replace('is-target', 'is-picked'));
    lineSeg = p.line;
    layout();
    if (p.kind === 'precrease') {
      instr.textContent = t(T.chooseOne);
      choices.append(h('button', { type: 'button', class: 'btn primary fold-guide-choice', onclick: () => play(false) }, t(T.precreaseBtn)));
      return;
    }
    instr.textContent = t(T.choose);
    const mk = (kind: 'valley' | 'mountain') =>
      h('button', { type: 'button', class: `btn fold-guide-choice fold-guide-${kind}`, onclick: () => choose(kind) }, foldIcon(kind), h('span', {}, t(kind === 'valley' ? T.valleyBtn : T.mountainBtn)));
    choices.append(mk('valley'), mk('mountain'));
  }

  function choose(kind: 'valley' | 'mountain'): void {
    if (phase !== 'choose') return;
    const p = planOf(step());
    if (p.do !== 'fold') return;
    if (kind === p.kind) return play(true);
    // Show the wrong way for a moment, then explain on the sheet.
    hint(t(p.kind === 'valley' ? T.wrongValley : T.wrongMountain), p.from);
    instr.textContent = t(T.choose);
    const st = step();
    const plan = st.plans[0];
    if (plan.anim.kind !== 'rigid' || calm()) return;
    const flipped = { ...plan, anim: { ...plan.anim, dir: (-(plan.anim.dir ?? 1)) as 1 | -1 } };
    phase = 'busy';
    const t0 = performance.now();
    const tick = (now: number) => {
      if (disposed) return;
      const k = Math.min(1, (now - t0) / 1600);
      // Up to a third of the way and back: enough to see where the flap would go.
      const pr = 0.35 * Math.sin(Math.PI * k);
      stage.show(opFrame(st.before, st.after, flipped, pr, i));
      if (k < 1) anim = requestAnimationFrame(tick);
      else {
        stage.show(restFrame(st.before));
        phase = 'choose';
      }
    };
    anim = requestAnimationFrame(tick);
  }

  /** Fold the current step on the stage, then show its diagram. */
  function play(fold: boolean): void {
    if (phase === 'busy') return;
    const st = step();
    const p = planOf(st);
    phase = 'busy';
    clearMarks();
    bubble.hidden = true;
    choices.replaceChildren();
    layout();
    const dur = stepDuration(st) * 1000;
    const finish = () => {
      stage.show(restFrame(st.after, i));
      phase = 'done';
      instr.className = 'fold-guide-instr ok';
      const done = p.do === 'fold' ? (p.kind === 'valley' ? T.doneValley : p.kind === 'mountain' ? T.doneMountain : T.donePre) : T.doneOther;
      instr.textContent = `${t(done)} ${t(p.do === 'fold' ? T.repeatPaper : T.repeatMove)}`;
      void fold;
      try {
        pic.innerHTML = renderStep(tl, i, { lang: lang(), hideResult: true });
        picLabel.textContent = t(T.diagram);
      } catch {
        pic.replaceChildren();
      }
      nextBtn.hidden = false;
      nextBtn.textContent = t(i + 1 >= g.to ? bi('Готово ›', 'Finish ›') : T.next);
    };
    if (calm()) return finish();
    const t0 = performance.now();
    const tick = (now: number) => {
      if (disposed) return;
      const k = Math.min(1, (now - t0) / dur);
      stage.show(frameAt(tl, i + Math.min(k, 0.999)));
      if (k < 1) anim = requestAnimationFrame(tick);
      else finish();
    };
    anim = requestAnimationFrame(tick);
  }

  function advance(): void {
    i++;
    if (i >= g.to && g.to - g.from > 0) ctx.complete();
    showStep();
    nextBtn.blur();
    // Bring the instruction and the sheet back into view: on a phone «Дальше» sits below the stage.
    bar.scrollIntoView?.({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    if (i < g.to) (markers[0]?.el ?? choices.querySelector('button'))?.focus?.({ preventScroll: true });
  }

  function restart(): void {
    i = g.from;
    showStep();
  }

  showStep();
  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(anim);
      stage.onRender = null;
      stage.dispose();
    },
    describe: () => [counter.textContent, say.textContent, instr.textContent].filter(Boolean).join(' '),
  };
}
