// The final lesson of module 8: the module quiz (4–6 items, at least two
// types, an application item) and the way to the module exam origami.exam.m08.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, text } from './shared';
import { src } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m08-match-counts',
    kind: 'match',
    prompt: bi('Сопоставьте тело с числом модулей Сонобе для звезды на нём, по модулю на ребро', 'Match each solid with the number of Sonobe units for a star on it, one unit per edge'),
    pairs: [
      { id: 'tet', left: bi('тетраэдр', 'tetrahedron'), right: '6' },
      { id: 'oct', left: bi('октаэдр', 'octahedron'), right: '12' },
      { id: 'pbp', left: bi('пятиугольная бипирамида, 10 граней', 'pentagonal bipyramid, 10 faces'), right: '15' },
      { id: 'ico', left: bi('икосаэдр', 'icosahedron'), right: '30' },
    ],
    concepts: ['origami.platonic-solids', 'origami.euler-formula'],
    explain: bi('У тела из треугольников рёбер в полтора раза больше, чем граней: E = 3F / 2.', 'A solid of triangles has one and a half times as many edges as faces: E = 3F / 2.'),
  },
  mcq(
    'origami.q.m08-new-ball',
    bi(
      'Вам показали шар, собранный из пятиугольных и шестиугольных граней со скрепками, по три грани в каждой вершине. Шестиугольников в нём 30. Сколько в нём пятиугольников?',
      'You are shown a ball built from pentagonal and hexagonal faces with clips, three faces at every vertex. It has 30 hexagons. How many pentagons does it have?',
    ),
    options(
      bi('12', '12'),
      [bi('30', '30'), bi('Число пятиугольников не зависит от числа шестиугольников: из формулы Эйлера следует, что их всегда двенадцать.', 'The number of pentagons does not depend on the number of hexagons: Euler\'s formula implies there are always twelve.')],
      [bi('20', '20'), bi('Двадцать шестиугольников у «мяча», но пятиугольников и там двенадцать; при тридцати шестиугольниках их столько же.', 'The football has twenty hexagons, but twelve pentagons there too; with thirty hexagons there are just as many.')],
    ),
    ['origami.euler-formula'],
  ),
  {
    id: 'origami.q.m08-true',
    kind: 'multi',
    prompt: bi('Какие утверждения верны? Отметьте все верные.', 'Which statements are true? Mark all true ones.'),
    options: [
      { id: 'a', text: bi('У куба и октаэдра одинаковое число рёбер.', 'The cube and the octahedron have the same number of edges.'), correct: true, why: bi('Они двойственны, и у двойственных тел рёбер поровну.', 'They are duals, and dual solids have equally many edges.') },
      { id: 'b', text: bi('Звезду из двенадцати модулей Сонобе можно раскрасить в три цвета так, что у каждой пирамидки три разных цвета.', 'The twelve-unit Sonobe star can be coloured in three colours so that every pyramid has three different colours.'), correct: true, why: bi('Каждый из трёх экваторов октаэдра красят в свой цвет.', 'Each of the octahedron\'s three equators gets a colour of its own.') },
      { id: 'c', text: bi('Правильный многогранник можно собрать из шестиугольников, по три в вершине.', 'A regular polyhedron can be built from hexagons, three at a vertex.'), why: bi('Три угла по 120° дают 360°, и вершина остаётся плоской.', 'Three 120° angles make 360°, and the vertex stays flat.') },
      { id: 'd', text: bi('У поверхности губки Менгера первого уровня V − E + F = 2.', 'For the surface of a level-1 Menger sponge V − E + F = 2.'), why: bi('Туннели добавляют поверхности пять ручек, и сумма равна −8.', 'The tunnels add five handles to the surface, and the sum is −8.') },
    ],
    concepts: ['origami.dual-polyhedron', 'origami.three-colouring', 'origami.platonic-solids', 'origami.euler-formula'],
  },
  {
    id: 'origami.q.m08-card-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые превращают шесть визиток в куб', 'Put in order the steps that turn six business cards into a cube'),
    steps: [
      { id: '1', text: bi('Совместить боковой край с верхним и наметить наклонные складки от верхних углов', 'Lay a side edge on the top edge and crease slanted folds from the top corners') },
      { id: '2', text: bi('Через точки, где наклонные складки встретили нижний край, наметить поперечные складки', 'Crease crosswise folds through the points where the slanted creases meet the bottom edge') },
      { id: '3', text: bi('Сложить каждый конец визитки к поперечной складке противоположного квадрата', 'Fold each end of the card to the crosswise crease of the opposite square') },
      { id: '4', text: bi('Поставить модули попарно крест-накрест и собрать три пары в куб', 'Set the units crosswise in pairs and assemble the three pairs into a cube') },
    ],
    concepts: ['origami.business-card-cube'],
  },
  mcq(
    'origami.q.m08-stella-units',
    bi(
      'Звёздчатый октаэдр Кеплера складывают из треугольных граней со скрепками. У него 24 грани и 14 вершин. Сколько скрепок нужно?',
      'Kepler\'s stella octangula is folded from triangular face units with clips. It has 24 faces and 14 vertices. How many clips are needed?',
    ),
    options(
      bi('36', '36'),
      [bi('24', '24'), bi('24 — число граней. Скрепка держит одно ребро, а рёбер по формуле Эйлера E = V + F − 2 = 14 + 24 − 2 = 36.', '24 is the number of faces. A clip holds one edge, and by Euler\'s formula E = V + F − 2 = 14 + 24 − 2 = 36.')],
      [bi('12', '12'), bi('12 рёбер у октаэдра внутри звезды, но у самой звезды добавились рёбра пирамид, по три на каждую из восьми граней.', 'The octahedron inside the star has 12 edges, but the star itself adds the edges of the pyramids, three for each of the eight faces.')],
    ),
    ['origami.euler-formula', 'origami.stellation'],
  ),
];

export const FINAL: Lesson = {
  id: 'origami.m08.final',
  block: 'origami',
  title: bi('Итог модуля 8: модульные многогранники', 'Module 8 wrap-up: modular polyhedra'),
  summary: bi('Квиз по модулю и переход к экзамену: число модулей, раскраска, двойственные и звёздчатые тела.', 'The module quiz and the way to the exam: unit counts, colouring, dual and stellated solids.'),
  introduces: [],
  uses: ['origami.platonic-solids', 'origami.euler-formula', 'origami.business-card-cube', 'origami.three-colouring', 'origami.dual-polyhedron', 'origami.stellation'],
  tier: 'core',
  minutes: 15,
  sections: [
    text(
      'recap',
      'В этом модуле вы научились видеть за модульной моделью многогранник и считать его. Модуль Сонобе ложится на ребро, грань со скрепками сама служит гранью, а скрепка снова держит ребро, поэтому число модулей определяется числом рёбер и граней, а формула Эйлера V − E + F = 2 находит недостающее число по двум известным. Раскраска в три цвета превращается в задачу о рёбрах каждой грани, у двойственных тел одинаковое число рёбер, а пирамиды на гранях дают звёздчатые тела. Квиз ниже смешивает все пять уроков, а экзамен модуля проверит то же на телах, которых в уроках не было.',
      'In this module you learnt to see the polyhedron behind a modular model and to count it. A Sonobe unit lies along an edge, a face unit on a face, a clip again along an edge, so the number of units is set by the numbers of edges and faces, and Euler\'s formula V − E + F = 2 finds the missing number from the two known ones. Three-colouring becomes a problem about the edges of each face, dual solids share one number of edges, and pyramids on the faces give stellated solids. The quiz below mixes all five lessons, and the module exam checks the same on solids the lessons did not show.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля 8', 'Module 8 exam'),
      body: bi(
        'Экзамен состоит из задач на число модулей по формуле Эйлера, раскраску и сборочную карту нового тела. Задача на формулу Эйлера обязательна для сдачи; проходной балл — 70 процентов.',
        'The exam consists of problems on unit counts by Euler\'s formula, colouring and the assembly map of a new solid. The Euler problem must be solved to pass; the pass mark is 70 per cent.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m08' },
    },
  ],
  sources: src(['wiki-platonic', 'wiki-euler-char'], ['ru-platonic', 'ru-euler']),
};
