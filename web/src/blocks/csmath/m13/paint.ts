// csmath.m13.paint — «Краски из двух векторов» (lesson 13.2), and its 3D
// twin csmath.m13.paint3. Two vectors are two «paints»; a mix a·u + b·v is
// a point. The coefficients a and b reach one mix, and the button «Набрызгать
// ещё» throws sixty random mixes at once, so the trace of every mix the two
// vectors can reach shows up: a line when u and v lie on one line, the whole
// plane otherwise. The break «Второй вектор обнулился» makes v zero. In 3D a
// third vector w either leaves the plane of u and v or stays in it, and the
// lamp «независимы» answers at once.

import { bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { V3 } from '../../../engine/scene/plane-math';
import { combo, rank, sprayCoefs, vec, type Vec } from './logic';
import '../m00/plane-legend.css';

export const SPRAY = 60;

export interface PaintState {
  u: Vec;
  v: Vec;
  a: number;
  b: number;
  w: Vec;
  sprays: number;
  cloud: Vec[];
  rank: number;
  zeroV: boolean;
}

export function paintRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<PaintState>[] {
  const u: Vec = [Number(p.ux), Number(p.uy)];
  const zeroV = broken.has('zero-v');
  const v: Vec = zeroV ? [0, 0] : [Number(p.vx), Number(p.vy)];
  const a = Number(p.a), b = Number(p.b);
  const sprays = Number(p.spray) || 0;
  const cloud = sprayCoefs(SPRAY * sprays).map(([x, y]) => combo(x, u, y, v));
  return [{ id: 'now', caption: sprays > 0
    ? bi(`Векторы u и v — две краски, и модель только что набрызгала ${SPRAY * sprays} случайных смесей a·u + b·v: бирюзовые точки показывают, какую часть плоскости закрывают эти две краски. Сотрите краску, поставьте u и v иначе и брызните снова.`, `The vectors u and v are two paints, and the model has just sprayed ${SPRAY * sprays} random mixes a·u + b·v: the teal dots show which part of the plane these two paints cover. Wipe the paint, place u and v differently and spray again.`)
    : bi('Краска стёрта. Каждая точка вида a·u + b·v — смесь двух красок u и v. Нажмите «Набрызгать ещё 60 смесей» и смотрите, какую часть плоскости закроют бирюзовые точки.', 'The paint is wiped. Every point of the form a·u + b·v is a mix of the two paints u and v. Press “Spray 60 more mixes” and watch which part of the plane the teal dots cover.'), state: { u, v, a, b, w: combo(a, u, b, v), sprays, cloud, rank: rank([u, v]), zeroV } }];
}

const range = (id: string, ru: string, en: string, d: number, group: [string, string]) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -4, max: 4, step: 1, group: bi(group[0], group[1]) });
const coef = (id: string, ru: string, en: string, d: number) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -3, max: 3, step: 0.5, group: bi('Сколько взять каждой краски', 'How much of each paint') });

const shape = (r: number) => (r === 2 ? bi('всю плоскость', 'the whole plane') : r === 1 ? bi('одну прямую', 'one line') : bi('одну точку, начало координат', 'one point, the origin'));

export const paintModel: PlaneModel<PaintState> = {
  id: 'csmath.m13.paint',
  block: 'csmath',
  title: bi('Краски из двух векторов', 'Paints from two vectors'),
  summary: bi(
    'Векторы u и v — две краски, а смесь a·u + b·v — точка плоскости. Коричневая ломаная показывает, как смесь собирается: a раз пройти по u, потом b раз по v. Кнопка «Набрызгать ещё 60 смесей» ставит бирюзовые точки в шестьдесят случайных смесей с коэффициентами от −3 до 3, и по ним видно, какую часть плоскости могут закрасить эти две краски. Подпись в углу говорит, независимы ли векторы.',
    'The vectors u and v are two paints, and a mix a·u + b·v is a point of the plane. The brown path shows how the mix is made: go a times along u, then b times along v. The button Spray 60 more mixes puts teal dots at sixty random mixes with coefficients from −3 to 3, and they show which part of the plane these two paints can cover. The label in the corner says whether the vectors are independent.',
  ),
  concepts: ['csmath.linear-combination', 'csmath.span', 'csmath.linear-independence'],
  knobs: [
    range('ux', 'Конец u: x', 'Tip of u: x', 2, ['Краска u', 'Paint u']),
    range('uy', 'Конец u: y', 'Tip of u: y', 1, ['Краска u', 'Paint u']),
    range('vx', 'Конец v: x', 'Tip of v: x', 1, ['Краска v', 'Paint v']),
    range('vy', 'Конец v: y', 'Tip of v: y', 2, ['Краска v', 'Paint v']),
    coef('a', 'Коэффициент a при u', 'Coefficient a of u', 1),
    coef('b', 'Коэффициент b при v', 'Coefficient b of v', 1),
    { id: 'spray', label: bi('Сколько раз брызнули', 'How many sprays'), kind: 'range', default: 1, min: 0, max: 10, step: 1, hidden: true },
  ],
  actions: [
    { id: 'spray', label: bi('Набрызгать ещё 60 смесей', 'Spray 60 more mixes'), apply: (p) => ({ ...p, spray: Math.min(10, Number(p.spray) + 1) }) },
    { id: 'clear', label: bi('Стереть краску', 'Wipe the paint'), apply: (p) => ({ ...p, spray: 0 }), when: (p) => Number(p.spray) > 0 },
  ],
  breaks: [{ id: 'zero-v', label: bi('Вторая краска кончилась: вектор v стал нулевым', 'The second paint ran out: the vector v became zero') }],
  breakTitle: bi('Сломать краски', 'Break the paints'),
  cards: {
    u: { title: bi('Краска u', 'Paint u'), what: bi('Первый вектор. Смесь берёт его a раз: при отрицательном a — в обратную сторону.', 'The first vector. The mix takes it a times; with a negative a, in the opposite direction.'), who: bi('Тяните конец стрелки или меняйте ручки «Конец u».', 'Drag the tip of the arrow or change the knobs Tip of u.'), whoLabel: bi('Как изменить', 'How to change it') },
    v: { title: bi('Краска v', 'Paint v'), what: bi('Второй вектор. Если он лежит на одной прямой с u, он не добавляет новых направлений, и все смеси остаются на этой прямой.', 'The second vector. If it lies on one line with u, it adds no new direction, and all the mixes stay on that line.'), who: bi('Тяните конец стрелки или меняйте ручки «Конец v».', 'Drag the tip of the arrow or change the knobs Tip of v.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('векторы u и v, концы которых можно тянуть', 'the vectors u and v whose tips you can drag') },
    { cls: 'pl-fam-data', text: bi('путь к смеси a·u + b·v и её точка', 'the path to the mix a·u + b·v and its point') },
    { cls: 'pl-fam-model', text: bi('набрызганные случайные смеси', 'the random mixes sprayed so far') },
  ],
  asks: [
    {
      id: 'what-fills',
      prompt: bi('Вы видели, куда легли первые смеси. Краска стёрта, и вы снова набрызгаете 60 смесей a·u + b·v тех векторов u и v, что стоят на экране сейчас. Какую фигуру начнут заполнять точки?', 'You saw where the first mixes landed. The paint is wiped, and you spray 60 mixes a·u + b·v again for the vectors u and v now on screen. What shape will the dots begin to fill?'),
      options: [
        { id: 'plane', text: bi('Всю плоскость вокруг начала координат', 'The whole plane around the origin') },
        { id: 'line', text: bi('Одну прямую через начало координат', 'One line through the origin') },
        { id: 'point', text: bi('Одну точку, начало координат', 'One point, the origin') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'spray' && Number(p.spray) === 0,
      resolve: (f) => (f[f.length - 1].state.rank === 2 ? 'plane' : f[f.length - 1].state.rank === 1 ? 'line' : 'point'),
      why: bi('Если u и v смотрят в разные стороны, любую точку плоскости можно собрать: часть пути по u, часть по v. Если они лежат на одной прямой, каждая смесь — растянутый u, и точки не сходят с прямой. А нулевые векторы дают только начало координат.', 'If u and v point in different directions, any point of the plane can be assembled: part of the way along u, part along v. If they lie on one line, every mix is a stretched u, and the dots never leave the line. Zero vectors give only the origin.'),
    },
  ],
  tasks: [
    { id: 'reach', label: bi('Подберите a и b так, чтобы смесь a·u + b·v попала в точку (4; 5).', 'Choose a and b so that the mix a·u + b·v lands at the point (4; 5).'), check: { when: 'plane.values.wx = 4 && plane.values.wy = 5' }, hint: bi('При u = (2; 1) и v = (1; 2) нужно 2a + b = 4 и a + 2b = 5.', 'With u = (2; 1) and v = (1; 2) you need 2a + b = 4 and a + 2b = 5.') },
    { id: 'line', label: bi('Поставьте ненулевые u и v на одну прямую и набрызгайте краску.', 'Put nonzero u and v on one line and spray the paint.'), check: { when: 'plane.values.rank = 1 && plane.values.sprays > 0 && plane.values.ulen > 0 && plane.values.vlen > 0' }, hint: bi('Например, u = (1; 2) и v = (2; 4).', 'For example, u = (1; 2) and v = (2; 4).') },
  ],
  firstTouch: 'act-clear',
  run: (p, broken) => paintRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 440, h: 440 }),
  plane: (f) => {
    const s = f.state;
    const au = combo(s.a, s.u, 0, s.u) as [number, number];
    const items: PlaneItem[] = [
      { t: 'cloud', pts: s.cloud as [number, number][], fam: 'model', r: 2.2 },
      { t: 'vector', to: s.u as [number, number], fam: 'accent' },
      { t: 'vector', to: s.v as [number, number], fam: 'accent' },
      { t: 'segment', a: [0, 0], b: au, fam: 'data', dash: true },
      { t: 'segment', a: au, b: s.w as [number, number], fam: 'data', dash: true },
      { t: 'point', at: s.w as [number, number], fam: 'data', label: `a·u + b·v ${vec(s.w, 'en')}` },
      { t: 'label', at: [-7.6, -7.3], text: s.rank === 2 ? 'u, v: independent ✓' : 'u, v: dependent ✗', fam: s.rank === 2 ? 'model' : 'error' },
    ];
    return { props: { x: [-8, 8], y: [-8, 8], grid: 1, numbers: false, items } };
  },
  points: (f, p) => [
    { key: 'u', label: 'u', at: f.state.u as [number, number], kx: 'ux', ky: 'uy', card: 'u', coords: true, within: { x: [-4, 4], y: [-4, 4] } },
    ...(f.state.zeroV ? [] : [{ key: 'v', label: 'v', at: [Number(p.vx), Number(p.vy)] as [number, number], kx: 'vx', ky: 'vy', card: 'v', coords: true, within: { x: [-4, 4] as [number, number], y: [-4, 4] as [number, number] } }]),
  ],
  values: (f) => ({ wx: f.state.w[0], wy: f.state.w[1], rank: f.state.rank, sprays: f.state.sprays, ulen: Math.hypot(f.state.u[0], f.state.u[1]), vlen: Math.hypot(f.state.v[0], f.state.v[1]), independent: f.state.rank === 2 }),
  describe: (f) => {
    const s = f.state;
    const sh = shape(s.rank);
    return bi(
      `u = ${vec(s.u, 'ru')}, v = ${vec(s.v, 'ru')}; векторы ${s.rank === 2 ? 'независимы' : 'зависимы'}, и все их смеси заполняют ${sh.ru}. Смесь ${String(s.a).replace('.', ',')}·u + ${String(s.b).replace('.', ',')}·v = ${vec(s.w, 'ru')}. Набрызгано смесей: ${s.cloud.length}.`,
      `u = ${vec(s.u, 'en')}, v = ${vec(s.v, 'en')}; the vectors are ${s.rank === 2 ? 'independent' : 'dependent'}, and all their mixes fill ${sh.en}. The mix ${s.a}·u + ${s.b}·v = ${vec(s.w, 'en')}. Mixes sprayed: ${s.cloud.length}.`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.zeroV ? bi('Вектор v стал нулевым: сколько его ни бери, смесь не сдвинется. Теперь все смеси — растянутый u, и краска ложится на одну прямую, а векторы стали зависимы, потому что 0 = 0·u.', 'The vector v became zero: however much of it you take, the mix does not move. Now every mix is a stretched u, the paint falls on one line, and the vectors became dependent, because 0 = 0·u.') : bi('Вектор v снова ненулевой.', 'The vector v is nonzero again.');
    if (c.kind === 'action') return c.id === 'spray' ? bi(`Набрызгано ещё 60 смесей, всего ${b.cloud.length}. Они заполняют ${shape(b.rank).ru}.`, `Sixty more mixes are sprayed, ${b.cloud.length} in all. They fill ${shape(b.rank).en}.`) : bi('Краска стёрта.', 'The paint is wiped.');
    if (c.kind !== 'param') return null;
    if (a.rank !== b.rank) return bi(`Векторы стали ${b.rank === 2 ? 'независимыми: теперь их смеси заполняют всю плоскость' : 'зависимыми: теперь все смеси лежат на одной прямой'}.`, `The vectors became ${b.rank === 2 ? 'independent: now their mixes fill the whole plane' : 'dependent: now all the mixes lie on one line'}.`);
    return bi(`Смесь a·u + b·v теперь в точке ${vec(b.w, 'ru')}.`, `The mix a·u + b·v is now at ${vec(b.w, 'en')}.`);
  },
  done: bi('Поставьте u и v на одну прямую и набрызгайте краску, потом разведите их в разные стороны и брызните снова: прямая превращается в плоскость.', 'Put u and v on one line and spray the paint, then point them in different directions and spray again: the line turns into the plane.'),
};

// ── 3D ──

export interface Paint3State {
  u: V3;
  v: V3;
  w: V3;
  yaw: number;
  pitch: number;
  third: string;
  rank: number;
  cloud: V3[];
}

const U3: V3 = [2, 0, 0.5];
const V3_: V3 = [0, 2, 0.5];
const THIRD: Record<string, V3> = { in: [1, 1, 0.5], out: [0, 0, 2], line: [1, 0, 0.25] };

export function paint3Run(p: Record<string, unknown>): Frame<Paint3State>[] {
  const third = String(p.third);
  const w = THIRD[third] ?? THIRD.in;
  const withW = !!p.withw;
  const n = (Number(p.spray) || 0) * SPRAY;
  const coefs = sprayCoefs(n, -1, 1);
  const extra = sprayCoefs(n + 7, -1, 1).slice(7).map(([x]) => x);
  const cloud = coefs.map(([a, b], i) => {
    const c = withW ? extra[i] : 0;
    return [a * U3[0] + b * V3_[0] + c * w[0], a * U3[1] + b * V3_[1] + c * w[1], a * U3[2] + b * V3_[2] + c * w[2]] as V3;
  });
  return [{ id: 'now', caption: !Number(p.spray)
    ? bi('Краска стёрта. Нажмите «Набрызгать ещё 60 смесей» и смотрите, заполнят точки плоскость или всё пространство.', 'The paint is wiped. Press “Spray 60 more mixes” and watch whether the dots fill a plane or the whole of space.')
    : rank([U3, V3_, w]) === 3 && p.withw !== false
    ? bi('Вектор w выходит из плоскости u и v, и смеси трёх векторов больше не помещаются в плоскость: набрызгайте ещё и посмотрите, как точки занимают пространство. Верните w в плоскость, и модель спросит, независимы ли тогда три вектора.', 'The vector w leaves the plane of u and v, and the mixes of the three vectors no longer fit in the plane: spray more and watch the dots fill space. Put w back into the plane, and the model will ask whether the three vectors are then independent.')
    : bi('Модель набрызгала случайные смеси трёх векторов u, v и w, и сейчас все точки лежат в одной плоскости. Ручка «Где третий вектор w» выводит w из плоскости; выведите его, набрызгайте ещё и смотрите, останутся точки в плоскости или займут всё пространство. Рисунок поворачивается перетаскиванием.', 'The model has sprayed random mixes of the three vectors u, v and w, and now all the dots lie in one plane. The knob “Where the third vector w is” takes w out of the plane; take it out, spray more and watch whether the dots stay in the plane or fill the whole of space. Drag the drawing to turn it.'), state: { u: U3, v: V3_, w, yaw: Number(p.yaw), pitch: Number(p.pitch), third, rank: rank([U3, V3_, w]), cloud } }];
}

export const paint3Model: PlaneModel<Paint3State> = {
  id: 'csmath.m13.paint3',
  block: 'csmath',
  title: bi('Три краски в пространстве', 'Three paints in space'),
  summary: bi(
    'В пространстве две краски u и v закрашивают плоскость, она показана полупрозрачной. Третий вектор w либо лежит в этой плоскости, либо выходит из неё. Включите «Подмешивать w» и набрызгайте смеси a·u + b·v + c·w: если w выходит из плоскости, точки заполняют объём, а если лежит в ней, остаются в плоскости. Рисунок поворачивается перетаскиванием.',
    'In space the two paints u and v cover a plane, shown translucent. The third vector w either lies in that plane or leaves it. Turn on Mix in w and spray mixes a·u + b·v + c·w: if w leaves the plane, the dots fill a volume, and if it lies in it, they stay in the plane. Drag the drawing to turn it.',
  ),
  concepts: ['csmath.linear-independence', 'csmath.span'],
  knobs: [
    { id: 'third', label: bi('Где третий вектор w', 'Where the third vector w is'), kind: 'choice', default: 'in', options: [{ id: 'in', label: bi('в плоскости u и v: w = (u + v)/2', 'in the plane of u and v: w = (u + v)/2') }, { id: 'out', label: bi('выходит из плоскости вверх', 'leaves the plane upwards') }, { id: 'line', label: bi('на прямой u: w = u/2', 'on the line of u: w = u/2') }] },
    { id: 'withw', label: bi('Подмешивать w в смеси', 'Mix in w'), kind: 'toggle', default: true },
    { id: 'yaw', label: bi('Поворот вокруг оси z, градусы', 'Turn about the z axis, degrees'), kind: 'range', default: 30, min: 0, max: 345, step: 15 },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 15, min: 0, max: 90, step: 15 },
    { id: 'spray', label: bi('Сколько раз брызнули', 'How many sprays'), kind: 'range', default: 1, min: 0, max: 10, step: 1, hidden: true },
  ],
  actions: [
    { id: 'spray', label: bi('Набрызгать ещё 60 смесей', 'Spray 60 more mixes'), apply: (p) => ({ ...p, spray: Math.min(10, Number(p.spray) + 1) }) },
    { id: 'clear', label: bi('Стереть краску', 'Wipe the paint'), apply: (p) => ({ ...p, spray: 0 }), when: (p) => Number(p.spray) > 0 },
  ],
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  cards: {
    plane: { title: bi('Пространство и плоскость u, v', 'Space and the plane of u, v'), what: bi('Три оси, векторы u, v, w и плоскость, которую закрашивают смеси u и v. Точки — набрызганные смеси.', 'Three axes, the vectors u, v, w and the plane the mixes of u and v cover. The dots are the sprayed mixes.'), who: bi('Перетащите рисунок, чтобы повернуть камеру; ручки поворота и наклона делают то же.', 'Drag the drawing to turn the camera; the turn and tilt knobs do the same.'), whoLabel: bi('Как повернуть', 'How to turn it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('векторы u и v и их плоскость', 'the vectors u and v and their plane') },
    { cls: 'pl-fam-error', text: bi('третий вектор w', 'the third vector w') },
    { cls: 'pl-fam-model', text: bi('набрызганные смеси', 'the sprayed mixes') },
  ],
  asks: [
    {
      id: 'out-independent',
      prompt: bi('Вы видели, как w вне плоскости вывел смеси в объём. Теперь w вернётся в плоскость u и v. Будут ли три вектора u, v, w независимы?', 'You saw w outside the plane carry the mixes into space. Now w goes back into the plane of u and v. Will the three vectors u, v, w be independent?'),
      options: [
        { id: 'yes', text: bi('Да: векторов по-прежнему три', 'Yes: there are still three vectors') },
        { id: 'no', text: bi('Нет: w теперь собирается из u и v', 'No: w is now assembled from u and v') },
        { id: 'depends', text: bi('Зависит от длины w', 'It depends on the length of w') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'third' && c.value === 'in' && p.third === 'out',
      resolve: (f) => (f[f.length - 1].state.rank === 3 ? 'yes' : 'no'),
      why: bi('Все смеси u и v лежат в их плоскости. Пока w выходил из неё, w не был смесью u и v, и три вектора были независимы. Вернувшись в плоскость, w стал смесью u и v, и вся краска снова легла в плоскость: векторы зависимы, сколько бы их ни было.', 'All mixes of u and v lie in their plane. While w left it, w was not a mix of u and v, and the three vectors were independent. Back in the plane, w became a mix of u and v, and all the paint lay in the plane again: the vectors are dependent, however many there are.'),
    },
  ],
  firstTouch: 'knob-third',
  firstTouchLabel: bi('Выведите w из плоскости', 'Take w out of the plane'),
  run: (p) => paint3Run(p),
  plane: (f) => {
    const s = f.state;
    // The plane through u and v: its normal is u × v.
    const n: V3 = [s.u[1] * s.v[2] - s.u[2] * s.v[1], s.u[2] * s.v[0] - s.u[0] * s.v[2], s.u[0] * s.v[1] - s.u[1] * s.v[0]];
    const items: PlaneItem[] = [
      { t: 'plane3', normal: n, d: 0, fam: 'accent' },
      { t: 'cloud3', pts: s.cloud, fam: 'model' },
      { t: 'vector3', to: s.u, fam: 'accent', label: 'u' },
      { t: 'vector3', to: s.v, fam: 'accent', label: 'v' },
      { t: 'vector3', to: s.w, fam: 'error', label: 'w' },
    ];
    return { props: { d3: { yaw: s.yaw, pitch: s.pitch, radius: 2.5 }, items } };
  },
  values: (f) => ({ rank: f.state.rank, independent: f.state.rank === 3, sprays: f.state.cloud.length }),
  describe: (f) => {
    const s = f.state;
    const where = s.third === 'out' ? bi('выходит из плоскости u и v', 'leaves the plane of u and v') : s.third === 'line' ? bi('лежит на прямой u', 'lies on the line of u') : bi('лежит в плоскости u и v', 'lies in the plane of u and v');
    return bi(
      `Вектор w ${where.ru}. Независимых среди u, v, w: ${s.rank}, поэтому векторы ${s.rank === 3 ? 'независимы, и их смеси заполняют всё пространство' : 'зависимы, и их смеси остаются в плоскости'}. Набрызгано смесей: ${s.cloud.length}.`,
      `The vector w ${where.en}. Independent among u, v, w: ${s.rank}, so the vectors are ${s.rank === 3 ? 'independent, and their mixes fill all of space' : 'dependent, and their mixes stay in the plane'}. Mixes sprayed: ${s.cloud.length}.`,
    );
  },
  done: bi('Набрызгайте краску при w в плоскости, затем выведите w из плоскости и брызните снова: точки поднимаются над плоскостью и заполняют объём.', 'Spray the paint with w in the plane, then take w out of the plane and spray again: the dots rise above the plane and fill a volume.'),
};
