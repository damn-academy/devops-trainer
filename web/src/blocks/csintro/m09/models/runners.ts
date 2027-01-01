// csintro.runners — «Забег функций» (plan, module 9, lesson 9.2). Four
// runners race on lanes; the lane of a runner is as long as the number of
// steps its algorithm takes on a problem of size n: c·n, c·n·log₂n, c·n²
// and c·2ⁿ, where c is the lane's multiplier. All runners make the same
// billion steps a second, so the one with the shortest lane finishes first.
// The model clock jumps from a microsecond to a millisecond, a second, a
// minute and on to millions of years; at each mark the runners stand where
// their share of steps has brought them. The knob «размер задачи» moves the
// finish of every lane, the multipliers make a lane longer without changing
// how it grows. For small n a quadratic runner with a small multiplier beats
// a linear one with a large multiplier; as n grows, the growth rate wins.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, line, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type LaneId = 'lin' | 'nlog' | 'sq' | 'exp';
export const LANES: LaneId[] = ['lin', 'nlog', 'sq', 'exp'];
export const SPEED = 1e9;

/** log10 of the steps of a lane at size n with multiplier c (exact for huge 2ⁿ). */
export function log10Steps(lane: LaneId, n: number, c: number): number {
  const lc = Math.log10(c);
  if (lane === 'lin') return lc + Math.log10(n);
  if (lane === 'nlog') return lc + Math.log10(n * Math.max(1, Math.log2(n)));
  if (lane === 'sq') return lc + 2 * Math.log10(n);
  return lc + n * Math.log10(2);
}

/** Model seconds to finish, as log10. */
export const log10Time = (lane: LaneId, n: number, c: number) => log10Steps(lane, n, c) - Math.log10(SPEED);

export const MARKS = [-6, -3, 0, Math.log10(60), Math.log10(3600), Math.log10(86400), Math.log10(31_557_600), Math.log10(31_557_600 * 100), Math.log10(31_557_600 * 1e6)];
const MARK_NAME: Bi[] = [
  bi('1 микросекунда', '1 microsecond'), bi('1 миллисекунда', '1 millisecond'), bi('1 секунда', '1 second'), bi('1 минута', '1 minute'), bi('1 час', '1 hour'),
  bi('1 сутки', '1 day'), bi('1 год', '1 year'), bi('100 лет', '100 years'), bi('миллион лет', 'a million years'),
];

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).split('').map((d) => (d === '-' ? '⁻' : SUP[Number(d)])).join('');

/** A number given by its log10, in words both languages read: 1 234 567 or 1,2 · 10³⁰. */
export function bigNum(l10: number): Bi {
  if (l10 < 15) {
    const v = Math.round(10 ** l10);
    return bi(v.toLocaleString('ru-RU').replace(/\s/g, ' '), v.toLocaleString('en-US'));
  }
  const k = Math.floor(l10);
  const m = 10 ** (l10 - k);
  return bi(`${m.toFixed(1).replace('.', ',')} · 10${sup(k)}`, `${m.toFixed(1)} · 10${sup(k)}`);
}

/** A duration given by log10 of seconds. */
export function duration(l10: number): Bi {
  const sec = 10 ** l10;
  const r1 = (x: number) => (x >= 10 ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, ''));
  const ruN = (x: number) => r1(x).replace('.', ',');
  if (l10 < -6) return bi(`${ruN(sec * 1e9)} нс`, `${r1(sec * 1e9)} ns`);
  if (l10 < -3) return bi(`${ruN(sec * 1e6)} мкс`, `${r1(sec * 1e6)} µs`);
  if (l10 < 0) return bi(`${ruN(sec * 1e3)} мс`, `${r1(sec * 1e3)} ms`);
  if (sec < 60) return bi(`${ruN(sec)} с`, `${r1(sec)} s`);
  if (sec < 3600) return bi(`${ruN(sec / 60)} мин`, `${r1(sec / 60)} min`);
  if (sec < 86400) return bi(`${ruN(sec / 3600)} ч`, `${r1(sec / 3600)} h`);
  if (sec < 31_557_600) return bi(`${ruN(sec / 86400)} сут`, `${r1(sec / 86400)} days`);
  const ly = l10 - Math.log10(31_557_600);
  if (ly < 6) {
    const y = 10 ** ly;
    return bi(`${ruN(y)} ${yearsRu(y)}`, `${r1(y)} years`);
  }
  const b = bigNum(ly);
  return bi(`${b.ru} лет`, `${b.en} years`);
}

function yearsRu(y: number): string {
  if (y % 1 !== 0 && y < 10) return 'года';
  const n = Math.round(y);
  const d = n % 10, dd = n % 100;
  if (d === 1 && dd !== 11) return 'год';
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return 'года';
  return 'лет';
}

export const LANE_NAME: Record<LaneId, Bi> = {
  lin: bi('n', 'n'),
  nlog: bi('n · log₂ n', 'n · log₂ n'),
  sq: bi('n²', 'n²'),
  exp: bi('2ⁿ', '2ⁿ'),
};

export interface RS {
  n: number;
  c: Record<LaneId, number>;
  /** log10 of the model seconds shown, or null at the start. */
  at: number | null;
  done: boolean;
}

const mult = (p: Params, l: LaneId) => Number(p[`c_${l}`] ?? (l === 'lin' ? 100 : 1));
const laneLabel = (l: LaneId, c: number): Bi => bi(`${c} · ${LANE_NAME[l].ru}`, `${c} · ${LANE_NAME[l].en}`);

/** The order in which the lanes finish (fastest first). */
export function finishOrder(n: number, c: Record<LaneId, number>): LaneId[] {
  return [...LANES].sort((a, b) => log10Steps(a, n, c[a]) - log10Steps(b, n, c[b]));
}

export function runnersRun(p: Params): Frame<RS>[] {
  const n = Number(p.n ?? 20);
  const c = Object.fromEntries(LANES.map((l) => [l, mult(p, l)])) as Record<LaneId, number>;
  const times = LANES.map((l) => log10Time(l, n, c[l]));
  const order = finishOrder(n, c);
  const frames: Frame<RS>[] = [{
    id: 'start', focus: 'lanes', state: { n, c, at: null, done: false },
    caption: fmt(bi('Размер задачи n = {n}. Длина каждой дорожки — число шагов её алгоритма, а все бегуны делают по миллиарду шагов в секунду. Нажмите «Шаг вперёд», и модельные часы пойдут.', 'Problem size n = {n}. The length of each lane is the number of steps of its algorithm, and every runner makes a billion steps a second. Press “Step forward”, and the model clock starts.'), { n }),
  }];
  const last = Math.max(...times);
  for (let k = 0; k < MARKS.length; k++) {
    const m = MARKS[k];
    const fin = LANES.filter((_l, i) => times[i] <= m);
    const run = LANES.filter((_l, i) => times[i] > m);
    const names = (ls: LaneId[]) => ls.map((l) => laneLabel(l, c[l]));
    const join = (bs: Bi[]) => bi(bs.map((b) => b.ru).join(', '), bs.map((b) => b.en).join(', '));
    frames.push({
      id: `m${k}`, focus: 'clock', state: { n, c, at: m, done: !run.length },
      caption: run.length === 0
        ? fmt(bi('На часах {t}, и финишировали все дорожки. Первой пришла дорожка {first}.', 'The clock shows {te}, and every lane has finished. The first to arrive was the lane {firstE}.'), { t: MARK_NAME[k].ru, te: MARK_NAME[k].en, first: laneLabel(order[0], c[order[0]]).ru, firstE: laneLabel(order[0], c[order[0]]).en })
        : fin.length === 0
          ? fmt(bi('На часах {t}, и ни одна дорожка ещё не финишировала: впереди бегун {first}.', 'The clock shows {te}, and no lane has finished yet: the runner {firstE} is ahead.'), { t: MARK_NAME[k].ru, te: MARK_NAME[k].en, first: laneLabel(order[0], c[order[0]]).ru, firstE: laneLabel(order[0], c[order[0]]).en })
          : fmt(bi('На часах {t}. Дорожки, которые уже финишировали: {fin}; дорожки, которые ещё бегут: {run}.', 'The clock shows {te}. The lanes {finE} have finished, while the lanes {runE} are still running.'), { t: MARK_NAME[k].ru, te: MARK_NAME[k].en, fin: join(names(fin)).ru, finE: join(names(fin)).en, run: join(names(run)).ru, runE: join(names(run)).en }),
    });
    if (!run.length || m >= last) break;
  }
  const slowest = order[order.length - 1];
  frames.push({
    id: 'finish', focus: 'lanes', state: { n, c, at: Infinity, done: true },
    caption: fmt(bi('Итог при n = {n}: первой финиширует дорожка {first} за {tf}, последней — {last} за {tl}. Порядок мест зависит от n: увеличьте размер задачи и посмотрите, кто обгонит кого.', 'The result at n = {n}: the lane {firstE} finishes first in {tfE}, and {lastE} finishes last in {tlE}. The order of places depends on n: increase the problem size and see who overtakes whom.'), {
      n, first: laneLabel(order[0], c[order[0]]).ru, firstE: laneLabel(order[0], c[order[0]]).en, tf: duration(log10Time(order[0], n, c[order[0]])).ru, tfE: duration(log10Time(order[0], n, c[order[0]])).en,
      last: laneLabel(slowest, c[slowest]).ru, lastE: laneLabel(slowest, c[slowest]).en, tl: duration(log10Time(slowest, n, c[slowest])).ru, tlE: duration(log10Time(slowest, n, c[slowest])).en,
    }),
  });
  return frames;
}

const SIZES = [5, 10, 20, 30, 40, 60, 100, 1000, 100_000];
const MULTS = [1, 10, 100];

export const runnersScene: Scene<RS> = {
  id: 'csintro.runners',
  title: bi('Забег функций', 'A race of functions'),
  summary: bi(
    'Четыре бегуна делают по миллиарду шагов в секунду, но дорожки у них разной длины: c·n, c·n·log₂n, c·n² и c·2ⁿ шагов. Бегун-точка движется по дорожке, флажок отмечает финиш, справа написано, сколько шагов в дорожке и сколько времени займёт её путь. Модельные часы прыгают от микросекунды до миллиона лет.',
    'Four runners each make a billion steps a second, but their lanes differ in length: c·n, c·n·log₂n, c·n² and c·2ⁿ steps. A dot runs along each lane, a flag marks the finish, and on the right you see how many steps the lane has and how long its run will take. The model clock jumps from a microsecond to a million years.'),
  legend: [
    { cls: 'sw-ok', text: bi('финишировал', 'finished') },
    { cls: 'sw-warn', text: bi('ещё бежит', 'still running') },
  ],
  knobs: [
    { id: 'n', label: bi('Размер задачи n (сколько товаров в списке)', 'Problem size n (how many items in the list)'), kind: 'choice', default: '20', options: SIZES.map((v) => ({ id: String(v), label: bi(v.toLocaleString('ru-RU').replace(/\s/g, ' '), v.toLocaleString('en-US')) })), group: bi('Задача', 'The problem') },
    ...LANES.map((l) => ({ id: `c_${l}`, label: bi(`Множитель дорожки ${LANE_NAME[l].ru}: сколько действий стоит один её шаг`, `Multiplier of the lane ${LANE_NAME[l].en}: how many actions one of its steps costs`), kind: 'choice' as const, default: l === 'lin' ? '100' : '1', options: MULTS.map((m) => ({ id: String(m), label: bi(String(m), String(m)) })), group: bi('Множители', 'Multipliers') })),
  ],
  asks: [
    {
      id: 'overtake',
      prompt: bi('Размер задачи станет 1000. Множитель дорожки n — 100, дорожки n² — 1. Кто из этих двух финиширует раньше?', 'The problem size becomes 1000. The multiplier of the lane n is 100, of the lane n² it is 1. Which of these two finishes first?'),
      options: [{ id: 'lin', text: bi('100 · n', '100 · n') }, { id: 'sq', text: bi('1 · n²', '1 · n²') }, { id: 'tie', text: bi('одновременно', 'at the same time') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'n' && Number(c.value) === 1000 && mult(p, 'lin') === 100 && mult(p, 'sq') === 1,
      resolve: () => 'lin',
      why: bi('Дорожка 100 · n при n = 1000 — это 100 000 шагов, а дорожка n² — 1 000 000 шагов, поэтому первым придёт 100 · n. Ничья была бы при n = 100, где 100 · 100 = 100².', '100 · 1000 = 100,000 while 1000² = 1,000,000, so 100 · n arrives first. A tie would be at n = 100, where 100 · 100 = 100².'),
    },
    {
      id: 'sixty',
      prompt: bi('Размер задачи станет 60. Сколько будет бежать дорожка 2ⁿ при миллиарде шагов в секунду?', 'The problem size becomes 60. How long will the lane 2ⁿ run at a billion steps a second?'),
      options: [{ id: 'sec', text: bi('несколько секунд', 'a few seconds') }, { id: 'day', text: bi('несколько дней', 'a few days') }, { id: 'years', text: bi('десятки лет', 'decades') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'n' && Number(c.value) === 60 && mult(p, 'exp') === 1,
      resolve: () => 'years',
      why: bi('2⁶⁰ ≈ 1,15 · 10¹⁸ шагов. Миллиард шагов в секунду даёт около 1,15 · 10⁹ секунд, а в году около 3,16 · 10⁷ секунд: выходит больше 36 лет.', '2⁶⁰ ≈ 1.15 · 10¹⁸ steps. A billion steps a second gives about 1.15 · 10⁹ seconds, and a year has about 3.16 · 10⁷ seconds: that is more than 36 years.'),
    },
  ],
  cards: {
    lanes: { title: bi('Дорожки', 'The lanes'), what: bi('Каждая дорожка изображает алгоритм, а её длина равна числу шагов, которые он делает на задаче размера n. Подпись слева называет формулу вместе с множителем.', 'Each lane stands for an algorithm, and its length is the number of steps it takes on a problem of size n. The label on the left names the formula together with the multiplier.'), who: bi('Длину дорожек меняют ручка «Размер задачи n» и ручки множителей.', 'The knob “Problem size n” and the multiplier knobs change the lane lengths.'), whoLabel: bi('Что меняет', 'What changes it') },
    clock: { title: bi('Модельные часы', 'The model clock'), what: bi('Часы показывают, сколько прошло бы настоящего времени у машины, которая делает миллиард шагов в секунду. Каждое нажатие кнопки «Шаг вперёд» переводит их на следующую отметку: микросекунда, миллисекунда, секунда, минута и дальше.', 'The clock shows how much real time would pass on a machine that makes a billion steps a second. Each press of the “Step forward” button moves it to the next mark: a microsecond, a millisecond, a second, a minute and on.'), who: bi('Часы переводят кнопки шагов.', 'The step buttons move the clock.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 470 } : { w: 860, h: 300 }),
  run: (p) => runnersRun(p),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const W = narrow ? 380 : 860;
    const x0 = narrow ? 20 : 150;
    const x1 = narrow ? W - 30 : 560;
    const clock = st.at === null ? bi('часы: 0', 'clock: 0') : st.at === Infinity ? bi('часы: все финишировали', 'clock: all finished') : bi(`часы: ${MARK_NAME[MARKS.indexOf(st.at)]?.ru ?? ''}`, `clock: ${MARK_NAME[MARKS.indexOf(st.at)]?.en ?? ''}`);
    g.append(el('clock', runnersScene, '', rect(narrow ? 20 : 600, 8, narrow ? 340 : 240, 30, 'box', 6), text(narrow ? 30 : 612, 28, t(clock), 'dx-mono')));
    const order = finishOrder(st.n, st.c);
    const lanes = el('lanes', runnersScene, '');
    LANES.forEach((l, i) => {
      const y = narrow ? 70 + i * 100 : 64 + i * 58;
      const lt = log10Time(l, st.n, st.c[l]);
      const progress = st.at === null ? 0 : st.at === Infinity ? 1 : Math.min(1, 10 ** (st.at - lt));
      const done = progress >= 1;
      const label = laneLabel(l, st.c[l]);
      lanes.append(text(narrow ? 20 : 20, narrow ? y - 8 : y + 5, t(label), 'dx-mono'));
      lanes.append(line([x0, y + 14], [x1, y + 14], 'wire'));
      lanes.append(line([x1, y], [x1, y + 26], 'wire'));
      const px = x0 + (x1 - x0) * progress;
      lanes.append(rect(px - 9, y + 5, 18, 18, done ? 'box-ok' : 'box-warn', 9));
      if (done) lanes.append(text(px, y + 18, String(order.indexOf(l) + 1), 'dx-small', 0, 'middle'));
      const steps = bigNum(log10Steps(l, st.n, st.c[l]));
      const info = fmt(bi('шагов: {s}, путь {d}', '{s} steps, a run of {d}'), { s: t(steps), d: t(duration(lt)) });
      const tx = narrow ? 20 : 580;
      const ty = narrow ? y + 44 : y + 10;
      lanes.append(text(tx, ty, t(info), 'dx-small', narrow ? 340 : 270));
      if (!done && st.at !== null) lanes.append(text(tx, ty + 15, t(fmt(bi('пройдено {p}% пути', '{p}% of the way covered'), { p: progress < 0.001 ? t(bi('меньше 0,1', 'under 0.1')) : t(bi((progress * 100).toFixed(progress < 0.1 ? 1 : 0).replace('.', ','), (progress * 100).toFixed(progress < 0.1 ? 1 : 0))) })), 'dx-small dx-muted'));
      if (l === 'exp' && st.n === 60 && st.c.exp === 1) lanes.append(text(tx, ty + (done || st.at === null ? 15 : 30), t(bi('при миллиарде шагов в секунду — больше 36 лет', 'at a billion steps a second, more than 36 years')), 'dx-small dx-errt'));
    });
    g.append(lanes);
  },
  delta(_prev, _next, c, p0, p1) {
    if (c.kind !== 'param') return null;
    if (c.id === 'n') {
      const a = Number(p0.n ?? 20), b = Number(p1.n ?? 20);
      const k = b / a;
      const kr = k >= 10 ? String(Math.round(k)) : k.toFixed(1).replace(/\.0$/, '');
      return fmt(bi('Размер задачи изменился с {a} до {b}, то есть в {k} раза: дорожка n стала длиннее в {k} раза, дорожка n² — в {k2} раза, а дорожка 2ⁿ — в 2 в степени {d} раз.', 'The problem size changed from {a} to {b}, that is {kE} times: the lane n became {kE} times longer, the lane n² {k2E} times, and the lane 2ⁿ 2 to the power {d} times.'), { a, b, k: kr.replace('.', ','), kE: kr, k2: (k * k >= 10 ? String(Math.round(k * k)) : (k * k).toFixed(2)).replace('.', ','), k2E: k * k >= 10 ? String(Math.round(k * k)) : (k * k).toFixed(2), d: b - a });
    }
    const l = c.id.slice(2) as LaneId;
    return fmt(bi('Множитель дорожки {l} стал равен {m}: столько действий теперь стоит каждый её шаг. Длина дорожки изменилась пропорционально множителю, но с ростом n она растёт так же, как раньше.', 'The multiplier of the lane {lE} became {m}: that is how many actions each of its steps now costs. The lane’s length changed in proportion to the multiplier, but it grows with n just as before.'), { l: LANE_NAME[l].ru, lE: LANE_NAME[l].en, m: Number(c.value) });
  },
  jump: (_c, frames) => frames.length - 1,
  done: bi('Поставьте множитель дорожки n равным 100 и найдите размер задачи, при котором дорожка n² начинает проигрывать. Затем посмотрите, что делает дорожка 2ⁿ уже при n = 60.', 'Set the multiplier of the lane n to 100 and find the problem size at which the lane n² starts to lose. Then see what the lane 2ⁿ does already at n = 60.'),
};
