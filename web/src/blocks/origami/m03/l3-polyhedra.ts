// Module 3, lesson 3 «Вершины, рёбра, грани». Core idea: the number of units
// of an assembly is read off the polyhedron it is built on. In the cube of
// six each unit's middle square is a face; in the star of six, twelve and
// thirty each unit lies on one edge of a tetrahedron, an octahedron or an
// icosahedron, bending its middle square along that edge, and every face
// carries a three-sided pyramid. Counts: Wikipedia «Euler characteristic»
// (table of the Platonic solids) and «Sonobe» (units per assembly).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, quiz, summary, text, widget } from './shared';

export const POLYHEDRA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m03-count-tetra',
    bi('Звезду собирают на тетраэдре: на каждую из его четырёх граней ставят трёхгранную пирамиду, а каждый модуль Сонобе ложится на одно ребро. У тетраэдра четыре вершины, шесть рёбер и четыре грани. Сколько нужно модулей?', 'A star is built on a tetrahedron: a three-sided pyramid stands on each of its four faces, and each Sonobe unit lies on one edge. A tetrahedron has four vertices, six edges and four faces. How many units are needed?'),
    options(
      [bi('Шесть.', 'Six.'), bi('В такой звезде модулей столько же, сколько рёбер у многогранника, а рёбер у тетраэдра шесть.', 'In such a star there are as many units as the polyhedron has edges, and a tetrahedron has six edges.')],
      [bi('Четыре.', 'Four.'), bi('Четыре — число граней и вершин тетраэдра. Модуль в звезде лежит на ребре, поэтому считать нужно рёбра.', 'Four is the number of faces and of vertices of a tetrahedron. A unit of the star lies on an edge, so the edges are what to count.')],
      [bi('Двенадцать.', 'Twelve.'), bi('Двенадцать модулей нужно для звезды на октаэдре, у которого двенадцать рёбер. У тетраэдра рёбер вдвое меньше.', 'Twelve units make the star on an octahedron, which has twelve edges. A tetrahedron has half as many.')],
    ),
    ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
  ),
  {
    id: 'origami.q.m03-match-solids',
    kind: 'match',
    prompt: bi('Сопоставьте сборку из модулей Сонобе с числом модулей в ней.', 'Match each assembly of Sonobe units with the number of units in it.'),
    pairs: [
      { id: 'cube', left: bi('куб, у которого каждый модуль даёт одну грань', 'a cube in which every unit gives one face'), right: bi('6 модулей', '6 units') },
      { id: 'octa', left: bi('звезда на октаэдре, пирамида на каждой из восьми граней', 'a star on an octahedron, a pyramid on each of its eight faces'), right: bi('12 модулей', '12 units') },
      { id: 'icosa', left: bi('шар на икосаэдре, пирамида на каждой из двадцати граней', 'a ball on an icosahedron, a pyramid on each of its twenty faces'), right: bi('30 модулей', '30 units') },
    ],
    concepts: ['origami.polyhedron-edge-vertex-face'],
    explain: bi('В кубе модулей столько, сколько граней, а в звёздах и шарах столько, сколько рёбер: у октаэдра их двенадцать, у икосаэдра тридцать.', 'In the cube there are as many units as faces, and in the stars and balls as many as edges: an octahedron has twelve, an icosahedron thirty.'),
  },
];

export const polyhedraFirst: Lesson = {
  id: 'origami.polyhedra-first',
  block: 'origami',
  title: bi('Вершины, рёбра и грани: сколько модулей нужно', 'Vertices, edges and faces: how many units you need'),
  summary: bi(
    'Каждая сборка из модулей Сонобе стоит на многограннике: куб, тетраэдр, октаэдр или икосаэдр. Сосчитав у многогранника грани или рёбра, вы заранее узнаете, сколько модулей складывать и куда ляжет каждый из них. В уроке вы посмотрите в 3D, как модули занимают свои места в кубе, звезде и шаре, и научитесь читать сборочную карту.',
    'Every assembly of Sonobe units stands on a polyhedron: a cube, a tetrahedron, an octahedron or an icosahedron. By counting the polyhedron’s faces or edges you know in advance how many units to fold and where each of them goes. In this lesson you watch in 3D how units take their places in a cube, a star and a ball, and learn to read an assembly map.',
  ),
  introduces: ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
  uses: ['origami.unit', 'origami.tab-pocket', 'origami.sonobe-unit'],
  tier: 'core',
  minutes: 25,
  sources: src([M.euler, M.platonic, M.sonobe, M.triakisOcta, M.triakisIcosa], [M.euler, M.ruPlatonic, M.sonobe, M.triakisOcta, M.triakisIcosa]),
  sections: [
    text(
      'idea',
      'Вы сложили шесть модулей и хотите шар. Сколько ещё складывать: двадцать четыре, тридцать или шестьдесят? Отвечать наугад дорого, потому что на каждый модуль уходит несколько минут. Ответ даёт многогранник, на котором стоит сборка: стоит сосчитать у него части определённого вида, и число модулей получится само.',
      'You have folded six units and want a ball. How many more to fold: twenty-four, thirty or sixty? Guessing is costly, because each unit takes a few minutes. The answer comes from the polyhedron the assembly stands on: count its parts of the right kind, and the number of units follows.',
      'hook',
    ),
    text(
      'parts',
      'Многогранник — тело, ограниченное плоскими многоугольниками. Каждый такой многоугольник называют гранью. Две соседние грани сходятся по отрезку, который называют ребром, а рёбра сходятся в точках, которые называют вершинами. Эти три слова, [[origami.polyhedron-edge-vertex-face|вершины, рёбра и грани]], понадобятся во всех модульных моделях курса.\n\nДля модулей Сонобе важны четыре многогранника, у которых все грани одинаковые правильные многоугольники.\n\n| Многогранник | Грани | Вершин | Рёбер | Граней |\n|---|---|---|---|---|\n| Тетраэдр | треугольники | 4 | 6 | 4 |\n| Куб | квадраты | 8 | 12 | 6 |\n| Октаэдр | треугольники | 6 | 12 | 8 |\n| Икосаэдр | треугольники | 12 | 30 | 20 |\n\nПроверьте таблицу на кубе, который есть в любом доме, например на игральной кости: у неё шесть граней с очками, восемь углов-вершин и двенадцать рёбер.',
      'A polyhedron is a solid bounded by flat polygons. Each such polygon is called a face. Two neighbouring faces meet along a segment called an edge, and edges meet at points called vertices. These three words, [[origami.polyhedron-edge-vertex-face|vertices, edges and faces]], are needed in every modular model of the course.\n\nFour polyhedra matter for Sonobe units; all their faces are identical regular polygons.\n\n| Polyhedron | Faces are | Vertices | Edges | Faces |\n|---|---|---|---|---|\n| Tetrahedron | triangles | 4 | 6 | 4 |\n| Cube | squares | 8 | 12 | 6 |\n| Octahedron | triangles | 6 | 12 | 8 |\n| Icosahedron | triangles | 12 | 30 | 20 |\n\nCheck the table on a cube that every home has, such as a die: it has six faces with pips, eight corners that are vertices, and twelve edges.',
    ),
    text(
      'where-units-go',
      'Модули Сонобе ложатся на многогранник двумя способами. В кубе из шести модулей квадрат посередине каждого модуля становится гранью куба, а клапаны уходят в карманы двух соседних граней. Поэтому модулей в кубе столько же, сколько граней, то есть шесть.\n\nВ звёздах и шарах модули ложатся иначе. Квадрат посередине модуля перегибается по диагонали, и эта диагональ ложится на ребро многогранника, а две половинки квадрата поднимаются в две соседние пирамиды. На каждой грани многогранника стоит трёхгранная пирамида, и её три стороны дают три разных модуля. Значит, в такой сборке модулей столько, сколько у многогранника рёбер: шесть на тетраэдре, двенадцать на октаэдре и тридцать на икосаэдре. Шар из тридцати модулей — это икосаэдр, на каждую из двадцати граней которого поставили пирамиду.\n\nКартинку, которая показывает, какой модуль ложится на какое ребро или грань и в чей карман входит каждый клапан, называют [[origami.assembly-map|сборочной картой]]. Её читают так же, как схему складывания: по ней видно, какой модуль ставить следующим.',
      'Sonobe units go onto a polyhedron in two ways. In the cube of six units the square in the middle of each unit becomes a face of the cube, and its tabs go into the pockets of two neighbouring faces. So the cube has as many units as faces, that is, six.\n\nStars and balls work differently. The square in the middle of a unit bends along its diagonal, the diagonal lies on an edge of the polyhedron, and the two halves of the square rise into two neighbouring pyramids. A three-sided pyramid stands on every face of the polyhedron, and its three sides come from three different units. So such an assembly has as many units as the polyhedron has edges: six on a tetrahedron, twelve on an octahedron and thirty on an icosahedron. The ball of thirty units is an icosahedron with a pyramid on each of its twenty faces.\n\nA picture that shows which unit lies on which edge or face and whose pocket each tab goes into is called an [[origami.assembly-map|assembly map]]. It is read like a folding diagram: it tells you which unit to put in next.',
    ),
    ...widget(
      'assembly',
      'fold.assembly',
      { models: ['origami.model.kusudama-sonobe-6', 'origami.model.kusudama-sonobe-6t', 'origami.model.kusudama-sonobe-12', 'origami.model.kusudama-sonobe-30'], mode: 'watch' },
      bi('Живая модель показывает четыре сборки из модулей Сонобе: куб из шести модулей, звезду на тетраэдре из шести, звезду на октаэдре из двенадцати и шар на икосаэдре из тридцати. Под сборкой бледными линиями нарисован многогранник, на котором она стоит. Модули влетают на свои места по одному, и каждый раз подсвечивается ребро или грань, которую занимает модуль, и карман, в который входит его клапан.', 'The living model shows four assemblies of Sonobe units: the cube of six units, the star on a tetrahedron of six, the star on an octahedron of twelve and the ball on an icosahedron of thirty. Beneath the assembly the polyhedron it stands on is drawn in pale lines. The units fly into place one at a time, and each time the edge or face the unit takes and the pocket its tab goes into are highlighted.'),
      bi('Выберите сборку переключателем над моделью. «Дальше» ставит следующий модуль, «Назад» убирает его, а подпись под моделью говорит, какой клапан в какой карман вошёл. Переключатель «Многогранник» прячет или показывает бледный каркас. Модель вращается перетаскиванием.', 'Choose an assembly with the switch above the model. “Next” puts in the next unit, “Back” takes it out, and the caption under the model says which tab went into which pocket. The “Polyhedron” toggle hides or shows the pale frame. Drag to rotate the model.'),
      bi('Пройдите звезду на октаэдре до конца и посчитайте модули: их двенадцать, по числу рёбер, а пирамид восемь, по числу граней. Тот же счёт пригодится в практике модуля, когда вы будете решать, сколько модулей складывать для шара.', 'Go through the star on the octahedron to the end and count the units: there are twelve, one for each edge, and eight pyramids, one for each face. The same counting helps in the module’s practice, when you decide how many units to fold for the ball.'),
    ),
    quiz('check', 'origami.q.m03-count-tetra', 'origami.q.m03-match-solids'),
    summary(
      'Многогранник ограничен гранями, грани сходятся по рёбрам, рёбра сходятся в вершинах. В кубе из модулей Сонобе каждый модуль даёт грань, поэтому модулей шесть. В звёздах и шарах каждый модуль лежит на ребре, а на гранях стоят пирамиды, поэтому модулей столько, сколько рёбер: шесть, двенадцать или тридцать. Сборочная карта показывает место каждого модуля. В следующем уроке вы раскрасите сборку так, чтобы рядом не оказалось двух модулей одного цвета.',
      'A polyhedron is bounded by faces, faces meet along edges, and edges meet at vertices. In a cube of Sonobe units each unit gives a face, so there are six units. In stars and balls each unit lies on an edge and pyramids stand on the faces, so there are as many units as edges: six, twelve or thirty. An assembly map shows where each unit goes. In the next lesson you colour an assembly so that no two units of one colour end up side by side.',
    ),
  ],
};
