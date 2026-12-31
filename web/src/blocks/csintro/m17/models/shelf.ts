// csintro.shelf — «Склад и полки» (plan, module 17, lesson 17.4). A worker
// at a desk assembles an order from parts. Next to the desk hangs a small
// shelf; everything else lies in a warehouse in the next building. A part
// found on the shelf is at hand in a few seconds; a part that is not there
// costs a walk to the warehouse, after which it goes onto the shelf, and if
// the shelf is full, the part that has gone unused longest leaves it. The
// times are Norvig's approximate timings for a typical PC with one
// instruction stretched to one second: a cache 7 s, main memory 100 s, a
// disk seek 8 000 000 s, about 93 days. The knobs set the size of the shelf
// and the order in which parts are needed; the ask makes the learner
// predict the loop that is one part longer than the shelf.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

/** Seconds of one access when one instruction takes a second (Norvig: L2 7 ns, main memory 100 ns). */
export const SHELF_S = 7;
export const STORE_S = 100;

export const ORDERS: Record<string, string[]> = {
  repeat: ['A', 'B', 'A', 'A', 'C', 'A', 'B', 'A', 'C', 'A'],
  loop: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'],
  once: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
};

export interface ShelfState {
  order: string[];
  at: number;
  /** The shelf, the part used longest ago first. */
  shelf: string[];
  hit: boolean;
  out: string | null;
  hits: number;
  misses: number;
  seconds: number;
}

/** Hits, misses and time of an order with a shelf of `size` places that drops the part unused longest (also checked by the test). */
export function shelfRun(order: string[], size: number): { hits: number; misses: number; seconds: number; trace: { item: string; hit: boolean; shelf: string[]; out: string | null }[] } {
  let shelf: string[] = [];
  let hits = 0, misses = 0, seconds = 0;
  const trace: { item: string; hit: boolean; shelf: string[]; out: string | null }[] = [];
  for (const item of order) {
    let out: string | null = null;
    const hit = shelf.includes(item);
    if (hit) {
      hits++;
      seconds += SHELF_S;
      shelf = [...shelf.filter((x) => x !== item), item];
    } else {
      misses++;
      seconds += STORE_S;
      if (size > 0) {
        if (shelf.length >= size) out = shelf[0];
        shelf = [...shelf.slice(shelf.length >= size ? 1 : 0), item];
      }
    }
    trace.push({ item, hit, shelf: [...shelf], out });
  }
  return { hits, misses, seconds, trace };
}

const mins = (s: number) => (s < 120 ? fmt(bi('{s} с', '{s} s'), { s }) : fmt(bi('{m} мин {s} с', '{m} min {s} s'), { m: Math.floor(s / 60), s: s % 60 }));

export function shelfFrames(p: Params): Frame<ShelfState>[] {
  const order = ORDERS[String(p.order ?? 'repeat')] ?? ORDERS.repeat;
  const size = Number(p.size ?? 2);
  const r = shelfRun(order, size);
  const frames: Frame<ShelfState>[] = [];
  let hits = 0, misses = 0, seconds = 0;
  r.trace.forEach((x, i) => {
    if (x.hit) { hits++; seconds += SHELF_S; } else { misses++; seconds += STORE_S; }
    const st: ShelfState = { order, at: i, shelf: x.shelf, hit: x.hit, out: x.out, hits, misses, seconds };
    let caption;
    if (x.hit) caption = fmt(bi('Рабочему нужна деталь {d}, и она лежит на полке у стола: он берёт её за {s} секунд. Деталь, которую взяли сейчас, полка запоминает как самую свежую.', 'The worker needs part {d}, and it lies on the shelf by the desk: he takes it in {s} seconds. The shelf remembers the part taken now as the freshest one.'), { d: x.item, s: SHELF_S });
    else if (size === 0) caption = fmt(bi('Рабочему нужна деталь {d}. Полки нет, поэтому за каждой деталью приходится идти на склад в соседнем здании, и это стоит {s} секунд.', 'The worker needs part {d}. There is no shelf, so every part means a walk to the warehouse in the next building, which costs {s} seconds.'), { d: x.item, s: STORE_S });
    else if (x.out) caption = fmt(bi('Детали {d} на полке нет, поэтому рабочий идёт на склад и тратит {s} секунд. Полка заполнена, и место для {d} освобождает деталь {o}, которой дольше всех не пользовались.', 'Part {d} is not on the shelf, so the worker walks to the warehouse and spends {s} seconds. The shelf is full, and part {o}, unused for the longest time, makes room for {d}.'), { d: x.item, s: STORE_S, o: x.out });
    else caption = fmt(bi('Детали {d} на полке нет, поэтому рабочий идёт на склад в соседнем здании и тратит {s} секунд. Принесённую деталь он кладёт на полку, потому что она может понадобиться снова.', 'Part {d} is not on the shelf, so the worker walks to the warehouse in the next building and spends {s} seconds. He puts the part he brought on the shelf, because it may be needed again.'), { d: x.item, s: STORE_S });
    frames.push({ id: `r${i}`, focus: x.hit ? 'shelf' : 'store', state: st, caption });
  });
  const last = frames[frames.length - 1].state;
  frames.push({ id: 'end', focus: 'count', state: { ...last, at: order.length },
    caption: fmt(bi('Заказ собран: {h} деталей нашлись на полке и {m} пришлось нести со склада, на всё ушло {t}. Без полки заказ стоил бы {all}. Полка выигрывает, когда одни и те же детали нужны снова и снова.', 'The order is done: {h} parts were found on the shelf and {m} had to be carried from the warehouse, and it all took {t}. Without a shelf the order would have cost {all}. A shelf wins when the same parts are needed again and again.'), { h: last.hits, m: last.misses, t: t(mins(last.seconds)), all: t(mins(order.length * STORE_S)) }) });
  return frames;
}

const ITEM_W = 30;

export const shelfScene: Scene<ShelfState> = {
  id: 'csintro.shelf',
  title: bi('Склад и полки', 'The warehouse and the shelves'),
  summary: bi('Рабочий собирает заказ из деталей. Полка у стола вмещает несколько деталей, а всё остальное лежит на складе в соседнем здании, куда идти в четырнадцать раз дольше. Посмотрите, сколько времени полка экономит на разных заказах и когда она перестаёт помогать.', 'A worker assembles an order from parts. The shelf by the desk holds a few parts, and everything else lies in the warehouse in the next building, which takes fourteen times longer to reach. Watch how much time the shelf saves on different orders and when it stops helping.'),
  legend: [
    { cls: 'sw-ok', text: bi('деталь нашлась на полке', 'the part was on the shelf') },
    { cls: 'sw-warn', text: bi('за деталью пришлось идти на склад', 'the part had to be fetched from the warehouse') },
  ],
  knobs: [
    { id: 'size', label: bi('Сколько деталей вмещает полка у стола', 'How many parts the shelf by the desk holds'), kind: 'choice', default: '2', options: ['0', '1', '2', '3', '4'].map((k) => ({ id: k, label: k === '0' ? bi('полки нет', 'no shelf') : bi(k, k) })) },
    { id: 'order', label: bi('В каком порядке нужны детали', 'In which order the parts are needed'), kind: 'choice', default: 'repeat', options: [
      { id: 'repeat', label: bi('деталь A нужна снова и снова', 'part A is needed again and again') },
      { id: 'loop', label: bi('по кругу A, B, C, D', 'round A, B, C, D') },
      { id: 'once', label: bi('каждая деталь один раз', 'each part once') },
    ] },
  ],
  asks: [{
    id: 'loop3',
    prompt: bi('Детали нужны по кругу A, B, C, D, а полка вмещает три детали. Сколько раз рабочий найдёт деталь на полке за двенадцать деталей?', 'The parts are needed round A, B, C, D, and the shelf holds three parts. How many times will the worker find a part on the shelf in twelve parts?'),
    options: [{ id: 'zero', text: bi('Ни разу', 'Never') }, { id: 'six', text: bi('Шесть раз', 'Six times') }, { id: 'nine', text: bi('Девять раз', 'Nine times') }],
    trigger: (c, p) => (c.kind === 'param' && c.id === 'order' && c.value === 'loop' && String(p.size) === '3') || (c.kind === 'param' && c.id === 'size' && c.value === '3' && p.order === 'loop'),
    resolve: (frames) => {
      const h = (frames[frames.length - 1].state as ShelfState).hits;
      return h === 0 ? 'zero' : h === 6 ? 'six' : 'nine';
    },
    why: bi('Каждый раз нужна та деталь, которой дольше всех не пользовались, а её полка только что убрала, чтобы освободить место. Круг на одну деталь длиннее полки, и полка не помогает совсем; с полкой на четыре детали после первого круга все детали находятся на месте.', 'Each time the part needed is the one unused for the longest time, and the shelf has just removed it to make room. The round is one part longer than the shelf, and the shelf does not help at all; with a shelf of four parts every part is in place after the first round.'),
  }],
  cards: {
    desk: { title: bi('Рабочий за столом', 'The worker at the desk'), what: bi('Детали, которые рабочий держит в руках, доступны сразу. В компьютере так устроены регистры процессора: их мало, и процессор работает только с ними.', 'The parts the worker holds are available at once. In a computer these are the registers of the processor: there are few of them, and the processor works only with them.'), who: bi('Время доступа — меньше секунды, если команда длится секунду.', 'Access takes under a second if an instruction lasts a second.'), whoLabel: bi('Сколько стоит', 'What it costs') },
    shelf: { title: bi('Полка у стола', 'The shelf by the desk'), what: bi('Небольшой запас деталей, которые недавно были нужны. В компьютере это кеш: быстрая память рядом с процессором, которая хранит копии недавно прочитанных ячеек.', 'A small stock of parts that were needed recently. In a computer this is the cache: fast memory next to the processor that keeps copies of recently read cells.'), who: bi('Около 7 секунд в нашем масштабе: в таблице Норвига доступ к кешу второго уровня занимает 7 наносекунд.', 'About 7 seconds on our scale: in Norvig’s table an access to the second-level cache takes 7 nanoseconds.'), whoLabel: bi('Сколько стоит', 'What it costs') },
    store: { title: bi('Склад в соседнем здании', 'The warehouse in the next building'), what: bi('Здесь лежат все детали заказа. В компьютере это оперативная память: большая, но далёкая от процессора.', 'All the parts of the order lie here. In a computer this is main memory: large, but far from the processor.'), who: bi('Около 100 секунд в нашем масштабе: в таблице Норвига обращение к оперативной памяти занимает 100 наносекунд.', 'About 100 seconds on our scale: in Norvig’s table an access to main memory takes 100 nanoseconds.'), whoLabel: bi('Сколько стоит', 'What it costs') },
    count: { title: bi('Счётчики заказа', 'The counters of the order'), what: bi('Сколько деталей нашлось на полке, сколько пришлось нести со склада и сколько времени ушло на весь заказ.', 'How many parts were found on the shelf, how many had to be carried from the warehouse and how much time the whole order took.'), who: bi('Растут с каждой деталью.', 'They grow with each part.'), whoLabel: bi('Как меняются', 'How they change') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 300 }),
  run: (p) => shelfFrames(p),
  draw(g, f, v) {
    const s = f.state;
    const cur = s.at < s.order.length ? s.order[s.at] : null;
    // the order strip
    const ox = 14, oy = v.narrow ? 24 : 26;
    g.append(text(ox, oy - 8, t(bi('Заказ', 'Order')), 'dx-small dx-muted'));
    const step = v.narrow ? 29 : 34;
    s.order.forEach((d, i) => {
      const cls = i === s.at ? (s.hit ? 'box-ok' : 'box-warn') : i < s.at ? 'box-zombie' : 'box';
      g.append(rect(ox + i * step, oy, step - 4, 24, cls, 3), text(ox + i * step + (step - 4) / 2, oy + 17, d, 'dx-mono', 0, 'middle'));
    });
    // desk and shelf
    const dy = v.narrow ? 90 : 100;
    const desk = el('desk', shelfScene, '');
    desk.append(rect(14, dy, 150, 70, 'box-proc', 6), text(89, dy + 22, t(bi('Рабочий за столом', 'The worker at the desk')), 'dx-small', 0, 'middle'));
    if (cur) desk.append(rect(70, dy + 32, 38, 28, s.hit ? 'box-ok' : 'box-warn', 4), text(89, dy + 51, cur, 'dx-mono dx-big', 0, 'middle'));
    g.append(desk);
    const size = Number(v.p.size ?? 2);
    const sx = v.narrow ? 14 : 190, sy = v.narrow ? dy + 92 : dy;
    const shelf = el('shelf', shelfScene, '');
    shelf.append(text(sx, sy - 8, t(fmt(bi('Полка у стола: {n} места', 'The shelf by the desk: {n} places'), { n: size })), 'dx-small'));
    for (let i = 0; i < Math.max(size, 1); i++) {
      const item = s.shelf[i];
      const x = sx + i * (ITEM_W + 10);
      shelf.append(rect(x, sy + 4, ITEM_W, 34, size === 0 ? 'box-zombie' : item && item === cur && s.hit ? 'box-ok' : 'box', 3));
      if (item) shelf.append(text(x + ITEM_W / 2, sy + 27, item, 'dx-mono dx-big', 0, 'middle'));
    }
    if (s.out) shelf.append(text(sx, sy + 56, t(fmt(bi('убрана с полки: {o}', 'removed from the shelf: {o}'), { o: s.out })), 'dx-small dx-muted'));
    g.append(shelf);
    // the road and the warehouse
    const wx = v.narrow ? 14 : 640, wy = v.narrow ? sy + 84 : dy - 10;
    const store = el('store', shelfScene, '');
    store.append(rect(wx, wy, v.narrow ? 352 : 206, 90, cur && !s.hit ? 'box-warn' : 'box', 6), text(wx + 10, wy + 20, t(bi('Склад в соседнем здании', 'Warehouse in the next building')), 'dx-small'));
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach((d, i) => store.append(text(wx + 16 + i * 22, wy + 56, d, 'dx-mono dx-muted')));
    g.append(store);
    if (!v.narrow) g.append(line([400, dy + 30], [636, dy + 30], cur && !s.hit ? 'beam' : 'wire-dash'), text(518, dy + 22, t(bi('дорога: 100 секунд', 'the road: 100 seconds')), 'dx-small dx-muted', 0, 'middle'));
    // counters
    const cy = v.narrow ? 392 : 262;
    g.append(el('count', shelfScene, '', text(14, cy, t(fmt(bi('с полки: {h}   со склада: {m}   время: {t}', 'from the shelf: {h}   from the warehouse: {m}   time: {t}'), { h: s.hits, m: s.misses, t: t(mins(s.seconds)) })), 'dx-big')));
  },
  delta: (_a, _b, c) => (c.kind === 'param' ? bi('Заказ начался заново с пустой полкой, чтобы счётчики сравнивали только новое устройство.', 'The order started again with an empty shelf, so that the counters compare only the new arrangement.') : null),
  done: bi('Сравните три порядка деталей с полкой на две и на четыре детали. Полка выигрывает, когда одни и те же детали нужны снова, и почти бесполезна, когда каждая деталь нужна один раз.', 'Compare the three orders of parts with a shelf of two and of four parts. A shelf wins when the same parts are needed again and is almost useless when each part is needed once.'),
};
