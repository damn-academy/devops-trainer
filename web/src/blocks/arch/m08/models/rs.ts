// arch.m08.rs — «Защёлка RS» (lesson arch.feedback-latch). Two NOR gates,
// each feeding the other's input, remember a bit: a pulse on S sets Q to 1,
// a pulse on R resets it to 0, and with both inputs at 0 the loop holds the
// last value. The third choice presses S and R together and releases both
// at the same moment: with equal gate delays both outputs rise and fall
// together, the loop oscillates, and it settles only when something breaks
// the symmetry. In the model the push is a short pulse on a hidden third
// input of one gate, at a moment and on a side chosen by the attempt number
// (the seed); in a real chip thermal noise decides. Every value comes from
// the event simulator of the logic engine, sampled at every time unit.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { chipDef, circuit, part } from '../../../../engine/logic/build';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import type { Engine8 } from '../engine';
import '../kinds';
import { RS_META } from '../meta';
import { record, type Trace } from '../trace';


/** The latch with a hidden third input on each gate: k1 pushes Q to 0, k2 pushes ¬Q to 0. */
export const rsCircuit = () => circuit('rs', chipDef('rs', ['s', 'r', 'k1', 'k2'], ['q', 'qb'],
  [part('n1', 'nor', { inputs: 3 }), part('n2', 'nor', { inputs: 3 })],
  'r n1.a; n2.y n1.b; k1 n1.c; s n2.a; n1.y n2.b; k2 n2.c; n1.y q; n2.y qb'));

export type RsAct = 'set' | 'reset' | 'both';

export interface RsRun extends Trace {
  act: RsAct;
  /** For «both»: the moment of the push and the gate it pushes, or null. */
  push: { t: number; side: 'q' | 'qb' } | null;
  /** The first and last moment when Q and ¬Q were equal after the release (the oscillation), or null. */
  osc: [number, number] | null;
}

/** Where and when the push comes for attempt `seed` (1…6): 2 to 4 periods of oscillation, on alternating sides. */
export const rsPush = (seed: number) => ({ t: 6 + 2 * (1 + (seed % 3)) + (seed % 2), side: (seed % 2 ? 'q' : 'qb') as 'q' | 'qb' });

export { RS_META };

export function rsRun(eng: Engine8, act: RsAct, seed = 1): RsRun {
  const zero = { s: 0, r: 0, k1: 0, k2: 0 };
  const pre = act === 'reset' ? [{ ...zero, s: 1 }, { s: 0 }] : [{ ...zero, r: 1 }, { r: 0 }];
  let script: { t: number; set: Record<string, number> }[];
  let push: RsRun['push'] = null;
  let T = 10;
  if (act === 'set') script = [{ t: 1, set: { s: 1 } }, { t: 5, set: { s: 0 } }];
  else if (act === 'reset') script = [{ t: 1, set: { r: 1 } }, { t: 5, set: { r: 0 } }];
  else {
    push = rsPush(seed);
    const k = push.side === 'q' ? 'k1' : 'k2';
    script = [{ t: 1, set: { s: 1, r: 1 } }, { t: 5, set: { s: 0, r: 0 } }, { t: push.t, set: { [k]: 1 } }, { t: push.t + 2, set: { [k]: 0 } }];
    T = push.t + 6;
  }
  const tr = record(eng, rsCircuit(), ['s', 'r', 'q', 'qb'], pre, script, T);
  const eq = tr.v.q.flatMap((x, k) => (k > 5 && x === tr.v.qb[k] && x === 1 ? [k] : []));
  return { ...tr, act, push, osc: act === 'both' && eq.length ? [eq[0], eq[eq.length - 1] + 1] : null };
}

export interface RsState { k: number; run: RsRun }

const v01 = (x: number) => (x < 0 ? '?' : String(x));

function caption(r: RsRun, k: number): Bi {
  const q = r.v.q[k], qb = r.v.qb[k], s = r.v.s[k], rr = r.v.r[k];
  const lead = fmt(bi('Момент {k}: S = {s}, R = {r}, Q = {q}, ¬Q = {qb}.', 'Time {k}: S = {s}, R = {r}, Q = {q}, ¬Q = {qb}.'), { k, s, r: rr, q: v01(q), qb: v01(qb) });
  let tail: Bi;
  if (k === 0) tail = r.act === 'reset' ? bi(' Защёлка хранит единицу: Q = 1 держит нижний вентиль в нуле, а этот ноль держит верхний вентиль в единице.', ' The latch holds a 1: Q = 1 keeps the lower gate at 0, and that 0 keeps the upper gate at 1.') : bi(' Защёлка хранит ноль: ¬Q = 1 держит верхний вентиль в нуле, а Q = 0 держит нижний вентиль в единице. Петля сама себя поддерживает.', ' The latch holds a 0: ¬Q = 1 keeps the upper gate at 0, and Q = 0 keeps the lower gate at 1. The loop keeps itself up.');
  else if (r.act !== 'both') {
    if (k === 1) tail = r.act === 'set' ? bi(' Нажали S: нижний вентиль получил единицу на вход, и через одну единицу времени его выход ¬Q упадёт в ноль.', ' S is pressed: the lower gate gets a 1 at its input, and one time unit later its output ¬Q falls to 0.') : bi(' Нажали R: верхний вентиль получил единицу, и его выход Q упадёт в ноль.', ' R is pressed: the upper gate gets a 1, and its output Q falls to 0.');
    else if (k === 5) tail = bi(' Кнопку отпустили, но выход не изменился: теперь его держит обратная связь, а не кнопка.', ' The button is released, but the output has not changed: feedback holds it now, not the button.');
    else if (k > 5) tail = fmt(bi(' Обе кнопки отпущены, и защёлка помнит {q}.', ' Both buttons are released, and the latch remembers {q}.'), { q: v01(q) });
    else tail = bi(' Изменение обошло петлю, и оба выхода снова противоположны.', ' The change has gone around the loop, and the two outputs are opposite again.');
  } else {
    if (k < 5) tail = k === 1 ? bi(' Нажали S и R вместе. Оба вентиля получили единицу на вход, и оба выхода станут нулями: Q и ¬Q больше не противоположны.', ' S and R are pressed together. Both gates get a 1 at an input, and both outputs become 0: Q and ¬Q are no longer opposite.') : bi(' Пока обе кнопки нажаты, оба выхода равны нулю.', ' While both buttons are pressed, both outputs are 0.');
    else if (k === 5) tail = bi(' Обе кнопки отпустили в один и тот же момент. Вентили одинаково быстрые, и каждый видит на входах одни нули.', ' Both buttons are released at the same moment. The gates are equally fast, and each sees only zeros at its inputs.');
    else if (r.push && k >= r.push.t && k < r.push.t + 2) tail = r.push.side === 'q' ? bi(' Случайный толчок пришёл на верхний вентиль и сбил его выход в ноль. В модели толчок выбирает номер попытки, а в настоящем кристалле его даёт тепловой шум.', ' A random push has reached the upper gate and knocked its output to 0. In the model the attempt number chooses the push; in a real chip thermal noise gives it.') : bi(' Случайный толчок пришёл на нижний вентиль и сбил его выход в ноль. В модели толчок выбирает номер попытки, а в настоящем кристалле его даёт тепловой шум.', ' A random push has reached the lower gate and knocked its output to 0. In the model the attempt number chooses the push; in a real chip thermal noise gives it.');
    else if (r.push && k >= r.push.t + 2) tail = fmt(bi(' Симметрия нарушена, и защёлка успокоилась на Q = {q}. Заранее предсказать этот бит было нельзя.', ' The symmetry is broken, and the latch has settled at Q = {q}. This bit could not be predicted in advance.'), { q: v01(q) });
    else tail = q === 1 ? bi(' Оба вентиля видели нули и оба выдали единицу. Теперь каждый видит единицу и выдаст ноль, и петля качается.', ' Both gates saw zeros and both gave a 1. Now each sees a 1 and will give 0: the loop swings.') : bi(' Оба выхода снова упали в ноль, и через единицу времени оба поднимутся. Это колебание, и по нему нельзя сказать, что хранит защёлка.', ' Both outputs have fallen to 0 again, and one unit later both will rise. This is an oscillation, and it does not say what the latch holds.');
  }
  return { ru: lead.ru + tail.ru, en: lead.en + tail.en };
}

export function rsScene(eng: Engine8): Scene<RsState> {
  const run = (p: Params): Frame<RsState>[] => {
    const r = rsRun(eng, (p.act as RsAct) ?? 'set', Number(p.seed ?? 1));
    return Array.from({ length: r.T + 1 }, (_, k) => ({
      id: `t${k}`,
      caption: caption(r, k),
      focus: k === 0 ? 'loop' : r.push && k === r.push.t ? (r.push.side === 'q' ? 'g1' : 'g2') : r.v.q[k] !== r.v.q[k - 1] ? 'g1' : r.v.qb[k] !== r.v.qb[k - 1] ? 'g2' : 'wave',
      state: { k, run: r },
    }));
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const cards: Record<string, Card> = {
    s: card(bi('Вход S', 'Input S'), bi('Вход установки (set). Единица на нём переводит ¬Q в ноль, и обратная связь переводит Q в единицу.', 'The set input. A 1 on it knocks ¬Q to 0, and feedback raises Q to 1.'), bi('Ручка «Что сделать».', 'The knob “What to do”.')),
    r: card(bi('Вход R', 'Input R'), bi('Вход сброса (reset). Единица на нём сбрасывает Q в ноль.', 'The reset input. A 1 on it knocks Q to 0.'), bi('Ручка «Что сделать».', 'The knob “What to do”.')),
    g1: card(bi('Верхний вентиль НЕ-ИЛИ', 'The upper NOR gate'), bi('Выдаёт 1, только когда на всех его входах 0. Входы: R и выход нижнего вентиля ¬Q. Его выход и есть Q.', 'Outputs 1 only when all its inputs are 0. Its inputs are R and the lower gate’s output ¬Q. Its output is Q.'), bi('Вентиль из модуля 6.', 'A gate from module 6.')),
    g2: card(bi('Нижний вентиль НЕ-ИЛИ', 'The lower NOR gate'), bi('Входы: S и выход верхнего вентиля Q. Его выход ¬Q обычно противоположен Q.', 'Its inputs are S and the upper gate’s output Q. Its output ¬Q is normally the opposite of Q.'), bi('Вентиль из модуля 6.', 'A gate from module 6.')),
    loop: card(bi('Обратная связь', 'Feedback'), bi('Выход каждого вентиля заведён на вход другого. Пока S = R = 0, петля держит то значение, которое в ней уже есть: так схема помнит бит.', 'Each gate’s output is wired to the other gate’s input. While S = R = 0, the loop keeps the value already in it: this is how the circuit remembers a bit.'), bi('Провода крест-накрест между вентилями.', 'The crossed wires between the gates.')),
    wave: card(bi('Осциллограмма', 'The waveform'), bi('Значение каждого провода по единицам времени; одна единица — задержка одного вентиля. Красным отмечено время, когда Q и ¬Q оба равны единице и защёлка качается. Её записал движок логических схем в режиме событий.', 'The value of each wire by time unit; one unit is the delay of one gate. Red marks the time when Q and ¬Q are both 1 and the latch swings. The logic engine recorded it in event mode.'), bi('Движок курса.', 'The course engine.')),
    push: card(bi('Случайный толчок', 'The random push'), bi('Короткий импульс на скрытом третьем входе одного вентиля. Он заменяет в модели тепловой шум, который в настоящем кристалле рано или поздно выводит защёлку из равновесия. Где и когда он придёт, выбирает ручка «Попытка».', 'A short pulse on a hidden third input of one gate. In the model it stands for the thermal noise that sooner or later moves a latch in a real chip out of balance. The knob “Attempt” chooses where and when it comes.'), bi('Ручка «Попытка».', 'The knob “Attempt”.')),
    wire: card(bi('Провод', 'A wire'), bi('Зелёный несёт 1, серый несёт 0 в текущий момент.', 'Green carries 1, grey carries 0 at the current time.'), bi('Движок логических схем.', 'The logic engine.')),
  };
  return {
    ...RS_META,
    knobs: [
      { id: 'act', label: bi('Что сделать', 'What to do'), kind: 'choice', default: 'set', options: [
        { id: 'set', label: bi('нажать и отпустить S', 'press and release S') },
        { id: 'reset', label: bi('нажать и отпустить R', 'press and release R') },
        { id: 'both', label: bi('нажать S и R вместе и отпустить обе', 'press S and R together and release both') },
      ] },
      { id: 'seed', label: bi('Попытка', 'Attempt'), kind: 'range', default: 1, min: 1, max: 6, step: 1, when: (p) => p.act === 'both' },
    ],
    asks: [{
      id: 'both',
      prompt: bi('Сейчас нажмут S и R вместе и отпустят обе кнопки в один и тот же момент. Что будет хранить защёлка?', 'Now S and R will be pressed together and both released at the same moment. What will the latch hold?'),
      options: [{ id: 'one', text: bi('Единицу: S главнее', 'A 1: S wins') }, { id: 'zero', text: bi('Ноль: R главнее', 'A 0: R wins') }, { id: 'chance', text: bi('Заранее не сказать', 'It cannot be said in advance') }],
      trigger: (c) => c.kind === 'param' && c.id === 'act' && c.value === 'both',
      resolve: () => 'chance',
      why: bi('Схема симметрична, и после одновременного отпускания оба вентиля делают одно и то же: защёлка качается, пока случайность не нарушит равновесие. Меняйте попытку, и результат будет разным.', 'The circuit is symmetric, and after a simultaneous release both gates do the same thing: the latch swings until chance breaks the balance. Change the attempt, and the result will differ.'),
    }],
    cards,
    autoplay: true,
    firstTouch: 'knob-act',
    firstTouchLabel: bi('Нажмите S и R вместе', 'Press S and R together'),
    scrollOnPhone: true,
    size: () => ({ w: 640, h: 420 }),
    run,
    objects(f) {
      const { k, run: r } = f.state;
      const val = (n: string) => r.v[n][k];
      const st = (x: number) => (x === 1 ? 'live' : 'wire');
      const w = (key: string, pts: [number, number][], state: string, card = 'wire'): Obj[] =>
        pts.slice(1).map((b, i) => ({ key: `${key}-${i}`, kind: 'line', props: { pa: pts[i], pb: b }, state, card }));
      const out: Obj[] = [];
      out.push({ key: 'in-r', kind: 'text', x: 10, y: 38, w: 60, label: `R = ${val('r')}`, props: { size: 'small' }, state: val('r') ? 'ok' : 'muted', card: 'r' });
      out.push({ key: 'in-s', kind: 'text', x: 10, y: 176, w: 60, label: `S = ${val('s')}`, props: { size: 'small' }, state: val('s') ? 'ok' : 'muted', card: 's' });
      out.push(...w('wr', [[70, 44], [250, 44]], st(val('r'))));
      out.push(...w('ws', [[70, 182], [250, 182]], st(val('s'))));
      out.push({ key: 'g1', kind: 'm6-gate', x: 250, y: 30, w: 80, h: 50, state: String(Math.max(0, val('q'))), label: t(bi('НЕ-ИЛИ', 'NOR')), props: { type: 'or' }, card: 'g1' });
      out.push({ key: 'g2', kind: 'm6-gate', x: 250, y: 148, w: 80, h: 50, state: String(Math.max(0, val('qb'))), label: t(bi('НЕ-ИЛИ', 'NOR')), props: { type: 'or' }, card: 'g2' });
      out.push(...w('wq', [[330, 55], [520, 55]], st(val('q'))));
      out.push(...w('wqb', [[330, 173], [520, 173]], st(val('qb'))));
      // The crossed feedback wires.
      out.push(...w('fq', [[400, 55], [400, 100], [220, 130], [220, 166], [250, 166]], st(val('q')), 'loop'));
      out.push(...w('fqb', [[420, 173], [420, 128], [230, 98], [230, 62], [250, 62]], st(val('qb')), 'loop'));
      out.push({ key: 'out-q', kind: 'text', x: 526, y: 49, w: 100, label: `Q = ${v01(val('q'))}`, props: { size: 'small' }, state: val('q') === 1 ? 'ok' : 'muted', card: 'g1' });
      out.push({ key: 'out-qb', kind: 'text', x: 526, y: 167, w: 100, label: `¬Q = ${v01(val('qb'))}`, props: { size: 'small' }, state: val('qb') === 1 ? 'ok' : 'muted', card: 'g2' });
      if (r.push && k >= r.push.t && k < r.push.t + 2) {
        const y = r.push.side === 'q' ? 92 : 210;
        out.push({ key: 'push', kind: 'text', x: 250, y, w: 160, label: t(bi('толчок шума', 'a push of noise')), props: { size: 'small' }, state: 'err', card: 'push' });
      }
      const mark = r.osc && r.osc[0] <= k + 1 ? r.osc : undefined;
      const signals = [
        { name: 'S', v: r.v.s }, { name: 'R', v: r.v.r },
        { name: 'Q', v: r.v.q.map((x) => Math.max(0, x)), mark },
        { name: '¬Q', v: r.v.qb.map((x) => Math.max(0, x)), mark },
      ];
      out.push({ key: 'wave', kind: 'm6-wave', x: 10, y: 244, w: 620, h: 170, props: { signals, tmax: r.T + 1, now: k + 1 }, card: 'wave' });
      return out;
    },
    delta(_prev, next, c) {
      if (c.kind !== 'param') return null;
      const r = next[next.length - 1].state.run;
      const q = r.v.q[r.T];
      if (r.act === 'both') return fmt(bi('Движок заново прогнал схему. Защёлка качалась {n} единиц времени и остановилась на Q = {q}.', 'The engine has run the circuit again. The latch swung for {n} time units and stopped at Q = {q}.'), { n: r.osc ? r.osc[1] - r.osc[0] : 0, q: v01(q) });
      return fmt(bi('Движок заново прогнал схему, и защёлка хранит Q = {q}.', 'The engine has run the circuit again, and the latch holds Q = {q}.'), { q: v01(q) });
    },
    jump: () => 0,
    done: bi('Выберите «нажать S и R вместе» и смените несколько попыток: защёлка качается разное время и останавливается то на единице, то на нуле.', 'Choose “press S and R together” and try several attempts: the latch swings for a different time and stops on a 1 or on a 0.'),
  };
}
