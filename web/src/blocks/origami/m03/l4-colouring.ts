// Module 3, lesson 4 «Раскраска без одинаковых соседей». Core idea: a
// colouring rule says where units of each colour go. Cube of six in three
// colours: opposite faces share a colour, so every vertex shows three. Star
// of twelve in three colours: the octahedron's twelve edges fall into three
// "belts" of four, and every face has one edge of each belt, so every
// pyramid shows three colours. The ball of thirty has such a colouring too
// (ten units per colour): it is a Tait colouring of the dual dodecahedron
// (Wikipedia «Edge coloring»); that part is under «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { detail, mcq, options, quiz, summary, text, widget } from './shared';

export const COLOURING_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m03-cube-colours',
    bi('Куб из шести модулей складывают из бумаги трёх цветов, по два модуля каждого цвета, так, чтобы в каждой вершине сходились три разных цвета. Куда ставить два модуля одного цвета?', 'A cube of six units is folded from paper of three colours, two units of each, so that three different colours meet at every vertex. Where do the two units of one colour go?'),
    options(
      [bi('На противоположные грани.', 'On opposite faces.'), bi('Противоположные грани куба не встречаются ни в одной вершине, поэтому в каждой вершине оказываются три грани разных пар, то есть три разных цвета.', 'Opposite faces of a cube never meet at a vertex, so every vertex has three faces from different pairs, that is, three different colours.')],
      [bi('На соседние грани, чтобы цвет шёл полосой.', 'On neighbouring faces, so that the colour runs as a band.'), bi('Соседние грани сходятся в двух вершинах, и в этих вершинах один цвет встретится дважды.', 'Neighbouring faces meet at two vertices, and at those vertices one colour appears twice.')],
      [bi('Куда угодно: шести граней на три цвета всегда хватает.', 'Anywhere: six faces are always enough for three colours.'), bi('Если поставить пару одного цвета на соседние грани, правило нарушится в двух вершинах. Работает только расстановка на противоположные грани.', 'If a pair of one colour goes on neighbouring faces, the rule breaks at two vertices. Only placing the pairs on opposite faces works.')],
    ),
    ['origami.colouring-rule'],
  ),
  mcq(
    'origami.q.m03-star-colours',
    bi('Звезду из двенадцати модулей красят тремя цветами так, чтобы в каждой из восьми пирамид было три разных цвета. Сколько модулей каждого цвета нужно сложить?', 'The star of twelve units is coloured with three colours so that each of its eight pyramids shows three different colours. How many units of each colour must be folded?'),
    options(
      [bi('По четыре.', 'Four of each.'), bi('Каждый цвет занимает один пояс октаэдра из четырёх рёбер, и поясов три: 3 × 4 = 12.', 'Each colour takes one belt of the octahedron, four edges long, and there are three belts: 3 × 4 = 12.')],
      [bi('По три.', 'Three of each.'), bi('Три модуля на цвет дают только девять модулей, а звезде нужно двенадцать, по числу рёбер октаэдра.', 'Three units per colour make only nine units, while the star needs twelve, one per edge of the octahedron.')],
      [bi('Два цвета по пять и один цвет два модуля.', 'Five each of two colours and two of the third.'), bi('Каждая из восьми пирамид требует модуль каждого цвета, а один модуль служит двум пирамидам. Значит, на каждый цвет нужно 8 : 2 = 4 модуля.', 'Each of the eight pyramids needs a unit of every colour, and one unit serves two pyramids. So each colour needs 8 / 2 = 4 units.')],
    ),
    ['origami.colouring-rule'],
  ),
];

export const colouring: Lesson = {
  id: 'origami.colouring',
  block: 'origami',
  title: bi('Раскраска без одинаковых соседей', 'Colouring with no two alike side by side'),
  summary: bi(
    'Модульную сборку обычно складывают из бумаги нескольких цветов, и красивее всего она выглядит, когда одинаковые цвета не встречаются рядом. Правило раскраски говорит, куда ставить модуль каждого цвета. Вы найдёте такие правила для куба и для звезды из двенадцати модулей и раскрасите звезду в живой модели.',
    'A modular assembly is usually folded from paper of several colours, and it looks best when the same colours never meet side by side. A colouring rule says where a unit of each colour goes. You find such rules for the cube and for the star of twelve units and colour the star in a living model.',
  ),
  introduces: ['origami.colouring-rule'],
  uses: ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map', 'origami.sonobe-unit'],
  tier: 'core',
  minutes: 20,
  sources: src([M.euler, M.sonobe, M.edgeColouring], [M.euler, M.sonobe, M.edgeColouring]),
  sections: [
    text(
      'idea',
      'Вы сложили двенадцать модулей: четыре красных, четыре золотых и четыре зелёных. Если собирать звезду не думая, в одной пирамиде окажутся два красных модуля, а в соседней ни одного, и звезда будет выглядеть пёстрой и случайной. Если же расставить цвета по правилу, в каждой пирамиде встретятся все три цвета, и узор будет повторяться по всей звезде.',
      'You have folded twelve units: four red, four gold and four green. If you build the star without thinking, one pyramid ends up with two red units and its neighbour with none, and the star looks patchy and random. If the colours are placed by a rule, every pyramid shows all three colours, and the pattern repeats all over the star.',
      'hook',
    ),
    text(
      'rule',
      '[[origami.colouring-rule|Правило раскраски]] говорит, где в сборке стоят модули разных цветов. Его формулируют через части многогранника из прошлого урока: «в каждой вершине куба три разных цвета» или «в каждой пирамиде звезды три разных цвета».\n\nДля куба из шести модулей правило выполняется, если модули одного цвета стоят на противоположных гранях. Противоположные грани никогда не сходятся в одной вершине, поэтому в каждой вершине встречаются три грани из трёх разных пар.\n\nДля звезды из двенадцати модулей удобно представить октаэдр как два четырёхгранных шатра, сложенных основаниями. Двенадцать рёбер октаэдра делятся на три пояса по четыре ребра, и каждый пояс обходит октаэдр по кругу, как экватор. Каждая треугольная грань касается каждого пояса ровно одним ребром. Поэтому, если раскрасить пояса в три цвета, в каждой грани, а значит и в каждой пирамиде, окажутся три разных цвета.',
      'A [[origami.colouring-rule|colouring rule]] says where units of different colours go in an assembly. It is stated in terms of the polyhedron’s parts from the last lesson: “three different colours at every vertex of the cube” or “three different colours in every pyramid of the star”.\n\nFor the cube of six units the rule holds when units of one colour stand on opposite faces. Opposite faces never meet at a vertex, so every vertex brings together three faces from three different pairs.\n\nFor the star of twelve units it helps to picture the octahedron as two four-sided tents joined at their bases. The twelve edges of the octahedron fall into three belts of four edges, and each belt runs round the octahedron like an equator. Every triangular face touches each belt with exactly one edge. So if the belts are coloured in three colours, every face, and with it every pyramid, gets three different colours.',
    ),
    ...widget(
      'colour',
      'fold.assembly',
      { model: 'origami.model.sonobe-octahedron-12', mode: 'colour', colours: 3, rule: 'three-per-pyramid' },
      bi('В живой модели собрана звезда из двенадцати белых модулей. Ваша задача — раскрасить её тремя цветами так, чтобы в каждой из восьми пирамид было три разных цвета. Пирамида, в которой цвет повторяется, обводится красным, а когда правило выполнено везде, модель сообщает, что раскраска верна.', 'The living model shows the star assembled from twelve white units. Your task is to colour it with three colours so that each of the eight pyramids shows three different colours. A pyramid where a colour repeats is outlined in red, and when the rule holds everywhere, the model says that the colouring is right.'),
      bi('Выберите цвет в палитре под моделью и щёлкните по модулю, чтобы покрасить его; повторный щелчок другим цветом перекрашивает модуль. Звезду можно вращать перетаскиванием, чтобы добраться до модулей сзади. Кнопка «Показать пояса» подсвечивает три пояса октаэдра, если вы застряли. Счётчик под моделью показывает, сколько модулей каждого цвета уже стоит.', 'Pick a colour in the palette under the model and click a unit to paint it; clicking it again with another colour repaints it. Drag to rotate the star and reach the units at the back. The “Show belts” button highlights the three belts of the octahedron if you get stuck. The counter under the model shows how many units of each colour are already in place.'),
      bi('Когда раскраска сойдётся, посмотрите на счётчик: каждого цвета по четыре модуля. Значит, для настоящей звезды нужно сложить по четыре модуля трёх цветов, и раскладывать их по сборке удобно поясами.', 'When the colouring works out, look at the counter: there are four units of each colour. So the real star needs four units in each of three colours, and it is easiest to place them belt by belt.'),
      { step: 'try' },
    ),
    detail(
      'ball',
      'Шар из тридцати модулей тоже раскрашивается тремя цветами, по десять модулей каждого цвета, так что в каждой из двадцати пирамид встречаются три разных цвета. Почему это всегда возможно, объясняет теория графов. Нарисуем по точке в центре каждой грани икосаэдра и соединим точки соседних граней: получится додекаэдр, у которого в каждой вершине сходятся три ребра. Раскраска наших модулей превращается в раскраску рёбер додекаэдра тремя цветами, при которой в каждой вершине три ребра разного цвета. Такую раскраску называют раскраской Тэйта, и для додекаэдра она существует; более того, утверждение, что раскраска Тэйта есть у любого многогранника, в каждой вершине которого сходятся три ребра, равносильно знаменитой теореме о четырёх красках. В практике модуля шар раскрашен по готовой карте, и вам не придётся искать раскраску самим.',
      'The ball of thirty units can also be coloured with three colours, ten units of each, so that each of the twenty pyramids shows three different colours. Graph theory explains why this is always possible. Put a point at the centre of each face of the icosahedron and join the points of neighbouring faces: the result is a dodecahedron, with three edges meeting at every vertex. Colouring our units turns into colouring the dodecahedron’s edges with three colours so that the three edges at every vertex differ. Such a colouring is called a Tait colouring, and the dodecahedron has one; moreover, the statement that every polyhedron with three edges at each vertex has a Tait colouring is equivalent to the famous four colour theorem. In the module’s practice the ball is coloured from a ready map, so you do not have to find the colouring yourself.',
    ),
    quiz('check', 'origami.q.m03-cube-colours', 'origami.q.m03-star-colours'),
    summary(
      'Правило раскраски говорит, где стоят модули каждого цвета. В кубе из шести модулей одинаковые цвета ставят на противоположные грани, и в каждой вершине встречаются три цвета. В звезде из двенадцати модулей каждый цвет занимает один пояс октаэдра из четырёх рёбер, и в каждой пирамиде оказываются три цвета. В следующем уроке вы узнаете, откуда взялось слово «кусудама», и сложите цветок для старинного бумажного шара.',
      'A colouring rule says where units of each colour go. In the cube of six units the same colours go on opposite faces, and three colours meet at every vertex. In the star of twelve units each colour takes one belt of the octahedron, four edges long, and every pyramid gets three colours. In the next lesson you learn where the word “kusudama” comes from and fold a flower for an old-style paper ball.',
    ),
  ],
};
