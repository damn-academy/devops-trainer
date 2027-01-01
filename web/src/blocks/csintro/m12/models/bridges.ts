// csintro.bridges — «Мосты Кёнигсберга» (plan, module 12, lesson 12.1,
// history). Our own scheme of the four land areas and seven bridges that
// Euler wrote about in 1736 (not his figure): the island A, the banks B and
// C, the eastern land D, bridges a–g as Euler named them. The learner picks
// a land to start on and crosses bridges one by one, by clicking a bridge on
// the scheme or its button; a used bridge turns yellow and cannot be crossed
// again. Each land shows how many bridges touch it. When no unused bridge
// leaves the current land, the walk ends and the model says why. The switch
// «Построить восьмой мост» adds a bridge between B and C: then only two lands
// have an odd number of bridges, and a walk from one of them succeeds.

import { h, s } from '../../../../core/dom';
import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import './m12.css';

type Land = 'A' | 'B' | 'C' | 'D';
interface Bridge { id: string; a: Land; b: Land; path: string; lx: number; ly: number }

export const BRIDGES: Bridge[] = [
  { id: 'a', a: 'A', b: 'B', path: 'M150 88 L150 55', lx: 138, ly: 75 },
  { id: 'b', a: 'A', b: 'B', path: 'M210 88 L210 55', lx: 222, ly: 75 },
  { id: 'c', a: 'A', b: 'C', path: 'M150 152 L150 185', lx: 138, ly: 168 },
  { id: 'd', a: 'A', b: 'C', path: 'M210 152 L210 185', lx: 222, ly: 168 },
  { id: 'e', a: 'A', b: 'D', path: 'M250 120 L320 120', lx: 285, ly: 112 },
  { id: 'f', a: 'B', b: 'D', path: 'M330 45 L355 90', lx: 355, ly: 62 },
  { id: 'g', a: 'C', b: 'D', path: 'M330 195 L355 150', lx: 355, ly: 182 },
];
const EXTRA: Bridge = { id: 'h', a: 'B', b: 'C', path: 'M60 50 L60 190', lx: 48, ly: 120 };

/** Lands with an odd number of bridges (also used by the test). */
export function oddLands(bridges: { a: Land; b: Land }[]): Land[] {
  const d: Record<Land, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const b of bridges) { d[b.a]++; d[b.b]++; }
  return (Object.keys(d) as Land[]).filter((l) => d[l] % 2 === 1);
}

const NAME: Record<Land, ReturnType<typeof bi>> = {
  A: bi('остров A', 'the island A'),
  B: bi('северный берег B', 'the north bank B'),
  C: bi('южный берег C', 'the south bank C'),
  D: bi('восточная земля D', 'the eastern land D'),
};

function mountBridges(el: HTMLElement, ctx: WidgetCtx): Mounted {
  let extra = false;
  let at: Land | null = null;
  let used: string[] = [];
  let tries = 0;
  // Whether a part's number of bridges is even or odd is Euler's whole secret: it is shown only after the first walk ends.
  let revealed = false;

  const svg = s('svg', { class: 'm12-svg', viewBox: '0 0 420 240', role: 'img', 'aria-label': t(bi('Схема четырёх частей города и мостов между ними', 'A scheme of the four parts of the city and the bridges between them')) }) as SVGSVGElement;
  const status = h('p.m12-status', { role: 'status', 'aria-live': 'polite' });
  const route = h('p.m12-count');
  const startBtns = h('div.m12-bridge-btns', { role: 'group', 'aria-label': t(bi('С какой части города начать', 'Which part of the city to start from')) });
  const bridgeBtns = h('div.m12-bridge-btns', { role: 'group', 'aria-label': t(bi('Мосты', 'Bridges')) });
  const extraBox = h('input', { type: 'checkbox', onchange: (e: Event) => { extra = (e.target as HTMLInputElement).checked; reset(); } }) as HTMLInputElement;
  el.append(h('div.m12-w', {},
    // The counter and the message stand right under the map, so a phone shows them together with the bridges.
    h('div.m12-map', {}, svg), route, status, startBtns, bridgeBtns,
    h('label.m12-extra', {}, extraBox, t(bi('Построить восьмой мост, между берегами B и C', 'Build an eighth bridge, between the banks B and C')))));

  const all = () => (extra ? [...BRIDGES, EXTRA] : BRIDGES);
  const degree = (l: Land) => all().filter((b) => b.a === l || b.b === l).length;

  function reset() {
    at = null;
    used = [];
    status.textContent = t(bi('Выберите, с какой части города начать прогулку.', 'Choose which part of the city to start the walk from.'));
    draw();
  }

  function begin(l: Land) {
    at = l;
    used = [];
    tries++;
    status.textContent = t(fmt(bi('Прогулка начинается, и сейчас вы стоите здесь: {l}. Переходите мосты по одному и помните, что каждый мост можно пройти только один раз.', 'The walk begins, and you are now here: {l}. Cross the bridges one by one, and remember that each bridge may be crossed only once.'), { l: t(NAME[l]) }));
    draw();
  }

  function cross(id: string) {
    const b = all().find((x) => x.id === id)!;
    if (!at) return void (status.textContent = t(bi('Сначала выберите, откуда начать.', 'First choose where to start.')));
    if (used.includes(id)) return void (status.textContent = t(fmt(bi('Мост {b} уже пройден.', 'Bridge {b} has already been crossed.'), { b: id })));
    if (b.a !== at && b.b !== at) return void (status.textContent = t(fmt(bi('Мост {b} не касается места, где вы стоите: {l}.', 'Bridge {b} does not touch the place where you stand: {l}.'), { b: id, l: t(NAME[at]) })));
    used.push(id);
    at = b.a === at ? b.b : b.a;
    const left = all().filter((x) => !used.includes(x.id) && (x.a === at || x.b === at));
    if (used.length === all().length) {
      status.textContent = t(fmt(bi('Все {n} {w} пройдены ровно по одному разу. Так получается, потому что нечётное число мостов только у двух частей города, и прогулка началась в одной из них.', 'All {n} bridges are crossed exactly once. This works because only two parts of the city have an odd number of bridges, and the walk began in one of them.'), { n: all().length, w: pluralRu(all().length, ['мост', 'моста', 'мостов']) }));
      revealed = true;
      ctx.record({ kind: 'x.csintro.bridges.walked', extra } as never);
      ctx.complete();
    } else if (!left.length) {
      revealed = true;
      status.textContent = t(fmt(bi('Прогулка зашла в тупик. Вы стоите здесь: {l}, все мосты отсюда уже пройдены, а число непройденных мостов равно {r}. Каждый раз, проходя через часть города, вы тратите два её моста, на вход и на выход, поэтому у части с нечётным числом мостов прогулка может только начаться или закончиться.', 'The walk has reached a dead end. You stand at {l}, all bridges from here are already crossed, and the number of bridges left uncrossed is {r}. Each time you pass through a part of the city you use two of its bridges, one in and one out, so a part with an odd number of bridges can only be where the walk starts or ends.'), { l: t(NAME[at]), r: all().length - used.length }));
      if (tries >= 2) { ctx.record({ kind: 'x.csintro.bridges.stuck', extra } as never); ctx.complete(); }
    } else {
      status.textContent = t(fmt(bi('Пройден мост {b}, теперь вы здесь: {l}.', 'Bridge {b} is crossed; now you are at {l}.'), { b: id, l: t(NAME[at]) }));
    }
    draw();
  }

  function draw() {
    const lands: [Land, string, number, number][] = [
      ['B', 'M20 10 H400 V45 H20 Z', 230, 32],
      ['C', 'M20 195 H400 V230 H20 Z', 230, 218],
      ['A', 'M110 88 H250 V152 H110 Z', 180, 125],
      ['D', 'M320 80 H400 V160 H320 Z', 362, 125],
    ];
    const kids: SVGElement[] = [s('rect', { x: '0', y: '0', width: '420', height: '240', class: 'm12-water' })];
    for (const [l, d, x, y] of lands) {
      kids.push(s('path', { d, class: 'm12-bridges-land' }));
      const deg = degree(l);
      const onIsland = l === 'A' || l === 'D';
      const name = `${l}${at === l ? ' ★' : ''}`;
      const count = t(fmt(bi('{n} {w}', '{n} {w}'), { n: deg, w: t(bi(pluralRu(deg, ['мост', 'моста', 'мостов']), deg === 1 ? 'bridge' : 'bridges')) }));
      const parity = t(deg % 2 ? bi('нечётно', 'odd') : bi('чётно', 'even'));
      const odd = revealed && deg % 2 ? ' m12-odd' : '';
      if (onIsland) {
        // The island and the eastern land are tall enough for three lines: the name, the count, and once revealed the parity.
        kids.push(s('text', { x: String(x), y: String(y - 14), class: 'm12-t m12-bold', 'text-anchor': 'middle' }, name));
        kids.push(s('text', { x: String(x), y: String(y + 3), class: 'm12-t m12-lab', 'text-anchor': 'middle' }, count));
        if (revealed) kids.push(s('text', { x: String(x), y: String(y + 19), class: `m12-t m12-lab${odd}`, 'text-anchor': 'middle' }, parity));
      } else {
        // A bank is a narrow strip: everything goes on one line.
        kids.push(s('text', { x: String(x), y: String(y + 5), class: `m12-t m12-lab${odd}`, 'text-anchor': 'middle' }, `${name}: ${revealed ? `${count}, ${parity}` : count}`));
      }
    }
    for (const b of all()) {
      const p = s('path', { d: b.path, class: `m12-bridge${used.includes(b.id) ? ' is-used' : ''}` });
      const hit = s('path', { d: b.path, class: 'm12-bridge-hit' });
      for (const x of [p, hit]) x.addEventListener('click', () => cross(b.id));
      kids.push(p, hit, s('text', { x: String(b.lx), y: String(b.ly), class: 'm12-t m12-bold', 'text-anchor': 'middle' }, b.id));
    }
    svg.replaceChildren(...kids);
    startBtns.replaceChildren(...(['A', 'B', 'C', 'D'] as Land[]).map((l) => h('button.btn.btn-ghost', { type: 'button', 'aria-pressed': at === l && !used.length ? 'true' : 'false', onclick: () => begin(l) }, t(fmt(bi('Начать: {l}', 'Start: {l}'), { l: t(NAME[l]) })))));
    bridgeBtns.replaceChildren(...all().map((b) => h('button.btn.btn-ghost', { type: 'button', 'aria-pressed': used.includes(b.id) ? 'true' : 'false', onclick: () => cross(b.id) }, t(fmt(bi('Мост {b}: {x} — {y}', 'Bridge {b}: {x} — {y}'), { b: b.id, x: b.a, y: b.b })))));
    route.textContent = t(fmt(bi('Пройдено мостов: {n} из {m}. Путь: {p}', 'Bridges crossed: {n} of {m}. Route: {p}'), { n: used.length, m: all().length, p: used.join(' → ') || '—' }));
  }

  reset();
  return { dispose: () => el.replaceChildren(), describe: () => `${route.textContent ?? ''} ${status.textContent ?? ''}` };
}

export const bridgesWidget: WidgetReg = {
  id: 'csintro.bridges',
  mount: (el, _props, ctx) => mountBridges(el, ctx),
};
