// arch.m05.litho — «Литограф» (plan §6, module 5). A mask of lines with a
// chosen pitch, light of a chosen wavelength, optics of a chosen numerical
// aperture and a process of a chosen factor k1. The intensity on the resist
// is computed by litho-core.ts (the mask convolved with the optics' point-
// spread function), and the resist develops lines only when the image has the
// contrast the process needs; otherwise the lines merge into grey mush. The
// switch «двойное экспонирование» prints the even and the odd lines in two
// exposures, each with twice the pitch.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { aerialImage, expose, maskAt, type LithoOut } from './litho-core';
import { lang, num, pct } from './util';
import './m05.css';

export const LAMBDAS: { id: string; nm: number; water?: boolean; label: Bi }[] = [
  { id: '436', nm: 436, label: bi('436 нм, ртутная лампа', '436 nm, mercury lamp') },
  { id: '365', nm: 365, label: bi('365 нм, ртутная лампа', '365 nm, mercury lamp') },
  { id: '248', nm: 248, label: bi('248 нм, лазер KrF', '248 nm, KrF laser') },
  { id: '193', nm: 193, label: bi('193 нм, лазер ArF', '193 nm, ArF laser') },
  { id: '193w', nm: 193, water: true, label: bi('193 нм в воде', '193 nm in water') },
  { id: '13.5', nm: 13.5, label: bi('13,5 нм, EUV', '13.5 nm, EUV') },
];
export const NAS = [0.33, 0.55, 0.8, 0.93, 1.35];
export const K1S = [0.27, 0.3, 0.35, 0.4, 0.5, 0.6];
export const PITCHES = [16, 20, 26, 32, 40, 52, 64, 80, 100, 130, 180, 250, 400, 600, 900, 1400, 2000];

export interface LithoState {
  lambda: number;
  water: boolean;
  na: number;
  k1: number;
  pitch: number;
  double: boolean;
  out: LithoOut | null;
  /** Why this combination of source and optics does not exist, if it does not. */
  invalid?: Bi;
}

export function lithoState(p: Params): LithoState {
  const L = LAMBDAS.find((x) => x.id === String(p.lambda ?? '193')) ?? LAMBDAS[3];
  const na = Number(p.na ?? 0.93), k1 = Number(p.k1 ?? 0.3), pitch = Number(p.pitch ?? 180), double = p.double === true || p.double === 'true';
  let invalid: Bi | undefined;
  if (na > 1 && !L.water) invalid = bi('Числовая апертура больше единицы недостижима в воздухе: для неё между линзой и пластиной нужна вода.', 'A numerical aperture above one cannot be reached in air: it needs water between the lens and the wafer.');
  else if (L.nm < 100 && na > 0.55) invalid = bi('Зеркальной оптики EUV с такой апертурой нет: у ASML есть установки с 0,33 и 0,55.', 'There is no EUV mirror optics with such an aperture: ASML has systems with 0.33 and 0.55.');
  const out = invalid ? null : expose({ lambda: L.nm, na, k1, pitch }, double);
  return { lambda: L.nm, water: !!L.water, na, k1, pitch, double, out, invalid };
}

const nm = (x: number) => `${num(x, x < 20 ? 1 : 0)}\u00a0${t(bi('нм', 'nm'))}`;

export function lithoRun(p: Params): Frame<LithoState>[] {
  const s = lithoState(p);
  if (!s.out) return [{ id: 'bad', caption: s.invalid!, focus: 'optics', state: s, stop: { tool: 'optics', note: s.invalid! } }];
  const o = s.out;
  const l = lang();
  void l;
  const printedLine = o.printed
    ? (s.double
      ? bi(`Каждое из двух экспонирований печатает решётку с шагом ${num(2 * s.pitch, 0, 'ru')} нм, и вместе они дают линии с шагом ${num(s.pitch, 0, 'ru')} нм.`, `Each of the two exposures prints a grating with a pitch of ${num(2 * s.pitch, 0, 'en')} nm, and together they give lines with a pitch of ${num(s.pitch, 0, 'en')} nm.`)
      : bi(`Проявитель смыл резист в просветах, и на пластине остались ровные линии с шагом ${num(s.pitch, 0, 'ru')} нм.`, `The developer washed the resist away in the spaces, and even lines with a pitch of ${num(s.pitch, 0, 'en')} nm remained on the wafer.`))
    : bi('Контраста не хватило: резист засветился почти везде одинаково, и вместо линий осталась серая каша. Шаг меньше того, что печатает этот литограф.', 'There was not enough contrast: the resist was exposed almost equally everywhere, and grey mush was left instead of lines. The pitch is smaller than this scanner prints.');
  const c = num(o.image.contrast * 100, 0, 'ru'), ce = num(o.image.contrast * 100, 0, 'en');
  const need = num(Math.max(o.needed, 0.02) * 100, 0, 'ru'), neede = num(Math.max(o.needed, 0.02) * 100, 0, 'en');
  return [
    { id: 'mask', focus: 'mask', state: s, caption: bi(`На маске линии хрома и просветы с шагом ${num(s.pitch, 0, 'ru')} нм. Просветы пропускают свет, хром его задерживает.`, `The mask has chrome lines and spaces with a pitch of ${num(s.pitch, 0, 'en')} nm. The spaces let light through; the chrome stops it.`) },
    { id: 'optics', focus: 'optics', state: s, caption: bi('Линзы собирают свет, прошедший сквозь маску, но каждую точку они рисуют на резисте размытым пятном: чем короче волна и больше апертура, тем пятно уже.', 'The lenses collect the light that passed the mask, but they draw every point on the resist as a blurred spot: the shorter the wave and the larger the aperture, the narrower the spot.') },
    { id: 'image', focus: 'image', state: s, caption: bi(`Пятна сложились в изображение на резисте. Его контраст ${c} %, а процессу с k1 = ${num(s.k1, 2, 'ru')} нужно не меньше ${need} %.`, `The spots added up to an image on the resist. Its contrast is ${ce}%, while a process with k1 = ${num(s.k1, 2, 'en')} needs at least ${neede}%.`) },
    { id: 'develop', focus: 'resist', state: s, caption: printedLine },
  ];
}

const SIZE = (narrow: boolean) => (narrow ? { w: 380, h: 560 } : { w: 900, h: 330 });

export const lithoScene: Scene<LithoState> = {
  id: 'arch.m05.litho',
  title: bi('Литограф', 'The lithography scanner'),
  summary: bi(
    'Сверху маска из линий, под ней изображение, которое оптика рисует на резисте: кривая показывает, сколько света приходит в каждую точку. Внизу то, что останется после проявления. Ручки меняют длину волны, числовую апертуру, коэффициент k1 и шаг линий маски; числа справа показывают, что предсказывает критерий Рэлея.',
    'At the top is a mask of lines; below it, the image the optics draws on the resist: the curve shows how much light reaches each point. At the bottom is what remains after development. The knobs change the wavelength, the numerical aperture, the factor k1 and the pitch of the mask lines; the numbers on the right show what the Rayleigh criterion predicts.'),
  legend: [
    { cls: 'sw-m5-chrome', text: bi('хром маски: свет не проходит', 'chrome of the mask: no light passes') },
    { cls: 'sw-m5-curve', text: bi('интенсивность света на резисте', 'light intensity on the resist') },
    { cls: 'sw-m5-thr', text: bi('порог резиста: выше него резист растворится', 'resist threshold: above it the resist dissolves') },
    { cls: 'sw-m5-resist', text: bi('резист после проявления', 'resist after development') },
  ],
  knobs: [
    { id: 'lambda', label: bi('Длина волны источника', 'Wavelength of the source'), kind: 'choice', default: '193', options: LAMBDAS.map((x) => ({ id: x.id, label: x.label })) },
    { id: 'na', label: bi('Числовая апертура оптики', 'Numerical aperture of the optics'), kind: 'choice', default: '0.93', options: NAS.map((x) => ({ id: String(x), label: bi(num(x, 2, 'ru'), num(x, 2, 'en')) })) },
    { id: 'k1', label: bi('Коэффициент k1 процесса', 'Process factor k1'), kind: 'choice', default: '0.3', options: K1S.map((x) => ({ id: String(x), label: bi(num(x, 2, 'ru'), num(x, 2, 'en')) })) },
    { id: 'pitch', label: bi('Шаг линий маски', 'Pitch of the mask lines'), kind: 'choice', default: '180', options: PITCHES.map((x) => ({ id: String(x), label: bi(`${num(x, 0, 'ru')} нм`, `${num(x, 0, 'en')} nm`) })) },
    { id: 'double', label: bi('Двойное экспонирование', 'Double patterning'), kind: 'toggle', default: false },
  ],
  asks: [{
    id: 'smaller-pitch',
    prompt: bi('Шаг маски уменьшают со 180 до 100 нм, а источник, оптика и k1 остаются прежними. Что останется на резисте?', 'The mask pitch goes down from 180 to 100 nm, while the source, the optics and k1 stay the same. What will remain on the resist?'),
    options: [
      { id: 'lines', text: bi('Ровные линии с шагом 100 нм', 'Even lines with a pitch of 100 nm') },
      { id: 'mush', text: bi('Серая каша: линии сольются', 'Grey mush: the lines will merge') },
      { id: 'thin', text: bi('Линии с шагом 180 нм, только тоньше', 'Lines with a pitch of 180 nm, only thinner') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'pitch' && String(c.value) === '100' && String(p.pitch ?? '180') === '180' && String(p.lambda ?? '193') === '193' && String(p.na ?? '0.93') === '0.93' && String(p.k1 ?? '0.3') === '0.3' && !(p.double === true),
    resolve: (f) => ((f[0].state as LithoState).out?.printed ? 'lines' : 'mush'),
    why: bi('Критерий Рэлея даёт для 193 нм, апертуры 0,93 и k1 = 0,3 половину шага 62 нм, то есть наименьший шаг около 125 нм. Шаг 100 нм меньше, и изображение на резисте получается слишком бледным, чтобы проявитель отличил линии от просветов.', 'The Rayleigh criterion gives, for 193 nm, an aperture of 0.93 and k1 = 0.3, a half-pitch of 62 nm, that is, a smallest pitch of about 125 nm. A pitch of 100 nm is smaller, and the image on the resist is too faint for the developer to tell lines from spaces.'),
  }],
  cards: {
    mask: { title: bi('Маска', 'Mask'), what: bi('Рисунок линий, который нужно перенести на пластину. Шаг — расстояние от начала одной линии до начала следующей: линия и просвет вместе.', 'The pattern of lines to be transferred to the wafer. The pitch is the distance from the start of one line to the start of the next: a line and a space together.'), who: bi('Ручка «Шаг линий маски».', 'The knob Pitch of the mask lines.'), whoLabel: bi('Что его меняет', 'What changes it') },
    optics: { title: bi('Оптика', 'Optics'), what: bi('Линзы (в EUV — зеркала) переносят рисунок маски на пластину. Из-за дифракции они рисуют каждую точку пятном шириной порядка λ / NA; числовая апертура NA показывает, какой широкий конус света оптика собирает.', 'Lenses (mirrors in EUV) carry the pattern of the mask to the wafer. Because of diffraction they draw every point as a spot about λ / NA wide; the numerical aperture NA shows how wide a cone of light the optics collects.'), who: bi('Ручки «Длина волны источника» и «Числовая апертура оптики».', 'The knobs Wavelength of the source and Numerical aperture of the optics.'), whoLabel: bi('Что её меняет', 'What changes it') },
    image: { title: bi('Изображение на резисте', 'Image on the resist'), what: bi('Сколько света приходит в каждую точку резиста. Модель считает его свёрткой: складывает пятна от всех точек маски. Контраст — разница между самым светлым и самым тёмным местом, делённая на их сумму.', 'How much light reaches each point of the resist. The model computes it as a convolution: it adds up the spots from all points of the mask. The contrast is the difference between the brightest and the darkest place divided by their sum.'), who: bi('Считается по шагу, длине волны и апертуре.', 'It is computed from the pitch, the wavelength and the aperture.'), whoLabel: bi('От чего зависит', 'What it depends on') },
    thr: { title: bi('Порог резиста', 'Resist threshold'), what: bi('Где света больше порога, проявитель растворит резист, где меньше, резист останется. Если изображение почти ровное, порог не отделяет линии от просветов.', 'Where there is more light than the threshold, the developer dissolves the resist; where there is less, the resist stays. If the image is almost flat, the threshold does not separate lines from spaces.'), who: bi('В модели порог стоит на среднем уровне света.', 'In the model the threshold sits at the mean level of light.'), whoLabel: bi('Где он стоит', 'Where it sits') },
    resist: { title: bi('Резист после проявления', 'Resist after development'), what: bi('Остатки резиста над линиями хрома. Они защитят плёнку под собой при травлении, и рисунок перейдёт в плёнку.', 'The remains of resist over the chrome lines. They will protect the film under them during etching, and the pattern will move into the film.'), who: bi('Проявитель смывает засвеченный резист.', 'The developer washes away exposed resist.'), whoLabel: bi('Что его делает', 'What makes it') },
    rayleigh: { title: bi('Критерий Рэлея', 'Rayleigh criterion'), what: bi('CD = k1 · λ / NA: наименьшая ширина линии, то есть половина наименьшего шага, который печатает литограф. Граница между «печатает» и «каша» в модели совпадает с этим числом.', 'CD = k1 · λ / NA: the smallest line width, that is, half of the smallest pitch the scanner prints. In the model the boundary between “prints” and “mush” falls on this number.'), who: bi('ASML, страница «The Rayleigh criterion».', 'ASML, the page The Rayleigh criterion.'), whoLabel: bi('Откуда формула', 'Where the formula comes from') },
  },
  autoplay: true,
  firstTouch: 'knob-pitch',
  size: SIZE,
  run: lithoRun,
  draw(g, f, v) {
    const s = f.state;
    const nw = v.narrow;
    const X0 = nw ? 20 : 30, WD = nw ? 340 : 560;
    const periods = 4;
    const stage = ['mask', 'optics', 'image', 'develop'].indexOf(f.id);
    if (!s.out) {
      g.append(el('optics', lithoScene, 'dx-focus', rect(X0, 60, WD, 80, 'box', 8), text(X0 + WD / 2, 100, t(bi('такой установки нет', 'no such system')), 'dx-big', 0, 'middle')));
      return;
    }
    const o = s.out;
    const P = s.double ? 2 * s.pitch : s.pitch;
    const span = periods * s.pitch;
    const X = (x: number) => X0 + (x / span) * WD;
    // Mask
    const my = 28;
    const mask = el('mask', lithoScene, f.focus === 'mask' ? 'dx-focus' : '');
    mask.append(rect(X0, my, WD, 14, 'm5-glass', 0));
    const N = 240;
    for (let i = 0; i < N; i++) {
      const x = (i / N) * span;
      if (maskAt(x, s.pitch) === 0) mask.append(rect(X(x), my, WD / N + 0.4, 14, 'm5-chrome', 0));
    }
    mask.append(text(X0, my - 6, `${t(bi('маска, шаг', 'mask, pitch'))} ${nm(s.pitch)}`, 'dx-small'));
    g.append(mask);
    // Optics: a lens with light cones
    const ly = 60;
    g.append(el('optics', lithoScene, f.focus === 'optics' ? 'dx-focus' : '', path(`M${X0 + WD * 0.2} ${ly} Q${X0 + WD / 2} ${ly - 12} ${X0 + WD * 0.8} ${ly} Q${X0 + WD / 2} ${ly + 12} ${X0 + WD * 0.2} ${ly}`, 'm5-lens'),
      nw ? text(X0 + WD, ly + 18, `λ = ${nm(s.lambda)}${s.water ? t(bi(', вода', ', water')) : ''}, NA = ${num(s.na, 2)}`, 'dx-small', 0, 'end') : text(X0 + WD * 0.82, ly + 4, `λ = ${nm(s.lambda)}${s.water ? t(bi(', вода', ', water')) : ''}, NA = ${num(s.na, 2)}`, 'dx-small')));
    if (stage >= 1) {
      // Image
      const gy = 90, gh = nw ? 110 : 120;
      const Y = (i: number) => gy + gh - Math.min(1.15, i) / 1.15 * gh;
      const img = el('image', lithoScene, f.focus === 'image' ? 'dx-focus' : '');
      img.append(line([X0, gy + gh], [X0 + WD, gy + gh], 'm2-axis'));
      const curve = (shift: number, cls: string, im = o.image) => {
        const pts: string[] = [];
        const reps = Math.ceil(span / P) + 1;
        for (let r = -1; r < reps; r++) im.xs.forEach((x, k) => { const xx = r * P + x + shift; if (xx >= 0 && xx <= span) pts.push(`${X(xx).toFixed(1)} ${Y(im.is[k]).toFixed(1)}`); });
        img.append(path(`M${pts.join(' L')}`, cls));
      };
      curve(0, 'm5-curve');
      if (s.double) curve(s.pitch, 'm5-curve2');
      img.append(text(X0, gy - 4, t(bi('свет на резисте', 'light on the resist')), 'dx-small'));
      g.append(img);
      if (stage >= 2) g.append(el('thr', lithoScene, '', line([X0, Y(o.image.mean)], [X0 + WD, Y(o.image.mean)], 'm5-thr'), text(X0 + WD, Y(o.image.mean) - 4, t(bi('порог резиста', 'resist threshold')), 'dx-small', 0, 'end')));
    }
    // Resist
    const ry = nw ? 236 : 250, rh = 26;
    const res = el('resist', lithoScene, f.focus === 'resist' ? 'dx-focus' : '');
    res.append(rect(X0, ry + rh, WD, 10, 'm5-film', 0));
    if (stage < 3) res.append(rect(X0, ry, WD, rh, 'm5-resist', 0));
    else if (o.printed) {
      for (let x = 0; x < span; x += s.pitch) {
        const lineStart = x + s.pitch / 2;
        const odd = Math.round(x / s.pitch) % 2 === 1;
        res.append(rect(X(lineStart), ry, (WD * s.pitch) / 2 / span, rh, s.double && odd ? 'm5-resist2' : 'm5-resist', 0));
      }
    } else {
      const im = o.image;
      const pts: string[] = [];
      for (let xx = 0; xx <= span; xx += span / 120) {
        const k = Math.floor((((xx % P) + P) % P) / P * im.xs.length) % im.xs.length;
        pts.push(`${X(xx).toFixed(1)} ${(ry + rh * 0.45 + (im.is[k] - im.mean) * rh * 2).toFixed(1)}`);
      }
      res.append(path(`M${X0} ${ry + rh} L${pts.join(' L')} L${X0 + WD} ${ry + rh} Z`, 'm5-mush'));
      res.append(text(X0 + WD / 2, ry + rh / 2 + 4, t(bi('линии слились', 'the lines merged')), 'dx-small', 0, 'middle'));
    }
    res.append(text(X0, ry - 6, stage < 3 ? t(bi('резист до проявления', 'resist before development')) : t(bi('после проявления', 'after development')), 'dx-small'));
    g.append(res);
    // Readouts
    const rx = nw ? X0 : 620, ry0 = nw ? 320 : 40;
    const lines: [string, string][] = [
      ['CD = k1 · λ / NA', `${num(s.k1, 2)} · ${num(s.lambda, s.lambda < 20 ? 1 : 0)} / ${num(s.na, 2)} = ${nm(o.cd)}`],
      [t(bi('наименьший шаг 2 · CD', 'smallest pitch 2 · CD')), nm(o.minPitch)],
      [t(bi('шаг маски', 'mask pitch')), nm(s.pitch)],
      [t(bi('контраст изображения', 'image contrast')), pct(o.image.contrast * 100)],
      [t(bi('нужен процессу', 'the process needs')), pct(Math.max(o.needed, 0.02) * 100)],
    ];
    const box = el('rayleigh', lithoScene, '');
    lines.forEach(([a, b], k) => { box.append(text(rx, ry0 + k * 38, a, 'dx-small dx-muted')); box.append(text(rx, ry0 + k * 38 + 17, b, 'dx-mono')); });
    const verdict = stage < 3 ? t(bi('ждём проявления', 'waiting for development')) : o.printed ? t(bi('линии напечатаны', 'lines printed')) : t(bi('не печатается', 'does not print'));
    box.append(text(rx, ry0 + lines.length * 38 + 10, verdict, o.printed || stage < 3 ? 'dx-big' : 'dx-big m5-badt'));
    g.append(box);
  },
  delta(prev, next, c) {
    const a = prev.at(-1)!.state, b = next.at(-1)!.state;
    if (!a.out || !b.out) return null;
    if (c.kind !== 'param') return null;
    if (c.id === 'double') return b.double
      ? bi('Теперь каждое экспонирование видит только каждую вторую линию, то есть решётку с вдвое большим шагом, и контраст вырос.', 'Now each exposure sees only every second line, that is, a grating with twice the pitch, and the contrast went up.')
      : bi('Снова одно экспонирование на все линии: контраст вернулся к прежнему.', 'Back to one exposure for all lines: the contrast is as before.');
    return bi(
      `Наименьший шаг по Рэлею был ${num(a.out.minPitch, 0, 'ru')} нм, стал ${num(b.out.minPitch, 0, 'ru')} нм; контраст изображения был ${num(a.out.image.contrast * 100, 0, 'ru')} %, стал ${num(b.out.image.contrast * 100, 0, 'ru')} %.`,
      `The smallest pitch by Rayleigh was ${num(a.out.minPitch, 0, 'en')} nm and is now ${num(b.out.minPitch, 0, 'en')} nm; the image contrast was ${num(a.out.image.contrast * 100, 0, 'en')}% and is now ${num(b.out.image.contrast * 100, 0, 'en')}%.`);
  },
  done: bi('Найдите для каждой длины волны самый мелкий шаг, который ещё печатается, и сравните его с числом Рэлея справа: граница совпадает. Потом включите двойное экспонирование и посмотрите, как она сдвигается вдвое.', 'Find the finest pitch that still prints for each wavelength and compare it with the Rayleigh number on the right: the boundary matches. Then switch double patterning on and see the boundary move by half.'),
};

export const lithoDescribe = (f: Frame<LithoState>): Bi => {
  const s = f.state;
  if (!s.out) return s.invalid!;
  return bi(
    `Источник ${num(s.lambda, s.lambda < 20 ? 1 : 0, 'ru')} нм, апертура ${num(s.na, 2, 'ru')}, k1 = ${num(s.k1, 2, 'ru')}: по Рэлею наименьший шаг ${num(s.out.minPitch, 0, 'ru')} нм. Шаг маски ${num(s.pitch, 0, 'ru')} нм ${s.out.printed ? 'печатается' : 'не печатается'}.`,
    `Source ${num(s.lambda, s.lambda < 20 ? 1 : 0, 'en')} nm, aperture ${num(s.na, 2, 'en')}, k1 = ${num(s.k1, 2, 'en')}: by Rayleigh the smallest pitch is ${num(s.out.minPitch, 0, 'en')} nm. The mask pitch of ${num(s.pitch, 0, 'en')} nm ${s.out.printed ? 'prints' : 'does not print'}.`);
};

export { aerialImage };
