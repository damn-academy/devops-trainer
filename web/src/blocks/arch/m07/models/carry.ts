// arch.m07.carry — «Волна переноса» (lessons arch.adders and arch.fast-carry).
// A 32-bit adder runs in the engine's event mode: the inputs settle at 0, then
// a and b switch to the chosen example, and the simulator records every change
// of the sum. For 0x7FFFFFFF + 1 the carry of the ripple-carry adder has to
// pass all 32 full adders one after another, and the bits of the sum settle
// from right to left, two gate delays per bit. The switch «ускоренный перенос»
// swaps in the carry-lookahead adder of adders32.ts: every carry is computed
// from g and p in a few levels of gates, and the whole sum settles at once.
// The frames step through the trace; every figure comes from the engine.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { LogicEngine } from '../../m06/formula';
import { cla32, ripple32 } from '../adders32';
import { hex } from '../arith';
import '../kinds';

export interface AddRun {
  /** The value of the sum at every time unit 0…T after the inputs switched. */
  s: number[];
  cout: number[];
  /** The time unit when each bit of the sum took its final value. */
  settle: number[];
  T: number;
}

export const CASES: Record<string, [number, number]> = {
  max: [0x7fffffff, 1],
  half: [0x0000ffff, 1],
  small: [5, 3],
  all: [0xffffffff, 1],
};

const cache = new Map<string, AddRun>();

/** Runs one adder in the event simulator from a = b = 0 to the example and samples the sum at every time unit. */
export function addRun(eng: LogicEngine, fast: boolean, a: number, b: number): AddRun {
  const key = `${fast}:${a}:${b}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sim = new eng.EventSim(eng.flatten(fast ? cla32() : ripple32()), { trace: true });
  sim.set('a', 0); sim.set('b', 0); sim.set('cin', 0);
  sim.settle();
  const t0 = sim.now;
  const start = sim.traceLog.length;
  const ns = sim.netOf('s'), nc = sim.netOf('cout');
  let s = sim.get('s').v >>> 0, c = sim.get('cout').v & 1;
  sim.set('a', a); sim.set('b', b);
  sim.settle();
  const log = sim.traceLog.slice(start);
  const T = Math.max(1, ...log.map((e) => e.t - t0));
  const S: number[] = [], C: number[] = [];
  for (let k = 0; k <= T; k++) {
    for (const e of log) if (e.t - t0 === k) { if (e.net === ns) s = e.v >>> 0; else if (e.net === nc) c = e.v & 1; }
    S.push(s); C.push(c);
  }
  const settle = Array.from({ length: 32 }, (_, i) => {
    let last = 0;
    for (let k = 1; k <= T; k++) if (((S[k] >>> i) & 1) !== ((S[k - 1] >>> i) & 1)) last = k;
    return last;
  });
  const r = { s: S, cout: C, settle, T };
  cache.set(key, r);
  return r;
}

export interface CState {
  k: number;
  run: AddRun;
  other: AddRun;
  fast: boolean;
  a: number;
  b: number;
}

/** The time units of the frames: about sixteen steps over the run, always with its last unit. */
export function ticks(T: number): number[] {
  const step = Math.max(1, Math.ceil(T / 16));
  const out: number[] = [];
  for (let k = 0; k < T; k += step) out.push(k);
  out.push(T);
  return out;
}

function caption(s: CState): Bi {
  const r = s.run;
  const done = r.settle.filter((x) => x <= s.k).length;
  const final = r.s[r.T];
  if (s.k === 0) return fmt(bi('Входы переключились: a = 0x{a}, b = 0x{b}. Ни один вентиль ещё не ответил, и на выходе суммы старое значение 0.', 'The inputs have switched: a = 0x{a}, b = 0x{b}. No gate has answered yet, and the sum output still shows the old value 0.'), { a: hex(s.a, 32), b: hex(s.b, 32) });
  if (s.k >= r.T) {
    return s.fast
      ? fmt(bi('Через {t} единиц времени сумма 0x{s} установилась целиком. Сумматор с ускоренным переносом не ждёт перенос от соседа: каждый перенос вычислен сразу из сигналов g и p за несколько уровней вентилей. Обычному сумматору на это нужно {o} единиц.', 'After {t} time units the sum 0x{s} has settled in full. The carry-lookahead adder does not wait for the carry from a neighbour: every carry is computed at once from the signals g and p in a few levels of gates. The ripple adder needs {o} units for this.'), { t: r.T, s: hex(final, 32), o: s.other.T })
      : fmt(bi('Через {t} единиц времени перенос дошёл до старшего разряда, и сумма 0x{s} установилась. Самый длинный путь этого сумматора проходит через все 32 полных сумматора, по два вентиля на разряд. Сумматору с ускоренным переносом на то же сложение нужно {o} единиц.', 'After {t} time units the carry has reached the top bit, and the sum 0x{s} has settled. The longest path of this adder runs through all 32 full adders, two gates per bit. The carry-lookahead adder needs {o} units for the same addition.'), { t: r.T, s: hex(final, 32), o: s.other.T });
  }
  return s.fast
    ? fmt(bi('Момент {k}. Вентили считают сигналы g и p, затем переносы групп по четыре разряда. Установилось разрядов суммы: {d} из 32.', 'Time {k}. The gates compute the signals g and p, then the carries of the groups of four bits. Bits of the sum settled: {d} of 32.'), { k: s.k, d: done })
    : fmt(bi('Момент {k}. Перенос бежит по цепочке справа налево. Установилось разрядов суммы: {d} из 32, остальные ещё ждут перенос от соседа справа.', 'Time {k}. The carry runs along the chain from right to left. Bits of the sum settled: {d} of 32, and the rest still wait for the carry from their right-hand neighbour.'), { k: s.k, d: done });
}

export const CARRY_META = {
  id: 'arch.m07.carry',
  title: bi('Волна переноса', 'The carry wave'),
  summary: bi(
    '32-разрядный сумматор в режиме событий. Клетки показывают разряды суммы справа налево: зелёная клетка уже приняла окончательное значение, жёлтая ещё изменится. Внизу шкала времени в задержках вентиля.',
    'A 32-bit adder in event mode. The cells show the bits of the sum from right to left: a green cell has taken its final value, a yellow one will still change. At the bottom is the time scale in gate delays.',
  ),
};

export function carryScene(eng: LogicEngine): Scene<CState> {
  const run = (p: Params): Frame<CState>[] => {
    const fast = p.fast === true;
    const [a, b] = CASES[String(p.ex ?? 'max')] ?? CASES.max;
    const r = addRun(eng, fast, a, b);
    const other = addRun(eng, !fast, a, b);
    return ticks(r.T).map((k) => ({
      id: `t${k}`,
      caption: caption({ k, run: r, other, fast, a, b }),
      focus: k >= r.T ? 'time' : 'sum',
      state: { k, run: r, other, fast, a, b },
    }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    ...CARRY_META,
    knobs: [
      { id: 'ex', label: bi('Что складываем', 'What we add'), kind: 'choice', default: 'max', options: [
        { id: 'max', label: bi('0x7FFFFFFF + 1', '0x7FFFFFFF + 1') }, { id: 'all', label: bi('0xFFFFFFFF + 1', '0xFFFFFFFF + 1') },
        { id: 'half', label: bi('0x0000FFFF + 1', '0x0000FFFF + 1') }, { id: 'small', label: bi('5 + 3', '5 + 3') },
      ] },
      { id: 'fast', label: bi('Ускоренный перенос', 'Carry lookahead'), kind: 'toggle', default: false },
    ],
    asks: [{
      id: 'fast',
      prompt: bi('Включаем ускоренный перенос. Во сколько раз быстрее установится сумма 0x7FFFFFFF + 1?', 'We switch on carry lookahead. How many times faster will the sum 0x7FFFFFFF + 1 settle?'),
      options: [{ id: 'few', text: bi('Меньше чем вдвое', 'Less than twice as fast') }, { id: 'many', text: bi('Больше чем вчетверо', 'More than four times as fast') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'fast' && c.value === true && String(p.ex ?? 'max') === 'max',
      resolve: (f) => { const s = (f[f.length - 1] as Frame<CState>).state; return s.other.T / s.run.T > 4 ? 'many' : 'few'; },
      why: bi('Обычный сумматор тратит по две задержки вентиля на каждый из 32 разрядов. Ускоренный перенос вычисляет переносы за три уровня групп, и число уровней растёт как логарифм ширины, а не как сама ширина.', 'The ripple adder spends two gate delays on each of the 32 bits. Carry lookahead computes the carries in three levels of groups, and the number of levels grows as the logarithm of the width, not as the width itself.'),
    }],
    cards: {
      sum: card(bi('Разряды суммы', 'The bits of the sum'), bi('Тридцать два выхода сумматора, младший справа. Зелёная клетка уже приняла окончательное значение, жёлтая ещё изменится, когда до неё дойдёт перенос.', 'The thirty-two outputs of the adder, the lowest on the right. A green cell has taken its final value; a yellow one will still change when the carry reaches it.'), bi('Движок логических схем, режим событий.', 'The logic engine, event mode.')),
      inputs: card(bi('Слагаемые', 'The addends'), bi('Числа a и b в шестнадцатеричной записи. В примере 0x7FFFFFFF + 1 единица в младшем разряде превращает все 31 единицу слагаемого a в нули, и перенос проходит весь сумматор.', 'The numbers a and b in hexadecimal. In the example 0x7FFFFFFF + 1 the one in the lowest bit turns all 31 ones of a into zeros, and the carry runs through the whole adder.'), bi('Ручка «Что складываем».', 'The knob “What we add”.')),
      cout: card(bi('Перенос из старшего разряда', 'The carry out of the top bit'), bi('Выход cout последнего разряда. Он равен 1, когда сумма без знака не помещается в 32 разряда.', 'The cout output of the last bit. It is 1 when the unsigned sum does not fit in 32 bits.'), bi('Флаг C.', 'Flag C.')),
      time: card(bi('Шкала времени', 'The time scale'), bi('Время после переключения входов в задержках одного вентиля. Серая отметка показывает, когда установился бы другой сумматор.', 'Time after the inputs switched, in delays of one gate. The grey mark shows when the other adder would settle.'), bi('Задержка распространения из модуля 6.', 'Propagation delay from module 6.')),
      kind: card(bi('Какой сумматор', 'Which adder'), bi('Сумматор с последовательным переносом состоит из 32 полных сумматоров в цепочку. Сумматор с ускоренным переносом считает сигналы g = a·b и p = a ⊕ b и по ним сразу все переносы, группами по четыре разряда.', 'The ripple-carry adder is 32 full adders in a chain. The carry-lookahead adder computes the signals g = a·b and p = a ⊕ b and from them all the carries at once, in groups of four bits.'), bi('Переключатель «Ускоренный перенос».', 'The switch “Carry lookahead”.')),
    },
    autoplay: true,
    firstTouch: 'knob-fast',
    firstTouchLabel: bi('Включите ускоренный перенос', 'Switch on carry lookahead'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 250 }),
    run,
    objects(f) {
      const s = f.state;
      const r = s.run;
      const out: Obj[] = [];
      out.push({ key: 'kind', kind: 'text', x: 10, y: 6, w: 620, label: t(s.fast ? bi('сумматор с ускоренным переносом', 'carry-lookahead adder') : bi('сумматор с последовательным переносом: 32 полных сумматора', 'ripple-carry adder: 32 full adders')), props: { size: 'small' }, card: 'kind' });
      out.push({ key: 'ina', kind: 'text', x: 10, y: 30, w: 300, label: `a = 0x${hex(s.a, 32)}`, props: { size: 'small', mono: true }, card: 'inputs' });
      out.push({ key: 'inb', kind: 'text', x: 320, y: 30, w: 300, label: `b = 0x${hex(s.b, 32)}`, props: { size: 'small', mono: true }, card: 'inputs' });
      const v = r.s[Math.min(s.k, r.T)];
      for (let i = 0; i < 32; i++) {
        const x = 604 - i * 18 - Math.floor(i / 4) * 2;
        const bit = (v >>> i) & 1;
        out.push({ key: `b${i}`, kind: 'm7-cell', x, y: 70, w: 16, h: 26, label: String(bit), sub: i % 8 === 0 ? String(i) : undefined, props: { role: r.settle[i] <= s.k ? 'done' : 'busy' }, card: 'sum' });
      }
      out.push({ key: 'cout', kind: 'text', x: 10, y: 120, w: 300, label: `cout = ${r.cout[Math.min(s.k, r.T)]}`, props: { size: 'small', mono: true }, card: 'cout' });
      out.push({ key: 'sumv', kind: 'text', x: 320, y: 120, w: 300, label: `s = 0x${hex(v, 32)}`, props: { size: 'small', mono: true }, card: 'sum' });
      const Tm = Math.max(r.T, s.other.T);
      const X = (k: number) => 10 + (k / Tm) * 600;
      out.push({ key: 'axis', kind: 'line', props: { pa: [X(0), 190], pb: [X(Tm), 190] }, state: 'axis', card: 'time' });
      out.push({ key: 'now', kind: 'line', props: { pa: [X(Math.min(s.k, r.T)), 178], pb: [X(Math.min(s.k, r.T)), 202] }, state: 'm7now', card: 'time' });
      out.push({ key: 'other', kind: 'line', props: { pa: [X(s.other.T), 182], pb: [X(s.other.T), 198] }, state: 'm7other', card: 'time' });
      out.push({ key: 'tnow', kind: 'text', x: 10, y: 214, w: 300, label: t(fmt(bi('время: {k} задержек вентиля', 'time: {k} gate delays'), { k: Math.min(s.k, r.T) })), props: { size: 'small' }, card: 'time' });
      out.push({ key: 'tother', kind: 'text', x: 320, y: 214, w: 310, label: t(fmt(s.fast ? bi('обычному сумматору нужно {o}', 'the ripple adder needs {o}') : bi('с ускоренным переносом: {o}', 'with carry lookahead: {o}'), { o: s.other.T })), props: { size: 'small' }, state: 'muted', card: 'time' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'fast') return fmt(bi('Движок заново прогнал сложение: сумма установилась за {t} единиц времени вместо {o}.', 'The engine has run the addition again: the sum settled in {t} time units instead of {o}.'), { t: s.run.T, o: s.other.T });
      if (c.kind === 'param') return fmt(bi('Движок прогнал новое сложение: сумма установилась за {t} единиц времени.', 'The engine has run a new addition: the sum settled in {t} time units.'), { t: s.run.T });
      return null;
    },
    jump: () => 0,
    done: bi('Сравните примеры и посмотрите, что перенос бежит далеко только там, где в слагаемом длинная цепочка единиц. Затем включите ускоренный перенос и сравните время на шкале.', 'Compare the examples: the carry runs far only where an addend has a long chain of ones. Then switch on carry lookahead and compare the times on the scale.'),
  };
}
