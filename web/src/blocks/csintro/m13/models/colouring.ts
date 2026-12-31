// csintro.colouring — «Проверка и поиск» (plan, module 13, lesson 13.4) and
// csintro.reduction — «Раскраска → формула» (the same lesson, the reduction).
//
// The colouring model is a scheme of twelve districts of Bregenz; a line
// joins two districts that share a border. In the mode «Проверить» the map
// comes coloured in three colours, and «Проверить раскраску» looks at every
// border once and names the clashes: 23 borders, one look each. In the mode
// «Найти» the map is blank, and the learner colours districts by clicking
// them (or their buttons): each click gives the next colour; clashes turn
// red at once. «Пусть ищет программа» runs a search that tries colours
// district by district and backs up on a clash, and reports how many tries
// it needed and how many colourings exist in all (3¹² = 531 441).
//
// The reduction model turns the colouring of a four-district map into a
// formula: a variable "A=к" is true when district A is red; for every
// district one clause says it has some colour and three say it has at most
// one; for every border three clauses say the two districts differ. The
// learner picks colours, and every clause shows whether it is true; the
// formula is true exactly when the colouring is proper.

import { h, s } from '../../../../core/dom';
import { bi, fmt, lang, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { clashes, clauseTrue, colouringFormula, findColouring, type Clause, type MapGraph } from './core';
import './m13.css';

const NAMES_RU = ['Пристань', 'Рынок', 'Собор', 'Мельница', 'Ратуша', 'Сады', 'Депо', 'Маяк', 'Верфь', 'Луга', 'Слобода', 'Холм'];
const NAMES_EN = ['Pier', 'Market', 'Cathedral', 'Mill', 'Town Hall', 'Gardens', 'Depot', 'Lighthouse', 'Shipyard', 'Meadows', 'Suburb', 'Hill'];

/** Twelve districts on a patch of a triangular lattice, 4 × 3: i along, j across. */
function lattice(): { g: MapGraph; xy: [number, number][]; proper: number[] } {
  const xy: [number, number][] = [], proper: number[] = [];
  const id = (i: number, j: number) => j * 4 + i;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { xy.push([16 + i * 24 + j * 12, 12 + j * 22]); proper.push(((i - j) % 3 + 3) % 3); }
  const borders: [number, number][] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    if (i < 3) borders.push([id(i, j), id(i + 1, j)]);
    if (j < 2) borders.push([id(i, j), id(i, j + 1)]);
    if (j < 2 && i > 0) borders.push([id(i, j), id(i - 1, j + 1)]);
  }
  return { g: { regions: NAMES_EN.slice(), borders }, xy, proper };
}

export const DISTRICTS = lattice();
/** The given colouring of the check mode: proper except district 5, which repeats a neighbour's colour. */
export const GIVEN = DISTRICTS.proper.map((c, v) => (v === 5 ? (c + 1) % 3 : c));

const COLOUR = [bi('красный', 'red'), bi('зелёный', 'green'), bi('синий', 'blue')];
const SHORT = [bi('к', 'r'), bi('з', 'g'), bi('с', 'b')];

export interface ColouringProps { mode?: 'check' | 'find' }

function mountColouring(el: HTMLElement, p: ColouringProps, ctx: WidgetCtx): Mounted {
  const { g, xy } = DISTRICTS;
  const names = () => (lang() === 'ru' ? NAMES_RU : NAMES_EN);
  let mode = p.mode ?? 'check';
  let col: number[] = [];
  let clicks = 0;
  let checked = false;

  const svg = s('svg', { viewBox: '0 0 128 64', class: 'm13-svg', role: 'img', 'aria-label': t(bi('Схема районов: линия соединяет районы с общей границей', 'A scheme of the districts: a line joins districts that share a border')) }) as SVGSVGElement;
  const status = h('p.m13-status', { role: 'status', 'aria-live': 'polite' });
  const regionBtns = h('div.m13-row', { role: 'group', 'aria-label': t(bi('Районы', 'Districts')) });
  const modeSel = h('select', { onchange: (e: Event) => { mode = (e.target as HTMLSelectElement).value as 'check' | 'find'; reset(); } },
    h('option', { value: 'check', ...(mode === 'check' ? { selected: true } : {}) }, t(bi('проверить готовую раскраску', 'check a given colouring'))),
    h('option', { value: 'find', ...(mode === 'find' ? { selected: true } : {}) }, t(bi('найти раскраску самому', 'find a colouring yourself')))) as HTMLSelectElement;
  const btnCheck = h('button.btn', { type: 'button', onclick: () => check() }, t(bi('Проверить раскраску', 'Check the colouring')));
  const btnSearch = h('button.btn.btn-ghost', { type: 'button', onclick: () => search() }, t(bi('Пусть ищет программа', 'Let the program search')));
  const btnClear = h('button.btn.btn-ghost', { type: 'button', onclick: () => reset() }, t(bi('Заново', 'Reset')));

  el.append(h('div.m13-w', {},
    h('div.m13-knobs', {}, h('label.m13-knob', {}, t(bi('Задание', 'Task')), modeSel)),
    h('div.m13-row', {}, btnCheck, btnSearch, btnClear),
    h('div.m13-map', {}, svg), regionBtns, status));

  function reset() {
    col = mode === 'check' ? [...GIVEN] : new Array(g.regions.length).fill(-1);
    clicks = 0;
    checked = false;
    status.textContent = mode === 'check'
      ? t(bi('Районы уже раскрашены в три цвета. Соседние районы должны быть разного цвета. Проверьте раскраску сначала глазами, а потом кнопкой «Проверить раскраску».', 'The districts are already coloured in three colours. Neighbouring districts must have different colours. Check the colouring first by eye and then with the button “Check the colouring”.'))
      : t(bi('Раскрасьте районы в три цвета так, чтобы соседние районы были разного цвета. Щелчок по району даёт ему следующий цвет, а граница между районами одного цвета сразу становится красной.', 'Colour the districts in three colours so that neighbouring districts have different colours. A click on a district gives it the next colour, and a border between districts of the same colour turns red at once.'));
    draw();
  }

  function check() {
    checked = true;
    const bad = clashes(g, col);
    const blank = col.filter((c) => c < 0).length;
    status.textContent = t(fmt(bi('Проверка посмотрела на каждую из {b} границ по одному разу. {r}', 'The check looked at each of the {b} borders once. {r}'), {
      b: g.borders.length,
      r: t(bad.length
        ? fmt(bi('Границ между районами одного цвета: {k}; например, районы «{x}» и «{y}» окрашены одинаково. Раскраска неправильная.', 'Borders between districts of the same colour: {k}; for example, {x} and {y} have the same colour. The colouring is wrong.'), { k: bad.length, x: names()[bad[0][0]], y: names()[bad[0][1]] })
        : blank ? fmt(bi('Соседних районов одного цвета нет, но районов без цвета осталось: {n}.', 'No neighbouring districts share a colour, but districts without a colour remain: {n}.'), { n: blank }) : bi('Соседних районов одного цвета нет, поэтому раскраска правильная.', 'No neighbouring districts share a colour, so the colouring is correct.')),
    }));
    ctx.record({ kind: 'x.csintro.colouring.checked', mode, clashes: bad.length } as never);
    if (mode === 'check') ctx.complete();
    draw();
  }

  function search() {
    const r = findColouring(g, 3);
    col = r.colours ?? col;
    checked = true;
    status.textContent = t(fmt(bi('Программа красила районы по порядку и отступала на шаг назад, когда соседние районы оказывались одного цвета. Попыток ей понадобилось: {n}. Всего способов раскрасить {m} районов в три цвета 3{e} = {all}, а проверка любого из них смотрит на каждую из {b} границ один раз.', 'The program coloured the districts in order and stepped back whenever neighbouring districts got the same colour. It needed {n} tries. In all there are 3{e} = {all} ways to colour {m} districts in three colours, and checking any of them looks at each of the {b} borders once.'),
      { n: r.tried, m: g.regions.length, e: String(g.regions.length).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]), all: (3 ** g.regions.length).toLocaleString(lang() === 'ru' ? 'ru-RU' : 'en-GB'), b: g.borders.length }));
    draw();
  }

  function paint(v: number) {
    if (mode === 'check') { status.textContent = t(bi('В режиме проверки раскраска уже дана; чтобы красить самому, выберите задание «найти раскраску самому».', 'In the check mode the colouring is given; to colour yourself, choose the task “find a colouring yourself”.')); return; }
    col[v] = (col[v] + 1) % 3;
    clicks++;
    checked = false;
    const bad = clashes(g, col);
    const done = col.every((c) => c >= 0) && !bad.length;
    status.textContent = done
      ? t(fmt(bi('Готово: все районы раскрашены так, что соседние районы различаются цветом, и щелчков понадобилось {c}. Поиск раскраски занял много времени, а проверка смотрит на каждую из {b} границ один раз.', 'Done: all districts are coloured so that neighbouring districts differ in colour, and it took {c} clicks. Finding the colouring took a long time, while the check looks at each of the {b} borders once.'), { c: clicks, b: g.borders.length }))
      : t(fmt(bi('Район «{n}» теперь {c}. Границ между районами одного цвета сейчас: {k}.', '{n} is now {c}. Borders between districts of the same colour now: {k}.'), { n: names()[v], c: t(COLOUR[col[v]]), k: bad.length }));
    if (done) { ctx.record({ kind: 'x.csintro.colouring.found', clicks } as never); ctx.complete(); }
    draw();
  }

  function draw() {
    const bad = new Set(clashes(g, col).map(([a, b]) => `${a}-${b}`));
    const kids: SVGElement[] = [];
    for (const [a, b] of g.borders) {
      const clash = bad.has(`${a}-${b}`);
      kids.push(s('line', { x1: String(xy[a][0]), y1: String(xy[a][1]), x2: String(xy[b][0]), y2: String(xy[b][1]), class: `m13-border${clash ? ' is-clash' : ''}${checked && !clash ? ' is-ok' : ''}` }));
    }
    g.regions.forEach((_, v) => {
      const gEl = s('g', { class: `m13-district c${col[v]}` },
        s('circle', { cx: String(xy[v][0]), cy: String(xy[v][1]), r: '7' }),
        s('text', { x: String(xy[v][0]), y: String(xy[v][1] + 1.5), 'text-anchor': 'middle', class: 'm13-t m13-tiny' }, names()[v]));
      gEl.addEventListener('click', () => paint(v));
      kids.push(gEl);
    });
    svg.replaceChildren(...kids);
    regionBtns.replaceChildren(...g.regions.map((_, v) => h('button.btn.btn-ghost.m13-small', { type: 'button', onclick: () => paint(v) }, `${names()[v]}: ${col[v] >= 0 ? t(COLOUR[col[v]]) : t(bi('без цвета', 'no colour'))}`)));
    (btnSearch as HTMLButtonElement).hidden = mode !== 'find';
  }

  reset();
  return { dispose: () => el.replaceChildren(), describe: () => status.textContent ?? '' };
}

export const colouringWidget: WidgetReg = {
  id: 'csintro.colouring',
  mount: (el, props, ctx) => mountColouring(el, (props ?? {}) as ColouringProps, ctx),
};

// ── reduction ──

export const SMALL_MAP: MapGraph = { regions: ['A', 'B', 'C', 'D'], borders: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]] };

function litText(l: { v: number; c: number; neg: boolean }): string {
  const x = `${SMALL_MAP.regions[l.v]}=${t(SHORT[l.c])}`;
  return l.neg ? `¬(${x})` : x;
}

export function clauseText(cl: Clause): string { return cl.lits.map(litText).join(' ∨ '); }

function mountReduction(el: HTMLElement, ctx: WidgetCtx): Mounted {
  const formula = colouringFormula(SMALL_MAP, 3);
  const col = [-1, -1, -1, -1];
  const svg = s('svg', { viewBox: '0 0 80 50', class: 'm13-svg m13-svg-small', role: 'img', 'aria-label': t(bi('Карта из четырёх районов', 'A map of four districts')) }) as SVGSVGElement;
  const xy: [number, number][] = [[14, 25], [40, 8], [40, 42], [66, 25]];
  const sels = h('div.m13-knobs');
  const list = h('ol.m13-clauses');
  const status = h('p.m13-status', { role: 'status', 'aria-live': 'polite' });

  el.append(h('div.m13-w', {},
    h('div.m13-two', {}, h('div.m13-map', {}, svg), h('div', {}, sels, h('p.m13-legend', {}, t(bi('Запись «A=к» обозначает переменную, которая истинна, когда район A красный; знак ¬ значит «не», а знак ∨ значит «или». Формула состоит из всех условий, соединённых «и».', 'The notation “A=r” stands for a variable that is true when district A is red; the sign ¬ means “not”, and the sign ∨ means “or”. The formula consists of all the clauses joined by “and”.'))))),
    status, list));

  function draw() {
    const kids: SVGElement[] = [];
    const bad = new Set(clashes(SMALL_MAP, col).map(([a, b]) => `${a}-${b}`));
    for (const [a, b] of SMALL_MAP.borders) kids.push(s('line', { x1: String(xy[a][0]), y1: String(xy[a][1]), x2: String(xy[b][0]), y2: String(xy[b][1]), class: `m13-border${bad.has(`${a}-${b}`) ? ' is-clash' : ''}` }));
    SMALL_MAP.regions.forEach((r, v) => kids.push(s('g', { class: `m13-district c${col[v]}` }, s('circle', { cx: String(xy[v][0]), cy: String(xy[v][1]), r: '6' }), s('text', { x: String(xy[v][0]), y: String(xy[v][1] + 1.8), 'text-anchor': 'middle', class: 'm13-t' }, r))));
    svg.replaceChildren(...kids);
    const truth = formula.map((cl) => clauseTrue(cl, col));
    const groups: [Clause['kind'], ReturnType<typeof bi>][] = [
      ['some', bi('у каждого района есть цвет', 'every district has a colour')],
      ['one', bi('у района не больше одного цвета', 'a district has at most one colour')],
      ['edge', bi('соседние районы окрашены в разные цвета', 'neighbouring districts have different colours')],
    ];
    list.replaceChildren(...groups.map(([kind, label]) => h('li', {}, h('b', {}, t(label)), h('ul', {}, ...formula.map((cl, k) => [cl, k] as const).filter(([cl]) => cl.kind === kind).map(([cl, k]) => h(`li.${truth[k] ? 'is-true' : 'is-false'}`, {}, `${clauseText(cl)}  ${truth[k] ? '✓' : '✗'}`))))));
    const ok = truth.filter(Boolean).length;
    status.textContent = t(fmt(bi('Истинно условий: {k} из {n}. {r}', 'True clauses: {k} of {n}. {r}'), { k: ok, n: formula.length, r: t(ok === formula.length ? bi('Формула истинна, и раскраска правильная: по построению формулы одно означает другое.', 'The formula is true, and the colouring is correct: by the way the formula is built, each means the other.') : bi('Формула ложна, потому что хотя бы одно условие нарушено.', 'The formula is false, because at least one clause is broken.')) }));
    if (ok === formula.length) { ctx.record({ kind: 'x.csintro.reduction.satisfied' } as never); ctx.complete(); }
  }

  sels.replaceChildren(...SMALL_MAP.regions.map((r, v) => h('label.m13-knob', {}, t(fmt(bi('Район {r}', 'District {r}'), { r })),
    h('select', { onchange: (e: Event) => { col[v] = Number((e.target as HTMLSelectElement).value); draw(); } },
      h('option', { value: '-1', selected: true }, t(bi('без цвета', 'no colour'))), ...COLOUR.map((c, i) => h('option', { value: String(i) }, t(c)))))));
  draw();
  return { dispose: () => el.replaceChildren(), describe: () => status.textContent ?? '' };
}

export const reductionWidget: WidgetReg = {
  id: 'csintro.reduction',
  mount: (el, _props, ctx) => mountReduction(el, ctx),
};
