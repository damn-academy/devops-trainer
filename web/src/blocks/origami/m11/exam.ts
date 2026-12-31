// The exam of module 11 «Криволинейные складки». Every scored task has
// variants (pools), so a retake after 24 hours draws other ones; one variant of
// the hypar and of the circles pool is a picture question on the exam board:
//   developable  which surfaces can be bent from a sheet (20)
//   crease       what happens to the paper and its rulings at a curved crease
//                (25, critical)
//   hypar        reading a hypar crease pattern, drawn or described (20)
//   circles      predicting the 3D result of a concentric-circles pattern,
//                drawn or described (25)
//   beyond       the folded crease is more curved in space than the drawn one
//                (Fuchs and Tabachnikov), which the lessons do not show (10)
// Weights of one variant sum to 100; pass 0.7 plus the critical task.
//
// The fold-engine task of this module (fold.sim: fold a hypar pattern to a
// saddle and read the fold angle) is kept below as data, M11_EXAM_FOLD_TASKS,
// and is not wired into the exam: fold.sim is not among the graded widgets of
// P14's exam board (request R-P14-2 lists fold.task, fold.predict, fold.cp,
// fold.construct, fold.assembly, fold.design), and the platform's ExamTask has
// no widget kind yet (R-P14-3). When the board accepts fold.sim, P8 adds the
// task through P14's adapter; the quiz part passes on its own until then.

import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { bi, mcq, multi, opt, options } from './shared';
import { toExam } from '../exams/adapter';
import type { FoldTask } from '../exams/types';
import { after, dia, no, pickTask, yes } from '../pick-kit';

const q = (id: string, pool: string, weight: number, item: QuizItem, extra: { critical?: true; beyond?: true } = {}): ExamTask => ({
  id,
  pool,
  weight,
  kind: 'quiz',
  item,
  ...extra,
});

// ── developable surfaces ──

const DEV_A = multi(
  'origami.q.m11-exam-dev-a',
  bi(
    'Мастерская получила заказ на четыре изделия, каждое из одного листа плотной бумаги без складок, клея внахлёст и растяжения. Какие изделия можно сделать? Отметьте все.',
    'A workshop has an order for four items, each from one sheet of heavy paper without creases, overlapping glue or stretching. Which items can be made? Mark all of them.',
  ),
  [
    opt('shade', true, bi('Абажур в форме усечённого конуса', 'A lampshade shaped as a truncated cone'), bi('Усечённый конус разворачивается в часть кольца, и его вырезают из листа целиком.', 'A truncated cone unrolls into part of a ring and is cut from the sheet in one piece.')),
    opt('tube', true, bi('Тубус для чертежей', 'A tube for drawings'), bi('Боковая поверхность цилиндра разворачивается в прямоугольник.', 'The side of a cylinder unrolls into a rectangle.')),
    opt('globe', false, bi('Полушарие для глобуса', 'A hemisphere for a globe'), bi('Сферу нельзя развернуть на плоскость без растяжения: глобусы клеят из многих узких долек.', 'A sphere cannot be unrolled onto a plane without stretching: globes are glued from many narrow gores.')),
    opt('saddle', false, bi('Седловидная крыша для макета', 'A saddle roof for a model'), bi('Седло гиперболического параболоида неразвёртывающееся, хотя на нём и лежат прямые: гладкий лист его не повторит.', 'The saddle of a hyperbolic paraboloid is not developable, even though straight lines lie on it: a smooth sheet cannot reproduce it.')),
  ],
  ['origami.developable-surface'],
  bi('Из листа без растяжения получаются только развёртывающиеся поверхности: цилиндр, конус, плоскость и их сочетания.', 'Without stretching, a sheet makes only developable surfaces: cylinders, cones, planes and their combinations.'),
);

const DEV_B = mcq(
  'origami.q.m11-exam-dev-b',
  bi(
    'Вы хотите обернуть подарок листом бумаги так, чтобы нигде не было морщин и складок. Какую коробку можно так обернуть по её изогнутой поверхности?',
    'You want to wrap a present in a sheet of paper with no wrinkles or creases anywhere. Which box can be wrapped like this over its curved surface?',
  ),
  options(
    bi('Круглую коробку, если обернуть только её боковую стенку.', 'A round box, if only its side wall is wrapped.'),
    [
      bi('Мяч в подарочной сетке.', 'A ball in a gift net.'),
      bi('Сфера неразвёртывающаяся, поэтому на мяче бумага обязательно пойдёт морщинами.', 'A sphere is not developable, so on a ball the paper is bound to wrinkle.'),
    ],
    [
      bi('Коробку-седло, похожую на гипар, если обернуть её целиком одним листом.', 'A saddle-shaped box like a hypar, wrapped whole in one sheet.'),
      bi('Седло неразвёртывающееся: даже гипару, чтобы приблизиться к нему, нужны мелкие лишние складки.', 'A saddle is not developable: even the hypar needs small extra creases to approach it.'),
    ],
  ),
  ['origami.developable-surface'],
  bi('Боковая стенка круглой коробки — цилиндр, развёртывающаяся поверхность, а мяч и седло к таким не относятся.', 'The side wall of a round box is a cylinder, a developable surface, while a ball and a saddle are not.'),
);

// ── what happens at a curved crease (critical) ──

const CREASE_A = mcq(
  'origami.q.m11-exam-crease-a',
  bi(
    'Полоска сложена по дуге долиной. Что верно о бумаге по обе стороны складки?',
    'A strip is folded along an arc as a valley. What is true of the paper on both sides of the crease?',
  ),
  options(
    bi(
      'Обе половины изогнуты в противоположные стороны относительно лицевой стороны, и каждая состоит из прямых линейчатых линий, которые подходят к складке.',
      'Both halves bend in opposite senses relative to the front side, and each is made of straight rulings that reach the crease.',
    ),
    [
      bi('Одна половина изогнута, а другая осталась плоской.', 'One half is bent and the other has stayed flat.'),
      bi('Если одна половина осталась плоской, вторая может примкнуть к ней вдоль кривой, только не сложившись, и складки не будет. Сложенная кривая складка изгибает обе половины.', 'If one half stays flat, the other can join it along the curve only without folding, and there is no crease. A folded curved crease bends both halves.'),
    ],
    [
      bi('Обе половины изогнуты в одну сторону, как две ложки, вложенные одна в другую.', 'Both halves bend the same way, like two spoons nested inside each other.'),
      bi('Так было бы без складки. У сложенной кривой складки половины изгибаются в противоположные стороны относительно лицевой стороны.', 'That would be the case without a crease. At a folded curved crease the halves bend in opposite senses relative to the front side.'),
    ],
    [
      bi('Обе половины плоские, а складка в объёме выпрямилась.', 'Both halves are flat, and the crease has straightened in 3D.'),
      bi('Сложенная кривая складка не выпрямляется: в объёме она изогнута, а потому и бумага рядом с ней изогнута.', 'A folded curved crease does not straighten: in 3D it is curved, and so the paper next to it is bent.'),
    ],
  ),
  ['origami.curved-crease', 'origami.ruling'],
  bi(
    'У кривой складки бумага изгибается с обеих сторон и в противоположные стороны, а прямыми остаются только линейчатые линии.',
    'At a curved crease the paper bends on both sides and in opposite senses, and only the rulings stay straight.',
  ),
);

const CREASE_B = mcq(
  'origami.q.m11-exam-crease-b',
  bi(
    'Вы хотите, чтобы после складывания кривой складки одна из половин листа осталась идеально плоской, а вторая изогнулась. Что получится?',
    'You want one half of the sheet to stay perfectly flat after folding a curved crease while the other bends. What will happen?',
  ),
  options(
    bi('Так не выйдет: обе половины изогнутся, потому что складка в объёме кривая и уводит бумагу из плоскости с обеих сторон.', 'It will not work: both halves bend, because the crease is curved in 3D and takes the paper out of the plane on both sides.'),
    [
      bi('Получится, если сложить складку горой, а не долиной.', 'It works if the crease is folded as a mountain rather than a valley.'),
      bi('Гора — та же складка, только с другой стороны листа; обе половины изгибаются и в этом случае.', 'A mountain is the same crease seen from the other side of the sheet; both halves bend in this case too.'),
    ],
    [
      bi('Получится, если прижать плоскую половину к столу.', 'It works if the flat half is pressed to the table.'),
      bi('Прижатая половина не даст кривой складке сложиться: бумага сомнётся заломами.', 'A pressed half does not let the curved crease fold: the paper crumples into kinks.'),
    ],
  ),
  ['origami.curved-crease', 'origami.developable-surface'],
  bi(
    'Сложенная кривая складка остаётся кривой в пространстве, и бумага по обе её стороны изгибается вслед за ней.',
    'A folded curved crease stays curved in space, and the paper on both of its sides bends after it.',
  ),
);

// ── reading a hypar pattern ──

const HYPAR_A: FoldTask = pickTask('hypar-a', {
  weight: 20,
  pool: 'hypar',
  title: bi('Что получится из этого узора', 'What this pattern becomes'),
  goal: bi('Форма сложенного узора выбрана верно.', 'The shape of the folded pattern is chosen correctly.'),
  concepts: ['origami.hypar'],
  prompt: bi('На квадрате намечены вложенные квадраты, которые чередуются горой и долиной, и обе диагонали. Все складки собрали в пучок и отпустили. Что получится?', 'Nested squares alternating mountain and valley and both diagonals are creased on a square. All the creases were gathered into a bundle and let go. What will result?'),
  figure: after('origami.model.hypar', 3),
  options: [
    yes({ text: bi('Седло: два противоположных угла поднимутся, два других опустятся.', 'A saddle: two opposite corners go up, the other two go down.') }, bi('Это узор гипара. Гармошки четырёх сторон не могут сойтись на диагоналях в плоском положении, поэтому лист выходит в объём седлом.', 'This is the hypar pattern. The accordions of the four sides cannot meet on the diagonals while flat, so the sheet rises into a saddle.')),
    no({ text: bi('Плоский квадрат меньшего размера, сложенный гармошкой по всем четырём сторонам.', 'A smaller flat square folded as an accordion along all four sides.') }, bi('Гармошки четырёх сторон не сходятся на диагоналях в плоском положении, поэтому лист выходит в объём.', 'The accordions of the four sides do not meet on the diagonals in a flat position, so the sheet rises into 3D.')),
    no({ text: bi('Четырёхгранная пирамида с вершиной в центре.', 'A four-sided pyramid with its apex in the centre.') }, bi('У пирамиды все углы опускаются одинаково, а у гипара соседние углы уходят в разные стороны.', 'In a pyramid all corners go down alike, while in the hypar neighbouring corners go opposite ways.')),
  ],
});

const HYPAR_B = mcq(
  'origami.q.m11-exam-hypar-b',
  bi(
    'На квадрате начерчены шесть вложенных квадратов, стороны которых чередуются горой и долиной, но диагоналей нет. Почему такой узор не соберётся в гипар?',
    'Six nested squares whose sides alternate mountain and valley are drawn on a square, but there are no diagonals. Why will this pattern not gather into a hypar?',
  ),
  options(
    bi('Без диагоналей складки колец не могут повернуть в углах квадрата, и гармошки соседних сторон не соединятся.', 'Without the diagonals the ring creases cannot turn at the corners of the square, and the accordions of neighbouring sides cannot join.'),
    [
      bi('Колец слишком мало, нужно не меньше восьми.', 'There are too few rings; at least eight are needed.'),
      bi('Гипар собирается и из небольшого числа колец; мешает отсутствие диагоналей, а не число колец.', 'A hypar gathers even from a small number of rings; the missing diagonals are the problem, not the number of rings.'),
    ],
    [
      bi('Соберётся, только седло выйдет мельче.', 'It will gather; the saddle will only be shallower.'),
      bi('Чтобы гармошка на одной стороне квадрата перешла на соседнюю, в углу нужна складка по диагонали; без неё лист не сложится.', 'For the accordion on one side of the square to pass to the next, a diagonal crease is needed at the corner; without it the sheet does not fold.'),
    ],
  ),
  ['origami.hypar', 'origami.pleat'],
  bi('Диагонали — обязательная часть узора гипара: через них складки колец переходят с одной стороны квадрата на другую.', 'The diagonals are a required part of the hypar pattern: through them the ring creases pass from one side of the square to another.'),
);

// ── predicting the 3D result of concentric circles ──

const SHAPES = {
  flat: bi('Плоский круг меньшего диаметра: кольца лягут ступеньками в одной плоскости.', 'A flat circle of smaller diameter: the rings lie as steps in one plane.'),
  saddle: bi('Седло: край дважды поднимется и дважды опустится, а каждая складка изогнётся волной.', 'A saddle: the rim rises twice and falls twice, and each crease curves in a wave.'),
  cone: bi('Ровная воронка: каждая складка останется окружностью в своей горизонтальной плоскости.', 'An even funnel: each crease stays a circle in its own horizontal plane.'),
};

const CIRCLES_A: FoldTask = pickTask('circles-a', {
  weight: 25,
  pool: 'circles',
  title: bi('Что получится из концентрических кругов', 'What concentric circles become'),
  goal: bi('Форма сложенного круга выбрана верно.', 'The shape of the folded circle is chosen correctly.'),
  concepts: ['origami.curved-crease'],
  prompt: bi('На круге продавлены концентрические окружности, и их складывают попеременно горой и долиной. Какой станет модель, когда её сложат и отпустят?', 'Concentric circles are scored on a round sheet and folded alternately as mountains and valleys. What will the model look like once it is folded and let go?'),
  figure: dia('origami.model.concentric-circles', 1),
  options: [
    yes({ text: SHAPES.saddle }, bi('Каждая сложенная окружность выходит из плоскости волной, и волны колец вместе дают седло.', 'Each folded circle leaves the plane in a wave, and the waves of the rings together give a saddle.')),
    no({ text: SHAPES.flat }, bi('Кольца не могут сложиться плоско: каждая сложенная окружность уходит из плоскости.', 'The rings cannot fold flat: each folded circle leaves the plane.')),
    no({ text: SHAPES.cone }, bi('Это самое частое заблуждение: кажется, что окружность может стать меньшей окружностью в другой плоскости. Но замкнутая выпуклая кривая после складывания не лежит в одной плоскости, поэтому складки идут волной.', 'This is the most common misconception: it seems a circle could become a smaller circle in another plane. But a closed convex curve does not lie in one plane once folded, so the creases go into waves.')),
  ],
});

const CIRCLES_B = mcq(
  'origami.q.m11-exam-circles-b',
  bi(
    'Круг размечен концентрическими окружностями, которые чередуются горой и долиной, а в его центре вырезано отверстие, как в варианте Ирен Шавински. Какой станет модель, когда её сложат и отпустят?',
    'A round sheet is marked with concentric circles that alternate mountain and valley, and a hole is cut in its centre, as in Irene Schawinsky’s version. What will the model look like once it is folded and let go?',
  ),
  [
    { id: 'saddle', text: SHAPES.saddle, correct: true },
    { id: 'cone', text: SHAPES.cone, why: bi('Отверстие убирает самые маленькие кольца у центра, но не меняет главного: сложенная окружность не остаётся плоской, и складки идут волной.', 'The hole removes the smallest rings near the centre but does not change the main thing: a folded circle does not stay flat, and the creases go into waves.') },
    { id: 'flat', text: SHAPES.flat, why: bi('С отверстием модель складывать легче, но плоско она всё равно не ляжет.', 'With a hole the model is easier to fold, but it still does not lie flat.') },
  ],
  ['origami.curved-crease'],
  bi('Отверстие облегчает складывание у центра, но форма остаётся волнистым седлом по той же причине: окружность не складывается в плоскую окружность.', 'The hole makes folding near the centre easier, but the shape stays a wavy saddle for the same reason: a circle does not fold into a flat circle.'),
);

// ── beyond the course ──

const BEYOND = mcq(
  'origami.q.m11-exam-beyond',
  bi(
    'На плоском листе продавлена дуга окружности радиусом 10\u00a0см, и лист сложен по ней. Каким стал радиус кривизны этой складки в пространстве, если измерить его у середины дуги?',
    'An arc of a circle with a radius of 10\u00a0cm is scored on a flat sheet, and the sheet is folded along it. What has the radius of curvature of this crease become in space, measured at the middle of the arc?',
  ),
  options(
    bi('Меньше 10\u00a0см: сложенная складка изогнута в пространстве сильнее, чем нарисованная.', 'Less than 10\u00a0cm: the folded crease is bent more sharply in space than the drawn one.'),
    [
      bi('Те же 10\u00a0см: бумага не растягивается и не сжимается, значит, складка остаётся такой же, как на чертеже.', 'Exactly 10\u00a0cm: paper neither stretches nor shrinks, so the crease stays just as it was drawn.'),
      bi('Длина складки сохраняется, а кривизна нет: часть её изгиба теперь уходит из плоскости листа, и в пространстве дуга круче.', 'The length of the crease is kept, but its curvature is not: part of its bend now leaves the plane of the sheet, and in space the arc is sharper.'),
    ],
    [
      bi('Больше 10\u00a0см: при складывании дуга распрямляется.', 'More than 10\u00a0cm: the arc straightens as it folds.'),
      bi('Если бы складка распрямлялась, при сильном складывании она стала бы прямой, а плоские половины по сторонам прямой складки не согнулись бы; на моделях видно обратное.', 'If the crease straightened, strong folding would make it straight, and flat halves on the sides of a straight crease would not bend; the models show the opposite.'),
    ],
  ),
  ['origami.curved-crease'],
  bi(
    'Фукс и Табачников показали, что сложенная кривая в пространстве изогнута сильнее нарисованной: кривизна на листе равна кривизне в пространстве, умноженной на косинус половины угла складки. Чем сильнее сложена складка, тем меньше этот косинус и тем круче дуга.',
    'Fuchs and Tabachnikov showed that the folded curve is bent more sharply in space than the drawn one: the curvature on the sheet equals the curvature in space times the cosine of half the fold angle. The further the crease is folded, the smaller this cosine and the sharper the arc.',
  ),
);

const BEYOND_B = mcq(
  'origami.q.m11-exam-beyond-b',
  bi(
    'В 1992 году Дэвид Хаффман нарисовал узор из повторяющихся «линз», каждая из которых образована двумя выпуклыми дугами, и сделал по нему модель, судя по всему, с дугами окружностей. Что в 2015 году доказали о таких узорах Эрик и Мартин Демейны, Дукс Кошиц и Томохиро Тати?',
    'In 1992 David Huffman drew a pattern of repeating “lenses”, each formed by two convex arcs, and made a model of it, apparently with circular arcs. What did Erik and Martin Demaine, Duks Koschitz and Tomohiro Tachi prove about such patterns in 2015?',
  ),
  options(
    bi('Вместо дуг окружности можно взять любую гладкую выпуклую кривую без точек перегиба, и узор сложится без дополнительных складок.', 'Any smooth convex curve without inflection points can replace the circular arcs, and the pattern folds with no additional creases.'),
    [
      bi('Узор складывается только тогда, когда дуги — части окружностей.', 'The pattern folds only when the arcs are parts of circles.'),
      bi('Доказательство охватывает любую гладкую выпуклую кривую без точек перегиба, а не только окружность.', 'The proof covers any smooth convex curve without inflection points, not only the circle.'),
    ],
    [
      bi('Узор, как и гиперпараболоид, нельзя сложить без дополнительных складок.', 'Like the hypar, the pattern cannot be folded without additional creases.'),
      bi('Для линз доказано обратное: сложенная форма существует без дополнительных складок.', 'For lenses the opposite is proved: the folded form exists with no additional creases.'),
    ],
  ),
  ['origami.curved-crease'],
  bi(
    'Демейны, Хаффман, Кошиц и Тати описали семейство тесселяций из линз и с помощью дифференциальной геометрии доказали, что сложенная форма существует без дополнительных складок для любой гладкой выпуклой кривой без перегибов. Этим линзы отличаются от гиперпараболоида, которому дополнительные складки нужны.',
    'The Demaines, Huffman, Koschitz and Tachi described a family of lens tessellations and proved with differential geometry that the folded form exists with no additional creases for any smooth convex curve without inflections. In this the lenses differ from the hypar, which needs additional creases.',
  ),
);

export const M11_EXAM_ITEMS: QuizItem[] = [DEV_A, DEV_B, CREASE_A, CREASE_B, HYPAR_B, CIRCLES_B, BEYOND, BEYOND_B];

export const M11_EXAM: Exam = toExam({
  id: 'origami.exam.m11',
  block: 'origami',
  title: bi('Экзамен модуля 11: криволинейные складки', 'Module 11 exam: curved creases'),
  intro: bi(
    'Пять задач о том, как кривая складка изгибает бумагу. Вы отбираете поверхности, которые можно согнуть из листа, объясняете, что происходит у кривой складки, читаете узор гипара и предсказываете форму узора из концентрических кругов, а последняя задача выходит за рамки уроков. Экзамен засчитан при 70 баллах из 100 и решённой задаче о кривой складке.',
    'Five tasks on how a curved crease bends paper. You pick the surfaces that can be bent from a sheet, explain what happens at a curved crease, read a hypar pattern and predict the shape of a concentric-circles pattern, and the last task goes beyond the lessons. The exam passes with 70 points of 100 and the curved-crease task solved.',
  ),
  minutes: 30,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: [],
  tasks: [
    q('dev-a', 'developable', 20, DEV_A),
    q('dev-b', 'developable', 20, DEV_B),
    q('crease-a', 'crease', 25, CREASE_A, { critical: true }),
    q('crease-b', 'crease', 25, CREASE_B, { critical: true }),
    HYPAR_A,
    q('hypar-b', 'hypar', 20, HYPAR_B),
    CIRCLES_A,
    q('circles-b', 'circles', 25, CIRCLES_B),
    q('beyond', 'beyond', 10, BEYOND, { beyond: true }),
    q('beyond-b', 'beyond', 10, BEYOND_B, { beyond: true }),
  ],
});

/**
 * The fold-engine task of the module, kept as data until P14's board grades
 * fold.sim (see the header). Shape: the board's task form of R-P14-2
 * (`{ id, widget, props }`) with the prompt and the goal the board would read
 * from `facts.fold[id].solved`.
 */
export interface M11FoldTask {
  id: string;
  widget: 'fold.sim';
  props: { id: string; mode: 'exam'; model: string; slider: true; goal: { minFoldPercent: number } };
  prompt: { ru: string; en: string };
  weight: number;
}

export const M11_EXAM_FOLD_TASKS: M11FoldTask[] = [
  {
    id: 'origami.exam.m11.sim-hypar',
    widget: 'fold.sim',
    props: { id: 'origami.exam.m11.sim-hypar', mode: 'exam', model: 'origami.model.hypar', slider: true, goal: { minFoldPercent: 60 } },
    prompt: bi(
      'Сложите узор гипара на модели не меньше чем на 60\u00a0% и поверните модель так, чтобы были видны два поднятых угла.',
      'Fold the hypar pattern on the model to at least 60\u00a0% and turn the model so that the two raised corners are visible.',
    ),
    weight: 0,
  },
];
