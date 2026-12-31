// The guided mode of fold.task: the widget knows the folds that lead to the
// goal and takes the learner through them one at a time on a large 3D sheet.
// For a fold it asks the learner to touch the point that moves (a pulsing
// marker on the paper), then the point where it lands (or to drag the first
// point onto the second), then to choose «К себе — долина» or «От себя —
// гора». A wrong choice is shown on the sheet: the flap starts to move the way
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
import { renderStep } from '../notation/render';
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
  choose: bi('Линия сгиба показана пунктиром. Куда сгибать бумагу: к себе или от себя?', 'The fold line is shown dashed. Which way does the paper bend: towards you or away from you?'),
  chooseOne: bi('Линия сгиба показана пунктиром. Сложите по ней и сразу разверните.', 'The fold line is shown dashed. Fold along it and unfold at once.'),
  valleyBtn: bi('К себе — долина', 'Towards you — valley'),
  mountainBtn: bi('От себя — гора', 'Away from you — mountain'),
  precreaseBtn: bi('Сложить и развернуть', 'Fold and unfold'),
  turnBtn: bi('Перевернуть лист', 'Turn the sheet over'),
  rotateBtn: bi('Повернуть лист', 'Rotate the sheet'),
  showBtn: bi('Показать этот шаг', 'Show this step'),
  turnSay: bi('Переверните лист на другую сторону, как страницу книги.', 'Turn the sheet over to the other side, like a page of a book.'),
  rotateSay: bi('Поверните лист на столе, как показано.', 'Rotate the sheet on the table as shown.'),
  showSay: bi('Этот шаг сложнее одной складки. Нажмите «Показать этот шаг» и повторите движение на своём листе.', 'This step is more than one fold. Press “Show this step” and repeat the movement on your sheet.'),
  wrongPoint: bi('Это другая точка. Нужна та, что мигает оранжевым.', 'That is another point. You need the one blinking orange.'),
  dropMiss: bi('Угол нужно отпустить на мигающей точке. Попробуйте ещё раз.', 'Let go of the corner on the blinking point. Try again.'),
  wrongValley: bi(
    'Не туда: так часть листа ушла бы назад, под лист, а в этом шаге она ложится сверху, к вам. Это долина: сгибайте к себе.',
    'Not this way: the part of the sheet would go back, under the sheet, but in this step it comes over the top, towards you. This is a valley: bend it towards you.',
  ),
  wrongMountain: bi(
    'Не туда: так часть листа легла бы сверху, к вам, а в этом шаге она уходит назад, за лист. Это гора: сгибайте от себя.',
    'Not this way: the part of the sheet would come over the top, towards you, but in this step it goes back, behind the sheet. This is a mountain: bend it away from you.',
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
  repeatPaper: bi('Повторите то же на своём листе и проглаживайте сгиб ногтем.', 'Do the same on your own sheet and crease the fold with a fingernail.'),
  next: bi('Следующий шаг ›', 'Next step ›'),
  again: bi('Начать сначала', 'Start again'),
  finished: bi('Готово: вы сложили всё, что требовало задание.', 'Finished: you have folded everything the task asked for.'),
  free: bi('Сложить самостоятельно, без подсказок', 'Fold on my own, without guidance'),
  diagram: bi('Этот шаг на схеме', 'This step on the diagram'),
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
  const RU: Record<string, string> = {
    lb: 'мигающую точку слева внизу', rb: 'мигающую точку справа внизу', lt: 'мигающую точку слева вверху', rt: 'мигающую точку справа вверху',
    cb: 'мигающую точку внизу', ct: 'мигающую точку вверху', lm: 'мигающую точку слева', rm: 'мигающую точку справа', cm: 'мигающую точку в середине',
  };
  const EN: Record<string, string> = {
    lb: 'the blinking point at the bottom left', rb: 'the blinking point at the bottom right', lt: 'the blinking point at the top left', rt: 'the blinking point at the top right',
    cb: 'the blinking point at the bottom', ct: 'the blinking point at the top', lm: 'the blinking point on the left', rm: 'the blinking point on the right', cm: 'the blinking point in the middle',
  };
  return bi(RU[hx + vy], EN[hx + vy]);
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
  const overlay = document.createElementNS(SVGNS, 'svg');
  overlay.setAttribute('class', 'fold-guide-overlay');
  const marks = h('div', { class: 'fold-guide-marks' });
  const bubble = h('div', { class: 'fold-guide-bubble', role: 'status', hidden: true });
  stage.el.append(overlay, marks, bubble);

  const counter = h('span', { class: 'fold-counter' });
  const say = h('p', { class: 'fold-say fold-say-big' });
  const instr = h('p', { class: 'fold-guide-instr', 'aria-live': 'polite' });
  const choices = h('div', { class: 'fold-guide-choices' });
  const nextBtn = h('button', { type: 'button', class: 'btn primary fold-guide-next', hidden: true, onclick: () => advance() }, t(T.next)) as HTMLButtonElement;
  const pic = h('div', { class: 'fold-step-pic fold-step-pic-watch' });
  const picBox = h('div', { class: 'fold-watch-side', hidden: true }, h('p', { class: 'small muted fold-watch-label' }, t(T.diagram)), pic);
  const tools = h(
    'div',
    { class: 'fold-tools' },
    h('button', { type: 'button', class: 'btn small ghost', onclick: () => restart() }, t(T.again)),
    o.onFree ? h('button', { type: 'button', class: 'btn small ghost', onclick: () => o.onFree?.() }, t(T.free)) : null,
  );
  root.append(
    ...([
      o.prompt ? h('p', { class: 'fold-task-prompt' }, t(o.prompt)) : null,
      h('div', { class: 'fold-bar fold-guide-bar' }, h('div', { class: 'fold-bar-row' }, counter), say, instr),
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

  function hint(text: string, near?: Vec2): void {
    bubble.textContent = text;
    bubble.hidden = false;
    const p = near ? stage.project(at3(near)) : null;
    if (p) {
      bubble.style.left = `${Math.max(8, Math.min(stage.el.clientWidth - 248, p[0] - 120))}px`;
      bubble.style.top = `${Math.max(8, p[1] < stage.el.clientHeight / 2 ? p[1] + 24 : p[1] - 24 - 90)}px`;
    } else {
      bubble.style.left = '8px';
      bubble.style.top = '8px';
    }
  }

  // ── Steps ──────────────────────────────────────────────────────────────

  function showStep(): void {
    cancelAnimationFrame(anim);
    clearMarks();
    bubble.hidden = true;
    choices.replaceChildren();
    nextBtn.hidden = true;
    picBox.hidden = true;
    const s = state();
    stage.show(restFrame(s));
    stage.frameOn(i < tl.steps.length ? [tl.steps[i].before, tl.steps[i].after] : [s]);
    if (i >= g.to) {
      phase = 'done';
      counter.textContent = t(T.stepOf(total, total));
      say.textContent = t(T.finished);
      instr.textContent = '';
      instr.className = 'fold-guide-instr ok';
      o.onSolved?.();
      return;
    }
    counter.textContent = t(T.stepOf(i - g.from + 1, total));
    const st = step();
    say.textContent = t(st.def.say);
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
    instr.textContent = p.do === 'show' ? t(T.showSay) : '';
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
      instr.textContent = `${t(done)} ${t(T.repeatPaper)}`;
      void fold;
      try {
        pic.innerHTML = renderStep(tl, i, { lang: lang(), hideResult: true });
        picBox.hidden = false;
      } catch {
        picBox.hidden = true;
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
