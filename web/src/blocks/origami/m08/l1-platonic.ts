// Lesson origami.platonic «Пять правильных многогранников» (plan §7, module 8,
// lesson 1). The learner turns the five solids in the live model, counts their
// vertices, edges and faces, and learns why there are exactly five: the face
// angles at a vertex must add up to less than a full turn.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, more, options, quiz, solids, text } from './shared';
import { src } from './sources';

export const L1_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m08-why-five',
    bi(
      'Почему не бывает правильного многогранника из шестиугольников, по три в каждой вершине?',
      'Why is there no regular polyhedron made of hexagons, three at each vertex?',
    ),
    options(
      bi('Три угла шестиугольника по 120° дают ровно 360°, и вершина остаётся плоской: бумага не поднимается в объём.', 'Three hexagon angles of 120° add up to exactly 360°, so the vertex stays flat: the paper does not rise into a solid.'),
      [bi('Из шестиугольной бумаги нельзя сложить грань.', 'A face cannot be folded from hexagonal paper.'), bi('Шестиугольный лист складывается так же легко, как квадратный; дело в углах при вершине, а не в бумаге.', 'A hexagonal sheet folds as easily as a square one; the problem is the angles at the vertex, not the paper.')],
      [bi('У шестиугольника слишком много сторон, и модули не удержат друг друга.', 'A hexagon has too many sides, and the units will not hold one another.'), bi('Число сторон само по себе ничему не мешает: усечённый икосаэдр, «мяч», собран из шестиугольников и пятиугольников. Мешает только сумма углов в вершине.', 'The number of sides alone is no obstacle: the truncated icosahedron, the "football", is built of hexagons and pentagons. Only the sum of the angles at a vertex gets in the way.')],
      [bi('Такой многогранник есть, но его редко складывают.', 'Such a polyhedron exists, it is just rarely folded.'), bi('Его нет: три шестиугольника заполняют плоскость вокруг точки, как пчелиные соты, и замкнуть их в тело нельзя.', 'It does not exist: three hexagons fill the plane round a point, like a honeycomb, and they cannot be closed into a solid.')],
    ),
    ['origami.platonic-solids'],
  ),
  mcq(
    'origami.q.m08-count-units',
    bi(
      'Вы собираете звезду из двенадцати модулей Сонобе на октаэдре из модулей Сонобе: каждый модуль ложится на одно ребро. Сколько модулей сложить?',
      'You are assembling an octahedron with stars from Sonobe units: each unit lies along one edge. How many units do you fold?',
    ),
    options(
      bi('12, по числу рёбер октаэдра', '12, the number of the octahedron\'s edges'),
      [bi('8, по числу граней', '8, the number of faces'), bi('Восемь граней дадут восемь пирамидок, но каждую пирамидку складывают три модуля, а каждый модуль участвует в двух пирамидках: модулей столько, сколько рёбер.', 'Eight faces give eight pyramids, but each pyramid is made by three units, and each unit takes part in two pyramids: there are as many units as edges.')],
      [bi('6, по числу вершин', '6, the number of vertices'), bi('Вершин у октаэдра шесть, но модуль Сонобе привязан к ребру, а не к вершине.', 'The octahedron has six vertices, but a Sonobe unit belongs to an edge, not to a vertex.')],
      [bi('24, по два модуля на каждое ребро октаэдра', '24, two units on every edge of the octahedron'), bi('На одно ребро приходится один модуль: два кармана и два клапана модуля входят в пирамидки обеих соседних граней.', 'One unit goes to one edge: its two pockets and two tabs serve both neighbouring faces.')],
    ),
    ['origami.platonic-solids', 'origami.sonobe-unit'],
  ),
];

export const L1: Lesson = {
  id: 'origami.platonic',
  block: 'origami',
  title: bi('Пять правильных многогранников', 'The five regular polyhedra'),
  summary: bi(
    'Почему правильных многогранников ровно пять, как сосчитать у них вершины, рёбра и грани и почему эти числа сразу говорят, сколько модулей складывать.',
    'Why there are exactly five regular polyhedra, how to count their vertices, edges and faces, and why that number tells you at once how many units to fold.',
  ),
  introduces: ['origami.platonic-solids'],
  uses: ['origami.unit', 'origami.sonobe-unit', 'origami.polyhedron-edge-vertex-face', 'origami.tab-pocket'],
  tier: 'core',
  minutes: 30,
  sections: [
    text(
      'hook',
      'В третьей части курса вы собрали из модулей Сонобе куб, звезду из двенадцати модулей и шар из тридцати. Каждая такая сборка держится на многограннике, который не видно: под звездой спрятан октаэдр, под шаром — икосаэдр, и модули ложатся на их рёбра. Чтобы собирать новые тела, а не только повторять схемы, нужно знать сами многогранники: какие из них бывают, сколько у каждого вершин, рёбер и граней и почему этих чисел хватает, чтобы заранее сказать, сколько квадратиков сложить. Этот урок начинает с самых симметричных тел, правильных многогранников, и к его концу вы будете знать все пять и причину, по которой шестого нет.',
      'In the third part of the course you assembled a cube, a twelve-unit star and a thirty-unit ball from Sonobe units. Each of these assemblies rests on a polyhedron you cannot see: an octahedron is hidden under the star, an icosahedron under the ball, and the units lie along their edges. To build new solids rather than only repeat diagrams, you need to know the polyhedra themselves: which ones exist, how many vertices, edges and faces each has, and why those numbers are enough to say in advance how many squares to fold. This lesson starts with the most symmetric solids, the regular polyhedra, and by its end you will know all five and the reason there is no sixth.',
      'hook',
    ),
    text(
      'what-regular',
      'Многогранник называют правильным, когда у него выполнены три условия. Все грани — одинаковые правильные многоугольники, то есть у каждой грани все стороны и все углы равны. В каждой вершине сходится одно и то же число граней. И тело выпуклое: в нём нет впадин, и любой отрезок между двумя его точками лежит внутри. Куб подходит под все три условия: шесть одинаковых квадратов, по три в каждой вершине. Пирамида с квадратным основанием не подходит, потому что у неё грани разные, а в вершине на макушке сходятся четыре грани, тогда как в углах основания три.',
      'A polyhedron is called regular when three conditions hold. All its faces are the same regular polygon, that is, every face has all sides and all angles equal. The same number of faces meets at every vertex. And the solid is convex: it has no dents, and any segment between two of its points lies inside it. The cube meets all three conditions: six identical squares, three at every vertex. A pyramid on a square base does not, because its faces differ, and four faces meet at its apex while three meet at the corners of the base.',
    ),
    text(
      'why-five',
      'Почему таких тел всего пять, можно проверить листом бумаги. Сложите в одной точке три равносторонних треугольника: их углы по 60° дают в сумме 180°, и треугольники можно согнуть в уголок, который станет вершиной тетраэдра. Четыре треугольника дают 240° и вершину октаэдра, пять дают 300° и вершину икосаэдра. Шесть треугольников дают ровно 360°, лежат на столе плоско и вершины не образуют. Тот же опыт с квадратами (90°) разрешает только три квадрата в вершине, и это куб; с правильными пятиугольниками, у которых угол 108°, тоже только три, и это додекаэдр. Шестиугольник с углом 120° даёт плоскость уже при трёх гранях. Значит, вершина объёмного тела возможна, только пока сумма углов граней в ней меньше полного оборота, и вариантов остаётся ровно пять: тетраэдр, октаэдр, икосаэдр, куб и додекаэдр. Это доказательство с перебором вершин приведено в последней, тринадцатой книге «Начал» Евклида.',
      'You can check why there are only five such solids with a sheet of paper. Put three equilateral triangles together at one point: their 60° angles add up to 180°, and the triangles bend into a corner that becomes a vertex of a tetrahedron. Four triangles give 240° and a vertex of an octahedron, five give 300° and a vertex of an icosahedron. Six triangles give exactly 360°, lie flat on the table and make no vertex at all. The same experiment with squares (90°) allows only three squares at a vertex, which is the cube; with regular pentagons, whose angle is 108°, also only three, which is the dodecahedron. A hexagon, with its 120° angle, already lies flat with three faces. So a vertex of a solid is possible only while the face angles at it add up to less than a full turn, and exactly five options remain: the tetrahedron, octahedron, icosahedron, cube and dodecahedron. This proof by going through the possible vertices is given in the last, thirteenth book of Euclid\'s Elements.',
    ),
    text(
      'look-intro',
      'Ниже показана живая модель: все пять тел, которые можно поворачивать и считать. Начните с куба, у которого всё легко проверить по памяти, а потом выберите додекаэдр или икосаэдр, где на глаз уже не сосчитать. Смотрите на то, что происходит, когда вы поворачиваете тело: часть вершин и рёбер уходит назад, и без поворота их не отметить. Подсчёт закончен, когда «Проверить счёт» подтвердит вершины, рёбра и грани.',
      'Below is a live model: all five solids, to turn and to count. Start with the cube, where you can check everything from memory, then pick the dodecahedron or the icosahedron, where counting by eye no longer works. Watch what happens when you turn the solid: some vertices and edges go round to the back, and you cannot mark them without turning. The count is done when "Check the count" confirms the vertices, the edges and the faces.',
      'look',
    ),
    howto(
      'look-howto',
      'Тяните тело мышью или пальцем, чтобы повернуть его; стрелки на клавиатуре тоже поворачивают. Кнопки «Считать вершины», «Считать рёбра» и «Считать грани» выбирают, что вы отмечаете. Щелчок по элементу ставит на него номер, повторный щелчок снимает отметку. «Проверить счёт» сравнивает ваше число с настоящим.',
      'Drag the solid with the mouse or a finger to turn it; the arrow keys turn it too. The buttons "Count vertices", "Count edges" and "Count faces" choose what you mark. A click on an element puts a number on it, and a second click removes the mark. "Check the count" compares your number with the real one.',
    ),
    solids('look', { mode: 'count', solids: ['cube', 'tetrahedron', 'octahedron', 'dodecahedron', 'icosahedron'] }),
    text(
      'table',
      'Вот что получается у всех пяти тел. У тетраэдра 4 вершины, 6 рёбер и 4 грани; у куба 8 вершин, 12 рёбер и 6 граней; у октаэдра 6 вершин, 12 рёбер и 8 граней; у додекаэдра 20 вершин, 30 рёбер и 12 граней; у икосаэдра 12 вершин, 30 рёбер и 20 граней. В этом списке видны пары: у куба и октаэдра одинаковое число рёбер, а вершины и грани меняются местами, и то же у додекаэдра с икосаэдром. Почему так выходит, объясняет последний урок модуля.',
      'Here is what the five solids give. The tetrahedron has 4 vertices, 6 edges and 4 faces; the cube 8 vertices, 12 edges and 6 faces; the octahedron 6 vertices, 12 edges and 8 faces; the dodecahedron 20 vertices, 30 edges and 12 faces; the icosahedron 12 vertices, 30 edges and 20 faces. The list shows pairs: the cube and the octahedron have the same number of edges while their vertices and faces swap, and so do the dodecahedron and the icosahedron. Why that happens is explained in the last lesson of the module.',
    ),
    text(
      'units',
      'Для складывания эти числа означают количество модулей. Модуль Сонобе в сборке на тело из треугольников всегда ложится на одно ребро: его клапаны уходят в карманы соседей с двух сторон, и над каждой гранью три модуля образуют пирамидку. Поэтому звезда на октаэдре требует двенадцать модулей, а шар на икосаэдре тридцать. Если модуль, наоборот, сам служит гранью, как в гранях со скрепками из практики этой части курса, то граней нужно столько, сколько их у тела, а скрепок столько, сколько рёбер: додекаэдр складывается из двенадцати пятиугольников и тридцати скрепок.',
      'For folding these numbers are unit counts. In an assembly on a solid made of triangles, a Sonobe unit always lies along one edge: its tabs go into the pockets of its neighbours on both sides, and over each face three units form a pyramid. So the star on the octahedron takes twelve units and the ball on the icosahedron thirty. If, on the contrary, a unit is a face itself, as in the system of faces and clips in this module\'s practice, you need as many faces as the solid has and as many clips as it has edges: the dodecahedron is folded from twelve pentagons and thirty clips.',
    ),
    ...more(
      text(
        'history',
        'Правильные многогранники называют платоновыми телами, потому что Платон в диалоге «Тимей» связал четыре из них со стихиями: огонь с тетраэдром, воздух с октаэдром, воду с икосаэдром, землю с кубом, а додекаэдр, по его словам, бог использовал, чтобы расположить созвездия на небе. Теэтету, современнику Платона, приписывают первое математическое описание всех пяти тел и, возможно, первое доказательство того, что других нет. Иоганн Кеплер в «Тайне мироздания» (1596) пытался объяснить расстояния между шестью известными тогда планетами, вкладывая пять тел друг в друга между сферами орбит. Модель не подтвердилась, но работа над ней привела его к законам движения планет.',
        'The regular polyhedra are called Platonic solids because Plato, in the dialogue Timaeus, linked four of them with the elements: fire with the tetrahedron, air with the octahedron, water with the icosahedron and earth with the cube, while the dodecahedron, he wrote, was used by the god to arrange the constellations in the heavens. Theaetetus, a contemporary of Plato, is credited with describing all five mathematically and perhaps with the first proof that there are no others. Johannes Kepler, in Mysterium Cosmographicum (1596), tried to explain the distances between the six planets known then by nesting the five solids between the spheres of their orbits. The model had to be abandoned, but working on it led him to his laws of planetary motion.',
      ),
    ),
    quiz('exit', ...L1_QUIZ.map((q) => q.id)),
  ],
  sources: src(['wiki-platonic', 'wiki-sonobe'], ['ru-platonic']),
};
