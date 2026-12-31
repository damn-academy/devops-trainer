// The exam of module 16 «Один разрез, жёсткое оригами и киригами». Design
// goals run on fold.design in this tab (Exam.inTab): the creases for a
// nonconvex shape (critical, two variants) and a rigid Miura fold down to a
// given footprint (two variants). Quiz tasks check the straight skeleton,
// rigidity, the Yoshimura pattern and kirigami on situations the lessons did
// not show; the beyond task asks for the degrees of freedom of a degree-6
// vertex, which the lessons did not count.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { designExamTask, designInTab } from '../../../engine/fold/design/exam';
import type { DesignTask } from '../../../engine/fold/design/types';
import { mcq, options } from '../m14/kit';

const CUT_A: DesignTask = {
  kind: 'cut',
  id: 'origami.exam.m16.cut-a',
  prompt: bi('Постройте складки, после которых одним разрезом вырезается стрелка: невыпуклый многоугольник не меньше чем из семи сторон.', 'Build the creases after which one cut cuts out an arrow: a nonconvex polygon with at least seven sides.'),
  minSides: 7,
  convex: false,
};
const CUT_B: DesignTask = {
  kind: 'cut',
  id: 'origami.exam.m16.cut-b',
  prompt: bi('Постройте складки, после которых одним разрезом вырезается буква «Т»: невыпуклый многоугольник не меньше чем из восьми сторон.', 'Build the creases after which one cut cuts out the letter T: a nonconvex polygon with at least eight sides.'),
  minSides: 8,
  convex: false,
};
const RIGID_A: DesignTask = {
  kind: 'rigid',
  id: 'origami.exam.m16.rigid-a',
  prompt: bi('Сложите лист Миуры жёстко так, чтобы его след на столе занял не больше 30\u00a0% площади развёрнутого листа.', 'Fold the Miura sheet rigidly until its footprint on the table takes no more than 30\u00a0% of the flat sheet’s area.'),
  maxArea: 0.3,
};
const RIGID_B: DesignTask = {
  kind: 'rigid',
  id: 'origami.exam.m16.rigid-b',
  prompt: bi('Сложите лист Миуры жёстко так, чтобы его след на столе занял не больше 20\u00a0% площади развёрнутого листа.', 'Fold the Miura sheet rigidly until its footprint on the table takes no more than 20\u00a0% of the flat sheet’s area.'),
  maxArea: 0.2,
};

const DESIGN_TASKS = [CUT_A, CUT_B, RIGID_A, RIGID_B];

const SKEL_A: QuizItem = mcq(
  'origami.exam.m16.q-skeleton-rect',
  bi('Из квадратного листа нужно вырезать одним разрезом прямоугольник 6 на 2\u00a0см. Как выглядит его прямой скелет?', 'A 6 by 2\u00a0cm rectangle is to be cut out of a square sheet with one cut. What does its straight skeleton look like?'),
  options(
    [bi('Четыре отрезка из углов под 45° и отрезок длиной 4\u00a0см вдоль середины прямоугольника между ними.', 'Four segments from the corners at 45° and a 4\u00a0cm segment along the middle of the rectangle between them.'), bi('Вершины идут по биссектрисам прямых углов, короткие стороны исчезают, когда стороны сдвинулись на 1\u00a0см, и вершины встречаются попарно. Дальше они соединены отрезком длиной 6 − 2 = 4\u00a0см.', 'The vertices travel along the bisectors of the right angles, the short sides vanish once the sides have moved by 1\u00a0cm, and the vertices meet in pairs. From there on they are joined by a segment 6 − 2 = 4\u00a0cm long.')],
    [bi('Две диагонали прямоугольника, пересекающиеся в центре.', 'The two diagonals of the rectangle, crossing at the centre.'), bi('Диагонали делят пополам углы только у квадрата. У прямоугольника 6 на 2 диагональ не биссектриса, и стороны по ней не совмещаются.', 'Diagonals halve the angles only in a square. In a 6 by 2 rectangle the diagonal is not a bisector, and the sides do not come together along it.')],
    [bi('Две средние линии, вертикальная и горизонтальная.', 'The two midlines, vertical and horizontal.'), bi('Сложив по средним линиям, вы совместите противоположные стороны, но длинная сторона не ляжет на короткую, и разрез не пройдёт по всем сторонам сразу.', 'Folding along the midlines brings opposite sides together, but a long side does not land on a short one, and the cut cannot follow all sides at once.')],
  ),
  ['origami.straight-skeleton'],
);

const SKEL_B: QuizItem = mcq(
  'origami.exam.m16.q-skeleton-split',
  bi('Вы строите прямой скелет буквы «Г». В какой момент у скелета появляется ветка, которой нет у выпуклых фигур?', 'You build the straight skeleton of the letter L. At what moment does the skeleton get a branch that convex shapes do not have?'),
  options(
    [bi('Когда вершина угла больше 180° упирается в противоположную сторону и фигура распадается на две части.', 'When the vertex of the reflex angle runs into the opposite side and the shape splits into two parts.'), bi('Это событие бывает только у невыпуклых фигур: вершина угла больше 180° идёт внутрь и разрезает фигуру надвое, а дальше каждая часть сжимается отдельно.', 'This event happens only in nonconvex shapes: the vertex of an angle over 180° moves inwards and cuts the shape in two, and from then on each part shrinks separately.')],
    [bi('Когда исчезает самая короткая сторона.', 'When the shortest side vanishes.'), bi('Исчезновение стороны бывает и у выпуклых фигур, например у прямоугольника; оно соединяет две вершины, но новой части не даёт.', 'A side vanishing happens in convex shapes too, the rectangle for one; it joins two vertices but makes no new part.')],
    [bi('В самом начале, потому что у «Г» шесть сторон.', 'At the very start, because the L has six sides.'), bi('Число сторон само по себе веток не добавляет: у выпуклого шестиугольника скелет без такого события.', 'The number of sides by itself adds no branches: a convex hexagon has a skeleton without that event.')],
  ),
  ['origami.straight-skeleton'],
);

const YOSHI: QuizItem = mcq(
  'origami.exam.m16.q-yoshimura',
  bi('Инженеру нужна складная труба, которая плавно, без щелчка, сжимается вдоль оси. Подойдёт ли паттерн Ёсимуры?', 'An engineer needs a collapsible tube that contracts along its axis smoothly, without a click. Will the Yoshimura pattern do?'),
  options(
    [bi('Нет: узор жёстко не складывается, и по дороге граням пришлось бы растягиваться, поэтому труба будет пружинить и защёлкиваться.', 'No: the pattern does not fold rigidly, and on the way the faces would have to stretch, so the tube will spring and snap.'), bi('Между гладкой трубой и сложенными ромбами нет пути с неизменными гранями, поэтому материал копит напряжение и проходит середину пути рывком.', 'Between the smooth tube and the folded rhombi there is no path with unchanged faces, so the material stores stress and passes the middle of the path with a jump.')],
    [bi('Да: ромбы складываются одним движением, как лист Миуры.', 'Yes: the rhombi fold with one motion, like a Miura sheet.'), bi('Лист Миуры складывается жёстко, а узор Ёсимуры нет; сходство ромбов не делает их одинаковыми механизмами.', 'The Miura sheet folds rigidly and the Yoshimura pattern does not; the similarity of the rhombi does not make them the same mechanism.')],
    [bi('Да, если сделать больше ромбов по кругу.', 'Yes, if there are more rhombi round the circle.'), bi('Число ромбов меняет форму трубы, но не убирает растяжения граней на промежуточных шагах.', 'The number of rhombi changes the tube’s shape but does not remove the stretching of the faces on the intermediate steps.')],
  ),
  ['origami.yoshimura-pattern', 'origami.rigid-origami'],
);

const POPUP: QuizItem = mcq(
  'origami.exam.m16.q-popup',
  bi('Надрезы в открытке-раскладушке длиной 7\u00a0см, и ступенька должна выступать на 2\u00a0см. На какой высоте окажется верх ступеньки в раскрытой под прямым углом открытке?', 'The cuts in a pop-up card are 7\u00a0cm long, and the step must stick out by 2\u00a0cm. At what height will the top of the step be in a card opened at a right angle?'),
  options(
    [bi('5\u00a0см.', '5\u00a0cm.'), bi('Полоска длиной 7\u00a0см делится на глубину и высоту, поэтому высота 7 − 2 = 5\u00a0см.', 'The 7\u00a0cm strip is shared between depth and height, so the height is 7 − 2 = 5\u00a0cm.')],
    [bi('7\u00a0см.', '7\u00a0cm.'), bi('Высота равна всей длине надреза только у ступеньки без глубины.', 'The height equals the whole cut length only for a step with no depth.')],
    [bi('9\u00a0см.', '9\u00a0cm.'), bi('Глубина не прибавляется к длине надреза, а отнимается от неё: полоска не растягивается.', 'The depth is not added to the cut length but taken from it: the strip does not stretch.')],
  ),
  ['origami.kirigami'],
);

const DOF6: QuizItem = mcq(
  'origami.exam.m16.q-dof6',
  bi('В уроке говорилось, что у вершины из четырёх складок одна степень свободы. Сколько степеней свободы у жёсткой вершины из шести складок общего вида, если одна грань закреплена?', 'The lesson said that a vertex of four creases has one degree of freedom. How many degrees of freedom does a generic rigid vertex of six creases have if one face is held still?'),
  options(
    [bi('Три: у вершины из n складок общего вида n − 3 степени свободы.', 'Three: a generic vertex of n creases has n − 3 degrees of freedom.'), bi('Грани вершины образуют замкнутую цепь шарниров на сфере вокруг неё. Замыкание цепи даёт три условия, поэтому из n углов складок свободны n − 3; для четырёх складок это одна степень, для шести три.', 'The faces of the vertex form a closed chain of hinges on a sphere around it. Closing the chain gives three conditions, so of the n crease angles n − 3 are free; for four creases that is one degree, for six it is three.')],
    [bi('Одна, как у любой вершины.', 'One, as for any vertex.'), bi('Одна степень свободы у вершины из четырёх складок; каждая новая складка добавляет ещё одну.', 'One degree of freedom belongs to the vertex of four creases; every extra crease adds one more.')],
    [bi('Шесть, по одной на складку.', 'Six, one per crease.'), bi('Складки не независимы: грани соединены в замкнутое кольцо, и замыкание отнимает три степени.', 'The creases are not independent: the faces are joined in a closed ring, and closing it takes away three degrees.')],
  ),
  ['origami.rigid-origami', 'origami.single-vertex'],
);

const TASKS: ExamTask[] = [
  designExamTask(CUT_A, { weight: 25, critical: true, pool: 'cut', label: bi('Складки для стрелки построены', 'The creases for the arrow are built') }),
  designExamTask(CUT_B, { weight: 25, critical: true, pool: 'cut', label: bi('Складки для буквы «Т» построены', 'The creases for the letter T are built') }),
  designExamTask(RIGID_A, { weight: 15, pool: 'rigid', label: bi('Лист Миуры сложен до 30\u00a0% площади', 'The Miura sheet is folded to 30\u00a0% of its area') }),
  designExamTask(RIGID_B, { weight: 15, pool: 'rigid', label: bi('Лист Миуры сложен до 20\u00a0% площади', 'The Miura sheet is folded to 20\u00a0% of its area') }),
  { id: 'q-skel-rect', weight: 15, pool: 'skel', kind: 'quiz', item: SKEL_A },
  { id: 'q-skel-split', weight: 15, pool: 'skel', kind: 'quiz', item: SKEL_B },
  { id: 'q-yoshimura', weight: 15, kind: 'quiz', item: YOSHI },
  { id: 'q-popup', weight: 15, kind: 'quiz', item: POPUP },
  { id: 'q-dof6', weight: 15, beyond: true, kind: 'quiz', item: DOF6 },
];

export const M16_EXAM: Exam = {
  id: 'origami.exam.m16',
  block: 'origami',
  title: bi('Экзамен модуля 16: один разрез, жёсткость и киригами', 'Module 16 exam: one cut, rigidity and kirigami'),
  intro: bi(
    'Два задания на модели в этой вкладке и четыре вопроса. На модели засчитывается результат: построенный узор складок или сложенный лист, а не порядок действий. Экзамен засчитан, если набрано 70 баллов из 100 и выполнено обязательное задание с разрезом. Подсказок нет; пересдача открывается через сутки с другим вариантом.',
    'Two tasks on the model in this tab and four questions. On the model what counts is the result, the built crease pattern or the folded sheet, not the order of actions. The exam passes with 70 points of 100 and the required cut task done. There are no hints; a retake opens after a day with another variant.',
  ),
  story: bi(
    'Мастерская делает к празднику вывески и складные конструкции. Нужно вырезать фигуру одним разрезом, сложить жёсткую панель до размера коробки и ответить заказчикам на вопросы о трубе и открытке.',
    'A workshop is making signs and folding structures for a holiday. You need to cut out a shape with one cut, fold a rigid panel down to the size of a box and answer customers’ questions about a tube and a card.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: [],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      pool: 'explain',
      prompt: bi('Заказчик спрашивает: «Почему любую фигуру можно вырезать одним разрезом? Объясните, что делает складывание.»', 'A customer asks: “Why can any shape be cut out with one cut? Explain what the folding does.”'),
      keyPoints: [
        bi('после складывания все стороны фигуры лежат на одной прямой, и больше ничего на ней нет', 'after folding all sides of the shape lie on one line, and nothing else is on it'),
        bi('складки берут из прямого скелета: линии делят пополам углы между сторонами', 'the creases come from the straight skeleton: its lines halve the angles between sides'),
        bi('перпендикуляры к сторонам нужны, чтобы лист сложился плоско', 'perpendiculars to the sides are needed for the sheet to fold flat'),
      ],
    },
    {
      id: 'e2',
      pool: 'explain',
      prompt: bi('Коллега спрашивает: «Почему солнечную панель складывают по Миуре, а не как журавля?»', 'A colleague asks: “Why is a solar panel folded by Miura rather than like a crane?”'),
      keyPoints: [
        bi('панель не гнётся, поэтому нужен узор, который складывается при плоских гранях на всём пути', 'the panel does not bend, so it needs a pattern that folds with flat faces all the way'),
        bi('у листа Миуры одна степень свободы: он раскрывается одним движением', 'a Miura sheet has one degree of freedom: it opens with one motion'),
        bi('база журавля жёстко не складывается: бумага по дороге изгибается', 'the crane’s base does not fold rigidly: the paper bends on the way'),
      ],
    },
  ],
  inTab: designInTab(DESIGN_TASKS, [
    bi('Модель над заданиями показывает задания по очереди; переключайтесь между ними кнопками с номерами.', 'The model above the tasks shows the tasks one by one; switch between them with the numbered buttons.'),
    bi('Задание засчитывается, как только модель видит нужный результат: построенный узор или сложенный лист.', 'A task counts as soon as the model sees the result it needs: the built pattern or the folded sheet.'),
    bi('Вопросы ниже отвечаются как обычные вопросы с выбором ответа.', 'The questions below are answered like ordinary multiple-choice questions.'),
  ]),
};
