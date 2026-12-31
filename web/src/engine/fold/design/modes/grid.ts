// Living models of module 15: the box-pleating grid with square flaps and
// square rivers, grafting strips into a layout, and colour change of flaps.

import { h, s } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { gridLines, gridPlace, gridReport, maxGridUnit } from '../boxpleat';
import { cheb, riverField } from '../packing';
import { leafEdge, leafPairs, leaves, preset, resolveTree } from '../tree';
import type { LeafPlacement, Tree, Vec } from '../types';
import { button, card, fmtNum, slider, status, toggle } from '../ui/kit';
import type { ModeApi, ModeCtx } from './types';

const CELL = 24;
const PADG = 24;
const name = (tr: Tree, id: string): Bi => tr.nodes.find((n) => n.id === id)?.label ?? bi(`клапан ${id}`, `flap ${id}`);

interface Layout { tree: Tree; n: number; unit: number; place: LeafPlacement }

function startLayout(c: ModeCtx, fallback: 'lizard' | 'deer' | 'beetle'): Layout {
  const tk = c.task;
  const tree = tk && tk.kind === 'grid-pack' ? resolveTree(tk.tree) : preset(c.props.preset ?? fallback);
  const n = tk && tk.kind === 'grid-pack' ? tk.grid : c.props.grid ?? (fallback === 'lizard' ? 12 : 16);
  const best = maxGridUnit(tree, n, 30000);
  return { tree, n, unit: best.unit || 1, place: best.placement ?? Object.fromEntries(leaves(tree).map((id, i) => [id, [i % (n + 1), 0] as Vec])) };
}

/** An SVG for a grid of w×h cells. */
function gridSvg(w: number, hgt: number, label: string): SVGSVGElement {
  return s('svg.fd-sheet.fd-grid', { viewBox: `0 0 ${w * CELL + 2 * PADG} ${hgt * CELL + 2 * PADG}`, role: 'img', 'aria-label': label }) as SVGSVGElement;
}
const gx = (x: number) => PADG + x * CELL;
const gy = (y: number, hgt: number) => PADG + (hgt - y) * CELL;

function cellPoint(svg: SVGSVGElement, e: PointerEvent | MouseEvent, hgt: number): Vec {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = ((e.clientX - r.left) / r.width) * vb.width;
  const y = ((e.clientY - r.top) / r.height) * vb.height;
  return [(x - PADG) / CELL, hgt - (y - PADG) / CELL];
}

// ── Box pleating grid ────────────────────────────────────────────────────

export function gridMode(c: ModeCtx): ModeApi {
  const task = c.task?.kind === 'grid-pack' ? c.task : undefined;
  const L = startLayout(c, 'beetle');
  const tree = L.tree, n = L.n, ids = leaves(tree);
  // in a task the learner starts from the flaps along the bottom edge and must find a layout at the unit the search found
  let unit = L.unit;
  let place: LeafPlacement = task ? Object.fromEntries(ids.map((id, i) => [id, [Math.min(n, i), 0] as Vec])) : { ...L.place };
  let show225 = !!c.props.grid225;
  const st = status();
  const cd = card();
  const svg = gridSvg(n, n, t(bi('Сетка для коробчатого складывания с квадратами клапанов', 'Box-pleating grid with the squares of the flaps')));
  const side = h('div.fd-side');
  function update() {
    const rep = gridReport(tree, place, n, unit);
    svg.replaceChildren();
    svg.append(s('rect.fd-paper', { x: PADG, y: PADG, width: n * CELL, height: n * CELL }));
    // rivers as square rings
    const f = riverField(tree, Object.fromEntries(ids.map((id) => [id, [place[id][0] / n, place[id][1] / n] as Vec])), unit / n, 'cheb');
    for (let x = 0; x < n * 2; x++)
      for (let y = 0; y < n * 2; y++) {
        const r = f([(x + 0.5) / (2 * n), (y + 0.5) / (2 * n)]);
        if (r.kind === 'river') svg.append(s('rect.fd-river', { x: gx(x / 2), y: gy((y + 1) / 2, n), width: CELL / 2, height: CELL / 2 }));
      }
    for (const g of gridLines(n, show225)) svg.append(s('line.fd-gridline.fd-' + g.kind, { x1: gx(g.a[0] * n), y1: gy(g.a[1] * n, n), x2: gx(g.b[0] * n), y2: gy(g.b[1] * n, n) }));
    const bad = new Set(rep.overlaps.flatMap((o) => [o.a, o.b]));
    for (const id of ids) {
      const r = unit * leafEdge(tree, id);
      const p = place[id];
      const sq = s('rect.fd-flapsq' + (bad.has(id) ? '.fd-bad' : ''), { x: gx(p[0] - r), y: gy(p[1] + r, n), width: 2 * r * CELL, height: 2 * r * CELL });
      sq.addEventListener('click', () => cd.show(name(tree, id), [bi(`Полуширина квадрата этого клапана равна ${fmtNum(r, 1)} клетки, то есть длине клапана ${fmtNum(leafEdge(tree, id), 1)}, умноженной на ${fmtNum(unit, 1)} клетки на единицу длины дерева. Бумага внутри квадрата уйдёт на клапан.`, `The half-width of this flap's square is ${fmtNum(r, 1)} cells, that is the flap length ${fmtNum(leafEdge(tree, id), 1)} times ${fmtNum(unit, 1)} cells per tree unit. The paper inside the square goes into the flap.`)]));
      svg.append(sq);
    }
    for (const o of rep.overlaps) svg.append(s('line.fd-overlap', { x1: gx(place[o.a][0]), y1: gy(place[o.a][1], n), x2: gx(place[o.b][0]), y2: gy(place[o.b][1], n) }));
    for (const id of ids) {
      const p = place[id];
      const dot = s('circle.fd-dot', { cx: gx(p[0]), cy: gy(p[1], n), r: 6, tabindex: 0, role: 'button', 'aria-label': t(name(tree, id)) });
      dot.addEventListener('pointerdown', (e) => drag(e as PointerEvent, id));
      svg.append(dot, s('text.fd-label', { x: gx(p[0]), y: gy(p[1], n) - 9, 'text-anchor': 'middle' }, t(name(tree, id))));
    }
    if (rep.outside.length) st.set(bi('Кончик одного из клапанов не попал в узел сетки на листе, а он должен стоять точно в узле.', 'A flap tip must stand on a grid point of the sheet.'), 'err');
    else if (rep.overlaps.length) {
      const o = rep.overlaps[0];
      st.set(bi(`Квадраты «${t(name(tree, o.a), 'ru')}» и «${t(name(tree, o.b), 'ru')}» перекрываются: по большей из двух осей между ними ${fmtNum(cheb(place[o.a], place[o.b]), 1)} клетки, а нужно ${fmtNum(o.need * n, 1)}.`, `The squares “${t(name(tree, o.a), 'en')}” and “${t(name(tree, o.b), 'en')}” overlap: along the larger of the two axes there are ${fmtNum(cheb(place[o.a], place[o.b]), 1)} cells between them, and ${fmtNum(o.need * n, 1)} are needed.`), 'err');
    } else st.set(bi(`Квадраты не перекрываются. На единицу длины дерева приходится ${fmtNum(unit, 1)} клетки из ${n}, так что масштаб базы равен ${fmtNum(unit / n)}.`, `No overlaps. One tree unit takes ${fmtNum(unit, 1)} of ${n} cells; the scale of the base is ${fmtNum(unit / n)}.`), 'ok');
    side.replaceChildren(
      h('p', {}, t(bi('Длины клапанов в клетках сетки:', 'Flap lengths in grid cells:'))),
      h('table', {}, ...ids.map((id) => h('tr', {}, h('td', {}, t(name(tree, id))), h('td', {}, fmtNum(unit * leafEdge(tree, id), 1))))),
      h('p.fd-legend', {}, t(bi('Квадрат изображает бумагу клапана, а бледные квадратные кольца изображают реки. Расстояние здесь считается по большей из двух осей, поэтому круги стали квадратами.', 'A square is the paper of a flap, the pale square rings are rivers. Distance is measured along the larger of the two axes, which is why the circles became squares.'))),
    );
    if (task) {
      const ok = !rep.overlaps.length && !rep.outside.length;
      c.report({ pass: ok, score: ok ? 1 : 0, seen: `unit ${unit}` });
    }
  }
  function drag(e: PointerEvent, id: string) {
    e.stopPropagation();
    svg.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const p = cellPoint(svg, ev, n);
      place = { ...place, [id]: [Math.max(0, Math.min(n, Math.round(p[0]))), Math.max(0, Math.min(n, Math.round(p[1])))] };
      update();
    };
    const up = () => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
  }
  const controls = h('div.fd-controls', {},
    button(bi('Подобрать', 'Fit'), () => {
      const b = task ? { unit, placement: gridPlace(tree, n, unit, 200000) } : maxGridUnit(tree, n, 30000);
      if (b.placement) { place = b.placement; unit = b.unit; }
      update();
    }),
    toggle(bi('Сетка 22,5°', '22.5° grid'), show225, (v) => { show225 = v; update(); }),
  );
  if (!task) controls.append(slider(bi('Клеток на единицу длины дерева', 'Cells per tree unit'), 0.5, n / 2, 0.5, unit, (v) => { unit = v; update(); }, (v) => fmtNum(v, 1)).el);
  else controls.append(h('p.fd-hint', {}, t(bi(`На единицу длины дерева здесь приходится ${fmtNum(unit, 1)} клетки. Расположение клапанов без перекрытий при таком масштабе существует, и его нужно найти.`, `Here one tree unit takes ${fmtNum(unit, 1)} cells: such a layout exists, and you need to find it.`))));
  c.host.append(st.el, h('div.fd-row', {}, svg, side), controls, cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `grid ${n}: unit ${unit}` };
}

// ── Grafting ─────────────────────────────────────────────────────────────

interface Strip { axis: 'x' | 'y'; at: number; w: number }

export function graftMode(c: ModeCtx): ModeApi {
  const task = c.task?.kind === 'graft' ? c.task : undefined;
  const L = startLayout(c, 'lizard');
  const tree = L.tree, n = L.n, ids = leaves(tree), unit = L.unit;
  let strips: Strip[] = [];
  let width = task?.width ?? 1;
  const st = status();
  const cd = card();
  const host = h('div.fd-graft-stage');
  const shift = (v: number, axis: 'x' | 'y') => v + strips.filter((s0) => s0.axis === axis && s0.at < v).reduce((a, s0) => a + s0.w, 0);
  function update() {
    const W = n + strips.filter((x) => x.axis === 'x').reduce((a, x) => a + x.w, 0);
    const H = n + strips.filter((x) => x.axis === 'y').reduce((a, x) => a + x.w, 0);
    const svg = gridSvg(W, H, t(bi('Раскладка с привитыми полосами', 'Layout with grafted strips')));
    svg.append(s('rect.fd-paper', { x: PADG, y: PADG, width: W * CELL, height: H * CELL }));
    for (const sp of strips) {
      const a = shift(sp.at, sp.axis);
      const r = sp.axis === 'x' ? { x: gx(a), y: PADG, width: sp.w * CELL, height: H * CELL } : { x: PADG, y: gy(a + sp.w, H), width: W * CELL, height: sp.w * CELL };
      const el = s('rect.fd-strip', r);
      el.addEventListener('click', (e) => { e.stopPropagation(); strips = strips.filter((x) => x !== sp); update(); });
      svg.append(el);
      // the pleat of the strip: valley at its start, mountain in its middle
      if (sp.axis === 'x') {
        svg.append(s('line.fd-crease.fd-v', { x1: gx(a), y1: PADG, x2: gx(a), y2: PADG + H * CELL }), s('line.fd-crease.fd-m', { x1: gx(a + sp.w / 2), y1: PADG, x2: gx(a + sp.w / 2), y2: PADG + H * CELL }));
      } else {
        svg.append(s('line.fd-crease.fd-v', { x1: PADG, y1: gy(a, H), x2: PADG + W * CELL, y2: gy(a, H) }), s('line.fd-crease.fd-m', { x1: PADG, y1: gy(a + sp.w / 2, H), x2: PADG + W * CELL, y2: gy(a + sp.w / 2, H) }));
      }
    }
    // grid lines of the original layout: a click inserts a strip there
    for (let k = 1; k < n; k++) {
      const vx = s('line.fd-gridline.fd-pick', { x1: gx(shift(k, 'x')), y1: PADG, x2: gx(shift(k, 'x')), y2: PADG + H * CELL });
      vx.addEventListener('click', () => { if (!strips.some((x) => x.axis === 'x' && x.at === k)) strips = [...strips, { axis: 'x', at: k, w: width }]; update(); });
      const hy = s('line.fd-gridline.fd-pick', { x1: PADG, y1: gy(shift(k, 'y'), H), x2: PADG + W * CELL, y2: gy(shift(k, 'y'), H) });
      hy.addEventListener('click', () => { if (!strips.some((x) => x.axis === 'y' && x.at === k)) strips = [...strips, { axis: 'y', at: k, w: width }]; update(); });
      svg.append(vx, hy);
    }
    for (const id of ids) {
      const p: Vec = [shift(L.place[id][0], 'x'), shift(L.place[id][1], 'y')];
      const r = unit * leafEdge(tree, id);
      svg.append(s('rect.fd-flapsq', { x: gx(p[0] - r), y: gy(p[1] + r, H), width: 2 * r * CELL, height: 2 * r * CELL }), s('circle.fd-dot', { cx: gx(p[0]), cy: gy(p[1], H), r: 5 }), s('text.fd-label', { x: gx(p[0]), y: gy(p[1], H) - 8, 'text-anchor': 'middle' }, t(name(tree, id))));
    }
    host.replaceChildren(svg);
    const square = W === H;
    st.set(strips.length
      ? bi(`Привито полос: ${strips.length}. Теперь лист состоит из ${W} × ${H} клеток${square ? '' : ' и перестал быть квадратом, поэтому добавьте полосу и в поперечном направлении'}. Каждая полоса складывается в складку-молнию, которая даёт модели чешую, пояс или лишний уголок для смены цвета. Клапаны при этом стали короче: ${fmtNum(unit / Math.max(W, H))} стороны листа на единицу вместо ${fmtNum(unit / n)}.`, `Strips grafted: ${strips.length}. The sheet is now ${W} × ${H} cells${square ? '' : ', and it is no longer a square: add a strip across as well'}. Each strip folds into a pleat that gives the model a scale, a band or an extra point for a colour change, and the flaps got shorter: ${fmtNum(unit / Math.max(W, H))} of the side per unit instead of ${fmtNum(unit / n)}.`)
      : bi('Щёлкните линию сетки, чтобы вставить там полосу бумаги. Щелчок по полосе убирает её.', 'Click a grid line to insert a strip of paper there. A click on a strip removes it.'), strips.length ? 'ok' : '');
    if (task) {
      const ok = strips.length >= task.strips && strips.every((x) => x.w === task.width);
      c.report({ pass: ok, score: ok ? 1 : Math.min(1, strips.filter((x) => x.w === task.width).length / task.strips) * 0.5, seen: `${strips.length} strips` });
    }
  }
  const controls = h('div.fd-controls', {},
    slider(bi('Ширина новой полосы, клеток', 'Width of a new strip, cells'), 0.5, 3, 0.5, width, (v) => { width = v; }, (v) => fmtNum(v, 1)).el,
    button(bi('Убрать все полосы', 'Remove all strips'), () => { strips = []; update(); }),
  );
  c.host.append(st.el, host, controls, h('p.fd-legend', {}, t(bi('Пунктир показывает сгиб долиной на краю полосы, а штрихпунктир показывает сгиб горой в её середине. Вместе эти два сгиба складывают полосу ступенькой.', 'The dashed line is the valley fold at the edge of a strip, the dash-dot line the mountain fold in its middle: together they fold the strip into a pleat.'))), cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `graft: ${strips.length} strips` };
}

// ── Colour change ────────────────────────────────────────────────────────

export function colourMode(c: ModeCtx): ModeApi {
  const L = startLayout(c, 'deer');
  const tree = L.tree, n = L.n, ids = leaves(tree), unit = L.unit;
  const reversed = new Set<string>();
  let chosen: string | null = null;
  const st = status();
  const cd = card();
  const svg = gridSvg(n, n, t(bi('Раскладка с цветами клапанов', 'Layout with the colours of the flaps')));
  const onEdge = (id: string) => { const p = L.place[id]; return p[0] === 0 || p[1] === 0 || p[0] === n || p[1] === n; };
  function update() {
    svg.replaceChildren(s('rect.fd-paper', { x: PADG, y: PADG, width: n * CELL, height: n * CELL }));
    for (const id of ids) {
      const p = L.place[id], r = unit * leafEdge(tree, id);
      const cls = 'fd-flapsq' + (reversed.has(id) ? '.fd-back' : '') + (chosen === id ? (onEdge(id) ? '.fd-sel' : '.fd-bad') : '');
      const sq = s('rect.' + cls.replace(/^\./, ''), { x: gx(p[0] - r), y: gy(p[1] + r, n), width: 2 * r * CELL, height: 2 * r * CELL, tabindex: 0, role: 'button', 'aria-label': t(name(tree, id)) });
      sq.addEventListener('click', () => pick(id));
      svg.append(sq, s('circle.fd-dot', { cx: gx(p[0]), cy: gy(p[1], n), r: 5 }), s('text.fd-label', { x: gx(p[0]), y: gy(p[1], n) - 8, 'text-anchor': 'middle' }, t(name(tree, id))));
      if (reversed.has(id) && onEdge(id)) {
        // the strip of the edge that is folded over the flap
        const horiz = p[1] === 0 || p[1] === n;
        const y0 = p[1] === n ? n - 1 : 0, x0 = p[0] === n ? n - 1 : 0;
        svg.append(horiz ? s('rect.fd-hem', { x: gx(p[0] - r), y: gy(y0 + 1, n), width: 2 * r * CELL, height: CELL }) : s('rect.fd-hem', { x: gx(x0), y: gy(p[1] + r, n), width: CELL, height: 2 * r * CELL }));
      }
    }
    const cnt = reversed.size;
    st.set(cnt ? bi(`Клапанов другого цвета: ${cnt}. Тёмная полоса у края показывает кромку, которую загибают на клапан, прежде чем складывать базу.`, `Flaps of the other colour: ${cnt}. The dark band at the edge shows the hem folded over the flap before the base is collapsed.`) : bi('Щёлкните клапан, чтобы вывернуть его другой стороной бумаги.', 'Click a flap to turn it to the other side of the paper.'));
  }
  function pick(id: string) {
    chosen = id;
    if (onEdge(id)) {
      if (reversed.has(id)) reversed.delete(id); else reversed.add(id);
      cd.show(name(tree, id), [bi('Кончик этого клапана лежит на краю листа. Если до складывания базы загнуть край полосой шириной в одну клетку, на клапане окажется обратная сторона бумаги, а раскладка не изменится, потому что кромка уходит внутрь квадрата клапана.', 'The tip of this flap lies on the edge of the sheet. If the edge is folded over as a strip one cell wide before collapsing, the flap shows the back of the paper, and the layout does not change, because the hem goes inside the square of the flap.')]);
    } else {
      cd.show(name(tree, id), [bi('Кончик этого клапана лежит внутри листа, и края бумаги рядом нет. Чтобы вывернуть такой клапан, нужна лишняя бумага: полоса, привитая вокруг него, или другая раскладка, в которой его кончик выходит на край.', 'The tip of this flap lies inside the sheet, with no edge of the paper nearby. Turning such a flap needs extra paper: a strip grafted round it, or another layout in which its tip reaches the edge.')]);
    }
    update();
  }
  c.host.append(st.el, svg, h('p.fd-legend', {}, t(bi('Светлые квадраты показывают лицевую сторону бумаги, а тёмные показывают обратную. Красной рамкой обведён клапан, который нельзя вывернуть без лишней бумаги.', 'Light squares show the front of the paper, dark ones the back. A red outline marks a flap that cannot be turned without extra paper.'))), cd.el);
  cd.clear();
  update();
  return { dispose() {}, describe: () => `colour: ${reversed.size} reversed` };
}

export { leafPairs };
