// The widget «Цепь» (semi.breadboard): a breadboard on which the learner
// places parts from the palette a lesson allows, draws wires, taps a point
// to see its voltage and a part or a wire to see its current with an arrow
// and a number. At a point the currents of every part joined there are
// listed with their directions, so Kirchhoff's current law is visible: what
// flows in flows out.
//
// The board opens with a circuit that already works and is already solved,
// the first touch is marked, every action works from the keyboard (points
// and parts are buttons; the form «Поставить деталь» places a part without
// tapping), and on a phone the board shrinks to the width: viewing, probing
// and changing values work there, building is easier on a wider screen.
//
// Goals check the solver's values (semi.facts/v1, see facts.ts), never the
// drawing, so any correct circuit passes; the section completes when every
// goal holds. In an exam the widget reports its facts through
// ctx.reportFacts and hides the goals.
//
//   { kind: 'widget', widget: 'semi.breadboard', props: {
//       id: 'divider', layout: { cols: 4, rows: 3, ground: 'C1', pins: { B4: { name: 'out', label: bi('выход', 'output') } } },
//       start: [{ id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true }, …],
//       palette: ['resistor', 'wire'],
//       goals: [{ id: 'v', label: bi(…), check: { when: 'semi.nodes[label=out].v >= 1.14 && semi.nodes[label=out].v <= 1.26' } }] } }

import { evaluateCheck } from '../../core/check';
import { calm, h, s as svg } from '../../core/dom';
import { bi, lang, t, type Bi } from '../../core/i18n';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import {
  allPoints, boardFacts, currentsAt, KIND_NAMES, KIND_UNIT, nextId, parseValue, partName, pointPos, runBoard, si,
  type BoardKind, type BoardLayout, type BoardPart, type BoardRun, type TransientSpec,
} from './board';
import type { LedColor } from './circuit';
import './breadboard.css';

export interface BoardGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface BreadboardProps {
  /** Storage key and default machine id (semi-<id>). */
  id: string;
  machine?: string;
  title?: Bi;
  layout: BoardLayout;
  /** The circuit the board opens with: it already works. */
  start: BoardPart[];
  /** Kinds the learner may add; an empty list makes a board for probing only. */
  palette: BoardKind[];
  goals?: BoardGoal[];
  /** Boards with a capacitor run this transient when anything changes. */
  transient?: TransientSpec;
  /** The first touch: the point, then the part to tap. */
  firstTouch?: { point?: string; part?: string };
  /** A sentence under the board before the first touch: what it shows right now. */
  intro?: Bi;
  /** LED colours offered in the palette (module 3). */
  ledColors?: LedColor[];
}

const T = {
  palette: bi('Добавить деталь', 'Add a part'),
  place: bi('Поставить деталь без касаний: выбрать из списков', 'Place a part without tapping: pick from lists'),
  from: bi('от точки', 'from point'),
  to: bi('к точке', 'to point'),
  value: bi('номинал', 'value'),
  put: bi('Поставить', 'Place'),
  cancel: bi('Отменить', 'Cancel'),
  reset: bi('Вернуть исходную схему', 'Restore the original circuit'),
  remove: bi('Убрать деталь', 'Remove the part'),
  toggle: bi('Переключить', 'Flip it'),
  setValue: bi('Задать', 'Set'),
  goals: bi('Цели', 'Goals'),
  done: bi('Все цели выполнены: решатель подтвердил значения вашей схемы.', 'All goals are met: the solver has confirmed the values of your circuit.'),
  pickA: bi('Выбрана деталь «{k}». Нажмите на первую точку, к которой её подключить.', 'Part “{k}” selected. Tap the first point to connect it to.'),
  pickB: bi('Первая точка — {a}. Теперь нажмите на вторую точку.', 'The first point is {a}. Now tap the second point.'),
  placed: bi('{p} стоит между точками {a} и {b}.', '{p} now stands between points {a} and {b}.'),
  same: bi('Деталь нельзя подключить обоими концами к одной точке: выберите другую вторую точку.', 'A part cannot have both ends on the same point: choose another second point.'),
  badValue: bi('Номинал не читается. Напишите число, например 2,2к или 4.7k; запятая и точка подходят обе.', 'The value cannot be read. Write a number such as 2.2k or 4,7k; both a comma and a point work.'),
  nodeV: bi('Точка {p}: {v} относительно минуса батареи (точка {g}).', 'Point {p}: {v} relative to the minus of the battery (point {g}).'),
  ground: bi('Точка {p} — минус батареи, и от неё отсчитываются все напряжения: здесь 0 В.', 'Point {p} is the minus of the battery, and every voltage is measured from it: 0 V here.'),
  kclIn: bi('Входит в точку', 'Flows into the point'),
  kclOut: bi('Выходит из точки', 'Flows out of the point'),
  kclSum: bi('Сколько тока входит в точку, столько из неё и выходит: входит {a}, выходит {b}.', 'As much current flows into the point as flows out of it: {a} in, {b} out.'),
  kclNone: bi('Через эту точку ток не течёт.', 'No current flows through this point.'),
  partI: bi('{p}: ток {i} течёт от точки {a} к точке {b}, напряжение на детали {v}.', '{p}: a current of {i} flows from point {a} to point {b}, and the voltage across the part is {v}.'),
  partNoI: bi('{p}: тока нет, напряжение на детали {v}.', '{p}: no current, and the voltage across the part is {v}.'),
  meterV: bi('{p} показывает {v}.', '{p} reads {v}.'),
  short: bi('Короткое замыкание: провод или переключатель соединил полюса батареи напрямую, и ток ничем не ограничен. Уберите этот провод.', 'A short circuit: a wire or a switch joins the battery’s terminals directly, and nothing limits the current. Remove that wire.'),
  noConv: bi('Решатель не нашёл установившегося режима для этой схемы. Проверьте, не соединены ли два источника встречно.', 'The solver found no steady state for this circuit. Check that two sources are not connected against each other.'),
  burnt: bi('{p}: ток {i} больше допустимого, и светодиод перегорел. В настоящей схеме ток ограничивают резистором.', '{p}: a current of {i} is above the limit, and the LED burnt out. In a real circuit a resistor limits the current.'),
  phone: bi('На телефоне можно смотреть напряжения и токи и менять номиналы, а собирать новую схему удобнее на широком экране.', 'On a phone you can look at voltages and currents and change values; building a new circuit is easier on a wider screen.'),
  scroll: bi('Плата шире экрана: прокрутите её вбок пальцем, чтобы увидеть правые ветви.', 'The board is wider than the screen: swipe it sideways to see the branches on the right.'),
  touchPoint: bi('Нажмите на точку', 'Tap the point'),
  touchPart: bi('Теперь нажмите на деталь', 'Now tap the part'),
  chart: bi('Напряжение от времени', 'Voltage over time'),
  chartTau: bi('τ', 'τ'),
  chartHalf: bi('половина питания', 'half the supply'),
  chartNote: bi('Отсчёт времени начинается в момент, когда схема собрана: конденсатор в этот момент разряжен, переключатели стоят как на плате. Пунктир τ отмечает момент, когда напряжение прошло 63 % пути до конечного значения.', 'Time starts when the circuit is put together: the capacitor is empty at that moment and the switches are as on the board. The dashed line τ marks the moment the voltage has gone 63 % of the way to its final value.'),
  chargeLine: bi('{pin}: через {w} напряжение {v}; половину питания кривая прошла за {half}, 63 % пути — за {tau}.', '{pin}: after {w} the voltage is {v}; the curve reached half the supply in {half} and 63 % of the way in {tau}.'),
  never: bi('не дошла', 'never'),
  pointsLabel: bi('Макетная плата: точки и детали', 'The breadboard: points and parts'),
  selectPart: bi('Деталь', 'Part'),
  colors: { red: bi('красный', 'red'), yellow: bi('жёлтый', 'yellow'), green: bi('зелёный', 'green'), blue: bi('синий', 'blue'), white: bi('белый', 'white') } as Record<LedColor, Bi>,
};

const UNIT = { V: bi('В', 'V'), A: bi('А', 'A'), Ohm: bi('Ом', 'Ω'), F: bi('Ф', 'F'), s: bi('с', 's') };
const GAP = 120;
const PAD = 50;
/** Room on the right for the labels of the last column's parts and pins. */
const RIGHT = 120;
/**
 * The smallest scale of the board: on a narrow screen a wide board (five or
 * six columns) would shrink its 12 px labels below 6 px, so the board keeps
 * at least this share of its natural size and the stage scrolls sideways.
 */
export const MIN_SCALE = 0.6;
/** The narrowest the drawing of a board with `cols` columns may get, in CSS pixels. */
export const minBoardWidth = (cols: number): number => Math.round((PAD * 2 + RIGHT + (cols - 1) * GAP) * MIN_SCALE);

const fill = (b: Bi, vars: Record<string, string>): string => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), t(b));
const unitOf = (k: BoardKind): Bi => (k === 'resistor' ? UNIT.Ohm : k === 'capacitor' ? UNIT.F : UNIT.V);
const isKey = (e: Event) => (e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ';

export function mountBreadboard(el: HTMLElement, props: BreadboardProps, ctx: WidgetCtx): Mounted {
  const L = () => lang();
  const layout = props.layout;
  const exam = !!ctx.exam;
  const machine = props.machine ?? `semi-${props.id}`;
  const key = exam ? null : `dt.semi.${ctx.lessonId ?? ''}.${props.id}`;
  const clone = (ps: BoardPart[]) => ps.map((p) => ({ ...p }));
  let parts: BoardPart[] = clone(props.start);
  if (key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as BoardPart[] | null;
      if (Array.isArray(saved) && saved.length && saved.every((p) => typeof p.id === 'string' && typeof p.from === 'string' && typeof p.to === 'string')) parts = saved;
    } catch { /* storage may be off */ }
  }
  let run: BoardRun = runBoard(parts, layout, props.transient);
  let sel: { kind: 'point' | 'part'; id: string } | null = null;
  let adding: { kind: BoardKind; a?: string; color?: LedColor } | null = null;
  let touch: 'point' | 'part' | null = props.firstTouch?.point ? 'point' : props.firstTouch?.part ? 'part' : null;
  let completed = false;
  let status = props.intro ? t(props.intro) : '';

  const root = h('div.sb', { 'data-board': props.id });
  el.append(root);
  const head = h('div.sb-head');
  const stage = h('div.sb-stage');
  const live = h('p.sb-status', { 'aria-live': 'polite' });
  const info = h('div.sb-info');
  const chartBox = h('div.sb-chart');
  const tools = h('div.sb-tools');
  const goalsBox = h('div.sb-goals', { 'aria-live': 'polite' });
  root.append(head, stage, live, info, chartBox, goalsBox, tools);
  const phone = h('p.sb-phone.muted.small', {}, t(T.phone));
  const scrollHint = h('p.sb-scroll.muted.small', {}, t(T.scroll));

  const save = () => {
    if (!key) return;
    try { localStorage.setItem(key, JSON.stringify(parts)); } catch { /* storage may be off */ }
  };

  const report = () => {
    const facts = boardFacts(machine, props.id, run, layout);
    ctx.reportFacts?.({ [machine]: facts });
    goalsBox.replaceChildren();
    const gs = props.goals ?? [];
    if (exam || !gs.length) return;
    const ok = gs.map((g) => evaluateCheck(g.check, facts).pass);
    goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g, k) => h('li', { class: ok[k] ? 'done' : '' }, h('span', { 'aria-hidden': 'true' }, ok[k] ? '✓ ' : '○ '), t(g.label)))));
    if (ok.every(Boolean)) {
      goalsBox.append(h('p.sb-done', {}, t(T.done)));
      if (!completed) { completed = true; ctx.complete(); }
    }
  };

  const recompute = () => {
    run = runBoard(parts, layout, props.transient);
    // An LED past its limit burns out and stays open, as a real one does.
    if (run.overLeds.length) {
      for (const id of run.overLeds) {
        const p = parts.find((x) => x.id === id);
        if (!p) continue;
        status = fill(T.burnt, { p: partName(p, L()), i: si(run.s.i[id] ?? 0, UNIT.A, L()) });
        p.burnt = true;
      }
      run = runBoard(parts, layout, props.transient);
    }
    save();
    report();
  };

  // ── drawing ──

  const W = PAD * 2 + RIGHT + (layout.cols - 1) * GAP;
  const H = PAD * 2 + (layout.rows - 1) * GAP;
  const xy = (pt: string): [number, number] => {
    const p = pointPos(pt) ?? { row: 0, col: 0 };
    return [PAD + p.col * GAP, PAD + p.row * GAP];
  };

  const partGeom = (p: BoardPart) => {
    const [ax, ay] = xy(p.from), [bx, by] = xy(p.to);
    // Parts between the same two points sit side by side.
    const twins = parts.filter((q) => (q.from === p.from && q.to === p.to) || (q.from === p.to && q.to === p.from));
    const k = twins.indexOf(p);
    const off = (k - (twins.length - 1) / 2) * 30;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / len, uy = (by - ay) / len;
    const nx = -uy, ny = ux;
    return { x1: ax + nx * off, y1: ay + ny * off, x2: bx + nx * off, y2: by + ny * off, ux, uy, nx, ny };
  };

  const symbol = (p: BoardPart, cx: number, cy: number, ang: number): SVGElement => {
    const g = svg('g', { transform: `translate(${cx} ${cy}) rotate(${ang})` });
    switch (p.kind) {
      case 'resistor': g.append(svg('rect', { x: -20, y: -8, width: 40, height: 16, rx: 2, class: 'sb-body' })); break;
      case 'source':
        g.append(svg('rect', { x: -9, y: -19, width: 18, height: 38, class: 'sb-gap' }),
          svg('line', { x1: -5, y1: -17, x2: -5, y2: 17, class: 'sb-plate' }),
          svg('line', { x1: 5, y1: -9, x2: 5, y2: 9, class: 'sb-plate sb-thick' }),
          svg('text', { x: -14, y: -14, class: 'sb-sign', 'text-anchor': 'middle', transform: `rotate(${-ang} -14 -14)` }, '+'));
        break;
      case 'capacitor':
        g.append(svg('rect', { x: -7, y: -16, width: 14, height: 32, class: 'sb-gap' }),
          svg('line', { x1: -4, y1: -13, x2: -4, y2: 13, class: 'sb-plate' }), svg('line', { x1: 4, y1: -13, x2: 4, y2: 13, class: 'sb-plate' }));
        break;
      case 'switch':
        g.append(svg('rect', { x: -16, y: -14, width: 32, height: 20, class: 'sb-gap' }),
          p.closed ? svg('line', { x1: -14, y1: 0, x2: 14, y2: 0, class: 'sb-lever' }) : svg('line', { x1: -14, y1: 0, x2: 10, y2: -13, class: 'sb-lever' }),
          svg('circle', { cx: -14, cy: 0, r: 3, class: 'sb-dot' }), svg('circle', { cx: 14, cy: 0, r: 3, class: 'sb-dot' }));
        break;
      case 'diode': case 'led': {
        const lit = p.kind === 'led' && !p.burnt ? run.s.light[p.id] : undefined;
        if (lit?.on) g.append(svg('circle', { cx: 0, cy: 0, r: 14 + 12 * lit.level, class: `sb-glow sb-${p.color ?? 'red'}`, opacity: (0.25 + 0.6 * lit.level).toFixed(2) }));
        g.append(svg('rect', { x: -10, y: -11, width: 20, height: 22, class: 'sb-gap' }),
          svg('path', { d: 'M-8 -10 L8 0 L-8 10 Z', class: p.kind === 'led' ? `sb-body sb-led sb-${p.color ?? 'red'}${p.burnt ? ' sb-burnt' : ''}` : 'sb-body' }),
          svg('line', { x1: 8, y1: -10, x2: 8, y2: 10, class: 'sb-plate' }));
        break;
      }
      case 'ammeter': case 'voltmeter':
        g.append(svg('circle', { cx: 0, cy: 0, r: 14, class: 'sb-body sb-meter' }),
          svg('text', { x: 0, y: 5, class: 'sb-meter-letter', 'text-anchor': 'middle', transform: `rotate(${-ang})` }, p.kind === 'ammeter' ? 'A' : 'V'));
        break;
      case 'wire': break;
    }
    return g;
  };

  const valueText = (p: BoardPart): string => {
    const l = L();
    if (p.kind === 'ammeter') return si(Math.abs(run.s.i[p.id] ?? 0), UNIT.A, l);
    if (p.kind === 'voltmeter') return si(run.s.vd[p.id] ?? 0, UNIT.V, l);
    const u = KIND_UNIT[p.kind];
    return u ? si(p.value ?? u.def, unitOf(p.kind), l) : '';
  };

  const draw = () => {
    const l = L();
    const sv = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sb-svg', style: `min-width: ${minBoardWidth(layout.cols)}px`, role: 'group', 'aria-label': t(T.pointsLabel) });
    sv.append(svg('rect', { x: 6, y: 6, width: W - 12, height: H - 12, rx: 14, class: 'sb-plate-bg' }));
    const maxI = Math.max(1e-9, ...parts.map((p) => Math.abs(run.s.i[p.id] ?? 0)));
    for (const p of parts) {
      const gm = partGeom(p);
      const i = run.s.i[p.id] ?? 0;
      const selected = sel?.kind === 'part' && sel.id === p.id;
      const g = svg('g', { class: `sb-part sb-k-${p.kind}${selected ? ' sb-sel' : ''}`, tabindex: 0, role: 'button', 'data-part': p.id, 'aria-label': `${partName(p, l)}, ${t(KIND_NAMES[p.kind])}${valueText(p) ? `, ${valueText(p)}` : ''}` });
      g.append(svg('line', { x1: gm.x1, y1: gm.y1, x2: gm.x2, y2: gm.y2, class: 'sb-hit' }), svg('line', { x1: gm.x1, y1: gm.y1, x2: gm.x2, y2: gm.y2, class: 'sb-wire' }));
      // Moving dashes show the current: they run in its direction, faster for a larger current.
      if (Math.abs(i) > 1e-7 && p.kind !== 'voltmeter') {
        const rel = Math.log10((Math.abs(i) / maxI) * 1e3 + 1) / 3;
        const fwd = i > 0;
        const flow = svg('line', { x1: fwd ? gm.x1 : gm.x2, y1: fwd ? gm.y1 : gm.y2, x2: fwd ? gm.x2 : gm.x1, y2: fwd ? gm.y2 : gm.y1, class: `sb-flow${calm() ? '' : ' sb-moving'}` });
        flow.setAttribute('style', `animation-duration:${(2.6 - 2 * rel).toFixed(2)}s`);
        g.append(flow);
      }
      const cx = (gm.x1 + gm.x2) / 2, cy = (gm.y1 + gm.y2) / 2;
      const ang = (Math.atan2(gm.uy, gm.ux) * 180) / Math.PI;
      g.append(symbol(p, cx, cy, ang));
      const horiz = Math.abs(gm.ux) >= Math.abs(gm.uy);
      g.append(svg('text', { x: cx + (horiz ? 0 : 22), y: cy + (horiz ? -20 : 4), class: 'sb-label', 'text-anchor': horiz ? 'middle' : 'start' }, `${partName(p, l)}${valueText(p) ? ` ${valueText(p)}` : ''}`));
      if (selected && p.kind !== 'voltmeter') {
        const side = horiz ? 1 : -1;
        const bx = cx + gm.nx * 30 * side, by = cy + gm.ny * 30 * side;
        if (Math.abs(i) > 1e-9) {
          const dx = gm.ux * (i > 0 ? 1 : -1), dy = gm.uy * (i > 0 ? 1 : -1);
          const tipx = bx + dx * 24, tipy = by + dy * 24;
          g.append(svg('path', { d: `M${bx - dx * 24} ${by - dy * 24} L${tipx} ${tipy} M${tipx} ${tipy} l${(-dx * 10 - dy * 6).toFixed(1)} ${(-dy * 10 + dx * 6).toFixed(1)} M${tipx} ${tipy} l${(-dx * 10 + dy * 6).toFixed(1)} ${(-dy * 10 - dx * 6).toFixed(1)}`, class: 'sb-arrow' }));
        }
        g.append(svg('text', { x: bx + gm.nx * 18 * side, y: by + gm.ny * 18 * side + 5, class: 'sb-reading', 'text-anchor': 'middle' }, si(Math.abs(i), UNIT.A, l)));
      }
      if (touch === 'part' && props.firstTouch?.part === p.id) {
        g.append(svg('circle', { cx, cy, r: 30, class: 'sb-touch' }), svg('text', { x: cx, y: cy + 50, class: 'sb-touch-label', 'text-anchor': 'middle' }, t(T.touchPart)));
      }
      g.addEventListener('click', () => onPart(p.id));
      g.addEventListener('keydown', (e) => { if (isKey(e)) { e.preventDefault(); onPart(p.id); } });
      sv.append(g);
    }
    for (const pt of allPoints(layout)) {
      const [x, y] = xy(pt);
      const pin = layout.pins?.[pt];
      const used = parts.some((p) => p.from === pt || p.to === pt);
      const selected = sel?.kind === 'point' && sel.id === pt;
      const v = run.s.v[pt];
      const g = svg('g', { class: `sb-point${used ? ' sb-used' : ''}${selected ? ' sb-sel' : ''}${adding?.a === pt ? ' sb-first' : ''}`, tabindex: 0, role: 'button', 'data-point': pt, 'aria-label': `${pt}${pin ? `, ${t(pin.label)}` : ''}${used && v !== undefined ? `, ${si(v, UNIT.V, l)}` : ''}` });
      g.append(svg('circle', { cx: x, cy: y, r: 22, class: 'sb-hit' }), svg('circle', { cx: x, cy: y, r: used ? 7 : 5, class: 'sb-hole' }));
      g.append(svg('text', { x: x - 11, y: y + 24, class: 'sb-pt-name', 'text-anchor': 'end' }, pt));
      if (pin) g.append(svg('text', { x: x + 11, y: y + 24, class: 'sb-pin', 'text-anchor': 'start' }, t(pin.label)));
      if (selected && used && v !== undefined) {
        g.append(svg('rect', { x: x - 42, y: y - 46, width: 84, height: 26, rx: 6, class: 'sb-badge' }), svg('text', { x, y: y - 28, class: 'sb-reading', 'text-anchor': 'middle' }, si(v, UNIT.V, l)));
      }
      if (touch === 'point' && props.firstTouch?.point === pt) {
        g.append(svg('circle', { cx: x, cy: y, r: 26, class: 'sb-touch' }), svg('text', { x, y: y - 34, class: 'sb-touch-label', 'text-anchor': 'middle' }, t(T.touchPoint)));
      }
      g.addEventListener('click', () => onPoint(pt));
      g.addEventListener('keydown', (e) => { if (isKey(e)) { e.preventDefault(); onPoint(pt); } });
      sv.append(g);
    }
    stage.replaceChildren(sv);
  };

  const drawInfo = () => {
    const l = L();
    info.replaceChildren();
    if (run.s.shorts.length) info.append(h('p.sb-warn', { role: 'alert' }, t(T.short)));
    else if (!run.s.converged) info.append(h('p.sb-warn', { role: 'alert' }, t(T.noConv)));
    if (sel?.kind === 'point') {
      const flows = currentsAt(parts, run.s, sel.id).filter((f) => Math.abs(f.into) > 1e-9);
      const ins = flows.filter((f) => f.into > 0), outs = flows.filter((f) => f.into < 0);
      const name = (id: string) => partName(parts.find((p) => p.id === id)!, l);
      const sumIn = ins.reduce((a, f) => a + f.into, 0), sumOut = -outs.reduce((a, f) => a + f.into, 0);
      const box = h('div.sb-kcl');
      if (!flows.length) box.append(h('p', {}, t(T.kclNone)));
      else box.append(
        h('p', {}, h('b', {}, `${t(T.kclIn)}: `), ins.map((f) => `${name(f.id)} ${si(f.into, UNIT.A, l)}`).join('; ') || '—'),
        h('p', {}, h('b', {}, `${t(T.kclOut)}: `), outs.map((f) => `${name(f.id)} ${si(-f.into, UNIT.A, l)}`).join('; ') || '—'),
        h('p.sb-kcl-sum', {}, fill(T.kclSum, { a: si(sumIn, UNIT.A, l), b: si(sumOut, UNIT.A, l) })),
      );
      info.append(box);
    }
    if (sel?.kind === 'part') {
      const p = parts.find((x) => x.id === sel!.id);
      if (!p) return;
      const card = h('div.sb-card');
      const u = KIND_UNIT[p.kind];
      card.append(h('h5', {}, `${partName(p, l)} · ${t(KIND_NAMES[p.kind])}`));
      if (u && (!p.fixed || p.editable)) {
        const inp = h('input.sb-input', { type: 'text', inputmode: 'decimal', 'aria-label': `${t(T.value)}, ${t(unitOf(p.kind))}` }) as HTMLInputElement;
        inp.value = si(p.value ?? u.def, unitOf(p.kind), l, 4);
        const apply = () => {
          const v = parseValue(inp.value);
          if (v === null || v <= 0) { status = t(T.badValue); drawStatus(); return; }
          p.value = v;
          status = '';
          recompute();
          refresh();
          stage.querySelector<SVGElement>(`[data-part="${p.id}"]`)?.focus();
        };
        inp.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') apply(); });
        card.append(h('label.sb-field', {}, h('span', {}, t(T.value)), inp, h('button.btn', { type: 'button', onclick: apply }, t(T.setValue))));
      }
      const row = h('div.sb-row');
      if (p.kind === 'switch') row.append(h('button.btn', { type: 'button', onclick: () => { p.closed = !p.closed; recompute(); refresh(); } }, t(T.toggle)));
      if (!p.fixed) row.append(h('button.btn.ghost', { type: 'button', onclick: () => { parts = parts.filter((x) => x !== p); sel = null; status = ''; recompute(); refresh(); } }, t(T.remove)));
      if (row.childNodes.length) card.append(row);
      info.append(card);
    }
  };

  const drawChart = () => {
    chartBox.replaceChildren();
    const wave = run.wave;
    if (!wave || !props.transient) return;
    const l = L();
    const pins = Object.keys(wave.v);
    if (!pins.length) return;
    const cw = 560, chh = 210, x0 = 52, y0 = 14, pw = cw - x0 - 14, ph = chh - y0 - 36;
    const supply = Math.max(1e-9, ...run.circuit.parts.filter((p) => p.kind === 'source').map((p) => Math.abs(p.value ?? 0)));
    const tEnd = wave.t[wave.t.length - 1] || 1;
    const X = (tt: number) => x0 + (tt / tEnd) * pw;
    const Y = (v: number) => y0 + ph - (Math.max(0, Math.min(supply * 1.05, v)) / supply) * ph;
    const sv = svg('svg', { viewBox: `0 0 ${cw} ${chh}`, class: 'sb-chart-svg', role: 'img', 'aria-label': t(T.chart) });
    sv.append(svg('line', { x1: x0, y1: y0, x2: x0, y2: y0 + ph, class: 'sb-axis' }), svg('line', { x1: x0, y1: y0 + ph, x2: x0 + pw, y2: y0 + ph, class: 'sb-axis' }));
    sv.append(svg('line', { x1: x0, y1: Y(supply / 2), x2: x0 + pw, y2: Y(supply / 2), class: 'sb-half' }), svg('text', { x: x0 + pw - 4, y: Y(supply / 2) - 6, class: 'sb-axis-text', 'text-anchor': 'end' }, t(T.chartHalf)));
    sv.append(svg('text', { x: x0 - 6, y: y0 + 8, class: 'sb-axis-text', 'text-anchor': 'end' }, si(supply, UNIT.V, l, 2)), svg('text', { x: x0 - 6, y: y0 + ph, class: 'sb-axis-text', 'text-anchor': 'end' }, '0'));
    for (let k = 0; k <= 4; k++) sv.append(svg('text', { x: X((tEnd * k) / 4), y: y0 + ph + 18, class: 'sb-axis-text', 'text-anchor': 'middle' }, k ? si((tEnd * k) / 4, UNIT.s, l, 2) : '0'));
    pins.forEach((pt, k) => {
      const d = wave.t.map((tt, j) => `${j ? 'L' : 'M'}${X(tt).toFixed(1)} ${Y(wave.v[pt][j]).toFixed(1)}`).join(' ');
      sv.append(svg('path', { d, class: `sb-curve sb-curve-${k}${calm() ? '' : ' sb-draw'}`, pathLength: 1 }));
      const ch = run.charge.find((c) => c.node === pt);
      if (ch && ch.tauNs !== null) {
        const tx = X(ch.tauNs * 1e-9);
        sv.append(svg('line', { x1: tx, y1: y0, x2: tx, y2: y0 + ph, class: 'sb-tau' }), svg('text', { x: tx + 4, y: y0 + 12, class: 'sb-axis-text' }, t(T.chartTau)));
      }
    });
    chartBox.append(h('h5', {}, t(T.chart)), sv);
    for (const c of run.charge) {
      const pin = layout.pins?.[c.node];
      chartBox.append(h('p.sb-charge', {}, fill(T.chargeLine, {
        pin: pin ? t(pin.label) : c.node,
        w: si(tEnd, UNIT.s, l, 2),
        v: si(wave.v[c.node]?.[wave.v[c.node].length - 1] ?? c.final, UNIT.V, l),
        half: c.halfNs === null ? t(T.never) : si(c.halfNs * 1e-9, UNIT.s, l),
        tau: c.tauNs === null ? t(T.never) : si(c.tauNs * 1e-9, UNIT.s, l),
      })));
    }
    chartBox.append(h('p.muted.small', {}, t(T.chartNote)));
  };

  const drawStatus = () => { live.textContent = status; };

  const drawTools = () => {
    tools.replaceChildren();
    if (props.palette.length) {
      const pal = h('div.sb-palette', { role: 'group', 'aria-label': t(T.palette) }, h('span.sb-tools-title', {}, `${t(T.palette)}:`));
      for (const k of props.palette) {
        const colors: (LedColor | undefined)[] = k === 'led' ? (props.ledColors ?? ['red']) : [undefined];
        for (const c of colors) {
          const on = adding?.kind === k && adding.color === c;
          pal.append(h('button.btn.sb-pal', { type: 'button', 'aria-pressed': String(on), onclick: () => { adding = on ? null : { kind: k, color: c }; status = adding ? fill(T.pickA, { k: t(KIND_NAMES[k]) }) : ''; refresh(); } },
            `${t(KIND_NAMES[k])}${c ? ` (${t(T.colors[c])})` : ''}`));
        }
      }
      if (adding) pal.append(h('button.btn.ghost', { type: 'button', onclick: () => { adding = null; status = ''; refresh(); } }, t(T.cancel)));
      tools.append(pal);
      // The same without tapping: lists for the keyboard and for screen readers.
      const pts = allPoints(layout);
      const kindSel = h('select.sb-select', { 'aria-label': t(T.selectPart) }, ...props.palette.map((k) => h('option', { value: k }, t(KIND_NAMES[k])))) as HTMLSelectElement;
      const fromSel = h('select.sb-select', { 'aria-label': t(T.from) }, ...pts.map((p) => h('option', { value: p }, p))) as HTMLSelectElement;
      const toSel = h('select.sb-select', { 'aria-label': t(T.to) }, ...pts.map((p) => h('option', { value: p }, p))) as HTMLSelectElement;
      toSel.value = pts[1] ?? pts[0];
      const val = h('input.sb-input', { type: 'text', inputmode: 'decimal', placeholder: '1k', 'aria-label': t(T.value) }) as HTMLInputElement;
      const put = () => {
        const kind = kindSel.value as BoardKind;
        const v = val.value.trim() ? parseValue(val.value) : null;
        if (val.value.trim() && (v === null || v <= 0)) { status = t(T.badValue); drawStatus(); return; }
        place(kind, fromSel.value, toSel.value, v ?? undefined, kind === 'led' ? props.ledColors?.[0] : undefined);
      };
      tools.append(h('details.sb-form', {}, h('summary', {}, t(T.place)),
        h('div.sb-form-row', {}, kindSel, h('span', {}, t(T.from)), fromSel, h('span', {}, t(T.to)), toSel, h('span', {}, t(T.value)), val, h('button.btn', { type: 'button', onclick: put }, t(T.put)))));
    }
    tools.append(h('div.sb-row', {}, h('button.btn.ghost', { type: 'button', onclick: () => { parts = clone(props.start); sel = null; adding = null; status = ''; recompute(); refresh(); } }, t(T.reset))));
  };

  const place = (kind: BoardKind, a: string, b: string, value?: number, color?: LedColor) => {
    if (a === b) { status = t(T.same); drawStatus(); return; }
    const p: BoardPart = { id: nextId(parts, kind), kind, from: a, to: b, ...(value !== undefined ? { value } : {}), ...(kind === 'led' ? { color: color ?? 'red' } : {}), ...(kind === 'switch' ? { closed: true } : {}) };
    parts = [...parts, p];
    adding = null;
    sel = { kind: 'part', id: p.id };
    recompute();
    status = fill(T.placed, { p: `${partName(p, L())} (${t(KIND_NAMES[kind]).toLowerCase()})`, a, b });
    refresh();
  };

  const onPoint = (pt: string) => {
    if (adding) {
      if (!adding.a) { adding.a = pt; status = fill(T.pickB, { a: pt }); refresh(); return; }
      place(adding.kind, adding.a, pt, undefined, adding.color);
      return;
    }
    sel = { kind: 'point', id: pt };
    if (touch === 'point') touch = props.firstTouch?.part ? 'part' : null;
    const used = parts.some((p) => p.from === pt || p.to === pt);
    status = !used ? '' : pt === layout.ground ? fill(T.ground, { p: pt }) : fill(T.nodeV, { p: pt, v: si(run.s.v[pt] ?? 0, UNIT.V, L()), g: layout.ground });
    refresh();
    stage.querySelector<SVGElement>(`[data-point="${pt}"]`)?.focus();
  };

  const onPart = (id: string) => {
    const p = parts.find((x) => x.id === id);
    if (!p || adding) return;
    sel = { kind: 'part', id };
    if (touch === 'part' || (touch === 'point' && props.firstTouch?.part === id)) touch = null;
    const l = L();
    const i = run.s.i[id] ?? 0;
    const name = partName(p, l);
    const v = si(Math.abs(run.s.vd[id] ?? 0), UNIT.V, l);
    status = p.kind === 'voltmeter'
      ? fill(T.meterV, { p: name, v: si(run.s.vd[id] ?? 0, UNIT.V, l) })
      : Math.abs(i) > 1e-9
        ? fill(T.partI, { p: name, i: si(Math.abs(i), UNIT.A, l), a: i > 0 ? p.from : p.to, b: i > 0 ? p.to : p.from, v })
        : fill(T.partNoI, { p: name, v });
    refresh();
    stage.querySelector<SVGElement>(`[data-part="${id}"]`)?.focus();
  };

  const refresh = () => {
    head.replaceChildren(...(props.title ? [h('h4.sb-title', {}, t(props.title))] : []));
    draw();
    drawStatus();
    drawInfo();
    drawChart();
    drawTools();
  };

  // A narrow screen gets one line about building, once; viewing and probing work there.
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const narrow = el.clientWidth > 0 && el.clientWidth < 560 && props.palette.length > 0;
    if (narrow && !phone.isConnected) root.insertBefore(phone, tools);
    if (!narrow && phone.isConnected) phone.remove();
    const scrolls = stage.scrollWidth > stage.clientWidth + 1;
    if (scrolls && !scrollHint.isConnected) root.insertBefore(scrollHint, stage);
    if (!scrolls && scrollHint.isConnected) scrollHint.remove();
  }) : null;
  ro?.observe(el);

  recompute();
  refresh();
  if (exam) ctx.ready?.();

  return {
    dispose() { ro?.disconnect(); },
    describe: () => {
      const l = L();
      const lines = parts.map((p) => `${partName(p, l)}: ${t(KIND_NAMES[p.kind])} ${p.from}–${p.to} ${valueText(p)}`.trim());
      const volts = allPoints(layout).filter((pt) => parts.some((p) => p.from === pt || p.to === pt)).map((pt) => `${pt} ${si(run.s.v[pt] ?? 0, UNIT.V, l)}`);
      return [...lines, volts.join(', ')].join('\n');
    },
  };
}
