// arch.m06.race — «Гонка сигналов» (lesson arch.gate-delay). The circuit
// y = A·B + ¬A·C with B = C = 1 should give y = 1 whatever A is. When A
// falls from 1 to 0, the AND gate A·B goes to 0 after one gate delay, but the
// AND gate ¬A·C gets its 1 only after the inverter has answered, so for a
// moment both products are 0 and the output shows a false 0. The knob
// «задержка инвертора» sets the inverter's delay, and the false 0 is exactly
// that wide; the switch «добавить B·C» adds the consensus product, which is
// 1 the whole time and holds the output. Every value comes from the logic
// engine: the event simulator runs the circuit with the inverter's delay on
// its part, records every change, and the frames step through its trace one
// time unit at a time.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { LogicEngine } from '../formula';
import '../kinds';

export const RACE_NETS = ['a', 'inv', 'a1', 'a2', 'a3', 'y'] as const;
type Net = (typeof RACE_NETS)[number];

/** The circuit of the model: the inverter's delay on its part, the consensus product B·C when `cover`. */
export function raceCircuit(inv: number, cover: boolean) {
  const parts = [part('inv', 'not', { delay: inv }), part('a1', 'and'), part('a2', 'and'), part('o1', 'or', { inputs: cover ? 3 : 2 })];
  let wires = 'a inv.a; a a1.a; b a1.b; inv.y a2.a; c a2.b; a1.y o1.a; a2.y o1.b; o1.y y';
  if (cover) { parts.push(part('a3', 'and')); wires += '; b a3.a; c a3.b; a3.y o1.c'; }
  return circuit('race', chipDef('race', ['a', 'b', 'c'], ['y'], parts, wires));
}

export interface RaceRun {
  /** Values of every watched net at times 0…T after A switches. */
  v: Record<Net, number[]>;
  T: number;
  /** The first and the last time unit of the false 0 on y, or null. */
  glitch: [number, number] | null;
}

/** Runs the engine: settle with the old A, switch A, and sample the trace at every time unit. */
export function raceRun(eng: LogicEngine, inv: number, cover: boolean, fall: boolean): RaceRun {
  const sim = new eng.EventSim(eng.flatten(raceCircuit(inv, cover)), { trace: true });
  sim.set('b', 1); sim.set('c', 1); sim.set('a', fall ? 1 : 0);
  sim.settle();
  const t0 = sim.now;
  const start = sim.traceLog.length;
  const nets = Object.fromEntries(RACE_NETS.map((n) => [n, n === 'a3' && !cover ? -1 : sim.netOf(n)])) as Record<Net, number>;
  const before = Object.fromEntries(RACE_NETS.map((n) => [n, nets[n] < 0 ? 0 : sim.get(n).v & 1])) as Record<Net, number>;
  sim.set('a', fall ? 0 : 1);
  sim.settle();
  const T = inv + 4;
  const log = sim.traceLog.slice(start);
  const v = Object.fromEntries(RACE_NETS.map((n) => [n, [] as number[]])) as Record<Net, number[]>;
  const cur = { ...before };
  for (let k = 0; k <= T; k++) {
    for (const e of log) if (e.t - t0 === k) for (const n of RACE_NETS) if (nets[n] === e.net) cur[n] = e.v & 1;
    for (const n of RACE_NETS) v[n].push(cur[n]);
  }
  const zeros = v.y.flatMap((x, k) => (x === 0 ? [k] : []));
  return { v, T, glitch: zeros.length ? [zeros[0], zeros[zeros.length - 1]] : null };
}

export interface RState {
  k: number;
  run: RaceRun;
  cover: boolean;
  inv: number;
  fall: boolean;
}

const NAME: Record<Net, Bi> = {
  a: bi('вход A', 'input A'),
  inv: bi('инвертор ¬A', 'the inverter ¬A'),
  a1: bi('вентиль A·B', 'gate A·B'),
  a2: bi('вентиль ¬A·C', 'gate ¬A·C'),
  a3: bi('вентиль B·C', 'gate B·C'),
  y: bi('выход y', 'output y'),
};

function caption(r: RaceRun, k: number, fall: boolean, inv: number): Bi {
  if (k === 0) return fall
    ? bi('B и C держат единицу, и выход y = 1. В момент 0 вход A переключился с 1 на 0; по таблице выход должен остаться единицей.', 'B and C hold 1, and output y = 1. At time 0 input A switched from 1 to 0; by the truth table the output should stay 1.')
    : bi('B и C держат единицу, и выход y = 1. В момент 0 вход A переключился с 0 на 1; по таблице выход должен остаться единицей.', 'B and C hold 1, and output y = 1. At time 0 input A switched from 0 to 1; by the truth table the output should stay 1.');
  const changed = RACE_NETS.filter((n) => n !== 'a' && r.v[n][k] !== r.v[n][k - 1]);
  if (!changed.length) {
    if (r.v.inv[k] === r.v.inv[k - 1] && k < inv) return fmt(bi('Момент {k}. Инвертор ещё не ответил, потому что его задержка в единицах времени равна {d}, и на его выходе пока старое значение.', 'Time {k}. The inverter has not answered yet: its delay is {d} units, and its output still holds the old value.'), { k, d: inv });
    return fmt(bi('Момент {k}. Ничего не меняется, потому что схема успокоилась, и y = {y}.', 'Time {k}. Nothing changes: the circuit has settled, and y = {y}.'), { k, y: r.v.y[k] });
  }
  const parts = changed.map((n) => ({ ru: `${NAME[n].ru} стал ${r.v[n][k]}`, en: `${NAME[n].en} became ${r.v[n][k]}` }));
  let tail: Bi = bi('', '');
  if (changed.includes('y') && r.v.y[k] === 0) tail = bi(' Оба произведения на миг равны нулю, и на выходе ложный ноль, которого нет в таблице истинности.', ' Both products are 0 for a moment, and the output shows a false 0 that is not in the truth table.');
  else if (changed.includes('y') && r.v.y[k] === 1) tail = fmt(bi(' Выход вернулся к единице. Ложный ноль длился столько же единиц времени, сколько задержка инвертора: {w}.', ' The output is back at 1: the false 0 lasted {w} units, as long as the inverter’s delay.'), { w: r.glitch ? r.glitch[1] - r.glitch[0] + 1 : 0 });
  return { ru: `Момент ${k}: ${parts.map((p) => p.ru).join(', ')}.${tail.ru}`, en: `Time ${k}: ${parts.map((p) => p.en).join(', ')}.${tail.en}` };
}

export const RACE_META = {
  id: 'arch.m06.race',
  title: bi('Гонка сигналов', 'A race of signals'),
  summary: bi(
    'Схема y = A·B + ¬A·C, где B и C держат единицу. Вверху вентили с текущими значениями проводов, внизу осциллограмма: как менялся каждый провод после того, как переключился вход A.',
    'The circuit y = A·B + ¬A·C with B and C holding 1. At the top are the gates with the current values of the wires, at the bottom the waveform: how each wire changed after input A switched.',
  ),
};

export function raceScene(eng: LogicEngine): Scene<RState> {
  const run = (p: Params): Frame<RState>[] => {
    const inv = Number(p.inv ?? 2);
    const cover = p.cover === true;
    const fall = p.edge !== 'rise';
    const r = raceRun(eng, inv, cover, fall);
    return Array.from({ length: r.T + 1 }, (_, k) => ({
      id: `t${k}`,
      caption: caption(r, k, fall, inv),
      focus: k === 0 ? 'in-a' : r.v.y[k] !== r.v.y[k - 1] ? 'g-or' : r.v.inv[k] !== r.v.inv[k - 1] ? 'g-inv' : 'wave',
      state: { k, run: r, cover, inv, fall },
    }));
  };

  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    'in-a': card(bi('Вход A', 'Input A'), bi('Единственный вход, который меняется. B и C держат единицу всё время.', 'The only input that changes. B and C hold 1 the whole time.'), bi('Ручка «A переключается».', 'The knob “A switches”.')),
    'in-bc': card(bi('Входы B и C', 'Inputs B and C'), bi('Оба равны единице, поэтому по формуле y = A·B + ¬A·C выход равен единице при любом A.', 'Both are 1, so by the formula y = A·B + ¬A·C the output is 1 for any A.'), bi('Условие модели.', 'The model’s setting.')),
    'g-inv': card(bi('Инвертор', 'The inverter'), bi('Вентиль НЕ. Его задержку задаёт ручка, и пока он не ответил, на его выходе держится старое значение.', 'A NOT gate. The knob sets its delay: until it answers, its output holds the old value.'), bi('Ручка «Задержка инвертора».', 'The knob “Inverter delay”.')),
    'g-a1': card(bi('Вентиль A·B', 'Gate A·B'), bi('Первое произведение. Отвечает на A через одну единицу времени.', 'The first product. It answers A after one time unit.'), bi('Формула y = A·B + ¬A·C.', 'The formula y = A·B + ¬A·C.')),
    'g-a2': card(bi('Вентиль ¬A·C', 'Gate ¬A·C'), bi('Второе произведение. Получает A только через инвертор, поэтому отвечает позже первого.', 'The second product. It gets A only through the inverter, so it answers later than the first.'), bi('Формула y = A·B + ¬A·C.', 'The formula y = A·B + ¬A·C.')),
    'g-a3': card(bi('Вентиль B·C', 'Gate B·C'), bi('Лишнее по таблице произведение: оно не меняет ни одной строки, но равно единице всё время, пока B = C = 1, и держит выход.', 'A product the table does not need: it changes no row, but it is 1 the whole time while B = C = 1, and it holds the output.'), bi('Переключатель «Добавить B·C».', 'The switch “Add B·C”.')),
    'g-or': card(bi('Вентиль ИЛИ и выход y', 'The OR gate and output y'), bi('Выдаёт 1, пока хотя бы одно произведение равно 1. Если на миг оба равны 0, на выходе ложный ноль.', 'Outputs 1 while at least one product is 1. If both are 0 for a moment, the output shows a false 0.'), bi('Выход схемы.', 'The output of the circuit.')),
    wave: card(bi('Осциллограмма', 'The waveform'), bi('Значение каждого провода по единицам времени. Красным отмечен ложный ноль на выходе. Её записал движок логических схем в режиме событий.', 'The value of each wire by time unit. Red marks the false 0 at the output. The logic engine recorded it in event mode.'), bi('Движок курса.', 'The course engine.')),
    wire: card(bi('Провод', 'A wire'), bi('Зелёный несёт 1, серый несёт 0 в текущий момент.', 'Green carries 1, grey carries 0 at the current time.'), bi('Движок логических схем.', 'The logic engine.')),
  };

  return {
    ...RACE_META,
    knobs: [
      { id: 'inv', label: bi('Задержка инвертора в единицах времени', 'Inverter delay in time units'), kind: 'range', default: 2, min: 1, max: 4, step: 1 },
      { id: 'cover', label: bi('Добавить слагаемое B·C', 'Add the product B·C'), kind: 'toggle', default: false },
      { id: 'edge', label: bi('A переключается', 'A switches'), kind: 'choice', default: 'fall', options: [{ id: 'fall', label: bi('с 1 на 0', 'from 1 to 0') }, { id: 'rise', label: bi('с 0 на 1', 'from 0 to 1') }] },
    ],
    asks: [{
      id: 'cover',
      prompt: bi('В схему добавили третье произведение B·C. По таблице истинности оно ничего не меняет. Что станет с ложным нулём?', 'A third product B·C is added to the circuit. By the truth table it changes nothing. What will happen to the false 0?'),
      options: [{ id: 'gone', text: bi('Исчезнет', 'It will disappear') }, { id: 'stays', text: bi('Останется', 'It will stay') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'cover' && p.cover === true && p.edge !== 'rise',
      resolve: (f) => ((f[f.length - 1] as Frame<RState>).state.run.glitch ? 'stays' : 'gone'),
      why: bi('Пока B = C = 1, вентиль B·C выдаёт единицу всё время, пока A переключается. Вентилю ИЛИ хватает одной единицы, поэтому провал между A·B и ¬A·C больше не доходит до выхода.', 'While B = C = 1, gate B·C outputs 1 the whole time A is switching. One 1 is enough for the OR gate, so the gap between A·B and ¬A·C no longer reaches the output.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-inv',
    firstTouchLabel: bi('Замедлите инвертор', 'Slow the inverter down'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 420 }),
    run,
    objects(f) {
      const s = f.state;
      const r = s.run;
      const k = s.k;
      const val = (n: Net) => r.v[n][k];
      const st = (x: number) => (x ? 'live' : 'wire');
      const w = (key: string, pts: [number, number][], state: string): Obj[] =>
        pts.slice(1).map((b, i) => ({ key: `${key}-${i}`, kind: 'line', props: { pa: pts[i], pb: b }, state, card: 'wire' }));
      const out: Obj[] = [];
      out.push({ key: 'in-a', kind: 'text', x: 8, y: 30, w: 50, label: `A = ${val('a')}`, props: { size: 'small' }, state: val('a') ? 'ok' : 'muted', card: 'in-a' });
      out.push({ key: 'in-b', kind: 'text', x: 8, y: 80, w: 50, label: 'B = 1', props: { size: 'small' }, state: 'ok', card: 'in-bc' });
      out.push({ key: 'in-c', kind: 'text', x: 8, y: 196, w: 50, label: 'C = 1', props: { size: 'small' }, state: 'ok', card: 'in-bc' });
      out.push(...w('wa', [[60, 36], [260, 36]], st(val('a'))));
      out.push(...w('wai', [[90, 36], [90, 138], [130, 138]], st(val('a'))));
      out.push({ key: 'g-inv', kind: 'm6-gate', x: 130, y: 120, w: 50, h: 36, state: String(val('inv')), label: '¬', props: { type: 'not' }, card: 'g-inv' });
      out.push(...w('wb', [[60, 86], [230, 86], [230, 56], [260, 56]], 'live'));
      out.push(...w('wi', [[180, 138], [260, 138]], st(val('inv'))));
      out.push(...w('wc', [[60, 202], [236, 202], [236, 154], [260, 154]], 'live'));
      out.push({ key: 'g-a1', kind: 'm6-gate', x: 260, y: 22, w: 64, h: 48, state: String(val('a1')), label: 'A·B', props: { type: 'and' }, card: 'g-a1' });
      out.push({ key: 'g-a2', kind: 'm6-gate', x: 260, y: 122, w: 64, h: 48, state: String(val('a2')), label: '¬A·C', props: { type: 'and' }, card: 'g-a2' });
      out.push(...w('w1', [[324, 46], [380, 46], [380, 108], [420, 108]], st(val('a1'))));
      out.push(...w('w2', [[324, 146], [390, 146], [390, 124], [420, 124]], st(val('a2'))));
      if (s.cover) {
        out.push({ key: 'g-a3', kind: 'm6-gate', x: 260, y: 186, w: 64, h: 44, state: String(val('a3')), label: 'B·C', props: { type: 'and' }, card: 'g-a3' });
        out.push(...w('wb3', [[230, 86], [222, 86], [222, 196], [260, 196]], 'live'));
        out.push(...w('wc3', [[236, 202], [244, 202], [244, 220], [260, 220]], 'live'));
        out.push(...w('w3', [[324, 208], [400, 208], [400, 140], [420, 140]], st(val('a3'))));
      }
      out.push({ key: 'g-or', kind: 'm6-gate', x: 420, y: 100, w: 64, h: 48, state: String(val('y')), label: t(bi('ИЛИ', 'OR')), props: { type: 'or' }, card: 'g-or' });
      out.push(...w('wy', [[484, 124], [560, 124]], st(val('y'))));
      out.push({ key: 'out-y', kind: 'text', x: 566, y: 118, w: 70, label: `y = ${val('y')}`, props: { size: 'small' }, state: val('y') ? 'ok' : 'err', card: 'g-or' });
      const signals = [
        { name: 'A', v: r.v.a }, { name: '¬A', v: r.v.inv }, { name: 'A·B', v: r.v.a1 }, { name: '¬A·C', v: r.v.a2 },
        ...(s.cover ? [{ name: 'B·C', v: r.v.a3 }] : []),
        { name: 'y', v: r.v.y, mark: r.glitch ? [r.glitch[0], r.glitch[1] + 1] as [number, number] : undefined },
      ];
      out.push({ key: 'wave', kind: 'm6-wave', x: 10, y: 244, w: 620, h: 170, props: { signals, tmax: r.T + 1, now: k + 1 }, card: 'wave' });
      return out;
    },
    delta(_prev, next, c) {
      const r = next[next.length - 1].state.run;
      if (c.kind !== 'param') return null;
      const g = r.glitch ? r.glitch[1] - r.glitch[0] + 1 : 0;
      return g ? fmt(bi('Движок заново прогнал схему. На выходе ложный ноль, и его длина в единицах времени равна {g}.', 'The engine has run the circuit again: a false 0 at the output {g} time units wide.'), { g }) : bi('Движок заново прогнал схему: выход ни разу не опустился в ноль.', 'The engine has run the circuit again: the output never dropped to 0.');
    },
    jump: () => 0,
    done: bi('Поменяйте задержку инвертора и сравните ширину ложного нуля на осциллограмме. Затем переключите A с 0 на 1 и добавьте слагаемое B·C.', 'Change the inverter delay and compare the width of the false 0 on the waveform. Then switch A from 0 to 1 and add the product B·C.'),
  };
}
