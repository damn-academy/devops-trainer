// csmath.m15.gram-schmidt — «Выпрямление базиса» (lesson 15.3). Three
// vectors in space are straightened step by step: the first is shortened to
// length 1, from the second its shadow on q₁ is subtracted and the rest is
// shortened to length 1, from the third its shadows on q₁ and q₂ are
// subtracted. On each subtraction the shadow is drawn red and the rest
// teal, with a right-angle mark against the vectors already built, and the
// table of dot products in the corner turns green when they become zero. The
// break takes the shadow on the original vector a₁ without dividing by its
// length, and the rest is no longer perpendicular.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { Obj } from '../../../engine/scene';
import { add, angle, dot, gramSchmidt, len, scale, type GsStep, type V3 } from './logic';
import { num } from '../m14/logic';
import '../m00/plane-legend.css';

export const SETS: Record<string, { a: V3[]; ru: string; en: string }> = {
  easy: { a: [[2, 0, 0], [1, 1.5, 0], [1, 1, 1.5]], ru: 'простой: a₁ на оси x, a₂ в полу', en: 'simple: a₁ on the x axis, a₂ in the floor' },
  tilted: { a: [[1, 1, 0], [1, 0, 1], [0, 1, 1]], ru: 'наклонный: все три вектора под углом 60° друг к другу', en: 'tilted: all three vectors at 60° to each other' },
  close: { a: [[2, 0, 0], [2, 0.5, 0], [2, 0.5, 0.5]], ru: 'почти параллельный: векторы смотрят почти в одну сторону', en: 'nearly parallel: the vectors point almost the same way' },
};

export interface GsState extends GsStep {
  a: V3[];
  set: string;
  broken: boolean;
  yaw: number;
  pitch: number;
}

const SUB = ['₁', '₂', '₃'];
const r2 = (x: number) => Math.round(x * 100) / 100;
const v3 = (v: V3, lang: 'ru' | 'en' = 'ru') => `(${v.map((x) => num(r2(x), lang)).join(lang === 'ru' ? '; ' : ', ')})`;

function caption(s: GsStep, broken: boolean): Bi {
  const k = s.k, n = SUB[k];
  if (s.kind === 'start') return bi('Три исходных вектора a₁, a₂, a₃: они независимы, но не перпендикулярны и разной длины. Модель начинает выпрямлять их по одному: сначала a₁ станет вектором длины 1.', 'Three original vectors a₁, a₂, a₃: they are independent, but neither perpendicular nor of equal length. The model starts straightening them one by one: first a₁ becomes a vector of length 1.');
  if (s.kind === 'normalise') {
    const q = s.qs[k];
    if (k === 0) return bi(`Первый вектор только укорачивают до длины 1: q₁ = a₁ / |a₁| = ${v3(q)}. Направление не меняется, выпрямлять его не относительно чего.`, `The first vector is only shortened to length 1: q₁ = a₁ / |a₁| = ${v3(q, 'en')}. The direction stays, since there is nothing yet to straighten it against.`);
    const ang = s.qs.slice(0, k).map((_p, i) => `q${SUB[i]}`).join(t(bi(' и ', ' and ')));
    return bi(
      `Остаток w${n} делят на его длину: q${n} = ${v3(q)}, длина 1. ${broken ? 'Из-за поломки q' + n + ' не перпендикулярен ' + ang + ': посмотрите на таблицу в углу.' : 'Он перпендикулярен ' + ang + ', таблица в углу показывает нули.'}`,
      `The rest w${n} is divided by its length: q${n} = ${v3(q, 'en')}, length 1. ${broken ? 'Because of the break q' + n + ' is not perpendicular to ' + ang + ': look at the table in the corner.' : 'It is perpendicular to ' + ang + ', and the table in the corner shows zeros.'}`,
    );
  }
  const w = s.w!;
  const shadows = s.shadows.map((_, i) => `(q${SUB[i]}·a${n}) q${SUB[i]}`).join(' + ');
  const right = s.qs.every((q) => Math.abs(dot(q, w)) < 1e-9);
  if (broken) {
    const raw = k === 1 ? '(a₁·a₂) a₁' : '(a₁·a₃) a₁ + (a₂·a₃) a₂';
    return bi(
      `Поломка: из a${n} вычитают ${raw}, то есть тени на исходные векторы без деления на их длину. Остаток w${n} = ${v3(w)} стоит к q₁ под углом ${num(r2(angle(w, s.qs[0])))}°, а не 90°.`,
      `The break: ${raw} is subtracted from a${n}, that is, shadows on the original vectors without dividing by their length. The rest w${n} = ${v3(w, 'en')} stands at ${num(r2(angle(w, s.qs[0])), 'en')}° to q₁, not 90°.`,
    );
  }
  return bi(
    `Из a${n} вычитают ${k === 1 ? 'его тень' : 'его тени'} на уже построенные векторы: w${n} = a${n} − ${shadows} = ${v3(w)}. Красное — то, что вычли, бирюзовое — остаток. Остаток ${right ? 'стоит под прямым углом к' : 'не перпендикулярен'} ${s.qs.map((_, i) => `q${SUB[i]}`).join(t(bi(' и ', ' and ')))}${k === 2 ? ', поэтому вычитать пришлось обе тени' : ''}.`,
    `From a${n} ${k === 1 ? 'its shadow' : 'its shadows'} on the vectors already built ${k === 1 ? 'is' : 'are'} subtracted: w${n} = a${n} − ${shadows} = ${v3(w, 'en')}. Red is what was subtracted, teal is the rest. The rest ${right ? 'stands at a right angle to' : 'is not perpendicular to'} ${s.qs.map((_, i) => `q${SUB[i]}`).join(' and ')}${k === 2 ? ', which is why both shadows had to be subtracted' : ''}.`,
  );
}

export function gsRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<GsState>[] {
  const set = String(p.set) in SETS ? String(p.set) : 'easy';
  const a = SETS[set].a;
  const bad = broken.has('raw');
  const ids = ['start', 'q1', 'sub2', 'q2', 'sub3', 'q3'];
  return gramSchmidt(a, bad).map((s, i) => ({ id: ids[i], caption: caption(s, bad), state: { ...s, a, set, broken: bad, yaw: Number(p.yaw), pitch: Number(p.pitch) } }));
}

/** Dots along the legs of a right-angle mark at the origin between u and w. */
function corner(u: V3, w: V3): V3[] {
  const a = scale(0.35 / len(u), u), c = scale(0.35 / len(w), w);
  const pts: V3[] = [];
  for (let i = 0; i <= 5; i++) pts.push(add(a, scale(i / 5, c)));
  for (let i = 0; i <= 5; i++) pts.push(add(c, scale(i / 5, a)));
  return pts;
}

export const gsModel: PlaneModel<GsState> = {
  id: 'csmath.m15.gram-schmidt',
  block: 'csmath',
  title: bi('Выпрямление базиса', 'Straightening a basis'),
  summary: bi(
    'Серые стрелки a₁, a₂, a₃ — исходный базис. Модель строит из него новый базис q₁, q₂, q₃ из перпендикулярных векторов длины 1, по одному вектору за шаг. На шаге вычитания красным нарисована тень очередного вектора на уже построенные, а бирюзовым — остаток после вычитания; точки у начала координат отмечают прямой угол. Таблица в углу показывает скалярные произведения построенных векторов: ноль значит «перпендикулярны». Рисунок поворачивается перетаскиванием.',
    'The grey arrows a₁, a₂, a₃ are the original basis. The model builds from it a new basis q₁, q₂, q₃ of perpendicular vectors of length 1, one vector per step. On a subtraction step the shadow of the next vector on the ones already built is drawn red, and the rest after the subtraction teal; the dots at the origin mark the right angle. The table in the corner shows the dot products of the vectors built: zero means “perpendicular”. Drag the drawing to turn it.',
  ),
  concepts: ['csmath.gram-schmidt', 'csmath.orthonormal-basis'],
  knobs: [
    { id: 'set', label: bi('Исходные векторы', 'The original vectors'), kind: 'choice', default: 'easy', options: Object.entries(SETS).map(([id, v]) => ({ id, label: bi(v.ru, v.en) })) },
    { id: 'yaw', label: bi('Поворот рисунка, градусы', 'Turn of the drawing, degrees'), kind: 'range', default: 30, min: 0, max: 345, step: 15, group: bi('Вид', 'View') },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 20, min: 0, max: 90, step: 15, group: bi('Вид', 'View') },
  ],
  breaks: [{ id: 'raw', label: bi('Брать тень на исходный a₁ без деления на его длину: вычитать (a₁·a) a₁', 'Take the shadow on the original a₁ without dividing by its length: subtract (a₁·a) a₁') }],
  breakTitle: bi('Сломать формулу тени', 'Break the shadow formula'),
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  asks: [
    {
      id: 'right-angle',
      prompt: bi('Вы видели, как из a₂ вычли его тень на q₁, и остаток w₂ встал к q₁ под прямым углом. Когда так будет?', 'You saw the shadow of a₂ on q₁ subtracted from a₂, and the rest w₂ stood at a right angle to q₁. When does this happen?'),
      options: [
        { id: 'right', text: bi('При любых независимых a₁ и a₂', 'For any independent a₁ and a₂') },
        { id: 'same', text: bi('Только если a₁ и a₂ уже были почти перпендикулярны', 'Only if a₁ and a₂ were already nearly perpendicular') },
        { id: 'depends', text: bi('Только если a₂ короче a₁', 'Only if a₂ is shorter than a₁') },
      ],
      // Asked after the learner has seen the subtraction, when the next frame is about to show.
      trigger: (c, _p, broken) => c.kind === 'frame' && c.id === 'q2' && !broken?.has('raw'),
      resolve: (f) => {
        const s = f.find((x) => x.id === 'sub2')?.state;
        return s && s.w && Math.abs(angle(s.w, s.qs[0]) - 90) < 1e-6 ? 'right' : 'same';
      },
      why: bi('Тень — это составляющая a₂ вдоль q₁. Когда её вычитают, вдоль q₁ не остаётся ничего: q₁·w₂ = q₁·a₂ − (q₁·a₂)(q₁·q₁) = 0, потому что q₁·q₁ = 1. Длины и углы исходных векторов на это не влияют.', 'The shadow is the part of a₂ along q₁. Once it is subtracted, nothing is left along q₁: q₁·w₂ = q₁·a₂ − (q₁·a₂)(q₁·q₁) = 0, because q₁·q₁ = 1. The lengths and angles of the original vectors do not matter.'),
    },
    {
      id: 'raw-angle',
      prompt: bi('С поломкой из a₂ вычли (a₁·a₂) a₁, и остаток не встал перпендикулярно q₁. Почему?', 'With the break (a₁·a₂) a₁ was subtracted from a₂, and the rest did not stand perpendicular to q₁. Why?'),
      options: [
        { id: 'no', text: bi('Без деления на |a₁|² вычли не ту долю a₁, и часть a₂ вдоль q₁ осталась', 'Without dividing by |a₁|² the wrong share of a₁ was subtracted, and part of a₂ along q₁ remained') },
        { id: 'yes', text: bi('Векторы a₁ и a₂ слишком близки друг к другу', 'The vectors a₁ and a₂ are too close to each other') },
      ],
      trigger: (c, _p, broken) => c.kind === 'frame' && c.id === 'q2' && !!broken?.has('raw'),
      resolve: (f) => {
        const s = f.find((x) => x.id === 'sub2')?.state;
        return s && s.w && Math.abs(angle(s.w, s.qs[0]) - 90) < 1e-6 ? 'yes' : 'no';
      },
      why: bi('Формула тени (a·b / a·a) a делит на a·a. Без деления вычитается тень, умноженная на |a₁|², то есть слишком много или слишком мало, и составляющая вдоль q₁ остаётся. Это совпадает с правильной формулой только при |a₁| = 1.', 'The shadow formula (a·b / a·a) a divides by a·a. Without the division the subtracted shadow is multiplied by |a₁|², too much or too little, and a part along q₁ remains. This matches the right formula only when |a₁| = 1.'),
    },
  ],
  tasks: [
    { id: 'all', label: bi('Дойдите до последнего шага: таблица в углу должна стать зелёной.', 'Go to the last step: the table in the corner should turn green.'), check: { when: 'plane.values.built = 3 && plane.values.ortho = true' }, hint: bi('Нажимайте ▶ над рисунком или «Проиграть».', 'Press ▶ above the drawing or “Play”.') },
    { id: 'close', label: bi('Выберите почти параллельные векторы и дойдите до конца: базис всё равно получается прямым.', 'Choose the nearly parallel vectors and go to the end: the basis still comes out straight.'), check: { when: 'plane.values.isclose = true && plane.values.built = 3 && plane.values.ortho = true' }, hint: bi('Остатки получаются короткими, но после деления на длину они снова длины 1.', 'The rests come out short, but after dividing by their length they have length 1 again.') },
    { id: 'raw', label: bi('Включите поломку и найдите шаг, на котором остаток перестаёт быть перпендикулярным.', 'Turn on the break and find the step where the rest stops being perpendicular.'), check: { when: 'plane.values.broken = true && plane.values.subtract = true && plane.values.wperp = false' }, hint: bi('Это шаг вычитания у a₂. Сравните угол в подписи с 90°.', 'It is the subtraction step of a₂. Compare the angle in the caption with 90°.') },
  ],
  cards: {
    plane: { title: bi('Векторы в пространстве', 'Vectors in space'), what: bi('Серые — исходные векторы a, бирюзовые — построенные q и остаток, красные — вычитаемые тени, коричневый — вектор, с которым работают на этом шаге.', 'Grey are the original vectors a, teal are the vectors q built and the rest, red are the shadows being subtracted, brown is the vector worked on at this step.'), who: bi('Перетащите рисунок, чтобы повернуть его, и сверьте прямые углы с разных сторон.', 'Drag the drawing to turn it, and check the right angles from different sides.'), whoLabel: bi('Как смотреть', 'How to look') },
    table: { title: bi('Таблица скалярных произведений', 'The table of dot products'), what: bi('qᵢ·qⱼ для построенных векторов. На диагонали должны стоять единицы (длина 1), вне диагонали — нули (перпендикулярны).', 'qᵢ·qⱼ for the vectors built. The diagonal should hold ones (length 1), the rest zeros (perpendicular).'), who: bi('Зелёная — когда базис ортонормирован, красная — когда нет.', 'Green when the basis is orthonormal, red when it is not.'), whoLabel: bi('Цвет', 'Colour') },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('исходные векторы a₁, a₂, a₃', 'the original vectors a₁, a₂, a₃') },
    { cls: 'pl-fam-accent', text: bi('вектор, с которым работают на шаге', 'the vector worked on at the step') },
    { cls: 'pl-fam-error', text: bi('вычитаемые тени', 'the shadows subtracted') },
    { cls: 'pl-fam-model', text: bi('остаток и построенные q, отметки прямого угла', 'the rest and the vectors q built, right-angle marks') },
  ],
  autoplay: true,
  firstTouch: 'knob-set',
  firstTouchLabel: bi('Возьмите другие векторы', 'Take other vectors'),
  run: (p, broken) => gsRun(p, broken),
  size: (n) => (n ? { w: 360, h: 440 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    s.a.forEach((v, i) => { if (!(s.kind === 'subtract' && i === s.k)) items.push({ t: 'vector3', to: v, fam: 'muted', label: `a${SUB[i]}` }); });
    s.qs.forEach((q, i) => items.push({ t: 'vector3', to: q, fam: 'model', label: `q${SUB[i]}` }));
    if (s.kind === 'subtract' && s.w) {
      const ak = s.a[s.k];
      items.push({ t: 'vector3', to: ak, fam: 'accent', label: `a${SUB[s.k]}` });
      const shadowSum = s.shadows.reduce((acc, x) => add(acc, x), [0, 0, 0] as V3);
      s.shadows.forEach((x, i) => { if (len(x) > 1e-6) items.push({ t: 'vector3', to: x, fam: 'error', label: s.shadows.length > 1 ? t(bi(`тень на q${SUB[i]}`, `shadow on q${SUB[i]}`)) : t(bi('тень', 'shadow')) }); });
      items.push({ t: 'vector3', from: shadowSum, to: ak, fam: 'error' });
      items.push({ t: 'vector3', to: s.w, fam: 'model', label: `w${SUB[s.k]}` });
      if (!s.broken) s.qs.forEach((q) => items.push({ t: 'cloud3', pts: corner(q, s.w!), fam: 'model' }));
    } else if (s.kind === 'normalise' && s.k > 0 && !s.broken) {
      const q = s.qs[s.k];
      s.qs.slice(0, s.k).forEach((p) => items.push({ t: 'cloud3', pts: corner(p, q), fam: 'model' }));
    }
    const box = narrow ? { x: 0, y: 80, w: 360, h: 360 } : { x: 200, y: 0, w: 440, h: 440 };
    return { props: { d3: { yaw: s.yaw, pitch: s.pitch, radius: 2.6 }, items }, box };
  },
  extra: (f, v) => {
    const s = f.state;
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    const n = s.qs.length;
    const out: Obj[] = [];
    const x0 = 8, y0 = v.narrow ? 4 : 120, cw = v.narrow ? 54 : 56;
    out.push({ key: 't-title', kind: 'text', x: x0, y: y0, w: 190, h: 16, label: t(bi('qᵢ·qⱼ', 'qᵢ·qⱼ')), state: 'muted', props: { size: 'small' }, card: 'table' });
    if (!n) {
      out.push({ key: 't-empty', kind: 'text', x: x0, y: y0 + 20, w: 190, h: 16, label: t(bi('пока ничего не построено', 'nothing built yet')), state: 'muted', props: { size: 'small' }, card: 'table' });
      return out;
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const d = dot(s.qs[i], s.qs[j]);
        const good = Math.abs(d - (i === j ? 1 : 0)) < 1e-9;
        out.push({ key: `t${i}${j}`, kind: 'text', x: x0 + cw * j, y: y0 + 20 + 20 * i, w: cw - 4, h: 16, label: num(r2(d), lang), state: good ? 'ok' : 'err', props: { mono: true }, card: 'table' });
      }
    }
    return out;
  },
  values: (f) => {
    const s = f.state;
    const ortho = s.qs.every((q, i) => s.qs.every((p, j) => Math.abs(dot(q, p) - (i === j ? 1 : 0)) < 1e-9));
    const wperp = !s.w || s.qs.every((q) => Math.abs(dot(q, s.w!)) < 1e-9);
    return { built: s.qs.length, ortho, broken: s.broken, subtract: s.kind === 'subtract', wperp, isclose: s.set === 'close', step: s.kind };
  },
  describe: (f) => {
    const s = f.state;
    return bi(
      `Построено векторов: ${s.qs.length}${s.qs.length ? ' — ' + s.qs.map((q, i) => `q${SUB[i]} = ${v3(q)}`).join(', ') : ''}.${s.w ? ` Остаток w${SUB[s.k]} = ${v3(s.w)}.` : ''}`,
      `Vectors built: ${s.qs.length}${s.qs.length ? ': ' + s.qs.map((q, i) => `q${SUB[i]} = ${v3(q, 'en')}`).join(', ') : ''}.${s.w ? ` The rest w${SUB[s.k]} = ${v3(s.w, 'en')}.` : ''}`,
    );
  },
  delta: (_prev, next, c) => {
    if (c.kind === 'break') return c.on ? bi('Тень теперь берут на исходный a₁ без деления на его длину. Пройдите шаги заново и смотрите на угол в подписи и на таблицу.', 'The shadow is now taken on the original a₁ without dividing by its length. Go through the steps again and watch the angle in the caption and the table.') : bi('Формула тени снова правильная: (q·a) q с q длины 1.', 'The shadow formula is right again: (q·a) q with q of length 1.');
    if (c.kind === 'param' && c.id === 'set') return bi(`Взяты другие исходные векторы: ${SETS[next[0].state.set].ru}. Пройдите шаги с начала.`, `Other original vectors are taken: ${SETS[next[0].state.set].en}. Go through the steps from the start.`);
    return null;
  },
  done: bi('Пройдите все шаги на двух наборах векторов и убедитесь, что таблица в конце зелёная. Включите поломку и найдите шаг, где прямой угол пропадает.', 'Go through all the steps on two sets of vectors and make sure the table ends up green. Turn on the break and find the step where the right angle is lost.'),
};
