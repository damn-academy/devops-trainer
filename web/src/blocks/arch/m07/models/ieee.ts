// arch.m07.ieee — «Разбор числа IEEE 754» (lesson arch.floating-point). The 32
// bits of a single-precision number: one sign bit, eight bits of the stored
// exponent, twenty-three bits of the fraction. The frames read the fields one
// by one and end with the value. A tap on a bit flips it; a decimal typed
// under the drawing is rounded to the nearest single, and the model shows the
// exact decimal value of the stored bits and the rounding error. The presets
// cover the special cases: ±0, infinity, NaN, the smallest subnormal number,
// and 16 777 217, where round to nearest even picks the even neighbour.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene, SceneApi } from '../../../deep/explainers/kit';
import { bitsFloat, fields, floatBits, type FloatFields } from '../arith';
import '../kinds';

export const PRESETS: Record<string, string> = {
  p01: '0.1', p1: '1', pm25: '-2.5', p16m: '16777217', pnz: '-0', pinf: 'Infinity', pnan: 'NaN', psub: '1.401298464324817e-45', pmax: '3.4028234663852886e38',
};

/** The exact decimal value of a finite single, cut to `max` significant digits with an ellipsis. */
export function exactDecimal(b: number, max = 30): string {
  const f = fields(b);
  if (f.kind === 'inf') return f.sign ? '−∞' : '+∞';
  if (f.kind === 'nan') return 'NaN';
  const m = BigInt(f.kind === 'normal' ? f.frac | 0x800000 : f.frac);
  const e = (f.kind === 'normal' ? f.exp : 1) - 127 - 23;
  let digits: string;
  let point: number;
  if (e >= 0) { digits = (m << BigInt(e)).toString(); point = digits.length; }
  else { const n = m * 5n ** BigInt(-e); digits = n.toString().padStart(-e + 1, '0'); point = digits.length + e; }
  let int = digits.slice(0, point).replace(/^0+(?=.)/, '');
  let frac = digits.slice(point).replace(/0+$/, '');
  const sig = (int === '0' ? '' : int) + frac;
  const lead = int === '0' ? frac.length - frac.replace(/^0+/, '').length : 0;
  let cut = false;
  if (sig.replace(/^0+/, '').length > max) {
    cut = true;
    if (int !== '0' && int.length >= max) { frac = ''; int = int.slice(0, max) + '0'.repeat(int.length - max); }
    else frac = frac.slice(0, int === '0' ? lead + max : max - int.length);
  }
  return `${f.sign ? '−' : ''}${int}${frac ? `.${frac}` : ''}${cut ? '…' : ''}`;
}

export interface IState {
  b: number;
  f: FloatFields;
  /** The decimal the learner typed or the preset stands for, or '' for bits set by taps. */
  src: string;
  /** 0 sign, 1 exponent, 2 fraction, 3 value. */
  k: number;
}

const parseSrc = (s: string): number => (s.trim() === '-0' ? -0 : Number(s.trim().replace(',', '.')));

function valueLine(s: IState): Bi {
  const f = s.f;
  const sg = f.sign ? '−' : '+';
  if (f.kind === 'zero') return fmt(bi('Все разряды порядка и дроби равны нулю, поэтому это ноль со знаком {s}. Ноль и минус ноль равны при сравнении, но деление на них даёт бесконечности разных знаков.', 'Every bit of the exponent and the fraction is zero: this is a zero with the sign {s}. Zero and minus zero compare equal, but dividing by them gives infinities of different signs.'), { s: sg });
  if (f.kind === 'inf') return fmt(bi('При порядке из одних единиц и нулевой дроби число становится бесконечностью со знаком {s}. Её даёт, например, результат, слишком большой для формата.', 'An exponent of all ones and a zero fraction: this is infinity with the sign {s}. A result too large for the format gives it, for example.'), { s: sg });
  if (f.kind === 'nan') return bi('При порядке из одних единиц и ненулевой дроби записано NaN, «не число». Его дают операции без ответа, например 0/0 или ∞ − ∞, и NaN не равно даже самому себе.', 'An exponent of all ones and a nonzero fraction: this is NaN, “not a number”. Operations with no answer give it, such as 0/0 or ∞ − ∞, and NaN is not equal even to itself.');
  if (f.kind === 'subnormal') return fmt(bi('Порядок равен нулю, а дробь нет, и такое число называют субнормальным. Скрытой единицы перед запятой нет, порядок считается равным −126, и значение {v} = 0.дробь × 2^−126. Так формат плавно подходит к нулю.', 'The exponent is zero but the fraction is not: this is a subnormal number. There is no hidden one before the point, the exponent counts as −126, and the value {v} = 0.fraction × 2^−126. This is how the format approaches zero gradually.'), { v: exactDecimal(s.b, 12) });
  return fmt(bi('Значение равно знаку, умноженному на мантиссу 1.дробь и на 2 в степени {e}: {v}.', 'The value is the sign times the mantissa 1.fraction times 2 to the power {e}: {v}.'), { e: String(f.exp - 127).replace('-', '−'), v: exactDecimal(s.b) });
}

function caption(s: IState): Bi {
  const f = s.f;
  if (s.k === 0) return fmt(bi('Старший разряд хранит знак: {s}, поэтому число {w}.', 'The top bit holds the sign: {s}, so the number is {w}.'), { s: f.sign, w: t(f.sign ? bi('отрицательное', 'negative') : bi('положительное', 'positive')) });
  if (s.k === 1) {
    if (f.exp === 0) return bi('Следующие восемь разрядов хранят порядок. Здесь все они равны нулю, а это особый случай, ноль или субнормальное число.', 'The next eight bits hold the exponent. Here they are all zero: a special case, zero or a subnormal number.');
    if (f.exp === 255) return bi('Следующие восемь разрядов хранят порядок. Здесь все они равны единице, а это особый случай, бесконечность или NaN.', 'The next eight bits hold the exponent. Here they are all one: a special case, infinity or NaN.');
    return fmt(bi('Следующие восемь разрядов хранят порядок со смещением 127: записано {x}, значит, настоящий порядок {x} − 127 = {e}.', 'The next eight bits hold the exponent with a bias of 127: {x} is stored, so the real exponent is {x} − 127 = {e}.'), { x: f.exp, e: f.exp - 127 });
  }
  if (s.k === 2) {
    if (f.kind === 'normal') return fmt(bi('Последние 23 разряда хранят дробную часть мантиссы. Единицу перед запятой формат не хранит, потому что у нормального числа она есть всегда, поэтому мантисса равна 1 + {m}.', 'The last 23 bits hold the fraction of the mantissa. The format does not store the one before the point, because a normal number always has it, so the mantissa is 1 + {m}.'), { m: (f.frac / 2 ** 23).toPrecision(8) });
    return fmt(bi('Последние 23 разряда хранят дробь: {m}.', 'The last 23 bits hold the fraction: {m}.'), { m: f.frac ? (f.frac / 2 ** 23).toPrecision(8) : '0' });
  }
  const v = valueLine(s);
  if (!s.src || s.f.kind === 'nan' || s.f.kind === 'inf') return v;
  const x = parseSrc(s.src);
  const stored = bitsFloat(s.b);
  if (!Number.isFinite(x) || Object.is(x, stored)) return v;
  const err = stored - x;
  // The error as a power of ten, with a true minus and superscripts: 1,49·10⁻⁹ and 1.49 × 10⁻⁹.
  const [mant, pow] = err.toExponential(2).split('e');
  const sup = (n: string) => n.replace(/^\+/, '').replace(/-/g, '−').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).replace('−', '⁻');
  const m = mant.replace('-', '−');
  const ru = ` Число ${s.src.replace('.', ',')} точно не записывается: формат хранит ближайшее к нему, а ошибка округления равна ${m.replace('.', ',')}·10${sup(pow)}.`;
  const en = ` The number ${s.src} cannot be stored exactly: the format keeps the nearest one to it, and the rounding error is ${m} × 10${sup(pow)}.`;
  return { ru: v.ru + ru, en: v.en + en };
}

export const IEEE_META = {
  id: 'arch.m07.ieee',
  title: bi('Разбор числа IEEE 754', 'Taking apart an IEEE 754 number'),
  summary: bi(
    'Тридцать два разряда числа одинарной точности: знак, восемь разрядов порядка и двадцать три разряда дроби. Щелчок по разряду меняет его, а под схемой можно записать десятичное число и увидеть, что формат хранит на самом деле.',
    'The thirty-two bits of a single-precision number: the sign, eight bits of exponent and twenty-three bits of fraction. A tap on a bit flips it, and under the drawing you can write a decimal number and see what the format actually stores.',
  ),
};

const bitsOf = (p: Params): { b: number; src: string } => {
  const x = String(p.x ?? 'p01');
  if (x === 'custom') return { b: Number(p.bits ?? 0) >>> 0, src: String(p.src ?? '') };
  const src = PRESETS[x] ?? '0.1';
  return { b: floatBits(parseSrc(src)), src };
};

const setBits = (api: SceneApi, b: number, src: string) => api.change({ kind: 'param', id: 'x', value: 'custom' }, { bits: b >>> 0, src });

export const ieeeScene: Scene<IState> = (() => {
  const run = (p: Params): Frame<IState>[] => {
    const { b, src } = bitsOf(p);
    const f = fields(b);
    return [0, 1, 2, 3].map((k) => {
      const s: IState = { b, f, src, k };
      return { id: `k${k}`, caption: caption(s), focus: ['sign', 'exp', 'frac', 'value'][k], state: s };
    });
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    ...IEEE_META,
    knobs: [
      { id: 'x', label: bi('Число', 'Number'), kind: 'choice', default: 'p01', options: [
        { id: 'p01', label: bi('0,1', '0.1') }, { id: 'p1', label: bi('1', '1') }, { id: 'pm25', label: bi('−2,5', '−2.5') },
        { id: 'p16m', label: bi('16 777 217', '16,777,217') }, { id: 'pnz', label: bi('−0', '−0') }, { id: 'pinf', label: bi('бесконечность', 'infinity') },
        { id: 'pnan', label: bi('NaN', 'NaN') }, { id: 'psub', label: bi('наименьшее субнормальное', 'smallest subnormal') }, { id: 'pmax', label: bi('наибольшее конечное', 'largest finite') },
        { id: 'custom', label: bi('свои разряды', 'your own bits') },
      ] },
      { id: 'bits', label: bi('Разряды', 'Bits'), kind: 'range', default: 0, hidden: true },
      { id: 'src', label: bi('Десятичная запись', 'Decimal'), kind: 'choice', default: '', hidden: true },
    ],
    asks: [{
      id: 'even',
      prompt: bi('Число 16 777 217 лежит посередине между двумя соседними числами одинарной точности, 16 777 216 и 16 777 218. Какое из них сохранит формат?', 'The number 16,777,217 lies exactly halfway between two neighbouring single-precision numbers, 16,777,216 and 16,777,218. Which one will the format store?'),
      options: [{ id: 'low', text: bi('16 777 216', '16,777,216') }, { id: 'high', text: bi('16 777 218', '16,777,218') }],
      trigger: (c) => c.kind === 'param' && c.id === 'x' && c.value === 'p16m',
      resolve: (f) => (bitsFloat((f[0] as Frame<IState>).state.b) === 16777216 ? 'low' : 'high'),
      why: bi('При ничьей IEEE 754 округляет к соседу с чётной последней цифрой мантиссы. У 16 777 216 последний разряд дроби равен 0, у 16 777 218 он равен 1, поэтому выбрано меньшее число.', 'On a tie IEEE 754 rounds to the neighbour whose last mantissa digit is even. For 16,777,216 the last fraction bit is 0, for 16,777,218 it is 1, so the smaller number is chosen.'),
    }],
    cards: {
      sign: card(bi('Знак', 'Sign'), bi('Один разряд: 0 для положительного числа, 1 для отрицательного. У нуля тоже есть знак.', 'One bit: 0 for a positive number, 1 for a negative one. Zero has a sign too.'), bi('Разряд 31.', 'Bit 31.')),
      exp: card(bi('Порядок', 'Exponent'), bi('Восемь разрядов, число без знака от 0 до 255. Настоящий порядок на 127 меньше записанного. Значения 0 и 255 зарезервированы для нуля, субнормальных чисел, бесконечностей и NaN.', 'Eight bits, an unsigned number from 0 to 255. The real exponent is 127 less than the stored one. The values 0 and 255 are reserved for zero, subnormal numbers, infinities and NaN.'), bi('Разряды 30–23.', 'Bits 30–23.')),
      frac: card(bi('Дробь', 'Fraction'), bi('Двадцать три разряда после двоичной запятой. Вместе со скрытой единицей они дают мантиссу из 24 двоичных цифр, примерно семь десятичных.', 'Twenty-three bits after the binary point. Together with the hidden one they give a mantissa of 24 binary digits, about seven decimal ones.'), bi('Разряды 22–0.', 'Bits 22–0.')),
      value: card(bi('Значение', 'Value'), bi('Точное десятичное значение сохранённых разрядов. Оно часто отличается от записанного числа: формат хранит только числа вида целое × степень двойки.', 'The exact decimal value of the stored bits. It often differs from the number written: the format stores only numbers of the form integer × power of two.'), bi('Модель считает его без округления.', 'The model computes it without rounding.')),
      bit: card(bi('Разряд', 'A bit'), bi('Щелчок меняет разряд, и модель заново читает все поля.', 'A tap flips the bit, and the model reads every field again.'), bi('Щелчок по клетке.', 'A tap on a cell.')),
      hex: card(bi('Шестнадцатеричная запись', 'Hexadecimal'), bi('Те же 32 разряда, по четыре на цифру. Так их показывают отладчики.', 'The same 32 bits, four per digit. Debuggers show them this way.'), bi('Модуль 7, урок о системах счисления.', 'Module 7, the lesson on number bases.')),
    },
    autoplay: true,
    firstTouch: 'knob-x',
    firstTouchLabel: bi('Выберите другое число', 'Pick another number'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 230 }),
    run,
    tap(id, _p, api, f) {
      const m = /^bit-(\d+)$/.exec(id);
      if (!m || !api || !f) return null;
      setBits(api, f.state.b ^ (2 ** Number(m[1])), '');
      return true;
    },
    below(f, _p, api) {
      const input = h('input.m7-dec', { type: 'text', inputmode: 'decimal', 'aria-label': t(bi('Десятичное число', 'Decimal number')), placeholder: '0.1', value: f.state.src }) as HTMLInputElement;
      const go = () => { const x = parseSrc(input.value); if (Number.isNaN(x) && input.value.trim() !== 'NaN') return; setBits(api, floatBits(x), input.value.trim()); };
      input.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') go(); });
      return h('div.dx-below', {},
        h('h5', {}, t(bi('Записать десятичное число', 'Write a decimal number'))),
        h('div.m7-decrow', {}, input, h('button.btn', { type: 'button', onclick: go }, t(bi('Записать', 'Store')))));
    },
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      for (let i = 31; i >= 0; i--) {
        const pos = 31 - i;
        const x = 10 + pos * 19 + (pos >= 1 ? 6 : 0) + (pos >= 9 ? 6 : 0);
        const role = i === 31 ? 'sign' : i >= 23 ? 'exp' : 'frac';
        const lit = [['sign'], ['exp'], ['frac'], ['sign', 'exp', 'frac']][s.k].includes(role);
        out.push({ key: `bit-${i}`, kind: 'm7-cell', x, y: 40, w: 17, h: 26, label: String((s.b >>> i) & 1), sub: i === 31 || i === 23 || i === 30 || i === 22 || i === 0 ? String(i) : undefined, props: { role: lit ? role : 'off' }, card: 'bit' });
      }
      out.push({ key: 'sign', kind: 'text', x: 4, y: 12, w: 40, label: t(bi('знак', 'sign')), props: { size: 'small' }, card: 'sign' });
      out.push({ key: 'exp', kind: 'text', x: 40, y: 12, w: 150, label: t(fmt(bi('порядок {x}', 'exponent {x}'), { x: s.f.exp })), props: { size: 'small' }, card: 'exp' });
      out.push({ key: 'frac', kind: 'text', x: 200, y: 12, w: 300, label: t(bi('дробь, 23 разряда', 'fraction, 23 bits')), props: { size: 'small' }, card: 'frac' });
      out.push({ key: 'hex', kind: 'text', x: 10, y: 96, w: 300, label: `0x${(s.b >>> 0).toString(16).toUpperCase().padStart(8, '0')}`, props: { size: 'small', mono: true }, card: 'hex' });
      const formula = s.f.kind === 'normal'
        ? `(−1)^${s.f.sign} × 1.${(s.f.frac >>> 0).toString(2).padStart(23, '0').replace(/0+$/, '') || '0'}₂ × 2^${String(s.f.exp - 127).replace('-', '−')}`
        : s.f.kind === 'subnormal' ? `(−1)^${s.f.sign} × 0.${s.f.frac.toString(2).padStart(23, '0').replace(/0+$/, '')}₂ × 2^−126` : s.f.kind === 'zero' ? (s.f.sign ? '−0' : '+0') : s.f.kind === 'inf' ? (s.f.sign ? '−∞' : '+∞') : 'NaN';
      out.push({ key: 'formula', kind: 'text', x: 10, y: 124, w: 620, label: formula, props: { size: 'small', mono: true }, state: s.k === 3 ? 'ok' : 'muted', card: 'value' });
      out.push({ key: 'value', kind: 'text', x: 10, y: 156, w: 620, label: `= ${exactDecimal(s.b)}`, props: { size: 'big', mono: true }, state: s.k === 3 ? undefined : 'muted', card: 'value' });
      if (s.src) out.push({ key: 'src', kind: 'text', x: 10, y: 194, w: 620, label: t(fmt(bi('записано: {x}', 'written: {x}'), { x: s.src })), props: { size: 'small', mono: true }, state: 'muted', card: 'value' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[0].state;
      if (c.kind === 'param' && c.id === 'x') return fmt(bi('Модель прочитала новые разряды: 0x{h}.', 'The model has read the new bits: 0x{h}.'), { h: (s.b >>> 0).toString(16).toUpperCase().padStart(8, '0') });
      return null;
    },
    jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
    done: bi('Запишите 0.1 и 0.2 и посмотрите, что формат хранит вместо них. Выберите 16 777 217 и проверьте, куда ушло округление. Щёлкните по старшему разряду порядка у числа 1 и посмотрите, как оно станет огромным.', 'Write 0.1 and 0.2 and see what the format stores instead. Pick 16,777,217 and check which way the rounding went. Tap the top exponent bit of the number 1 and see it become huge.'),
  };
})();
