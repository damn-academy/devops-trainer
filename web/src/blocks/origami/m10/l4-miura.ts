// Module 10, lesson 4 «Складка Миуры» (plan §7, module 10, item 4): the
// living model origami.m10.miura opens the sheet in one motion, has a slider
// for the parallelogram angle and shows the ratio of folded and open areas.
// The numbers quoted after the model were computed with the widget's own
// formulas for its 8 × 6 sheet.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, howto, mcq, multi, options, quiz, text, widget } from './kit';
import { M10S, src } from './sources';

export const MIURA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-miura-pattern',
    bi('Как устроен узор складки Миуры?', 'How is the pattern of the Miura fold built?'),
    options(
      [
        bi('Из одинаковых параллелограммов: складки одного направления прямые, другого идут зигзагом.', 'Of identical parallelograms: the creases of one direction are straight, those of the other zigzag.'),
        bi('Каждая зигзагообразная складка целиком гора или целиком долина, а прямые складки чередуют гору и долину по длине.', 'Each zigzag crease is all mountain or all valley, while the straight creases alternate mountain and valley along their length.'),
      ],
      [
        bi('Из квадратов сетки, сложенных гармошкой в двух направлениях по очереди.', 'Of grid squares folded like an accordion in two directions in turn.'),
        bi('Так складывают обычную дорожную карту, и её приходится раскрывать в два приёма; у Миуры квадратов нет, и лист раскрывается одним движением.', 'That is how an ordinary road map is folded, and it has to be opened in two goes; the Miura pattern has no squares, and the sheet opens in one motion.'),
      ],
      [
        bi('Из квадратных поворотов, соединённых ступеньками.', 'Of square twists joined by pleats.'),
        bi('Поворотов в складке Миуры нет: её вершины одинаковы и соединены прямыми и зигзагообразными складками.', 'The Miura fold has no twists: its vertices are all alike and joined by straight and zigzag creases.'),
      ],
    ),
    ['origami.miura-ori'],
    bi(
      'Зигзаг сцепляет все складки: потянув лист за противоположные края, вы раскрываете все параллелограммы сразу.',
      'The zigzag links all the creases: pulling the sheet by its opposite ends opens every parallelogram at once.',
    ),
  ),
  mcq(
    'origami.q.m10-miura-space',
    bi(
      'Почему складку Миуры придумали для солнечных батарей спутников?',
      'Why was the Miura fold devised for the solar arrays of satellites?',
    ),
    options(
      [
        bi('Лист из жёстких панелей складывается в маленькую пачку и раскрывается одним движением.', 'A sheet of rigid panels folds into a small pack and opens in one motion.'),
        bi('Каждый параллелограмм остаётся плоским, поэтому его можно сделать жёсткой панелью, а одно движение раскрытия требует меньше моторов.', 'Every parallelogram stays flat, so it can be a rigid panel, and a single opening motion needs fewer motors.'),
      ],
      [
        bi('Сложенная по Миуре панель жёстче плоской и не гнётся в полёте.', 'A panel folded by Miura is stiffer than a flat one and does not bend in flight.'),
        bi('В космосе батарею раскрывают целиком, и рельеф складок ей не нужен: ценно то, как она складывается и раскрывается.', 'In space the array is opened all the way and needs no relief of creases: what matters is how it folds and opens.'),
      ],
      [
        bi('Узор Миуры не даёт панели перегреваться на солнце.', 'The Miura pattern keeps the panel from overheating in the sun.'),
        bi('Складки никак не связаны с нагревом: раскрытая батарея плоская.', 'The creases have nothing to do with heat: an open array is flat.'),
      ],
    ),
    ['origami.miura-ori'],
    bi(
      'В 1995 году на японском спутнике Space Flyer Unit в космосе раскрыли солнечную панель, сложенную по этому узору.',
      'In 1995 a solar panel folded in this pattern was unfolded in space on the Japanese satellite Space Flyer Unit.',
    ),
  ),
  mcq(
    'origami.q.m10-miura-angle',
    bi(
      'В живой модели вы довели угол параллелограмма почти до 90°. Что стало с пачкой, в которую складывается лист?',
      'In the living model you brought the parallelogram angle close to 90°. What happened to the pack the sheet folds into?',
    ),
    options(
      [
        bi('Пачка стала меньше, но слоёв в ней стало больше.', 'The pack got smaller, but it holds more layers.'),
        bi('Чем ближе угол к прямому, тем короче пачка, а одни и те же параллелограммы ложатся всё большей стопкой друг на друга.', 'The closer the angle to a right angle, the shorter the pack, and the same parallelograms lie in an ever taller stack on each other.'),
      ],
      [
        bi('Пачка стала больше и тоньше.', 'The pack got bigger and thinner.'),
        bi('Модель показала обратное: на листе 8 × 6 при 60° боковая грань пачки занимает около 10' + NB + '% листа и 12 слоёв, а при 88° около 3' + NB + '% и 48 слоёв.', 'The model showed the opposite: on the 8 × 6 sheet the side face of the pack takes about 10% of the sheet with 12 layers at 60°, and about 3% with 48 layers at 88°.'),
      ],
      [
        bi('Ничего не изменилось: размер пачки зависит только от числа параллелограммов.', 'Nothing changed: the size of the pack depends only on the number of parallelograms.'),
        bi('Угол меняет форму каждого параллелограмма, а значит и то, как они ложатся друг на друга.', 'The angle changes the shape of each parallelogram, and so how they lie on each other.'),
      ],
    ),
    ['origami.miura-ori'],
    bi(
      'Угол параллелограмма — выбор между размером пачки и её толщиной. Почти прямой угол даёт крошечную толстую пачку, а у прямого угла узор превращается в обычное складывание пополам в двух направлениях и перестаёт раскрываться одним движением.',
      'The parallelogram angle is a trade between the size of the pack and its thickness. An almost right angle gives a tiny, thick pack, and at a right angle the pattern becomes ordinary halving in two directions and loses the one-motion opening.',
    ),
  ),
  multi(
    'origami.q.m10-miura-motion',
    bi('Что вы видели, пока лист в живой модели раскрывался одним движением? Отметьте всё верное.', 'What did you see while the sheet in the living model opened in one motion? Mark everything that is true.'),
    [
      {
        text: bi('Все складки раскрывались одновременно.', 'All creases opened at the same time.'),
        correct: true,
        why: bi('Положение всего листа задаёт одно число, угол складывания, поэтому все складки меняются вместе.', 'One number, the fold angle, sets the position of the whole sheet, so every crease changes together.'),
      },
      {
        text: bi('Параллелограммы не гнулись: каждый оставался плоским.', 'The parallelograms did not bend: each stayed flat.'),
        correct: true,
        why: bi('Складка Миуры складывается так, что грани остаются плоскими на всём пути, поэтому её можно сделать из жёстких пластин.', 'The Miura fold folds with every face flat all the way, which is why it can be made of rigid plates.'),
      },
      {
        text: bi('Сначала раскрылось одно направление, потом другое.', 'First one direction opened, then the other.'),
        why: bi('Так раскрывается обычная карта. У складки Миуры лист растёт в обоих направлениях сразу.', 'That is how an ordinary map opens. The Miura sheet grows in both directions at once.'),
      },
      {
        text: bi('Площадь, которую лист занимает сверху, менялась скачком.', 'The area the sheet covers seen from above changed in a jump.'),
        why: bi('Площадь менялась плавно, вместе с углом складывания: при половинном складывании лист занимает около трёх четвертей своей площади.', 'The area changed smoothly with the fold angle: half folded, the sheet covers about three quarters of its area.'),
      },
    ],
    ['origami.miura-ori'],
    bi(
      'Положение всего листа Миуры задаёт одно число, поэтому одно движение раскрывает весь лист, и ни одна грань при этом не гнётся.',
      'One number sets the position of the whole Miura sheet, so one motion opens the whole sheet, and no face bends on the way.',
    ),
  ),
];

export const miuraLesson: Lesson = {
  id: 'origami.miura',
  block: BLOCK,
  title: bi('Складка Миуры', 'The Miura fold'),
  summary: bi(
    'Тесселяция из одинаковых параллелограммов, которая складывается в маленькую пачку и раскрывается одним движением за противоположные края. Урок показывает, как устроен её узор, зачем её придумали для спутников и как угол параллелограмма меняет пачку; живая модель раскрывает лист у вас на глазах.',
    'A tessellation of identical parallelograms that folds into a small pack and opens in one motion by its opposite ends. The lesson shows how its pattern is built, why it was devised for satellites and how the parallelogram angle changes the pack; a living model opens the sheet before your eyes.',
  ),
  introduces: ['origami.miura-ori'],
  uses: ['origami.tessellation', 'origami.grid', 'origami.pleat', 'origami.valley', 'origami.mountain', 'origami.collapse'],
  tier: 'core',
  minutes: 30,
  sources: src([M10S.miuraWiki, M10S.jplMiura, M10S.jaxaSfu, M10S.schenkGuest]),
  sections: [
    text(
      'hook',
      'hook',
      'Дорожную карту, сложенную обычным способом, раскрывают в два приёма, а складывают обратно с трудом: складки норовят лечь не в ту сторону. Есть способ сложить лист так, что он раскрывается целиком, если потянуть за два противоположных края, и так же складывается обратно, если их свести. Этот способ придумал японский астрофизик, и его узор складывали на спутнике, который в 1995 году раскрыл солнечную панель в космосе.\n\nВ этом уроке вы разберёте, как устроен этот узор, и на живой модели посмотрите, как лист раскрывается одним движением и как угол его ячеек меняет размер сложенной пачки. В практическом уроке модуля вы сложите карту Миуры из листа в пропорции А4.',
      'A road map folded the usual way opens in two goes and folds back with difficulty: the creases try to go the wrong way. There is a way to fold a sheet so that it opens all the way when you pull two opposite ends, and folds back just as easily when you push them together. A Japanese astrophysicist devised it, and its pattern flew on a satellite that unfolded a solar panel in space in 1995.\n\nIn this lesson you will work out how this pattern is built and watch on a living model how the sheet opens in one motion and how the angle of its cells changes the size of the folded pack. In the practice lesson of the module you will fold a Miura map from a sheet in A4 proportions.',
    ),
    text(
      'pattern',
      'explain',
      'Представьте гармошку из прошлых уроков: параллельные складки, по очереди гора и долина. Если сложить её поперёк второй гармошкой, получится обычная карта, и раскрывать её придётся сначала в одном направлении, потом в другом. Теперь сдвиньте складки второй гармошки так, чтобы они не шли прямо, а ломались зигзагом на каждой складке первой. Клетки листа станут уже не квадратами, а одинаковыми параллелограммами, и узор превратится в [[origami.miura-ori|складку Миуры]].\n\nВ этом узоре складки одного направления прямые, и соседние параллелограммы отражены относительно них, как в зеркале. Складки другого направления идут зигзагом, а соседние параллелограммы вдоль них сдвинуты, а не отражены. Каждый зигзаг целиком гора или целиком долина, и зигзаги чередуются, а каждая прямая складка чередует гору и долину по длине. Зигзаг сцепляет складки друг с другом: стоит потянуть за противоположные края, и раскрываются все сразу.\n\nУзор назван по имени японского астрофизика Корё Миуры, который предназначал его для солнечных батарей спутников. В 1995 году на японском спутнике Space Flyer Unit в космосе раскрыли солнечную панель, сложенную по этому узору; спутник запустили 18 марта 1995 года, а в январе 1996 года его забрал на Землю американский шаттл. Раскрытие одним движением ценно в космосе потому, что для большой батареи нужно меньше моторов, а значит, она легче и проще.',
      'Picture the accordion from the earlier lessons: parallel creases, mountain and valley in turn. Fold it across with a second accordion, and you get an ordinary map, which has to be opened first in one direction, then in the other. Now shift the creases of the second accordion so that they do not run straight but bend in a zigzag at every crease of the first. The cells of the sheet are no longer squares but identical parallelograms, and the pattern becomes the [[origami.miura-ori|Miura fold]].\n\nIn this pattern the creases of one direction are straight, and neighbouring parallelograms mirror each other across them. The creases of the other direction zigzag, and neighbouring parallelograms along them are shifted, not mirrored. Every zigzag is all mountain or all valley, and the zigzags alternate, while every straight crease alternates mountain and valley along its length. The zigzag links the creases together: pull the opposite ends, and they all open at once.\n\nThe pattern is named after the Japanese astrophysicist Koryo Miura, who intended it for the solar arrays of satellites. In 1995 a solar panel folded in this pattern was unfolded in space on the Japanese satellite Space Flyer Unit; the satellite was launched on 18 March 1995, and in January 1996 an American space shuttle brought it back to Earth. Opening in one motion matters in space because a large array then needs fewer motors, which makes it lighter and simpler.',
    ),
    text(
      'look-intro',
      'look',
      'Живая модель ниже показывает лист из 8 на 6 параллелограммов в объёме. Лицевая сторона листа жёлтая, изнанка белая, горы нарисованы красным, долины синим, если смотреть на жёлтую сторону. Модель складывает лист так, как сложилась бы бумага: она рассчитывает положение каждой вершины так, чтобы каждый параллелограмм оставался плоским и не растягивался, и одно число, насколько сложен лист, задаёт положение всех складок сразу.\n\nПод листом стоят три числа. Первое показывает, какую долю площади раскрытого листа лист занимает, если смотреть на него сверху. Второе показывает, какую долю площади листа займёт боковая грань пачки, если сложить лист до конца, а третье — сколько слоёв бумаги окажется в самом толстом месте этой пачки.',
      'The living model below shows a sheet of 8 by 6 parallelograms in 3D. The front of the sheet is yellow and the back white; mountains are drawn red and valleys blue, as seen from the yellow side. The model folds the sheet faithfully: it computes the position of every vertex so that each parallelogram stays flat and does not stretch, and one number, how far the sheet is folded, sets the position of every crease at once.\n\nUnder the sheet there are three numbers. The first shows what share of its open area the sheet covers seen from above. The second shows what share of the sheet’s area the side face of the pack will take when the sheet is folded all the way, and the third how many layers of paper the thickest point of that pack will hold.',
    ),
    howto(
      'howto',
      'Сначала нажмите «Раскрыть одним движением» и посмотрите, как сложенный лист раскрывается целиком. Потом поверните лист мышью или стрелками на клавиатуре и медленно двигайте ползунок «Насколько сложен лист» от нуля к ста процентам, следя за первым числом. Затем поставьте ползунок «Угол параллелограмма» сначала на 60°, потом на 88° и сравните второе и третье число.',
      'First press “Open in one motion” and watch the folded sheet open as a whole. Then turn the sheet with the mouse or the arrow keys and slowly move the “How far the sheet is folded” slider from zero to a hundred per cent, watching the first number. Then set the “Angle of the parallelogram” slider first to 60°, then to 88°, and compare the second and third numbers.',
    ),
    widget('miura-model', 'look', 'origami.m10.miura', {}),
    text(
      'look-after',
      'explain',
      'Лист раскрывался во всех направлениях сразу, и ни один параллелограмм не гнулся: складка Миуры складывается так, что каждая грань остаётся плоской на всём пути, поэтому её можно сделать из жёстких пластин, как солнечную батарею. Площадь сверху уменьшалась плавно: сложенный наполовину лист занимает около трёх четвертей своей площади, а у конца складывания он встаёт на ребро и превращается в узкую пачку.\n\nУгол параллелограмма оказался выбором между размером пачки и её толщиной. При угле 60° боковая грань пачки занимает около 10' + NB + '% листа, и в самом толстом месте 12 слоёв, а при 88° около 3' + NB + '% и 48 слоёв. При прямом угле узор превратился бы в обычную карту, сложенную пополам в двух направлениях, и перестал бы раскрываться одним движением. Поэтому настоящие складки Миуры делают с углом заметно меньше прямого, и карта Миуры в практическом уроке тоже сложена с наклоном.',
      'The sheet opened in every direction at once, and no parallelogram bent: the Miura fold folds with every face flat all the way, so it can be made of rigid plates, like a solar array. The area seen from above shrank smoothly: half folded, the sheet covers about three quarters of its area, and at the end of folding it stands on edge and turns into a narrow pack.\n\nThe parallelogram angle turned out to be a trade between the size of the pack and its thickness. At 60° the side face of the pack takes about 10' + NB + '% of the sheet, with 12 layers at the thickest point, and at 88° about 3' + NB + '% with 48 layers. At a right angle the pattern would become an ordinary map folded in half in two directions and would lose the one-motion opening. That is why real Miura folds use an angle well short of a right angle, and the Miura map of the practice lesson is folded with a slant too.',
    ),
    text(
      'paper',
      'practice',
      'На бумаге складку Миуры складывают в два этапа. Сначала лист делят гармошкой на равные полосы, как в первом уроке модуля, а потом складывают зигзагообразные складки поперёк: каждую полосу сгибают немного наискосок, и наклон меняет направление на каждой следующей полосе. Затем лист сжимают с двух сторон, и все складки ложатся по местам. Подробные шаги карты Миуры есть в практическом уроке, а если хочется сразу, в каталоге есть квадратная складка Миуры на 4 на 8 параллелограммов.',
      'On paper the Miura fold is made in two stages. First the sheet is divided into equal strips like an accordion, as in the first lesson of the module, and then the zigzag creases are folded across: each strip is bent slightly askew, and the slant changes direction on every next strip. Then the sheet is pressed together from two sides, and all creases settle into place. Detailed steps of the Miura map are in the practice lesson, and if you want to start at once, the catalogue has a square Miura fold of 4 by 8 parallelograms.',
    ),
    quiz('quiz', MIURA_QUIZ),
    text(
      'exit',
      'exit',
      'Складка Миуры складывается из одинаковых вершин, где сходятся четыре складки. Следующий урок берёт вершину побогаче, базовую форму «водяная бомбочка» из второго модуля, и повторяет её по всему листу.',
      'The Miura fold is built of identical vertices where four creases meet. The next lesson takes a richer vertex, the waterbomb base from module 2, and repeats it across the whole sheet.',
    ),
  ],
};
