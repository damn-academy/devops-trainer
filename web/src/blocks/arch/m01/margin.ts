// arch.m01.margin — «Почему два уровня, а не десять» (lesson
// arch.bits-and-switches). A sender puts symbols on a long wire as voltages,
// interference on the wire shifts each voltage up or down, and a receiver
// reads the voltage against its bands. With two levels (0.5 V for 0, 4.5 V
// for 1) the receiver reads everything below 1.5 V as 0, everything above
// 3.5 V as 1 and the strip between as unreadable, so a shift of up to 1 V
// changes nothing: that is the noise margin. With ten levels on the same
// 0–5 V each digit gets a band 0.5 V wide, a shift of more than 0.25 V moves
// the voltage into the next band, and the receiver reads a wrong digit
// without any sign of trouble. The interference is a fixed pattern of
// shifts scaled by the knob, so every run is the same for the same knobs.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import '../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../deep/explainers/kit';
import './kinds';
import type { Band } from './kinds';
import { dec, volts } from './util';

/** The fixed pattern of shifts, as a fraction of the interference knob: a 0 is pushed up, a 1 pushed down. */
export const SHIFTS = [0.9, -0.7, 0.4, -1.0, 0.8, -0.3, 1.0, -0.9];
export const BITS = [0, 1, 0, 1, 0, 1, 0, 1];
export const DIGITS = [3, 1, 4, 1, 5, 9, 2, 6];
/** The two levels: the voltage of 0 and of 1, and the receiver's limits (below LOW is 0, above HIGH is 1). */
export const TWO = { v0: 0.5, v1: 4.5, low: 1.5, high: 3.5 };
const MAX = 5;

export interface MState {
  levels: 2 | 10;
  noise: number;
  /** Symbols sent so far. */
  n: number;
  sent: number[];
  volts: number[];
  /** What the receiver read: a digit, or null for a voltage it cannot trust. */
  read: (number | null)[];
}

/** The voltage the sender puts on the wire for a symbol. */
export const level = (levels: 2 | 10, sym: number): number => (levels === 2 ? (sym ? TWO.v1 : TWO.v0) : 0.25 + sym * 0.5);

/** What the receiver reads from a voltage. */
export function receive(levels: 2 | 10, v: number): number | null {
  if (levels === 2) return v <= TWO.low ? 0 : v >= TWO.high ? 1 : null;
  return Math.max(0, Math.min(9, Math.floor(v / 0.5)));
}

export const bands = (levels: 2 | 10): Band[] =>
  levels === 2
    ? [{ from: 0, to: TWO.low, label: '0', cls: '0' }, { from: TWO.low, to: TWO.high, label: '?', cls: 'bad' }, { from: TWO.high, to: MAX, label: '1', cls: '1' }]
    : Array.from({ length: 10 }, (_, d) => ({ from: d * 0.5, to: d * 0.5 + 0.5, label: String(d), cls: d % 2 ? '1' : '0' }) as Band);

export const errorsOf = (s: MState): number => s.read.filter((r, i) => r !== s.sent[i]).length;

export function marginRun(p: Params): Frame<MState>[] {
  const levels = (String(p.levels ?? '2') === '10' ? 10 : 2) as 2 | 10;
  const noise = Math.max(0, Math.min(2, Number(p.noise ?? 0.5)));
  const syms = levels === 2 ? BITS : DIGITS;
  const vs = syms.map((d, i) => Math.max(0, Math.min(MAX, level(levels, d) + SHIFTS[i] * noise)));
  const rd = vs.map((v) => receive(levels, v));
  const state = (n: number): MState => ({ levels, noise, n, sent: syms.slice(0, n), volts: vs.slice(0, n), read: rd.slice(0, n) });
  const nv = t(volts(noise));
  const frames: Frame<MState>[] = [{
    id: 'start',
    caption: levels === 2
      ? fmt(bi('Передатчик посылает по длинному проводу восемь битов. Ноль он передаёт напряжением 0,5 В, а единицу напряжением 4,5 В. Помеха на проводе сдвигает каждое напряжение вверх или вниз не больше чем на {n}, и приёмник сверяет то, что до него дошло, со своей шкалой.', 'The sender sends eight bits down a long wire. It sends a zero as 0.5 V and a one as 4.5 V. Interference on the wire shifts each voltage up or down by at most {n}, and the receiver checks what reaches it against its scale.'), { n: nv })
      : fmt(bi('Теперь передатчик посылает восемь десятичных цифр, и каждой цифре отведена своя полоса шириной 0,5 В на той же шкале от 0 до 5 В. Помеха на проводе та же: она сдвигает напряжение не больше чем на {n}.', 'Now the sender sends eight decimal digits, and each digit has its own band 0.5 V wide on the same scale from 0 to 5 V. The interference on the wire is the same: it shifts the voltage by at most {n}.'), { n: nv }),
    focus: 'sender',
    state: state(0),
  }];
  syms.forEach((d, i) => {
    const r = rd[i];
    const ok = r === d;
    const o = { d, v: t(volts(level(levels, d))), got: t(volts(vs[i])), r: r === null ? '?' : r };
    frames.push({
      id: `sym-${i}`,
      caption: ok
        ? fmt(bi('Передатчик послал {d} напряжением {v}, помеха сдвинула его до {got}, но напряжение осталось в полосе символа {d}, и приёмник прочитал {d} верно.', 'The sender sent {d} as {v}, the interference shifted it to {got}, but the voltage stayed in the band of {d}, and the receiver read {d} correctly.'), o)
        : r === null
          ? fmt(bi('Передатчик послал {d} напряжением {v}, а помеха сдвинула его до {got}. Это напряжение попало в полосу между нулём и единицей, и приёмник не может сказать, что ему прислали.', 'The sender sent {d} as {v}, and the interference shifted it to {got}. That voltage fell into the strip between zero and one, and the receiver cannot tell what was sent.'), o)
          : fmt(bi('Передатчик послал {d} напряжением {v}, а помеха сдвинула его до {got}, то есть в соседнюю полосу. Приёмник прочитал {r} вместо {d} и ничем не может заметить ошибку.', 'The sender sent {d} as {v}, and the interference shifted it to {got}, into the next band. The receiver read {r} instead of {d} and has no way to notice the mistake.'), o),
      focus: ok ? 'receiver' : 'read',
      state: state(i + 1),
    });
  });
  const last = state(syms.length);
  const errs = errorsOf(last);
  frames.push({
    id: 'done',
    caption: errs === 0
      ? fmt(bi('Все восемь символов дошли верно. Запас до границы полосы у каждого уровня больше, чем сдвиг от помехи {n}, поэтому помеха ничего не испортила.', 'All eight symbols arrived correctly. Each level’s margin to the edge of its band is larger than the interference shift of {n}, so the interference spoiled nothing.'), { n: nv })
      : fmt(bi('Из восьми символов приёмник прочитал неверно {e}. Сдвиг от помехи {n} оказался больше, чем запас от уровня до края его полосы.', 'Of the eight symbols the receiver got {e} wrong. The interference shift of {n} was larger than the margin from a level to the edge of its band.'), { e: errs, n: nv }),
    focus: 'errors',
    state: last,
  });
  return frames;
}

const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });

const CARDS: Record<string, Card> = {
  sender: card(bi('Передатчик', 'The sender'), bi('Превращает каждый символ в напряжение на проводе: при двух уровнях ноль передаётся напряжением 0,5 В, а единица напряжением 4,5 В, а при десяти уровнях у каждой цифры своё напряжение с шагом 0,5 В.', 'Turns each symbol into a voltage on the wire: with two levels a zero is 0.5 V and a one is 4.5 V, and with ten levels each digit has its own voltage, 0.5 V apart.'), bi('Число уровней меняет ручка «Сколько уровней на проводе».', 'The knob “How many levels on the wire” changes the number of levels.')),
  wire: card(bi('Длинный провод', 'The long wire'), bi('По проводу идёт напряжение. Соседние провода, моторы и радиоволны наводят на него помеху, и до приёмника доходит немного другое напряжение, чем послал передатчик.', 'The voltage travels down the wire. Neighbouring wires, motors and radio waves induce interference on it, and the receiver gets a slightly different voltage from the one the sender sent.'), bi('Силу помехи меняет ручка «Сила помехи на проводе».', 'The knob “Interference on the wire” changes its strength.')),
  pulse: card(bi('Напряжение, которое дошло', 'The voltage that arrived'), bi('Метка на проводе показывает, какое напряжение дошло до приёмника после помехи.', 'The tag on the wire shows the voltage that reached the receiver after the interference.'), bi('Передатчик и помеха вместе.', 'The sender and the interference together.')),
  receiver: card(bi('Приёмник', 'The receiver'), bi('Смотрит, в какую полосу шкалы попало напряжение, и считает, что ему прислали символ этой полосы. Что послал передатчик на самом деле, приёмник не знает.', 'Looks at which band of the scale the voltage fell into and takes it as the symbol of that band. The receiver does not know what the sender really sent.'), bi('Его пороги задаёт тот, кто проектирует схему.', 'Whoever designs the circuit sets its thresholds.')),
  scale: card(bi('Шкала приёмника', 'The receiver’s scale'), bi('Полосы напряжения от 0 до 5 В и символ, который приёмник читает в каждой полосе. При двух уровнях между нулём и единицей лежит запретная полоса: напряжение в ней приёмник не может прочитать. Чёрная метка показывает напряжение, которое дошло.', 'Bands of voltage from 0 to 5 V and the symbol the receiver reads in each band. With two levels a forbidden strip lies between zero and one: the receiver cannot read a voltage there. The black mark shows the voltage that arrived.'), bi('Ширину полос определяет число уровней.', 'The number of levels sets the width of the bands.')),
  sent: card(bi('Что послано', 'What was sent'), bi('Символы, которые передатчик уже отправил, по порядку.', 'The symbols the sender has sent so far, in order.'), bi('Передатчик.', 'The sender.')),
  read: card(bi('Что прочитано', 'What was read'), bi('Символы, которые прочитал приёмник. Красным отмечены символы, прочитанные неверно, а знак вопроса означает напряжение в запретной полосе.', 'The symbols the receiver read. Red marks the ones read wrongly, and a question mark means a voltage in the forbidden strip.'), bi('Приёмник.', 'The receiver.')),
  errors: card(bi('Счётчик ошибок', 'The error counter'), bi('Сколько символов из посланных приёмник прочитал неверно или не смог прочитать.', 'How many of the symbols sent the receiver read wrongly or could not read.'), bi('Считает модель, сравнивая две строки символов.', 'The model counts it by comparing the two rows of symbols.')),
};

export const marginScene: Scene<MState> = {
  id: 'arch.m01.margin',
  title: bi('Почему два уровня, а не десять', 'Why two levels, not ten'),
  summary: bi(
    'Слева передатчик, посередине длинный провод с помехой, справа приёмник и его шкала напряжений. Под ними идут две строки, в которых видно, что послано и что прочитано, а красным отмечены ошибки. Чёрная метка на шкале показывает напряжение, которое дошло до приёмника.',
    'On the left is the sender, in the middle a long wire with interference, on the right the receiver and its voltage scale. Below are two rows, what was sent and what was read, and red marks the mistakes. The black mark on the scale shows the voltage that reached the receiver.',
  ),
  knobs: [
    { id: 'levels', label: bi('Сколько уровней на проводе', 'How many levels on the wire'), kind: 'choice', default: '2', options: [{ id: '2', label: bi('два: 0 и 1', 'two: 0 and 1') }, { id: '10', label: bi('десять: цифры от 0 до 9', 'ten: the digits 0 to 9') }] },
    { id: 'noise', label: bi('Сила помехи на проводе', 'Interference on the wire'), kind: 'range', default: 0.5, min: 0, max: 2, step: 0.1, unit: bi('В', 'V'), format: (x) => t(dec(x)) },
  ],
  asks: [
    {
      id: 'ten',
      prompt: bi('Помеха остаётся той же силы, что сейчас, а на провод вместо двух уровней ставят десять. Сколько символов из восьми приёмник прочитает неверно?', 'The interference stays as strong as it is now, and ten levels go on the wire instead of two. How many of the eight symbols will the receiver get wrong?'),
      options: [
        { id: 'none', text: bi('Ни одного', 'None') },
        { id: 'few', text: bi('Один, два или три', 'One, two or three') },
        { id: 'many', text: bi('Четыре или больше', 'Four or more') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'levels' && c.value === '10',
      resolve: (f) => {
        const e = errorsOf((f[f.length - 1] as Frame<MState>).state);
        return e === 0 ? 'none' : e <= 3 ? 'few' : 'many';
      },
      why: bi('При десяти уровнях каждой цифре досталась полоса шириной всего 0,5 В, и до её края от уровня остаётся 0,25 В. Помеха в 0,5 В легко перебрасывает напряжение в соседнюю полосу, а при двух уровнях до края было целых 1 В.', 'With ten levels each digit gets a band only 0.5 V wide, and a level is just 0.25 V from its edge. An interference of 0.5 V easily throws the voltage into the next band, while with two levels the edge was a whole 1 V away.'),
    },
  ],
  cards: CARDS,
  autoplay: true,
  firstTouch: 'knob-levels',
  firstTouchLabel: bi('Поставьте десять уровней', 'Set ten levels'),
  size: (n) => (n ? { w: 390, h: 520 } : { w: 900, h: 380 }),
  run: (p) => marginRun(p),
  objects(f, v) {
    const s = f.state, N = v.narrow;
    const out: Obj[] = [];
    const last = s.n - 1;
    const sender = N ? { x: 10, y: 10, w: 200, h: 56 } : { x: 20, y: 100, w: 170, h: 60 };
    const recv = N ? { x: 10, y: 200, w: 200, h: 56 } : { x: 520, y: 100, w: 170, h: 60 };
    out.push({ key: 'sender', kind: 'box', ...sender, label: t(bi('передатчик', 'sender')), sub: last >= 0 ? t(fmt(bi('послал {d}: {v}', 'sent {d}: {v}'), { d: s.sent[last] ?? 0, v: t(volts(level(s.levels, s.sent[last] ?? 0))) })) : t(bi('готов посылать', 'ready to send')), props: { fam: 'node' }, card: 'sender' });
    const wa: [number, number] = N ? [110, 66] : [190, 130], wb: [number, number] = N ? [110, 200] : [520, 130];
    out.push({ key: 'wire', kind: 'line', props: { pa: wa, pb: wb }, state: s.noise > 0 ? 'weak' : 'wire', card: 'wire' });
    out.push({ key: 'noise', kind: 'text', x: N ? 120 : 250, y: N ? 110 : 100, w: N ? 110 : 220, label: t(fmt(bi('помеха до ±{n}', 'interference up to ±{n}'), { n: t(volts(s.noise)) })), props: { size: 'small', wrap: N ? 14 : 0 }, state: 'muted', card: 'wire' });
    if (last >= 0) out.push({ key: `pulse-${last}`, kind: 'chip', x: N ? 120 : 400, y: N ? 150 : 140, w: 84, h: 26, label: t(volts(s.volts[last])), props: { fam: 'flow' }, from: 'sender', card: 'pulse' });
    const r = last >= 0 ? s.read[last] ?? null : null;
    const bad = last >= 0 && r !== s.sent[last];
    out.push({ key: 'receiver', kind: 'box', ...recv, label: t(bi('приёмник', 'receiver')), sub: last < 0 ? t(bi('ждёт', 'waiting')) : r === null ? t(bi('⨯ не разобрать', '⨯ cannot read')) : bad ? t(fmt(bi('⨯ прочитал {r}', '⨯ read {r}'), { r: r ?? '?' })) : t(fmt(bi('✓ прочитал {r}', '✓ read {r}'), { r: r ?? '?' })), state: bad ? 'err' : undefined, props: { fam: 'node' }, card: 'receiver', seq: 1 });
    out.push({ key: 'scale', kind: 'arch-scale', x: N ? 250 : 740, y: N ? 10 : 10, w: N ? 130 : 140, h: N ? 290 : 300, label: t(bi('напряжение, В', 'voltage, V')), props: { max: MAX, bands: bands(s.levels), marker: last >= 0 ? s.volts[last] : null, bad }, card: 'scale', seq: 1 });
    const rowY = N ? 330 : 250, cw = N ? 44 : 52, rx = N ? 10 : 140;
    out.push({ key: 'sent-label', kind: 'text', x: N ? 10 : 20, y: rowY - (N ? 18 : -6), w: 120, label: t(bi('послано', 'sent')), props: { size: 'small' }, state: 'muted', card: 'sent' });
    out.push({ key: 'read-label', kind: 'text', x: N ? 10 : 20, y: rowY + (N ? 38 : 50), w: 120, label: t(bi('прочитано', 'read')), props: { size: 'small' }, state: 'muted', card: 'read' });
    for (let i = 0; i < s.n; i++) {
      const ri = s.read[i];
      out.push({ key: `s-${i}`, kind: 'chip', x: rx + i * cw, y: rowY, w: cw - 6, h: 28, label: String(s.sent[i]), props: { fam: 'node' }, card: 'sent' });
      out.push({ key: `r-${i}`, kind: 'chip', x: rx + i * cw, y: rowY + (N ? 56 : 44), w: cw - 6, h: 28, label: ri === null ? '?' : String(ri), state: ri === s.sent[i] ? undefined : 'err', props: { fam: 'node' }, card: 'read', seq: 1 });
    }
    out.push({ key: 'errors', kind: 'text', x: N ? 10 : 140, y: rowY + (N ? 100 : 90), w: N ? 370 : 500, label: t(fmt(bi('ошибок: {e} из {n}', 'mistakes: {e} of {n}'), { e: errorsOf(s), n: s.n })), props: { size: 'big' }, state: errorsOf(s) ? 'err' : 'ok', card: 'errors' });
    return out;
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    const s = next[next.length - 1].state;
    return fmt(bi('Уровней на проводе {l}, помеха до {n}, и приёмник ошибся в {e} символах из восьми.', 'There are {l} levels on the wire, the interference is up to {n}, and the receiver got {e} of the eight symbols wrong.'), { l: s.levels, n: t(volts(s.noise)), e: errorsOf(s) });
  },
  jump: (c, frames) => (c.kind === 'param' ? frames.length - 1 : undefined),
  done: bi('Найдите, при какой силе помехи начинает ошибаться провод с двумя уровнями и при какой провод с десятью. Разница и есть причина, по которой компьютеры хранят и передают биты.', 'Find the interference at which the wire with two levels starts making mistakes, and the one at which the wire with ten does. The difference is the reason computers store and send bits.'),
};
