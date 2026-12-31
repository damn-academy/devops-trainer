// The module 8 exam origami.exam.m08 (plan §7: Euler is critical, colouring,
// an assembly map of a new solid). Every task uses solids the lessons did not
// count, pools give a retake after 24 hours another variant, and one task
// (10%) needs a fact the course did not teach.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { mcq, options } from './shared';

const q = (id: string, weight: number, item: ReturnType<typeof mcq>, extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, kind: 'quiz', item, ...extra }) as ExamTask;

export const EXAM_M08: Exam = {
  id: 'origami.exam.m08',
  block: 'origami',
  title: bi('Экзамен модуля 8: модульные многогранники', 'Module 8 exam: modular polyhedra'),
  intro: bi(
    'Вы готовите набор модулей для тел, которых в уроках не было: по описанию тела нужно найти, сколько модулей сложить, как их раскрасить и как устроена сборочная карта. Задача на формулу Эйлера обязательна для сдачи.',
    'You are preparing sets of units for solids the lessons did not show: from a description of a solid you find how many units to fold, how to colour them and what the assembly map looks like. The Euler problem must be solved to pass.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: ['wikipedia'],
  tasks: [
    q('euler-snub', 30, mcq(
      'origami.x.m08-euler-snub',
      bi('Плосконосый куб состоит из 32 треугольников и 6 квадратов, вершин у него 24. Вы собираете его из граней со скрепками. Сколько скрепок нужно?', 'The snub cube consists of 32 triangles and 6 squares and has 24 vertices. You assemble it from face units with clips. How many clips do you need?'),
      options(bi('60', '60'), [bi('38', '38'), bi('38 — число граней, а скрепка держит ребро: E = V + F − 2 = 24 + 38 − 2 = 60.', '38 is the number of faces, while a clip holds an edge: E = V + F − 2 = 24 + 38 − 2 = 60.')], [bi('120', '120'), bi('120 — сумма сторон всех граней, 32 × 3 + 6 × 4; каждое ребро в ней посчитано дважды.', '120 is the sum of the sides of all faces, 32 × 3 + 6 × 4; every edge is counted twice in it.')], [bi('62', '62'), bi('62 — это V + F; формула Эйлера вычитает ещё два.', '62 is V + F; Euler\'s formula subtracts two more.')]),
      ['origami.euler-formula'],
    ), { critical: true, pool: 'euler' }),
    q('euler-rhombicosi', 30, mcq(
      'origami.x.m08-euler-rhombicosi',
      bi('Ромбоикосододекаэдр состоит из 20 треугольников, 30 квадратов и 12 пятиугольников, вершин у него 60. Сколько скрепок нужно, чтобы собрать его из граней?', 'The rhombicosidodecahedron consists of 20 triangles, 30 squares and 12 pentagons and has 60 vertices. How many clips are needed to assemble it from face units?'),
      options(bi('120', '120'), [bi('62', '62'), bi('62 — число граней; скрепок столько, сколько рёбер: E = V + F − 2 = 60 + 62 − 2 = 120.', '62 is the number of faces; there are as many clips as edges: E = V + F − 2 = 60 + 62 − 2 = 120.')], [bi('240', '240'), bi('240 — сумма сторон всех граней; каждое ребро — сторона двух граней, поэтому рёбер вдвое меньше.', '240 is the sum of the sides of all faces; every edge is a side of two faces, so there are half as many edges.')], [bi('60', '60'), bi('60 — число вершин, а не рёбер.', '60 is the number of vertices, not edges.')]),
      ['origami.euler-formula'],
    ), { critical: true, pool: 'euler' }),
    q('colour-icosa', 20, mcq(
      'origami.x.m08-colour-icosa',
      bi('Шар из тридцати модулей Сонобе раскрашен в три цвета так, что у каждой из двадцати пирамидок три разных цвета. Сколько модулей каждого цвета?', 'A thirty-unit Sonobe ball is coloured in three colours so that each of its twenty pyramids has three different colours. How many units of each colour are there?'),
      options(bi('По десять', 'Ten each'), [bi('Двенадцать, десять и восемь', 'Twelve, ten and eight'), bi('В каждой пирамидке по одному модулю каждого цвета, а модуль входит в две пирамидки: модулей каждого цвета 20 / 2 = 10.', 'Every pyramid has one unit of each colour, and a unit belongs to two pyramids: 20 / 2 = 10 units of each colour.')], [bi('По двадцать', 'Twenty each'), bi('Двадцать — число пирамидок; каждый модуль посчитан в них дважды.', 'Twenty is the number of pyramids; each unit is counted twice in them.')]),
      ['origami.three-colouring'],
    ), { pool: 'colour' }),
    q('colour-bipyramid', 20, mcq(
      'origami.x.m08-colour-bipyramid',
      bi('Треугольную бипирамиду из девяти модулей Сонобе раскрасили в три цвета по правилу пирамидок. Сколько модулей каждого цвета?', 'A nine-unit Sonobe triangular bipyramid is coloured in three colours by the pyramid rule. How many units of each colour are there?'),
      options(bi('По три', 'Three each'), [bi('По два, и три модуля любого цвета', 'Two each, plus three units of any colour'), bi('Пирамидок шесть, в каждой по одному модулю каждого цвета, а каждый модуль входит в две пирамидки, поэтому модулей каждого цвета 6 / 2 = 3 и свободных не остаётся.', 'Six pyramids, each with one unit of every colour, a unit in two of them: 6 / 2 = 3 units of each colour, none left free.')], [bi('По шесть', 'Six each'), bi('Шесть — число пирамидок, а не модулей одного цвета.', 'Six is the number of pyramids, not of units of one colour.')]),
      ['origami.three-colouring'],
    ), { pool: 'colour' }),
    q('map-pbp', 25, mcq(
      'origami.x.m08-map-pbp',
      bi('Вы составляете сборочную карту звезды Сонобе на пятиугольной бипирамиде с десятью треугольными гранями. Какая карта верна?', 'You are drawing up the assembly map of a Sonobe star on the pentagonal bipyramid with ten triangular faces. Which map is right?'),
      options(
        bi('15 модулей, по одному на ребро; 10 пирамидок, каждая из трёх модулей; каждый модуль входит в две пирамидки.', '15 units, one per edge; 10 pyramids of three units each; every unit belongs to two pyramids.'),
        [bi('10 модулей, по одному на грань; каждый модуль сам образует пирамидку.', '10 units, one per face; each unit forms a pyramid by itself.'), bi('Модуль Сонобе ложится на ребро, а пирамидку образуют три модуля; одному модулю пирамидку не закрыть.', 'A Sonobe unit lies along an edge, and a pyramid is formed by three units; one unit cannot close a pyramid.')],
        [bi('7 модулей, по одному на вершину; вокруг каждой вершины пирамидки сходятся к модулю, который стоит в её центре.', '7 units, one per vertex; round each vertex the pyramids meet at the unit that stands at its centre.'), bi('Вершин семь, но модуль привязан к ребру, а не к вершине.', 'There are seven vertices, but a unit belongs to an edge, not a vertex.')],
      ),
      ['origami.euler-formula', 'origami.sonobe-unit'],
    ), { pool: 'map' }),
    q('map-prism', 25, mcq(
      'origami.x.m08-map-prism',
      bi('Вы составляете сборочную карту звезды Сонобе на трижды наращённой призме с четырнадцатью треугольными гранями. Какая карта верна?', 'You are drawing up the assembly map of a Sonobe star on the triaugmented prism with fourteen triangular faces. Which map is right?'),
      options(
        bi('21 модуль, по одному на ребро; 14 пирамидок по три модуля; каждый модуль входит в две пирамидки.', '21 units, one per edge; 14 pyramids of three units each; every unit belongs to two pyramids.'),
        [bi('42 модуля, по три на каждую грань.', '42 units, three for each face.'), bi('42 — это все стороны граней; каждое ребро в этом счёте встречается дважды, поэтому модулей вдвое меньше.', '42 is all the sides of the faces; every edge appears twice in this count, so there are half as many units.')],
        [bi('14 модулей, по одному на грань.', '14 units, one per face.'), bi('Модуль Сонобе ложится на ребро, и рёбер у этого тела 21.', 'A Sonobe unit lies along an edge, and this solid has 21 edges.')],
      ),
      ['origami.euler-formula', 'origami.sonobe-unit'],
    ), { pool: 'map' }),
    q('dual-truncoct', 15, mcq(
      'origami.x.m08-dual-truncoct',
      bi('У усечённого октаэдра 24 вершины, 36 рёбер и 14 граней. Что можно сказать о двойственном ему теле?', 'The truncated octahedron has 24 vertices, 36 edges and 14 faces. What can be said about its dual?'),
      options(bi('14 вершин, 36 рёбер, 24 грани', '14 vertices, 36 edges, 24 faces'), [bi('24 вершины, 14 рёбер, 36 граней', '24 vertices, 14 edges, 36 faces'), bi('Рёбра у двойственных тел совпадают, меняются местами вершины и грани.', 'Dual solids share their edges; the vertices and faces swap.')], [bi('24 вершины, 36 рёбер, 14 граней', '24 vertices, 36 edges, 14 faces'), bi('Так было бы, только если бы тело было двойственно само себе, как тетраэдр; здесь вершин и граней разное число.', 'That would be so only if the solid were its own dual, like the tetrahedron; here the numbers of vertices and faces differ.')]),
      ['origami.dual-polyhedron'],
    ), { pool: 'dual' }),
    q('dual-cubocta', 15, mcq(
      'origami.x.m08-dual-cubocta',
      bi('У кубооктаэдра 12 вершин, 24 ребра и 14 граней. Сколько скрепок нужно, чтобы собрать из граней тело, двойственное ему?', 'The cuboctahedron has 12 vertices, 24 edges and 14 faces. How many clips are needed to assemble its dual from face units?'),
      options(bi('24', '24'), [bi('14', '14'), bi('14 — число вершин двойника; скрепки держат рёбра, а их у двойственных тел поровну, 24.', '14 is the number of vertices of the dual; clips hold edges, and dual solids have equally many of them, 24.')], [bi('12', '12'), bi('12 — число граней двойника.', '12 is the number of faces of the dual.')]),
      ['origami.dual-polyhedron'],
    ), { pool: 'dual' }),
    q('beyond-kepler-poinsot', 10, mcq(
      'origami.x.m08-kepler-poinsot',
      bi('В курсе был малый звёздчатый додекаэдр Кеплера. Найдите в источниках урока, сколько всего существует правильных звёздчатых многогранников, тел Кеплера — Пуансо.', 'The course showed Kepler\'s small stellated dodecahedron. Find in the lesson sources how many regular star polyhedra, the Kepler–Poinsot solids, exist in all.'),
      options(bi('Четыре', 'Four'), [bi('Пять, как правильных выпуклых', 'Five, as many as the convex regular ones'), bi('Правильных звёздчатых тел четыре: два нашёл Кеплер, два Пуансо, а Коши доказал, что других нет.', 'There are four regular star polyhedra: Kepler found two, Poinsot two, and Cauchy proved there are no others.')], [bi('58', '58'), bi('58 — число звёздчатых форм икосаэдра по правилам Миллера; правильная среди них одна, большой икосаэдр.', '58 is the number of stellations of the icosahedron by Miller\'s rules; only one of them, the great icosahedron, is regular.')]),
      ['origami.stellation'],
    ), { beyond: true }),
  ],
  explain: [
    {
      id: 'why-edges',
      prompt: bi('Объясните другу, почему для звезды из модулей Сонобе модулей нужно столько, сколько у тела рёбер, а не граней.', 'Explain to a friend why a Sonobe star needs as many units as the solid has edges, not faces.'),
      keyPoints: [
        bi('Модуль лежит диагональю на одном ребре тела.', 'A unit lies with its diagonal along one edge of the solid.'),
        bi('Его две половины входят в пирамидки двух соседних граней.', 'Its two halves go into the pyramids of the two neighbouring faces.'),
        bi('Каждую пирамидку образуют три модуля её рёбер.', 'Each pyramid is formed by the three units of its edges.'),
        bi('Поэтому модулей столько, сколько рёбер, а у тела из треугольников это 3F / 2.', 'So there are as many units as edges, which for a solid of triangles is 3F / 2.'),
      ],
    },
    {
      id: 'why-twelve',
      prompt: bi('Объясните, почему у мяча из пятиугольников и шестиугольников, по три грани в вершине, всегда двенадцать пятиугольников.', 'Explain why a ball of pentagons and hexagons, three faces at a vertex, always has twelve pentagons.'),
      keyPoints: [
        bi('Рёбер вдвое меньше, чем сторон всех граней, вершин втрое меньше.', 'There are half as many edges as sides of all faces, and a third as many vertices.'),
        bi('По формуле Эйлера V − E + F = 2.', 'By Euler\'s formula V − E + F = 2.'),
        bi('После подстановки шестиугольники сокращаются и остаётся p / 6 = 2.', 'After substitution the hexagons cancel and p / 6 = 2 remains.'),
      ],
    },
  ],
};
