// Lesson origami.three-colouring «Раскраска в три цвета» (plan §7, module 8,
// lesson 4). The rule of Sonobe assemblies (the three units of every pyramid
// differ), the octahedron solved by its three "equators", the icosahedron as a
// virtual task in the live model, and the colouring of face units, where
// neighbours must differ and four colours always suffice.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, more, options, quiz, solids, text } from './shared';
import { src } from './sources';

export const L4_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m08-octa-colours',
    bi(
      'Звезда из двенадцати модулей Сонобе раскрашена в три цвета по правилу «у каждой пирамидки три разных цвета». Сколько модулей каждого цвета в ней?',
      'A twelve-unit Sonobe star is coloured in three colours by the rule "every pyramid has three different colours". How many units of each colour does it have?',
    ),
    options(
      bi('По четыре: каждый цвет занимает один «экватор» октаэдра из четырёх рёбер.', 'Four each: every colour takes one "equator" of the octahedron, four edges long.'),
      [bi('Шесть, четыре и два: правило раскраски не требует, чтобы цветов было поровну.', 'Six, four and two: the colouring rule does not require equal numbers of each colour.'), bi('У каждой из восьми пирамидок по одному модулю каждого цвета, а каждый модуль входит в две пирамидки, поэтому модулей каждого цвета 8 / 2 = 4, и иначе не выйдет.', 'Each of the eight pyramids has one unit of every colour, and each unit belongs to two pyramids, so there are 8 / 2 = 4 units of each colour, and it cannot be otherwise.')],
      [bi('По три, а остальные три модуля любого цвета.', 'Three each, and the remaining three units in any colour.'), bi('Модулей двенадцать, и правило задаёт цвет каждого: лишних модулей «любого цвета» не остаётся.', 'There are twelve units, and the rule sets the colour of every one: no units are left over for "any colour".')],
    ),
    ['origami.three-colouring'],
  ),
  mcq(
    'origami.q.m08-face-colours',
    bi(
      'Вы собираете октаэдр из восьми треугольных граней со скрепками и хотите, чтобы соседние грани были разного цвета. Какого наименьшего числа цветов хватит?',
      'You are assembling an octahedron from eight triangular face units with clips and want neighbouring faces to differ in colour. What is the smallest number of colours that will do?',
    ),
    options(
      bi('Двух: в каждой вершине сходятся четыре грани, и их можно чередовать, как клетки шахматной доски.', 'Two: four faces meet at every vertex, and they can alternate like the squares of a chessboard.'),
      [bi('Трёх, как у звезды Сонобе.', 'Three, as for the Sonobe star.'), bi('У звезды Сонобе другое правило: там различаются модули одной пирамидки, то есть рёбра. Здесь различаются соседние грани, и для октаэдра хватает двух цветов.', 'The Sonobe star has a different rule: there the units of one pyramid, that is, the edges, must differ. Here neighbouring faces must differ, and two colours are enough for the octahedron.')],
      [bi('Четырёх: столько нужно любому многограннику.', 'Four: that is what any polyhedron needs.'), bi('Четыре цвета — это верхняя граница: больше не нужно никогда. Но многим телам хватает меньшего, и октаэдру двух.', 'Four colours is an upper bound: more are never needed. But many solids need fewer, and the octahedron needs two.')],
    ),
    ['origami.three-colouring', 'origami.colouring-rule'],
  ),
];

export const L4: Lesson = {
  id: 'origami.three-colouring',
  block: 'origami',
  title: bi('Раскраска в три цвета', 'Colouring in three colours'),
  summary: bi(
    'Как раскрасить звезду из двенадцати и шар из тридцати модулей Сонобе так, чтобы у каждой пирамидки были три разных цвета, и сколько цветов нужно граням многогранника.',
    'How to colour a twelve-unit star and a thirty-unit ball of Sonobe units so that every pyramid has three different colours, and how many colours the faces of a polyhedron need.',
  ),
  introduces: ['origami.three-colouring'],
  uses: ['origami.sonobe-unit', 'origami.colouring-rule', 'origami.assembly-map', 'origami.platonic-solids', 'origami.euler-formula'],
  tier: 'core',
  minutes: 25,
  sections: [
    text(
      'hook',
      'Вы сложили двенадцать модулей Сонобе, по четыре красных, жёлтых и бирюзовых, собрали звезду, и она выглядит пёстрой и неряшливой: в одной пирамидке встретились два красных модуля, а в соседней красного нет вовсе. Красивая звезда получается, когда у каждой пирамидки три разных цвета, и в третьем модуле вы уже видели это правило на готовой сборочной карте. Этот урок объясняет, как найти такую раскраску самому для любого тела, почему для октаэдра она находится за минуту и сколько цветов вообще может понадобиться.',
      'You folded twelve Sonobe units, four each in red, yellow and teal, assembled the star, and it looks motley and untidy: two red units met in one pyramid, while the next pyramid has no red at all. A beautiful star comes out when every pyramid has three different colours, and in module 3 you saw this rule on a ready assembly map. This lesson explains how to find such a colouring yourself for any solid, why for the octahedron it takes a minute and how many colours may be needed at all.',
      'hook',
    ),
    text(
      'rule',
      'Вспомним, как устроена сборка Сонобе на теле из треугольников. Каждый модуль лежит на одном ребре, и над каждой треугольной гранью три модуля её рёбер сходятся в пирамидку. Значит, правило «у пирамидки три разных цвета» — это правило о рёбрах: три ребра каждого треугольника должны получить три разных цвета. Задача раскраски сводится к тому, чтобы покрасить рёбра многогранника так, чтобы ни у одной грани два ребра не совпали по цвету.',
      'Recall how a Sonobe assembly on a solid of triangles works. Each unit lies along one edge, and over each triangular face the three units of its edges meet in a pyramid. So the rule "a pyramid has three different colours" is a rule about edges: the three edges of every triangle must get three different colours. The colouring problem comes down to colouring the edges of the polyhedron so that no face has two edges of the same colour.',
    ),
    text(
      'octahedron',
      'Для октаэдра решение видно сразу, если найти у него «экваторы». Поставьте октаэдр на вершину: четыре ребра вокруг его середины образуют квадрат, который опоясывает тело. Таких квадратов три, по одному для каждой пары противоположных вершин, и вместе они содержат все двенадцать рёбер. Каждая грань октаэдра касается каждого экватора ровно одним ребром, поэтому, если покрасить каждый экватор в свой цвет, у каждой пирамидки окажутся три разных цвета. Отсюда же видно, что модулей каждого цвета должно быть по четыре.',
      'For the octahedron the solution is plain once you find its "equators". Stand the octahedron on a vertex: the four edges round its middle form a square that girdles the solid. There are three such squares, one for each pair of opposite vertices, and together they contain all twelve edges. Every face of the octahedron touches every equator in exactly one edge, so if each equator is coloured in a colour of its own, every pyramid ends up with three different colours. This also shows that there must be four units of each colour.',
    ),
    text(
      'look-intro',
      'У икосаэдра экваторов нет, и раскраску тридцати модулей приходится искать. Живая модель ниже показывает икосаэдр, на рёбрах которого вы раскрашиваете модули Сонобе; цветная полоса вдоль ребра показывает модуль, а красная обводка отмечает грань, где правило нарушено. Начните с одной вершины: вокруг неё пять граней, и соседние рёбра из пяти, которые из неё выходят, должны различаться по цвету; двух цветов на пять рёбер не хватит, понадобятся все три. Задание выполнено, когда все тридцать модулей раскрашены и ни одна грань не обведена. Если хотите сначала потренироваться, выберите в списке октаэдр и раскрасьте его по экваторам.',
      'The icosahedron has no equators, and the colouring of thirty units has to be searched for. The live model below gives an icosahedron on whose edges you colour Sonobe units; a coloured band along an edge shows a unit, and a red outline marks a face where the rule is broken. Start from one vertex: five faces surround it, and the colours of the five edges leaving it must alternate so that neighbouring edges differ. The task is done when all thirty units are coloured and no face is outlined. If you want to practise first, pick the octahedron in the list and colour it by its equators.',
      'look',
    ),
    howto(
      'look-howto',
      'Щёлкните по ребру, чтобы дать модулю следующий цвет; после третьего цвета щелчок снимает цвет. Тяните тело мышью или пальцем, чтобы добраться до задних рёбер. Под холстом показано, сколько модулей ещё без цвета и на скольких гранях правило нарушено. «Стереть цвета» начинает заново.',
      'Click an edge to give its unit the next colour; after the third colour a click removes the colour. Drag the solid with the mouse or a finger to reach the back edges. Under the canvas you see how many units are still uncoloured and at how many faces the rule is broken. "Clear colours" starts again.',
    ),
    solids('try-icosahedron', { mode: 'colour', solids: ['icosahedron', 'octahedron', 'tetrahedron'], rule: 'units-round-face', colours: 3 }, 'try'),
    text(
      'after',
      'Если вы раскрасили икосаэдр, посмотрите на результат: модулей каждого цвета ровно по десять, по той же причине, что у октаэдра по четыре. Двадцать пирамидок содержат по одному модулю каждого цвета, а каждый модуль входит в две пирамидки. Тот же подсчёт работает для любого тела из треугольников, на котором раскраска в три цвета существует: модулей каждого цвета F / 2, то есть треть всех рёбер.',
      'If you coloured the icosahedron, look at the result: there are exactly ten units of each colour, for the same reason the octahedron has four of each. Twenty pyramids contain one unit of every colour, and every unit belongs to two pyramids. The same count works for any solid of triangles on which a three-colouring exists: there are F / 2 units of each colour, that is, a third of all the edges.',
    ),
    text(
      'faces',
      'У граней со скрепками правило другое: различаться должны соседние грани, те, что делят ребро. Поэтому разным телам нужно разное число цветов. Кубу хватает трёх, потому что противоположные грани не соприкасаются и могут быть одного цвета. Октаэдру хватает двух: в каждой его вершине сходятся четыре грани, и их можно чередовать, как клетки шахматной доски. Тетраэдру нужны все четыре, потому что каждые две его грани соседствуют, и додекаэдру тоже нужны четыре цвета, а икосаэдру хватает трёх. Больше четырёх цветов не понадобится ни одному выпуклому многограннику: его поверхность можно растянуть на плоскость так, что соседние грани останутся соседними, и получится карта, а теорема о четырёх красках, которую в 1976 году доказали Кеннет Аппель и Вольфганг Хакен, утверждает, что любую такую карту можно раскрасить в четыре цвета.',
      'Faces with clips have a different rule: neighbouring faces, the ones that share an edge, must differ. Here the number of colours varies from solid to solid. The cube needs three, because opposite faces do not touch and may share a colour. The octahedron needs two: four faces meet at each of its vertices, and they can alternate like the squares of a chessboard. The tetrahedron needs all four, because every two of its faces are neighbours, the dodecahedron also needs four, and the icosahedron three. No convex polyhedron will ever need more than four colours: its surface can be spread out into a map on the plane, and the four colour theorem, proved by Kenneth Appel and Wolfgang Haken in 1976, states that any such map can be coloured in four colours.',
    ),
    ...more(
      howto(
        'faces-howto',
        'Здесь можно раскрасить грани: щелчок по грани даёт ей следующий из четырёх цветов. Выберите тело в списке и найдите наименьшее число цветов, при котором ни одна грань не обведена красным.',
        'Here you can colour faces: a click on a face gives it the next of four colours. Pick a solid in the list and find the smallest number of colours at which no face is outlined in red.',
      ),
      solids('faces-colour', { mode: 'colour', solids: ['dodecahedron', 'cube', 'octahedron', 'tetrahedron', 'icosahedron'], rule: 'neighbour-faces', colours: 4 }),
    ),
    quiz('exit', ...L4_QUIZ.map((q) => q.id)),
  ],
  sources: src(['wiki-sonobe', 'wiki-platonic', 'wiki-four-colour'], ['ru-platonic']),
};
