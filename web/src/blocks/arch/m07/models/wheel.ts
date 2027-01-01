// arch.m07.wheel — «Колесо чисел» (lesson arch.twos-complement). Every word
// of w bits sits on a circle: outside the ring it is read as an unsigned
// number 0…2^w − 1, inside as a signed one in two's complement, −2^(w−1) …
// 2^(w−1) − 1. Adding moves the pointer clockwise. Where the pointer passes
// from the largest number back to 0 (the blue seam), an unsigned sum loses its
// top carry: flag C. Where it passes from the largest positive to the most
// negative number (the red seam), a signed sum changes sign: flag V. The
// knob «ширина» sets 4, 8 or 16 bits; the action «склад» puts the working case
// on the wheel: a warehouse counter in one signed byte holds 100 boxes, a
// delivery brings 100 more, and the counter shows −56.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { addFlags, bits, signed, word, type Flags } from '../arith';
import '../kinds';

export interface WState {
  w: number;
  from: number;
  add: number;
  at: number;
  f: Flags;
  /** 0: the pointer before the addition, 1: after it. */
  k: number;
  store: boolean;
}

/** The default first example of each width: a sum that crosses the red seam. */
export const START: Record<number, [number, number]> = { 4: [6, 3], 8: [126, 3], 16: [32766, 3] };

/** A signed number with a true minus sign. */
const num = (n: number) => String(n).replace('-', '−');
/** «1 шаг», «3 шага», «5 шагов». */
const stepsRu = (n: number) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'шаг' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'шага' : 'шагов'}`; };

function caption(s: WState): Bi {
  const u0 = s.from, s0 = num(signed(s.from, s.w)), u1 = s.at, s1 = num(signed(s.at, s.w));
  if (s.k === 0) {
    if (s.store) return bi('На складе 100 коробок, и счётчик хранит их в одном байте со знаком: на колесе 8 разрядов, стрелка на 100. Сейчас привезут ещё 100 коробок.', 'The warehouse holds 100 boxes, and the counter keeps them in one signed byte: the wheel has 8 bits, and the pointer is on 100. Another 100 boxes are about to arrive.');
    return fmt(bi('Стрелка на слове {b}. Снаружи кольца оно читается как число без знака {u}, внутри как число со знаком {s}. Сейчас прибавим {a}.', 'The pointer is on the word {b}. Outside the ring it reads as the unsigned number {u}, inside as the signed number {s}. Now we add {a}.'), { b: bits(u0, s.w), u: u0, s: s0, a: s.add });
  }
  const head = fmt(bi('Стрелка прошла {ar} по часовой стрелке и остановилась на слове {b}: без знака это {u}, со знаком {s}.', 'The pointer has moved {ae} clockwise and stopped on the word {b}: unsigned it is {u}, signed it is {s}.'), { ar: stepsRu(s.add), ae: s.add === 1 ? '1 step' : `${s.add} steps`, b: bits(u1, s.w), u: u1, s: s1 });
  let tail: Bi;
  if (s.store) tail = bi(' Счётчик показывает −56 коробок: 200 не помещается в байт со знаком, стрелка перешла красный шов, и процессор поднял флаг переполнения V.', ' The counter shows −56 boxes: 200 does not fit in a signed byte, the pointer has crossed the red seam, and the processor has raised the overflow flag V.');
  else if (s.f.v && s.f.c) tail = bi(' Стрелка перешла оба шва: флаг C говорит, что сумма без знака не поместилась, флаг V говорит то же о сумме со знаком.', ' The pointer has crossed both seams: flag C says the unsigned sum did not fit, and flag V says the same about the signed sum.');
  else if (s.f.v) tail = fmt(bi(' Стрелка перешла красный шов: {x} + {a} со знаком дают {s}, знак сменился, поэтому поднят флаг переполнения V. Для чисел без знака всё верно, и флаг C = 0.', ' The pointer has crossed the red seam: {x} + {a} as signed numbers give {s}, the sign has flipped, so the overflow flag V is raised. For unsigned numbers the sum is right, and flag C = 0.'), { x: s0, a: s.add, s: s1 });
  else if (s.f.c) tail = fmt(bi(' Стрелка перешла синий шов через ноль: сумма без знака {t} не помещается в {w} разрядов, перенос ушёл за край слова, и поднят флаг C. Для чисел со знаком ответ {s} верен, поэтому V = 0.', ' The pointer has crossed the blue seam through zero: the unsigned sum {t} does not fit in {w} bits, the carry has gone over the edge of the word, and flag C is raised. For signed numbers the answer {s} is right, so V = 0.'), { t: u0 + s.add, w: s.w, s: s1 });
  else tail = bi(' Ни один шов не пройден, поэтому ответ верен и для чисел без знака, и для чисел со знаком, а флаги C и V равны нулю.', ' No seam has been crossed, so the answer is right for unsigned and signed numbers alike, and flags C and V are 0.');
  return { ru: head.ru + tail.ru, en: head.en + tail.en };
}

export const WHEEL_META = {
  id: 'arch.m07.wheel',
  title: bi('Колесо чисел', 'The number wheel'),
  summary: bi(
    'Все слова заданной ширины по кругу. Снаружи кольца слово прочитано как число без знака, внутри как число со знаком в дополнительном коде. Красный шов лежит между самым большим положительным и самым отрицательным числом, синий шов между самым большим числом и нулём. Справа флаги сложения.',
    'All words of a given width around a circle. Outside the ring a word is read as an unsigned number, inside as a signed number in two’s complement. The red seam lies between the largest positive and the most negative number, the blue seam between the largest number and zero. On the right are the flags of the addition.',
  ),
};

export const wheelScene: Scene<WState> = (() => {
  const run = (p: Params): Frame<WState>[] => {
    const store = p.store === true;
    const w = store ? 8 : Number(p.w ?? 4);
    const [d0, d1] = START[w];
    const from = word(Number(p.from ?? d0), w);
    const add = Math.max(1, Number(p.add ?? d1));
    const r = addFlags(from, add, 0, w);
    return [0, 1].map((k) => ({
      id: `k${k}`,
      caption: caption({ w, from, add, at: r.y, f: r.f, k, store }),
      focus: k ? (r.f.v ? 'seam-v' : r.f.c ? 'seam-c' : 'hand') : 'hand',
      state: { w, from, add, at: k ? r.y : from, f: r.f, k, store },
    }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const next = (p: Params) => { const w = p.store === true ? 8 : Number(p.w ?? 4); const [d0, d1] = START[w]; return word(Number(p.from ?? d0) + Number(p.add ?? d1), w); };
  return {
    ...WHEEL_META,
    knobs: [
      { id: 'w', label: bi('Ширина слова в разрядах', 'Word width in bits'), kind: 'choice', default: '4', options: [{ id: '4', label: bi('4', '4') }, { id: '8', label: bi('8', '8') }, { id: '16', label: bi('16', '16') }] },
      { id: 'from', label: bi('Откуда', 'From'), kind: 'range', default: 6, min: 0, max: 65535, hidden: true },
      { id: 'add', label: bi('Сколько прибавить', 'How much to add'), kind: 'range', default: 3, min: 1, max: 65535, hidden: true },
      { id: 'store', label: bi('Склад', 'Warehouse'), kind: 'toggle', default: false, hidden: true },
    ],
    actions: [
      { id: 'inc', label: bi('Прибавить 1', 'Add 1'), apply: (p) => ({ ...p, store: false, from: next(p), add: 1 }) },
      { id: 'quarter', label: bi('Прибавить четверть круга', 'Add a quarter turn'), apply: (p) => { const w = p.store === true ? 8 : Number(p.w ?? 4); return { ...p, store: false, w: String(w), from: next(p), add: 2 ** (w - 2) }; } },
      { id: 'store', label: bi('Склад: 100 + 100 в байте со знаком', 'Warehouse: 100 + 100 in a signed byte'), apply: (p) => ({ ...p, store: true, w: '8', from: 100, add: 100 }) },
    ],
    asks: [{
      id: 'seam',
      prompt: bi('Стрелка стоит на самом большом положительном числе. Что покажет внутреннее кольцо после «Прибавить 1»?', 'The pointer is on the largest positive number. What will the inner ring show after “Add 1”?'),
      options: [{ id: 'bigger', text: bi('Число на единицу больше', 'A number one larger') }, { id: 'neg', text: bi('Самое отрицательное число', 'The most negative number') }],
      // The kit passes the params after the action: the pointer has just moved onto the most negative word.
      trigger: (c, p) => {
        if (c.kind !== 'action' || c.id !== 'inc') return false;
        const w = p.store === true ? 8 : Number(p.w ?? 4);
        return next(p) === 2 ** (w - 1);
      },
      resolve: (f) => { const s = (f[f.length - 1] as Frame<WState>).state; return signed(s.at, s.w) < 0 ? 'neg' : 'bigger'; },
      why: bi('За самым большим положительным словом 0111…1 идёт слово 1000…0. Его старший разряд равен 1, а в дополнительном коде старший разряд стоит минус 2 в степени ширины без единицы, поэтому это самое отрицательное число.', 'After the largest positive word 0111…1 comes the word 1000…0. Its top bit is 1, and in two’s complement the top bit is worth minus 2 to the power of the width less one, so this is the most negative number.'),
    }],
    cards: {
      dial: card(bi('Колесо', 'The wheel'), bi('Все слова заданной ширины по кругу, по порядку двоичной записи. Сложение с положительным числом двигает стрелку по часовой стрелке, и за последним словом снова идёт первое: так складывает сумматор фиксированной ширины.', 'All words of the given width around a circle, in binary order. Adding a positive number moves the pointer clockwise, and after the last word comes the first again: this is how an adder of fixed width adds.'), bi('Ручка «Ширина слова».', 'The knob “Word width”.')),
      outer: card(bi('Внешнее кольцо: без знака', 'Outer ring: unsigned'), bi('Слово прочитано как сумма весов разрядов 1, 2, 4 и дальше. Числа идут от 0 до 2 в степени ширины без единицы.', 'The word read as the sum of the place weights 1, 2, 4 and on. The numbers run from 0 to 2 to the power of the width, less one.'), bi('Так читают адреса, размеры и счётчики.', 'Addresses, sizes and counters are read this way.')),
      inner: card(bi('Внутреннее кольцо: со знаком', 'Inner ring: signed'), bi('То же слово в дополнительном коде: старший разряд весит не плюс, а минус 2 в степени ширины без единицы. Отрицательное число −x записано так же, как число без знака 2^w − x.', 'The same word in two’s complement: the top bit weighs not plus but minus 2 to the power of the width less one. The negative number −x is written like the unsigned number 2^w − x.'), bi('Так хранят числа со знаком почти все процессоры.', 'Nearly every processor stores signed numbers this way.')),
      'seam-v': card(bi('Красный шов', 'The red seam'), bi('Здесь самое большое положительное число соседствует с самым отрицательным. Сумма, которая проходит этот шов, меняет знак, и процессор выставляет флаг переполнения V.', 'Here the largest positive number sits next to the most negative one. A sum that crosses this seam flips its sign, and the processor raises the overflow flag V.'), bi('Переполнение чисел со знаком.', 'Signed overflow.')),
      'seam-c': card(bi('Синий шов', 'The blue seam'), bi('Здесь самое большое слово соседствует с нулём. У суммы без знака, которая проходит этот шов, перенос из старшего разряда уходит за край слова, и процессор выставляет флаг C.', 'Here the largest word sits next to zero. An unsigned sum that crosses this seam loses its carry out of the top bit, and the processor raises flag C.'), bi('Переполнение чисел без знака.', 'Unsigned overflow.')),
      hand: card(bi('Стрелка', 'The pointer'), bi('Слово, которое сейчас хранит регистр. Пунктирный кружок отмечает, где стрелка стояла до сложения.', 'The word the register holds now. The dotted circle marks where the pointer was before the addition.'), bi('Кнопки «Прибавить».', 'The “Add” buttons.')),
      word: card(bi('Слово', 'The word'), bi('Разряды слова в двоичной записи. Сумматор работает только с ними: что они значат, число со знаком или без, решает программа.', 'The bits of the word in binary. The adder works only with them: whether they mean a signed or an unsigned number is up to the program.'), bi('Разряды регистра.', 'The bits of a register.')),
      'flag-c': card(bi('Флаг C, перенос', 'Flag C, carry'), bi('Равен 1, когда из старшего разряда сумматора вышел перенос. Для чисел без знака это значит, что сумма не поместилась в слово.', 'Is 1 when a carry came out of the adder’s top bit. For unsigned numbers this means the sum did not fit in the word.'), bi('Выход переноса старшего разряда.', 'The carry output of the top bit.')),
      'flag-v': card(bi('Флаг V, переполнение', 'Flag V, overflow'), bi('Равен 1, когда оба слагаемых одного знака, а сумма другого. Для чисел со знаком это значит, что сумма не поместилась в слово.', 'Is 1 when both addends have the same sign and the sum has the other one. For signed numbers this means the sum did not fit in the word.'), bi('Сравнение знаковых разрядов.', 'A comparison of the sign bits.')),
      'flag-n': card(bi('Флаг N, знак', 'Flag N, negative'), bi('Копия старшего разряда результата: 1, если результат со знаком отрицателен.', 'A copy of the result’s top bit: 1 when the signed result is negative.'), bi('Старший разряд суммы.', 'The top bit of the sum.')),
      'flag-z': card(bi('Флаг Z, ноль', 'Flag Z, zero'), bi('Равен 1, когда все разряды результата равны нулю.', 'Is 1 when every bit of the result is zero.'), bi('ИЛИ-НЕ всех разрядов суммы.', 'A NOR of all the bits of the sum.')),
    },
    autoplay: true,
    firstTouch: 'act-inc',
    firstTouchLabel: bi('Прибавьте единицу', 'Add one'),
    scrollOnPhone: true,
    size: () => ({ w: 600, h: 330 }),
    run,
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      out.push({ key: 'dial', kind: 'm7-dial', x: 10, y: 14, w: 300, h: 300, props: { w: s.w, at: s.at, from: s.k ? s.from : -1 }, card: 'dial' });
      const N = 2 ** s.w;
      if (N > 16) {
        out.push({ key: 'seam-v-t', kind: 'text', x: 110, y: 306, w: 100, label: `${N / 2 - 1} | ${-N / 2}`, props: { size: 'small', anchor: 'middle', mono: true }, state: 'err', card: 'seam-v' });
      }
      out.push({ key: 'outer-t', kind: 'text', x: 330, y: 20, w: 260, label: t(bi('снаружи: без знака', 'outside: unsigned')), props: { size: 'small' }, card: 'outer' });
      out.push({ key: 'inner-t', kind: 'text', x: 330, y: 40, w: 260, label: t(bi('внутри: со знаком', 'inside: signed')), props: { size: 'small' }, state: 'muted', card: 'inner' });
      out.push({ key: 'word', kind: 'text', x: 330, y: 74, w: 260, label: bits(s.at, s.w).replace(/(.{4})(?=.)/g, '$1 '), props: { size: 'big', mono: true }, card: 'word' });
      out.push({ key: 'uns', kind: 'text', x: 330, y: 104, w: 260, label: t(fmt(bi('без знака: {u}', 'unsigned: {u}'), { u: s.at })), props: { size: 'small' }, card: 'outer' });
      out.push({ key: 'sgn', kind: 'text', x: 330, y: 124, w: 260, label: t(fmt(bi('со знаком: {v}', 'signed: {v}'), { v: num(signed(s.at, s.w)) })), props: { size: 'small' }, state: s.k && s.f.v ? 'err' : undefined, card: 'inner' });
      const sum = s.k ? `${s.from} + ${s.add} → ${s.at}` : `${s.from} + ${s.add} = ?`;
      out.push({ key: 'sum', kind: 'text', x: 330, y: 156, w: 260, label: sum, props: { size: 'small', mono: true }, card: 'hand' });
      const fl: [keyof Flags, string][] = [['c', 'C'], ['v', 'V'], ['n', 'N'], ['z', 'Z']];
      fl.forEach(([k, L], i) => out.push({ key: `flag-${k}`, kind: 'm7-flag', x: 330 + (i % 2) * 110, y: 196 + Math.floor(i / 2) * 44, w: 54, h: 30, label: L, state: s.k && s.f[k] ? '1' : '0', card: `flag-${k}` }));
      if (s.store) out.push({ key: 'store', kind: 'text', x: 330, y: 290, w: 260, label: t(s.k ? bi('на складе: −56 коробок', 'in stock: −56 boxes') : bi('на складе: 100 коробок', 'in stock: 100 boxes')), props: { size: 'small' }, state: s.k ? 'err' : 'ok', card: 'inner' });
      return out;
    },
    delta(_prev, nx, c) {
      const s = nx[nx.length - 1].state;
      if (c.kind === 'param' && c.id === 'w') return fmt(bi('На колесе теперь {n} слов по {w} разрядов: числа без знака от 0 до {m}, со знаком от {lo} до {hi}.', 'The wheel now has {n} words of {w} bits: unsigned numbers from 0 to {m}, signed from {lo} to {hi}.'), { n: 2 ** s.w, w: s.w, m: 2 ** s.w - 1, lo: -(2 ** (s.w - 1)), hi: 2 ** (s.w - 1) - 1 });
      return null;
    },
    jump: (c, frames) => (c.kind === 'action' ? frames.length - 1 : 0),
    done: bi('Поменяйте ширину на 8 разрядов и нажмите «Склад»: посмотрите, какой флаг поднимется, когда счётчику не хватит места. Затем прибавляйте четверть круга, пока стрелка не перейдёт синий шов.', 'Set the width to 8 bits and press “Warehouse”: see which flag rises when the counter runs out of room. Then add quarter turns until the pointer crosses the blue seam.'),
  };
})();
