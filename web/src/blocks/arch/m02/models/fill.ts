// arch.m02.fill — «Наполнение ёмкости» (plan §6, module 2). The output of
// one gate charges the input of the next through the resistance of the
// path. The input is drawn as a capacitor: two plates onto which electrons
// pile up, and beside it the voltage curve is drawn as model time runs.
// The knobs set R and C; the curve marks the time constant RC and the
// threshold of the gate (half the supply), and the gate learns about the
// one only when the curve crosses the threshold. The curve is computed by
// the semi solver (engine/semi/circuit.ts), not by the formula.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { crossing, runTransient, type Circuit } from '../../../../engine/semi/circuit';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import './models.css';

/** Supply of the model, V: a modern chip core runs at about one volt (Harris, 65 nm at 1.0 V; TI AM62x at 0.75 V). */
export const SUPPLY = 1;

export interface FillState {
  r: number;
  c: number;
  tau: number;
  /** Time to half the supply, s (from the solver). */
  half: number;
  /** Model time of this frame, s. */
  t: number;
  /** Samples up to the end of the window. */
  ts: number[];
  vs: number[];
  /** Voltage on the input now. */
  v: number;
}

const rcCircuit = (r: number, c: number): Circuit => ({
  ground: '0',
  parts: [
    { id: 'drv', kind: 'source', a: 'out', b: '0', value: SUPPLY },
    { id: 'r', kind: 'resistor', a: 'out', b: 'in', value: r },
    { id: 'cin', kind: 'capacitor', a: 'in', b: '0', value: c },
  ],
});

/** The charging curve of R and C over `window` seconds, from the solver. */
export function charge(r: number, c: number, window: number, steps = 4000): { ts: number[]; vs: number[]; half: number; tau: number } {
  const run = runTransient(rcCircuit(r, c), window, steps, ['in']);
  const vs = run.v.in;
  return { ts: run.t, vs, half: crossing(run.t, vs, SUPPLY / 2) ?? NaN, tau: crossing(run.t, vs, 0.632 * SUPPLY) ?? NaN };
}

const ns = (x: number, lang: 'ru' | 'en') => { const s = (x * 1e9).toPrecision(3).replace(/\.?0+$/, ''); return lang === 'ru' ? s.replace('.', ',') : s; };
const WINDOW = 40e-9;
const MARKS = [0, 0.25, 0.5, Math.LN2, 1, 2, 3, 5];

export function fillRun(p: Params): Frame<FillState>[] {
  const r = Number(p.r ?? 2000);
  const c = Number(p.c ?? 1e-12);
  const cur = charge(r, c, WINDOW);
  const tau = r * c;
  const at = (tt: number) => {
    const k = Math.min(cur.ts.length - 1, Math.round((tt / WINDOW) * (cur.ts.length - 1)));
    return cur.vs[k];
  };
  const L = (x: number) => ({ ru: ns(x, 'ru'), en: ns(x, 'en') });
  const cap = (b: Bi, vars: Record<string, number>): Bi => {
    const ru: Record<string, string> = {}, en: Record<string, string> = {};
    for (const [k, v] of Object.entries(vars)) { ru[k] = L(v).ru; en[k] = L(v).en; }
    return { ru: fmt(b, ru).ru, en: fmt(b, en).en };
  };
  return MARKS.filter((m) => m * tau <= WINDOW).map((m, k) => {
    const tt = m * tau;
    const v = at(tt);
    const caption = k === 0
      ? cap(bi('Выход первого вентиля только что переключился с 0 на 1 В. Вход следующего вентиля пока пуст: на обкладках нет лишнего заряда, и напряжение на нём равно нулю.', 'The output of the first gate has just switched from 0 to 1 V. The input of the next gate is still empty: there is no extra charge on its plates, and its voltage is zero.'), {})
      : m === Math.LN2
        ? cap(bi('Через {h} нс напряжение дошло до половины питания. В этот момент следующий вентиль «узнаёт», что на входе единица. Эта задержка равна RC, умноженному на 0,69.', 'After {h} ns the voltage has reached half the supply. At this moment the next gate “learns” that its input is a one. This delay equals RC times 0.69.'), { h: cur.half })
        : m === 1
          ? cap(bi('Прошло RC = {t} нс: напряжение прошло 63 % пути до 1 В. Это число называют постоянной времени цепи.', 'RC = {t} ns have passed: the voltage has gone 63 % of the way to 1 V. This number is called the time constant of the circuit.'), { t: tau })
          : m === 5
            ? cap(bi('Через пять постоянных времени, {t} нс, ёмкость заполнена больше чем на 99 %. Дальше электроны почти не добавляются: напряжение на обкладках сравнялось с выходом первого вентиля.', 'After five time constants, {t} ns, the capacitance is more than 99 % full. Almost no electrons are added any more: the voltage on the plates has caught up with the output of the first gate.'), { t: 5 * tau })
            : m < Math.LN2
              ? cap(bi('Прошло {t} нс. Электроны набегают на нижнюю обкладку через сопротивление, и напряжение растёт, сначала быстро. До порога вентиля ещё не дошло, поэтому следующий вентиль видит ноль.', '{t} ns have passed. Electrons pile up on the lower plate through the resistance, and the voltage rises, quickly at first. It has not reached the gate’s threshold yet, so the next gate still sees a zero.'), { t: tt })
              : cap(bi('Прошло {t} нс. Чем ближе напряжение к 1 В, тем меньше разница, которая гонит ток через сопротивление, поэтому кривая становится всё более пологой.', '{t} ns have passed. The closer the voltage gets to 1 V, the smaller the difference that drives the current through the resistance, so the curve flattens.'), { t: tt });
    return { id: `t${k}`, caption, focus: m === Math.LN2 ? 'gate' : k === 0 ? 'driver' : 'cap', state: { r, c, tau, half: cur.half, t: tt, ts: cur.ts, vs: cur.vs, v } };
  });
}

const rLabel = (r: number, lang: 'ru' | 'en') => `${r / 1000} ${lang === 'ru' ? 'кОм' : 'kΩ'}`;
const cLabel = (c: number, lang: 'ru' | 'en') => `${String(c * 1e12).replace('.', lang === 'ru' ? ',' : '.')} ${lang === 'ru' ? 'пФ' : 'pF'}`;

export const fillScene: Scene<FillState> = {
  id: 'arch.m02.fill',
  title: bi('Наполнение ёмкости', 'Filling a capacitance'),
  summary: bi(
    'Слева выход первого вентиля, который только что переключился на 1 В, посередине сопротивление пути, справа вход следующего вентиля в виде двух обкладок, на которые набегают электроны. Рядом строится график напряжения на входе от времени. Красный пунктир — порог вентиля, половина питания; серый пунктир отмечает постоянную времени RC.',
    'On the left is the output of the first gate, which has just switched to 1 V; in the middle, the resistance of the path; on the right, the input of the next gate drawn as two plates onto which electrons pile up. The graph next to it shows the voltage on the input over time. The red dashed line is the gate’s threshold, half the supply; the grey dashed line marks the time constant RC.',
  ),
  legend: [
    { cls: 'sw-m2curve', text: bi('напряжение на входе вентиля', 'the voltage on the gate input') },
    { cls: 'sw-m2thr', text: bi('порог вентиля: половина питания', 'the gate’s threshold: half the supply') },
    { cls: 'sw-m2e', text: bi('электроны на обкладке', 'electrons on the plate') },
  ],
  knobs: [
    { id: 'r', label: bi('Сопротивление пути R', 'Resistance of the path R'), kind: 'choice', default: '2000', options: [1000, 2000, 4000].map((r) => ({ id: String(r), label: bi(rLabel(r, 'ru'), rLabel(r, 'en')) })) },
    { id: 'c', label: bi('Ёмкость входа C', 'Capacitance of the input C'), kind: 'choice', default: '1e-12', options: [0.5e-12, 1e-12, 2e-12].map((c) => ({ id: String(c), label: bi(cLabel(c, 'ru'), cLabel(c, 'en')) })) },
  ],
  asks: [{
    id: 'double-r',
    prompt: bi('Сопротивление пути увеличивают с 2 до 4 кОм, ёмкость входа остаётся 1 пФ. Когда напряжение на входе дойдёт до порога?', 'The resistance of the path goes up from 2 to 4 kΩ, and the input capacitance stays 1 pF. When will the input voltage reach the threshold?'),
    options: [
      { id: 'twice', text: bi('Вдвое позже', 'Twice as late') },
      { id: 'four', text: bi('Вчетверо позже', 'Four times as late') },
      { id: 'half', text: bi('Вдвое раньше', 'Twice as early') },
      { id: 'same', text: bi('Так же, порог ведь не изменился', 'At the same time, since the threshold has not changed') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'r' && String(c.value) === '4000' && String(p.r ?? '2000') === '2000' && String(p.c ?? '1e-12') === '1e-12',
    resolve: (f) => { const s = f[0].state as FillState; const ratio = s.half / charge(2000, s.c, WINDOW).half; return ratio > 3 ? 'four' : ratio > 1.5 ? 'twice' : ratio < 0.7 ? 'half' : 'same'; },
    why: bi('Время до порога пропорционально произведению RC. Сопротивление выросло вдвое, значит, ток зарядки вдвое меньше, и тот же заряд набегает на обкладки вдвое дольше.', 'The time to the threshold is proportional to the product RC. The resistance doubled, so the charging current is half as large, and the same charge takes twice as long to pile up on the plates.'),
  }],
  cards: {
    driver: { title: bi('Выход первого вентиля', 'The output of the first gate'), what: bi('Вентиль, выход которого переключился с 0 на 1 В. В модели он ведёт себя как батарея на 1 В, которую подключили в момент 0.', 'The gate whose output switched from 0 to 1 V. In the model it acts as a 1 V battery connected at time 0.'), who: bi('Питание 1 В похоже на питание ядра современного процессора.', 'A 1 V supply is close to the supply of a modern processor core.'), whoLabel: bi('Почему 1 В', 'Why 1 V') },
    res: { title: bi('Сопротивление пути', 'The resistance of the path'), what: bi('Сопротивление, через которое течёт ток зарядки: провод и открытый ключ выхода. Чем оно больше, тем меньше ток и тем медленнее набегает заряд.', 'The resistance the charging current flows through: the wire and the closed switch of the output. The larger it is, the smaller the current and the slower the charge piles up.'), who: bi('Ручка «Сопротивление пути R».', 'The “Resistance of the path R” knob.'), whoLabel: bi('Что его меняет', 'What changes it') },
    cap: { title: bi('Вход следующего вентиля', 'The input of the next gate'), what: bi('Вход вентиля устроен как конденсатор: две обкладки, разделённые изолятором. Ток через изолятор не идёт, поэтому заряд копится на обкладках, и напряжение растёт вместе с зарядом: U = Q / C.', 'A gate input works like a capacitor: two plates separated by an insulator. No current passes through the insulator, so charge accumulates on the plates, and the voltage grows with the charge: U = Q / C.'), who: bi('Ручка «Ёмкость входа C».', 'The “Capacitance of the input C” knob.'), whoLabel: bi('Что её меняет', 'What changes it') },
    graph: { title: bi('График напряжения', 'The voltage graph'), what: bi('Напряжение на входе вентиля от времени. Кривая растёт быстро вначале и всё медленнее потом; за время RC она проходит 63 % пути, за 0,69 RC доходит до половины питания.', 'The voltage on the gate input over time. The curve rises quickly at first and ever more slowly later; in the time RC it covers 63 % of the way, and it reaches half the supply in 0.69 RC.'), who: bi('Кривую считает решатель цепей курса по шагам времени.', 'The course’s circuit solver computes the curve step by step in time.'), whoLabel: bi('Откуда кривая', 'Where the curve comes from') },
    gate: { title: bi('Порог вентиля', 'The gate’s threshold'), what: bi('Напряжение, выше которого вентиль считает вход единицей, а ниже — нулём. В модели это половина питания, 0,5 В.', 'The voltage above which the gate reads its input as a one and below which as a zero. In the model it is half the supply, 0.5 V.'), who: bi('Пока кривая ниже порога, следующий вентиль видит на входе ноль, даже если первый уже выдал единицу.', 'While the curve is below the threshold, the next gate sees a zero on its input, even if the first one already outputs a one.'), whoLabel: bi('Что это значит', 'What it means') },
  },
  autoplay: true,
  firstTouch: 'knob-r',
  size: (narrow) => (narrow ? { w: 380, h: 560 } : { w: 900, h: 320 }),
  run: (p) => fillRun(p),
  draw(g, f, v) {
    const s = f.state;
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    const nw = v.narrow;
    // circuit
    const cy = nw ? 150 : 120;
    const dx = nw ? 10 : 20;
    g.append(el('driver', fillScene, f.focus === 'driver' ? 'dx-focus' : '', rect(dx, cy - 40, 80, 80, 'box-ok', 8), text(dx + 40, cy - 8, t(bi('выход', 'output')), 'dx-small', 0, 'middle'), text(dx + 40, cy + 14, '1 В'.replace('В', t(bi('В', 'V'))), 'dx-big dx-mono', 0, 'middle')));
    const rx = dx + 110;
    g.append(el('res', fillScene, '', line([dx + 80, cy], [rx, cy], 'm2-line'), rect(rx, cy - 10, 60, 20, 'm2-res', 2), line([rx + 60, cy], [rx + 90, cy], 'm2-line'), text(rx + 30, cy - 18, `R = ${rLabel(s.r, lang)}`, 'dx-small dx-mono', 0, 'middle')));
    const px = rx + 110;
    const fillShare = Math.max(0, Math.min(1, s.v / SUPPLY));
    const capEl = el('cap', fillScene, f.focus === 'cap' ? 'dx-focus' : '', line([rx + 90, cy], [px, cy], 'm2-line'), line([px, cy], [px, cy - 30], 'm2-line'), rect(px - 40, cy - 38, 80, 8, 'm2-plate', 2), rect(px - 40, cy - 14, 80, 8, 'm2-plate', 2));
    const nE = Math.round(fillShare * 14);
    for (let k = 0; k < 14; k++) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', String(px - 35 + (k % 7) * 11.5));
      c.setAttribute('cy', String(cy - 48 - Math.floor(k / 7) * 9));
      c.setAttribute('r', '3.5');
      c.setAttribute('class', k < nE ? 'm2-e' : 'm2-e dx-fade');
      if (k >= nE) c.setAttribute('opacity', '0.15');
      capEl.append(c);
    }
    capEl.append(text(px, cy + 18, `C = ${cLabel(s.c, lang)}`, 'dx-small dx-mono', 0, 'middle'), text(px, cy + 38, `${(s.v).toFixed(2).replace('.', lang === 'ru' ? ',' : '.')} ${t(bi('В', 'V'))}`, 'dx-big dx-mono', 0, 'middle'));
    g.append(capEl);
    const seen = s.v >= SUPPLY / 2;
    g.append(el('gate', fillScene, f.focus === 'gate' ? 'dx-focus' : '', rect(px - 60, cy + 52, 120, 40, seen ? 'box-ok' : 'box', 8), text(px, cy + 77, seen ? t(bi('вентиль видит 1', 'the gate sees 1')) : t(bi('вентиль видит 0', 'the gate sees 0')), 'dx-small', 0, 'middle')));
    // graph
    const gx = nw ? 40 : 470, gy = nw ? 300 : 20, gw = nw ? 320 : 410, gh = nw ? 200 : 240;
    const T = Math.min(WINDOW, 5 * s.tau);
    const X = (tt: number) => gx + (tt / T) * gw;
    const Y = (vv: number) => gy + gh - (vv / SUPPLY) * gh;
    const graph = el('graph', fillScene, '', line([gx, gy], [gx, gy + gh], 'm2-axis'), line([gx, gy + gh], [gx + gw, gy + gh], 'm2-axis'),
      text(gx - 6, gy + 10, '1 В'.replace('В', t(bi('В', 'V'))), 'dx-small dx-muted', 0, 'end'), text(gx - 6, gy + gh, '0', 'dx-small dx-muted', 0, 'end'),
      text(gx + gw, gy + gh + 18, `${ns(T, lang)} ${t(bi('нс', 'ns'))}`, 'dx-small dx-muted', 0, 'end'), text(gx, gy + gh + 18, '0', 'dx-small dx-muted'));
    const pts = (ts: number[], vs: number[], upto: number) => ts.map((tt, k) => [tt, vs[k]] as const).filter(([tt]) => tt <= Math.min(upto, T) + 1e-15).map(([tt, vv], k) => `${k ? 'L' : 'M'}${X(tt).toFixed(1)} ${Y(vv).toFixed(1)}`).join(' ');
    if (s.t > 0) graph.append(path(pts(s.ts, s.vs, s.t), 'm2-curve'));
    graph.append(line([X(s.tau), gy], [X(s.tau), gy + gh], 'm2-tau'), text(X(s.tau) + 4, gy + 12, `RC = ${ns(s.tau, lang)} ${t(bi('нс', 'ns'))}`, 'dx-small'));
    g.append(graph);
    g.append(el('gate', fillScene, '', line([gx, Y(SUPPLY / 2)], [gx + gw, Y(SUPPLY / 2)], 'm2-thr'), text(gx + gw - 4, Y(SUPPLY / 2) - 6, t(bi('порог вентиля', 'gate threshold')), 'dx-small', 0, 'end')));
  },
  delta(prev, next, c) {
    const a = prev[0].state, b = next[0].state;
    if (c.kind !== 'param' || (c.id !== 'r' && c.id !== 'c')) return null;
    return bi(
      `RC было ${ns(a.tau, 'ru')} нс, стало ${ns(b.tau, 'ru')} нс, и порог теперь достигается за ${ns(b.half, 'ru')} нс вместо ${ns(a.half, 'ru')} нс: время меняется во столько же раз, во сколько изменилось произведение RC.`,
      `RC was ${ns(a.tau, 'en')} ns and is now ${ns(b.tau, 'en')} ns, and the threshold is now reached in ${ns(b.half, 'en')} ns instead of ${ns(a.half, 'en')} ns: the time changes by the same factor as the product RC.`,
    );
  },
  done: bi('Поставьте самое большое сопротивление и самую большую ёмкость, а потом самые маленькие: время до порога различается в 16 раз. Поэтому разработчики кристаллов борются за каждый фемтофарад ёмкости и каждый ом сопротивления.', 'Set the largest resistance and the largest capacitance, then the smallest ones: the time to the threshold differs by a factor of 16. This is why chip designers fight for every femtofarad of capacitance and every ohm of resistance.'),
};
