// csintro.handsort — «Коробки и весы» (plan, module 10, lesson 10.1): eight
// boxes of unknown weight on numbered places and a balance. Each box keeps
// its own letter wherever it stands, so a swap visibly carries two boxes to
// each other's places, while the place numbers under the shelf stay put.
// The learner picks two boxes, weighs them (each weighing is one comparison
// and is counted, and the balance tips towards the heavier box), swaps them,
// and says «Готово» when the boxes stand from the lightest to the heaviest.
// A log lists every weighing and swap, a legend on the model explains the
// colours, and a «not yet» verdict names the neighbours still out of order.
// When the order is right, the weights open and the count is set beside what
// selection sort (always 28 comparisons on eight boxes) and insertion sort
// (on this very order) would have needed.

import { h, s } from '../../../../core/dom';
import { bi, count, fmt, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { rng, totals } from './race-core';
import './m10.css';

const T = {
  start: bi('Нажмите на коробку A, потом на коробку B, а затем на «Взвесить»: весы покажут, какая из них тяжелее.', 'Press box A, then box B, and then Weigh: the balance shows which of them is heavier.'),
  one: bi('Выбрана коробка {a}. Нажмите на вторую коробку.', 'Box {a} is chosen. Press a second box.'),
  two: bi('Выбраны коробки {a} и {b}. Нажмите «Взвесить», чтобы узнать, какая тяжелее, или «Поменять местами».', 'Boxes {a} and {b} are chosen. Press Weigh to find out which is heavier, or Swap.'),
  weigh: bi('Взвесить', 'Weigh'),
  swap: bi('Поменять местами', 'Swap'),
  done: bi('Готово', 'Done'),
  again: bi('Новые коробки', 'New boxes'),
  heavierLeft: bi('Коробка {a} тяжелее коробки {b}, а стоит левее неё. Нажмите «Поменять местами», чтобы лёгкая коробка оказалась слева.', 'Box {a} is heavier than box {b}, yet it stands to its left. Press Swap to put the lighter box on the left.'),
  heavierRight: bi('Коробка {a} тяжелее коробки {b} и уже стоит правее неё, так что эти две коробки стоят по порядку.', 'Box {a} is heavier than box {b} and already stands to its right, so these two boxes are in order.'),
  count: bi('Взвешиваний: {n}', 'Weighings: {n}'),
  needTwo: bi('Для этого нужно выбрать ровно две коробки: нажмите на одну, потом на другую.', 'For this you need to choose exactly two boxes: press one, then the other.'),
  swapped: bi('Коробки {a} и {b} поменялись местами: теперь {a} стоит на месте {pa}, а {b} — на месте {pb}.', 'Boxes {a} and {b} have swapped places: {a} now stands in place {pa}, and {b} in place {pb}.'),
  notYet: bi('Коробки пока стоят не по порядку. {pairs} Взвесьте эти пары и поменяйте местами те, где тяжёлая коробка стоит левее.', 'The boxes are not in order yet. {pairs} Weigh these pairs and swap those where the heavier box stands on the left.'),
  pair: bi('Коробка {a} на месте {pa} тяжелее коробки {b} на месте {pb}.', 'Box {a} in place {pa} is heavier than box {b} in place {pb}.'),
  morePairs: bi('Всего таких пар соседей {n}.', 'There are {n} such pairs of neighbours in all.'),
  solved: bi('Коробки стоят от лёгкой к тяжёлой. Вы сделали {n}. Сортировке выбором на восьми коробках всегда нужно 28 сравнений, а сортировке вставками на этом начальном порядке понадобилось бы {ins}. Если вы взвешивали соседние пары и меняли местами те, где тяжёлая стоит левее, вы выполнили сортировку пузырьком: ей обычно нужно больше взвешиваний, чем этим двум сортировкам.', 'The boxes stand from the lightest to the heaviest. You made {n}. Selection sort always needs 28 comparisons on eight boxes, and insertion sort would have needed {ins} on this starting order. If you weighed neighbouring pairs and swapped those with the heavier box on the left, you performed bubble sort: it usually needs more weighings than these two sorts.'),
  weight: bi('вес {w}', 'weight {w}'),
  place: bi('место {p}', 'place {p}'),
  logTitle: bi('Журнал взвешиваний', 'Weighing log'),
  logEmpty: bi('Здесь появится каждое взвешивание и каждая перестановка.', 'Every weighing and every swap will appear here.'),
  logWeigh: bi('Взвесили {a} и {b}: тяжелее {h}.', 'Weighed {a} and {b}: {h} is heavier.'),
  logSwap: bi('Поменяли местами {a} и {b}.', 'Swapped {a} and {b}.'),
  legendPicked: bi('выбрана', 'chosen'),
  legendHeavy: bi('тяжелее при последнем взвешивании', 'heavier at the last weighing'),
  legendLight: bi('легче при последнем взвешивании', 'lighter at the last weighing'),
  scale: bi('Весы', 'The balance'),
  shelf: bi('Коробки на полке; номера мест подписаны под коробками', 'Boxes on the shelf; the place numbers are under the boxes'),
};

const LETTERS = 'ABCDEFGH';

interface Box { id: number; letter: string; weight: number }

function mountHand(el: HTMLElement, ctx: WidgetCtx): Mounted {
  let seed = 11;
  /** row[place] is the box standing in that place. */
  let row: Box[] = [];
  let picked: number[] = [];
  let weighings = 0;
  let solved = false;
  let insertionCount = 0;
  let mark: Record<number, 'heavy' | 'light'> = {};
  let log: string[] = [];
  /** The last weighing: box ids on the left and right pan and which is heavier. */
  let pans: { left: Box; right: Box; heavy: number } | null = null;
  let swapHint = false;
  const els = new Map<number, HTMLButtonElement>();

  const slots = h('div.m10-shelf', { role: 'group', 'aria-label': t(T.shelf) });
  const balance = h('div.m10-balance', { role: 'img', 'aria-label': t(T.scale) });
  const scale = h('p.m10-scale', { role: 'status', 'aria-live': 'polite' }, t(T.start));
  const counter = h('p.m10-count');
  const btnWeigh = h('button.btn', { type: 'button', onclick: () => weigh() }, t(T.weigh)) as HTMLButtonElement;
  const btnSwap = h('button.btn.btn-ghost', { type: 'button', onclick: () => swap() }, t(T.swap)) as HTMLButtonElement;
  const btnDone = h('button.btn.btn-ghost', { type: 'button', onclick: () => done() }, t(T.done));
  const btnAgain = h('button.btn.btn-ghost', { type: 'button', onclick: () => { seed++; start(); } }, t(T.again));
  const legend = h('ul.m10-hand-legend', {},
    h('li', {}, h('span.m10-swatch.is-picked'), t(T.legendPicked)),
    h('li', {}, h('span.m10-swatch.is-heavy'), t(T.legendHeavy)),
    h('li', {}, h('span.m10-swatch.is-light'), t(T.legendLight)));
  const logList = h('ol.m10-log', { reversed: true });
  const logBox = h('div.m10-logbox', {}, h('p.m10-log-title', {}, t(T.logTitle)), logList);
  el.append(h('div.m10-hand', {}, slots, legend, h('div.m10-hand-mid', {}, balance, h('div.m10-hand-side', {}, h('div.m10-hand-buttons', {}, btnWeigh, btnSwap, btnDone, btnAgain), scale, counter)), logBox));

  function start() {
    const r = rng(seed);
    const w = [1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = w.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [w[i], w[j]] = [w[j], w[i]];
    }
    row = w.map((weight, i) => ({ id: i, letter: LETTERS[i], weight }));
    insertionCount = totals('insertion', w).cmp;
    picked = [];
    weighings = 0;
    solved = false;
    mark = {};
    log = [];
    pans = null;
    swapHint = false;
    els.clear();
    slots.replaceChildren(...row.map((_, p) => h('div.m10-slot', { 'data-place': String(p + 1) }, h('span.m10-place', {}, t(fmt(T.place, { p: p + 1 }))))));
    scale.textContent = t(T.start);
    draw();
  }

  const placeOf = (id: number) => row.findIndex((b) => b.id === id);
  const box = (id: number) => row[placeOf(id)];

  function boxEl(b: Box): HTMLButtonElement {
    let e = els.get(b.id);
    if (!e) {
      e = h('button.m10-box', { type: 'button', 'data-box': b.letter, onclick: () => pick(b.id) }) as HTMLButtonElement;
      els.set(b.id, e);
    }
    const cls = mark[b.id] === 'heavy' ? ' is-heavy' : mark[b.id] === 'light' ? ' is-light' : '';
    e.className = `m10-box${cls}`;
    e.setAttribute('aria-pressed', picked.includes(b.id) ? 'true' : 'false');
    e.replaceChildren(h('b', {}, b.letter));
    if (solved) e.append(h('small', {}, t(fmt(T.weight, { w: b.weight }))));
    return e;
  }

  function draw() {
    // FLIP: remember where each box stood, move the boxes to their new places, then slide them from the old spot.
    const before = new Map<number, DOMRect>();
    els.forEach((e, id) => { if (e.isConnected) before.set(id, e.getBoundingClientRect()); });
    const cells = [...slots.children] as HTMLElement[];
    row.forEach((b, p) => {
      const e = boxEl(b);
      if (e.parentElement !== cells[p]) cells[p].prepend(e);
    });
    els.forEach((e, id) => {
      const a = before.get(id);
      if (!a) return;
      const c = e.getBoundingClientRect();
      const dx = a.left - c.left, dy = a.top - c.top;
      if (!dx && !dy) return;
      e.style.transition = 'none';
      e.style.transform = `translate(${dx}px, ${dy}px)`;
      requestAnimationFrame(() => { e.style.transition = 'transform 450ms ease'; e.style.transform = ''; });
    });
    counter.textContent = t(fmt(T.count, { n: weighings }));
    btnSwap.classList.toggle('is-suggested', swapHint);
    drawBalance();
    logList.replaceChildren(...(log.length ? log.map((x) => h('li', {}, x)).reverse() : []));
    logBox.classList.toggle('is-empty', !log.length);
    if (!log.length) logList.append(h('li.m10-log-empty', {}, t(T.logEmpty)));
  }

  function drawBalance() {
    const tilt = pans ? (pans.heavy === pans.left.id ? -1 : 1) : 0;
    const W = 240, H = 104, cx = W / 2, top = 34, arm = 84, dy = tilt * 14;
    const lx = cx - arm, rx = cx + arm, ly = top - dy, ry = top + dy;
    const pan = (x: number, y: number, b: Box | undefined) => s('g', {},
      s('line', { x1: x, y1: y, x2: x - 20, y2: y + 26, class: 'm10-bal-string' }),
      s('line', { x1: x, y1: y, x2: x + 20, y2: y + 26, class: 'm10-bal-string' }),
      s('rect', { x: x - 26, y: y + 26, width: 52, height: 8, rx: 3, class: 'm10-bal-pan' }),
      b ? s('rect', { x: x - 17, y: y - 2, width: 34, height: 28, rx: 4, class: `m10-bal-box${pans && pans.heavy === b.id ? ' is-heavy' : ' is-light'}` }) : null,
      b ? s('text', { x, y: y + 18, 'text-anchor': 'middle', class: 'm10-bal-t' }, b.letter) : null);
    const svg = s('svg.m10-bal', { viewBox: `0 0 ${W} ${H}` },
      s('polygon', { points: `${cx - 14},${H - 4} ${cx + 14},${H - 4} ${cx},${top + 4}`, class: 'm10-bal-stand' }),
      s('line', { x1: lx, y1: ly, x2: rx, y2: ry, class: 'm10-bal-beam' }),
      pan(lx, ly, pans?.left), pan(rx, ry, pans?.right));
    balance.setAttribute('aria-label', pans ? `${t(T.scale)}: ${t(fmt(T.logWeigh, { a: pans.left.letter, b: pans.right.letter, h: box(pans.heavy).letter }))}` : t(T.scale));
    balance.replaceChildren(svg);
  }

  function pick(id: number) {
    if (solved) return;
    // A tap after a full pair starts a new pair, so the next pair can begin with a box of the last one.
    if (picked.length === 2) picked = [id];
    else if (picked.includes(id)) picked = [];
    else picked = [...picked, id];
    swapHint = false;
    const [a, b] = picked.map((x) => box(x).letter);
    scale.textContent = picked.length === 2 ? t(fmt(T.two, { a, b })) : picked.length === 1 ? t(fmt(T.one, { a })) : t(T.start);
    draw();
  }

  /** The two picked boxes, left one first. */
  function pair(): [Box, Box] | null {
    if (picked.length !== 2) return null;
    const [x, y] = picked.map(box).sort((p, q) => placeOf(p.id) - placeOf(q.id));
    return [x, y];
  }

  function weigh() {
    const pr = pair();
    if (!pr || solved) return void (scale.textContent = t(T.needTwo));
    const [left, right] = pr;
    weighings++;
    const heavy = left.weight > right.weight ? left : right;
    const light = heavy === left ? right : left;
    mark = { [heavy.id]: 'heavy', [light.id]: 'light' };
    pans = { left, right, heavy: heavy.id };
    swapHint = heavy === left;
    log.push(t(fmt(T.logWeigh, { a: left.letter, b: right.letter, h: heavy.letter })));
    scale.textContent = t(fmt(heavy === left ? T.heavierLeft : T.heavierRight, { a: heavy.letter, b: light.letter }));
    draw();
  }

  function swap() {
    const pr = pair();
    if (!pr || solved) return void (scale.textContent = t(T.needTwo));
    const [a, b] = pr;
    const pa = placeOf(a.id), pb = placeOf(b.id);
    [row[pa], row[pb]] = [row[pb], row[pa]];
    swapHint = false;
    log.push(t(fmt(T.logSwap, { a: a.letter, b: b.letter })));
    scale.textContent = t(fmt(T.swapped, { a: a.letter, b: b.letter, pa: pb + 1, pb: pa + 1 }));
    draw();
  }

  function done() {
    if (solved) return;
    const bad = row.map((_, i) => i).filter((i) => i > 0 && row[i - 1].weight > row[i].weight);
    if (bad.length) {
      const shown = bad.slice(0, 2).map((i) => t(fmt(T.pair, { a: row[i - 1].letter, pa: i, b: row[i].letter, pb: i + 1 })));
      if (bad.length > 2) shown.push(t(fmt(T.morePairs, { n: bad.length })));
      scale.textContent = t(fmt(T.notYet, { pairs: shown.join(' ') }));
      return;
    }
    solved = true;
    picked = [];
    swapHint = false;
    scale.textContent = t(fmt(T.solved, { n: count(weighings, ['взвешивание', 'взвешивания', 'взвешиваний'], ['weighing', 'weighings']), ins: count(insertionCount, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']) }));
    draw();
    ctx.record({ kind: 'x.csintro.handsort.solved', weighings } as never);
    ctx.complete();
  }

  start();
  return {
    dispose: () => el.replaceChildren(),
    describe: () => `${t(fmt(T.count, { n: weighings }))}. ${row.map((b, i) => `${i + 1}: ${b.letter}`).join(', ')}. ${scale.textContent ?? ''}`,
  };
}

export const handsortWidget: WidgetReg = {
  id: 'csintro.handsort',
  mount: (el, _props, ctx) => mountHand(el, ctx),
};
