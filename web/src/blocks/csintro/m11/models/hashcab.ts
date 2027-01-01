// csintro.hashcab — «Хеш-шкаф» (plan, module 11, lesson 11.3). A cabinet of
// numbered drawers (slots). Each article code goes through the chosen hash
// function, which names its drawer; codes that land in the same drawer form
// a chain. Knobs: the number of drawers, the hash function (a good
// polynomial one, the first letter only, a constant — the «сломай»: every
// code lands in drawer 0, and a lookup turns into a walk along one long
// chain) and, as the plus part, automatic growth: when there are more codes
// than drawers, the cabinet doubles and re-sorts every code. A lookup lights
// its drawer and every code it was compared with; the counters show the
// fullness (codes per drawer), the longest chain and the average number of
// comparisons in a successful lookup. Pure logic: hash-core.ts.

import { h } from '../../../../core/dom';
import { bi, fmt, lang, pluralRu, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { articleCodes, avgProbes, find, hashOf, loadFactor, makeTable, put, type HashFn, type Table } from './hash-core';
import './m11.css';

const CODES = articleCodes(200);

const T = {
  slots: bi('Сколько ящиков в шкафу', 'How many drawers the cabinet has'),
  fn: bi('Хеш-функция', 'Hash function'),
  good: bi('хорошая: все символы артикула', 'good: every character of the code'),
  first: bi('только первая буква', 'the first letter only'),
  konst: bi('сломанная: всегда ящик 0', 'broken: always drawer 0'),
  grow: bi('Расширять шкаф, когда артикулов больше, чем ящиков', 'Expand the cabinet when there are more codes than drawers'),
  put1: bi('Положить следующий артикул', 'Put the next code in'),
  put10: bi('Положить ещё 10', 'Put 10 more in'),
  reset: bi('Очистить шкаф', 'Empty the cabinet'),
  search: bi('Артикул для поиска', 'Code to look up'),
  find: bi('Найти', 'Look up'),
  drawer: bi('ящик {i}', 'drawer {i}'),
  counts: bi('Артикулов: {n}. Ящиков: {s}. Заполнение: {a} артикула на ящик. Самая длинная цепочка: {l}. Поиск в среднем сравнивает {p} артикула.', 'Codes: {n}. Drawers: {s}. Fullness: {a} codes per drawer. Longest chain: {l}. A lookup compares {p} codes on average.'),
  start: bi('Положите несколько артикулов и посмотрите, в какие ящики они попадают. Потом найдите один из них: поиск открывает только тот ящик, который назвала хеш-функция.', 'Put a few codes in and watch which drawers they land in. Then look one of them up: the lookup opens only the drawer the hash function names.'),
  placed: bi('Хеш-функция превратила артикул {k} в номер {i}, и артикул лёг в конец цепочки ящика {i}.', 'The hash function turned code {k} into number {i}, and it went to the end of the chain in drawer {i}.'),
  placedHit: bi('Хеш-функция превратила артикул {k} в номер {i}, но в ящике {i} уже лежат другие артикулы: это коллизия, и артикул встал в конец цепочки.', 'The hash function turned code {k} into number {i}, but drawer {i} already holds other codes: this is a collision, and the code went to the end of the chain.'),
  grew: bi('Артикулов стало больше, чем ящиков, поэтому шкаф удвоился до {s} ящиков, и каждый артикул заново прошёл через хеш-функцию: с другим числом ящиков номера меняются.', 'There got to be more codes than drawers, so the cabinet doubled to {s} drawers, and every code went through the hash function again: with a different number of drawers the numbers change.'),
  found: bi('Хеш-функция назвала ящик {i}. Поиск сравнил искомый артикул с {c} {cr} цепочки и нашёл его. Остальные ящики поиск не открывал.', 'The hash function named drawer {i}. The lookup compared the code with {c} {ce} of the chain and found it. The lookup did not open the other drawers.'),
  missing: bi('Хеш-функция назвала ящик {i}. Поиск сравнил искомый артикул со всеми {c} {cr} этой цепочки и не нашёл его: такого артикула в шкафу нет.', 'The hash function named drawer {i}. The lookup compared the code with all {c} {ce} of this chain and did not find it: there is no such code in the cabinet.'),
  missingEmpty: bi('Хеш-функция назвала ящик {i}, но этот ящик пуст. Поиску не с чем сравнивать искомый артикул, поэтому он сразу сообщает, что такого артикула в шкафу нет.', 'The hash function named drawer {i}, but this drawer is empty. The lookup has nothing to compare the code with, so it reports at once that there is no such code in the cabinet.'),
  full: bi('Все 200 артикулов уже в шкафу.', 'All 200 codes are already in the cabinet.'),
  legend: bi('Жёлтым отмечены артикулы, с которыми сравнивал поиск, зелёным отмечен найденный артикул, а пунктиром обведён артикул, положенный последним.', 'Yellow marks the codes the lookup compared with, green marks the one found, and a dashed border marks the one put in last.'),
};

const num = (x: number) => (lang() === 'ru' ? x.toFixed(2).replace('.', ',') : x.toFixed(2));

function mountHashCab(el: HTMLElement, ctx: WidgetCtx): Mounted {
  let size = 8;
  let fn: HashFn = 'good';
  let grow = false;
  let table: Table = makeTable(size, fn);
  let placed = 0;
  let last = '';
  let lookup: ReturnType<typeof find> | null = null;
  let looked = '';
  let lookups = 0;

  const status = h('p.m11-status', { role: 'status', 'aria-live': 'polite' }, t(T.start));
  const counts = h('p.m11-count');
  const meterBar = h('span');
  const meter = h('div.m11-meter', { 'aria-hidden': 'true' }, meterBar);
  const cab = h('div.m11-cab', { role: 'list', 'aria-label': t(bi('Ящики шкафа', 'The drawers of the cabinet')) });
  const sizeSel = h('select', { onchange: (e: Event) => { size = Number((e.target as HTMLSelectElement).value); rebuild(); } },
    ...[4, 8, 16].map((n) => h('option', { value: String(n), ...(n === size ? { selected: true } : {}) }, String(n)))) as HTMLSelectElement;
  const fnSel = h('select', { onchange: (e: Event) => { fn = (e.target as HTMLSelectElement).value as HashFn; rebuild(); } },
    h('option', { value: 'good' }, t(T.good)), h('option', { value: 'first' }, t(T.first)), h('option', { value: 'const' }, t(T.konst))) as HTMLSelectElement;
  const growBox = h('input', { type: 'checkbox', onchange: (e: Event) => { grow = (e.target as HTMLInputElement).checked; rebuild(); } }) as HTMLInputElement;
  const input = h('input', { type: 'text', value: CODES[0], size: 8, 'aria-label': t(T.search), onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') search(); } }) as HTMLInputElement;

  el.append(h('div.m11-w', {},
    h('div.m11-knobs', {},
      h('label.m11-knob', {}, t(T.slots), sizeSel),
      h('label.m11-knob', {}, t(T.fn), fnSel),
      h('label.m11-check', {}, growBox, t(T.grow))),
    h('div.m11-buttons', {},
      h('button.btn', { type: 'button', onclick: () => putMany(1) }, t(T.put1)),
      h('button.btn.btn-ghost', { type: 'button', onclick: () => putMany(10) }, t(T.put10)),
      h('button.btn.btn-ghost', { type: 'button', onclick: () => { placed = 0; rebuild(); } }, t(T.reset))),
    h('div.m11-knobs', {}, h('label.m11-knob', {}, t(T.search), input), h('button.btn.btn-ghost', { type: 'button', onclick: () => search() }, t(T.find))),
    counts, meter, cab, h('p.m11-legend', {}, t(T.legend)), status));

  /** Changing a knob rebuilds the cabinet with the same codes, so the effect of the knob is seen at once. */
  function rebuild() {
    table = makeTable(size, fn, grow ? 1 : 0);
    for (let i = 0; i < placed; i++) put(table, CODES[i]);
    lookup = null;
    last = placed ? CODES[placed - 1] : '';
    status.textContent = t(T.start);
    draw();
  }

  function putMany(k: number) {
    if (placed >= CODES.length) return void (status.textContent = t(T.full));
    let msg = '';
    for (let j = 0; j < k && placed < CODES.length; j++) {
      const key = CODES[placed++];
      const before = table.slots[hashOf(fn, key, table.slots.length)].length;
      const r = put(table, key);
      last = key;
      msg = r.grew ? t(fmt(T.grew, { s: table.slots.length })) : t(fmt(before ? T.placedHit : T.placed, { k: key, i: r.slot }));
    }
    lookup = null;
    input.value = CODES[Math.floor(placed / 2)];
    status.textContent = msg;
    draw();
  }

  function search() {
    const key = input.value.trim().toUpperCase();
    if (!key) return;
    looked = key;
    lookup = find(table, key);
    const c = lookup.compared.length;
    status.textContent = t(fmt(lookup.found ? T.found : c === 0 ? T.missingEmpty : T.missing, { i: lookup.slot, c, cr: pluralRu(c, ['артикулом', 'артикулами', 'артикулами']), ce: c === 1 ? 'code' : 'codes' }));
    lookups++;
    if (lookups >= 2 && placed >= 10) { ctx.record({ kind: 'x.csintro.hashcab.lookup', fn, comparisons: lookup.compared.length } as never); ctx.complete(); }
    draw();
  }

  function draw() {
    const a = loadFactor(table);
    const longest = Math.max(0, ...table.slots.map((c) => c.length));
    counts.textContent = t(fmt(T.counts, { n: table.count, s: table.slots.length, a: num(a), l: longest, p: num(avgProbes(table)) }));
    meterBar.style.width = `${Math.min(100, a * 50)}%`;
    meter.classList.toggle('is-over', a > 1);
    cab.replaceChildren(...table.slots.map((chain, i) => {
      const hit = lookup?.slot === i;
      return h(`div.m11-slot${hit ? '.is-hit' : ''}`, { role: 'listitem', 'aria-label': t(fmt(T.drawer, { i })) },
        h('span.m11-slot-no', {}, String(i)),
        ...chain.flatMap((k, j) => {
          const cls = hit && lookup!.found && k === looked ? '.is-found' : hit && lookup!.compared.includes(k) ? '.is-compared' : k === last ? '.is-new' : '';
          const chip = h(`span.m11-chip${cls}`, {}, k);
          return j ? [h('span.m11-chip-arrow', { 'aria-hidden': 'true' }, '→'), chip] : [chip];
        }));
    }));
  }

  draw();
  return {
    dispose: () => el.replaceChildren(),
    describe: () => `${counts.textContent ?? ''} ${status.textContent ?? ''}`,
  };
}

export const hashcabWidget: WidgetReg = {
  id: 'csintro.hashcab',
  mount: (el, _props, ctx) => mountHashCab(el, ctx),
};
