// csintro.knapsack — «Таблица рюкзака» (plan, module 13, lesson 13.2). A van
// of capacity 8 and four goods of the North Pier warehouse. The table has a
// row for "the first i goods" and a column for each capacity 0..8; «Шаг»
// fills one cell, «Заполнить всё» the rest. A click on a filled cell (or
// Enter on it) highlights the two cells it is computed from: the one above,
// if the good of this row is left out, and the one above and as many columns
// to the left as the good weighs, plus the good's value, if it is taken; the
// sentence under the table does the arithmetic. «Показать загрузку» reads
// the chosen goods back from the last cell. The greedy load by value per
// unit of weight is shown next to it: here it is worse (11 against 12).

import { h } from '../../../../core/dom';
import { bi, fmt, lang, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { knapsackPick, knapsackSources, knapsackTable, type Item } from './core';
import './m13.css';

export const VAN_CAP = 8;
export const VAN_ITEMS: (Item & { ru: string; en: string })[] = [
  { name: 'tea', ru: 'чай', en: 'tea', weight: 2, value: 3 },
  { name: 'dishes', ru: 'посуда', en: 'dishes', weight: 3, value: 4 },
  { name: 'cloth', ru: 'ткань', en: 'cloth', weight: 4, value: 5 },
  { name: 'oil', ru: 'масло', en: 'oil', weight: 5, value: 8 },
];

/** The greedy load: goods by value per unit of weight, each taken if it still fits. */
export function greedyLoad(items: readonly Item[], cap: number): number[] {
  const order = items.map((_, i) => i).sort((a, b) => items[b].value / items[b].weight - items[a].value / items[a].weight);
  const out: number[] = [];
  let left = cap;
  for (const i of order) if (items[i].weight <= left) { out.push(i); left -= items[i].weight; }
  return out.sort((a, b) => a - b);
}

function mountKnapsack(el: HTMLElement, ctx: WidgetCtx): Mounted {
  const items = VAN_ITEMS;
  const cap = VAN_CAP;
  const table = knapsackTable(items, cap);
  const total = (items.length + 1) * (cap + 1);
  let filled = cap + 1; // row 0 is all zeros from the start
  let sel: [number, number] | null = null;
  const name = (i: number) => (lang() === 'ru' ? items[i].ru : items[i].en);

  const grid = h('div.m13-table-wrap');
  const status = h('p.m13-status', { role: 'status', 'aria-live': 'polite' });
  const pick = h('p.m13-count');
  const btnStep = h('button.btn', { type: 'button', onclick: () => step() }, t(bi('Шаг', 'Step')));
  const btnAll = h('button.btn.btn-ghost', { type: 'button', onclick: () => { filled = total; draw(); status.textContent = t(bi('Таблица заполнена. Щёлкните по любой клетке, чтобы увидеть, из каких двух клеток она получена.', 'The table is filled. Click any cell to see which two cells it comes from.')); } }, t(bi('Заполнить всё', 'Fill everything')));
  const btnPick = h('button.btn.btn-ghost', { type: 'button', onclick: () => showPick() }, t(bi('Показать загрузку', 'Show the load')));
  const btnReset = h('button.btn.btn-ghost', { type: 'button', onclick: () => { filled = cap + 1; sel = null; pick.textContent = ''; draw(); intro(); } }, t(bi('Заново', 'Reset')));
  const goods = h('ul.m13-goods', {}, ...items.map((it, i) => h('li', {}, t(fmt(bi('{n}: вес {w}, ценность {v}', '{n}: weight {w}, value {v}'), { n: name(i), w: it.weight, v: it.value })))));

  el.append(h('div.m13-w', {},
    h('p.m13-legend', {}, t(fmt(bi('Фургон увозит груз весом не больше {c}. Товары склада:', 'The van carries a load weighing at most {c}. The goods of the warehouse:'), { c: cap }))),
    goods,
    h('div.m13-row', {}, btnStep, btnAll, btnPick, btnReset),
    grid, status, pick));

  const cellOf = (k: number): [number, number] => [Math.floor(k / (cap + 1)), k % (cap + 1)];

  function intro() {
    status.textContent = t(bi('Строка «первые i товаров», столбец — грузоподъёмность. Верхняя строка без товаров заполнена нулями. Нажимайте «Шаг», чтобы заполнять клетки по одной.', 'A row is “the first i goods”, a column is a capacity. The top row, with no goods, is filled with zeros. Press Step to fill the cells one by one.'));
  }

  function explain(i: number, w: number): string {
    const src = knapsackSources(items, i, w);
    if (!src) return t(fmt(bi('Без товаров в фургон ничего не положить: ценность 0 при грузоподъёмности {w}.', 'With no goods nothing goes into the van: value 0 at capacity {w}.'), { w }));
    const it = items[i - 1];
    const skip = table[src.skip[0]][src.skip[1]].value;
    const v = table[i][w].value;
    if (!src.take) return t(fmt(bi('Товар «{n}» весит {wt} и в грузоподъёмность {w} не помещается, поэтому значение берётся из клетки сверху: {s}.', 'The good “{n}” weighs {wt} and does not fit into capacity {w}, so the value comes from the cell above: {s}.'), { n: name(i - 1), wt: it.weight, w, s: skip }));
    const take = table[src.take[0]][src.take[1]].value;
    return t(fmt(bi('Либо не брать «{n}»: тогда лучшее — клетка сверху, {s}. Либо взять его: остаётся грузоподъёмность {r}, лучшее для неё без этого товара — {t}, и вместе с ценностью {v} выходит {tv}. Берём большее: {res}.', 'Either leave “{n}” out: then the best is the cell above, {s}. Or take it: capacity {r} is left, the best for it without this good is {t}, and together with the value {v} that makes {tv}. The larger is taken: {res}.'), { n: name(i - 1), s: skip, r: w - it.weight, t: take, v: it.value, tv: take + it.value, res: v }));
  }

  function step() {
    if (filled >= total) return;
    const [i, w] = cellOf(filled);
    filled++;
    sel = [i, w];
    status.textContent = explain(i, w);
    draw();
    if (filled === total) status.textContent += ' ' + t(bi('Таблица заполнена: в правом нижнем углу лучшая ценность для всех товаров и полного фургона.', 'The table is filled: the bottom right corner holds the best value for all the goods and the full van.'));
  }

  function showPick() {
    if (filled < total) { status.textContent = t(bi('Загрузку можно прочитать, только когда таблица заполнена до конца.', 'The load can be read only when the table is completely filled.')); return; }
    const best = knapsackPick(items, table);
    const greedy = greedyLoad(items, cap);
    const sum = (ix: number[], f: 'weight' | 'value') => ix.reduce((a, i) => a + items[i][f], 0);
    pick.textContent = t(fmt(bi('Лучшая загрузка: {b} (вес {bw}, ценность {bv}). Жадная загрузка по ценности на единицу веса: {g} (вес {gw}, ценность {gv}).', 'The best load: {b} (weight {bw}, value {bv}). The greedy load by value per unit of weight: {g} (weight {gw}, value {gv}).'),
      { b: best.map(name).join(', '), bw: sum(best, 'weight'), bv: sum(best, 'value'), g: greedy.map(name).join(', '), gw: sum(greedy, 'weight'), gv: sum(greedy, 'value') }));
    status.textContent = t(bi('Загрузку читают с правого нижнего угла: если число в клетке отличается от клетки сверху, товар этой строки взят, и мы переходим на строку выше и левее на его вес.', 'The load is read from the bottom right corner: if the number in a cell differs from the cell above, the good of this row was taken, and we move one row up and left by its weight.'));
    ctx.record({ kind: 'x.csintro.knapsack.picked', value: sum(best, 'value') } as never);
    ctx.complete();
  }

  function draw() {
    const src = sel ? knapsackSources(items, sel[0], sel[1]) : null;
    const isSrc = (i: number, w: number) => !!src && ((src.skip[0] === i && src.skip[1] === w) || (!!src.take && src.take[0] === i && src.take[1] === w));
    const head = h('tr', {}, h('th', { scope: 'col' }, t(bi('товары ↓, вес →', 'goods ↓, weight →'))), ...Array.from({ length: cap + 1 }, (_, w) => h('th', { scope: 'col' }, String(w))));
    const rows = Array.from({ length: items.length + 1 }, (_, i) => h('tr', {},
      h('th', { scope: 'row' }, i === 0 ? t(bi('ничего', 'nothing')) : t(fmt(bi('+ {n}', '+ {n}'), { n: name(i - 1) }))),
      ...Array.from({ length: cap + 1 }, (_, w) => {
        const k = i * (cap + 1) + w;
        const done = k < filled;
        const cls = `.m13-cell${done ? '' : '.is-empty'}${sel && sel[0] === i && sel[1] === w ? '.is-sel' : ''}${isSrc(i, w) ? '.is-src' : ''}${done && table[i][w].take ? '.is-take' : ''}`;
        return h('td', {}, h(`button${cls}`, { type: 'button', disabled: !done, 'aria-label': done ? t(fmt(bi('Клетка: первые {i} товаров, вес {w}, ценность {v}', 'Cell: first {i} goods, weight {w}, value {v}'), { i, w, v: table[i][w].value })) : t(bi('ещё не заполнена', 'not filled yet')), onclick: () => { sel = [i, w]; status.textContent = explain(i, w); draw(); } }, done ? String(table[i][w].value) : '·'));
      })));
    grid.replaceChildren(h('table.m13-table', {}, h('thead', {}, head), h('tbody', {}, ...rows)));
    (btnStep as HTMLButtonElement).disabled = filled >= total;
  }

  draw();
  intro();
  return { dispose: () => el.replaceChildren(), describe: () => `${status.textContent} ${pick.textContent}` };
}

export const knapsackWidget: WidgetReg = {
  id: 'csintro.knapsack',
  mount: (el, _props, ctx) => mountKnapsack(el, ctx),
};
