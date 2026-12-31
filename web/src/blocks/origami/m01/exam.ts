// The exam of module 1 (plan §7, module 1, lesson 5; §10 for module exams):
// five tasks, weights sum to 100, the last one critical, pass mark 70%,
// every task in a pool of two variants so a retake after 24 hours gets the
// other one. The tasks are read without paper: a description of a state or
// a step, and the answer found by picturing the movement.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options } from './kit';

const q = (id: string, weight: number, pool: string, item: QuizItem, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', item, ...(critical ? { critical: true } : {}), ...(pool === 'predict' ? { beyond: true } : {}) });

export const M01_EXAM: Exam = {
  id: 'origami.exam.m01',
  block: BLOCK,
  title: bi('Экзамен модуля 1: язык схем', 'Module 1 exam: the language of diagrams'),
  intro: bi(
    'Пять заданий проверяют, как вы читаете схемы оригами: значки линий и стрелок, порядок шагов и результат складок. Бумага не нужна, но можно держать квадрат под рукой и проверять себя на нём. Чтобы сдать экзамен, нужно набрать 70\u00a0% и решить последнее задание.',
    'Five tasks check how you read origami diagrams: the symbols of lines and arrows, the order of steps and the result of folds. You need no paper, but you may keep a square at hand and check yourself on it. To pass you need 70\u00a0% and the last task solved.',
  ),
  minutes: 20,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    q('fold-a', 20, 'fold', mcq(
      'origami.x.m01-fold-a',
      bi('Квадрат лежит белой стороной вверх. Вы складываете его долиной пополам, совместив левый край с правым. Что вы видите сверху?', 'A square lies white side up. You valley fold it in half, laying the left edge on the right edge. What do you see from above?'),
      options(
        [bi('Прямоугольник вдвое уже квадрата, цветной стороной вверх, сгиб слева.', 'A rectangle half as wide as the square, coloured side up, the fold on the left.'), bi('Левая половина легла на правую и показала обратную, цветную сторону, а сгиб остался там, где была середина, то есть слева от сложенной полосы.', 'The left half lay on the right one and showed its back, coloured side, and the fold stayed where the middle was, that is on the left of the folded strip.')],
        [bi('Прямоугольник вдвое уже квадрата, белой стороной вверх, сгиб справа, а открытые края слева.', 'A rectangle half as wide as the square, white side up, the fold on the right and the open edges on the left.'), bi('Сверху теперь лежит перевёрнутая левая половина, а её обратная сторона цветная. Сгиб находится на месте середины, слева от полосы.', 'On top now lies the flipped left half, whose back is coloured. The fold sits where the middle was, on the left of the strip.')],
        [bi('Треугольник цветной стороной вверх.', 'A triangle coloured side up.'), bi('Треугольник получается, когда угол кладут на противоположный угол. Край на край даёт прямоугольник.', 'A triangle forms when a corner is laid on the opposite corner. Edge to edge gives a rectangle.')],
      ),
      ['origami.valley', 'origami.sheet'],
    )),
    q('fold-b', 20, 'fold', mcq(
      'origami.x.m01-fold-b',
      bi('Квадрат лежит белой стороной вверх. Вы складываете его горой по диагонали, от правого нижнего угла к левому верхнему, уводя правую верхнюю половину назад. Что вы видите сверху?', 'A square lies white side up. You mountain fold it along the diagonal from the bottom right corner to the top left one, taking the top right half back. What do you see from above?'),
      options(
        [bi('Белый треугольник, прямой угол слева внизу.', 'A white triangle with its right angle at the bottom left.'), bi('Правая верхняя половина ушла назад, и сверху осталась левая нижняя половина листа, белая, с прямым углом в левом нижнем углу.', 'The top right half went back, leaving the bottom left half of the sheet on top, white, with its right angle at the bottom left corner.')],
        [bi('Цветной треугольник, прямой угол справа вверху.', 'A coloured triangle with its right angle at the top right.'), bi('Так выглядела бы складка долиной, при которой правая верхняя половина ложится сверху. При горе она уходит назад и не видна.', 'That is what a valley fold would look like, laying the top right half on top. With a mountain fold it goes back and cannot be seen.')],
        [bi('Квадрат вдвое меньше исходного.', 'A square half the size of the original.'), bi('Сложенный пополам квадрат даёт треугольник или прямоугольник, но не квадрат.', 'A square folded in half gives a triangle or a rectangle, never a square.')],
      ),
      ['origami.mountain', 'origami.sheet'],
    )),
    q('read-a', 20, 'read', mcq(
      'origami.x.m01-read-a',
      bi('На шаге нарисована стрелка, которая доходит до противоположного края, сгибается и возвращается назад, и пунктир по средней линии. Что сделать?', 'A step shows an arrow that reaches the opposite edge, bends and comes back, and a dashed line along the middle. What do you do?'),
      options(
        [bi('Сложить лист долиной по средней линии и сразу развернуть.', 'Valley fold the sheet along the middle line and unfold it straight away.'), bi('Стрелка туда и обратно означает предварительную складку, а пунктир задаёт долину.', 'The there-and-back arrow means a precrease, and the dashed line makes it a valley.')],
        [bi('Сложить лист пополам по средней линии и оставить его сложенным до следующего шага.', 'Fold the sheet in half along the middle line and leave it folded until the next step.'), bi('Стрелка, которая возвращается назад, просит развернуть лист после складки.', 'An arrow that comes back asks you to unfold the sheet after the fold.')],
        [bi('Перевернуть лист.', 'Turn the sheet over.'), bi('Переворот рисуют петлёй, а не стрелкой туда и обратно, и он не связан с линией складки.', 'Turning over is drawn as a loop, not a there-and-back arrow, and it is not tied to a fold line.')],
      ),
      ['origami.precrease', 'origami.arrow-valley'],
    )),
    q('read-b', 20, 'read', mcq(
      'origami.x.m01-read-b',
      bi('Шаг показывает модель и рядом знак из двух дуг по кругу с числом 90 внутри. Что сделать?', 'A step shows the model with a sign of two arcs round a circle with the number 90 inside. What do you do?'),
      options(
        [bi('Повернуть модель на столе на четверть оборота, не переворачивая её.', 'Turn the model on the table by a quarter turn without turning it over.'), bi('Дуги по кругу означают поворот, число — угол в градусах. Сторона, которая смотрит вверх, остаётся той же.', 'Arcs round a circle mean rotation, and the number is the angle in degrees. The side facing up stays the same.')],
        [bi('Перевернуть модель на другую сторону.', 'Turn the model over to its other side.'), bi('Переворот рисуют петлёй со стрелкой. Знак с числом градусов означает поворот на столе.', 'Turning over is drawn as a looped arrow. A sign with a number of degrees means rotation on the table.')],
        [bi('Сложить модель под прямым углом.', 'Fold the model at a right angle.'), bi('Складку всегда рисуют линией. Знак без линии говорит о том, как положить модель, а не как её сложить.', 'A fold is always drawn as a line. A sign without a line says how to place the model, not how to fold it.')],
      ),
      ['origami.rotate', 'origami.turn-over'],
    )),
    q('predict-a', 20, 'predict', mcq(
      'origami.x.m01-predict-a',
      bi('Квадрат сложен по диагонали в треугольник, вершиной вверх. Шаг показывает пунктир от середины левой стороны треугольника вниз, к середине основания, и стрелку от левого нижнего угла вверх и вправо. Что получится?', 'A square is folded along the diagonal into a triangle, point up. A step shows a dashed line from the middle of the triangle’s left side down to the middle of its base, and an arrow from the bottom left corner up and to the right. What results?'),
      options(
        [bi('Левый нижний угол ляжет поверх треугольника кончиком на его вершину, и фигура станет четырёхугольником.', 'The bottom left corner lies over the triangle with its tip on the apex, and the figure becomes a quadrilateral.'), bi('Пунктир отсекает левый нижний угол, и складка долиной переносит его вперёд, на треугольник. Линия проходит через середины двух сторон, поэтому кончик угла ложится точно на вершину, а у фигуры остаются четыре стороны.', 'The dashed line cuts off the bottom left corner, and the valley fold carries it forward onto the triangle. The line passes through the middles of two sides, so the tip of the corner lands exactly on the apex, and the figure is left with four sides.')],
        [bi('Угол уйдёт назад, за треугольник, потому что складка проходит по пунктиру, а пунктир на схеме всегда означает сгиб от себя.', 'The corner goes back, behind the triangle, because the fold runs along a dashed line, and a dashed line in a diagram always means folding away from you.'), bi('Назад уводит гора, а здесь нарисован пунктир без точек и стрелка перед моделью, то есть долина.', 'A mountain takes it back; here the line is dashed without dots and the arrow passes in front, which means a valley.')],
        [bi('Треугольник сложится пополам.', 'The triangle folds in half.'), bi('Пополам треугольник складывается по высоте из вершины. Эта линия отсекает только угол.', 'The triangle folds in half along the height from its apex. This line cuts off only a corner.')],
      ),
      ['origami.valley', 'origami.diagram-step'],
    )),
    q('predict-b', 20, 'predict', mcq(
      'origami.x.m01-predict-b',
      bi('Квадрат сложили по диагонали в треугольник, а потом этот треугольник ещё раз сложили пополам, так что его острые углы легли один на другой. Сколько слоёв бумаги теперь лежит в прямом углу маленького треугольника?', 'A square was folded along a diagonal into a triangle, and then the triangle was folded in half again so that its sharp corners lay on each other. How many layers of paper now lie in the right-angled corner of the small triangle?'),
      options(
        [bi('Четыре слоя.', 'Four layers.'), bi('Каждая складка удваивает число слоёв там, где бумага ложится на бумагу: после первой их два, после второй четыре.', 'Each fold doubles the number of layers where paper lies on paper: two after the first fold, four after the second.')],
        [bi('Два слоя.', 'Two layers.'), bi('Два слоя было после первой складки. Вторая складка положила этот двойной треугольник на него же и удвоила слои ещё раз.', 'There were two layers after the first fold. The second fold laid that double triangle on itself and doubled the layers again.')],
        [bi('Три слоя.', 'Three layers.'), bi('Складка пополам кладёт на место все слои сразу, поэтому слоёв всегда чётное число, а не три.', 'Folding in half lays all the layers over at once, so the number of layers stays even and cannot be three.')],
      ),
      ['origami.valley', 'origami.diagram-step'],
    )),
    q('three-a', 40, 'three', mcq(
      'origami.x.m01-three-a',
      bi('Квадрат лежит белой стороной вверх и повёрнут углом вверх, как ромб. Шаг 1: сложить долиной по диагонали, нижний угол на верхний. Шаг 2: повернуть на 180°. Шаг 3: перевернуть. Какой стороной и вершиной куда лежит треугольник?', 'A square lies white side up, turned point up like a diamond. Step 1: valley fold along the diagonal, bottom corner onto top corner. Step 2: rotate by 180°. Step 3: turn over. Which side faces up and where does the apex point?'),
      options(
        [bi('Цветной стороной вверх, прямой угол смотрит вниз.', 'Coloured side up, the right angle pointing down.'), bi('После шага 1 прямой угол наверху, а цвет снаружи с обеих сторон. Поворот на 180° опускает прямой угол вниз, а переворот вокруг вертикальной оси оставляет его внизу.', 'After step 1 the right angle is at the top, with colour outside on both faces. Rotating by 180° brings the right angle down, and turning over about the vertical axis keeps it down.')],
        [bi('Белой стороной вверх, прямой угол смотрит вверх.', 'White side up, the right angle pointing up.'), bi('После складки белая сторона спрятана внутри треугольника и снаружи не видна ни с одной стороны.', 'After the fold the white side is hidden inside the triangle and shows on neither face.')],
        [bi('Цветной стороной вверх, прямой угол смотрит вверх.', 'Coloured side up, the right angle pointing up.'), bi('Так было после шага 1. Поворот на 180° перевёл прямой угол вниз, и переворот этого не изменил.', 'That was the state after step 1. The 180° rotation moved the right angle down, and turning over did not change it.')],
      ),
      ['origami.rotate', 'origami.turn-over', 'origami.valley'],
    ), true),
    q('three-b', 40, 'three', mcq(
      'origami.x.m01-three-b',
      bi('Квадрат лежит белой стороной вверх и повёрнут углом вверх, как ромб. Шаг 1: сложить и развернуть обе диагонали. Шаг 2: опустить верхний угол к центру. Шаг 3: перевернуть вокруг вертикальной оси. Что видно сверху?', 'A square lies white side up, turned point up like a diamond. Step 1: fold and unfold both diagonals. Step 2: bring the top corner down to the centre. Step 3: turn over about the vertical axis. What do you see from above?'),
      options(
        [bi('Цветной пятиугольник с прямой верхней стороной.', 'A coloured pentagon with a straight top side.'), bi('После шага 2 верхний угол квадрата загнут к центру, и сверху вместо угла прямая сторона. После переворота видна цветная сторона, и фигура остаётся пятиугольником с прямой верхней стороной.', 'After step 2 the top corner is folded to the centre, and a straight side replaces it. After turning over the coloured side shows, and the shape stays a pentagon with a straight top side.')],
        [bi('Белый квадрат с двумя следами и без единой сложенной части.', 'A white square with two creases and no part folded over.'), bi('Так выглядел лист после шага 1. Шаг 2 загнул верхний угол, а шаг 3 показал обратную, цветную сторону.', 'That is the sheet after step 1. Step 2 folded the top corner, and step 3 showed the back, coloured side.')],
        [bi('Цветной треугольник.', 'A coloured triangle.'), bi('Треугольник получается, когда угол доходит до противоположного угла. Здесь угол дошёл только до центра.', 'A triangle forms when a corner reaches the opposite corner. Here the corner went only as far as the centre.')],
      ),
      ['origami.precrease', 'origami.turn-over', 'origami.landmark'],
    ), true),
  ],
};
