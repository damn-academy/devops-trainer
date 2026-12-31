// csintro.float32 — «Плавающая точка» (plan, module 3, lesson 3.4). Thirty-
// two lamps split into the sign, the exponent and the fraction of a binary32
// number. The learner types a decimal number; the model finds the nearest
// number the 32 lamps can hold, prints its exact decimal value (computed with
// BigInt, so nothing is rounded on the way) and the error. A number line
// shows how far apart neighbouring representable numbers are, and the knob
// «exponent» walks along the powers of two to show the gap growing with the
// size of the numbers. Python uses binary64; the caption says so.

import { h } from '../../../../core/dom';
import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface F32 {
  input: string;
  bits: number;
  sign: number;
  exp: number;
  frac: number;
  /** The exact decimal value of the stored number. */
  exact: string;
  /** |input − stored|, exact decimal. */
  error: string;
  /** The binary expansion of the input: the first digits after the point and whether it ends. */
  binary: { int: string; frac: string; ends: boolean };
}

/** A decimal string as an integer and a power of ten: "0.1" → [1n, 1]. */
export function parseDec(s: string): [bigint, number] | null {
  const m = /^\s*(-?)(\d*)(?:[.,](\d*))?(?:e([-+]?\d+))?\s*$/i.exec(s);
  if (!m || (!m[2] && !m[3])) return null;
  const digits = (m[2] || '') + (m[3] || '');
  let scale = (m[3] || '').length - Number(m[4] || 0);
  let n = BigInt(digits || '0');
  if (scale < 0) { n *= 10n ** BigInt(-scale); scale = 0; }
  return [m[1] ? -n : n, scale];
}

export function fmtDec(n: bigint, scale: number): string {
  const neg = n < 0n;
  let s = (neg ? -n : n).toString();
  if (scale > 0) {
    s = s.padStart(scale + 1, '0');
    s = `${s.slice(0, s.length - scale)}.${s.slice(s.length - scale)}`.replace(/\.?0+$/, '');
  }
  return (neg ? '-' : '') + s;
}

export function f32bits(x: number): number {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, x);
  return dv.getUint32(0);
}

/** The exact value of a finite binary32 number as [integer, power of ten]. */
export function exactOf(bits: number): [bigint, number] {
  const sign = bits >>> 31 ? -1n : 1n;
  const e = (bits >>> 23) & 255;
  const f = bits & 0x7fffff;
  const m = BigInt(e === 0 ? f : f | 0x800000);
  const k = (e === 0 ? 1 : e) - 127 - 23;
  if (k >= 0) return [sign * m * 2n ** BigInt(k), 0];
  return [sign * m * 5n ** BigInt(-k), -k];
}

function binaryOf(n: bigint, scale: number, digits = 40): F32['binary'] {
  const a = n < 0n ? -n : n;
  const den = 10n ** BigInt(scale);
  const int = (a / den).toString(2);
  let r = a % den;
  let frac = '';
  for (let i = 0; i < digits && r > 0n; i++) {
    r *= 2n;
    frac += r >= den ? '1' : '0';
    if (r >= den) r -= den;
  }
  return { int, frac, ends: r === 0n };
}

export function analyse(input: string): F32 | null {
  const d = parseDec(input);
  if (!d) return null;
  const x = Number(input.replace(',', '.'));
  if (!Number.isFinite(x) || Math.abs(x) > 3.4e38) return null;
  const bits = f32bits(Math.fround(x));
  const [en, es] = exactOf(bits);
  const q = Math.max(es, d[1]);
  const diff = en * 10n ** BigInt(q - es) - d[0] * 10n ** BigInt(q - d[1]);
  return {
    input: fmtDec(d[0], d[1]),
    bits,
    sign: bits >>> 31,
    exp: (bits >>> 23) & 255,
    frac: bits & 0x7fffff,
    exact: fmtDec(en, es),
    error: fmtDec(diff < 0n ? -diff : diff, q),
    binary: binaryOf(d[0], d[1]),
  };
}

/** A long exact decimal cut for a caption: the first 30 significant digits, with … when cut. */
export function cut(s: string, n = 30): string {
  let seen = false, count = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch < '0' || ch > '9') continue;
    if (!seen && ch !== '0') seen = true;
    if (seen && ++count >= n && i < s.length - 1) return `${s.slice(0, i + 1)}…`;
  }
  return s;
}

/** The gap between neighbouring binary32 numbers in [2^e, 2^(e+1)). */
export const gapAt = (e: number) => 2 ** (e - 23);

export function floatRun(p: Params): Frame<F32>[] {
  const a = analyse(String(p.num ?? '0.1')) ?? analyse('0.1')!;
  const e = a.exp - 127;
  const frames: Frame<F32>[] = [
    { id: 'input', focus: 'number', state: a, caption: a.binary.ends
      ? fmt(bi('В двоичной записи число {x} выглядит как {b}: дробная часть конечна, и такое число лампы могут хранить точно, если хватит разрядов.', 'In binary the number {x} is {b}: the fractional part ends, and the lamps can hold such a number exactly if there are enough places.'), { x: a.input, b: `${a.binary.int}.${a.binary.frac || '0'}` })
      : fmt(bi('Число {x} в двоичной записи никогда не кончается: {b}… Цифры повторяются без конца, как у 1/3 в десятичной записи, поэтому где-то их придётся обрезать.', 'The number {x} in binary never ends: {b}… The digits repeat for ever, like 1/3 in decimal, so they will have to be cut somewhere.'), { x: a.input, b: `${a.binary.int}.${a.binary.frac.slice(0, 28)}` }) },
    { id: 'sign', focus: 'sign', state: a, caption: fmt(bi('Первая лампа хранит знак числа, и сейчас в ней {s}: ноль означает плюс, а единица означает минус.', 'The first lamp holds the sign of the number, and now it holds {s}: zero means plus, and one means minus.'), { s: a.sign }) },
    { id: 'exp', focus: 'exp', state: a, caption: fmt(bi('Следующие 8 ламп хранят порядок, то есть показывают, куда поставить двоичную точку. В них записано {E}; из этого числа вычитают 127, получается {e}, и значит, число лежит между 2^{e} и 2^{e1}.', 'The next 8 lamps are the exponent, that is, where to put the binary point. It holds {E}; 127 is subtracted from it, giving {e}: the number lies between 2^{e} and 2^{e1}.'), { E: a.exp, e, e1: e + 1 }) },
    { id: 'frac', focus: 'frac', state: a, caption: bi('Последние 23 лампы хранят мантиссу, то есть двоичные цифры числа после первой единицы, которую называют ведущей. Ведущая единица не хранится, она подразумевается. Цифры, которые не поместились в 23 лампы, округлены.', 'The last 23 lamps are the fraction: the binary digits of the number after the leading one. The leading one itself is not stored; it is implied. Digits that did not fit into 23 lamps are rounded.') },
    { id: 'nearest', focus: 'exact', state: a, caption: a.error === '0'
      ? fmt(bi('Лампы хранят ровно {x}: ошибки нет.', 'The lamps hold exactly {x}: there is no error.'), { x: a.exact })
      : fmt(bi('Лампы хранят не {x}, а ближайшее к нему представимое число {v}. Разница {d} и есть ошибка округления, и она появилась ещё до всяких вычислений.', 'The lamps hold not {x} but the nearest representable number {v}. The difference {d} is the rounding error, and it appeared before any calculation.'), { x: a.input, v: cut(a.exact), d: cut(a.error, 6) }) },
  ];
  const k = Number(p.e ?? e);
  frames.push({ id: 'line', focus: 'line', state: a, caption: fmt(bi('Между 2^{k} и 2^{k1} помещается одно и то же число представимых чисел, 2²³, поэтому шаг между соседями равен 2^{k} / 2²³ = {g}. Чем больше числа, тем реже они стоят: точность остаётся одинаковой в значащих цифрах, а не в абсолютной величине. Python хранит дробные числа так же, только в 64 битах (binary64), и шаг у него в 2²⁹ раз мельче.', 'Between 2^{k} and 2^{k1} there is the same number of representable numbers, 2²³, so the step between neighbours is 2^{k} / 2²³ = {g}. The larger the numbers, the sparser they stand: the precision stays the same in significant digits, not in absolute size. Python stores fractional numbers the same way, only in 64 bits (binary64), and its step is 2²⁹ times finer.'), { k, k1: k + 1, g: gapAt(k).toPrecision(4) }) });
  return frames;
}

export const PRESETS = ['0.1', '0.5', '0.3', '100.7', '16777217', '3.14159'];

export const floatScene: Scene<F32> = {
  id: 'csintro.float32',
  title: bi('Плавающая точка', 'Floating point'),
  summary: bi(
    'Тридцать две лампы числа binary32: знак, порядок и мантисса. Модель находит ближайшее к вашему числу число, которое лампы могут хранить, показывает его точное десятичное значение и ошибку, а числовая ось показывает, как с ростом чисел растёт расстояние между соседними представимыми числами.',
    'The thirty-two lamps of a binary32 number: the sign, the exponent and the fraction. The model finds the number nearest to yours that the lamps can hold, shows its exact decimal value and the error, and a number line shows how the gap between neighbouring representable numbers grows with their size.'),
  legend: [
    { cls: 'sw-err', text: bi('знак (1 лампа)', 'sign (1 lamp)') },
    { cls: 'sw-given', text: bi('порядок (8 ламп)', 'exponent (8 lamps)') },
    { cls: 'sw-ok', text: bi('мантисса (23 лампы)', 'fraction (23 lamps)') },
    { cls: 'sw-warn', text: bi('горящая лампа означает бит 1', 'a lit lamp is the bit 1') },
  ],
  knobs: [
    { id: 'num', label: bi('Число', 'Number'), kind: 'choice', default: '0.1', hidden: true },
    { id: 'e', label: bi('Порядок на оси: показать числа от 2^e до 2^(e+1)', 'Exponent on the line: show the numbers from 2^e to 2^(e+1)'), kind: 'range', default: -4, min: -10, max: 30, step: 1 },
  ],
  asks: [
    {
      id: 'big',
      prompt: bi('Ось переходит к числам около 2²⁴ = 16 777 216. Каким станет шаг между соседними представимыми числами?', 'The line moves to numbers around 2²⁴ = 16,777,216. What will the step between neighbouring representable numbers be?'),
      options: [{ id: '2', text: bi('2: нечётные числа там уже не представимы', '2: odd numbers are no longer representable there') }, { id: 'tiny', text: bi('Такой же крошечный, как у 0,1', 'As tiny as near 0.1') }, { id: '1', text: bi('Ровно 1', 'Exactly 1') }],
      trigger: (c) => c.kind === 'param' && c.id === 'e' && Number(c.value) === 24,
      resolve: () => (gapAt(24) === 2 ? '2' : '1'),
      why: bi('В каждом отрезке от 2^e до 2^(e+1) одинаково много чисел, 2²³. Отрезок от 2²⁴ до 2²⁵ длиной 2²⁴ делится на 2²³ шагов по 2.', 'Each stretch from 2^e to 2^(e+1) holds equally many numbers, 2²³. The stretch from 2²⁴ to 2²⁵, 2²⁴ long, splits into 2²³ steps of 2.'),
    },
  ],
  cards: {
    number: { title: bi('Ваше число', 'Your number'), what: bi('Десятичное число, которое нужно записать. Под ним показано начало его двоичной записи: у большинства десятичных дробей она бесконечна.', 'The decimal number to be written. Under it, the beginning of its binary expansion: for most decimal fractions it is infinite.'), who: bi('Число вписывают в поле под схемой.', 'The number is typed into the field under the diagram.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    sign: { title: bi('Знак', 'Sign'), what: bi('Одна лампа: 0 означает, что число положительное, а 1 означает, что оно отрицательное.', 'One lamp: 0 means the number is positive, and 1 means it is negative.'), who: bi('Знак хранится в старшем из 32 битов.', 'The sign is stored in the highest of the 32 bits.'), whoLabel: bi('Где в числе', 'Where in the number') },
    exp: { title: bi('Порядок', 'Exponent'), what: bi('Восемь ламп говорят, на сколько разрядов сдвинуть двоичную точку. Порядок хранится со сдвигом 127, чтобы обходиться без знака: 127 означает 2⁰, а 130 означает 2³.', 'Eight lamps tell by how many places to move the binary point. The exponent is stored with an offset of 127 so as to need no sign: 127 means 2⁰, and 130 means 2³.'), who: bi('Порядок занимает биты со 2-го по 9-й, если считать слева.', 'The exponent takes bits 2 to 9, counting from the left.'), whoLabel: bi('Где в числе', 'Where in the number') },
    frac: { title: bi('Мантисса', 'Fraction'), what: bi('Двадцать три лампы хранят двоичные цифры после ведущей единицы. Число этих ламп задаёт точность: около семи десятичных значащих цифр в binary32 и около шестнадцати в binary64, которым пользуется Python.', 'Twenty-three lamps hold the binary digits after the leading one. Their count sets the precision: about seven significant decimal digits in binary32 and about sixteen in binary64, which Python uses.'), who: bi('Мантисса занимает последние 23 бита.', 'The fraction takes the last 23 bits.'), whoLabel: bi('Где в числе', 'Where in the number') },
    exact: { title: bi('Что хранится на самом деле', 'What is really stored'), what: bi('Точное десятичное значение числа в лампах и его отличие от вашего числа. Это значение можно получить и в Python: `from decimal import Decimal; Decimal(0.1)` печатает точное значение binary64.', 'The exact decimal value of the number in the lamps and how it differs from yours. Python can show it too: `from decimal import Decimal; Decimal(0.1)` prints the exact binary64 value.'), who: bi('Модель считает это значение целыми числами, без округлений.', 'The model computes it with whole numbers, without rounding.'), whoLabel: bi('Как получено', 'How it is obtained') },
    line: { title: bi('Числовая ось', 'The number line'), what: bi('Отрезок от 2^e до 2^(e+1) и засечки представимых чисел на нём, прореженные для рисунка. Подпись над осью показывает настоящий шаг между соседними числами.', 'The stretch from 2^e to 2^(e+1) with ticks of representable numbers, thinned out for the drawing. The label above the line shows the real step between neighbouring numbers.'), who: bi('Отрезок выбирают ручкой «Порядок на оси».', 'The stretch is chosen with the knob “Exponent on the line”.'), whoLabel: bi('Как управлять', 'How to control it') },
  },
  size: (n) => (n ? { w: 380, h: 420 } : { w: 860, h: 330 }),
  run: (p) => floatRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const a = f.state;
    const step = f.id;
    g.append(el('number', floatScene, '', text(20, 26, a.input, 'dx-big dx-mono'), text(20, 46, `= ${a.binary.int}.${a.binary.frac.slice(0, n ? 24 : 40)}${a.binary.ends ? '' : '…'}₂`, 'dx-mono dx-small dx-muted')));
    const lw = n ? 19 : 22, perRow = n ? 16 : 32;
    const lamp = (i: number): [number, number] => [20 + (i % perRow) * lw, 70 + Math.floor(i / perRow) * 40];
    const groups: [string, number, number, string][] = [['sign', 0, 1, 'box-err'], ['exp', 1, 9, 'box-ns'], ['frac', 9, 32, 'box-ok']];
    for (const [id, from, to, cls] of groups) {
      const grp = el(id, floatScene, '');
      for (let i = from; i < to; i++) {
        const [x, y] = lamp(i);
        if (step === id) grp.append(rect(x - 2, y - 3, lw, 26, cls, 2));
        grp.append(rect(x, y, lw - 4, 20, (a.bits >>> (31 - i)) & 1 ? 'box-warn' : 'box', 3));
      }
      const [x0, y0] = lamp(from);
      grp.append(text(x0, y0 + 34, t(id === 'sign' ? bi('з', 's') : id === 'exp' ? bi(`порядок ${a.exp}`, `exp ${a.exp}`) : bi('мантисса', 'fraction')), 'dx-small dx-muted'));
      g.append(grp);
    }
    const by = n ? 170 : 140;
    if (['nearest', 'line'].includes(step)) {
      g.append(el('exact', floatScene, '',
        text(20, by, t(bi('хранится точно:', 'stored exactly:')), 'dx-small dx-muted'),
        text(20, by + 18, cut(a.exact, n ? 26 : 50), 'dx-mono dx-small'),
        text(20, by + 40, t(bi('ошибка:', 'error:')), 'dx-small dx-muted'),
        text(20, by + 58, a.error === '0' ? '0' : cut(a.error, n ? 18 : 30), `dx-mono dx-small${a.error === '0' ? '' : ' dx-errt'}`)));
    }
    if (step === 'line') {
      const k = Number(v.p.e ?? -4);
      const ly = n ? 330 : 260, lx = 20, W = n ? 340 : 800;
      const grp = el('line', floatScene, '', line([lx, ly], [lx + W, ly], 'wire'));
      for (let i = 0; i <= 32; i++) grp.append(line([lx + (i * W) / 32, ly - (i % 8 ? 5 : 10)], [lx + (i * W) / 32, ly + (i % 8 ? 5 : 10)], 'wire-thin'));
      grp.append(text(lx, ly + 26, `2^${k}`, 'dx-mono dx-small'), text(lx + W, ly + 26, `2^${k + 1}`, 'dx-mono dx-small', 0, 'end'),
        text(lx + W / 2, ly - 18, t(fmt(bi('шаг между соседями: {g}', 'step between neighbours: {g}'), { g: gapAt(k).toPrecision(4) })), 'dx-small', 0, 'middle'));
      g.append(grp);
    }
  },
  below(_f, p, api) {
    const set = (val: string) => { if (analyse(val)) api.change({ kind: 'param', id: 'num', value: val.replace(',', '.') }); };
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Число для записи (чтобы записать его, нажмите Enter)', 'Number to write (press Enter to write it)'))),
      h('div.dx-cmds', {},
        h('input.dx-text', { type: 'text', inputmode: 'decimal', value: String(p.num ?? '0.1'), 'aria-label': t(bi('Десятичное число', 'Decimal number')), 'data-dx-key': 'f-num', onchange: (e: Event) => set((e.target as HTMLInputElement).value) }),
        ...PRESETS.map((x) => h('button.btn.small', { type: 'button', 'data-dx-key': `f-${x}`, 'aria-pressed': String(p.num === x), onclick: () => set(x) }, x))));
  },
  delta(_a, next, c) {
    if (c.kind === 'param' && c.id === 'num') {
      const a = next[0].state;
      return a.error === '0' ? fmt(bi('Число {x} поместилось в лампы точно.', 'The number {x} fits into the lamps exactly.'), { x: a.input }) : fmt(bi('Число {x} не помещается в лампы точно, поэтому в них хранится ближайшее к нему представимое число.', 'The number {x} does not fit into the lamps exactly, so they store the nearest representable number.'), { x: a.input });
    }
    if (c.kind === 'param' && c.id === 'e') return fmt(bi('Ось перешла к числам от 2^{k} до 2^{k1}, и шаг между соседями стал {g}.', 'The line moved to the numbers from 2^{k} to 2^{k1}, and the step between neighbours became {g}.'), { k: Number(c.value), k1: Number(c.value) + 1, g: gapAt(Number(c.value)).toPrecision(4) });
    return null;
  },
  jump: (c, frames) => (c.kind === 'param' && c.id === 'e' ? frames.length - 1 : c.kind === 'param' && c.id === 'num' ? frames.findIndex((f) => f.id === 'nearest') : undefined),
  done: bi('Запишите 16777217 и посмотрите, что хранится на самом деле, а затем поставьте ось на порядок 24 и сравните шаг с ошибкой.', 'Write 16777217 and see what is really stored, then set the line to exponent 24 and compare the step with the error.'),
};
