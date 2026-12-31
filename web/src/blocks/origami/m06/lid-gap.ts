// Living model «Размер крышки» (lesson origami.masu): a masu and its lid in
// cross-section. The learner sets the side of the box sheet, how much larger
// the lid sheet is, the paper thickness and the number of paper layers in a
// wall; the model computes the box's outer width, the lid's inner width and
// the gap on each side, and draws both with the walls magnified.
//
// The model: a masu from a square of side S has creases d = S / (2√2) apart
// (lesson origami.box-size). The box's paper layers lie inside its creases,
// so its outer width is d_box; the lid is the same box upside down, so its
// inner width is d_lid − 2·n·t, where n is the number of layers in a wall and
// t the paper thickness. Gap per side = (d_lid − 2nt − d_box) / 2.

import { h, s } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetReg } from '../../../core/types';

const T = {
  title: bi('Крышка и коробка в разрезе', 'The lid and the box in cross-section'),
  sheet: bi('Сторона листа коробки, см', 'Side of the box sheet, cm'),
  extra: bi('На сколько лист крышки больше, мм', 'How much larger the lid sheet is, mm'),
  thick: bi('Толщина бумаги, мм', 'Paper thickness, mm'),
  layers: bi('Слоёв бумаги в стенке', 'Paper layers in a wall'),
  boxOuter: bi('Ширина коробки снаружи', 'Outer width of the box'),
  lidInner: bi('Ширина крышки внутри', 'Inner width of the lid'),
  gap: bi('Зазор с каждой стороны', 'Gap on each side'),
  minExtra: bi('Самая маленькая прибавка, при которой крышка ещё налезает', 'The smallest extra size at which the lid still fits'),
  magnified: bi(
    'Толщина стенок на рисунке увеличена в десять раз, иначе зазор не разглядеть.',
    'The walls are drawn ten times thicker than they are, otherwise the gap could not be seen.',
  ),
  box: bi('коробка', 'box'),
  lid: bi('крышка', 'lid'),
  mm: bi('мм', 'mm'),
};

const verdict = (gap: number, short: number): Bi => {
  if (gap < 0)
    return bi(
      `Крышка не наденется: внутри она на ${fmt(short)}\u00a0мм уже коробки. Возьмите для крышки лист побольше или бумагу потоньше.`,
      `The lid will not go on: inside, it is ${fmt(short, 'en')} mm narrower than the box. Take a larger sheet for the lid or thinner paper.`,
    );
  if (gap < 0.3)
    return bi(
      'Крышка садится почти без зазора, и надевать её придётся с усилием, сминая стенки коробки.',
      'The lid sits with almost no gap, so you will have to force it on, squashing the walls of the box.',
    );
  if (gap <= 1.5)
    return bi(
      'Крышка садится плотно: она надевается без усилия и не болтается на коробке.',
      'The lid fits snugly: it goes on without force and does not wobble on the box.',
    );
  return bi(
    'Крышка болтается: зазор с каждой стороны больше полутора миллиметров, и коробка ездит внутри неё.',
    'The lid wobbles: the gap on each side is more than one and a half millimetres, and the box slides about inside it.',
  );
};

function fmt(x: number, l = 'ru'): string {
  const v = (Math.round(x * 10) / 10).toFixed(1);
  return l === 'ru' ? v.replace('.', ',') : v;
}

export interface LidGapProps {
  howto?: Bi;
  sheetCm?: number;
  extraMm?: number;
  thicknessMm?: number;
  layers?: number;
}

/** The numbers of the model, exported for the tests and the lesson's quiz. */
export function lidGap(sheetCm: number, extraMm: number, thicknessMm: number, layers: number) {
  const dBox = (sheetCm * 10) / (2 * Math.SQRT2);
  const dLid = (sheetCm * 10 + extraMm) / (2 * Math.SQRT2);
  const wall = layers * thicknessMm;
  const lidInner = dLid - 2 * wall;
  const gap = (lidInner - dBox) / 2;
  const minExtra = 2 * Math.SQRT2 * 2 * wall;
  return { dBox, dLid, wall, lidInner, gap, minExtra };
}

export const lidGapWidget: WidgetReg = {
  id: 'origami.m06.lid-gap',
  mount(el, raw, ctx): Mounted {
    const p = (raw ?? {}) as LidGapProps;
    const st = { sheet: p.sheetCm ?? 15, extra: p.extraMm ?? 5, thick: p.thicknessMm ?? 0.1, layers: p.layers ?? 4 };
    let touched = false;

    const slider = (label: Bi, min: number, max: number, step: number, key: keyof typeof st) => {
      const id = `lidgap-${key}-${Math.random().toString(36).slice(2, 7)}`;
      const out = h('output', { for: id });
      const inp = h('input', { id, type: 'range', min, max, step, value: st[key], 'aria-describedby': `${id}-v` }) as HTMLInputElement;
      out.id = `${id}-v`;
      const show = () => (out.textContent = key === 'thick' ? st[key].toFixed(2).replace('.', lang() === 'ru' ? ',' : '.') : String(st[key]).replace('.', lang() === 'ru' ? ',' : '.'));
      inp.addEventListener('input', () => {
        st[key] = Number(inp.value);
        show();
        draw();
        if (!touched) {
          touched = true;
          ctx.complete();
        }
      });
      show();
      return h('label.fold-lid-row', {}, h('span', {}, t(label)), inp, out);
    };

    const svg = s('svg', { viewBox: '0 0 360 200', role: 'img', 'aria-labelledby': 'lidgap-cap', class: 'fold-lid-svg' });
    const readout = h('div.fold-lid-numbers', { 'aria-live': 'polite' });
    const cap = h('p.small', { id: 'lidgap-cap' }, t(T.magnified));

    const draw = () => {
      const r = lidGap(st.sheet, st.extra, st.thick, st.layers);
      while (svg.firstChild) svg.firstChild.remove();
      // Scale: the lid's outer width fills 300 px; walls magnified ×10.
      const k = 300 / r.dLid;
      const W = r.wall * 10 * k;
      const cx = 180;
      const boxW = r.dBox * k, lidW = r.dLid * k;
      const boxH = (r.dBox / 2) * k, lidH = (r.dLid / 2) * k;
      const floorY = 185;
      // Box: a U open at the top, walls inside the creases.
      const bx = cx - boxW / 2;
      svg.append(
        s('path', { d: `M${bx},${floorY - boxH} V${floorY} H${bx + boxW} V${floorY - boxH} h${-W} V${floorY - W} H${bx + W} V${floorY - boxH} Z`, class: 'fold-lid-box', fill: 'var(--paper-kraft, #c9a46b)', stroke: 'currentColor', 'stroke-width': 1 }),
        s('text', { x: cx, y: floorY - 8, 'text-anchor': 'middle', 'font-size': 11 }, t(T.box)),
      );
      // Lid: an upside-down U, its inner faces at d_lid − 2·wall.
      const lx = cx - lidW / 2;
      // The lid is taller than the box, so it stands on the table over it.
      const lidTop = floorY - lidH;
      svg.append(
        s('path', { d: `M${lx},${lidTop + lidH} V${lidTop} H${lx + lidW} V${lidTop + lidH} h${-W} V${lidTop + W} H${lx + W} V${lidTop + lidH} Z`, class: 'fold-lid-lid', fill: 'var(--paper-crimson, #b3263a)', 'fill-opacity': 0.35, stroke: 'currentColor', 'stroke-width': 1 }),
        s('text', { x: cx, y: lidTop + 14, 'text-anchor': 'middle', 'font-size': 11 }, t(T.lid)),
      );
      // The gap on the left: between the lid's inner face and the box's outer face.
      const gx1 = lx + W, gx2 = bx;
      const gy = floorY - boxH + 10;
      const bad = r.gap < 0;
      svg.append(
        s('line', { x1: gx1, y1: gy, x2: gx2, y2: gy, stroke: bad ? '#c0392b' : '#1e7d32', 'stroke-width': 3 }),
        s('text', { x: Math.min(gx1, gx2) - 4, y: gy - 6, 'text-anchor': 'end', 'font-size': 11, fill: bad ? '#c0392b' : '#1e7d32' }, `${fmt(r.gap, lang())} ${t(T.mm)}`),
      );
      readout.replaceChildren(
        h('p', {}, `${t(T.boxOuter)}: ${fmt(r.dBox, lang())} ${t(T.mm)}. ${t(T.lidInner)}: ${fmt(r.lidInner, lang())} ${t(T.mm)}. ${t(T.gap)}: ${fmt(r.gap, lang())} ${t(T.mm)}.`),
        h('p', {}, `${t(T.minExtra)}: ${fmt(r.minExtra, lang())} ${t(T.mm)}.`),
        h('p', { class: bad ? 'fold-lid-bad' : 'fold-lid-ok' }, t(verdict(r.gap, -2 * r.gap))),
      );
    };

    const root = h(
      'div.fold-lid',
      {},
      p.howto ? h('div.howto', { role: 'note' }, t(p.howto)) : null,
      h('h4', {}, t(T.title)),
      slider(T.sheet, 10, 30, 0.5, 'sheet'),
      slider(T.extra, 0, 15, 0.5, 'extra'),
      slider(T.thick, 0.05, 0.3, 0.01, 'thick'),
      slider(T.layers, 2, 6, 1, 'layers'),
      svg,
      cap,
      readout,
    );
    el.append(root);
    draw();
    return {
      dispose: () => root.remove(),
      describe: () => readout.textContent ?? '',
    };
  },
};
