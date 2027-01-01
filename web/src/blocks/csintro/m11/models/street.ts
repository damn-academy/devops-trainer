// csintro.street — «Память как улица» (plan, module 11, lesson 11.1). Memory
// is drawn as two streets of numbered lots. On the upper street the array
// lives in houses that stand one after another, so the address of the k-th
// house is the address of the first plus k. On the lower street the houses
// of the linked list stand on scattered lots, and each holds a note with the
// address of the next house. The learner inserts a new house X into place k
// of both: the array moves every house from place k on one lot to the right
// (the counter counts the moves), while the list walks to the house before
// place k along the notes and then rewrites two notes. The last frame
// compares the two ways of reading the k-th element as well.

import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m11.css';
import { el, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface StreetState {
  /** Houses of the array street by lot (index 0 is address 100); null is an empty lot. */
  arr: (string | null)[];
  arrHi: number[];
  moved: number;
  /** Houses of the list street: lot → value and the lot of the next house. */
  nodes: { lot: number; v: string; next: number | null }[];
  head: number;
  listHi: number[];
  /** Notes rewritten and houses visited along the notes. */
  notes: number;
  walked: number;
  phase: 'start' | 'arr' | 'list' | 'end';
}

const ITEMS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const LOTS = [3, 9, 1, 6, 11, 4, 0, 8];
const FREE_LOT = 10;
const ARR_BASE = 100, LIST_BASE = 200;

/** Counts of an insertion into place k of n elements (also used by the test). */
export function insertCost(n: number, k: number): { arrayMoves: number; listWalk: number; listNotes: number } {
  return { arrayMoves: n - k, listWalk: k, listNotes: k === 0 ? 1 : 2 };
}

const moves = (m: number) => ({ mr: pluralRu(m, ['переезд', 'переезда', 'переездов']), me: m === 1 ? 'move' : 'moves' });
const houses = (w: number) => ({ wr: pluralRu(w, ['дом', 'дома', 'домов']), we: w === 1 ? 'house' : 'houses' });

function initial(): StreetState {
  const nodes = ITEMS.map((v, i) => ({ lot: LOTS[i], v, next: i + 1 < ITEMS.length ? LOTS[i + 1] : null }));
  return { arr: [...ITEMS, null], arrHi: [], moved: 0, nodes, head: LOTS[0], listHi: [], notes: 0, walked: 0, phase: 'start' };
}

const copy = (s: StreetState): StreetState => ({ ...s, arr: [...s.arr], arrHi: [...s.arrHi], nodes: s.nodes.map((n) => ({ ...n })), listHi: [...s.listHi] });

export function streetRun(p: Params): Frame<StreetState>[] {
  const k = Number(p.at ?? 3);
  const n = ITEMS.length;
  let s = initial();
  const frames: Frame<StreetState>[] = [{ id: 'start', focus: 'array', state: copy(s),
    caption: fmt(bi('На верхней улице восемь товаров лежат в домах подряд, с адреса 100 по 107: это массив. На нижней улице те же товары разбросаны по участкам, и в каждом доме записка с адресом следующего: это связный список. Новый товар X нужно поставить на место {k}.', 'On the upper street eight products lie in houses one after another, from address 100 to 107: this is an array. On the lower street the same products are scattered over the lots, and each house holds a note with the address of the next: this is a linked list. The new product X has to go into place {k}.'), { k }) }];
  s = copy(s);
  s.phase = 'arr';
  s.arrHi = [k];
  frames.push({ id: 'address', focus: 'array', state: copy(s),
    caption: fmt(bi('Адрес дома на месте {k} массив вычисляет сразу: 100 + {k} = {a}. Ему не нужно проходить по улице, поэтому чтение любого элемента стоит одного шага.', 'The array computes the address of the house in place {k} at once: 100 + {k} = {a}. It does not need to walk along the street, so reading any element costs one step.'), { k, a: ARR_BASE + k }) });
  for (let i = n - 1; i >= k; i--) {
    s = copy(s);
    s.arr[i + 1] = s.arr[i];
    s.arr[i] = null;
    s.moved++;
    s.arrHi = [i + 1];
  }
  frames.push({ id: 'shift', focus: 'count', state: copy(s),
    caption: fmt(bi('Чтобы освободить дом {a}, массив переносит каждый товар с места {k} до конца на один дом вправо, начиная с последнего, и всего делает {m} {mr}. Дома стоят вплотную, и другого способа освободить место нет.', 'To free house {a}, the array moves every product from place {k} to the end one house to the right, starting from the last, {m} {me} in all. The houses stand side by side, and there is no other way to free a place.'), { a: ARR_BASE + k, k, m: s.moved, ...moves(s.moved) }) });
  s = copy(s);
  s.arr[k] = 'X';
  s.arrHi = [k];
  frames.push({ id: 'array-done', focus: 'array', state: copy(s),
    caption: fmt(bi('Товар X встал в дом {a}. Массиву понадобилось {m} {mr}, и чем ближе к началу место вставки, тем больше товаров переезжает.', 'Product X has taken house {a}. The array needed {m} {me}, and the closer the place of insertion is to the start, the more products move.'), { a: ARR_BASE + k, m: s.moved, ...moves(s.moved) }) });
  s = copy(s);
  s.phase = 'list';
  s.arrHi = [];
  let at = s.head;
  // The walk is shown one house per frame, so the learner can follow the notes from A onwards.
  for (let i = 0; i < k; i++) {
    if (i > 0) at = s.nodes.find((x) => x.lot === at)!.next!;
    s.walked = i + 1;
    s.listHi = [at];
    if (i < k - 1) {
      const nd = s.nodes.find((x) => x.lot === at)!;
      frames.push({ id: `walk-${i}`, focus: 'list', state: copy(s),
        caption: fmt(bi('Список стоит в доме {a} с товаром {v} и читает его записку: следующий дом стоит на участке {b}. Пройдено домов: {w}.', 'The list stands at house {a} with product {v} and reads its note: the next house stands on lot {b}. Houses visited: {w}.'), { a: LIST_BASE + at, v: nd.v, b: LIST_BASE + nd.next!, w: s.walked }) });
      s = copy(s);
    }
  }
  if (k === 0) s.listHi = [];
  frames.push({ id: 'walk', focus: 'list', state: copy(s),
    caption: k === 0
      ? bi('Новый товар встанет первым, поэтому идти по запискам не нужно, а достаточно узнать адрес первого дома.', 'The new product goes first, so there is no need to follow the notes: only the address of the first house is needed.')
      : fmt(bi('Связный список не может вычислить адрес дома на месте {k1}: он начинает с первого дома и идёт по запискам. Список прошёл {w} {wr} и теперь стоит у дома {a}, после которого встанет X.', 'The linked list cannot compute the address of the house in place {k1}: it starts at the first house and follows the notes. The list has visited {w} {we} and now stands at house {a}, after which X will go.'), { k1: k - 1, w: s.walked, ...houses(s.walked), a: LIST_BASE + at }) });
  s = copy(s);
  const prev = k === 0 ? null : s.nodes.find((x) => x.lot === at)!;
  const newNode = { lot: FREE_LOT, v: 'X', next: prev ? prev.next : s.head };
  s.nodes.push(newNode);
  s.notes = 1;
  s.listHi = [FREE_LOT];
  frames.push({ id: 'new-house', focus: 'list', state: copy(s),
    caption: fmt(bi('Новый дом X строится на любом свободном участке, здесь на {a}. В его записку пишется адрес дома, который раньше шёл следующим: {b}.', 'The new house X is built on any free lot, here on {a}. Its note gets the address of the house that used to come next: {b}.'), { a: LIST_BASE + FREE_LOT, b: newNode.next === null ? '—' : LIST_BASE + newNode.next }) });
  s = copy(s);
  if (prev) {
    s.nodes.find((x) => x.lot === prev.lot)!.next = FREE_LOT;
    s.notes = 2;
    s.listHi = [prev.lot, FREE_LOT];
  } else {
    s.head = FREE_LOT;
  }
  frames.push({ id: 'list-done', focus: 'list', state: copy(s),
    caption: prev
      ? fmt(bi('В доме {a} записку переписали: теперь она ведёт к X. Ни один товар не переехал, изменились только две записки.', 'In house {a} the note was rewritten: now it leads to X. Not a single product moved; only two notes changed.'), { a: LIST_BASE + prev.lot })
      : bi('Началом списка теперь считается дом X. Ни один товар не переехал, изменилась одна записка.', 'House X now counts as the start of the list. Not a single product moved; one note changed.') });
  s = copy(s);
  s.phase = 'end';
  s.listHi = [];
  const c = insertCost(n, k);
  frames.push({ id: 'end', focus: 'count', state: copy(s),
    caption: fmt(bi('Вставка на место {k} закончена: массив перевёз {m} {tr}, а список прошёл {w} {wr} и переписал {nt} {nr}. Зато прочитать товар на месте {k} массив может за один шаг, а списку снова придётся идти от начала. Какая из двух структур лучше, зависит от того, каких операций больше.', 'The insertion into place {k} is done: the array moved {m} {te}, while the list visited {w} {we} and rewrote {nt} {ne}. On the other hand, the array can read the product in place {k} in one step, while the list will again have to walk from the start. Which of the two structures is better depends on which operations are more frequent.'), { k, m: c.arrayMoves, w: Math.max(c.listWalk, 0), nt: c.listNotes, ...houses(Math.max(c.listWalk, 0)), tr: pluralRu(c.arrayMoves, ['товар', 'товара', 'товаров']), te: c.arrayMoves === 1 ? 'product' : 'products', nr: pluralRu(c.listNotes, ['записку', 'записки', 'записок']), ne: c.listNotes === 1 ? 'note' : 'notes' }) });
  return frames;
}

const DONE = bi('Попробуйте вставить товар в начало и перед последним: массиву дороже всего обходится вставка в начало, а списку дороже вставка перед последним, потому что до этого места нужно дойти по запискам.', 'Try inserting the product at the start and before the last one: for the array an insertion at the start is the most expensive, and for the list the insertion before the last one, because that place has to be reached along the notes.');

export const streetScene: Scene<StreetState> = {
  id: 'csintro.street',
  title: bi('Память как улица', 'Memory as a street'),
  summary: bi('Память нарисована двумя улицами с пронумерованными участками. Наверху нарисован массив: товары лежат в домах подряд, и адрес любого дома вычисляется сразу. Внизу нарисован связный список: дома разбросаны, и в каждом записка с адресом следующего. Вставьте товар X в середину обеих структур и сравните, сколько работы это стоит.', 'Memory is drawn as two streets of numbered lots. At the top is an array: products lie in houses one after another, and the address of any house is computed at once. At the bottom is a linked list: the houses are scattered, and each holds a note with the address of the next. Insert product X into the middle of both structures and compare how much work it costs.'),
  legend: [
    { cls: 'sw-warn', text: bi('дом, с которым работают сейчас', 'the house being worked on now') },
    { cls: 'sw-ok', text: bi('новый товар X', 'the new product X') },
  ],
  knobs: [{ id: 'at', label: bi('На какое место вставить новый товар', 'Which place to insert the new product into'), kind: 'choice', default: '3', options: [0, 3, 7].map((k) => ({ id: String(k), label: k === 0 ? bi('0, в начало', '0, the start') : k === 7 ? bi('7, перед последним', '7, before the last') : bi('3, в середину', '3, the middle') })) }],
  asks: [{
    id: 'moves',
    prompt: bi('Массив должен освободить место для X. Сколько товаров переедет?', 'The array has to free a place for X. How many products will move?'),
    options: [{ id: 'tail', text: bi('Все товары с этого места до конца', 'All products from this place to the end') }, { id: 'one', text: bi('Только товар, который стоит на этом месте', 'Only the product standing in this place') }, { id: 'all', text: bi('Все восемь товаров', 'All eight products') }],
    trigger: (c) => c.kind === 'frame' && c.id === 'shift',
    resolve: () => 'tail',
    why: bi('Дома массива стоят вплотную, поэтому каждый товар от места вставки до конца сдвигается на один дом, чтобы освободить нужный.', 'The houses of an array stand side by side, so every product from the place of insertion to the end shifts by one house to free the one needed.'),
  }],
  cards: {
    array: { title: bi('Массив', 'The array'), what: bi('Товары лежат в соседних домах, начиная с адреса 100. Адрес товара на месте k равен 100 + k, поэтому любой товар находится за один шаг, а вставка в середину сдвигает все следующие товары.', 'The products lie in neighbouring houses starting at address 100. The address of the product in place k is 100 + k, so any product is found in one step, while an insertion in the middle shifts all the following products.'), who: bi('Так хранит элементы список Python.', 'This is how a Python list stores its elements.'), whoLabel: bi('Где встречается', 'Where you meet it') },
    list: { title: bi('Связный список', 'The linked list'), what: bi('Каждый дом стоит где придётся и хранит записку с адресом следующего. Вставка меняет одну-две записки, но чтобы дойти до места k, нужно пройти k домов от начала.', 'Each house stands wherever there is room and keeps a note with the address of the next. An insertion changes one or two notes, but reaching place k means walking k houses from the start.'), who: bi('В уроке вы построите связный список из словарей со ссылкой `"next"`.', 'In the lesson you build one out of dictionaries with a `"next"` reference.'), whoLabel: bi('Где встречается', 'Where you meet it') },
    count: { title: bi('Счётчики', 'The counters'), what: bi('Счётчики показывают, сколько товаров переехало в массиве, сколько домов прошёл связный список и сколько записок он переписал.', 'The counters show how many products moved in the array, how many houses the linked list visited and how many notes it rewrote.'), who: bi('Значения счётчиков растут с каждым шагом вставки.', 'The values of the counters grow with each step of the insertion.'), whoLabel: bi('Как меняются', 'How they change') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 340 }),
  run: (p) => streetRun(p),
  draw(g, f, v) {
    const s = f.state;
    const cw = v.narrow ? 38 : 56;
    const x0 = v.narrow ? 14 : 150;
    const arrY = 44;
    const arrG = el('array', streetScene, '');
    arrG.append(text(14, v.narrow ? 22 : arrY + 26, t(bi('Массив', 'Array')), 'dx-big'));
    const ay = v.narrow ? 34 : arrY;
    s.arr.forEach((val, i) => {
      const x = x0 + i * cw;
      arrG.append(path(`M${x + 2} ${ay + 14} L${x + cw / 2} ${ay} L${x + cw - 2} ${ay + 14}`, 'wire-thin'));
      const cls = val === 'X' ? 'box-ok' : s.arrHi.includes(i) ? 'box-warn' : val ? 'box' : 'box-zombie';
      arrG.append(rect(x + 2, ay + 14, cw - 4, 30, cls, 3));
      if (val) arrG.append(text(x + cw / 2, ay + 34, val, 'dx-mono dx-big', 0, 'middle'));
      arrG.append(text(x + cw / 2, ay + 60, String(ARR_BASE + i), 'dx-mono m11-addr', 0, 'middle'));
    });
    g.append(arrG);
    // The list street: the address of each lot above it, the houses, and under them one arrow per note.
    // Arrows run in lanes below the houses: shorter links take the lanes nearest to the houses, so the
    // lines do not pile up, and every arrow ends with a head pointing up into the house it leads to.
    if (v.narrow) { drawNarrowList(g, s); drawCounters(g, s, v.narrow); return; }
    const ly = 140;
    const lw = 52;
    const lx0 = v.narrow ? 16 : 150;
    const listG = el('list', streetScene, '');
    listG.append(text(14, v.narrow ? ly - 34 : ly + 30, t(bi('Связный список', 'Linked list')), 'dx-big'));
    const lotX = (lot: number) => lx0 + lot * lw;
    const top = ly + 10, bottom = ly + 46;
    for (let lot = 0; lot < 12; lot++) listG.append(text(lotX(lot) + lw / 2, ly + 4, String(LIST_BASE + lot), 'dx-mono m11-addr dx-muted', 0, 'middle'));
    for (const nd of s.nodes) {
      const x = lotX(nd.lot);
      const cls = nd.v === 'X' ? 'box-ok' : s.listHi.includes(nd.lot) ? 'box-warn' : 'box';
      listG.append(rect(x + 2, top, lw - 4, bottom - top, cls, 3));
      listG.append(text(x + lw / 2, top + 16, nd.v, 'dx-mono dx-big', 0, 'middle'));
      listG.append(text(x + lw / 2, top + 31, nd.next === null ? '—' : String(LIST_BASE + nd.next), 'dx-mono m11-addr', 0, 'middle'));
    }
    // Only the note being read or rewritten now is drawn as an arrow: with all eight arrows at once the
    // chain could not be followed (persona round 3), and every house shows its note's address anyway.
    const links = s.nodes.filter((nd) => nd.next !== null && s.listHi.includes(nd.lot)).map((nd) => {
      const a = lotX(nd.lot) + lw / 2 - lw * 0.18;
      const b = lotX(nd.next!) + lw / 2 + lw * 0.18;
      return { nd, a, b, lo: Math.min(a, b), hi: Math.max(a, b) };
    }).sort((p, q) => (p.hi - p.lo) - (q.hi - q.lo));
    const lanes: { lo: number; hi: number }[][] = [];
    const gap = v.narrow ? 9 : 10;
    for (const ln of links) {
      let k = 0;
      while (lanes[k]?.some((o) => ln.lo < o.hi + 4 && o.lo < ln.hi + 4)) k++;
      (lanes[k] ??= []).push(ln);
      const y = bottom + 10 + k * gap;
      const cls = 'beam';
      listG.append(path(`M${ln.a} ${bottom} V${y} H${ln.b} V${bottom + 6}`, cls));
      listG.append(path(`M${ln.b - 4} ${bottom + 7} L${ln.b} ${bottom + 1} L${ln.b + 4} ${bottom + 7} Z`, 'm11-head'));
    }
    const hx = lotX(s.head) + lw / 2;
    listG.append(text(hx, ly - 12, t(bi('начало ↓', 'start ↓')), 'm11-addr', 0, 'middle'));
    g.append(listG);
    drawCounters(g, s, v.narrow);
  },
  delta: (_a, _b, c) => (c.kind === 'param' ? bi('Место вставки изменилось, и подсчёт начался заново.', 'The place of insertion changed, and the count started again.') : null),
  done: DONE,
};

function drawCounters(g: SVGGElement, s: StreetState, narrow: boolean): void {
    const cy = narrow ? 388 : 318;
    const l1 = t(fmt(bi('массив: переездов {m}', 'array: moves {m}'), { m: s.moved }));
    const l2 = t(fmt(bi('список: пройдено домов {w}, переписано записок {n}', 'list: houses visited {w}, notes rewritten {n}'), { w: s.walked, n: s.notes }));
    g.append(el('count', streetScene, '', ...(narrow ? [text(14, cy - 6, l1, 'dx-big'), text(14, cy + 16, l2, 'm11-addr')] : [text(14, cy, `${l1}; ${l2}`, 'dx-big')])));
}

/**
 * The list street on a phone: twelve lots in two rows of six, so every house is wide enough to read.
 * Only the note being read now is drawn as an arrow; with all eight arrows at once the chain could not
 * be followed at this width, and the note address written in each house carries the same information.
 */
function drawNarrowList(g: SVGGElement, s: StreetState): void {
  const lw = 58, lx0 = 14, hh = 44;
  const listG = el('list', streetScene, '');
  listG.append(text(14, 128, t(bi('Связный список', 'Linked list')), 'dx-big'));
  const pos = (lot: number) => ({ x: lx0 + (lot % 6) * lw, y: 166 + Math.floor(lot / 6) * 104 });
  for (let lot = 0; lot < 12; lot++) { const p = pos(lot); listG.append(text(p.x + lw / 2, p.y - 6, String(LIST_BASE + lot), 'dx-mono m11-addr dx-muted', 0, 'middle')); }
  for (const nd of s.nodes) {
    const p = pos(nd.lot);
    const cls = nd.v === 'X' ? 'box-ok' : s.listHi.includes(nd.lot) ? 'box-warn' : 'box';
    listG.append(rect(p.x + 3, p.y, lw - 6, hh, cls, 3));
    listG.append(text(p.x + lw / 2, p.y + 19, nd.v, 'dx-mono dx-big', 0, 'middle'));
    listG.append(text(p.x + lw / 2, p.y + 36, nd.next === null ? '—' : String(LIST_BASE + nd.next), 'dx-mono m11-addr', 0, 'middle'));
  }
  for (const lot of s.listHi) {
    const nd = s.nodes.find((x) => x.lot === lot);
    if (!nd || nd.next === null) continue;
    const a = pos(nd.lot), b = pos(nd.next);
    const ax = a.x + lw / 2, bx = b.x + lw / 2;
    let d: string, ex: number, ey: number, dx: number, dy: number;
    if (a.y === b.y) {
      // Same row: the arrow dips under the row and comes up into the next house.
      const yb = a.y + hh, dip = yb + 26;
      d = `M${ax} ${yb} C${ax} ${dip} ${bx} ${dip} ${bx} ${yb + 2}`;
      ex = bx; ey = yb + 2; dx = 0; dy = -1;
    } else {
      const down = b.y > a.y;
      const sy = down ? a.y + hh : a.y, ty = down ? b.y - 14 : b.y + hh;
      d = `M${ax} ${sy} L${bx} ${ty}`;
      const len = Math.hypot(bx - ax, ty - sy);
      ex = bx; ey = ty; dx = (bx - ax) / len; dy = (ty - sy) / len;
    }
    listG.append(path(d, 'beam'));
    const px = -dy, py = dx;
    listG.append(path(`M${ex} ${ey} L${ex - dx * 9 + px * 5} ${ey - dy * 9 + py * 5} L${ex - dx * 9 - px * 5} ${ey - dy * 9 - py * 5} Z`, 'm11-head'));
  }
  const h = pos(s.head);
  listG.append(text(h.x + lw / 2, h.y - 22, t(bi('начало ↓', 'start ↓')), 'm11-addr', 0, 'middle'));
  g.append(listG);
}

