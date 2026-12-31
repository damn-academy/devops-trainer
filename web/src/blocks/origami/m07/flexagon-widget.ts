// Living model «Виртуальный флексагон» of the lesson origami.flexagon: a
// trihexaflexagon with three faces, coloured 1, 2 and 3. The learner pinches
// two neighbouring triangles together on three alternate edges, the hexagon
// folds into a three-pointed star, and opens again from the centre with a
// face that was hidden inside. A flex always hides the face that was at the
// back and brings the hidden face to the front, so three flexes in a row
// show all three faces and return to the first one. «Перевернуть» shows the
// other side. The hexagon is drawn in SVG; under calm motion the pinch and
// opening are shown as two still frames.

import { calm, h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetReg } from '../../../core/types';

const COLOURS = ['', '#d64541', '#2f80c0', '#e8b923'];
const T = {
  title: bi('Тригексафлексагон с тремя лицами', 'A trihexaflexagon with three faces'),
  flex: bi('Сжать и раскрыть', 'Pinch and open'),
  turn: bi('Перевернуть', 'Turn over'),
  reset: bi('Начать сначала', 'Start again'),
  state: (f: number, b: number, n: number) =>
    bi(
      `Сверху лицо ${f}, снизу лицо ${b}, а лицо ${6 - f - b} спрятано внутри. Сделано перегибов: ${n}.`,
      `Face ${f} is on top, face ${b} is underneath, and face ${6 - f - b} is hidden inside. Flexes made: ${n}.`,
    ),
  afterFlex: (f: number, old: number) =>
    bi(
      `Флексагон сложился звездой и раскрылся из середины. Наверх вышло лицо ${f}, которое было спрятано, а лицо ${old} ушло вниз.`,
      `The flexagon folded into a star and opened from the centre. Face ${f}, which was hidden, came to the top, and face ${old} went underneath.`,
    ),
  cycle: bi('Три перегиба подряд показали все три лица и вернули первое.', 'Three flexes in a row have shown all three faces and brought back the first one.'),
  afterTurn: bi('Вы перевернули флексагон: верх и низ поменялись местами, а спрятанное лицо осталось внутри.', 'You turned the flexagon over: the top and the underside swapped places, and the hidden face stayed inside.'),
  pinch: bi('точка сжатия', 'pinch point'),
};

export function flex(front: number, back: number): [number, number] {
  return [6 - front - back, front];
}

export const flexagonWidget: WidgetReg = {
  id: 'origami.m07.flexagon',
  mount(el, props, ctx): Mounted {
    const howto = (props as { howto?: Bi })?.howto;
    let front = 1, back = 2, flexes = 0, timer = 0;
    const R = 110, C = 130;
    const svg = s('svg', { viewBox: '0 0 260 260', width: '260', height: '260', role: 'img', 'aria-label': t(T.title) });
    const tri = (k: number, r: number) => {
      const a0 = (Math.PI / 3) * k, a1 = (Math.PI / 3) * (k + 1);
      return `M${C},${C} L${(C + r * Math.cos(a0)).toFixed(1)},${(C + r * Math.sin(a0)).toFixed(1)} L${(C + r * Math.cos(a1)).toFixed(1)},${(C + r * Math.sin(a1)).toFixed(1)} Z`;
    };
    const tris = [0, 1, 2, 3, 4, 5].map((k) => s('path', { d: tri(k, R), stroke: '#222', 'stroke-width': 1.5 }));
    const nums = [0, 1, 2, 3, 4, 5].map((k) => s('text', { x: (C + 0.6 * R * Math.cos((Math.PI / 3) * (k + 0.5))).toFixed(1), y: (C + 0.6 * R * Math.sin((Math.PI / 3) * (k + 0.5)) + 6).toFixed(1), 'text-anchor': 'middle', 'font-size': 18, fill: '#fff', 'font-weight': 700 }));
    // Pinch points: every other vertex of the hexagon.
    const pins = [0, 2, 4].map((k) => s('circle', { cx: (C + R * Math.cos((Math.PI / 3) * k)).toFixed(1), cy: (C + R * Math.sin((Math.PI / 3) * k)).toFixed(1), r: 6, fill: 'none', stroke: '#222', 'stroke-dasharray': '2 2' }, s('title', {}, t(T.pinch))));
    svg.append(...tris, ...nums, ...pins);
    const backChip = h('span.small');
    const live = h('p.small', { 'aria-live': 'polite' });
    const draw = (shrink = 1) => {
      tris.forEach((p, k) => { p.setAttribute('d', tri(k, R * (k % 2 ? shrink : 1))); p.setAttribute('fill', COLOURS[front]); });
      nums.forEach((n) => (n.textContent = String(front)));
      backChip.textContent = t(bi(`Снизу: лицо ${back}`, `Underneath: face ${back}`));
      backChip.setAttribute('style', `border-left: 1.2em solid ${COLOURS[back]}; padding-left: .4em`);
    };
    const doFlex = () => {
      const old = front;
      const go = () => {
        [front, back] = flex(front, back);
        flexes++;
        draw();
        live.textContent = `${t(T.afterFlex(front, old))} ${flexes % 3 === 0 ? t(T.cycle) : ''} ${t(T.state(front, back, flexes))}`;
        ctx.complete();
      };
      clearTimeout(timer);
      if (calm()) { go(); return; }
      draw(0.35); // the star: alternate triangles fold in towards the centre
      timer = window.setTimeout(go, 450);
    };
    const doTurn = () => { [front, back] = [back, front]; draw(); live.textContent = `${t(T.afterTurn)} ${t(T.state(front, back, flexes))}`; };
    const doReset = () => { front = 1; back = 2; flexes = 0; draw(); live.textContent = t(T.state(front, back, flexes)); };
    const b1 = h('button.btn', { type: 'button' }, t(T.flex));
    const b2 = h('button.btn', { type: 'button' }, t(T.turn));
    const b3 = h('button.btn', { type: 'button' }, t(T.reset));
    b1.addEventListener('click', doFlex);
    b2.addEventListener('click', doTurn);
    b3.addEventListener('click', doReset);
    const root = h('div.origami-live', {}, howto ? h('div.howto', {}, t(howto)) : null, svg, h('div', {}, b1, ' ', b2, ' ', b3, ' ', backChip), live);
    el.append(root);
    doReset();
    return {
      dispose() { clearTimeout(timer); root.remove(); },
      describe: () => `${t(T.title)}. ${t(T.state(front, back, flexes))}`,
    };
  },
};
