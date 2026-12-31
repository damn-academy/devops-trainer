// Living models of the plane showcase (engine/plane): the determinant of two
// vectors with the grid they deform, level lines and the gradient of a
// function of two variables, a graph with a pole, and a surface in 3D. Kept
// apart from the lesson so the tests check the models and their tasks
// (tests/plane-engine.test.ts).

import { bi } from '../../core/i18n';
import type { Frame } from '../deep/explainers/kit';
import { planeExplainer, type PlaneModel } from '../../engine/plane/model';
import { det2, fmtNum, type V2 } from '../../engine/scene/plane-math';

const n = (v: unknown) => Number(v);
const one = <S>(state: S, caption = bi('Модель в текущем состоянии.', 'The model in its current state.')): Frame<S>[] => [{ id: 'now', caption, state }];
const pt = (p: V2) => `(${fmtNum(p[0])}; ${fmtNum(p[1])})`;

// ── 1. The determinant ────────────────────────────────────────────────────

export interface DetState { u: V2; v: V2; det: number }

export const detModel: PlaneModel<DetState> = {
  id: 'plane-demo.det',
  block: 'plane-demo',
  title: bi('Определитель как площадь', 'The determinant as an area'),
  summary: bi('Два вектора задают столбцы матрицы; сетка плоскости деформируется этой матрицей, а единичный квадрат превращается в параллелограмм, площадь которого со знаком и есть определитель.', 'Two vectors are the columns of a matrix; the grid of the plane is deformed by this matrix, and the unit square turns into a parallelogram whose signed area is the determinant.'),
  knobs: [
    { id: 'ux', label: bi('Вектор u: x', 'Vector u: x'), kind: 'range', default: 2, min: -4, max: 4, step: 1, group: bi('Первый столбец', 'First column') },
    { id: 'uy', label: bi('Вектор u: y', 'Vector u: y'), kind: 'range', default: 1, min: -4, max: 4, step: 1, group: bi('Первый столбец', 'First column') },
    { id: 'vx', label: bi('Вектор v: x', 'Vector v: x'), kind: 'range', default: -1, min: -4, max: 4, step: 1, group: bi('Второй столбец', 'Second column') },
    { id: 'vy', label: bi('Вектор v: y', 'Vector v: y'), kind: 'range', default: 2, min: -4, max: 4, step: 1, group: bi('Второй столбец', 'Second column') },
  ],
  cards: {
    u: { title: bi('Вектор u', 'Vector u'), what: bi('Первый столбец матрицы: туда матрица переводит базисный вектор (1; 0).', 'The first column of the matrix: where the matrix sends the basis vector (1; 0).'), who: bi('Его задаёте вы: тяните точку или меняйте ручки «Вектор u».', 'You set it: drag the point or change the knobs “Vector u”.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
    v: { title: bi('Вектор v', 'Vector v'), what: bi('Второй столбец матрицы: образ базисного вектора (0; 1).', 'The second column of the matrix: the image of the basis vector (0; 1).'), who: bi('Его задаёте вы: тяните точку или меняйте ручки «Вектор v».', 'You set it: drag the point or change the knobs “Vector v”.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
  },
  legend: [{ cls: 'pl-fam-accent', text: bi('векторы-столбцы и параллелограмм, в который переходит единичный квадрат', 'the column vectors and the parallelogram the unit square turns into') }],
  run(p) {
    const u: V2 = [n(p.ux), n(p.uy)], v: V2 = [n(p.vx), n(p.vy)];
    return one({ u, v, det: det2(u, v) });
  },
  plane: (f) => ({
    props: {
      x: [-5, 5], y: [-5, 5], grid: 1,
      matrix: [f.state.u[0], f.state.v[0], f.state.u[1], f.state.v[1]],
      items: [
        { t: 'polygon', pts: [[0, 0], f.state.u, [f.state.u[0] + f.state.v[0], f.state.u[1] + f.state.v[1]], f.state.v], fam: f.state.det === 0 ? 'error' : 'accent' },
        { t: 'vector', to: f.state.u, fam: 'accent' },
        { t: 'vector', to: f.state.v, fam: 'accent' },
        { t: 'label', at: [-4.8, 4.4], text: `det = ${fmtNum(f.state.det)}`, fam: f.state.det === 0 ? 'error' : 'model' },
      ],
    },
  }),
  points: (f) => [
    { key: 'u', label: 'u', at: f.state.u, kx: 'ux', ky: 'uy', card: 'u', coords: true, within: { x: [-4, 4], y: [-4, 4] } },
    { key: 'v', label: 'v', at: f.state.v, kx: 'vx', ky: 'vy', card: 'v', coords: true, within: { x: [-4, 4], y: [-4, 4] } },
  ],
  values: (f) => ({ det: f.state.det, area: Math.abs(f.state.det) }),
  describe: (f) => {
    const d = f.state.det;
    const ru = d === 0
      ? `Векторы u = ${pt(f.state.u)} и v = ${pt(f.state.v)} лежат на одной прямой, определитель равен 0: плоскость сплющена в прямую.`
      : `Векторы u = ${pt(f.state.u)} и v = ${pt(f.state.v)}, определитель равен ${fmtNum(d)}: единичный квадрат перешёл в параллелограмм площадью ${fmtNum(Math.abs(d))}${d < 0 ? ', и ориентация плоскости сменилась' : ''}.`;
    const en = d === 0
      ? `The vectors u = ${pt(f.state.u)} and v = ${pt(f.state.v)} lie on one line, the determinant is 0: the plane is squashed into a line.`
      : `The vectors u = ${pt(f.state.u)} and v = ${pt(f.state.v)}, the determinant is ${fmtNum(d)}: the unit square became a parallelogram of area ${fmtNum(Math.abs(d))}${d < 0 ? ', and the orientation of the plane flipped' : ''}.`;
    return { ru, en };
  },
  tasks: [
    { id: 'zero', label: bi('Расставьте векторы так, чтобы определитель стал равен нулю.', 'Place the vectors so that the determinant becomes zero.'), check: { when: 'plane.values.det = 0' }, hint: bi('Подсказка: параллелограмм должен сплющиться в отрезок.', 'Hint: the parallelogram must collapse into a segment.') },
    { id: 'flip', label: bi('Добейтесь отрицательного определителя: v должен оказаться по другую сторону от u.', 'Get a negative determinant: v must end up on the other side of u.'), check: { when: 'plane.values.det < 0' } },
  ],
};

// ── 2. Level lines and the gradient ───────────────────────────────────────

export interface GradState { p: V2; f: number; g: V2 }
const F = (x: number, y: number) => (x - 1) ** 2 + 2 * (y + 1) ** 2;
const G = (x: number, y: number): V2 => [2 * (x - 1), 4 * (y + 1)];

export const gradModel: PlaneModel<GradState> = {
  id: 'plane-demo.grad',
  block: 'plane-demo',
  title: bi('Линии уровня и градиент', 'Level lines and the gradient'),
  summary: bi('Функция f(x, y) = (x − 1)² + 2(y + 1)² показана линиями уровня, как высоты на карте; стрелки поля — её градиент, который в каждой точке смотрит туда, где функция растёт быстрее всего.', 'The function f(x, y) = (x − 1)² + 2(y + 1)² is shown by level lines, like heights on a map; the arrows of the field are its gradient, which at every point looks where the function grows fastest.'),
  knobs: [
    { id: 'px', label: bi('Точка: x', 'Point: x'), kind: 'range', default: -2, min: -4, max: 4, step: 1 },
    { id: 'py', label: bi('Точка: y', 'Point: y'), kind: 'range', default: 2, min: -4, max: 4, step: 1 },
    { id: 'field', label: bi('Показать поле градиента', 'Show the gradient field'), kind: 'toggle', default: true },
  ],
  cards: {
    p: { title: bi('Точка P', 'Point P'), what: bi('Точка, в которой модель считает значение функции и её градиент; красная стрелка из неё — градиент в этой точке.', 'The point where the model computes the value of the function and its gradient; the red arrow from it is the gradient at this point.'), who: bi('Её задаёте вы: тяните точку или меняйте ручки «Точка».', 'You set it: drag the point or change the knobs “Point”.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
  },
  legend: [
    { cls: 'pl-fam-model', text: bi('линии уровня f = 1, 2, 4, 8, 16', 'level lines f = 1, 2, 4, 8, 16') },
    { cls: 'pl-fam-error', text: bi('градиент в точке P', 'the gradient at the point P') },
  ],
  run(p) {
    const q: V2 = [n(p.px), n(p.py)];
    return one({ p: q, f: F(q[0], q[1]), g: G(q[0], q[1]) });
  },
  plane: (f, p) => {
    const g = f.state.g;
    const len = Math.hypot(g[0], g[1]);
    const k = len > 0 ? Math.min(1, 2 / len) : 0;
    return {
      props: {
        x: [-5, 5], y: [-5, 5], grid: 1,
        items: [
          { t: 'contour', f: F, levels: [1, 2, 4, 8, 16], fam: 'model', sig: 'f' },
          ...(p.field ? [{ t: 'field' as const, f: G, step: 1, fam: 'muted' as const, sig: 'grad' }] : []),
          { t: 'vector', from: f.state.p, to: [f.state.p[0] + g[0] * k, f.state.p[1] + g[1] * k], fam: 'error', label: '∇f' },
        ],
      },
    };
  },
  points: (f) => [{ key: 'p', label: 'P', at: f.state.p, kx: 'px', ky: 'py', card: 'p', coords: true, within: { x: [-4, 4], y: [-4, 4] } }],
  values: (f) => ({ f: f.state.f, gx: f.state.g[0], gy: f.state.g[1], gnorm: Math.hypot(f.state.g[0], f.state.g[1]) }),
  describe: (f) => {
    const { p, g } = f.state;
    return Math.hypot(g[0], g[1]) === 0
      ? bi(`Точка P = ${pt(p)}: значение функции ${fmtNum(f.state.f)}, градиент равен нулю, это минимум.`, `Point P = ${pt(p)}: the value of the function is ${fmtNum(f.state.f)}, the gradient is zero, this is the minimum.`)
      : bi(`Точка P = ${pt(p)}: значение функции ${fmtNum(f.state.f)}, градиент ${pt(g)} перпендикулярен линии уровня и смотрит в сторону роста.`, `Point P = ${pt(p)}: the value of the function is ${fmtNum(f.state.f)}, the gradient ${pt(g)} is perpendicular to the level line and looks towards growth.`);
  },
  tasks: [
    { id: 'min', label: bi('Найдите точку, в которой градиент равен нулю.', 'Find the point where the gradient is zero.'), check: { when: 'plane.values.gnorm = 0' }, hint: bi('Подсказка: двигайтесь в сторону, противоположную стрелке градиента.', 'Hint: walk against the gradient arrow.') },
  ],
};

// ── 3. A graph with a pole ────────────────────────────────────────────────

export interface PoleState { a: number; b: number }

export const poleModel: PlaneModel<PoleState> = {
  id: 'plane-demo.pole',
  block: 'plane-demo',
  title: bi('График с разрывом', 'A graph with a break'),
  summary: bi('Гипербола y = a / (x − b) уходит в бесконечность у прямой x = b, и график рвётся на две ветви; движок находит разрыв сам и не соединяет ветви ложной вертикальной линией.', 'The hyperbola y = a / (x − b) goes to infinity near the line x = b, and the graph breaks into two branches; the engine finds the break itself and does not join the branches with a false vertical line.'),
  knobs: [
    { id: 'a', label: bi('Коэффициент a', 'Coefficient a'), kind: 'range', default: 2, min: -4, max: 4, step: 1 },
    { id: 'b', label: bi('Сдвиг b', 'Shift b'), kind: 'range', default: 0, min: -3, max: 3, step: 1 },
  ],
  cards: {},
  run: (p) => one({ a: n(p.a), b: n(p.b) }),
  plane: (f) => ({
    props: {
      x: [-6, 6], y: [-6, 6],
      items: [
        { t: 'line', a: [f.state.b, 0], b: [f.state.b, 1], fam: 'muted', dash: true, label: `x = ${fmtNum(f.state.b)}` },
        { t: 'fn', f: (x: number) => f.state.a / (x - f.state.b), fam: 'model', label: 'y = a / (x − b)', sig: `${f.state.a},${f.state.b}` },
      ],
    },
  }),
  values: (f) => ({ pole: f.state.b, a: f.state.a }),
  describe: (f) => f.state.a === 0
    ? bi('При a = 0 функция равна нулю везде, кроме точки x = b, где она не определена.', 'With a = 0 the function is zero everywhere except at x = b, where it is undefined.')
    : bi(`Полюс в точке x = ${fmtNum(f.state.b)}; ветви лежат ${f.state.a > 0 ? 'в правом верхнем и левом нижнем' : 'в левом верхнем и правом нижнем'} углах относительно полюса.`, `The pole is at x = ${fmtNum(f.state.b)}; the branches lie in the ${f.state.a > 0 ? 'upper right and lower left' : 'upper left and lower right'} corners around the pole.`),
  tasks: [
    { id: 'shift', label: bi('Сдвиньте полюс в точку x = 2 и отразите ветви, сделав a отрицательным.', 'Move the pole to x = 2 and mirror the branches by making a negative.'), check: { when: 'plane.values.pole = 2 && plane.values.a < 0' } },
  ],
};

// ── 4. A surface in 3D ────────────────────────────────────────────────────

export interface SurfState { yaw: number; pitch: number; shape: string }

export const surfaceModel: PlaneModel<SurfState> = {
  id: 'plane-demo.surface',
  block: 'plane-demo',
  title: bi('Поверхность в пространстве', 'A surface in space'),
  summary: bi('Поверхность z = f(x, y) нарисована сеткой 40 × 40; её можно вращать, перетаскивая рисунок, и сравнить чашу, седло и плоскость.', 'The surface z = f(x, y) is drawn as a 40 × 40 mesh; you can turn it by dragging the drawing and compare a bowl, a saddle and a plane.'),
  knobs: [
    { id: 'shape', label: bi('Поверхность', 'Surface'), kind: 'choice', default: 'saddle', options: [
      { id: 'bowl', label: bi('чаша x² + y²', 'bowl x² + y²') },
      { id: 'saddle', label: bi('седло x² − y²', 'saddle x² − y²') },
      { id: 'plane', label: bi('плоскость x + y', 'plane x + y') },
    ] },
    { id: 'yaw', label: bi('Поворот вокруг оси z, градусы', 'Turn about the z axis, degrees'), kind: 'range', default: 30, min: 0, max: 345, step: 15 },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 30, min: 0, max: 90, step: 15 },
  ],
  cards: {
    plane: { title: bi('Рисунок поверхности', 'The drawing of the surface'), what: bi('Поверхность и оси x, y, z в проекции; дальние грани рисуются первыми, ближние закрывают их.', 'The surface and the axes x, y, z in projection; the far faces are drawn first and the near ones cover them.'), who: bi('Перетащите рисунок, чтобы повернуть камеру; ручки поворота и наклона делают то же.', 'Drag the drawing to turn the camera; the turn and tilt knobs do the same.'), whoLabel: bi('Как повернуть', 'How to turn it') },
  },
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  run: (p) => one({ yaw: n(p.yaw), pitch: n(p.pitch), shape: String(p.shape) }),
  plane: (f) => {
    const fn = f.state.shape === 'bowl' ? (x: number, y: number) => (x * x + y * y) / 3 : f.state.shape === 'plane' ? (x: number, y: number) => (x + y) / 2 : (x: number, y: number) => (x * x - y * y) / 3;
    return { props: { d3: { yaw: f.state.yaw, pitch: f.state.pitch, radius: 2 }, items: [{ t: 'surface', f: fn, n: 40, sig: f.state.shape }] } };
  },
  values: (f) => ({ yaw: f.state.yaw, pitch: f.state.pitch, shape: f.state.shape }),
  describe: (f) => {
    const name = f.state.shape === 'bowl' ? bi('чаша: у неё один минимум в начале координат', 'a bowl: it has one minimum at the origin') : f.state.shape === 'plane' ? bi('плоскость: она растёт с одинаковой скоростью в одном направлении', 'a plane: it grows at the same rate in one direction') : bi('седло: вдоль оси x оно растёт, вдоль оси y убывает', 'a saddle: it grows along the x axis and falls along the y axis');
    return bi(`Поверхность — ${name.ru}. Камера повёрнута на ${f.state.yaw}° и наклонена на ${f.state.pitch}°.`, `The surface is ${name.en}. The camera is turned by ${f.state.yaw}° and tilted by ${f.state.pitch}°.`);
  },
};

export const PLANE_DEMO_MODELS = [detModel, gradModel, poleModel, surfaceModel] as PlaneModel<unknown>[];
export const planeDemoExplainers = PLANE_DEMO_MODELS.map((m) => planeExplainer(m));
