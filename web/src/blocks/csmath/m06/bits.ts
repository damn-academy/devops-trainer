// csmath.m06.bits — «Лента битов показателя» (lesson 6.4). The exponent e
// as a binary tape. Going left to right, every step squares the running
// value and, if the bit is 1, multiplies it by the base; the value is kept
// modulo 1000 (the last three digits). A counter of multiplications stands
// next to the counter of «multiplying in a row», e − 1. For an exponent of
// 2048 bits the second counter is a number of 617 digits. The break «забыли
// возвести в квадрат» skips the squaring, and the result no longer matches.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { fastCount, powmod } from './logic';
import '../csmath.css';
import { sup } from '../shared';

export const EXPONENTS = ['13', '100', '1000', '65537', '2048bit'];
const BIG = (1n << 2048n) - 1n;
const N = 1000n;

export interface BitsState {
  base: number;
  bits: string;
  /** How many bits have been read. */
  read: number;
  value: number;
  mults: number;
  /** e − 1 as decimal digits. */
  naive: string;
  truth: number;
  nosquare: boolean;
}

const expOf = (id: string): bigint => (id === '2048bit' ? BIG : BigInt(id));

export function bitsRun(p: Params, broken: Set<string>): Frame<BitsState>[] {
  const base = Number(p.base) || 3;
  const e = expOf(String(p.e ?? '13'));
  const bits = e.toString(2);
  const nosquare = broken.has('nosquare');
  const truth = Number(powmod(BigInt(base), e, N));
  const naive = (e - 1n).toString();
  const frames: Frame<BitsState>[] = [{ id: 'start', caption: fmt(bi('Показатель e = {e} в двоичной записи: {len} {ln}. Значение держим по модулю 1000, то есть храним последние три цифры {b}ᵉ.', 'The exponent e = {e} in binary: {len} bits. The value is kept modulo 1000, that is, we keep the last three digits of {b}ᵉ.'), { e: bits.length > 20 ? '2²⁰⁴⁸ − 1' : e.toString(), len: String(bits.length), ln: pluralRu(bits.length, ['бит', 'бита', 'битов']), b: String(base) }), focus: 'tape', state: { base, bits, read: 0, value: 1, mults: 0, naive, truth, nosquare } }];
  let v = 1n, mults = 0;
  const show = bits.length <= 20 ? [...Array(bits.length).keys()] : [0, 1, 2, 3, bits.length - 2, bits.length - 1];
  for (let i = 0; i < bits.length; i++) {
    if (i > 0 && !nosquare) { v = (v * v) % N; mults++; }
    if (bits[i] === '1') { if (i === 0) v = BigInt(base) % N; else { v = (v * BigInt(base)) % N; mults++; } }
    if (!show.includes(i)) continue;
    const last = i === bits.length - 1;
    frames.push({
      id: `bit-${i}`,
      caption: last
        ? nosquare
          ? fmt(bi('Все биты прочитаны, но без возведения в квадрат каждый бит прибавил к показателю единицу, а не удвоил прочитанное: получилось {v}, а настоящие последние цифры — {tr}.', 'All bits are read, but without squaring each bit added one to the exponent instead of doubling what was read: the result is {v}, while the true last digits are {tr}.'), { v: String(v).padStart(3, '0'), tr: String(truth).padStart(3, '0') })
          : fmt(bi('Все биты прочитаны: {b}ᵉ оканчивается на {v}. Умножений понадобилось {m}, а при умножении подряд их было бы {nv}.', 'All {len} bits are read: {b}ᵉ ends in {v}. It took {m} multiplications, while multiplying in a row would take {nv}.'), { len: String(bits.length), b: String(base), v: String(v).padStart(3, '0'), m: String(mults), nv: naive.length > 12 ? t(bi(`число из ${naive.length} цифр`, `a number of ${naive.length} digits`)) : naive })
        : fmt(bi('Бит {i} равен {bit}: {sq}{mul}. Прочитанная часть показателя удвоилась{plus}.', 'Bit {i} is {bit}: {sq}{mul}. The part of the exponent read so far has doubled{plus}.'), { i: String(i + 1), bit: bits[i], sq: i === 0 ? t(bi('начинаем с основания', 'start from the base')) : nosquare ? t(bi('квадрат пропущен', 'the squaring is skipped')) : t(bi('возводим в квадрат', 'square')), mul: bits[i] === '1' && i > 0 ? t(bi(' и умножаем на основание', ' and multiply by the base')) : '', plus: bits[i] === '1' && i > 0 ? t(bi(' и выросла на 1', ' and grown by 1')) : '' }),
      focus: last ? 'count' : 'tape',
      state: { base, bits, read: i + 1, value: Number(v), mults, naive, truth, nosquare },
    });
  }
  return frames;
}

export const bitsScene: Scene<BitsState> = {
  id: 'csmath.m06.bits',
  title: bi('Лента битов показателя', 'The tape of exponent bits'),
  summary: bi(
    'Лента — показатель степени в двоичной записи, прочитанные биты окрашены. Под лентой текущее значение степени по модулю 1000. Справа два счётчика: сколько умножений сделал алгоритм и сколько понадобилось бы, если умножать на основание подряд.',
    'The tape is the exponent in binary, and the bits read so far are shaded. Under the tape is the current value of the power modulo 1000. On the right are two counters: how many multiplications the algorithm has made and how many it would take to multiply by the base in a row.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('прочитанный бит 1: квадрат и умножение', 'a bit 1 read: square and multiply') },
    { cls: 'sw-run', text: bi('прочитанный бит 0: только квадрат', 'a bit 0 read: square only') },
    { cls: 'sw-idle', text: bi('ещё не прочитано', 'not read yet') },
  ],
  knobs: [
    { id: 'e', label: bi('Показатель e', 'Exponent e'), kind: 'choice', default: '13', options: EXPONENTS.map((x) => ({ id: x, label: x === '2048bit' ? bi('2²⁰⁴⁸ − 1 (2048 битов)', '2²⁰⁴⁸ − 1 (2048 bits)') : bi(x, x) })) },
    { id: 'base', label: bi('Основание', 'Base'), kind: 'choice', default: '3', options: ['2', '3', '7'].map((x) => ({ id: x, label: bi(x, x) })) },
  ],
  breaks: [{ id: 'nosquare', label: bi('Забыли возвести в квадрат: только умножения на основание', 'Forgot to square: only multiplications by the base') }],
  breakTitle: bi('Сломайте алгоритм', 'Break the algorithm'),
  asks: [
    {
      id: 'thousand',
      prompt: bi('Показатель 1000 — это 10 битов, из них шесть единиц. Сколько умножений понадобится?', 'The exponent 1000 has 10 bits, six of them ones. How many multiplications will it take?'),
      options: [{ id: '14', text: bi('14', '14') }, { id: '999', text: bi('999', '999') }, { id: '10', text: bi('10', '10') }],
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'e' && c.value === '1000' && !broken?.has('nosquare'),
      resolve: (f) => String(f[f.length - 1].state.mults),
      why: bi('Девять возведений в квадрат, по одному на каждый бит после первого, и пять умножений на основание, по одному на каждую единицу после первой: 9 + 5 = 14.', 'Nine squarings, one for every bit after the first, and five multiplications by the base, one for every one after the first: 9 + 5 = 14.'),
    },
  ],
  cards: {
    tape: { title: bi('Лента битов', 'The tape of bits'), what: bi('Показатель в двоичной записи. Прочитать ещё один бит — значит удвоить прочитанную часть показателя и, если бит равен 1, прибавить единицу.', 'The exponent in binary. Reading one more bit means doubling the part of the exponent read so far and, if the bit is 1, adding one.'), who: bi('Ручка «Показатель e».', 'The knob Exponent e.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Счётчики умножений', 'The multiplication counters'), what: bi('Быстрый способ делает не больше двух умножений на бит, то есть растёт как число битов. Умножение подряд делает e − 1 умножений.', 'The fast way makes at most two multiplications per bit, so it grows like the number of bits. Multiplying in a row makes e − 1 multiplications.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'knob-e',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 300 } : { w: 760, h: 240 }),
  run: bitsRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const L = s.bits.length;
    const shown = L <= 20 ? s.bits : `${s.bits.slice(0, 6)}…${s.bits.slice(-6)}`;
    const readShown = L <= 20 ? s.read : s.read <= 6 ? s.read : s.read >= L - 6 ? 7 + (s.read - (L - 6)) : 7;
    const cw = Math.min(34, (nw ? 340 : 560) / shown.length);
    const tape = el('tape', bitsScene, f.focus === 'tape' ? 'dx-focus' : '');
    shown.split('').forEach((ch, i) => {
      const done = i < readShown;
      tape.append(rect(20 + i * cw, 30, cw - 2, 34, ch === '…' ? 'cm-sq-b' : !done ? 'cm-sq-a' : ch === '1' ? 'box box-ok' : 'box box-proc', 3));
      tape.append(text(20 + i * cw + (cw - 2) / 2, 53, ch, 'dx-mono', 0, 'middle'));
    });
    g.append(tape);
    const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const pre = s.read === 0 ? '0' : L <= 20 ? String(parseInt(s.bits.slice(0, s.read), 2)) : '';
    const powText = pre !== '' ? `${s.base}${pre.split('').map((d) => SUP[Number(d)]).join('')} mod 1000 = ${String(s.value).padStart(3, '0')}` : t(fmt(bi('{b} в степени прочитанной части, mod 1000 = {v}', '{b} to the power read so far, mod 1000 = {v}'), { b: String(s.base), v: String(s.value).padStart(3, '0') }));
    g.append(text(20, 100, powText, 'dx-big dx-mono'));
    const nv = s.naive;
    const cx = nw ? 20 : 20, cy = nw ? 150 : 150;
    g.append(el('count', bitsScene, f.focus === 'count' ? 'dx-focus' : '',
      text(cx, cy, t(fmt(bi('умножений по битам: {m}', 'multiplications by bits: {m}'), { m: String(s.mults) })), 'dx-big'),
      text(cx, cy + 32, t(fmt(bi('умножений подряд: {n}', 'multiplications in a row: {n}'), { n: nv.length > 14 ? t(bi(`≈ ${nv[0]},${nv.slice(1, 3)}·10${sup(nv.length - 1)}`, `≈ ${nv[0]}.${nv.slice(1, 3)}·10${sup(nv.length - 1)}`)) : nv })), 'dx-small')));
    if (s.read === L) g.append(text(cx, cy + 62, t(fmt(bi('по формуле: {c}; pow(a, e, 1000) = {tr}', 'by the formula: {c}; pow(a, e, 1000) = {tr}'), { c: String(fastCount(BigInt('0b' + s.bits))), tr: String(s.truth).padStart(3, '0') })), `dx-small ${s.nosquare && s.value !== s.truth ? 'dx-errt' : 'dx-muted'}`));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Битов {l}, умножений {m}.', '{l} bits, {m} multiplications.'), { l: String(s.bits.length), m: String(s.mults) });
  },
  done: bi('Сравните показатели 100 и 1000: битов стало на три больше, а умножений — лишь на несколько. Выберите 2048 битов и посмотрите на второй счётчик. Затем включите поломку и сравните ответ с pow.', 'Compare the exponents 100 and 1000: there are three more bits, and only a few more multiplications. Choose 2048 bits and look at the second counter. Then turn on the break and compare the answer with pow.'),
};
