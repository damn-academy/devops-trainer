// csmath.m16.eigen-grid — «Векторы, которые не сворачивают» (lessons
// «Собственные векторы и собственные значения» and «Симметричные матрицы и
// спектральная теорема»). Sixteen arrows point in all directions; the model
// plays the map A on them in four frames, each arrow sliding from v to Av.
// Most arrows turn on the way; the arrows on the eigen directions stay on
// their dashed line and are drawn brown, and the corner shows λ for each.
// The button «Сделать A поворотом на 90°» gives a matrix with no eigen
// direction at all. In the symmetric mode c follows b, and the corner shows
// the angle between the two eigen directions, which stays 90°. The break
// takes the diagonal entries for eigenvalues and î, ĵ for eigenvectors.

import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Frame, Knob } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { apply, mat, num, type M2, type V2 } from '../m14/logic';
import { eig2, type Eig2 } from './logic';
import '../m00/plane-legend.css';

const N = 16;
const R0 = 1.2;
export const ARROWS: V2[] = Array.from({ length: N }, (_, k) => [R0 * Math.cos((2 * Math.PI * k) / N), R0 * Math.sin((2 * Math.PI * k) / N)]);
const TS = [0, 1 / 3, 2 / 3, 1];
const IDS = ['before', 't1', 't2', 'after'];
export const SYM_DEFAULT = { a: 2, b: 1, d: 2 };

export interface EigenState {
  m: M2;
  t: number;
  e: Eig2;
  sym: boolean;
  diag: boolean;
  /** The angle between the two eigen directions, degrees (NaN when there are fewer than two). */
  angle: number;
}

export const matrixOf = (p: Record<string, unknown>): M2 => {
  const sym = p.sym === 'sym';
  const b = Number(p.b);
  return [Number(p.a), b, sym ? b : Number(p.c), Number(p.d)];
};

const lam = (x: number, lang: 'ru' | 'en' = 'ru') => num(Math.round(x * 100) / 100, lang);
const angleOf = (e: Eig2) => {
  if (e.all) return 90;
  if (e.v.length < 2) return NaN;
  const c = Math.abs(e.v[0][0] * e.v[1][0] + e.v[0][1] * e.v[1][1]);
  return (Math.acos(Math.min(1, c)) * 180) / Math.PI;
};

function caption(i: number, m: M2, e: Eig2, sym: boolean, diag: boolean): Bi {
  if (i === 0) return bi(
    `Шестнадцать стрелок смотрят во все стороны. Сейчас на каждую подействует матрица A = ${mat(m)}, и стрелка v поедет в точку Av.`,
    `Sixteen arrows point in all directions. Now the matrix A = ${mat(m, 'en')} acts on each of them, and the arrow v slides to the point Av.`,
  );
  if (i < 3) return e.real
    ? bi('Стрелки едут к своим образам, и большинство по дороге поворачивается. Коричневые стрелки движутся вдоль своей пунктирной прямой и не сворачивают с неё.', 'The arrows slide to their images, and most of them turn on the way. The brown arrows move along their dashed line and do not leave it.')
    : bi('Стрелки едут к своим образам, и каждая по дороге поворачивается.', 'The arrows slide to their images, and every one of them turns on the way.');
  const br = diag ? bi(' Поломка красит î и ĵ красным, как будто они собственные, и подписывает диагональ как λ.', ' The break paints î and ĵ red as if they were eigenvectors and labels the diagonal as λ.') : bi('', '');
  if (!e.real) return bi(`Ни одна стрелка не осталась на своей прямой: у A = ${mat(m)} нет собственных направлений, и подсвечивать нечего.${br.ru}`, `No arrow stayed on its line: A = ${mat(m, 'en')} has no eigen directions, and there is nothing to highlight.${br.en}`);
  if (e.all) return bi(`Все стрелки остались на своих прямых и растянулись в ${lam(e.l[0])} раза: A = ${lam(e.l[0])}·I, и любой вектор собственный.${br.ru}`, `All the arrows stayed on their lines and stretched ${lam(e.l[0], 'en')} times: A = ${lam(e.l[0], 'en')}·I, and every vector is an eigenvector.${br.en}`);
  const flip = (x: number, lang: 'ru' | 'en') => (x < 0 ? (lang === 'ru' ? ', то есть перевернулась' : ', that is, it flipped') : Math.abs(x) < 1e-9 ? (lang === 'ru' ? ', то есть сжалась в точку' : ', that is, it shrank to a point') : '');
  if (e.v.length === 1) return bi(`Почти все стрелки повернулись. На своей прямой осталась только одна пара коричневых стрелок, и она растянулась в λ = ${lam(e.l[0])} раза: собственное направление у этой матрицы одно.${br.ru}`, `Almost all the arrows turned. Only one pair of brown arrows stayed on its line, stretched by λ = ${lam(e.l[0], 'en')}: this matrix has one eigen direction.${br.en}`);
  const symRu = sym ? ` Угол между собственными направлениями ${lam(angleOf(e))}°.` : '';
  const symEn = sym ? ` The angle between the eigen directions is ${lam(angleOf(e), 'en')}°.` : '';
  return bi(
    `Почти все стрелки повернулись, а коричневые остались на своих прямых и только растянулись: вдоль v₁ в λ₁ = ${lam(e.l[0])} раза${flip(e.l[0], 'ru')}, вдоль v₂ в λ₂ = ${lam(e.l[1])} раза${flip(e.l[1], 'ru')}. Это собственные векторы A.${symRu}${br.ru}`,
    `Almost all the arrows turned, while the brown ones stayed on their lines and only stretched: along v₁ by λ₁ = ${lam(e.l[0], 'en')}${flip(e.l[0], 'en')}, along v₂ by λ₂ = ${lam(e.l[1], 'en')}${flip(e.l[1], 'en')}. These are the eigenvectors of A.${symEn}${br.en}`,
  );
}

export function eigenRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<EigenState>[] {
  const m = matrixOf(p);
  const e = eig2(m);
  const sym = p.sym === 'sym';
  const diag = broken.has('diag');
  return TS.map((t, i) => ({ id: IDS[i], caption: caption(i, m, e, sym, diag), state: { m, t, e, sym, diag, angle: angleOf(e) } }));
}

const lerp = (v: V2, w: V2, t: number): V2 => [v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t];
const range = (id: string, ru: string, en: string, d: number) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -3, max: 3, step: 0.5, group: bi('Матрица A = [a b; c d]', 'The matrix A = [a b; c d]') });
const isDefault = (p: Record<string, unknown>) => (p.sym === 'sym' ? Number(p.a) === SYM_DEFAULT.a && Number(p.b) === SYM_DEFAULT.b && Number(p.d) === SYM_DEFAULT.d : Number(p.a) === 3 && Number(p.b) === 1 && Number(p.c) === 0 && Number(p.d) === 2);

export const eigenModel: PlaneModel<EigenState> = {
  id: 'csmath.m16.eigen-grid',
  block: 'csmath',
  title: bi('Векторы, которые не сворачивают', 'Vectors that do not turn'),
  summary: bi(
    'Шестнадцать стрелок смотрят во все стороны, и матрица A переводит каждую стрелку v в Av. Модель проигрывает это движение за четыре кадра: серые стрелки — где стрелки были, бирюзовые — где они сейчас. Большинство стрелок по дороге поворачивается, а стрелки на собственных направлениях остаются на своей пунктирной прямой и только растягиваются; модель красит их коричневым и подписывает, во сколько раз они растянулись.',
    'Sixteen arrows point in all directions, and the matrix A takes each arrow v to Av. The model plays this motion in four frames: grey arrows show where the arrows were, teal ones where they are now. Most arrows turn on the way, while the arrows on the eigen directions stay on their dashed line and only stretch; the model paints them brown and writes how many times they stretched.',
  ),
  concepts: ['csmath.eigenvector', 'csmath.eigenvalue'],
  knobs: ([
    range('a', 'a: куда попадёт î по x', 'a: where î lands in x', 3),
    range('c', 'c: куда попадёт î по y', 'c: where î lands in y', 0),
    range('b', 'b: куда попадёт ĵ по x', 'b: where ĵ lands in x', 1),
    range('d', 'd: куда попадёт ĵ по y', 'd: where ĵ lands in y', 2),
    {
      id: 'sym', label: bi('Какая матрица', 'Which matrix'), kind: 'choice' as const, default: 'free', group: bi('Режим', 'Mode'),
      options: [
        { id: 'free', label: bi('любая', 'any') },
        { id: 'sym', label: bi('симметричная: c всегда равно b', 'symmetric: c always equals b') },
      ],
    },
  ] as Knob[]).map((k) => (k.id === 'c' ? { ...k, when: (p: Record<string, unknown>) => p.sym !== 'sym' } : k)),
  actions: [
    { id: 'rot', label: bi('Сделать A поворотом на 90°', 'Make A a turn by 90°'), apply: (p) => ({ ...p, sym: 'free', a: 0, b: -1, c: 1, d: 0 }) },
  ],
  breaks: [{ id: 'diag', label: bi('Брать собственные значения с диагонали, а собственными векторами считать î и ĵ', 'Take the eigenvalues from the diagonal and î, ĵ for the eigenvectors') }],
  breakTitle: bi('Сломать поиск собственных векторов', 'Break the search for eigenvectors'),
  cards: {
    eig: { title: bi('Собственное направление', 'An eigen direction'), what: bi('Прямая через начало координат, которую A переводит в себя: стрелка на ней только растягивается в λ раз или переворачивается при отрицательном λ.', 'A line through the origin that A maps to itself: an arrow on it only stretches by λ, or flips when λ is negative.'), who: bi('Меняйте элементы матрицы ручками a, b, c, d.', 'Change the entries of the matrix with the knobs a, b, c, d.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('стрелки до преобразования', 'the arrows before the map') },
    { cls: 'pl-fam-model', text: bi('стрелки сейчас, на пути к Av', 'the arrows now, on their way to Av') },
    { cls: 'pl-fam-accent', text: bi('собственные направления и стрелки на них', 'the eigen directions and the arrows on them') },
    { cls: 'pl-fam-error', text: bi('с поломкой: î и ĵ, принятые за собственные', 'with the break: î and ĵ taken for eigenvectors') },
  ],
  asks: [
    {
      id: 'which',
      prompt: bi('Вы уже меняли матрицу и видели, какие стрелки модель красит коричневым. Вы меняете её снова. По какому признаку модель выбирает коричневые стрелки?', 'You have already changed the matrix and seen which arrows the model paints brown. You change it again. By what sign does the model choose the brown arrows?'),
      options: [
        { id: 'line', text: bi('Стрелка после преобразования лежит на той же прямой, что и до него', 'After the map the arrow lies on the same line as before it') },
        { id: 'length', text: bi('Стрелка после преобразования сохранила свою длину', 'After the map the arrow has kept its length') },
        { id: 'axis', text: bi('Стрелка лежит на одной из осей координат', 'The arrow lies on one of the coordinate axes') },
      ],
      trigger: (c, p) => c.kind === 'param' && ['a', 'b', 'c', 'd'].includes(c.id) && p.sym !== 'sym' && !isDefault(p),
      resolve: (f) => {
        const s = f[f.length - 1].state;
        if (!s.e.real) return 'line';
        const v = s.e.v[0], w = apply(s.m, v);
        return Math.abs(v[0] * w[1] - v[1] * w[0]) < 1e-9 ? 'line' : 'length';
      },
      why: bi('Собственный вектор матрица только растягивает: Av = λv. Поэтому образ лежит на той же прямой через начало координат, а длина меняется в |λ| раз. Оси тут ни при чём: при A = [3 1; 0 2] второе собственное направление идёт по диагонали (1; −1).', 'The matrix only stretches an eigenvector: Av = λv. So the image lies on the same line through the origin, and the length changes by |λ|. The axes have nothing to do with it: for A = [3 1; 0 2] the second eigen direction runs along the diagonal (1, −1).'),
    },
    {
      id: 'rotate',
      prompt: bi('Вы уже видели, что модель красит коричневым стрелки, которые остаются на своей прямой. Сейчас A станет поворотом на 90°. Сколько стрелок окажется коричневыми?', 'You have already seen that the model paints brown the arrows that stay on their line. Now A becomes a turn by 90°. How many arrows will be brown?'),
      options: [
        { id: 'none', text: bi('Ни одной: поворот уводит с прямой каждую стрелку', 'None: the turn moves every arrow off its line') },
        { id: 'two', text: bi('Две: стрелки на осях x и y', 'Two: the arrows on the x and y axes') },
        { id: 'all', text: bi('Все: при повороте длины не меняются', 'All of them: a turn keeps the lengths') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'rot',
      resolve: (f) => { const s = f[f.length - 1].state; return !s.e.real ? 'none' : s.e.all ? 'all' : 'two'; },
      why: bi('Поворот на 90° уводит каждую ненулевую стрелку на перпендикулярную прямую, поэтому собственных направлений нет. Алгебра говорит то же: det(A − λI) = λ² + 1, а у этого многочлена нет вещественных корней.', 'A turn by 90° moves every nonzero arrow onto the perpendicular line, so there are no eigen directions. Algebra says the same: det(A − λI) = λ² + 1, and this polynomial has no real roots.'),
    },
    {
      id: 'sym-angle',
      prompt: bi('Вы уже меняли симметричную матрицу и видели угол между её собственными направлениями. Вы меняете её снова. Каким будет этот угол?', 'You have already changed the symmetric matrix and seen the angle between its eigen directions. You change it again. What will this angle be?'),
      options: [
        { id: 'right', text: bi('Снова 90°: у симметричной матрицы собственные направления перпендикулярны', 'Again 90°: a symmetric matrix has perpendicular eigen directions') },
        { id: 'varies', text: bi('Другим: угол зависит от элементов матрицы', 'Different: the angle depends on the entries of the matrix') },
        { id: 'merge', text: bi('Направления сольются в одно', 'The directions will merge into one') },
      ],
      trigger: (c, p) => c.kind === 'param' && ['a', 'b', 'd'].includes(c.id) && p.sym === 'sym' && !isDefault(p),
      resolve: (f) => { const s = f[f.length - 1].state; return s.e.all || Math.abs(s.angle - 90) < 1e-6 ? 'right' : s.e.v.length < 2 ? 'merge' : 'varies'; },
      why: bi('Это спектральная теорема для матрицы 2 × 2: у симметричной матрицы собственные значения вещественные, а собственные векторы с разными значениями перпендикулярны. Доказательство в уроке опирается на равенство (Au)·v = u·(Av).', 'This is the spectral theorem for a 2 × 2 matrix: a symmetric matrix has real eigenvalues, and eigenvectors with different values are perpendicular. The proof in the lesson rests on the identity (Au)·v = u·(Av).'),
    },
  ],
  tasks: [
    { id: 'none', label: bi('Подберите матрицу без собственных направлений, не нажимая кнопку поворота: ни одна стрелка не должна остаться на своей прямой.', 'Find a matrix with no eigen directions without pressing the turn button: no arrow may stay on its line.'), check: { when: 'plane.values.real = false && plane.values.isrot = false' }, hint: bi('Нужен поворот с растяжением, например a = d = 1, b = −2, c = 1: тогда (a − d)² + 4bc < 0.', 'You need a turn with a stretch, for example a = d = 1, b = −2, c = 1: then (a − d)² + 4bc < 0.') },
    { id: 'flip', label: bi('Подберите матрицу, у которой одно из собственных значений отрицательное: стрелка на этом направлении перевернётся.', 'Find a matrix with a negative eigenvalue: the arrow on that direction flips.'), check: { when: 'plane.values.real = true && plane.values.l2 < 0' }, hint: bi('Сделайте d отрицательным при b = c = 0: ĵ перевернётся.', 'Make d negative with b = c = 0: ĵ flips.') },
  ],
  autoplay: true,
  firstTouch: 'knob-b',
  firstTouchLabel: bi('Измените b и следите за коричневыми стрелками', 'Change b and watch the brown arrows'),
  run: (p, broken) => eigenRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const lg = lang();
    const items: PlaneItem[] = [];
    const last = s.t === 1;
    for (const v of ARROWS) {
      if (last || s.t > 0) items.push({ t: 'vector', to: v, fam: 'muted' });
      items.push({ t: 'vector', to: lerp(v, apply(s.m, v), s.t), fam: 'model' });
    }
    if (s.e.real && !s.e.all) {
      s.e.v.forEach((v, i) => {
        items.push({ t: 'line', a: [-6 * v[0], -6 * v[1]], b: [6 * v[0], 6 * v[1]], fam: 'accent', dash: true });
        for (const sg of [1, -1]) {
          const v0: V2 = [sg * R0 * v[0], sg * R0 * v[1]];
          const w = lerp(v0, apply(s.m, v0), s.t);
          items.push({ t: 'vector', to: w, fam: 'accent', label: sg === 1 ? `v${i === 0 ? '₁' : '₂'}` : undefined });
        }
      });
    }
    if (s.diag) {
      for (const [v, k] of [[[R0, 0], 'î'], [[0, R0], 'ĵ']] as [V2, string][]) {
        items.push({ t: 'line', a: [-6 * Math.sign(v[0]), -6 * Math.sign(v[1])], b: [6 * Math.sign(v[0]), 6 * Math.sign(v[1])], fam: 'error', dash: true });
        items.push({ t: 'vector', to: lerp(v, apply(s.m, v), s.t), fam: 'error', label: k });
      }
    }
    const lx = narrow ? -4.7 : -6.3, ly = narrow ? 4.5 : 4.0;
    items.push({ t: 'label', at: [lx, ly], text: `A = ${mat(s.m, lg)}`, fam: 'accent' });
    const lt = s.diag
      ? `λ? ${lam(s.m[0], lg)}, ${lam(s.m[3], lg)}`
      : !s.e.real ? t(bi('вещественных λ нет', 'no real λ')) : s.e.all ? `λ = ${lam(s.e.l[0], lg)}` : s.e.v.length === 1 ? `λ = ${lam(s.e.l[0], lg)}` : `λ₁ = ${lam(s.e.l[0], lg)}, λ₂ = ${lam(s.e.l[1], lg)}`;
    items.push({ t: 'label', at: [lx, ly - 0.6], text: lt, fam: s.diag ? 'error' : 'accent' });
    if (s.sym && !Number.isNaN(s.angle)) items.push({ t: 'label', at: [lx, ly - 1.2], text: `∠(v₁, v₂) = ${lam(s.angle, lg)}°`, fam: 'accent' });
    // The wide drawing keeps one scale on both axes: 13.1 by 9 units for 640 by 440 pixels.
    return { props: { x: narrow ? [-5, 5] : [-6.55, 6.55], y: narrow ? [-5, 5] : [-4.5, 4.5], grid: 1, items } };
  },
  values: (f) => {
    const s = f.state;
    return {
      real: s.e.real, all: s.e.all, dirs: s.e.all ? 2 : s.e.v.length,
      l1: s.e.real ? s.e.l[0] : 0, l2: s.e.real ? s.e.l[1] : 0,
      angle: Number.isNaN(s.angle) ? -1 : s.angle, sym: s.sym,
      isrot: s.m[0] === 0 && s.m[1] === -1 && s.m[2] === 1 && s.m[3] === 0,
      diagok: s.m[1] === 0 && s.m[2] === 0,
    };
  },
  describe: (f) => {
    const s = f.state;
    const ev = !s.e.real
      ? bi('Вещественных собственных значений нет.', 'There are no real eigenvalues.')
      : s.e.all ? bi(`Любой вектор собственный, λ = ${lam(s.e.l[0])}.`, `Every vector is an eigenvector, λ = ${lam(s.e.l[0], 'en')}.`)
        : s.e.v.length === 1 ? bi(`Одно собственное направление, λ = ${lam(s.e.l[0])}.`, `One eigen direction, λ = ${lam(s.e.l[0], 'en')}.`)
          : bi(`Собственные значения ${lam(s.e.l[0])} и ${lam(s.e.l[1])}, угол между направлениями ${lam(s.angle)}°.`, `The eigenvalues are ${lam(s.e.l[0], 'en')} and ${lam(s.e.l[1], 'en')}, the angle between the directions is ${lam(s.angle, 'en')}°.`);
    return bi(`Матрица A = ${mat(s.m)}. ${ev.ru}`, `The matrix A = ${mat(s.m, 'en')}. ${ev.en}`);
  },
  delta: (_prev, next, c) => {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'break') return s.diag
      ? bi(`Поломка считает собственными î и ĵ. Посмотрите на красные стрелки: ${s.m[1] === 0 && s.m[2] === 0 ? 'у диагональной матрицы они и правда остаются на осях' : 'хотя бы одна из них уходит со своей оси, значит, это не собственный вектор'}.`, `The break takes î and ĵ for eigenvectors. Look at the red arrows: ${s.m[1] === 0 && s.m[2] === 0 ? 'for a diagonal matrix they do stay on the axes' : 'at least one of them leaves its axis, so it is not an eigenvector'}.`)
      : bi('Поломка выключена: собственные направления снова ищутся по-настоящему.', 'The break is off: the eigen directions are found properly again.');
    if (c.kind === 'action') return bi('A стала поворотом на 90°. Проиграйте кадры: каждая стрелка уходит на перпендикулярную прямую.', 'A has become a turn by 90°. Play the frames: every arrow moves to the perpendicular line.');
    if (c.kind === 'param' && c.id === 'sym') return s.sym ? bi('Теперь c всегда равно b, и матрица симметрична. В углу появился угол между собственными направлениями.', 'Now c always equals b, and the matrix is symmetric. The corner now shows the angle between the eigen directions.') : bi('Теперь c задаётся отдельно, и матрица может быть любой.', 'Now c is set separately, and the matrix can be any.');
    if (c.kind !== 'param') return null;
    return bi(`A = ${mat(s.m)}. ${!s.e.real ? 'Собственных направлений нет: каждая стрелка поворачивается.' : s.e.all ? 'Все стрелки остаются на своих прямых.' : s.e.v.length === 1 ? 'Собственное направление осталось одно.' : `Собственные значения стали ${lam(s.e.l[0])} и ${lam(s.e.l[1])}, коричневые стрелки переехали на новые прямые.`}`, `A = ${mat(s.m, 'en')}. ${!s.e.real ? 'There are no eigen directions: every arrow turns.' : s.e.all ? 'All the arrows stay on their lines.' : s.e.v.length === 1 ? 'Only one eigen direction is left.' : `The eigenvalues are now ${lam(s.e.l[0], 'en')} and ${lam(s.e.l[1], 'en')}, and the brown arrows moved to new lines.`}`);
  },
  done: bi('Найдите матрицу с одним собственным направлением, например сдвиг a = d = 1, b = 1, c = 0: у неё λ = 1 дважды, а собственная прямая одна.', 'Find a matrix with one eigen direction, for example the shear a = d = 1, b = 1, c = 0: it has λ = 1 twice and only one eigen line.'),
};
