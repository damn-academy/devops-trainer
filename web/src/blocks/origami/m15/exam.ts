// The exam of module 15 «Box pleating»: design tasks in fold.design in the
// exam tab (Exam.inTab; a grid layout of an unfamiliar tree, critical, and a
// graft), quiz tasks on the scale, a layout error and the 22.5° system, and a
// beyond-the-course task answered from the Box Pleating Studio documentation.
// Pools give a retake after 24 hours another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { designExamTask, designInTab } from '../../../engine/fold/design/exam';
import type { DesignTask } from '../../../engine/fold/design/types';
import { mcq, options } from '../m14/kit';

const GRID_LIZARD: DesignTask = {
  kind: 'grid-pack',
  id: 'origami.exam.m15.grid-lizard',
  prompt: bi('Разложите на сетке 16 × 16 клапаны ящерицы: голову, хвост и четыре лапы, без наложений квадратов и рек.', 'Lay out the lizard’s flaps on a 16 × 16 grid: the head, the tail and four legs, with no overlapping squares or rivers.'),
  tree: 'lizard',
  grid: 16,
};

const GRID_DEER: DesignTask = {
  kind: 'grid-pack',
  id: 'origami.exam.m15.grid-deer',
  prompt: bi('Разложите на сетке 16 × 16 клапаны оленя: голову с рогами, хвост и четыре ноги, без наложений квадратов и рек.', 'Lay out the deer’s flaps on a 16 × 16 grid: the head with antlers, the tail and four legs, with no overlapping squares or rivers.'),
  tree: 'deer',
  grid: 16,
};

const GRAFT_2: DesignTask = {
  kind: 'graft',
  id: 'origami.exam.m15.graft-2',
  prompt: bi('Вставьте в узор базы две полосы шириной в одну клетку, чтобы база получила две лишние ступеньки.', 'Insert two strips one cell wide into the base’s pattern so that the base gets two extra pleats.'),
  strips: 2,
  width: 1,
};

const GRAFT_3: DesignTask = {
  kind: 'graft',
  id: 'origami.exam.m15.graft-3',
  prompt: bi('Вставьте в узор базы три полосы шириной в одну клетку, чтобы база получила три лишние ступеньки.', 'Insert three strips one cell wide into the base’s pattern so that the base gets three extra pleats.'),
  strips: 3,
  width: 1,
};

const DESIGN_TASKS: DesignTask[] = [GRID_LIZARD, GRID_DEER, GRAFT_2, GRAFT_3];

const quizTask = (id: string, weight: number, item: ReturnType<typeof mcq>, o: { pool?: string; beyond?: boolean } = {}): ExamTask => ({
  id,
  weight,
  ...(o.pool ? { pool: o.pool } : {}),
  ...(o.beyond ? { beyond: true } : {}),
  kind: 'quiz',
  item,
});

const SCALE_A = mcq(
  'origami.q.m15-exam-scale-a',
  bi('На сетке клапаны стоят в узлах (2, 14) и (12, 8), путь между ними по дереву — 5 единиц. Каков наибольший масштаб без наложения?', 'On the grid the flaps stand at nodes (2, 14) and (12, 8), and the path between them along the tree is 5 units. What is the largest scale without overlap?'),
  options(
    [bi('2', '2'), bi('max(10, 6) = 10, и 10 ≥ 5·m даёт m ≤ 2.', 'max(10, 6) = 10, and 10 ≥ 5·m gives m ≤ 2.')],
    [bi('≈ 2,33', '≈ 2.33'), bi('Это √136/5 — расстояние для кругов, а не для квадратов.', 'That is √136/5, the distance for circles, not for squares.')],
    [bi('3,2', '3.2'), bi('16/5 — сумма разностей, квадраты при этом наложатся.', '16/5 uses the sum of differences; the squares would overlap.')],
  ),
  ['origami.box-pleating'],
);

const SCALE_B = mcq(
  'origami.q.m15-exam-scale-b',
  bi('На сетке клапаны стоят в узлах (0, 0) и (9, 12), путь между ними по дереву — 6 единиц. Каков наибольший масштаб без наложения?', 'On the grid the flaps stand at nodes (0, 0) and (9, 12), and the path between them along the tree is 6 units. What is the largest scale without overlap?'),
  options(
    [bi('2', '2'), bi('max(9, 12) = 12, и 12 ≥ 6·m даёт m ≤ 2.', 'max(9, 12) = 12, and 12 ≥ 6·m gives m ≤ 2.')],
    [bi('2,5', '2.5'), bi('15/6 — обычное расстояние, подходящее для кругов.', '15/6 is the ordinary distance, which fits circles.')],
    [bi('3,5', '3.5'), bi('21/6 — сумма разностей, квадраты наложатся.', '21/6 uses the sum of differences; the squares would overlap.')],
  ),
  ['origami.box-pleating'],
);

const LAYOUT_ERROR = mcq(
  'origami.q.m15-exam-layout',
  bi(
    'Ученик разложил шесть одинаковых клапанов длины 4 на сетке 16 × 16: четыре в углах и два в центре листа на расстоянии 4 клеток друг от друга. Все клапаны растут из одной точки, а масштаб равен одной клетке на единицу дерева. Сложенная база не получилась. В чём ошибка?',
    'A learner laid out six identical flaps of length 4 on a 16 × 16 grid: four in the corners and two in the centre of the sheet, 4 cells apart. All flaps grow from one point, and the scale is one cell per tree unit. The folded base did not work out. What is the mistake?',
  ),
  options(
    [bi('Два центральных клапана перекрываются: каждому нужен квадрат с полустороной 4, а между узлами всего 4 клетки при требуемых 8.', 'The two central flaps overlap: each needs a square of half-side 4, and the nodes are only 4 cells apart where 8 are needed.'), bi('Для двух клапанов длины 4 путь между листовыми узлами по дереву не короче 8, и при масштабе 1 узлы должны стоять не ближе 8 клеток друг от друга.', 'For two flaps of length 4 the tree path between the leaf nodes is at least 8, and at scale 1 the nodes must stand at least 8 cells apart.')],
    [bi('Клапаны нельзя ставить в углы: угловой клапан всегда толще краевого.', 'Flaps cannot go into corners: a corner flap is always thicker than an edge flap.'), bi('Наоборот, угол — самое экономное место для длинного клапана.', 'On the contrary, a corner is the most economical place for a long flap.')],
    [bi('Сетка 16 × 16 не подходит для шести клапанов, нужна 22,5°.', 'A 16 × 16 grid does not suit six flaps; a 22.5° grid is needed.'), bi('Число клапанов не определяет систему; ошибка в расстоянии между двумя узлами.', 'The number of flaps does not decide the system; the mistake is in the distance between two nodes.')],
  ),
  ['origami.box-pleating', 'origami.pleat-flap'],
);

const T225 = mcq(
  'origami.q.m15-exam-225',
  bi('Почему точку на стороне квадрата на расстоянии √2 − 1 ≈ 0,4142 от угла нельзя найти делением стороны на равные части, но можно получить в проекте 22,5°?', 'Why can a point on the side of a square at √2 − 1 ≈ 0.4142 from the corner not be found by dividing the side into equal parts, yet be obtained in a 22.5° design?'),
  options(
    [bi('Это иррациональная доля стороны, а складка по биссектрисе угла 45° попадает в неё точно.', 'It is an irrational fraction of the side, and a fold along the bisector of a 45° angle hits it exactly.'), bi('Деление на равные части даёт только рациональные доли; биссектриса угла 45° при вершине квадрата пересекает противоположную сторону в точке tg 22,5° = √2 − 1.', 'Division into equal parts gives only rational fractions; the bisector of a 45° angle at a corner of the square crosses the opposite side at tan 22.5° = √2 − 1.')],
    [bi('Её можно найти делением стороны на 1000 равных частей: деление точное, просто складывать так долго и неудобно.', 'It can be found by dividing the side into 1000 equal parts: the division is exact, it is just slow and awkward to fold.'), bi('Никакое деление на равные части не даст иррационального числа точно.', 'No division into equal parts gives an irrational number exactly.')],
    [bi('В проекте 22,5° её тоже нельзя построить, её ставят на глаз.', 'It cannot be built in a 22.5° design either; it is placed by eye.'), bi('Точка строится точно одной складкой по биссектрисе.', 'The point is built exactly with one fold along a bisector.')],
  ),
  ['origami.22-5-grid'],
);

const BEYOND = mcq(
  'origami.q.m15-exam-beyond',
  bi(
    'Курс не разбирал, как сеточные проекты экономят бумагу растягивающими вставками. Найдите в документации или описании Box Pleating Studio (https://bp-studio.github.io/, https://github.com/MuTsunTsai/box-pleating-studio), какие вставки программа предлагает для повышения экономичности бумаги.',
    'The course did not cover how grid designs save paper with stretch gadgets. Find in the documentation or description of Box Pleating Studio (https://bp-studio.github.io/, https://github.com/MuTsunTsai/box-pleating-studio) which gadgets the program offers to improve paper efficiency.',
  ),
  options(
    [bi('Узоры Камии и GOPS', 'Kamiya patterns and GOPS'), bi('Описание программы называет растягивающие вставки, узоры Камии и GOPS, способом повысить экономичность бумаги.', 'The program’s description names stretching gadgets, Kamiya patterns and GOPS, as a way to improve paper efficiency.')],
    [bi('Молекулы Хузиты — Жюстина', 'Huzita–Justin molecules'), bi('Аксиомы Хузиты — Жюстина описывают построения складками, а не вставки для экономии бумаги.', 'The Huzita–Justin axioms describe constructions by folding, not gadgets that save paper.')],
    [bi('Складка Миуры', 'The Miura fold'), bi('Складка Миуры — тесселяция для развёртываемых конструкций, к сеточным базам она не относится.', 'The Miura fold is a tessellation for deployable structures and has nothing to do with grid bases.')],
  ),
  ['origami.box-pleating'],
);

export const M15_EXAM: Exam = {
  id: 'origami.exam.m15',
  block: 'origami',
  title: bi('Экзамен модуля 15. Box pleating', 'Module 15 exam. Box pleating'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы проектировать на сетке: разложить клапаны незнакомого дерева без наложений, вставить полосы прививки, посчитать масштаб, найти ошибку в чужой раскладке и объяснить, чем система 22,5° отличается от сетки 45°. Раскладка на сетке обязательна. Проходной балл — 70 из 100; при неудаче через сутки откроется пересдача с другим вариантом.',
    'The exam checks whether you can design on the grid: lay out the flaps of an unfamiliar tree without overlaps, insert grafted strips, compute a scale, find the mistake in someone else’s layout and explain how the 22.5° system differs from the 45° grid. The grid layout is required. The pass mark is 70 of 100; after a failure a retake with another variant opens a day later.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    designExamTask(GRID_LIZARD, { weight: 35, critical: true, pool: 'grid', label: bi('Клапаны ящерицы разложены на сетке без наложений', 'The lizard’s flaps are laid out on the grid without overlaps') }),
    designExamTask(GRID_DEER, { weight: 35, critical: true, pool: 'grid', label: bi('Клапаны оленя разложены на сетке без наложений', 'The deer’s flaps are laid out on the grid without overlaps') }),
    designExamTask(GRAFT_2, { weight: 15, pool: 'graft', label: bi('Вставлены две полосы прививки', 'Two grafted strips are inserted') }),
    designExamTask(GRAFT_3, { weight: 15, pool: 'graft', label: bi('Вставлены три полосы прививки', 'Three grafted strips are inserted') }),
    quizTask('origami.exam.m15.scale-a', 15, SCALE_A, { pool: 'scale' }),
    quizTask('origami.exam.m15.scale-b', 15, SCALE_B, { pool: 'scale' }),
    quizTask('origami.exam.m15.layout', 10, LAYOUT_ERROR),
    quizTask('origami.exam.m15.225', 10, T225),
    quizTask('origami.exam.m15.beyond', 15, BEYOND, { beyond: true }),
  ],
  explain: [
    {
      id: 'origami.exam.m15.x-why-grid',
      prompt: bi('Объясните, почему проектировщик выбирает box pleating, хотя упаковка кругов для того же дерева даёт базу крупнее.', 'Explain why a designer chooses box pleating although circle packing gives a larger base for the same tree.'),
      keyPoints: [
        bi('Опорные точки на сетке находятся делением стороны пополам, без вычислений.', 'Reference points on the grid are found by halving the edge, without calculation.'),
        bi('Узор регулярен и складывается целиком по повторяющимся кускам.', 'The pattern is regular and collapses as a whole from repeating pieces.'),
        bi('Клапаны выходят ровными полосами, их легко сузить и разделить.', 'Flaps come out as even strips that are easy to narrow and split.'),
        bi('Цена — квадрат больше круга, поэтому масштаб немного меньше.', 'The price is that a square is larger than a circle, so the scale is a little smaller.'),
      ],
      pool: 'why',
    },
    {
      id: 'origami.exam.m15.x-colour',
      prompt: bi('Объясните, как спланировать белые клыки у тёмной модели из двухцветного листа.', 'Explain how to plan white fangs on a dark model folded from two-coloured paper.'),
      keyPoints: [
        bi('Видимая сторона зависит от чётности переворотов слоя в этом месте.', 'The visible side depends on the parity of the layer’s turnovers at that place.'),
        bi('Клапан клыка выворачивают, чтобы он перевернулся один лишний раз.', 'The fang flap is reversed so that it turns over one extra time.'),
        bi('Для выворота у края клапана нужен запас бумаги.', 'The reversal needs spare paper at the flap’s edge.'),
        bi('Запас обычно добавляют полосой прививки.', 'The spare paper is usually added with a grafted strip.'),
      ],
      pool: 'why',
    },
  ],
  inTab: designInTab(DESIGN_TASKS, [
    bi('Задания на проектирование открываются в виджете над списком задач; каждое засчитывается, как только раскладка или прививка выполнены.', 'The design tasks open in the widget above the task list; each counts as soon as the layout or the graft is done.'),
    bi('Задания с вариантами ответа решаются под виджетом, как в квизах модулей.', 'Tasks with answer options are solved below the widget, as in the module quizzes.'),
  ]),
};

export const M15_EXAMS: Exam[] = [M15_EXAM];
