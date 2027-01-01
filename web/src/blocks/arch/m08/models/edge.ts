// arch.m08.edge — «Фронт и окно установки» (lesson arch.flip-flop-clock).
// A D flip-flop of two D latches of NAND gates, the same circuit the learner
// builds: the master latch is open while the clock is 0, the slave while it
// is 1, so on the rising edge the master closes on the value it has and the
// slave passes it to Q. The knob moves the moment when D changes from 0 to
// 1 relative to the rising edge. Far before the edge the flip-flop stores
// the new 1, far after it keeps the old 0, and near the edge the gates of
// the master have not finished: the strip under the waveform shows, for
// every moment of the change, what the engine's flip-flop stored. The
// moments where it misbehaves are the window of setup and hold times.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine8 } from '../engine';
import '../kinds';
import { EDGE_META } from '../meta';
import { record, type Trace } from '../trace';


const t8 = (ru: string, en: string) => t(bi(ru, en));

/** Moment of the rising edge and of the falling edge in the script. */
export const EDGE_AT = 12;
const FALL_AT = 22;
export const EDGE_MIN = -6;
export const EDGE_MAX = 4;

const latch = (p: string) => [part(`${p}1`, 'nand'), part(`${p}2`, 'nand'), part(`${p}3`, 'nand'), part(`${p}4`, 'nand')];
const latchWires = (p: string, d: string, e: string, q: string) => `${d} ${p}1.a; ${e} ${p}1.b; ${p}1.y ${p}2.a; ${e} ${p}2.b; ${p}1.y ${p}3.a; ${p}4.y ${p}3.b; ${p}2.y ${p}4.a; ${p}3.y ${p}4.b; ${p}3.y ${q}`;

/** The flip-flop of the model: master latch m (open on clk = 0), slave latch s (open on clk = 1). */
export const edgeCircuit = () => circuit('edge', chipDef('edge', ['d', 'clk'], ['q', 'm'], [part('i', 'not'), ...latch('m'), ...latch('s')],
  `clk i.a; ${latchWires('m', 'd', 'i.y', 'm')}; ${latchWires('s', 'm3.y', 'clk', 'q')}`));

export type Outcome = 'ok' | 'old' | 'bad';

export interface EdgeRun extends Trace {
  dt: number;
  outcome: Outcome;
}

/** Runs the flip-flop with D rising `dt` units after the rising edge (negative: before it). */
export { EDGE_META };

export function edgeRun(eng: Engine8, dt: number): EdgeRun {
  const tr = record(eng, edgeCircuit(), ['clk', 'd', 'm', 'q'], [{ d: 0, clk: 1 }, { clk: 0 }], [
    { t: EDGE_AT + dt, set: { d: 1 } }, { t: EDGE_AT, set: { clk: 1 } }, { t: FALL_AT, set: { clk: 0 } },
  ], FALL_AT + 4);
  const q = tr.v.q.slice(EDGE_AT, FALL_AT);
  const changes = q.filter((x, i) => i > 0 && x !== q[i - 1]).length;
  const last = q[q.length - 1];
  const outcome: Outcome = q.includes(-1) || changes > 1 ? 'bad' : last === 1 ? 'ok' : 'old';
  return { ...tr, dt, outcome };
}

/** What the flip-flop stores for every shift of the change, from EDGE_MIN to EDGE_MAX. */
export const edgeWindow = (eng: Engine8) => Array.from({ length: EDGE_MAX - EDGE_MIN + 1 }, (_, i) => edgeRun(eng, EDGE_MIN + i).outcome);

export interface EdgeState { k: number; run: EdgeRun; window: Outcome[] }

function caption(r: EdgeRun, k: number): Bi {
  const at = EDGE_AT + r.dt;
  const vals = fmt(bi('Момент {k}: такт {c}, D = {d}, выход ведущей защёлки {m}, Q = {q}.', 'Time {k}: clock {c}, D = {d}, master latch output {m}, Q = {q}.'), { k, c: r.v.clk[k], d: r.v.d[k], m: r.v.m[k] < 0 ? '?' : r.v.m[k], q: r.v.q[k] < 0 ? '?' : r.v.q[k] });
  let tail = bi('', '');
  if (k === 0) tail = bi(' Такт равен 0, ведущая защёлка открыта и повторяет D, ведомая закрыта и держит Q.', ' The clock is 0, the master latch is open and follows D, the slave is closed and holds Q.');
  else if (k === at && k !== EDGE_AT) tail = bi(' Вход D сменился с 0 на 1.', ' Input D changed from 0 to 1.');
  else if (k === EDGE_AT) tail = r.dt === 0 ? bi(' Фронт такта и смена D пришли в один момент: ведущая защёлка закрывается, пока её вентили ещё не успели ответить на D.', ' The clock edge and the change of D came at the same moment: the master latch is closing before its gates have answered D.') : bi(' Фронт такта: ведущая защёлка закрывается на том, что у неё сейчас, а ведомая открывается и передаёт это на Q.', ' The clock edge: the master latch closes on what it has now, and the slave opens and passes it to Q.');
  else if (k === FALL_AT) tail = bi(' Такт упал в 0: ведомая защёлка закрылась и держит Q до следующего фронта.', ' The clock has fallen to 0: the slave latch has closed and holds Q until the next edge.');
  else if (k === FALL_AT - 1) tail = r.outcome === 'ok' ? bi(' Триггер записал новую единицу.', ' The flip-flop has stored the new 1.') : r.outcome === 'old' ? bi(' Триггер записал старый ноль: D сменился слишком поздно для этого фронта.', ' The flip-flop has stored the old 0: D changed too late for this edge.') : bi(' Вентили ведущей защёлки не закончили работу, когда она закрылась, и её петля качается, а вместе с ней качается Q.', ' The gates of the master latch had not finished when it closed, and its loop swings, and Q swings with it.');
  return { ru: vals.ru + tail.ru, en: vals.en + tail.en };
}

export function edgeScene(eng: Engine8): Scene<EdgeState> {
  let win: Outcome[] | null = null;
  const run = (p: Params): Frame<EdgeState>[] => {
    win ??= edgeWindow(eng);
    const r = edgeRun(eng, Number(p.dt ?? -5));
    return Array.from({ length: r.T + 1 }, (_, k) => ({
      id: `t${k}`,
      caption: caption(r, k),
      focus: k === EDGE_AT ? 'wave' : k === FALL_AT - 1 ? 'strip' : 'wave',
      state: { k, run: r, window: win! },
    }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    wave: card(bi('Осциллограмма', 'The waveform'), bi('Такт, вход D, выход ведущей защёлки и выход Q по единицам времени; единица — задержка одного вентиля НЕ-И. Её записал движок логических схем, прогнав триггер из 9 вентилей.', 'The clock, input D, the master latch output and output Q by time unit; a unit is the delay of one NAND gate. The logic engine recorded it by running the flip-flop of 9 gates.'), bi('Движок курса.', 'The course engine.')),
    strip: card(bi('Что записал триггер', 'What the flip-flop stored'), bi('Каждая клетка — отдельный прогон, в котором D сменился на столько единиц раньше или позже фронта, сколько написано под клеткой. Галочка значит, что записана новая единица, прочерк — старый ноль, крестик — сбой на выходе. Крестики и граница между галочками и прочерками образуют окно, в котором D должен стоять неподвижно.', 'Each cell is a separate run in which D changed as many units before or after the edge as written under the cell. A tick means the new 1 was stored, a dash the old 0, a cross a misbehaving output. The crosses and the border between ticks and dashes form the window in which D must stay still.'), bi('Ручка «Когда меняется D».', 'The knob “When D changes”.')),
    clock: card(bi('Такт', 'The clock'), bi('Сигнал, который раз в период поднимается в 1 и опускается в 0. Триггер записывает D на подъёме, то есть на фронте.', 'A signal that rises to 1 and falls to 0 once a period. The flip-flop stores D on the rise, the edge.'), bi('Генератор такта.', 'The clock generator.')),
  };
  return {
    ...EDGE_META,
    knobs: [{ id: 'dt', label: bi('Когда меняется D, в единицах до фронта (−) или после (+)', 'When D changes, in units before the edge (−) or after it (+)'), kind: 'range', default: -5, min: EDGE_MIN, max: EDGE_MAX, step: 1, format: (v) => (v > 0 ? `+${v}` : String(v)) }],
    asks: [{
      id: 'late',
      prompt: bi('Теперь D сменится в тот же момент, когда приходит фронт такта. Что запишет триггер?', 'Now D changes at the same moment as the clock edge. What will the flip-flop store?'),
      options: [{ id: 'ok', text: bi('Новую единицу', 'The new 1') }, { id: 'old', text: bi('Старый ноль', 'The old 0') }, { id: 'bad', text: bi('Будет сбой', 'It will misbehave') }],
      trigger: (c) => c.kind === 'param' && c.id === 'dt' && c.value === 0,
      resolve: (f) => (f[f.length - 1] as Frame<EdgeState>).state.run.outcome,
      why: bi('Новому значению D нужно время, чтобы обойти петлю ведущей защёлки. Фронт закрыл защёлку, когда вентили ещё не договорились, и её петля закачалась, как защёлка RS при одновременном отпускании кнопок. Поэтому D должен стоять неподвижно некоторое время до фронта, и это время называется временем установки.', 'The new value of D needs time to go around the loop of the master latch. The edge closed the latch before the gates had agreed, and its loop began to swing, like the SR latch when both buttons are released together. This is why D must stay still for some time before the edge, and that time is called the setup time.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-dt',
    firstTouchLabel: bi('Сдвиньте смену D к фронту', 'Move the change of D towards the edge'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 400 }),
    run,
    objects(f) {
      const { k, run: r, window } = f.state;
      const out: Obj[] = [];
      const signals = [
        { name: t8('такт', 'clock'), v: r.v.clk },
        { name: 'D', v: r.v.d },
        { name: t8('ведущ.', 'master'), v: r.v.m.map((x) => Math.max(0, x)) },
        { name: 'Q', v: r.v.q.map((x) => Math.max(0, x)), mark: r.outcome === 'bad' ? [EDGE_AT, FALL_AT] as [number, number] : undefined },
      ];
      out.push({ key: 'edge-mark', kind: 'text', x: 60 + (EDGE_AT * 550) / (r.T + 1) - 30, y: 8, w: 120, label: t8('фронт ↑', 'edge ↑'), props: { size: 'small' }, card: 'clock' });
      out.push({ key: 'wave', kind: 'm6-wave', x: 10, y: 30, w: 620, h: 220, props: { signals, tmax: r.T + 1, now: k + 1 }, card: 'wave' });
      out.push({ key: 'strip-t', kind: 'text', x: 10, y: 270, w: 620, label: t8('Что записал триггер при каждом сдвиге смены D:', 'What the flip-flop stored at each shift of the change of D:'), props: { size: 'small' }, card: 'strip' });
      out.push({ key: 'strip', kind: 'm8-strip', x: 10, y: 290, w: 620, h: 52, props: { cells: window.map((v, i) => ({ v, label: String(EDGE_MIN + i) })), sel: r.dt - EDGE_MIN }, card: 'strip' });
      const res = r.outcome === 'ok' ? t8('✓ записана новая единица', '✓ the new 1 is stored') : r.outcome === 'old' ? t8('— записан старый ноль', '— the old 0 is stored') : t8('⨯ сбой на выходе', '⨯ the output misbehaves');
      out.push({ key: 'res', kind: 'text', x: 10, y: 360, w: 620, label: res, props: { size: 'small' }, state: r.outcome === 'bad' ? 'err' : r.outcome === 'ok' ? 'ok' : 'muted', card: 'strip' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const r = next[next.length - 1].state.run;
      const what = r.outcome === 'ok' ? bi('записал новую единицу', 'stored the new 1') : r.outcome === 'old' ? bi('оставил старый ноль', 'kept the old 0') : bi('выдал сбой', 'misbehaved');
      const dt = r.dt > 0 ? `+${r.dt}` : String(r.dt);
      return { ru: `Движок прогнал триггер со сменой D в момент ${dt} относительно фронта, и триггер ${what.ru}.`, en: `The engine ran the flip-flop with D changing at ${dt} relative to the edge, and the flip-flop ${what.en}.` };
    },
    jump: () => 0,
    done: bi('Пройдите ручкой от −6 до +4 и найдите на полосе, с какого сдвига триггер перестаёт записывать новую единицу. Это граница окна установки и удержания для этой схемы.', 'Move the knob from −6 to +4 and find on the strip from which shift the flip-flop stops storing the new 1. This is the border of the setup and hold window for this circuit.'),
  };
}

