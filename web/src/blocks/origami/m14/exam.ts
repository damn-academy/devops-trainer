// The exam of module 14 «Проектирование по дереву: круги и реки». Design
// tasks run in fold.design in the exam tab (Exam.inTab): packing a tree that
// the lessons did not show (critical), finding the overlapping pair in a
// given packing and computing the scale of a given placement; quiz tasks ask
// for flap lengths in centimetres, molecules, and one thing beyond the
// course. Every task has two variants (pool), so a retake after 24 hours
// gets another one.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { designExamTask, designInTab } from '../../../engine/fold/design/exam';
import type { DesignTask } from '../../../engine/fold/design/types';
import { mcq, multi, options } from './kit';
import { EX_LONG, EX_LONG_CORNERS, EX_TAIL, H, H_CROWDED, STAR5, STAR5_CENTRE, STAR5_CROWDED } from './trees';

const PACK: DesignTask[] = [
  {
    kind: 'pack',
    id: 'origami.exam.m14.pack-tail',
    prompt: bi(
      'Упакуйте птицу с головой и двумя крыльями длины 1 и хвостом длины 2, которые растут из одной точки. Масштаб должен быть не меньше 0,34, перекрытий быть не должно.',
      'Pack a bird whose head and two wings of length 1 and a tail of length 2 grow from one point. The scale must be at least 0.34, with no overlaps.',
    ),
    tree: EX_TAIL,
    minScale: 0.34,
  },
  {
    kind: 'pack',
    id: 'origami.exam.m14.pack-long',
    prompt: bi(
      'Упакуйте зверя с четырьмя ногами длины 1 и длинным туловищем длины 2. Масштаб должен быть не меньше 0,26, перекрытий быть не должно.',
      'Pack an animal with four legs of length 1 and a long body of length 2. The scale must be at least 0.26, with no overlaps.',
    ),
    tree: EX_LONG,
    minScale: 0.26,
  },
];

const OVERLAP: DesignTask[] = [
  {
    kind: 'find-overlap',
    id: 'origami.exam.m14.overlap-star5',
    prompt: bi('В упаковке пяти одинаковых клапанов из одной точки одна пара кругов перекрывается. Щёлкните по этой паре.', 'In a packing of five equal flaps from one point one pair of circles overlaps. Click that pair.'),
    tree: STAR5,
    placement: STAR5_CROWDED,
  },
  {
    kind: 'find-overlap',
    id: 'origami.exam.m14.overlap-h',
    prompt: bi('В упаковке зверя с четырьмя ногами и туловищем одна пара кругов вместе с рекой туловища не помещается. Щёлкните по этой паре.', 'In a packing of a four-legged animal with a body, one pair of circles together with the river of the body does not fit. Click that pair.'),
    tree: H,
    placement: H_CROWDED,
  },
];

const SCALE: DesignTask[] = [
  {
    kind: 'scale',
    id: 'origami.exam.m14.scale-star5',
    prompt: bi('Пять одинаковых клапанов из одной точки стоят в четырёх углах и в центре листа. Введите масштаб этой упаковки с точностью до сотых.', 'Five equal flaps from one point stand in the four corners and the centre of the sheet. Enter the scale of this packing to two decimals.'),
    tree: STAR5,
    placement: STAR5_CENTRE,
  },
  {
    kind: 'scale',
    id: 'origami.exam.m14.scale-long',
    prompt: bi('Зверь с ногами длины 1 и туловищем длины 2 стоит ногами в углах листа, передние ноги внизу. Введите масштаб этой упаковки с точностью до сотых.', 'An animal with legs of length 1 and a body of length 2 stands with its legs in the corners of the sheet, front legs at the bottom. Enter the scale of this packing to two decimals.'),
    tree: EX_LONG,
    placement: EX_LONG_CORNERS,
  },
];

const DESIGN_TASKS: DesignTask[] = [...PACK, ...OVERLAP, ...SCALE];

const lengthTasks: ExamTask[] = [
  {
    id: 'len-a',
    weight: 15,
    pool: 'len',
    kind: 'quiz',
    item: mcq(
      'origami.q.m14-exam-len-a',
      bi('Масштаб базы 0,2, хвост в дереве длины 2,5, квадрат со стороной 30\u00a0см. Какой длины выйдет хвост на сложенной базе?', 'The scale of the base is 0.2, the tail in the tree has length 2.5, and the square has a 30\u00a0cm side. How long will the tail be on the folded base?'),
      options(
        [bi('15\u00a0см', '15\u00a0cm'), bi('0,2 × 2,5 = 0,5 стороны, а половина от 30\u00a0см — 15\u00a0см.', '0.2 × 2.5 = 0.5 of the side, and half of 30\u00a0cm is 15\u00a0cm.')],
        [bi('6\u00a0см', '6\u00a0cm'), bi('6\u00a0см получил бы клапан длины 1: 0,2 × 30\u00a0см. Хвост длиннее в 2,5 раза.', 'A flap of length 1 would get 6\u00a0cm: 0.2 × 30\u00a0cm. The tail is 2.5 times longer.')],
        [bi('7,5\u00a0см', '7.5\u00a0cm'), bi('Это четверть стороны; масштаб и длину нужно перемножить: 0,2 × 2,5 = 0,5.', 'That is a quarter of the side; the scale and the length must be multiplied: 0.2 × 2.5 = 0.5.')],
      ),
      ['origami.scale-of-base'],
    ),
  },
  {
    id: 'len-b',
    weight: 15,
    pool: 'len',
    kind: 'quiz',
    item: mcq(
      'origami.q.m14-exam-len-b',
      bi('Масштаб базы 0,3, нога в дереве длины 1,5, квадрат со стороной 20\u00a0см. Какой длины выйдет нога на сложенной базе?', 'The scale of the base is 0.3, the leg in the tree has length 1.5, and the square has a 20\u00a0cm side. How long will the leg be on the folded base?'),
      options(
        [bi('9\u00a0см', '9\u00a0cm'), bi('0,3 × 1,5 = 0,45 стороны, а 0,45 от 20\u00a0см — 9\u00a0см.', '0.3 × 1.5 = 0.45 of the side, and 0.45 of 20\u00a0cm is 9\u00a0cm.')],
        [bi('6\u00a0см', '6\u00a0cm'), bi('6\u00a0см получил бы клапан длины 1. Нога длиннее в полтора раза.', 'A flap of length 1 would get 6\u00a0cm. The leg is one and a half times longer.')],
        [bi('30\u00a0см', '30\u00a0cm'), bi('Длину дерева умножили на сторону без масштаба; клапан не может быть длиннее стороны листа.', 'The tree length was multiplied by the side without the scale; a flap cannot be longer than the side of the sheet.')],
      ),
      ['origami.scale-of-base'],
    ),
  },
];

const moleculeTask: ExamTask = {
  id: 'molecule',
  weight: 10,
  kind: 'quiz',
  item: multi(
    'origami.q.m14-exam-molecule',
    bi('Какие утверждения об универсальной молекуле Ланга верны?', 'Which statements about Lang’s universal molecule are true?'),
    [
      { id: 'a', text: bi('Стороны многоугольника сдвигают внутрь на одинаковое расстояние, и вершины движутся по биссектрисам.', 'The sides of the polygon move inward by the same distance, and the vertices move along the bisectors.'), correct: true, why: bi('Следы вершин и становятся складками-хребтами.', 'The traces of the vertices become the ridge creases.') },
      { id: 'b', text: bi('Если путь между несоседними вершинами становится активным, многоугольник распадается по нему на два.', 'If the path between non-neighbouring vertices becomes active, the polygon splits along it in two.'), correct: true, why: bi('Каждую часть затем сжимают дальше тем же способом.', 'Each part is then shrunk further the same way.') },
      { id: 'c', text: bi('Для треугольника она даёт молекулу «заячье ухо».', 'For a triangle it gives the rabbit-ear molecule.'), correct: true, why: bi('Сдвинутый внутрь треугольник стягивается в центр вписанной окружности по биссектрисам.', 'A triangle moved inward shrinks along its bisectors to the centre of the inscribed circle.') },
      { id: 'd', text: bi('Она работает только для многоугольников, у которых все стороны равны.', 'It works only for polygons whose sides are all equal.'), why: bi('Стороны активного многоугольника зависят от длин клапанов и бывают любыми; молекула строится для любого выпуклого активного многоугольника.', 'The sides of an active polygon depend on the flap lengths and can be anything; the molecule is built for any convex active polygon.') },
    ],
    ['origami.molecule'],
  ),
};

const beyondTasks: ExamTask[] = [
  {
    id: 'beyond-a',
    weight: 15,
    beyond: true,
    pool: 'beyond',
    kind: 'quiz',
    item: mcq(
      'origami.q.m14-exam-fin',
      bi(
        'Рыбе нужен спинной плавник, который растёт из середины туловища, а не из его концов. В уроках листья росли только из развилок. Как записать такую рыбу деревом, чтобы метод кругов и рек дал плавник?',
        'A fish needs a dorsal fin growing from the middle of its body rather than from its ends. In the lessons leaves grew only from branchings. How do you write such a fish as a tree so that the circle and river method gives the fin?',
      ),
      options(
        [bi('Разбить палочку туловища точкой посередине на две и вырастить из этой новой развилки лист плавника.', 'Split the body stick in two with a point in the middle and grow the fin’s leaf from this new branching.'), bi('Развилку можно поставить в любое место палочки; туловище станет двумя внутренними палочками и двумя реками, а плавник получит свой круг.', 'A branching can go anywhere on a stick; the body becomes two inner sticks and two rivers, and the fin gets its own circle.')],
        [bi('Никак: метод кругов и рек выращивает клапаны только из концов палочек, поэтому плавник придётся сложить отдельно и приклеить.', 'There is no way: the circle and river method grows flaps only from the ends of sticks, so the fin would have to be folded separately and glued on.'), bi('Метод позволяет поставить развилку где угодно; клеить ничего не нужно.', 'The method allows a branching anywhere; nothing needs gluing.')],
        [bi('Сделать туловище листом и упаковать его круг в центр листа.', 'Make the body a leaf and pack its circle in the centre of the sheet.'), bi('Лист даёт кончик клапана, а туловище — это отрезок оси между развилками; плавник так не появится.', 'A leaf gives the tip of a flap, while the body is a stretch of axis between branchings; the fin would not appear this way.')],
      ),
      ['origami.tree', 'origami.river'],
    ),
  },
  {
    id: 'beyond-b',
    weight: 15,
    beyond: true,
    pool: 'beyond',
    kind: 'quiz',
    item: mcq(
      'origami.q.m14-exam-two-sheets',
      bi(
        'У модели двадцать клапанов, и масштаб упаковки вышел 0,08: из квадрата в 25\u00a0см ноги получатся по 2\u00a0см. Какое решение проектировщики применяют в таких случаях, кроме листа побольше?',
        'A model has twenty flaps, and the scale of its packing came out at 0.08: from a 25\u00a0cm square the legs will be 2\u00a0cm long. What do designers do in such cases besides taking a bigger sheet?',
      ),
      options(
        [bi('Объединяют короткие близкие клапаны в один, который потом разрезают складками, или проектируют модель из двух листов, соединённых без клея.', 'Merge short neighbouring flaps into one that is later split by folds, or design the model from two sheets joined without glue.'), bi('Меньше листьев в дереве — больше масштаб; второй лист делит дерево на два дерева поменьше.', 'Fewer leaves in the tree mean a larger scale; a second sheet splits the tree into two smaller trees.')],
        [bi('Растягивают бумагу после мокрого складывания.', 'Stretch the paper after wet folding.'), bi('Бумага не растягивается настолько, чтобы изменить масштаб; мокрое складывание помогает лепке, а не длине.', 'Paper does not stretch enough to change the scale; wet folding helps shaping, not length.')],
        [bi('Ставят круги с перекрытием: клапаны выйдут длиннее.', 'Let circles overlap: the flaps come out longer.'), bi('Перекрытие наоборот укорачивает клапаны: бумаги на них не хватает.', 'An overlap shortens the flaps instead: there is not enough paper for them.')],
      ),
      ['origami.scale-of-base', 'origami.tree'],
    ),
  },
];

const how = [
  bi('Задачи проектирования решаются на листе над списком задач: перетаскивайте круги, щёлкайте по парам и вводите числа там, где задача этого просит.', 'Design tasks are solved on the sheet above the list of tasks: drag circles, click pairs and type numbers where the task asks for them.'),
  bi('Задача засчитывается, как только лист показывает выполненную цель; результат сохраняется сразу.', 'A task counts as soon as the sheet shows the goal met; the result is saved at once.'),
  bi('Остальные задачи — вопросы с выбором ответа под листом.', 'The other tasks are multiple-choice questions under the sheet.'),
];

export const M14_EXAM: Exam = {
  id: 'origami.exam.m14',
  block: 'origami',
  title: bi('Экзамен модуля 14: проектирование по дереву', 'Module 14 exam: tree method design'),
  intro: bi(
    'Вы упаковываете новое дерево, находите ошибку в чужой упаковке, считаете масштаб и отвечаете на вопросы о методе кругов и рек. Упаковка дерева обязательна. Экзамен засчитан при 70 баллах из 100.',
    'You pack a new tree, find a mistake in someone else’s packing, compute a scale and answer questions about the circle and river method. Packing the tree is required. The exam passes with 70 points of 100.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    ...PACK.map((t) => designExamTask(t, { weight: 30, critical: true, pool: 'pack', label: bi('Упаковка без перекрытий с нужным масштабом', 'A packing without overlaps at the required scale') })),
    ...OVERLAP.map((t) => designExamTask(t, { weight: 15, pool: 'overlap', label: bi('Найдена перекрытая пара кругов', 'The overlapping pair of circles found') })),
    ...SCALE.map((t) => designExamTask(t, { weight: 15, pool: 'scale', label: bi('Масштаб посчитан верно', 'The scale computed correctly') })),
    ...lengthTasks,
    moleculeTask,
    ...beyondTasks,
  ],
  explain: [
    {
      id: 'e-circle',
      prompt: bi('Коллега спрашивает: «Почему клапану длины L нужна бумага в круге радиуса L, а не в квадрате или полосе?»', 'A colleague asks: “Why does a flap of length L need the paper in a circle of radius L rather than a square or a strip?”'),
      keyPoints: [
        bi('складывание не увеличивает расстояний между точками бумаги', 'folding never increases distances between points of the paper'),
        bi('вся бумага клапана на базе лежит не дальше L от его кончика', 'all the paper of the flap lies within L of its tip on the base'),
        bi('значит, на листе она тоже лежит не дальше L от точки-кончика, то есть в круге', 'so on the sheet it also lies within L of the tip point, that is, in a circle'),
      ],
      pool: 'explain',
    },
    {
      id: 'e-fit',
      prompt: bi('Коллега спрашивает: «Зачем нажимать „Подобрать“ несколько раз с разных начальных расстановок, если программа и так ищет наибольший масштаб?»', 'A colleague asks: “Why press ‘Fit’ several times from different starting arrangements if the program already looks for the largest scale?”'),
      keyPoints: [
        bi('подбор — численная оптимизация, которая движется от начальной расстановки', 'fitting is numerical optimisation that moves from the starting arrangement'),
        bi('у задачи много локальных вершин, и поиск останавливается на ближайшей', 'the problem has many local peaks, and the search stops at the nearest one'),
        bi('разные начала дают разные масштабы, и лучшую из попыток выбирают с учётом симметрии', 'different starts give different scales, and the best try is chosen with symmetry in mind'),
      ],
      pool: 'explain',
    },
  ],
  inTab: designInTab(DESIGN_TASKS, how),
};
