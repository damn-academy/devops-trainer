// csmath.m15.springs — «Пружинки» (lesson 15.2). Six measurements of a
// service's response time at different loads and a line the learner drags by
// two handles. From every point a spring goes to the line, and the red square
// built on the spring has the area of its squared length, so the total red
// area is the sum of squares the method minimises. «Отпустить прямую» puts
// the line where that sum is least, which is the solution of the normal
// equations; at that line the residuals are perpendicular to both columns of
// the matrix: Σr = 0 and Σt·r = 0. The switch «Пружинки по перпендикуляру»
// measures the distance along the perpendicular to the line instead, and the
// line of least energy turns out to be a different one.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { Obj } from '../../../engine/scene';
import { energyPerp, energyVert, fitLine, fitPerp, footPerp, type V2 } from './logic';
import { num } from '../m14/logic';
import '../m00/plane-legend.css';

/** Load in hundreds of requests per second. */
export const TS = [1, 2, 3, 4, 5, 6];
export const DATA: Record<string, number[]> = {
  service: [3, 4, 4, 6, 7, 6],
  outlier: [3, 4, 4, 6, 1.5, 6],
};
/** The two handles sit on the line above these loads. */
const H1 = 1, H2 = 6;

export interface SpringsState {
  ys: number[];
  data: string;
  perp: boolean;
  c: number;
  d: number;
  energy: number;
  /** The least energy for the current kind of springs. */
  emin: number;
  /** The line of least energy for the current kind of springs. */
  best: { c: number; d: number };
  /** The solution of the normal equations (vertical springs), drawn for comparison in the perpendicular mode. */
  ls: { c: number; d: number };
  /** Σr and Σt·r: the dot products of the residual vector with the two columns of A. */
  sr: number;
  str: number;
}

const near = (a: number, b: number, eps = 0.005) => Math.abs(a - b) < eps;
/** True when the handles stand where «Отпустить прямую» puts them for vertical springs. */
function released(p: Record<string, unknown>) {
  const b = fitLine(TS, DATA[String(p.data)] ?? DATA.service);
  return near(Number(p.y1), b.c + b.d * H1, 1e-6) && near(Number(p.y2), b.c + b.d * H2, 1e-6);
}
export const atRest = (s: SpringsState) => s.energy - s.emin < 0.005;
const line = (c: number, d: number, lang: 'ru' | 'en' = 'ru') => `y = ${num(c, lang)} ${d < 0 ? '−' : '+'} ${num(Math.abs(d), lang)}·t`;

export function springsRun(p: Record<string, unknown>): Frame<SpringsState>[] {
  const data = String(p.data) in DATA ? String(p.data) : 'service';
  const ys = DATA[data];
  const y1 = Number(p.y1), y2 = Number(p.y2);
  const d = (y2 - y1) / (H2 - H1), c = y1 - d * H1;
  const perp = !!p.perp;
  const ls = fitLine(TS, ys);
  const best = perp ? fitPerp(TS, ys) : ls;
  const en = perp ? energyPerp : energyVert;
  const r = TS.map((x, i) => ys[i] - c - d * x);
  const s: SpringsState = {
    ys, data, perp, c, d, ls, best,
    energy: en(TS, ys, c, d),
    emin: en(TS, ys, best.c, best.d),
    sr: r.reduce((a, b) => a + b, 0),
    str: r.reduce((a, b, i) => a + b * TS[i], 0),
  };
  return [{ id: 'now', caption: caption(s), state: s }];
}

function caption(s: SpringsState): Bi {
  if (atRest(s) && !s.perp) {
    return bi(
      `Прямая ${line(s.c, s.d)} в равновесии: сумма площадей красных квадратов ${num(s.energy)}, меньше она не бывает. В этой точке Σr = 0 и Σt·r = 0: вектор остатков перпендикулярен обоим столбцам матрицы, это и есть нормальные уравнения.`,
      `The line ${line(s.c, s.d, 'en')} is at rest: the total area of the red squares is ${num(s.energy, 'en')}, and it never gets smaller. Here Σr = 0 and Σt·r = 0: the residual vector is perpendicular to both columns of the matrix, and that is what the normal equations say.`,
    );
  }
  if (atRest(s)) {
    return bi(
      `Пружинки тянут по перпендикуляру, и прямая успокоилась на ${line(s.c, s.d)}. Пунктир показывает решение нормальных уравнений ${line(s.ls.c, s.ls.d)}: это другая прямая, потому что задача другая.`,
      `The springs pull along the perpendicular, and the line has settled at ${line(s.c, s.d, 'en')}. The dashed line shows the solution of the normal equations ${line(s.ls.c, s.ls.d, 'en')}: it is a different line, because the problem is different.`,
    );
  }
  if (s.c === 5 && s.d === 0) {
    return bi(
      `Прямая стоит горизонтально на высоте 5 мс, и пружинки растянуты: красные квадраты показывают, насколько она промахивается по каждому замеру, а их общая площадь ${num(s.energy)}. Нажмите «Наклонить прямую круче» или тяните правую ручку вверх и смотрите, как квадраты уменьшаются.`,
      `The line stands horizontal at 5 ms, and the springs are stretched: the red squares show how far it misses each measurement, and their total area is ${num(s.energy, 'en')}. Press “Tilt the line steeper” or drag the right handle up and watch the squares shrink.`,
    );
  }
  return bi(
    `Прямая ${line(s.c, s.d)}. Красная площадь, то есть сумма квадратов остатков, равна ${num(s.energy)}, а наименьшая возможная ${num(s.emin)}. Тяните коричневые ручки на прямой и следите, как меняются квадраты, или нажмите «Отпустить прямую».`,
    `The line ${line(s.c, s.d, 'en')}. The red area, the sum of squared residuals, is ${num(s.energy, 'en')}, and the least possible is ${num(s.emin, 'en')}. Drag the brown handles on the line and watch the squares change, or press “Release the line”.`,
  );
}

/** The square built on the spring from the point to the line, on the side away from the line. */
function square(pt: V2, foot: V2): V2[] {
  const u: V2 = [foot[0] - pt[0], foot[1] - pt[1]];
  // Turn the spring by 90° to the right of the load axis, so the squares do not cover the next point.
  let w: V2 = [-u[1], u[0]];
  if (w[0] < 0) w = [-w[0], -w[1]];
  return [pt, foot, [foot[0] + w[0], foot[1] + w[1]], [pt[0] + w[0], pt[1] + w[1]]];
}

export const springsModel: PlaneModel<SpringsState> = {
  id: 'csmath.m15.springs',
  block: 'csmath',
  title: bi('Пружинки', 'Springs'),
  summary: bi(
    'Тёмные точки — шесть замеров времени ответа сервиса: по горизонтали нагрузка t в сотнях запросов в секунду, по вертикали время y в миллисекундах. Бирюзовая прямая — модель y = c + d·t, её тянут за две коричневые ручки. От каждой точки к прямой идёт пружинка, и на ней построен красный квадрат: его площадь — квадрат остатка, а вся красная площадь — сумма квадратов. Кнопка «Отпустить прямую» ставит прямую туда, где эта сумма наименьшая.',
    'The dark dots are six measurements of a service’s response time: load t in hundreds of requests per second across, time y in milliseconds up. The teal line is the model y = c + d·t, and you drag it by two brown handles. From every dot a spring goes to the line, and a red square is built on it: its area is the squared residual, and the whole red area is the sum of squares. The button “Release the line” puts the line where that sum is least.',
  ),
  concepts: ['csmath.least-squares', 'csmath.normal-equations'],
  knobs: [
    { id: 'data', label: bi('Замеры', 'Measurements'), kind: 'choice', default: 'service', options: [{ id: 'service', label: bi('обычный день', 'an ordinary day') }, { id: 'outlier', label: bi('один замер испорчен: при t = 5 записано 1,5 мс', 'one measurement is spoilt: 1.5 ms recorded at t = 5') }] },
    { id: 'perp', label: bi('Пружинки по перпендикуляру к прямой, а не по вертикали', 'Springs along the perpendicular to the line, not vertical'), kind: 'toggle', default: false },
    { id: 'y1', label: bi('Левая ручка: высота прямой при t = 1', 'Left handle: height of the line at t = 1'), kind: 'range', default: 5, min: 0, max: 8.5, step: 0.25, group: bi('Прямая', 'The line') },
    { id: 'y2', label: bi('Правая ручка: высота прямой при t = 6', 'Right handle: height of the line at t = 6'), kind: 'range', default: 5, min: 0, max: 8.5, step: 0.25, group: bi('Прямая', 'The line') },
    { id: 'h1', label: bi('t левой ручки', 't of the left handle'), kind: 'range', default: H1, min: 0, max: 7, step: 1, hidden: true },
    { id: 'h2', label: bi('t правой ручки', 't of the right handle'), kind: 'range', default: H2, min: 0, max: 7, step: 1, hidden: true },
  ],
  actions: [
    { id: 'steeper', label: bi('Наклонить прямую круче', 'Tilt the line steeper'), apply: (p) => ({ ...p, y1: Math.max(0, Number(p.y1) - 0.25), y2: Math.min(8.5, Number(p.y2) + 0.5) }) },
    {
      id: 'release',
      label: bi('Отпустить прямую', 'Release the line'),
      apply: (p) => {
        const ys = DATA[String(p.data)] ?? DATA.service;
        const b = p.perp ? fitPerp(TS, ys) : fitLine(TS, ys);
        return { ...p, y1: b.c + b.d * H1, y2: b.c + b.d * H2 };
      },
    },
  ],
  asks: [
    {
      id: 'where',
      prompt: bi('Вы отпускаете прямую, и пружинки тянут её к точкам. Где она остановится?', 'You release the line, and the springs pull it towards the dots. Where does it stop?'),
      options: [
        { id: 'least', text: bi('Где сумма красных площадей наименьшая', 'Where the total red area is least') },
        { id: 'half', text: bi('Где выше и ниже прямой по три точки', 'Where three dots are above it and three below') },
        { id: 'ends', text: bi('На прямой через первую и последнюю точки', 'On the line through the first and the last dot') },
      ],
      // Asked once the learner has moved the line by hand and seen the squares change.
      trigger: (c, p) => c.kind === 'action' && c.id === 'release' && (Number(p.y1) !== 5 || Number(p.y2) !== 5),
      resolve: (f) => (atRest(f[f.length - 1].state) ? 'least' : 'half'),
      why: bi('Растянутая пружинка запасает энергию, пропорциональную квадрату растяжения, и система успокаивается, когда общая энергия наименьшая. Красный квадрат на каждой пружинке и есть эта энергия, поэтому прямая встаёт туда, где сумма квадратов остатков минимальна. Сколько точек окажется выше и ниже, при этом не важно.', 'A stretched spring stores energy proportional to the square of the stretch, and the system comes to rest where the total energy is least. The red square on each spring is that energy, so the line stops where the sum of squared residuals is least. How many dots end up above or below does not matter.'),
    },
    {
      id: 'perp-same',
      prompt: bi('Пружинки будут тянуть по перпендикуляру к прямой. Совпадёт ли новое равновесие с решением нормальных уравнений?', 'The springs will pull along the perpendicular to the line. Will the new rest position coincide with the solution of the normal equations?'),
      options: [
        { id: 'differs', text: bi('Нет: меряем другое расстояние, и минимум у другой прямой', 'No: we measure another distance, and another line has the minimum') },
        { id: 'same', text: bi('Да: ближе к точкам всё равно одна прямая', 'Yes: there is only one line closest to the dots anyway') },
      ],
      // Asked once the learner has released the line with vertical springs and seen where it rests.
      trigger: (c, p) => c.kind === 'param' && c.id === 'perp' && c.value === true && released(p),
      resolve: (f) => {
        const s = f[f.length - 1].state;
        return near(s.best.c, s.ls.c, 1e-3) && near(s.best.d, s.ls.d, 1e-3) ? 'same' : 'differs';
      },
      why: bi('Нормальные уравнения минимизируют вертикальные остатки: ошибку предсказания y при известной нагрузке t. Перпендикулярные расстояния считают ошибку и в t, и в y, это задача полных наименьших квадратов, и её минимум достигается на другой, обычно более крутой прямой.', 'The normal equations minimise the vertical residuals: the error in predicting y when the load t is known. Perpendicular distances count the error in both t and y; this is the total least squares problem, and its minimum is reached on another, usually steeper line.'),
    },
  ],
  tasks: [
    { id: 'hand', label: bi('Не нажимая кнопку, подберите ручками прямую с красной площадью меньше 2,5.', 'Without the button, find with the handles a line whose red area is below 2.5.'), check: { when: 'plane.values.perp = false && plane.values.isservice = true && plane.values.energy < 2.5' }, hint: bi('Начните с наклона: правая ручка должна быть выше левой примерно на 3,5. Потом сдвигайте обе так, чтобы большие квадраты уменьшались.', 'Start with the slope: the right handle should be about 3.5 higher than the left one. Then move both so that the big squares shrink.') },
    { id: 'outlier', label: bi('Выберите испорченный замер и отпустите прямую.', 'Choose the spoilt measurement and release the line.'), check: { when: 'plane.values.isservice = false && plane.values.perp = false && plane.values.rest = true' }, hint: bi('Посмотрите, как одна далёкая точка с огромным квадратом перетягивает всю прямую: квадрат растёт быстрее расстояния.', 'Watch how one far dot with a huge square pulls the whole line: a square grows faster than the distance.') },
    { id: 'perp', label: bi('Включите пружинки по перпендикуляру и отпустите прямую.', 'Turn on the perpendicular springs and release the line.'), check: { when: 'plane.values.perp = true && plane.values.rest = true' }, hint: bi('Пунктир останется на месте: это решение нормальных уравнений для сравнения.', 'The dashed line stays put: it is the solution of the normal equations, for comparison.') },
  ],
  cards: {
    line: { title: bi('Прямая модели', 'The model line'), what: bi('Прямая y = c + d·t: c — время ответа без нагрузки, d — сколько миллисекунд добавляет каждая сотня запросов в секунду.', 'The line y = c + d·t: c is the response time with no load, d is how many milliseconds each hundred requests per second adds.'), who: bi('Две коричневые ручки на прямой: левая при t = 1, правая при t = 6.', 'Two brown handles on the line: the left one at t = 1, the right one at t = 6.'), whoLabel: bi('Чем двигать', 'What moves it') },
    h1: { title: bi('Левая ручка', 'Left handle'), what: bi('Высота прямой при нагрузке t = 1.', 'The height of the line at load t = 1.'), who: bi('Тяните вверх и вниз.', 'Drag it up and down.'), whoLabel: bi('Как двигать', 'How to move it') },
    h2: { title: bi('Правая ручка', 'Right handle'), what: bi('Высота прямой при нагрузке t = 6.', 'The height of the line at load t = 6.'), who: bi('Тяните вверх и вниз.', 'Drag it up and down.'), whoLabel: bi('Как двигать', 'How to move it') },
    plane: { title: bi('Замеры и квадраты', 'Measurements and squares'), what: bi('Точки — замеры, отрезки — пружинки от точек к прямой, красные квадраты построены на пружинках, и их площадь — квадрат остатка.', 'The dots are the measurements, the segments are the springs from the dots to the line, the red squares are built on the springs, and their area is the squared residual.'), who: bi('Квадраты меняются, когда вы двигаете прямую.', 'The squares change when you move the line.'), whoLabel: bi('Что их меняет', 'What changes them') },
    readout: { title: bi('Счёт энергии', 'The energy count'), what: bi('Сумма квадратов сейчас и наименьшая возможная, а ниже — скалярные произведения вектора остатков r со столбцами матрицы: с единицами (Σr) и с нагрузками (Σt·r).', 'The sum of squares now and the least possible, and below them the dot products of the residual vector r with the columns of the matrix: with the ones (Σr) and with the loads (Σt·r).'), who: bi('В равновесии с вертикальными пружинками оба произведения равны нулю.', 'At rest with vertical springs both products are zero.'), whoLabel: bi('Когда они нули', 'When they are zero') },
  },
  legend: [
    { cls: 'pl-fam-data', text: bi('замеры', 'measurements') },
    { cls: 'pl-fam-model', text: bi('прямая модели', 'the model line') },
    { cls: 'pl-fam-accent', text: bi('ручки прямой', 'the handles of the line') },
    { cls: 'pl-fam-error', text: bi('пружинки и квадраты остатков', 'springs and squares of the residuals') },
    { cls: 'pl-fam-muted', text: bi('пунктир: решение нормальных уравнений', 'dashed: the solution of the normal equations') },
  ],
  firstTouch: 'act-steeper',
  run: (p) => springsRun(p),
  size: (n) => (n ? { w: 360, h: 470 } : { w: 660, h: 460 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    TS.forEach((x, i) => {
      const pt: V2 = [x, s.ys[i]];
      const foot: V2 = s.perp ? footPerp(x, s.ys[i], s.c, s.d) : [x, s.c + s.d * x];
      if (Math.hypot(foot[0] - pt[0], foot[1] - pt[1]) > 1e-3) {
        items.push({ t: 'polygon', pts: square(pt, foot), fam: 'error' });
        items.push({ t: 'segment', a: pt, b: foot, fam: 'error' });
      }
    });
    if (s.perp) items.push({ t: 'line', a: [0, s.ls.c], b: [1, s.ls.c + s.ls.d], fam: 'muted', dash: true });
    items.push({ t: 'line', a: [0, s.c], b: [1, s.c + s.d], fam: 'model' });
    items.push({ t: 'cloud', pts: TS.map((x, i) => [x, s.ys[i]] as V2), fam: 'data', r: 4 });
    items.push({ t: 'label', at: [6.9, 0.1], text: 't', fam: 'muted' });
    items.push({ t: 'label', at: [0.1, 8.1], text: t(bi('y, мс', 'y, ms')), fam: 'muted' });
    const box = narrow ? { x: 0, y: 100, w: 360, h: 370 } : { x: 250, y: 0, w: 410, h: 460 };
    return { props: { x: [-0.5, 7.5], y: [-0.5, 8.5], grid: 1, items }, box };
  },
  points: (f) => [
    { key: 'h1', label: '', at: [H1, f.state.c + f.state.d * H1], kx: 'h1', ky: 'y1', card: 'h1', step: 0.25, within: { x: [H1, H1], y: [0, 8.5] } },
    { key: 'h2', label: '', at: [H2, f.state.c + f.state.d * H2], kx: 'h2', ky: 'y2', card: 'h2', step: 0.25, within: { x: [H2, H2], y: [0, 8.5] } },
  ],
  extra: (f, v) => {
    const s = f.state;
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    const zero = (x: number) => Math.abs(x) < 0.01;
    const rows: [string, Obj['state']][] = [
      [line(s.c, s.d, lang), undefined],
      [`${t(bi('сумма квадратов', 'sum of squares'))} = ${num(s.energy, lang)}`, atRest(s) ? 'ok' : undefined],
      [`${t(bi('наименьшая', 'least'))} = ${num(s.emin, lang)}`, 'muted'],
      [`Σr = ${num(s.sr, lang)}`, s.perp ? 'muted' : zero(s.sr) ? 'ok' : 'err'],
      [`Σt·r = ${num(s.str, lang)}`, s.perp ? 'muted' : zero(s.str) ? 'ok' : 'err'],
    ];
    if (v.narrow) {
      return rows.map(([label, state], i): Obj => ({ key: `r${i}`, kind: 'text', x: i === 0 ? 6 : i < 3 ? 6 + 178 * (i - 1) : 6 + 178 * (i - 3), y: i === 0 ? 4 : i < 3 ? 28 : 52, w: i === 0 ? 340 : 172, h: 16, label, state, props: { mono: true, size: 'small' }, card: 'readout' }));
    }
    return rows.map(([label, state], i): Obj => ({ key: `r${i}`, kind: 'text', x: 8, y: 130 + 26 * i, w: 236, h: 18, label, state, props: { mono: true }, card: 'readout' }));
  },
  values: (f) => {
    const s = f.state;
    return { energy: s.energy, emin: s.emin, rest: atRest(s), perp: s.perp, isservice: s.data === 'service', c: s.c, d: s.d, sr: s.sr, str: s.str };
  },
  describe: (f) => {
    const s = f.state;
    return bi(
      `Прямая ${line(s.c, s.d)}, пружинки ${s.perp ? 'по перпендикуляру' : 'вертикальные'}. Сумма квадратов ${num(s.energy)}, наименьшая ${num(s.emin)}; Σr = ${num(s.sr)}, Σt·r = ${num(s.str)}.`,
      `The line ${line(s.c, s.d, 'en')}, the springs are ${s.perp ? 'perpendicular' : 'vertical'}. The sum of squares is ${num(s.energy, 'en')}, the least is ${num(s.emin, 'en')}; Σr = ${num(s.sr, 'en')}, Σt·r = ${num(s.str, 'en')}.`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'action') return bi(`Пружинки стянули прямую в равновесие ${line(b.c, b.d)}: сумма квадратов упала с ${num(a.energy)} до ${num(b.energy)}.`, `The springs pulled the line to rest at ${line(b.c, b.d, 'en')}: the sum of squares fell from ${num(a.energy, 'en')} to ${num(b.energy, 'en')}.`);
    if (c.kind !== 'param') return null;
    if (c.id === 'perp') return b.perp ? bi('Пружинки теперь идут по кратчайшему пути к прямой, под прямым углом к ней. Пунктир показывает решение нормальных уравнений.', 'The springs now take the shortest way to the line, at a right angle to it. The dashed line shows the solution of the normal equations.') : bi('Пружинки снова вертикальны: остаток — разница между замером и предсказанием при той же нагрузке.', 'The springs are vertical again: a residual is the difference between the measurement and the prediction at the same load.');
    if (c.id === 'data') return b.data === 'outlier' ? bi('Пятый замер испорчен: на его пружинке вырос огромный квадрат. Отпустите прямую и посмотрите, как сильно он её перетянет.', 'The fifth measurement is spoilt: a huge square grew on its spring. Release the line and see how hard it pulls it.') : bi('Вернулись обычные замеры.', 'The ordinary measurements are back.');
    const dE = b.energy - a.energy;
    return bi(`Прямая сдвинулась, и сумма квадратов ${dE < 0 ? 'уменьшилась' : 'выросла'} до ${num(b.energy)}.`, `The line moved, and the sum of squares ${dE < 0 ? 'fell' : 'grew'} to ${num(b.energy, 'en')}.`);
  },
  done: bi('Подберите прямую руками, затем отпустите её и сравните свою красную площадь с наименьшей. Включите испорченный замер и пружинки по перпендикуляру: оба раза равновесие сдвигается.', 'Find a line by hand, then release it and compare your red area with the least one. Turn on the spoilt measurement and the perpendicular springs: both times the rest position moves.'),
};
