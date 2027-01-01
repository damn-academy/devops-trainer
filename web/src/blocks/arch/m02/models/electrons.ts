// arch.m02.electrons — «Электроны в проводе» (plan §6, module 2). A piece of
// metal wire under a magnifier: ions of the metal stand in rows, and free
// electrons jump about at random. When a voltage is put across the wire,
// the change of the electric field runs along the whole wire at once (in
// the model's time scale) and every electron starts to creep in the same
// direction; one electron is marked, and its trail shows that in six
// seconds it moves a fraction of a millimetre. The knobs set the voltage
// across a metre of wire, its cross-section and the metal, and the
// ammeter shows the current by Ohm's law.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, mover, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../deep/explainers/kit';
import './models.css';

/** Metals of the model: resistivity at 20 °C, Ω·m (HyperPhysics, Table of Resistivity) and free electrons per m³ (HyperPhysics, Fermi energies). */
export const METALS: Record<string, { rho: number; n: number; name: Bi }> = {
  cu: { rho: 1.68e-8, n: 8.47e28, name: bi('медь', 'copper') },
  al: { rho: 2.65e-8, n: 18.1e28, name: bi('алюминий', 'aluminium') },
  ag: { rho: 1.59e-8, n: 5.86e28, name: bi('серебро', 'silver') },
};
export const Q_E = 1.602e-19;
/** Share of the speed of light at which the field change runs along a cable (Belden 8240: 66 %). */
export const SIGNAL_SHARE = 0.66;
const C_LIGHT = 2.998e8;
const LENGTH_M = 1;
/** The drawing shows this much wire, mm. */
const VIEW_MM = 2;
const SECONDS = [0, 1, 2, 3, 4, 5, 6];

export interface WireState {
  volt: number;
  areaMm2: number;
  metal: string;
  resistance: number;
  current: number;
  /** Drift speed, m/s. */
  drift: number;
  /** Seconds since the voltage was applied; −1 before. */
  t: number;
  /** The field has reached the whole wire. */
  field: boolean;
  /** Displacement of the marked electron, mm. */
  moved: number;
}

export function wirePhysics(p: Params): { volt: number; areaMm2: number; metal: string; resistance: number; current: number; drift: number } {
  const volt = Number(p.volt ?? 0.05);
  const areaMm2 = Number(p.area ?? 1);
  const metal = String(p.metal ?? 'cu') in METALS ? String(p.metal ?? 'cu') : 'cu';
  const m = METALS[metal];
  const area = areaMm2 * 1e-6;
  const resistance = (m.rho * LENGTH_M) / area;
  const current = volt / resistance;
  const drift = current / (m.n * Q_E * area);
  return { volt, areaMm2, metal, resistance, current, drift };
}

const mmS = (v: number, lang: 'ru' | 'en') => {
  const x = v * 1000;
  const s = x >= 0.1 ? x.toFixed(2) : x.toPrecision(2);
  return lang === 'ru' ? s.replace('.', ',') : s;
};
const dec = (x: number, d: number, lang: 'ru' | 'en') => { const s = String(Number(x.toFixed(d))); return lang === 'ru' ? s.replace('.', ',') : s; };
const signalNs = () => (LENGTH_M / (SIGNAL_SHARE * C_LIGHT)) * 1e9;

export function electronsRun(p: Params): Frame<WireState>[] {
  const ph = wirePhysics(p);
  const frames: Frame<WireState>[] = [];
  const st = (tt: number, field: boolean): WireState => ({ ...ph, t: tt, field, moved: Math.max(0, tt) * ph.drift * 1000 });
  const f = (b: Bi, tt: number): Bi => {
    const x = (lang: 'ru' | 'en') => ({ v: dec(ph.volt, 3, lang), i: dec(ph.current, 2, lang), d: mmS(ph.drift, lang), m: mmS(Math.max(0, tt) * ph.drift, lang), t: String(tt), ns: dec(signalNs(), 0, lang) });
    return { ru: fmt(b, x('ru')).ru, en: fmt(b, x('en')).en };
  };
  frames.push({
    id: 'still',
    caption: bi(
      'Напряжения на проводе пока нет. Свободные электроны мечутся между ионами металла во все стороны, но в среднем никуда не сдвигаются, поэтому амперметр показывает ноль.',
      'There is no voltage across the wire yet. The free electrons dart about between the ions of the metal in every direction but on average go nowhere, so the ammeter reads zero.',
    ),
    focus: 'electrons',
    state: st(-1, false),
  });
  if (ph.volt === 0) {
    frames.push({
      id: 'zero',
      caption: bi('Напряжение на проводе равно нулю, поэтому поле не появляется, общего сноса нет и ток не течёт. Поставьте ручку напряжения на любое другое значение.', 'The voltage across the wire is zero, so no field appears, there is no common drift and no current flows. Set the voltage knob to any other value.'),
      focus: 'ammeter',
      state: st(0, false),
    });
    return frames;
  }
  frames.push({
    id: 'field',
    caption: f(bi(
      'К проводу приложили {v} В. Изменение электрического поля пробежало весь метр провода примерно за {ns} нс, так что электроны на обоих концах почувствовали его почти одновременно. Амперметр сразу показывает {i} А.',
      'A voltage of {v} V is put across the wire. The change of the electric field ran along the whole metre of wire in about {ns} ns, so the electrons at both ends felt it almost at once. The ammeter shows {i} A right away.',
    ), 0),
    focus: 'field',
    state: st(0, true),
  });
  for (const tt of SECONDS.slice(1)) {
    frames.push({
      id: `t${tt}`,
      caption: tt < 6
        ? f(bi('Прошло {t} с. Каждый электрон по-прежнему прыгает во все стороны, но к прыжкам добавился общий снос навстречу полю, и отмеченный электрон сместился на {m} мм.', '{t} s have passed. Every electron still jumps in all directions, but a common drift against the field has been added to the jumps, and the marked electron has moved {m} mm.'), tt)
        : f(bi('За шесть секунд отмеченный электрон прошёл всего {m} мм: скорость дрейфа {d} мм/с. Ток в {i} А создаёт не быстрота электронов, а их количество: в каждом кубическом миллиметре металла их десятки миллиардов миллиардов.', 'In six seconds the marked electron has covered only {m} mm: the drift speed is {d} mm/s. The current of {i} A comes not from the electrons being fast but from how many there are: tens of billions of billions in every cubic millimetre of metal.'), tt),
      focus: tt < 6 ? 'marked' : 'drift',
      state: st(tt, true),
    });
  }
  return frames;
}

/** A deterministic pseudo-random number in [0, 1) from integers. */
const rnd = (a: number, b: number) => {
  let x = (a * 374761393 + b * 668265263) ^ 0x5bf03635;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

const N_E = 36;
const geom = (narrow: boolean) => ({ x0: 20, y0: narrow ? 90 : 80, w: narrow ? 340 : 700, h: 130 });

function positions(s: WireState, narrow: boolean): Pt[] {
  const g = geom(narrow);
  const frame = s.t + 2;
  const pxPerMm = g.w / VIEW_MM;
  return Array.from({ length: N_E }, (_, k) => {
    const bx = rnd(k, 1) * g.w;
    const by = 12 + rnd(k, 2) * (g.h - 24);
    const jx = (rnd(k, frame * 7 + 3) - 0.5) * 34;
    const jy = (rnd(k, frame * 7 + 4) - 0.5) * 26;
    // Electrons drift against the field, towards the plus end on the left.
    const dx = -(s.moved * pxPerMm);
    const x = ((((bx + jx + dx) % g.w) + g.w) % g.w) + g.x0;
    return [x, g.y0 + Math.max(8, Math.min(g.h - 8, by + jy))];
  });
}

export const electronsScene: Scene<WireState> = {
  id: 'arch.m02.electrons',
  title: bi('Электроны в проводе', 'Electrons in a wire'),
  summary: bi(
    'Участок металлического провода длиной 2 мм под увеличением. Серые кружки — ионы металла, они стоят на местах. Синие точки — свободные электроны, один из них отмечен оранжевым, и за ним тянется след. Когда к проводу прикладывают напряжение, провод подсвечивается: это пробежало изменение поля. Рядом с проводом стоят амперметр и счётчик скорости дрейфа.',
    'A 2 mm piece of metal wire under a magnifier. The grey circles are ions of the metal, and they stay in place. The blue dots are free electrons; one of them is marked orange and leaves a trail. When a voltage is put across the wire, the wire lights up: the change of the field has run along it. Next to the wire are an ammeter and a counter of the drift speed.',
  ),
  legend: [
    { cls: 'sw-m2e', text: bi('свободный электрон', 'a free electron') },
    { cls: 'sw-m2mark', text: bi('отмеченный электрон и его след', 'the marked electron and its trail') },
    { cls: 'sw-m2field', text: bi('провод, по которому прошло изменение поля', 'wire the change of the field has passed along') },
  ],
  knobs: [
    { id: 'volt', label: bi('Напряжение на метре провода', 'Voltage across a metre of wire'), kind: 'choice', default: '0.05', group: bi('Цепь', 'The circuit'),
      options: [{ id: '0', label: bi('0 В', '0 V') }, { id: '0.025', label: bi('0,025 В', '0.025 V') }, { id: '0.05', label: bi('0,05 В', '0.05 V') }, { id: '0.1', label: bi('0,1 В', '0.1 V') }] },
    { id: 'area', label: bi('Сечение провода', 'Cross-section of the wire'), kind: 'choice', default: '1', group: bi('Провод', 'The wire'),
      options: [{ id: '0.5', label: bi('0,5 мм²', '0.5 mm²') }, { id: '1', label: bi('1 мм²', '1 mm²') }, { id: '2.5', label: bi('2,5 мм²', '2.5 mm²') }] },
    { id: 'metal', label: bi('Металл', 'Metal'), kind: 'choice', default: 'cu', group: bi('Провод', 'The wire'),
      options: Object.entries(METALS).map(([id, m]) => ({ id, label: m.name })) },
  ],
  asks: [{
    id: 'double',
    prompt: bi('Напряжение на проводе увеличивают с 0,05 до 0,1 В, а провод остаётся тем же. Что станет со скоростью дрейфа электронов?', 'The voltage across the wire goes up from 0.05 to 0.1 V, and the wire stays the same. What happens to the drift speed of the electrons?'),
    options: [
      { id: 'double', text: bi('Она вырастет вдвое, вместе с током', 'It doubles, together with the current') },
      { id: 'light', text: bi('Она станет близкой к скорости света', 'It comes close to the speed of light') },
      { id: 'same', text: bi('Она не изменится, вырастет только ток', 'It stays the same; only the current grows') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'volt' && String(c.value) === '0.1' && String(p.volt ?? '0.05') === '0.05',
    resolve: (f) => ((f[f.length - 1].state as WireState).drift > 0 ? 'double' : 'same'),
    why: bi('Ток вырос вдвое по закону Ома, а число электронов в проводе не изменилось, поэтому каждый из них движется вдвое быстрее. Вдвое быстрее — это всё равно доли миллиметра в секунду.', 'The current doubled by Ohm’s law while the number of electrons in the wire stayed the same, so each of them moves twice as fast. Twice as fast is still a fraction of a millimetre per second.'),
  }],
  cards: {
    wire: { title: bi('Провод', 'The wire'), what: bi('Участок провода длиной 2 мм из метра, к концам которого приложено напряжение. Сопротивление метра провода зависит от металла и сечения: чем толще провод, тем меньше сопротивление.', 'A 2 mm piece of a metre of wire with a voltage across its ends. The resistance of the metre depends on the metal and the cross-section: the thicker the wire, the lower the resistance.'), who: bi('Ручки «Сечение провода» и «Металл».', 'The “Cross-section of the wire” and “Metal” knobs.'), whoLabel: bi('Что его меняет', 'What changes it') },
    ions: { title: bi('Ионы металла', 'Ions of the metal'), what: bi('Атомы металла, которые отдали по электрону в общее пользование. Они стоят на своих местах и только дрожат; электроны налетают на них, и поэтому у провода есть сопротивление.', 'Atoms of the metal that have each given an electron to common use. They stay in place and only tremble; electrons run into them, and that is why the wire has resistance.'), who: bi('Число свободных электронов на атом задаёт металл.', 'The metal sets the number of free electrons per atom.'), whoLabel: bi('Что их задаёт', 'What sets them') },
    electrons: { title: bi('Свободные электроны', 'Free electrons'), what: bi('Электроны, которые не привязаны к своему атому и свободно перемещаются по металлу. Каждый несёт отрицательный заряд, и их движение в одну сторону и есть ток.', 'Electrons that are not tied to their atom and move freely through the metal. Each carries a negative charge, and their motion in one direction is the current.'), who: bi('Их число в кубическом метре металла: у меди 8,47 · 10²⁸.', 'Their number per cubic metre of metal: 8.47 · 10²⁸ for copper.'), whoLabel: bi('Сколько их', 'How many') },
    marked: { title: bi('Отмеченный электрон', 'The marked electron'), what: bi('Один из свободных электронов, за которым тянется след. След показывает, куда электрон сместился с момента, когда приложили напряжение.', 'One of the free electrons, leaving a trail. The trail shows where the electron has moved since the voltage was applied.'), who: bi('Смещение растёт со временем на шагах схемы.', 'The displacement grows with time over the steps.'), whoLabel: bi('Когда меняется', 'When it changes') },
    field: { title: bi('Изменение поля', 'The change of the field'), what: bi('Когда к проводу прикладывают напряжение, в нём возникает электрическое поле. Изменение поля бежит вдоль провода с долей скорости света, поэтому все электроны начинают двигаться почти одновременно, хотя каждый из них ползёт медленно.', 'When a voltage is put across a wire, an electric field appears in it. The change of the field runs along the wire at a fraction of the speed of light, so all electrons start to move almost at once, even though each of them creeps slowly.'), who: bi('Ручка «Напряжение на метре провода».', 'The “Voltage across a metre of wire” knob.'), whoLabel: bi('Что его вызывает', 'What causes it') },
    ammeter: { title: bi('Амперметр', 'The ammeter'), what: bi('Прибор, который показывает ток: сколько заряда проходит через сечение провода за секунду. Ток равен напряжению, делённому на сопротивление провода.', 'An instrument that shows the current: how much charge passes through the cross-section of the wire per second. The current equals the voltage divided by the resistance of the wire.'), who: bi('Меняется от напряжения, металла и сечения.', 'Changes with the voltage, the metal and the cross-section.'), whoLabel: bi('От чего зависит', 'What it depends on') },
    drift: { title: bi('Скорость дрейфа', 'The drift speed'), what: bi('Средняя скорость, с которой электроны сносит вдоль провода. Она равна току, делённому на число свободных электронов в единице объёма, заряд электрона и сечение провода.', 'The average speed at which the electrons are carried along the wire. It equals the current divided by the number of free electrons per unit volume, the charge of an electron and the cross-section of the wire.'), who: bi('Растёт с током и падает, когда свободных электронов больше или провод толще.', 'Grows with the current and falls when there are more free electrons or the wire is thicker.'), whoLabel: bi('От чего зависит', 'What it depends on') },
  },
  autoplay: true,
  firstTouch: 'knob-volt',
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 900, h: 300 }),
  run: (p) => electronsRun(p),
  draw(g, f, v) {
    const s = f.state;
    const geo = geom(v.narrow);
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    // the wire
    g.append(el('wire', electronsScene, f.focus === 'wire' ? 'dx-focus' : '',
      rect(geo.x0, geo.y0, geo.w, geo.h, s.field ? 'm2-wire m2-wire-on' : 'm2-wire', 10),
      text(geo.x0, geo.y0 - 12, t(fmt(bi('участок провода 2 мм под увеличением · {m}, {a} мм²', '2 mm of wire under a magnifier · {m}, {a} mm²'), { m: t(METALS[s.metal].name), a: dec(s.areaMm2, s.areaMm2 < 1 ? 1 : s.areaMm2 % 1 ? 1 : 0, lang) })), 'dx-small dx-muted')));
    g.append(el('field', electronsScene, f.focus === 'field' ? 'dx-focus' : '',
      text(geo.x0 + 4, geo.y0 + geo.h + 20, '+', 'dx-big'), text(geo.x0 + geo.w - 12, geo.y0 + geo.h + 20, '−', 'dx-big'),
      text(geo.x0 + geo.w / 2, geo.y0 + geo.h + 20, s.field ? t(bi('поле уже во всём проводе', 'the field fills the whole wire')) : t(bi('поля нет', 'no field')), 'dx-small', 0, 'middle')));
    const ions = el('ions', electronsScene, '');
    for (let r = 0; r < 4; r++) for (let c = 0; c < (v.narrow ? 9 : 18); c++) {
      const x = geo.x0 + 20 + c * ((geo.w - 40) / ((v.narrow ? 9 : 18) - 1));
      const y = geo.y0 + 18 + r * ((geo.h - 36) / 3);
      const ion = svgCircle(x, y, 7, 'm2-ion');
      ions.append(ion);
    }
    g.append(ions);
    const prev = f.state.t >= 0 ? positions({ ...s, t: s.t - 1, moved: Math.max(0, s.t - 1) * s.drift * 1000 }, v.narrow) : undefined;
    const now = positions(s, v.narrow);
    const es = el('electrons', electronsScene, f.focus === 'electrons' ? 'dx-focus' : '');
    now.forEach((pt, k) => {
      if (k === 0) return;
      const from = prev && Math.abs(prev[k][0] - pt[0]) < geo.w / 2 ? prev[k] : undefined;
      es.append(mover(from, pt, v, svgCircle(0, 0, 4, 'm2-e')));
    });
    g.append(es);
    // The marked electron: its trail runs from where it was when the voltage came.
    const pxPerMm = geo.w / VIEW_MM;
    const mk = el('marked', electronsScene, f.focus === 'marked' ? 'dx-focus' : '');
    const start = geo.x0 + geo.w * 0.78;
    const mx = start - Math.min(s.moved * pxPerMm, geo.w * 0.74);
    const my = geo.y0 + geo.h / 2;
    if (s.t > 0) mk.append(path(`M${start} ${my} L${mx} ${my}`, 'm2-trail'));
    const mprev = s.t > 0 ? [start - Math.min(Math.max(0, s.t - 1) * s.drift * 1000 * pxPerMm, geo.w * 0.74), my] as Pt : undefined;
    mk.append(mover(mprev, [mx, my + (s.t >= 0 ? (rnd(99, s.t + 2) - 0.5) * 14 : 0)], v, svgCircle(0, 0, 6, 'm2-e-marked')));
    g.append(mk);
    // readouts
    const rx = v.narrow ? 20 : geo.x0 + geo.w + 14;
    const ry = v.narrow ? geo.y0 + geo.h + 44 : geo.y0;
    const on = s.field;
    g.append(el('ammeter', electronsScene, f.focus === 'ammeter' ? 'dx-focus' : '',
      rect(rx, ry, 160, 52, on ? 'box-ok' : 'box', 8),
      text(rx + 10, ry + 18, t(bi('амперметр', 'ammeter')), 'dx-small dx-muted'),
      text(rx + 10, ry + 42, `${dec(on ? s.current : 0, 2, lang)} ${t(bi('А', 'A'))}`, 'dx-big dx-mono')));
    const dy = v.narrow ? ry : ry + 66;
    const dxx = v.narrow ? rx + 176 : rx;
    g.append(el('drift', electronsScene, f.focus === 'drift' ? 'dx-focus' : '',
      rect(dxx, dy, 160, 52, 'box', 8),
      text(dxx + 10, dy + 18, t(bi('скорость дрейфа', 'drift speed')), 'dx-small dx-muted'),
      text(dxx + 10, dy + 42, `${on ? mmS(s.drift, lang) : '0'} ${t(bi('мм/с', 'mm/s'))}`, 'dx-big dx-mono')));
    const sy = v.narrow ? ry + 70 : geo.y0 + geo.h + 44;
    const sx = v.narrow ? rx : geo.x0;
    g.append(text(sx, sy, t(fmt(bi('сопротивление метра: {r} Ом', 'resistance of the metre: {r} Ω'), { r: dec(s.resistance, 4, lang) })), 'dx-small dx-muted'));
    if (s.t >= 0) g.append(text(sx, sy + 18, t(fmt(bi('прошло {t} с', '{t} s passed'), { t: String(s.t) })), 'dx-small'));
  },
  delta(prev, next, c) {
    const a = prev[prev.length - 1].state, b = next[next.length - 1].state;
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    if (c.kind !== 'param') return null;
    if (c.id === 'volt') return fmt(bi('Напряжение стало {v} В: ток {i} А, скорость дрейфа {d} мм/с. Ток и скорость дрейфа меняются в одно и то же число раз.', 'The voltage is now {v} V: the current is {i} A and the drift speed {d} mm/s. The current and the drift speed change by the same factor.'), { v: dec(b.volt, 3, lang), i: dec(b.current, 2, lang), d: mmS(b.drift, lang) });
    if (c.id === 'area') return fmt(bi('Провод стал толще или тоньше: сопротивление {r} Ом, ток {i} А, а скорость дрейфа осталась {d} мм/с, потому что ток вырос во столько же раз, во сколько выросло сечение.', 'The wire got thicker or thinner: the resistance is {r} Ω and the current {i} A, while the drift speed stays {d} mm/s, because the current changed by the same factor as the cross-section.'), { r: dec(b.resistance, 4, lang), i: dec(b.current, 2, lang), d: mmS(b.drift, lang) });
    if (c.id === 'metal') return fmt(bi('Металл сменился: сопротивление было {r0} Ом, стало {r} Ом; ток {i} А, скорость дрейфа {d} мм/с.', 'The metal changed: the resistance was {r0} Ω and is now {r} Ω; the current is {i} A and the drift speed {d} mm/s.'), { r0: dec(a.resistance, 4, lang), r: dec(b.resistance, 4, lang), i: dec(b.current, 2, lang), d: mmS(b.drift, lang) });
    return null;
  },
  done: bi('Смените металл и сечение и сравните: ток меняется вместе с сопротивлением, а скорость дрейфа во всех случаях остаётся долями миллиметра в секунду, тогда как изменение поля пробегает метр за несколько наносекунд.', 'Change the metal and the cross-section and compare: the current follows the resistance, while the drift speed stays a fraction of a millimetre per second in every case, and the change of the field runs a metre in a few nanoseconds.'),
};

function svgCircle(cx: number, cy: number, r: number, cls: string): SVGElement {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', String(cx));
  c.setAttribute('cy', String(cy));
  c.setAttribute('r', String(r));
  c.setAttribute('class', cls);
  return c;
}
