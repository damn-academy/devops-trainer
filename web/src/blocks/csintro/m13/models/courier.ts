// csintro.courier — «Маршрут курьера» (plan, module 13, lesson 13.3). The
// North Pier depot (address 0) and addresses on a city map; one map unit is
// 100 m. The learner adds and removes addresses (click on the map in the
// mode «Адреса», or the buttons for the keyboard) and lays a route by hand
// (click the addresses in order in the mode «Маршрут», or their buttons).
// «Перебрать все маршруты» tries all (n − 1)!/2 closed routes when n ≤ 9 and
// reports the count and the time it took; for more addresses it does not
// run but estimates the time from the measured speed on the first nine
// addresses. «Ближайший сосед» builds a route by always driving to the
// nearest unvisited address; «Распутать» applies 2-opt moves one at a time
// or to the end; crossing legs are drawn red, because a route that crosses
// itself can always be shortened by reversing the piece between the
// crossing legs (2-opt).

import { h, s } from '../../../../core/dom';
import { bi, fmt, lang, t } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { applyTwoOpt, bruteForce, crossings, nearestNeighbour, routeCount, tourLength, twoOptMove, type Pt } from './core';
import './m13.css';

export const COURIER_START: Pt[] = [[50, 34], [85, 22], [51, 56], [94, 53], [89, 39], [9, 35], [37, 47], [12, 16], [20, 29]];
const MAX = 13;
const W = 100, H = 64;

export interface CourierProps { points?: Pt[] }

const km = (len: number) => {
  const v = len / 10;
  return lang() === 'ru' ? `${v.toFixed(1).replace('.', ',')} км` : `${v.toFixed(1)} km`;
};
const big = (n: number) => (lang() === 'ru' ? n.toLocaleString('ru-RU') : n.toLocaleString('en-GB'));

/** A duration in words: seconds, minutes, hours, days or years. */
export function duration(ms: number): ReturnType<typeof bi> {
  const sec = ms / 1000;
  const r = (x: number) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
  const n = (x: number) => (lang() === 'ru' ? String(r(x)).replace('.', ',') : String(r(x)));
  if (sec < 1) return bi(`${Math.max(1, Math.round(ms))} мс`, `${Math.max(1, Math.round(ms))} ms`);
  if (sec < 120) return bi(`${n(sec)} с`, `${n(sec)} s`);
  if (sec < 7200) return bi(`${n(sec / 60)} мин`, `${n(sec / 60)} min`);
  if (sec < 172800) return bi(`${n(sec / 3600)} ч`, `${n(sec / 3600)} h`);
  if (sec < 3.15e7 * 2) return bi(`${n(sec / 86400)} сут`, `${n(sec / 86400)} days`);
  return bi(`${n(sec / 3.156e7)} лет`, `${n(sec / 3.156e7)} years`);
}

function mountCourier(el: HTMLElement, p: CourierProps, ctx: WidgetCtx): Mounted {
  let pts: Pt[] = (p.points ?? COURIER_START).map((x) => [...x] as Pt);
  let mode: 'add' | 'route' = 'route';
  let manual: number[] = [];
  let shown: number[] | null = null;
  let shownWhat = '';
  let rate: number | null = null; // routes per ms, measured on nine addresses
  const lens: Record<string, number | null> = { manual: null, brute: null, nn: null, opt: null };

  const svg = s('svg', { viewBox: `-4 -4 ${W + 8} ${H + 8}`, class: 'm13-svg', role: 'img', 'aria-label': t(bi('Карта адресов курьера', 'The map of the courier’s addresses')) }) as SVGSVGElement;
  const status = h('p.m13-status', { role: 'status', 'aria-live': 'polite' });
  const table = h('div.m13-lens');
  const modeSel = h('select', { onchange: (e: Event) => { mode = (e.target as HTMLSelectElement).value as 'add' | 'route'; hint(); } },
    h('option', { value: 'route', selected: true }, t(bi('прокладывать маршрут', 'lay a route'))),
    h('option', { value: 'add' }, t(bi('ставить и убирать адреса', 'put and remove addresses')))) as HTMLSelectElement;
  const btn = (label: ReturnType<typeof bi>, f: () => void, ghost = true) => h(`button.btn${ghost ? '.btn-ghost' : ''}`, { type: 'button', onclick: f }, t(label));
  const btnBrute = btn(bi('Перебрать все маршруты', 'Try every route'), () => brute(), false);
  const visitBtns = h('div.m13-row', { role: 'group', 'aria-label': t(bi('Поехать на адрес', 'Drive to an address')) });

  el.append(h('div.m13-w', {},
    h('div.m13-knobs', {}, h('label.m13-knob', {}, t(bi('Щелчок по карте', 'A click on the map')), modeSel)),
    h('div.m13-row', {}, btnBrute, btn(bi('Ближайший сосед', 'Nearest neighbour'), () => nn()), btn(bi('Распутать: один шаг', 'Untangle: one step'), () => untangle(false)), btn(bi('Распутать до конца', 'Untangle to the end'), () => untangle(true))),
    h('div.m13-map', {}, svg),
    visitBtns,
    h('div.m13-row', {}, btn(bi('Добавить адрес', 'Add an address'), () => addAt(null)), btn(bi('Убрать последний адрес', 'Remove the last address'), () => removeAt(pts.length - 1)), btn(bi('Начать маршрут заново', 'Start the route over'), () => { manual = []; lens.manual = null; shown = null; draw(); hint(); })),
    table, status));

  const changed = () => { manual = []; shown = null; for (const k of Object.keys(lens)) lens[k] = null; draw(); };

  function hint() {
    status.textContent = mode === 'route'
      ? t(bi('Маршрут начинается на складе, адресе 0. Щёлкайте по адресам в том порядке, в каком курьер их объедет; после последнего он вернётся на склад.', 'The route starts at the depot, address 0. Click the addresses in the order the courier will visit them; after the last one he returns to the depot.'))
      : t(fmt(bi('Щелчок по пустому месту ставит адрес, щелчок по адресу убирает его. Адресов сейчас {n}, можно до {m}.', 'A click on an empty place puts an address, a click on an address removes it. There are {n} addresses now, up to {m} are allowed.'), { n: pts.length, m: MAX }));
  }

  function addAt(at: Pt | null) {
    if (pts.length >= MAX) { status.textContent = t(fmt(bi('В модели не больше {m} адресов.', 'The model holds at most {m} addresses.'), { m: MAX })); return; }
    let q = at;
    for (let k = 0; !q && k < 200; k++) {
      const c: Pt = [4 + Math.round(Math.random() * (W - 8)), 4 + Math.round(Math.random() * (H - 8))];
      if (pts.every((x) => Math.hypot(x[0] - c[0], x[1] - c[1]) > 9)) q = c;
    }
    if (!q) return;
    pts.push(q);
    changed();
    status.textContent = t(fmt(bi('Адресов теперь {n}, а разных замкнутых маршрутов через них {c}.', 'There are {n} addresses now, and {c} different closed routes through them.'), { n: pts.length, c: big(routeCount(pts.length)) }));
  }

  function removeAt(i: number) {
    if (i <= 0 || pts.length <= 3) { status.textContent = t(bi('Склад убрать нельзя, и адресов должно остаться хотя бы три.', 'The depot cannot be removed, and at least three addresses must remain.')); return; }
    pts.splice(i, 1);
    changed();
    status.textContent = t(fmt(bi('Адресов теперь {n}, а разных замкнутых маршрутов через них {c}.', 'There are {n} addresses now, and {c} different closed routes through them.'), { n: pts.length, c: big(routeCount(pts.length)) }));
  }

  function visit(i: number) {
    if (!manual.length) manual = [0];
    if (manual.includes(i)) { status.textContent = t(fmt(bi('Адрес {i} уже в маршруте.', 'Address {i} is already on the route.'), { i })); return; }
    manual.push(i);
    shown = null;
    if (manual.length === pts.length) {
      lens.manual = tourLength(pts, manual);
      const k = crossings(pts, manual).length;
      status.textContent = t(fmt(bi('Ваш маршрут готов, его длина {l}. {x}', 'Your route is ready, and its length is {l}. {x}'), { l: km(lens.manual), x: t(k ? fmt(bi('Пересечений в маршруте: {k}, а маршрут с пересечением всегда можно сократить.', 'Crossings on the route: {k}, and a route with a crossing can always be shortened.'), { k }) : bi('Пересечений в маршруте нет.', 'The route has no crossings.')) }));
      ctx.record({ kind: 'x.csintro.courier.manual', n: pts.length, length: lens.manual } as never);
    } else status.textContent = t(fmt(bi('В маршрут вошло адресов: {k} из {n}.', '{k} of {n} addresses are on the route.'), { k: manual.length, n: pts.length }));
    draw();
  }

  function measureRate(): number {
    const sample = pts.length >= 9 ? pts.slice(0, 9) : [...pts, ...COURIER_START.slice(pts.length, 9)];
    const t0 = performance.now();
    const r = bruteForce(sample);
    return r.tried / Math.max(0.5, performance.now() - t0);
  }

  function brute() {
    const n = pts.length, count = routeCount(n);
    if (n > 9) {
      rate ??= measureRate();
      status.textContent = t(fmt(bi('Через {n} адресов проходит {c} разных маршрутов. На этом устройстве перебор успевает около {r} маршрутов в секунду, поэтому полный перебор занял бы примерно {d}. Модель запускает перебор только до девяти адресов.', '{c} different routes pass through {n} addresses. On this device the search manages about {r} routes a second, so a full search would take about {d}. The model runs the search only up to nine addresses.'),
        { n, c: big(count), r: big(Math.round(rate * 1000)), d: t(duration(count / rate)) }));
      ctx.record({ kind: 'x.csintro.courier.estimate', n } as never);
      ctx.complete();
      return;
    }
    const t0 = performance.now();
    const r = bruteForce(pts);
    const ms = performance.now() - t0;
    if (n === 9) rate = r.tried / Math.max(0.5, ms);
    lens.brute = r.length;
    shown = r.order;
    shownWhat = 'brute';
    status.textContent = t(fmt(bi('Перебор проверил все {c} маршрутов за {d} и нашёл кратчайший маршрут длиной {l}.', 'The search checked all {c} routes in {d} and found the shortest route, {l} long.'), { c: big(r.tried), d: t(duration(ms)), l: km(r.length) }));
    ctx.record({ kind: 'x.csintro.courier.brute', n, tried: r.tried } as never);
    draw();
  }

  function nn() {
    shown = nearestNeighbour(pts, 0);
    shownWhat = 'nn';
    lens.nn = tourLength(pts, shown);
    const k = crossings(pts, shown).length;
    status.textContent = t(fmt(bi('Алгоритм ближайшего соседа всегда выбирает ближайший ещё не посещённый адрес и построил маршрут длиной {l}. Пересечений в маршруте: {k}.', 'Nearest neighbour always picks the nearest address not yet visited, and it built a route {l} long. Crossings on the route: {k}.'), { l: km(lens.nn), k }));
    draw();
  }

  function untangle(all: boolean) {
    let o = shown ?? (manual.length === pts.length ? manual : null);
    if (!o) { status.textContent = t(bi('Сначала постройте маршрут руками или кнопкой «Ближайший сосед».', 'First build a route by hand or with the Nearest neighbour button.')); return; }
    let moves = 0, gain = 0;
    for (let m = twoOptMove(pts, o); m; m = all ? twoOptMove(pts, o) : null) { o = applyTwoOpt(o, m.i, m.j); moves++; gain += m.gain; }
    shown = o;
    shownWhat = 'opt';
    lens.opt = tourLength(pts, o);
    status.textContent = moves
      ? t(fmt(bi('Выполнено шагов 2-opt: {m}. Каждый шаг заменяет два отрезка маршрута двумя другими и разворачивает кусок между ними; маршрут стал короче на {g} и теперь равен {l}.', '2-opt steps: {m}. Each step replaces two legs of the route with two others and reverses the piece between them; the route became shorter by {g} and is now {l}.'), { m: moves, g: km(gain), l: km(lens.opt) }))
      : t(fmt(bi('Ни одна замена двух отрезков больше не сокращает маршрут, длина которого теперь {l}. Такой маршрут называют локальным оптимумом, и он не обязательно кратчайший.', 'No exchange of two legs shortens the route any more, and its length is now {l}. Such a route is called a local optimum, and it is not necessarily the shortest.'), { l: km(lens.opt) }));
    ctx.record({ kind: 'x.csintro.courier.untangle', moves } as never);
    draw();
  }

  function draw() {
    const route = shown ?? (manual.length ? manual : null);
    const kids: SVGElement[] = [s('rect', { x: '-4', y: '-4', width: String(W + 8), height: String(H + 8), class: 'm13-ground' })];
    if (route) {
      const closed = route.length === pts.length;
      const bad = new Set(closed ? crossings(pts, route).flatMap(([i, j]) => [i, j]) : []);
      for (let k = 0; k < route.length - (closed ? 0 : 1); k++) {
        const a = pts[route[k]], b = pts[route[(k + 1) % route.length]];
        kids.push(s('line', { x1: String(a[0]), y1: String(a[1]), x2: String(b[0]), y2: String(b[1]), class: `m13-leg${bad.has(k) ? ' is-cross' : ''}${shown ? ` is-${shownWhat}` : ''}` }));
      }
    }
    pts.forEach((q, i) => {
      const inRoute = route?.includes(i);
      const g = s('g', { class: `m13-addr${i === 0 ? ' is-depot' : ''}${inRoute ? ' is-on' : ''}` },
        i === 0 ? s('rect', { x: String(q[0] - 3), y: String(q[1] - 3), width: '6', height: '6' }) : s('circle', { cx: String(q[0]), cy: String(q[1]), r: '2.6' }),
        s('text', { x: String(q[0]), y: String(q[1] - 4), 'text-anchor': 'middle', class: 'm13-t' }, String(i)));
      g.addEventListener('click', (e) => { e.stopPropagation(); if (mode === 'add') removeAt(i); else visit(i); });
      kids.push(g);
    });
    svg.replaceChildren(...kids);
    visitBtns.replaceChildren(...pts.map((_, i) => i).filter((i) => i > 0).map((i) => h('button.btn.btn-ghost.m13-small', { type: 'button', disabled: manual.includes(i), onclick: () => visit(i) }, t(fmt(bi('Поехать на {i}', 'Drive to {i}'), { i })))));
    (btnBrute as HTMLButtonElement).textContent = t(pts.length > 9 ? bi('Оценить время перебора', 'Estimate the search time') : bi('Перебрать все маршруты', 'Try every route'));
    const row = (label: ReturnType<typeof bi>, v: number | null) => h('tr', {}, h('th', { scope: 'row' }, t(label)), h('td', {}, v == null ? '—' : km(v)));
    table.replaceChildren(h('table.m13-table.m13-small-table', {}, h('tbody', {},
      h('tr', {}, h('th', { scope: 'row' }, t(bi('Адресов', 'Addresses'))), h('td', {}, t(fmt(bi('{n}, маршрутов {c}', '{n}, routes {c}'), { n: pts.length, c: big(routeCount(pts.length)) })))),
      row(bi('Ваш маршрут', 'Your route'), lens.manual),
      row(bi('Кратчайший маршрут перебором', 'The shortest route by brute force'), lens.brute),
      row(bi('Ближайший сосед', 'Nearest neighbour'), lens.nn),
      row(bi('После распутывания', 'After untangling'), lens.opt))));
  }

  svg.addEventListener('click', (e) => {
    if (mode !== 'add') return;
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * (W + 8) - 4;
    const y = ((e.clientY - r.top) / r.height) * (H + 8) - 4;
    addAt([Math.round(Math.max(2, Math.min(W - 2, x))), Math.round(Math.max(2, Math.min(H - 2, y)))]);
  });

  draw();
  hint();
  return { dispose: () => el.replaceChildren(), describe: () => `${table.textContent} ${status.textContent}` };
}

export const courierWidget: WidgetReg = {
  id: 'csintro.courier',
  mount: (el, props, ctx) => mountCourier(el, (props ?? {}) as CourierProps, ctx),
};
