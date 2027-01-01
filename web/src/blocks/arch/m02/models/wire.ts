// arch.m02.wire — «Длинный провод» (plan §6, module 2). A wire inside a
// chip between two gates, cut into twenty pieces, each with its own
// resistance and capacitance. At time 0 the left end jumps to 1 V; the bars
// over the pieces show the voltage along the wire as the charge spreads,
// and the receiver at the far end flips when its voltage crosses half the
// supply. The knob sets the length; the delay at the far end grows with the
// square of the length, because both R and C grow with it. The curves come
// from the semi solver (engine/semi/circuit.ts).

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { crossing, runTransient, type Circuit, type Part } from '../../../../engine/semi/circuit';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import './models.css';

/** Resistance per µm of a narrow copper wire: 800 Ω for 1 mm at 0.125 µm wide (Harris, Lecture 14). */
export const R_PER_UM = 0.8;
/** Capacitance per µm of a dense wire (Harris, Lecture 14: about 0.2 fF/µm). */
export const C_PER_UM = 0.2e-15;
export const SEGMENTS = 20;

export interface WireRun {
  lengthMm: number;
  r: number;
  c: number;
  /** Delay to half the supply at the far end, s. */
  delay: number;
  ts: number[];
  /** Voltage of each node along the wire over time: v[k][j] for node k at sample j. */
  v: number[][];
}

export function wireRun(lengthMm: number, steps = 600): WireRun {
  const um = lengthMm * 1000;
  const r = R_PER_UM * um, c = C_PER_UM * um;
  const parts: Part[] = [{ id: 'drv', kind: 'source', a: 'n0', b: '0', value: 1 }];
  for (let k = 0; k < SEGMENTS; k++) {
    parts.push({ id: `r${k}`, kind: 'resistor', a: `n${k}`, b: `n${k + 1}`, value: r / SEGMENTS });
    parts.push({ id: `c${k}`, kind: 'capacitor', a: `n${k + 1}`, b: '0', value: c / SEGMENTS });
  }
  const circuit: Circuit = { ground: '0', parts };
  const names = Array.from({ length: SEGMENTS + 1 }, (_, k) => `n${k}`);
  const run = runTransient(circuit, 2 * r * c, steps, names);
  const v = names.map((n) => run.v[n]);
  return { lengthMm, r, c, delay: crossing(run.t, v[SEGMENTS], 0.5) ?? NaN, ts: run.t, v };
}

export interface WireState { run: WireRun; j: number; t: number }

const ps = (x: number, l: 'ru' | 'en') => { const s = Number((x * 1e12).toPrecision(3)).toString(); return l === 'ru' ? s.replace('.', ',') : s; };
const mm = (x: number, l: 'ru' | 'en') => (l === 'ru' ? String(x).replace('.', ',') : String(x));

export function longWireRun(p: Params): Frame<WireState>[] {
  const lengthMm = Number(p.len ?? 1);
  const run = wireRun(lengthMm);
  const T = run.ts[run.ts.length - 1];
  const at = (share: number) => Math.round(share * (run.ts.length - 1));
  const dj = run.ts.findIndex((x) => x >= run.delay);
  const marks = [0, at(0.02), at(0.06), at(0.12), dj >= 0 ? dj : at(0.25), at(0.5), at(1)];
  const rc = run.r * run.c;
  const vars = (l: 'ru' | 'en') => ({ L: mm(lengthMm, l), R: String(Math.round(run.r)), C: Number((run.c * 1e15).toPrecision(3)).toString().replace('.', l === 'ru' ? ',' : '.'), d: ps(run.delay, l), rc: ps(rc, l) });
  type V = ReturnType<typeof vars> & { t: string };
  const cap = (ru: (x: V) => string, en: (x: V) => string, tt: number): Bi => bi(ru({ ...vars('ru'), t: ps(tt, 'ru') }), en({ ...vars('en'), t: ps(tt, 'en') }));
  return marks.map((j, k) => {
    const tt = run.ts[j];
    const caption = k === 0
      ? cap((x) => `Провод длиной ${x.L} мм разрезан в модели на двадцать кусочков. У всего провода сопротивление ${x.R} Ом и ёмкость ${x.C} фФ. В момент 0 левый конец подключается к 1 В, а весь провод ещё разряжен.`, (x) => `The ${x.L} mm wire is cut into twenty pieces in the model. The whole wire has a resistance of ${x.R} Ω and a capacitance of ${x.C} fF. At time 0 the left end is connected to 1 V, while the whole wire is still discharged.`, tt)
      : j === dj
        ? cap((x) => `Через ${x.d} пс напряжение на дальнем конце дошло до половины питания, и приёмник переключился. Заряду пришлось пройти через сопротивление всего провода и заполнить ёмкость каждого кусочка.`, (x) => `After ${x.d} ps the voltage at the far end has reached half the supply, and the receiver has switched. The charge had to pass through the resistance of the whole wire and fill the capacitance of every piece.`, tt)
        : k === marks.length - 1
          ? cap((x) => `Через ${x.t} пс весь провод почти заряжен. Задержка до приёмника составила ${x.d} пс, это около 0,4 от произведения RC всего провода, ${x.rc} пс.`, (x) => `After ${x.t} ps the whole wire is almost charged. The delay to the receiver was ${x.d} ps, about 0.4 of the RC product of the whole wire, ${x.rc} ps.`, tt)
          : cap((x) => `Прошло ${x.t} пс. Ближние кусочки уже заряжены, а дальние ещё нет: каждый следующий кусочок заряжается через сопротивление всех предыдущих, поэтому волна напряжения расплывается.`, (x) => `${x.t} ps have passed. The near pieces are charged already and the far ones are not: each next piece charges through the resistance of all the pieces before it, so the voltage front spreads out.`, tt);
    return { id: `s${k}`, caption, focus: j === dj ? 'rx' : k === 0 ? 'driver' : 'wire', state: { run, j, t: tt } };
  });
  void T;
}

export const wireScene: Scene<WireState> = {
  id: 'arch.m02.wire',
  title: bi('Длинный провод', 'The long wire'),
  summary: bi(
    'Провод внутри кристалла между двумя вентилями, разрезанный на двадцать кусочков. Слева источник, который в момент 0 переключается на 1 В, справа приёмник, который загорается, когда напряжение на дальнем конце переходит половину питания. Синие столбики над кусочками показывают напряжение в каждом месте провода.',
    'A wire inside a chip between two gates, cut into twenty pieces. On the left is a driver that switches to 1 V at time 0; on the right, a receiver that lights up when the voltage at the far end passes half the supply. The blue bars over the pieces show the voltage at each point of the wire.',
  ),
  legend: [
    { cls: 'sw-m2curve', text: bi('напряжение в этом месте провода', 'the voltage at this point of the wire') },
    { cls: 'sw-m2thr', text: bi('половина питания: порог приёмника', 'half the supply: the receiver’s threshold') },
  ],
  knobs: [
    { id: 'len', label: bi('Длина провода', 'Length of the wire'), kind: 'choice', default: '1', options: [0.25, 0.5, 1, 2].map((x) => ({ id: String(x), label: bi(`${mm(x, 'ru')} мм`, `${x} mm`) })) },
  ],
  asks: [{
    id: 'double-len',
    prompt: bi('Провод удлиняют с 1 до 2 мм, ширина и толщина у него те же. Как изменится задержка до приёмника?', 'The wire is made longer, from 1 to 2 mm, with the same width and thickness. How does the delay to the receiver change?'),
    options: [
      { id: 'four', text: bi('Вырастет примерно вчетверо', 'It grows about four times') },
      { id: 'two', text: bi('Вырастет вдвое, как длина', 'It doubles, like the length') },
      { id: 'same', text: bi('Не изменится: сигнал идёт почти со скоростью света', 'It stays the same: the signal travels at almost the speed of light') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'len' && String(c.value) === '2' && String(p.len ?? '1') === '1',
    resolve: (f) => { const r = (f[0].state as WireState).run.delay / wireRun(1).delay; return r > 3 ? 'four' : r > 1.5 ? 'two' : 'same'; },
    why: bi('Вдвое длиннее провод — вдвое больше сопротивление и вдвое больше ёмкость. Задержка пропорциональна их произведению, поэтому она растёт вчетверо.', 'A wire twice as long has twice the resistance and twice the capacitance. The delay is proportional to their product, so it grows four times.'),
  }],
  cards: {
    driver: { title: bi('Источник', 'The driver'), what: bi('Выход вентиля, который в момент 0 переключается с 0 на 1 В. В модели это идеальный источник без собственного сопротивления.', 'A gate output that switches from 0 to 1 V at time 0. In the model it is an ideal source with no resistance of its own.'), who: bi('Напряжение 1 В взято как у ядра современного процессора.', 'The 1 V is taken from the core of a modern processor.'), whoLabel: bi('Почему 1 В', 'Why 1 V') },
    wire: { title: bi('Провод', 'The wire'), what: bi('Медный провод шириной около восьмой доли микрометра. Каждый микрометр длины добавляет ему 0,8 Ом сопротивления и 0,2 фФ ёмкости, поэтому модель режет его на кусочки, у каждого из которых есть и то и другое.', 'A copper wire about an eighth of a micrometre wide. Each micrometre of length adds 0.8 Ω of resistance and 0.2 fF of capacitance, so the model cuts it into pieces that each have both.'), who: bi('Ручка «Длина провода».', 'The “Length of the wire” knob.'), whoLabel: bi('Что его меняет', 'What changes it') },
    rx: { title: bi('Приёмник', 'The receiver'), what: bi('Вход вентиля на дальнем конце провода. Он считает, что пришла единица, когда напряжение переходит половину питания.', 'A gate input at the far end of the wire. It decides a one has arrived when the voltage passes half the supply.'), who: bi('Загорается зелёным в момент, когда кривая дальнего конца переходит порог.', 'Turns green at the moment the far end’s curve passes the threshold.'), whoLabel: bi('Когда меняется', 'When it changes') },
  },
  autoplay: true,
  firstTouch: 'knob-len',
  size: (narrow) => (narrow ? { w: 380, h: 300 } : { w: 900, h: 260 }),
  run: (p) => longWireRun(p),
  draw(g, f, v) {
    const s = f.state;
    const l = t(bi('ru', 'en')) as 'ru' | 'en';
    const nw = v.narrow;
    const x0 = nw ? 70 : 120, x1 = nw ? 320 : 740, base = 190, bh = 120;
    g.append(el('driver', wireScene, f.focus === 'driver' ? 'dx-focus' : '', rect(x0 - (nw ? 62 : 100), base - 30, nw ? 54 : 86, 50, 'box-ok', 8), text(x0 - (nw ? 35 : 57), base - 8, t(bi('источник', 'driver')), 'dx-small', 0, 'middle'), text(x0 - (nw ? 35 : 57), base + 12, s.j > 0 ? '1 ' + t(bi('В', 'V')) : '0 ' + t(bi('В', 'V')), 'dx-mono', 0, 'middle')));
    const w = el('wire', wireScene, f.focus === 'wire' ? 'dx-focus' : '', line([x0, base], [x1, base], 'm2-line'));
    const step = (x1 - x0) / SEGMENTS;
    for (let k = 1; k <= SEGMENTS; k++) {
      const vv = s.run.v[k][s.j];
      const x = x0 + (k - 0.5) * step;
      w.append(rect(x - step * 0.35, base - 10 - bh, step * 0.7, bh, 'm2-bar-bg', 2), rect(x - step * 0.35, base - 10 - bh * vv, step * 0.7, bh * vv, 'm2-bar', 2));
    }
    w.append(line([x0, base - 10 - bh / 2], [x1, base - 10 - bh / 2], 'm2-thr'));
    w.append(text(x0, base + 24, t(bi(`${mm(s.run.lengthMm, 'ru')} мм провода`, `${s.run.lengthMm} mm of wire`)), 'dx-small dx-muted'));
    g.append(w);
    const far = s.run.v[SEGMENTS][s.j];
    const on = far >= 0.5;
    g.append(el('rx', wireScene, f.focus === 'rx' ? 'dx-focus' : '', rect(x1 + 8, base - 30, nw ? 52 : 110, 50, on ? 'm2-rx-on' : 'm2-rx-off', 8), text(x1 + (nw ? 34 : 63), base - 8, t(bi('приёмник', 'receiver')), 'dx-small', 0, 'middle'), text(x1 + (nw ? 34 : 63), base + 12, on ? '1' : '0', 'dx-big dx-mono', 0, 'middle')));
    g.append(text(nw ? 10 : 20, 24, t(bi(`t = ${ps(s.t, 'ru')} пс`, `t = ${ps(s.t, 'en')} ps`)), 'dx-big dx-mono'));
    if (on) g.append(text(nw ? 10 : 20, 46, t(bi(`задержка до приёмника: ${ps(s.run.delay, 'ru')} пс`, `delay to the receiver: ${ps(s.run.delay, 'en')} ps`)), 'dx-small'));
    void l;
  },
  delta(prev, next, c) {
    if (c.kind !== 'param') return null;
    const a = prev[0].state.run, b = next[0].state.run;
    const r = b.delay / a.delay;
    const x = (lg: 'ru' | 'en') => Number(r.toPrecision(2)).toString().replace('.', lg === 'ru' ? ',' : '.');
    return bi(
      `Длина изменилась с ${mm(a.lengthMm, 'ru')} до ${mm(b.lengthMm, 'ru')} мм, а задержка — с ${ps(a.delay, 'ru')} до ${ps(b.delay, 'ru')} пс, то есть в ${x('ru')} раза: задержка растёт как квадрат длины.`,
      `The length changed from ${a.lengthMm} to ${b.lengthMm} mm, and the delay from ${ps(a.delay, 'en')} to ${ps(b.delay, 'en')} ps, a factor of ${x('en')}: the delay grows as the square of the length.`,
    );
  },
  done: bi('Сравните 0,25 и 2 мм: провод в восемь раз длиннее, а задержка больше в шестьдесят с лишним раз. Поэтому разработчики кристаллов не тянут длинные провода одним куском, а режут их на короткие участки с усилителями между ними.', 'Compare 0.25 and 2 mm: the wire is eight times longer, and the delay is more than sixty times larger. That is why chip designers do not run long wires in one piece but cut them into short sections with amplifiers between them.'),
};
