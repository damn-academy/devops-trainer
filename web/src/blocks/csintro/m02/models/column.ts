// csintro.column-add — «Сложение столбиком» (plan, module 2, lesson 2.4).
// Two rows of eight lamps hold the addends, a third row the sum. Each step
// adds one place from right to left: two bits and the carry give a sum bit
// and maybe a new carry, which moves as a visible chip into the next place.
// If a carry leaves the highest place, the chip falls off the edge of the
// row, the overflow lamp lights, and the caption says what the eight lamps
// show instead of the real sum. Before that frame the model asks what the
// eight lamps will show.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../deep/explainers/kit';
import { bitsOf, circle, lamp } from './draw';
import './models.css';

const N = 8;

export interface CS {
  a: number;
  b: number;
  /** Sum bits found so far, lowest first. */
  sum: (number | null)[];
  /** The carry into the place being added, and that place (0 = lowest), or -1 before the start. */
  carry: number;
  place: number;
  /** The carry moving in this frame: from place → to place (to = N means off the edge). */
  move: [number, number] | null;
  overflow: boolean;
  done: boolean;
}

export const sum8 = (a: number, b: number) => (a + b) % 256;

export function columnRun(p: Params): Frame<CS>[] {
  const a = Math.max(0, Math.min(255, Number(p.a ?? 200)));
  const b = Math.max(0, Math.min(255, Number(p.b ?? 100)));
  const A = bitsOf(a, N).reverse(), B = bitsOf(b, N).reverse();
  let st: CS = { a, b, sum: Array(N).fill(null), carry: 0, place: -1, move: null, overflow: false, done: false };
  const frames: Frame<CS>[] = [{
    id: 'set',
    caption: fmt(bi('В верхнем ряду число {a}, в среднем ряду число {b}, и оба числа записаны восемью лампами. Сложение пойдёт столбиком справа налево, по одному разряду за шаг, как на бумаге.', 'The top row holds the number {a} and the middle row the number {b}, both written with eight lamps. The addition will go column by column from right to left, one place per step, as on paper.'), { a, b }),
    focus: 'rows',
    state: st,
  }];
  let carry = 0;
  for (let i = 0; i < N; i++) {
    const s = A[i] + B[i] + carry;
    const bit = s % 2, out = s >= 2 ? 1 : 0;
    const sum = [...st.sum];
    sum[i] = bit;
    st = { ...st, sum, carry: out, place: i, move: out ? [i, i + 1] : null };
    const parts = `${A[i]} + ${B[i]}${carry ? ' + 1' : ''} = ${s}`;
    const caption = out
      ? fmt(bi('Разряд веса {w}: {p}. В двоичной записи эта сумма равна 1{bit}, поэтому в сумму пишется {bit}, а единица уходит переносом в следующий разряд.', 'The place of weight {w}: {p}. In binary this sum is 1{bit}, so {bit} goes into the sum, and a one goes as a carry into the next place.'), { w: 2 ** i, p: parts, bit })
      : fmt(bi('Разряд веса {w}: {p}. В сумму пишется {bit}, и переноса в следующий разряд нет.', 'The place of weight {w}: {p}. {bit} goes into the sum, and there is no carry into the next place.'), { w: 2 ** i, p: parts, bit });
    frames.push({ id: `place-${i}`, caption, focus: out ? 'chip' : 'sum', state: st });
    carry = out;
  }
  const r = sum8(a, b);
  if (carry) {
    st = { ...st, place: N, move: [N - 1, N], overflow: true };
    frames.push({
      id: 'drop',
      caption: fmt(bi('Перенос вышел из старшего разряда, а девятой лампы нет: фишка падает за край, и загорается лампа «переполнение». Результат не помещается в 8 битов: сумма {s} стала {r}.', 'The carry has left the highest place, and there is no ninth lamp: the chip falls off the edge, and the overflow lamp lights up. The result does not fit into 8 bits: the sum {s} has become {r}.'), { s: a + b, r }),
      focus: 'overflow',
      state: { ...st, done: true },
    });
  } else {
    frames.push({
      id: 'result',
      caption: fmt(bi('Все восемь разрядов сложены, перенос из старшего разряда не вышел. Ряд суммы показывает {r}, и это верная сумма {a} + {b}.', 'All eight places are added, and no carry has left the highest place. The sum row shows {r}, and this is the right sum of {a} + {b}.'), { r, a, b }),
      focus: 'sum',
      state: { ...st, move: null, done: true },
    });
  }
  return frames;
}

const lay = (narrow: boolean) => {
  const gap = narrow ? 38 : 56;
  const x0 = narrow ? 70 : 250;
  return { gap, x0, ya: 60, yb: 120, ys: 200, xOf: (i: number) => x0 + (N - 1 - i) * gap };
};

export const columnScene: Scene<CS> = {
  id: 'csintro.column-add',
  title: bi('Сложение столбиком', 'Column addition'),
  summary: bi(
    'Два восьмибитных числа из ламп и третий ряд для суммы. Каждый шаг складывает один разряд: два бита и перенос. Перенос виден как фишка, которая переходит в следующий разряд, а перенос из старшего разряда падает за край ряда.',
    'Two eight-bit numbers made of lamps and a third row for the sum. Each step adds one place: two bits and the carry. The carry is a chip that moves into the next place, and a carry out of the highest place falls off the edge of the row.',
  ),
  legend: [
    { cls: 'sw-lamp', text: bi('лампа горит: бит равен 1', 'the lamp is lit: the bit is 1') },
    { cls: 'sw-chip', text: bi('фишка переноса', 'the carry chip') },
    { cls: 'sw-kill', text: bi('переполнение: перенос вышел за восьмой бит', 'overflow: the carry went past the eighth bit') },
  ],
  knobs: [
    { id: 'a', label: bi('Первое слагаемое', 'First addend'), kind: 'range', default: 200, min: 0, max: 255, step: 1 },
    { id: 'b', label: bi('Второе слагаемое', 'Second addend'), kind: 'range', default: 100, min: 0, max: 255, step: 1 },
  ],
  asks: [
    {
      id: 'drop',
      prompt: bi('Перенос вот-вот выйдет из старшего, восьмого разряда. Что покажут восемь ламп суммы?', 'The carry is about to leave the highest, eighth place. What will the eight lamps of the sum show?'),
      options: [
        { id: 'wrap', text: bi('Настоящую сумму минус 256', 'The real sum minus 256') },
        { id: 'real', text: bi('Настоящую сумму: лишний бит где-нибудь сохранится', 'The real sum: the extra bit will be kept somewhere') },
        { id: 'max', text: bi('255, наибольшее число из восьми битов', '255, the largest number of eight bits') },
        { id: 'zero', text: bi('Все нули', 'All zeros') },
      ],
      trigger: (c) => c.kind === 'frame' && c.id === 'drop',
      resolve: () => 'wrap',
      why: bi('Ушедший перенос стоил бы 256, но для него нет лампы. Остальные восемь битов остаются такими, какими их сложили, поэтому ряд показывает сумму без этих 256.', 'The lost carry would be worth 256, but there is no lamp for it. The other eight bits stay as they were added, so the row shows the sum without those 256.'),
    },
  ],
  cards: {
    rows: { title: bi('Слагаемые', 'The addends'), what: bi('Слагаемые — два числа по восемь битов, и младший разряд у них справа. Над каждым столбцом написан вес разряда.', 'The addends are two numbers of eight bits each, with the lowest place on the right. The weight of the place is written over each column.'), who: bi('Слагаемые задают ручки «Первое слагаемое» и «Второе слагаемое».', 'The addends are set by the First addend and Second addend knobs.'), whoLabel: bi('Что их задаёт', 'What sets them') },
    sum: { title: bi('Сумма', 'The sum'), what: bi('Ряд суммы заполняется справа налево, по одному биту на шаг. В нём столько же ламп, сколько в каждом слагаемом, то есть восемь.', 'The sum row fills from right to left, one bit per step. It has as many lamps as each addend, that is eight.'), who: bi('Каждый шаг пишет бит суммы своего разряда.', 'Each step writes the sum bit of its place.'), whoLabel: bi('Когда меняется', 'When it changes') },
    chip: { title: bi('Перенос', 'The carry'), what: bi('Когда в разряде получается 2 или 3, то есть двоичные 10 или 11, младшая цифра остаётся в сумме, а единица переходит в следующий разряд и складывается там вместе с битами слагаемых.', 'When a place gives 2 or 3, that is binary 10 or 11: the low digit stays in the sum, and a one moves into the next place and is added there along with the bits of the addends.'), who: bi('Перенос появляется в разряде, где сумма двух битов и переноса не меньше двух.', 'A carry appears in a place where the sum of the two bits and the carry is at least two.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    overflow: { title: bi('Лампа переполнения', 'The overflow lamp'), what: bi('Лампа переполнения загорается, когда перенос выходит из старшего разряда. Для этого переноса нет места, и результат в восьми битах оказывается на 256 меньше настоящей суммы.', 'The overflow lamp lights when the carry leaves the highest place. There is no room for that carry, and the result in eight bits is 256 less than the real sum.'), who: bi('Лампу зажигает перенос из восьмого разряда.', 'The lamp is lit by the carry out of the eighth place.'), whoLabel: bi('Что её зажигает', 'What lights it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 330 } : { w: 860, h: 300 }),
  run: (p) => columnRun(p),
  draw(g, f, v) {
    const st = f.state;
    const L = lay(v.narrow);
    const A = bitsOf(st.a, N).reverse(), B = bitsOf(st.b, N).reverse();
    const r = v.narrow ? 11 : 14;
    const rows = el('rows', columnScene, '');
    for (let i = 0; i < N; i++) {
      const x = L.xOf(i);
      const active = st.place === i;
      if (active) rows.append(rect(x - L.gap / 2 + 3, L.ya - 26, L.gap - 6, L.ys - L.ya + 52, 'box-proc', 8));
      rows.append(text(x, L.ya - 30, String(2 ** i), 'dx-small dx-muted', 0, 'middle'));
      rows.append(...lamp(x, L.ya, A[i] === 1, r), ...lamp(x, L.yb, B[i] === 1, r));
    }
    const lx = L.xOf(N - 1) - L.gap + (v.narrow ? 6 : -40);
    rows.append(text(L.xOf(0) + L.gap * (v.narrow ? 0.7 : 0.8), L.ya + 4, `= ${st.a}`, 'dx-small dx-mono'), text(L.xOf(0) + L.gap * (v.narrow ? 0.7 : 0.8), L.yb + 4, `= ${st.b}`, 'dx-small dx-mono'));
    rows.append(text(lx, L.yb + 4, '+', 'dx-big', 0, 'middle'));
    g.append(rows);
    const sumG = el('sum', columnScene, '');
    sumG.append(rect(L.xOf(N - 1) - L.gap / 2, L.ys - 34, L.gap * N, 2, 'box', 0));
    for (let i = 0; i < N; i++) {
      const x = L.xOf(i);
      const bit = st.sum[i];
      if (bit === null) sumG.append(circle(x, L.ys, r, 'cs-lamp-off'), text(x, L.ys + 4, '?', 'dx-small dx-muted', 0, 'middle'));
      else sumG.append(...lamp(x, L.ys, bit === 1, r));
    }
    if (st.done) sumG.append(text(L.xOf(0) + L.gap * (v.narrow ? 0.7 : 0.8), L.ys + 4, `= ${sum8(st.a, st.b)}`, 'dx-small dx-mono'));
    g.append(sumG);
    // the carry chip: it sits over the column it goes into
    if (st.move) {
      const [from, to] = st.move;
      const fx = L.xOf(from), tx = to >= N ? L.xOf(N - 1) - L.gap * 1.1 : L.xOf(to);
      const ty = to >= N ? L.ys + 50 : L.ya - 12 - 34;
      const chip = el('chip', columnScene, '', rect(-11, -11, 22, 22, to >= N ? 'cs-chip-lost' : 'cs-chip', 11), text(0, 4, '1', `dx-small dx-mono${to >= N ? ' dx-white' : ''}`, 0, 'middle'));
      const from0: Pt = [fx, L.ya - 46];
      g.append(mover(from0, [tx, ty], v, chip));
    }
    const ox = v.narrow ? 20 : 60, oy = L.ys;
    g.append(el('overflow', columnScene, '', ...(st.overflow ? [circle(ox + 14, oy, 16, 'box-err'), circle(ox + 14, oy, 9, 'fill-err')] : [circle(ox + 14, oy, 16, 'box'), circle(ox + 14, oy, 9, 'fill-idle')]), text(ox + 14, oy + 32, t(bi('переполнение', 'overflow')), 'dx-small dx-muted', 0, 'middle')));
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    const last = next[next.length - 1].state;
    return last.overflow
      ? fmt(bi('Теперь сумма {s} больше 255, и в конце перенос выйдет за восьмой бит.', 'Now the sum {s} is larger than 255, and at the end the carry will go past the eighth bit.'), { s: last.a + last.b })
      : fmt(bi('Теперь сумма {s} помещается в восемь битов.', 'Now the sum {s} fits into eight bits.'), { s: last.a + last.b });
  },
  done: bi('Поставьте слагаемые 255 и 1: перенос пройдёт через все восемь разрядов, выйдет за край, и сумма станет нулём.', 'Set the addends to 255 and 1: the carry will run through all eight places, go past the edge, and the sum will become zero.'),
};
