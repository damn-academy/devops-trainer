// A hidden showcase of the coordinate scene `plane` (engine/scene/plane.ts,
// engine/plane/model.ts): vectors you drag across a deformed grid, level lines
// with a gradient field, a graph with a pole, and a surface you turn in 3D,
// each with tasks checked on the model's state. It is not on the route map;
// the mathematics course builds its own lessons on the same engine. Open it at
// /ru/lesson/plane-demo.tour or /en/lesson/plane-demo.tour.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson, Sources } from '../../core/types';
import { planeDemoExplainers } from './models';

const sources: Sources = {
  en: [
    { title: 'Gilbert Strang. Introduction to Linear Algebra, 6th edition. Wellesley-Cambridge Press, 2023', url: 'https://math.mit.edu/~gs/linearalgebra/ila6/indexila6.html' },
    { title: 'Determinant — Wikipedia', url: 'https://en.wikipedia.org/wiki/Determinant' },
    { title: 'Marching squares — Wikipedia', url: 'https://en.wikipedia.org/wiki/Marching_squares' },
  ],
  ru: [
    { title: 'Определитель — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9E%D0%BF%D1%80%D0%B5%D0%B4%D0%B5%D0%BB%D0%B8%D1%82%D0%B5%D0%BB%D1%8C' },
    { title: 'Gilbert Strang. Introduction to Linear Algebra, 6th edition (2023), англ.', url: 'https://math.mit.edu/~gs/linearalgebra/ila6/indexila6.html' },
    { title: 'Marching squares — Википедия, англ.', url: 'https://en.wikipedia.org/wiki/Marching_squares' },
  ],
};

const lesson: Lesson = {
  id: 'plane-demo.tour',
  block: 'plane-demo',
  title: bi('Витрина координатной сцены: модели, которые можно потрогать', 'Coordinate scene showcase: models you can touch'),
  summary: bi('Скрытый урок ядра: векторы на деформированной сетке, линии уровня с градиентом, график с разрывом и поверхность в пространстве, у каждой модели — задачи, которые проверяются по её состоянию.', 'A hidden lesson of the core: vectors on a deformed grid, level lines with the gradient, a graph with a break and a surface in space, each model with tasks checked on its state.'),
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: 25,
  sources,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      body: bi(
        'Матрица 2 × 2 переводит плоскость в плоскость, и её проще всего понять по тому, куда она отправляет два базисных вектора: (1; 0) переходит в первый столбец матрицы, а (0; 1) — во второй. Вся сетка плоскости следует за ними, и единичный квадрат превращается в параллелограмм. Площадь этого параллелограмма со знаком называется определителем матрицы: она показывает, во сколько раз матрица растягивает площади и меняет ли она ориентацию плоскости.',
        'A 2 × 2 matrix maps the plane to the plane, and the easiest way to understand it is by where it sends the two basis vectors: (1; 0) goes to the first column of the matrix and (0; 1) to the second. The whole grid of the plane follows them, and the unit square turns into a parallelogram. The signed area of this parallelogram is called the determinant of the matrix: it shows how many times the matrix stretches areas and whether it flips the orientation of the plane.',
      ),
    },
    {
      id: 'det',
      kind: 'explainer',
      explainer: 'plane-demo.det',
      howto: bi(
        'Тяните концы векторов u и v мышью или пальцем: точка встаёт в ближайший узел сетки. С клавиатуры перейдите к точке клавишей Tab и двигайте её стрелками, а ручки «Вектор u» и «Вектор v» делают то же самое. Цветные линии, которые наклоняются вслед за векторами, — образ сетки под действием матрицы, под рисунком написано, чему равен определитель, а ниже стоят задачи модели: они засчитываются, как только состояние модели им удовлетворит.',
        'Drag the ends of the vectors u and v with a mouse or a finger: the point snaps to the nearest node of the grid. From the keyboard, move to a point with Tab and move it with the arrow keys; the knobs “Vector u” and “Vector v” do the same. The coloured lines that lean after the vectors are the image of the grid under the matrix, the text under the drawing says what the determinant is, and below it stand the tasks of the model: they count as soon as the state of the model satisfies them.',
      ),
    },
    {
      id: 'grad-text',
      kind: 'text',
      body: bi(
        'У функции двух переменных нет графика-кривой, но её можно нарисовать как карту высот: линия уровня соединяет точки, где функция принимает одно и то же значение. Градиент функции в точке — это вектор из её частных производных. Он перпендикулярен линии уровня, проходящей через точку, и смотрит туда, где функция растёт быстрее всего, поэтому градиентный спуск, которым обучают нейросети, шагает в обратную сторону.',
        'A function of two variables has no curve for a graph, but it can be drawn as a height map: a level line joins the points where the function takes the same value. The gradient of a function at a point is the vector of its partial derivatives. It is perpendicular to the level line through the point and looks where the function grows fastest, which is why gradient descent, the way neural networks learn, walks against it.',
      ),
    },
    {
      id: 'grad',
      kind: 'explainer',
      explainer: 'plane-demo.grad',
      howto: bi(
        'Двигайте точку P мышью, пальцем или стрелками клавиатуры и следите за красной стрелкой: это градиент в точке P. Переключатель «Показать поле градиента» рисует градиент сразу во всех узлах сетки. Задача модели засчитается, когда вы поставите точку туда, где градиент обращается в ноль.',
        'Move the point P with a mouse, a finger or the arrow keys and watch the red arrow: it is the gradient at the point P. The switch “Show the gradient field” draws the gradient at every node of the grid at once. The task of the model counts when you place the point where the gradient vanishes.',
      ),
    },
    {
      id: 'pole-text',
      kind: 'text',
      body: bi(
        'Программа строит график, вычисляя функцию во многих точках и соединяя их отрезками. Возле полюса это ломается: соседние точки лежат по разные стороны от прямой x = b, и наивный рисунок соединяет огромное положительное значение с огромным отрицательным вертикальной чертой, которой у функции нет. Координатная сцена сгущает точки там, где график быстро меняется, и рвёт линию там, где скачок не уменьшается при сгущении.',
        'A program draws a graph by computing the function at many points and joining them with segments. Near a pole this breaks down: neighbouring points lie on different sides of the line x = b, and a naive drawing joins a huge positive value with a huge negative one by a vertical stroke the function does not have. The coordinate scene samples more densely where the graph changes fast and breaks the line where the jump does not shrink as the samples get denser.',
      ),
    },
    {
      id: 'pole',
      kind: 'explainer',
      explainer: 'plane-demo.pole',
      howto: bi(
        'Меняйте ручки «Коэффициент a» и «Сдвиг b» и смотрите, как пунктирная прямая x = b уводит за собой обе ветви гиперболы. Задача модели засчитается, когда полюс окажется в точке x = 2, а ветви отразятся.',
        'Change the knobs “Coefficient a” and “Shift b” and watch the dashed line x = b take both branches of the hyperbola with it. The task of the model counts when the pole is at x = 2 and the branches are mirrored.',
      ),
    },
    {
      id: 'surface-text',
      kind: 'text',
      body: bi(
        'Ту же функцию двух переменных можно нарисовать поверхностью z = f(x, y) в пространстве. Чаша x² + y² имеет один минимум, седло x² − y² вдоль одной оси растёт, а вдоль другой убывает, и в его центре градиент тоже равен нулю, хотя это не минимум. Именно поэтому нулевой градиент ещё не означает, что спуск нашёл лучшую точку.',
        'The same function of two variables can be drawn as a surface z = f(x, y) in space. The bowl x² + y² has one minimum, the saddle x² − y² grows along one axis and falls along the other, and at its centre the gradient is zero too, although this is not a minimum. That is why a zero gradient does not yet mean that descent has found the best point.',
      ),
    },
    {
      id: 'surface',
      kind: 'explainer',
      explainer: 'plane-demo.surface',
      howto: bi(
        'Перетащите рисунок по горизонтали, чтобы повернуть поверхность вокруг вертикальной оси, и по вертикали, чтобы наклонить камеру. Ручки «Поворот вокруг оси z» и «Наклон камеры» делают то же с клавиатуры, а переключатель «Поверхность» меняет функцию.',
        'Drag the drawing sideways to turn the surface about the vertical axis, and up or down to tilt the camera. The knobs “Turn about the z axis” and “Camera tilt” do the same from the keyboard, and the switch “Surface” changes the function.',
      ),
    },
  ],
};

const block: Block = {
  id: 'plane-demo',
  order: 905,
  hidden: true,
  title: bi('Витрина координатной сцены', 'Coordinate scene showcase'),
  summary: bi('Скрытый блок ядра платформы: координатная сцена для живых моделей курса математики, с задачами, которые проверяются по состоянию модели.', 'A hidden block of the platform core: the coordinate scene for the living models of the mathematics course, with tasks checked on the state of the model.'),
  checklistStep: null,
  levels: {
    beginner: bi('Не помнит, что такое вектор', 'Does not remember what a vector is'),
    intermediate: bi('Знает векторы и производные', 'Knows vectors and derivatives'),
    experienced: bi('Знает линейную алгебру и анализ', 'Knows linear algebra and calculus'),
  },
  hours: { beginner: 0.6, intermediate: 0.4, experienced: 0.3 },
  lessons: ['plane-demo.tour'],
  sources,
  placement: [],
};

export default defineModule({ blocks: [block], lessons: [lesson], explainers: planeDemoExplainers });
