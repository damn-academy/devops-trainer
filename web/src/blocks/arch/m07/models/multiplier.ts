// arch.m07.multiplier — «Умножитель» (lesson arch.shift-multiply). Two
// 8-bit numbers are multiplied the way it is done on paper in binary: for
// every bit of the multiplier that is 1, the multiplicand shifted left by
// that bit's place is a partial product, and the partial products are added.
// The sequential multiplier adds them one after another with one adder, eight
// additions in a row. The switch «дерево сумматоров» adds them in pairs with
// several adders at once: eight partial products, then four sums, then two,
// then one, three levels of additions. The frames show the running sum or the
// levels of the tree; the counter shows how many additions stood in a row.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { bits } from '../arith';
import '../kinds';

export const PAIRS: Record<string, [number, number]> = { p13x11: [13, 11], p200x3: [200, 3], p255x255: [255, 255], p100x100: [100, 100] };

/** The partial products of a × b: a shifted left by i where bit i of b is 1, otherwise 0. */
export const partials = (a: number, b: number): number[] => Array.from({ length: 8 }, (_, i) => ((b >> i) & 1 ? a << i : 0));

/** The levels of an adder tree over the partial products: 8, 4, 2, 1 numbers. */
export function tree(ps: number[]): number[][] {
  const out = [ps];
  let cur = ps;
  while (cur.length > 1) {
    const nx: number[] = [];
    for (let i = 0; i < cur.length; i += 2) nx.push(cur[i] + (cur[i + 1] ?? 0));
    out.push(nx);
    cur = nx;
  }
  return out;
}

export interface MState {
  a: number;
  b: number;
  fast: boolean;
  /** Sequential: how many partial products are added (0–8). Tree: how many levels are done (0–3). */
  k: number;
  ps: number[];
  levels: number[][];
}

function caption(s: MState): Bi {
  const p = s.a * s.b;
  if (s.k === 0) return fmt(bi('Умножаем {a} на {b}. Для каждого разряда множителя, равного единице, берём множимое, сдвинутое влево на номер разряда: это частичные произведения. Их восемь, по одному на разряд множителя, и нули тоже считаются.', 'We multiply {a} by {b}. For every bit of the multiplier that is 1 we take the multiplicand shifted left by that bit’s place: these are the partial products. There are eight of them, one per bit of the multiplier, zeros included.'), { a: s.a, b: s.b });
  if (s.fast) {
    const lv = s.levels[s.k];
    if (s.k === s.levels.length - 1) return fmt(bi('Третий уровень дерева дал произведение {p}. Сложений было семь, как и в последовательном умножителе, но в ряд стояли только три: сумматоры одного уровня работают одновременно.', 'The third level of the tree has given the product {p}. There were seven additions, as in the sequential multiplier, but only three stood in a row: the adders of one level work at the same time.'), { p });
    return fmt(bi('Уровень {k} дерева: {n} сумматоров одновременно сложили числа попарно, и осталось {m} чисел: {v}.', 'Level {k} of the tree: {n} adders have added the numbers in pairs at the same time, leaving {m} numbers: {v}.'), { k: s.k, n: lv.length, m: lv.length, v: lv.join(', ') });
  }
  const acc = s.ps.slice(0, s.k).reduce((x, y) => x + y, 0);
  const bit = (s.b >> (s.k - 1)) & 1;
  if (s.k === 8) return fmt(bi('Восьмое сложение дало произведение {p}. Один сумматор сделал восемь сложений подряд, и каждое ждало предыдущее.', 'The eighth addition has given the product {p}. One adder has made eight additions in a row, and each waited for the one before.'), { p });
  return bit
    ? fmt(bi('Разряд {i} множителя равен 1: к сумме прибавлено множимое, сдвинутое на {i} разрядов влево, {x}. Сумма стала {acc}.', 'Bit {i} of the multiplier is 1: the multiplicand shifted {i} places left, {x}, has been added to the sum. The sum is now {acc}.'), { i: s.k - 1, x: s.ps[s.k - 1], acc })
    : fmt(bi('Разряд {i} множителя равен 0: частичное произведение равно нулю, и сумма осталась {acc}. Сумматор всё равно потратил на этот шаг своё время.', 'Bit {i} of the multiplier is 0: the partial product is zero, and the sum stays {acc}. The adder still spent its time on this step.'), { i: s.k - 1, acc });
}

export const MULT_META = {
  id: 'arch.m07.multiplier',
  title: bi('Умножитель', 'The multiplier'),
  summary: bi(
    'Умножение двух восьмиразрядных чисел сдвигами и сложениями. Слева восемь частичных произведений, по одному на разряд множителя. Справа сумма, которую накапливает один сумматор, или уровни дерева сумматоров.',
    'Multiplying two 8-bit numbers by shifts and additions. On the left are the eight partial products, one per bit of the multiplier. On the right is the sum that one adder accumulates, or the levels of an adder tree.',
  ),
};

export const multiplierScene: Scene<MState> = (() => {
  const run = (p: Params): Frame<MState>[] => {
    const [a, b] = PAIRS[String(p.pair ?? 'p13x11')] ?? PAIRS.p13x11;
    const fast = p.fast === true;
    const ps = partials(a, b);
    const levels = tree(ps);
    const n = fast ? levels.length : 9;
    return Array.from({ length: n }, (_, k) => {
      const s: MState = { a, b, fast, k, ps, levels };
      return { id: `k${k}`, caption: caption(s), focus: k === 0 ? 'pp' : 'acc', state: s };
    });
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    ...MULT_META,
    knobs: [
      { id: 'pair', label: bi('Что умножаем', 'What we multiply'), kind: 'choice', default: 'p13x11', options: [
        { id: 'p13x11', label: bi('13 × 11', '13 × 11') }, { id: 'p200x3', label: bi('200 × 3', '200 × 3') },
        { id: 'p100x100', label: bi('100 × 100', '100 × 100') }, { id: 'p255x255', label: bi('255 × 255', '255 × 255') },
      ] },
      { id: 'fast', label: bi('Дерево сумматоров', 'Adder tree'), kind: 'toggle', default: false },
    ],
    asks: [{
      id: 'tree',
      prompt: bi('Включаем дерево сумматоров. Сколько сложений будет стоять в ряд, одно за другим?', 'We switch on the adder tree. How many additions will stand in a row, one after another?'),
      options: [{ id: 'three', text: bi('Три', 'Three') }, { id: 'seven', text: bi('Семь', 'Seven') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'fast' && p.fast === true,
      resolve: (f) => ((f[f.length - 1] as Frame<MState>).state.levels.length - 1 === 3 ? 'three' : 'seven'),
      why: bi('Восемь чисел складываются попарно в четыре, четыре в два, два в одно. Каждый уровень вдвое сокращает число слагаемых, поэтому уровней столько, сколько раз восемь делится пополам, то есть три.', 'Eight numbers add in pairs to four, four to two, two to one. Each level halves the number of addends, so there are as many levels as times eight halves, which is three.'),
    }],
    cards: {
      pp: card(bi('Частичные произведения', 'Partial products'), bi('Множимое, сдвинутое влево на номер разряда множителя, если этот разряд равен 1, и ноль, если он равен 0. Сдвиг на один разряд влево умножает двоичное число на 2.', 'The multiplicand shifted left by the place of a bit of the multiplier if that bit is 1, and zero if it is 0. A shift by one place left multiplies a binary number by 2.'), bi('Сдвигатель и вентили И.', 'A shifter and AND gates.')),
      mul: card(bi('Множимое и множитель', 'Multiplicand and multiplier'), bi('Два восьмиразрядных числа без знака. Их произведение занимает до шестнадцати разрядов.', 'Two 8-bit unsigned numbers. Their product takes up to sixteen bits.'), bi('Ручка «Что умножаем».', 'The knob “What we multiply”.')),
      acc: card(bi('Сумма', 'The sum'), bi('В последовательном умножителе один сумматор прибавляет частичные произведения по одному. В дереве несколько сумматоров складывают их попарно, и сумматоры одного уровня работают одновременно.', 'In the sequential multiplier one adder adds the partial products one at a time. In a tree several adders add them in pairs, and the adders of one level work at the same time.'), bi('Переключатель «Дерево сумматоров».', 'The switch “Adder tree”.')),
      steps: card(bi('Сложений в ряд', 'Additions in a row'), bi('Сколько сложений пришлось ждать одно за другим. От этого числа зависит, за сколько задержек сумматора готово произведение.', 'How many additions had to wait one after another. The number of adder delays before the product is ready depends on this count.'), bi('Критический путь умножителя.', 'The critical path of the multiplier.')),
    },
    autoplay: true,
    firstTouch: 'knob-fast',
    firstTouchLabel: bi('Включите дерево', 'Switch on the tree'),
    scrollOnPhone: true,
    size: () => ({ w: 620, h: 330 }),
    run,
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      out.push({ key: 'mul', kind: 'text', x: 10, y: 6, w: 300, label: `${s.a} × ${s.b} = ${s.k === (s.fast ? s.levels.length - 1 : 8) ? s.a * s.b : '?'}`, props: { size: 'big', mono: true }, card: 'mul' });
      out.push({ key: 'bb', kind: 'text', x: 10, y: 30, w: 300, label: t(fmt(bi('множитель: {b}', 'multiplier: {b}'), { b: bits(s.b, 8) })), props: { size: 'small', mono: true }, card: 'mul' });
      s.ps.forEach((v, i) => {
        const used = s.fast ? s.k > 0 : i < s.k;
        out.push({ key: `pp${i}`, kind: 'text', x: 10, y: 60 + i * 30, w: 280, label: `${(s.b >> i) & 1} · ${s.a} << ${i} = ${bits(v, 16)}`, props: { size: 'small', mono: true }, state: used ? 'ok' : (s.b >> i) & 1 ? undefined : 'muted', card: 'pp' });
      });
      if (s.fast) {
        s.levels.slice(1).forEach((lv, L) => lv.forEach((v, j) => {
          const span = 240 / (L + 1);
          const y = 60 + (2 ** (L + 1) * j + 2 ** L - 0.5) * 30;
          out.push({ key: `t${L}-${j}`, kind: 'text', x: 300 + L * 100, y, w: 96, label: L + 1 <= s.k ? String(v) : '…', props: { size: 'small', mono: true }, state: L + 1 <= s.k ? 'ok' : 'muted', card: 'acc' });
          void span;
        }));
      } else {
        const acc = s.ps.slice(0, s.k).reduce((x, y) => x + y, 0);
        out.push({ key: 'acc', kind: 'text', x: 320, y: 60 + Math.max(0, s.k - 1) * 30, w: 290, label: `Σ = ${bits(acc, 16)} = ${acc}`, props: { size: 'small', mono: true }, state: s.k ? 'ok' : 'muted', card: 'acc' });
      }
      const inRow = s.fast ? s.k : Math.max(0, s.k - 1);
      out.push({ key: 'steps', kind: 'text', x: 320, y: 304, w: 290, label: t(fmt(bi('сложений в ряд: {n}', 'additions in a row: {n}'), { n: inRow })), props: { size: 'small' }, card: 'steps' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'fast') return s.fast ? bi('Те же восемь частичных произведений складываются теперь деревом: три уровня вместо семи сложений подряд.', 'The same eight partial products are now added by a tree: three levels instead of seven additions in a row.') : bi('Снова один сумматор, который прибавляет частичные произведения по одному.', 'Back to one adder that adds the partial products one at a time.');
      return null;
    },
    jump: () => 0,
    done: bi('Умножьте 255 на 255 и сравните число сложений в ряд с деревом и без него. Посмотрите, как при 200 × 3 нулевые разряды множителя дают нулевые частичные произведения.', 'Multiply 255 by 255 and compare the additions in a row with and without the tree. See how with 200 × 3 the zero bits of the multiplier give zero partial products.'),
  };
})();
