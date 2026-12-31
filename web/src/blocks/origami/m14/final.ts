// The last lesson of module 14: the module quiz (4–6 items, at least two
// kinds, an application item) mixing the lessons, and the way to the module
// exam origami.exam.m14.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, match, mcq, options, order, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  order(
    'origami.q.m14-steps',
    bi('Расставьте по порядку этапы проектирования базы методом кругов и рек.', 'Put in order the stages of designing a base with the circle and river method.'),
    [
      ['tree', bi('нарисовать дерево модели и задать длины палочек', 'draw the tree of the model and give the sticks lengths')],
      ['pack', bi('расставить на квадрате круги клапанов и реки, найти масштаб', 'place the circles of the flaps and the rivers on the square and find the scale')],
      ['active', bi('найти активные пути и многоугольники между ними', 'find the active paths and the polygons between them')],
      ['molecule', bi('заполнить многоугольники молекулами и расставить горы и долины', 'fill the polygons with molecules and assign mountains and valleys')],
      ['fold', bi('сложить базу, истончить клапаны и вылепить модель', 'fold the base, thin the flaps and shape the model')],
    ],
    ['origami.tree', 'origami.circle-packing', 'origami.active-path', 'origami.molecule'],
  ),
  match(
    'origami.q.m14-terms',
    bi('Сопоставьте часть дерева с тем, чем она становится на листе.', 'Match a part of the tree with what it becomes on the sheet.'),
    [
      ['leaf', bi('лист дерева', 'a leaf of the tree'), bi('центр круга, кончик клапана', 'the centre of a circle, the tip of a flap')],
      ['leafstick', bi('концевая палочка длины L', 'a leaf stick of length L'), bi('радиус круга mL', 'the radius mL of the circle')],
      ['inner', bi('внутренняя палочка между развилками', 'an inner stick between branchings'), bi('река постоянной ширины', 'a river of constant width')],
      ['tight', bi('пара листьев, условие для которых выполнено с равенством', 'a pair of leaves whose condition holds with equality'), bi('складка оси, активный путь', 'an axial crease, an active path')],
    ],
    ['origami.circle-packing', 'origami.river', 'origami.active-path'],
  ),
  mcq(
    'origami.q.m14-compute-scale',
    bi(
      'Зверь с четырьмя ногами длины 1 и туловищем длины 1 стоит ногами в углах квадрата: передние ноги в нижних углах, задние в верхних. Какой масштаб у этой упаковки?',
      'An animal with four legs of length 1 and a body of length 1 stands with its legs in the corners of the square: front legs in the bottom corners, hind legs in the top ones. What is the scale of this packing?',
    ),
    options(
      [bi('1/3: левая передняя и левая задняя нога стоят на расстоянии 1, а путь между ними 3.', '1/3: the left front and left hind legs are 1 apart, and the path between them is 3.'), bi('Для передних ног отношение 1/2, для диагональной пары √2/3 ≈ 0,47, а наименьшее отношение даёт пара нога — нога по одной стороне.', 'For the front legs the ratio is 1/2, for a diagonal pair √2/3 ≈ 0.47, and the smallest ratio comes from a leg–leg pair along one side.')],
      [bi('1/2: две передние ноги стоят на расстоянии 1, путь 2.', '1/2: the two front legs are 1 apart, path 2.'), bi('Это отношение одной пары, а масштаб — наименьшее из отношений всех пар; пара передняя — задняя даёт меньше.', 'That is the ratio of one pair, and the scale is the smallest ratio of all pairs; a front–hind pair gives less.')],
      [bi('√2/3 ≈ 0,47: противоположные углы стоят дальше всех друг от друга, на расстоянии √2, а путь между ними равен 3.', '√2/3 ≈ 0.47: opposite corners stand farthest from each other, √2 apart, and the path between them is 3.'), bi('Диагональ не самое тесное место: у ног по одной стороне то же расстояние пути при меньшем расстоянии на листе.', 'The diagonal is not the tightest place: legs along one side have the same path with a smaller distance on the sheet.')],
    ),
    ['origami.scale-of-base'],
  ),
  mcq(
    'origami.q.m14-bug',
    bi(
      'Ученик спроектировал жука и получил масштаб 0,3, но на сложенной базе одно жвало вышло вдвое короче другого. Какая ошибка упаковки вероятнее всего?',
      'A learner designed a beetle and got a scale of 0.3, but on the folded base one mandible came out half as long as the other. Which packing mistake is most likely?',
    ),
    options(
      [bi('Круг этого жвала перекрывался с соседним, а программа или ученик посчитали масштаб без этой пары.', 'The circle of that mandible overlapped a neighbour, and the program or the learner computed the scale without that pair.'), bi('Перекрытие значит, что бумаги на клапан не хватило, и складывание отняло у него длину.', 'An overlap means the flap did not get enough paper, and folding took length from it.')],
      [bi('Круг жвала выходил за край листа.', 'The mandible’s circle overhung the edge of the sheet.'), bi('Выход круга за край допустим: клапан получает меньше бумаги и выходит тоньше, но не короче.', 'An overhang is allowed: the flap gets less paper and comes out thinner, not shorter.')],
      [bi('Кончик жвала стоял в углу.', 'The tip of the mandible stood in a corner.'), bi('Угловой клапан выходит тонким, а длину по-прежнему задают дерево и масштаб.', 'A corner flap comes out thin, while its length is still set by the tree and the scale.')],
    ),
    ['origami.circle-packing', 'origami.scale-of-base'],
  ),
];

export const final: Lesson = {
  id: 'origami.m14.final',
  block: 'origami',
  title: bi('Итоги модуля 14: проверка и экзамен', 'Module 14 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка модуля спрашивает, как дерево, круги, реки, активные пути и молекулы складываются в одну базу, а экзамен проверяет, что вы умеете упаковать дерево, найти ошибку в упаковке и посчитать масштаб.',
    'The module quiz asks how the tree, circles, rivers, active paths and molecules fit together into one base, and the exam checks that you can pack a tree, find a mistake in a packing and compute the scale.',
  ),
  introduces: [],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.river', 'origami.scale-of-base', 'origami.active-path', 'origami.molecule', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 15,
  sources: src([S.ods, S.algorithm, S.treemaker]),
  sections: [
    text(
      'intro',
      'За модуль вы прошли весь путь от палочной фигуры до узора складок: нарисовали дерево, упаковали круги и реки, нашли масштаб и активные пути, заполнили многоугольники молекулами и сложили спроектированную базу. Проверка ниже смешивает уроки модуля и спрашивает, как эти части связаны.',
      'In this module you walked the whole path from a stick figure to a [[origami.crease-pattern|crease pattern]]: drew a tree, packed circles and rivers, found the scale and the active paths, filled the polygons with molecules and folded a designed base. The quiz below mixes the module’s lessons and asks how these parts connect.',
      'review',
    ),
    quiz('quiz', 'origami.q.m14-steps', 'origami.q.m14-terms', 'origami.q.m14-compute-scale', 'origami.q.m14-bug'),
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене модуля вы упаковываете дерево, которое не встречалось в уроках, находите пару перекрытых кругов в чужой упаковке, считаете масштаб готовой расстановки и отвечаете на вопросы о методе. Упаковка дерева — обязательная задача: без неё экзамен не засчитывается. Экзамен засчитан, если набрано 70 баллов из 100; время записывается в протокол, но экзамен не прерывает. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом задач.',
        'In the module exam you pack a tree that did not appear in the lessons, find the pair of overlapping circles in someone else’s packing, compute the scale of a given arrangement and answer questions about the method. Packing the tree is a required task: without it the exam does not pass. The exam passes with 70 points of 100; the time goes into the record but does not cut the exam off. If you do not pass, a retake with another variant opens after a day.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/origami.exam.m14' },
    },
  ],
};
