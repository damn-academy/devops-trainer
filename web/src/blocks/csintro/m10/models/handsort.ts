// csintro.handsort — «Отсортируйте руками» (plan, module 10, lesson 10.1):
// eight boxes of unknown weight and a balance. The learner picks two boxes,
// weighs them (each weighing is one comparison and is counted), swaps them,
// and says «Готово» when the boxes stand from the lightest to the heaviest.
// Then the weights open, and the count is set beside what selection sort
// (always 28 comparisons on eight boxes) and insertion sort (on this very
// order) would have needed.

import { h } from '../../../../core/dom';
import { bi, count, fmt, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { rng, totals } from './race-core';
import './m10.css';

const T = {
  pick: bi('Выберите две коробки: нажмите на одну, потом на другую.', 'Choose two boxes: press one, then the other.'),
  weigh: bi('Взвесить', 'Weigh'),
  swap: bi('Поменять местами', 'Swap'),
  done: bi('Готово', 'Done'),
  again: bi('Новые коробки', 'New boxes'),
  heavier: bi('Весы показывают, что коробка {a} тяжелее коробки {b}.', 'The balance shows that box {a} is heavier than box {b}.'),
  count: bi('Взвешиваний: {n}', 'Weighings: {n}'),
  needTwo: bi('Для этого нужно выбрать ровно две коробки.', 'For this you need to choose exactly two boxes.'),
  swapped: bi('Коробки {a} и {b} поменялись местами.', 'Boxes {a} and {b} have swapped places.'),
  notYet: bi('Коробки пока стоят не по порядку: из двух коробок на местах {i} и {j} более тяжёлая стоит левее. Продолжайте взвешивать.', 'The boxes are not in order yet: of the two boxes in places {i} and {j}, the heavier one stands further left. Keep weighing.'),
  solved: bi('Коробки стоят от лёгкой к тяжёлой. Вы сделали {n}. Сортировке выбором на восьми коробках всегда нужно 28 сравнений, а сортировке вставками на этом начальном порядке понадобилось бы {ins}.', 'The boxes stand from the lightest to the heaviest. You made {n}. Selection sort always needs 28 comparisons on eight boxes, and insertion sort would have needed {ins} on this starting order.'),
  weight: bi('вес {w}', 'weight {w}'),
};

const LETTERS = 'ABCDEFGH';

function mountHand(el: HTMLElement, ctx: WidgetCtx): Mounted {
  let seed = 11;
  let row: number[] = [];
  let picked: number[] = [];
  let weighings = 0;
  let solved = false;
  let insertionCount = 0;
  let mark: Record<number, 'heavy' | 'light'> = {};

  const boxes = h('div.m10-boxes', { role: 'group', 'aria-label': t(bi('Коробки на полке', 'Boxes on the shelf')) });
  const scale = h('p.m10-scale', { role: 'status', 'aria-live': 'polite' }, t(T.pick));
  const counter = h('p.m10-scale');
  const btnWeigh = h('button.btn', { type: 'button', onclick: () => weigh() }, t(T.weigh));
  const btnSwap = h('button.btn.btn-ghost', { type: 'button', onclick: () => swap() }, t(T.swap));
  const btnDone = h('button.btn.btn-ghost', { type: 'button', onclick: () => done() }, t(T.done));
  const btnAgain = h('button.btn.btn-ghost', { type: 'button', onclick: () => { seed++; start(); } }, t(T.again));
  el.append(h('div.m10-hand', {}, boxes, h('div.m10-hand-buttons', {}, btnWeigh, btnSwap, btnDone, btnAgain), scale, counter));

  function start() {
    const r = rng(seed);
    const w = [1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = w.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [w[i], w[j]] = [w[j], w[i]];
    }
    row = w;
    insertionCount = totals('insertion', w).cmp;
    picked = [];
    weighings = 0;
    solved = false;
    mark = {};
    scale.textContent = t(T.pick);
    draw();
  }

  const label = (pos: number) => LETTERS[pos];

  function draw() {
    counter.textContent = t(fmt(T.count, { n: weighings }));
    boxes.replaceChildren(
      ...row.map((w, pos) => {
        const cls = mark[pos] === 'heavy' ? '.is-heavy' : mark[pos] === 'light' ? '.is-light' : '';
        return h(`button.m10-box${cls}`, { type: 'button', 'aria-pressed': picked.includes(pos) ? 'true' : 'false', 'data-pos': String(pos), onclick: () => pick(pos) },
          label(pos), solved ? h('small', {}, t(fmt(T.weight, { w }))) : null);
      }),
    );
  }

  function pick(pos: number) {
    if (solved) return;
    if (picked.includes(pos)) picked = picked.filter((x) => x !== pos);
    else picked = [...picked.slice(-1), pos];
    mark = {};
    draw();
  }

  function weigh() {
    if (picked.length !== 2) return void (scale.textContent = t(T.needTwo));
    const [a, b] = picked;
    weighings++;
    const heavy = row[a] > row[b] ? a : b;
    const light = heavy === a ? b : a;
    mark = { [heavy]: 'heavy', [light]: 'light' };
    scale.textContent = t(fmt(T.heavier, { a: label(heavy), b: label(light) }));
    draw();
  }

  function swap() {
    if (picked.length !== 2) return void (scale.textContent = t(T.needTwo));
    const [a, b] = picked;
    [row[a], row[b]] = [row[b], row[a]];
    mark = {};
    scale.textContent = t(fmt(T.swapped, { a: label(a), b: label(b) }));
    draw();
  }

  function done() {
    const bad = row.findIndex((w, i) => i > 0 && row[i - 1] > w);
    if (bad > 0) {
      scale.textContent = t(fmt(T.notYet, { i: label(bad - 1), j: label(bad) }));
      return;
    }
    solved = true;
    picked = [];
    scale.textContent = t(fmt(T.solved, { n: count(weighings, ['взвешивание', 'взвешивания', 'взвешиваний'], ['weighing', 'weighings']), ins: count(insertionCount, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']) }));
    draw();
    ctx.record({ kind: 'x.csintro.handsort.solved', weighings } as never);
    ctx.complete();
  }

  start();
  return {
    dispose: () => el.replaceChildren(),
    describe: () => `${t(fmt(T.count, { n: weighings }))}. ${scale.textContent ?? ''}`,
  };
}

export const handsortWidget: WidgetReg = {
  id: 'csintro.handsort',
  mount: (el, _props, ctx) => mountHand(el, ctx),
};
