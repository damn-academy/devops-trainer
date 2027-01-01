// arch.m07.odometer — «Одометр» (lesson arch.binary-hex). A counter of
// drums, each with as many digits as the base: 2, 10 or 16. The learner
// turns the lowest drum by one with «+1»; when a drum passes from its last
// digit back to 0, it pushes its left neighbour by one, and the push can run
// through several drums. The same number 0…255 needs eight drums in base 2,
// three in base 10 and two in base 16, and the switch «группировать по 4»
// shows four binary drums as one hexadecimal digit. The run keeps a short
// history: the frames are the last four values, so the model opens already
// counting.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { hex } from '../arith';
import '../kinds';

export interface OState {
  base: number;
  n: number;
  prev: number;
  group: boolean;
}

/** Drums for the numbers 0…255 in a base. */
export const drums = (base: number): number => (base === 2 ? 8 : base === 10 ? 3 : 2);

/** The digits of `n` in `base`, the lowest first, padded to the drum count. */
export function digits(n: number, base: number): number[] {
  const out: number[] = [];
  let x = n;
  for (let k = 0; k < drums(base); k++) { out.push(x % base); x = Math.floor(x / base); }
  return out;
}

const DIG = '0123456789ABCDEF';
const baseWord = (b: number): Bi => (b === 2 ? bi('двоичной', 'binary') : b === 10 ? bi('десятичной', 'decimal') : bi('шестнадцатеричной', 'hexadecimal'));

/** How many drums turned going from `a` to `b` = a + 1. */
export function turned(a: number, b: number, base: number): number {
  const x = digits(a, base), y = digits(b, base);
  return x.filter((d, k) => d !== y[k]).length;
}

function caption(s: OState): Bi {
  const w = baseWord(s.base);
  const shown = digits(s.n, s.base).reverse().map((d) => DIG[d]).join('');
  if (s.prev === s.n) return fmt(bi('На колёсах {d}, это число {n} в {w} записи. Каждое колесо показывает одну цифру, а цифра стоит в своём разряде: чем левее колесо, тем больше стоит его единица.', 'The drums show {d}, the number {n} in {w} notation. Each drum shows one digit, and the digit sits in its place: the further left the drum, the more its one is worth.'), { d: shown, n: s.n, w: t(w) });
  const k = turned(s.prev, s.n, s.base);
  if (s.n === 0) return fmt(bi('Все колёса перешли через последнюю цифру и вернулись к нулю: на {k} колёсах числу 256 уже не хватает места, и перенос из старшего колеса ушёл за край счётчика.', 'Every drum has passed its last digit and come back to zero: {k} drums have no room for 256, and the carry out of the top drum has gone over the edge of the counter.'), { k });
  if (k === 1) return fmt(bi('Прибавили единицу: повернулось только младшее колесо, и теперь на колёсах {d}, то есть {n}. Переноса не было, потому что младшая цифра ещё не дошла до последней.', 'One was added: only the lowest drum turned, and the drums now show {d}, that is {n}. There was no carry, because the lowest digit had not reached the last one yet.'), { d: shown, n: s.n });
  return fmt(bi('Прибавили единицу: младшее колесо перешло через последнюю цифру к нулю и толкнуло соседа, и так повернулось {k} колёс подряд. Теперь на колёсах {d}, то есть {n}.', 'One was added: the lowest drum passed its last digit to zero and pushed its neighbour, so {k} drums turned in a row. The drums now show {d}, that is {n}.'), { k, d: shown, n: s.n });
}

export const ODOMETER_META = {
  id: 'arch.m07.odometer',
  title: bi('Одометр', 'An odometer'),
  summary: bi(
    'Счётчик из колёс, у каждого столько цифр, сколько единиц в основании системы. Под каждым колесом написано, сколько стоит его единица, справа число в десятичной записи. Подсвечены колёса, которые повернулись на последнем шаге.',
    'A counter of drums, each with as many digits as the base of the notation. Under each drum is what its one is worth, and on the right is the number in decimal. The drums that turned on the last step are highlighted.',
  ),
};

export const odometerScene: Scene<OState> = (() => {
  const run = (p: Params): Frame<OState>[] => {
    const base = Number(p.base ?? 2);
    const n = Number(p.n ?? 8) & 255;
    const group = base === 2 && p.group === true;
    const start = Math.max(0, n - 3);
    const vals = n >= 3 ? [start, start + 1, start + 2, n] : Array.from({ length: n + 1 }, (_, k) => k);
    return vals.map((v, k) => {
      const s: OState = { base, n: v, prev: k === 0 ? v : vals[k - 1], group };
      return { id: `v${k}`, caption: caption(s), focus: 'drums', state: s };
    });
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    ...ODOMETER_META,
    knobs: [
      { id: 'base', label: bi('Основание: сколько цифр на колесе', 'Base: how many digits a drum has'), kind: 'choice', default: '2', options: [{ id: '2', label: bi('2', '2') }, { id: '10', label: bi('10', '10') }, { id: '16', label: bi('16', '16') }] },
      { id: 'group', label: bi('Группировать по 4 колеса', 'Group the drums by four'), kind: 'toggle', default: false, when: (p) => String(p.base ?? '2') === '2' },
      { id: 'n', label: bi('Число', 'Number'), kind: 'range', default: 8, min: 0, max: 255, hidden: true },
    ],
    actions: [
      { id: 'inc', label: bi('Повернуть младшее колесо: +1', 'Turn the lowest drum: +1'), apply: (p) => ({ ...p, n: (Number(p.n ?? 8) + 1) & 255 }) },
      { id: 'big', label: bi('Прибавить 16', 'Add 16'), apply: (p) => ({ ...p, n: (Number(p.n ?? 8) + 16) & 255 }) },
      { id: 'zero', label: bi('Сбросить в 0', 'Reset to 0'), apply: (p) => ({ ...p, n: 0 }) },
    ],
    asks: [{
      id: 'chain',
      prompt: bi('На двоичных колёсах сейчас число, у которого три младшие цифры равны 1. Сколько колёс повернётся после «+1»?', 'The binary drums now show a number whose three lowest digits are 1. How many drums will turn after “+1”?'),
      options: [{ id: 'one', text: bi('Только младшее колесо', 'Only the lowest drum') }, { id: 'many', text: bi('Четыре колеса или больше', 'Four drums or more') }],
      // The kit passes the params after the action: three low ones before «+1» are three low zeros after it.
      trigger: (c, p) => c.kind === 'action' && c.id === 'inc' && String(p.base ?? '2') === '2' && (Number(p.n ?? 8) & 7) === 0,
      resolve: (f) => { const s = (f[f.length - 1] as Frame<OState>).state; return turned(s.prev, s.n, s.base) > 1 ? 'many' : 'one'; },
      why: bi('Три младшие единицы переходят в нули одна за другой, и каждая толкает соседа слева, пока перенос не дойдёт до колеса с нулём. Так повернутся четыре колеса, а если и четвёртая цифра была 1, то больше.', 'The three low ones turn to zeros one after another, and each pushes its left neighbour until the carry reaches a drum showing 0. So four drums turn, or more if the fourth digit was a 1 too.'),
    }],
    cards: {
      drums: card(bi('Колёса счётчика', 'The drums of the counter'), bi('Каждое колесо показывает одну цифру. Когда колесо переходит с последней цифры на 0, оно толкает соседнее слева на одну цифру: это перенос в старший разряд.', 'Each drum shows one digit. When a drum passes from its last digit to 0, it pushes its left neighbour on by one digit: this is the carry into the next place.'), bi('Так устроены одометр автомобиля и механический счётчик воды.', 'A car odometer and a mechanical water meter work this way.')),
      drum: card(bi('Колесо', 'A drum'), bi('На колесе столько цифр, сколько единиц в основании: две в двоичной записи, десять в десятичной, шестнадцать в шестнадцатеричной, где после 9 идут буквы A–F. Над окошком видна предыдущая цифра, под ним следующая.', 'A drum has as many digits as the base: two in binary, ten in decimal, sixteen in hexadecimal, where the letters A–F follow 9. The previous digit shows above the window and the next one below it.'), bi('Ручка «Основание».', 'The knob “Base”.')),
      weight: card(bi('Вес разряда', 'The weight of a place'), bi('Единица в этом колесе стоит столько, сколько написано под ним: 1, 2, 4, 8 и дальше в двоичной записи, 1, 10, 100 в десятичной, 1 и 16 в шестнадцатеричной. Число равно сумме цифр, умноженных на веса.', 'A one on this drum is worth the number written under it: 1, 2, 4, 8 and on in binary, 1, 10, 100 in decimal, 1 and 16 in hexadecimal. The number is the sum of the digits times their weights.'), bi('Позиционная запись числа.', 'Positional notation.')),
      value: card(bi('Число в десятичной записи', 'The number in decimal'), bi('То же число, что на колёсах, записанное привычными цифрами. Оно не меняется, когда вы меняете основание, потому что меняется только запись.', 'The same number as on the drums, written in the usual digits. It does not change when you change the base: only the notation changes.'), bi('Модель считает его по весам разрядов.', 'The model computes it from the place weights.')),
      group: card(bi('Группа из четырёх колёс', 'A group of four drums'), bi('Четыре двоичных колеса показывают числа от 0 до 15, столько же, сколько одно шестнадцатеричное. Поэтому каждая четвёрка двоичных цифр записывается одной шестнадцатеричной цифрой.', 'Four binary drums show the numbers 0 to 15, as many as one hexadecimal drum. So every four binary digits are written as one hexadecimal digit.'), bi('Переключатель «Группировать по 4 колеса».', 'The switch “Group the drums by four”.')),
    },
    autoplay: true,
    firstTouch: 'act-inc',
    firstTouchLabel: bi('Прибавьте единицу', 'Add one'),
    scrollOnPhone: true,
    size: () => ({ w: 560, h: 220 }),
    run,
    objects(f) {
      const s = f.state;
      const k = drums(s.base);
      const ds = digits(s.n, s.base);
      const pv = digits(s.prev, s.base);
      const W = s.base === 2 ? 44 : 56;
      const x0 = 20;
      const out: Obj[] = [];
      for (let i = 0; i < k; i++) {
        const place = k - 1 - i;
        const d = ds[place];
        out.push({
          key: `drum-${i}`, kind: 'm7-drum', x: x0 + i * (W + 6), y: 60, w: W, h: 70,
          props: { digit: DIG[d], up: DIG[(d + s.base - 1) % s.base], down: DIG[(d + 1) % s.base], turn: s.prev !== s.n && pv[place] !== d },
          card: 'drum',
        });
        out.push({ key: `w-${i}`, kind: 'text', x: x0 + i * (W + 6), y: 140, w: W, label: String(s.base ** place), props: { size: 'small', anchor: 'middle' }, card: 'weight' });
      }
      if (s.group) {
        for (let gi = 0; gi < 2; gi++) {
          const nib = (s.n >> (4 * (1 - gi))) & 15;
          out.push({ key: `g-${gi}`, kind: 'text', x: x0 + gi * 4 * (W + 6), y: 30, w: 4 * (W + 6) - 6, label: t(fmt(bi('шестнадцатеричная цифра {h}', 'hex digit {h}'), { h: DIG[nib] })), props: { size: 'small', anchor: 'middle' }, state: 'ok', card: 'group' });
        }
      } else {
        out.push({ key: 'title', kind: 'text', x: x0, y: 30, w: 360, label: t(fmt(bi('основание {b}: колёс {k}', 'base {b}: {k} drums'), { b: s.base, k })), props: { size: 'small' }, card: 'drums' });
      }
      const right = x0 + k * (W + 6) + 10;
      out.push({ key: 'value', kind: 'text', x: Math.min(right, 440), y: 86, w: 110, label: `= ${s.n}`, props: { size: 'big' }, card: 'value' });
      out.push({ key: 'hexv', kind: 'text', x: Math.min(right, 440), y: 116, w: 110, label: `0x${hex(s.n, 8)}`, props: { size: 'small', mono: true }, card: 'group' });
      out.push({ key: 'sum', kind: 'text', x: x0, y: 178, w: 520, label: ds.map((d, p) => (d ? `${DIG[d]}·${s.base ** p}` : '')).filter(Boolean).reverse().join(' + ') || '0', props: { size: 'small', mono: true }, card: 'weight' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'base') return fmt(bi('То же число {n} записано теперь колёсами с {b} цифрами: их нужно {k}.', 'The same number {n} is now written on drums of {b} digits: it takes {k} of them.'), { n: s.n, b: s.base, k: drums(s.base) });
      if (c.kind === 'param' && c.id === 'group') return bi('Четыре двоичных колеса собраны в одну шестнадцатеричную цифру.', 'Four binary drums are gathered into one hexadecimal digit.');
      return null;
    },
    jump: (_c, frames) => frames.length - 1,
    done: bi('Переключите основание на 10 и на 16 и посмотрите, сколько колёс нужно тому же числу. Включите группировку по четыре и сравните двоичную запись с шестнадцатеричной.', 'Switch the base to 10 and to 16 and see how many drums the same number needs. Turn on grouping by four and compare the binary notation with the hexadecimal one.'),
  };
})();
