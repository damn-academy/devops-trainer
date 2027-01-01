// arch.m08.overclock — «Разгон» (lesson arch.max-clock). A register R1
// counts 0, 1, 2, … on every clock edge; an adder of gates computes R1 + 5;
// a receiving register R2 stores the sum on the next edge. The time from
// one edge to the next has to cover the flip-flop's delay from clock to
// output, the adder's critical path and the setup time of R2 (2 units in
// the model: a delay of 1 unit in front of R2, and a value that arrives at
// the same moment as the edge is already late, as on the edge model). The knob sets the clock
// period, one unit standing for one nanosecond; at a short period R2 stores
// a sum that has not settled, and that edge turns red. The second knob
// delays the clock of R2 (clock skew): a small skew gives the adder more
// time, a large one lets the new value of the same period through. The
// engine runs the circuit for every period of the knob, so the strip shows
// where the errors begin, next to the calculation.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine8 } from '../engine';
import '../kinds';
import { OVERCLOCK_META } from '../meta';
import { advance } from '../trace';


/** The flip-flop's delay from clock to output, the setup time of R2 in the model, both in units. */
export const TCQ = 1;
export const TSU = 2;
/** The critical path of the adder in units: x0, then the carry through three full adders, then the last XOR (checked by the module test). */
export const ADDER_PATH = 7;
export const P_MIN = 4;
export const P_MAX = 14;
const EDGES = 8;

const fa = (k: number) => [part(`x${k}`, 'xor'), part(`s${k}`, 'xor'), part(`a${k}`, 'and'), part(`b${k}`, 'and'), part(`o${k}`, 'or')];

/** The adder R1 + 0101 of four full adders, with R1, R2, the incrementer of R1 and the setup delay. */
export { OVERCLOCK_META };

export function overclockCircuit(skew: number) {
  const parts = [
    part('r1', 'dff', { width: 4 }), part('inc', 'rom', { width: 4, params: { addr: 4, data: Array.from({ length: 16 }, (_, i) => (i + 1) & 15) } }),
    part('sp', 'split', { params: { parts: [1, 1, 1, 1] } }), part('mg', 'merge', { params: { parts: [1, 1, 1, 1] } }),
    part('c1', 'const', { params: { value: 1 } }), part('c0', 'const', { params: { value: 0 } }),
    ...[0, 1, 2, 3].flatMap(fa),
    part('su', 'buf', { width: 4, delay: TSU - 1 }), part('r2', 'dff', { width: 4 }),
    ...(skew > 0 ? [part('sk', 'buf', { delay: skew })] : []),
  ];
  const B = ['c1.y', 'c0.y', 'c1.y', 'c0.y'];
  let w = `clk r1.clk; r1.q inc.a; inc.d r1.d; r1.q sp.a; r1.q q1`;
  for (let k = 0; k < 4; k++) {
    const cin = k === 0 ? 'c0.y' : `o${k - 1}.y`;
    w += `; sp.y${k} x${k}.a; ${B[k]} x${k}.b; x${k}.y s${k}.a; ${cin} s${k}.b; sp.y${k} a${k}.a; ${B[k]} a${k}.b; x${k}.y b${k}.a; ${cin} b${k}.b; a${k}.y o${k}.a; b${k}.y o${k}.b; s${k}.y mg.a${k}`;
  }
  w += `; mg.y su.a; su.y r2.d; mg.y sum; r2.q q2; ${skew > 0 ? 'clk sk.a; sk.y r2.clk' : 'clk r2.clk'}`;
  return circuit('oc', chipDef('oc', ['clk'], ['q1:4', 'sum:4', 'q2:4'], parts, w));
}

export interface Edge { r1: number; want: number; got: number; ok: boolean }
export interface OcRun { period: number; skew: number; edges: Edge[]; ok: boolean }

/** Runs the circuit with clock period `period` and skew `skew`: what R2 holds after each edge. */
export function overclockRun(eng: Engine8, period: number, skew: number): OcRun {
  const sim = new eng.EventSim(eng.flatten(overclockCircuit(skew)));
  sim.set('clk', 0); sim.settle();
  const t0 = sim.now + 1;
  const high = Math.max(1, Math.floor(period / 2));
  const val = (n: string) => { const x = sim.get(n); return (x.d & 15) === 15 ? x.v & 15 : -1; };
  const edges: Edge[] = [];
  for (let k = 0; k <= EDGES; k++) {
    const at = t0 + k * period;
    advance(sim, at);
    // R1 and R2 just before this edge: R2 must hold (R1 before the previous edge) + 5.
    if (k > 0) {
      const got = val('q2');
      const prevR1 = edges.length ? (edges[edges.length - 1].r1 + 1) & 15 : 0;
      edges.push({ r1: prevR1, want: (prevR1 + 5) & 15, got, ok: got === ((prevR1 + 5) & 15) });
    }
    sim.set('clk', 1);
    advance(sim, at + high);
    sim.set('clk', 0);
  }
  // The first edge stores the sum of R1's start value 0.
  return { period, skew, edges, ok: edges.every((e) => e.ok) };
}

/** The shortest period of the strip at which every edge is right, for this skew. */
export const overclockLimit = (eng: Engine8, skew: number) => {
  for (let p = P_MIN; p <= P_MAX; p++) {
    let ok = true;
    for (let q = p; q <= P_MAX; q++) if (!overclockRun(eng, q, skew).ok) { ok = false; break; }
    if (ok) return p;
  }
  return null;
};

export interface OcState { k: number; run: OcRun; strip: boolean[] }

const mhz = (p: number) => Math.round(1000 / p);

function caption(r: OcRun, k: number): Bi {
  const e = r.edges[k];
  const head = fmt(bi('Фронт {n} при периоде {p} нс, то есть при частоте {f} МГц.', 'Edge {n} at a period of {p} ns, a frequency of {f} MHz.'), { n: k + 1, p: r.period, f: mhz(r.period) });
  const body = e.ok
    ? fmt(bi(' R1 был равен {a}, сумма {w} успела пройти сумматор, и R2 записал {w}.', ' R1 was {a}, the sum {w} had time to cross the adder, and R2 stored {w}.'), { a: e.r1, w: e.want })
    : fmt(bi(' R1 был равен {a}, сумма должна быть {w}, но перенос ещё шёл по сумматору, и R2 записал {g}. Это ошибка.', ' R1 was {a}, the sum should be {w}, but the carry was still running through the adder, and R2 stored {g}. This is an error.'), { a: e.r1, w: e.want, g: e.got < 0 ? '?' : e.got });
  return { ru: head.ru + body.ru, en: head.en + body.en };
}

export function overclockScene(eng: Engine8): Scene<OcState> {
  const strips = new Map<number, boolean[]>();
  const stripFor = (skew: number) => {
    if (!strips.has(skew)) strips.set(skew, Array.from({ length: P_MAX - P_MIN + 1 }, (_, i) => overclockRun(eng, P_MIN + i, skew).ok));
    return strips.get(skew)!;
  };
  const run = (p: Params): Frame<OcState>[] => {
    const skew = Number(p.skew ?? 0);
    const r = overclockRun(eng, Number(p.period ?? 12), skew);
    const strip = stripFor(skew);
    return r.edges.map((e, k) => ({ id: `e${k}`, caption: caption(r, k), focus: e.ok ? 'r2' : 'adder', state: { k, run: r, strip } }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    r1: card(bi('Регистр R1', 'Register R1'), bi('Четыре триггера D. На каждом фронте к нему прибавляется единица, и через время от такта до выхода (1 нс в модели) новое значение выходит на сумматор.', 'Four D flip-flops. On every edge one is added to it, and after the clock-to-output time (1 ns in the model) the new value goes out to the adder.'), bi('Регистр из урока о регистрах.', 'The register of the lesson on registers.')),
    adder: card(bi('Сумматор', 'The adder'), bi('Четыре полных сумматора из вентилей прибавляют 5. Самый длинный путь идёт от младшего разряда по цепочке переноса к старшему и занимает 7 задержек вентиля.', 'Four full adders of gates add 5. The longest path runs from the lowest digit along the carry chain to the highest and takes 7 gate delays.'), bi('Сумматор из модуля 7.', 'The adder of module 7.')),
    su: card(bi('Время установки R2', 'The setup time of R2'), bi('Вход D должен установиться хотя бы за 2 нс до фронта. В модели это 1 нс задержки перед R2 и ещё 1 нс, потому что значение, пришедшее в один момент с фронтом, уже опаздывает: это вы видели на модели фронта.', 'Input D must settle at least 2 ns before the edge. In the model this is 1 ns of delay in front of R2 and 1 ns more, because a value that arrives at the same moment as the edge is already late: you saw this on the edge model.'), bi('Урок о такте.', 'The lesson on the clock.')),
    r2: card(bi('Регистр R2', 'Register R2'), bi('Записывает сумму на следующем фронте. Если сумма ещё не установилась, он записывает промежуточное значение, и фронт отмечен красным.', 'Stores the sum on the next edge. If the sum has not settled yet, it stores an intermediate value, and the edge is marked red.'), bi('Приёмный регистр.', 'The receiving register.')),
    table: card(bi('Таблица фронтов', 'The table of edges'), bi('Для каждого фронта: что было в R1, какую сумму должен записать R2 и что он записал на самом деле.', 'For each edge: what R1 held, which sum R2 should store and what it actually stored.'), bi('Движок курса.', 'The course engine.')),
    strip: card(bi('Где начинаются ошибки', 'Where the errors begin'), bi('Каждая клетка — прогон схемы с периодом, написанным под ней. Галочка значит, что все фронты верны, крестик — что хотя бы один неверен.', 'Each cell is a run of the circuit with the period written under it. A tick means every edge is right, a cross that at least one is wrong.'), bi('Ручка «Перекос такта R2».', 'The knob “Skew of R2’s clock”.')),
    calc: card(bi('Расчёт', 'The calculation'), bi('Период не может быть короче суммы: время от такта до выхода триггера, критический путь сумматора и время установки. Перекос такта R2 прибавляет время, но только до тех пор, пока новое значение R1 не успевает пробежать к R2 в том же периоде.', 'The period cannot be shorter than the sum of the flip-flop’s clock-to-output time, the adder’s critical path and the setup time. A skew of R2’s clock adds time, but only as long as R1’s new value cannot run to R2 within the same period.'), bi('Формула урока.', 'The lesson’s formula.')),
    clock: card(bi('Генератор такта', 'The clock generator'), bi('Частота — сколько периодов в секунду: при периоде P наносекунд она равна 1000 / P мегагерц.', 'The frequency is how many periods fit in a second: at a period of P nanoseconds it is 1000 / P megahertz.'), bi('Ручка «Период такта».', 'The knob “Clock period”.')),
  };
  return {
    ...OVERCLOCK_META,
    knobs: [
      { id: 'period', label: bi('Период такта', 'Clock period'), kind: 'range', default: 12, min: P_MIN, max: P_MAX, step: 1, unit: bi('нс', 'ns'), format: (v) => `${v} (${mhz(v)} ${t(bi('МГц', 'MHz'))})` },
      { id: 'skew', label: bi('Перекос такта R2', 'Skew of R2’s clock'), kind: 'range', default: 0, min: 0, max: 6, step: 1, unit: bi('нс', 'ns') },
    ],
    asks: [{
      id: 'limit',
      prompt: bi('Период уменьшают до 9 нс. По расчёту нужно 1 + 7 + 2 = 10 нс. Что покажет движок?', 'The period is reduced to 9 ns. By the calculation 1 + 7 + 2 = 10 ns is needed. What will the engine show?'),
      options: [{ id: 'bad', text: bi('Появятся ошибки', 'Errors will appear') }, { id: 'ok', text: bi('Всё будет верно', 'Everything will be right') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'period' && c.value === 9 && Number(p.skew ?? 0) === 0,
      resolve: (f) => ((f[0] as Frame<OcState>).state.run.ok ? 'ok' : 'bad'),
      why: bi('Когда перенос бежит через все четыре разряда, сумма устанавливается только через 1 + 7 нс после фронта, а R2 нужно ещё 2 нс установки. При периоде 9 нс такие фронты записывают незаконченную сумму.', 'When the carry runs through all four digits, the sum settles only 1 + 7 ns after the edge, and R2 needs another 2 ns of setup. At a period of 9 ns such edges store an unfinished sum.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-period',
    firstTouchLabel: bi('Уменьшите период', 'Shorten the period'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 420 }),
    run,
    objects(f) {
      const { k, run: r, strip } = f.state;
      const e = r.edges[k];
      const out: Obj[] = [];
      out.push({ key: 'clock', kind: 'chip', x: 10, y: 30, w: 110, h: 44, label: `${t(bi('такт', 'clock'))}\n${mhz(r.period)} ${t(bi('МГц', 'MHz'))}`, props: { fam: 'neutral' }, card: 'clock' });
      out.push({ key: 'r1', kind: 'chip', x: 150, y: 30, w: 90, h: 44, label: `R1\n${e.r1}`, props: { fam: 'store' }, card: 'r1' });
      out.push({ key: 'adder', kind: 'chip', x: 270, y: 30, w: 120, h: 44, label: `${t(bi('сумматор', 'adder'))} + 5\n${t(bi('путь', 'path'))} ${ADDER_PATH}`, props: { fam: 'cp' }, state: e.ok ? undefined : 'warn', card: 'adder' });
      out.push({ key: 'su', kind: 'chip', x: 410, y: 30, w: 80, h: 44, label: `${t(bi('уст.', 'setup'))}\n${TSU}`, props: { fam: 'neutral' }, card: 'su' });
      out.push({ key: 'r2', kind: 'chip', x: 520, y: 30, w: 100, h: 44, label: `R2\n${e.got < 0 ? '?' : e.got}`, props: { fam: 'store' }, state: e.ok ? undefined : 'err', card: 'r2' });
      for (const [key, a, b] of [['w1', 120, 150], ['w2', 240, 270], ['w3', 390, 410], ['w4', 490, 520]] as const) out.push({ key, kind: 'line', props: { pa: [a, 52], pb: [b, 52], head: true }, state: 'wire', card: 'clock' });
      // The table of edges.
      out.push({ key: 'th', kind: 'text', x: 10, y: 96, w: 620, label: t(bi('фронт · R1 · должно быть в R2 · записано в R2', 'edge · R1 · R2 should get · R2 got')), props: { size: 'small', mono: true }, state: 'muted', card: 'table' });
      r.edges.forEach((x, i) => {
        if (i > k) return;
        out.push({ key: `row${i}`, kind: 'text', x: 10 + (i % 4) * 155, y: 120 + Math.floor(i / 4) * 24, w: 150, label: `${i + 1} · ${x.r1} · ${x.want} · ${x.got < 0 ? '?' : x.got} ${x.ok ? '✓' : '⨯'}`, props: { size: 'small', mono: true }, state: x.ok ? 'ok' : 'err', card: 'table' });
      });
      const calc = TCQ + ADDER_PATH + TSU;
      out.push({ key: 'calc', kind: 'text', x: 10, y: 190, w: 620, label: t(fmt(bi('Расчёт: время от такта до выхода {a} + критический путь {b} + установка {c} = {s} нс, то есть не больше {f} МГц.', 'Calculation: clock-to-output {a} + critical path {b} + setup {c} = {s} ns, so at most {f} MHz.'), { a: TCQ, b: ADDER_PATH, c: TSU, s: calc, f: mhz(calc) })), props: { size: 'small', wrap: true }, card: 'calc' });
      out.push({ key: 'strip-t', kind: 'text', x: 10, y: 250, w: 620, label: t(fmt(bi('Прогоны движка при перекосе {s} нс, по периодам в наносекундах:', 'Engine runs at a skew of {s} ns, by period in nanoseconds:'), { s: r.skew })), props: { size: 'small' }, card: 'strip' });
      out.push({ key: 'strip', kind: 'm8-strip', x: 10, y: 270, w: 620, h: 52, props: { cells: strip.map((ok, i) => ({ v: ok ? 'ok' : 'bad', label: String(P_MIN + i) })), sel: r.period - P_MIN }, card: 'strip' });
      out.push({ key: 'res', kind: 'text', x: 10, y: 340, w: 620, label: r.ok ? t(bi('✓ на этом периоде все фронты верны', '✓ at this period every edge is right')) : t(bi('⨯ на этом периоде R2 записывает неверные суммы', '⨯ at this period R2 stores wrong sums')), props: { size: 'small' }, state: r.ok ? 'ok' : 'err', card: 'strip' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const r = next[0].state.run;
      const bad = r.edges.filter((e) => !e.ok).length;
      return bad ? fmt(bi('Движок прогнал схему с периодом {p} нс и перекосом {s} нс: неверных фронтов {n} из {m}.', 'The engine has run the circuit at a period of {p} ns and a skew of {s} ns: {n} of {m} edges are wrong.'), { p: r.period, s: r.skew, n: bad, m: r.edges.length }) : fmt(bi('Движок прогнал схему с периодом {p} нс и перекосом {s} нс: все фронты верны.', 'The engine has run the circuit at a period of {p} ns and a skew of {s} ns: every edge is right.'), { p: r.period, s: r.skew });
    },
    jump: () => 0,
    done: bi('Найдите на полосе самый короткий период без ошибок и сравните его с расчётом. Потом добавьте перекос такта R2 по одной наносекунде и посмотрите, как граница сначала сдвигается влево, а при большом перекосе ошибки появляются на любом периоде.', 'Find the shortest period without errors on the strip and compare it with the calculation. Then add skew to R2’s clock one nanosecond at a time and see how the border first moves left, and with a large skew errors appear at every period.'),
  };
}
