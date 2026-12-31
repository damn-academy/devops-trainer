// Living model of lesson origami.accuracy: how an error of the first fold
// travels through the folds that are built on it. One strip, two ways to
// divide it into n equal parts. In the chain, each new fold is laid onto the
// previous one, so the first fold's error repeats in every part and adds up.
// By halving, each new fold is laid between two creases that already exist
// (or an edge), so the first error is shared out and never grows. The slider
// moves the first fold by 0–3 mm, as a hand does without noticing.

import { clear, h, s } from '../../../core/dom';
import { bi, fmt, onLangChange, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';

const T = {
  title: bi('Как ошибка первой складки переходит в следующие', 'How the error of the first fold travels into the next ones'),
  shift: bi('Смещение первой складки: {e}\u00a0мм', 'Shift of the first fold: {e}\u00a0mm'),
  shiftLabel: bi('На сколько миллиметров рука сместила первую складку', 'How many millimetres the hand shifted the first fold'),
  parts: bi('На сколько равных частей делим полоску', 'How many equal parts the strip is divided into'),
  chain: bi('Цепочкой: каждую следующую складку кладут на предыдущую', 'By chain: each new fold is laid onto the previous one'),
  halves: bi('Пополам: каждую новую складку кладут посередине между двумя готовыми', 'By halving: each new fold goes halfway between two finished ones'),
  ideal: bi('серые риски — где складки должны быть', 'grey ticks show where the folds should be'),
  chainRes: bi('При делении цепочкой последняя складка ушла от своего места на {last}\u00a0мм, а последняя часть полоски вышла на {end}\u00a0мм короче остальных.', 'In the chain, the last fold is {last}\u00a0mm away from its place, and the last part of the strip is {end}\u00a0mm shorter than the others.'),
  chainBad: bi('При делении цепочкой полоски не хватило: частей вышло меньше, чем нужно, потому что каждая часть оказалась на {e}\u00a0мм шире.', 'In the chain, the strip ran out: there are fewer parts than needed, because each part came out {e}\u00a0mm too wide.'),
  halvesRes: bi('При делении пополам самая неточная складка смещена на {max}\u00a0мм, то есть не больше, чем первая.', 'By halving, the least accurate fold is off by {max}\u00a0mm, that is no more than the first one.'),
  zero: bi('Смещения нет, и оба способа дают одинаково точные складки. Сдвиньте ползунок, чтобы увидеть разницу.', 'There is no shift, and both ways give equally accurate folds. Move the slider to see the difference.'),
};

const L_MM = 150; // the strip: the side of a 15 cm square

/** Crease positions in mm for both methods. */
export function creases(n: number, e: number): { chain: number[]; halves: number[] } {
  const w = L_MM / n;
  const chain: number[] = [];
  for (let k = 1; k < n; k++) { const x = k * (w + e); if (x >= L_MM) break; chain.push(x); }
  // Halving: the first fold is the middle shifted by e; every next level goes halfway between neighbours.
  let pts = [0, L_MM / 2 + e, L_MM];
  while (pts.length - 1 < n) { const next: number[] = []; for (let i = 0; i < pts.length - 1; i++) next.push(pts[i], (pts[i] + pts[i + 1]) / 2); next.push(L_MM); pts = next; }
  return { chain, halves: pts.slice(1, -1) };
}

interface Props { howto?: Bi }

function mount(el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const p = (props ?? {}) as Props;
  let e = 1;
  let n = 8;
  let summary = '';
  const root = h('div.origami-accuracy', { role: 'group' });
  el.append(root);

  const render = () => {
    clear(root);
    if (p.howto) root.append(h('div.howto', { role: 'note' }, t(p.howto)));
    const head = h('h4', {}, t(T.title));
    const slider = h('input', { type: 'range', min: '0', max: '3', step: '0.5', value: String(e), 'aria-label': t(T.shiftLabel) }) as HTMLInputElement;
    const shiftOut = h('output', {}, t(fmt(T.shift, { e: e.toFixed(1) })));
    slider.addEventListener('input', () => { e = Number(slider.value); render(); ctx.complete(); });
    const select = h('select', { 'aria-label': t(T.parts) }, ...[4, 8, 16].map((k) => h('option', { value: String(k), selected: k === n }, String(k)))) as HTMLSelectElement;
    select.addEventListener('change', () => { n = Number(select.value); render(); });
    const { chain, halves } = creases(n, e);

    const W = 640, X0 = 20, scale = (W - 2 * X0) / L_MM;
    const row = (y: number, label: Bi, pts: number[], colour: string) => {
      const g = s('g', {});
      g.append(s('text', { x: X0, y: y - 14, 'font-size': 13 }, t(label)));
      g.append(s('rect', { x: X0, y, width: L_MM * scale, height: 26, fill: '#f6efe2', stroke: '#8a7b63' }));
      for (let k = 1; k < n; k++) { const x = X0 + (k * L_MM * scale) / n; g.append(s('line', { x1: x, y1: y - 4, x2: x, y2: y + 30, stroke: '#b9b9b9', 'stroke-width': 1 })); }
      for (const v of pts) { const x = X0 + v * scale; g.append(s('line', { x1: x, y1: y, x2: x, y2: y + 26, stroke: colour, 'stroke-width': 2, 'stroke-dasharray': '6 3' })); }
      return g;
    };
    const svg = s('svg', { viewBox: `0 0 ${W} 170`, width: '100%', role: 'img', 'aria-label': t(T.title) },
      row(40, T.chain, chain, '#c0392b'),
      row(120, T.halves, halves, '#1f6fb2'),
    );
    const w = L_MM / n;
    const last = chain.length ? Math.abs(chain[chain.length - 1] - chain.length * w) : 0;
    const end = chain.length === n - 1 ? (n - 1) * e : NaN;
    const maxHalves = Math.max(0, ...halves.map((v, i) => Math.abs(v - (i + 1) * w)));
    const lines: string[] = [];
    if (e === 0) lines.push(t(T.zero));
    else {
      lines.push(Number.isNaN(end) ? t(fmt(T.chainBad, { e: e.toFixed(1) })) : t(fmt(T.chainRes, { last: last.toFixed(1), end: end.toFixed(1) })));
      lines.push(t(fmt(T.halvesRes, { max: maxHalves.toFixed(1) })));
    }
    summary = lines.join(' ');
    root.append(head, h('label', {}, shiftOut, slider), h('label', {}, t(T.parts), ' ', select), svg, h('p.legend', {}, t(T.ideal)), h('p', { 'aria-live': 'polite' }, summary));
  };
  render();
  const off = onLangChange(render);
  return { dispose: () => { off(); el.innerHTML = ''; }, describe: () => summary };
}

export const ACCURACY_WIDGET: WidgetReg = { id: 'origami.m05.accuracy', mount };
