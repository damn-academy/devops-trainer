// Practice lessons of module 8 (plan §7, module 8, item 6): real paper with
// self-checks. Each lesson folds its units with fold.player («Смотреть
// сборку» and the self-check after every step) and assembles the bodies with
// fold.assembly. Minutes follow the models' catalogue cards.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { assembly, player, text } from './shared';
import { src } from './sources';

interface LabSpec {
  id: string;
  title: Bi;
  summary: Bi;
  intro: Bi;
  minutes: number;
  uses: string[];
  parts: Section[];
  sources: [string[], string[]];
}

function lab(s: LabSpec): Lesson {
  return {
    id: s.id,
    block: 'origami',
    title: s.title,
    summary: s.summary,
    introduces: [],
    uses: s.uses,
    tier: 'core',
    minutes: s.minutes,
    sections: [{ id: 'hook', kind: 'text', step: 'hook', body: s.intro }, ...s.parts],
    sources: src(...s.sources),
  };
}

export const LAB_SONOBE = lab({
  id: 'origami.m08.lab-sonobe',
  title: bi('Практика: тетраэдр и икосаэдр из модулей Сонобе', 'Practice: a tetrahedron and an icosahedron of Sonobe units'),
  summary: bi(
    'Звёздчатый тетраэдр из шести модулей и шар из тридцати, раскрашенный в три цвета по правилу пирамидок.',
    'A stellated tetrahedron of six units and a thirty-unit ball coloured in three colours by the pyramid rule.',
  ),
  intro: bi(
    'Здесь вы складываете два тела на модулях Сонобе. Тетраэдр из шести модулей собирается за полчаса и показывает, как модуль ложится на ребро тела. Икосаэдр из тридцати модулей — главная модель модуля: перед сборкой разложите модули по цветам так, как получилось в уроке о раскраске, по десять каждого цвета, и проверяйте каждую пирамидку, пока она не закрылась. Модуль Сонобе вы уже складывали в третьем модуле; если нужно, освежите его по схеме ниже.',
    'Here you fold two solids from Sonobe units. The six-unit tetrahedron takes half an hour and shows how a unit lies along an edge of the solid. The thirty-unit icosahedron is the main model of the module: before assembling, sort the units by colour as in the colouring lesson, ten of each colour, and check each pyramid before it closes. You folded the Sonobe unit in module 3; refresh it from the diagram below if you need to.',
  ),
  minutes: 145,
  uses: ['origami.sonobe-unit', 'origami.three-colouring', 'origami.euler-formula'],
  parts: [
    player('unit', 'origami.unit.sonobe'),
    text('tetra-intro', 'Тетраэдр: шесть модулей, по два каждого из трёх цветов. Модули одного цвета ложатся на противоположные рёбра, которые не соприкасаются, поэтому у каждой пирамидки три разных цвета.', 'The tetrahedron: six units, two of each of three colours. Units of one colour go on opposite edges, which do not touch, so every pyramid has three different colours.', 'practice'),
    assembly('tetra', 'origami.model.sonobe-tetrahedron-6'),
    text('icosa-intro', 'Икосаэдр: тридцать модулей, по десять каждого цвета. Собирайте его от одной вершины: пять пирамидок вокруг неё, потом следующий пояс. Когда останется закрыть последние пирамидки, модули входят туго; придерживайте уже собранную часть ладонью.', 'The icosahedron: thirty units, ten of each colour. Build it out from one vertex: five pyramids round it, then the next belt. When only the last pyramids are left to close, the units go in tightly; support the finished part with your palm.', 'practice'),
    assembly('icosa', 'origami.model.sonobe-icosahedron-30'),
  ],
  sources: [['wiki-sonobe', 'phpp-sonobe'], ['ru-modular']],
});

export const LAB_CARDS = lab({
  id: 'origami.m08.lab-cards',
  title: bi('Практика: куб из визиток и губка Менгера', 'Practice: a business-card cube and the Menger sponge'),
  summary: bi('Куб из шести визиток, потом двадцать кубов, соединённых планками в губку Менгера первого уровня.', 'A cube of six cards, then twenty cubes joined by strips into a level-1 Menger sponge.'),
  intro: bi(
    'Сначала сложите один куб из шести визиток: на нём вы проверите, что клапаны лежат снаружи и куб держится без клея. Губка Менгера первого уровня требует двадцати таких кубов, сорока восьми планок и семидесяти двух облицовок; её удобно собирать вдвоём или за несколько вечеров, сначала кубы, потом уголки из четырёх кубов, потом всю губку.',
    'First fold one cube from six cards: it lets you check that the flaps lie outside and the cube holds without glue. The level-1 Menger sponge takes twenty such cubes, forty-eight strips and seventy-two covers; it is convenient to build with a friend or over several evenings, the cubes first, then corners of four cubes, then the whole sponge.',
  ),
  minutes: 500,
  uses: ['origami.business-card-cube', 'origami.euler-formula'],
  parts: [
    player('unit', 'origami.unit.business-card'),
    assembly('cube', 'origami.model.card-cube-6'),
    player('joint', 'origami.unit.card-joint'),
    text('sponge-intro', 'Губка: сначала соберите четыре уголка, в каждом куб и три соседа вдоль трёх его рёбер, затем соедините их планками и добавьте оставшиеся кубы. Облицовку надевайте в самом конце, когда все планки на месте.', 'The sponge: first build four corners, each a cube with three neighbours along three of its edges, then join them with strips and add the remaining cubes. Put the covers on at the very end, when all the strips are in place.', 'practice'),
    assembly('sponge', 'origami.model.card-menger-1'),
  ],
  sources: [['wiki-jeannine-mosely', 'wiki-menger'], ['ru-menger']],
});

export const LAB_DODECAHEDRON = lab({
  id: 'origami.m08.lab-dodecahedron',
  title: bi('Практика: додекаэдр из пятиугольных граней', 'Practice: a dodecahedron of pentagonal faces'),
  summary: bi('Двенадцать пятиугольных граней и тридцать скрепок: модуль курса, раскраска в четыре цвета.', 'Twelve pentagonal faces and thirty clips: the course\'s unit, coloured in four colours.'),
  intro: bi(
    'Додекаэдр складывается из модулей курса: двенадцати пятиугольных граней и тридцати скрепок. Пятиугольники получите из квадратов так, как учил четвёртый модуль, все одного размера. У каждой грани намечаются полосы вдоль сторон, при сборке полосы соседних граней отгибаются наружу и встают спиной к спине, а скрепка держит их вместе. Чтобы соседние грани различались, возьмите четыре цвета, по три грани каждого.',
    'The dodecahedron is folded from the course\'s units: twelve pentagonal faces and thirty clips. Make the pentagons from squares as module 4 taught, all of one size. Each face has strips marked along its sides; in assembly the strips of neighbouring faces are bent outwards and stand back to back, and a clip holds them together. For neighbouring faces to differ, take four colours, three faces of each.',
  ),
  minutes: 110,
  uses: ['origami.platonic-solids', 'origami.pentagon-from-square', 'origami.unit', 'origami.three-colouring'],
  parts: [
    player('face', 'origami.unit.face-5'),
    player('clip', 'origami.unit.clip'),
    assembly('dodeca', 'origami.model.platonic-dodecahedron'),
  ],
  sources: [['wiki-platonic'], ['ru-platonic']],
});

export const LAB_STARS = lab({
  id: 'origami.m08.lab-stars',
  title: bi('Практика: кубооктаэдр и звёздчатый октаэдр', 'Practice: a cuboctahedron and the stella octangula'),
  summary: bi('Тело из треугольников и квадратов и звезда Кеплера из двадцати четырёх треугольных граней.', 'A solid of triangles and squares, and Kepler\'s star of twenty-four triangular faces.'),
  intro: bi(
    'Кубооктаэдр собирается из восьми треугольных и шести квадратных граней на двадцати четырёх скрепках; стороны треугольников и квадратов должны быть одной длины, поэтому квадраты берите со стороной, равной стороне треугольника. Звёздчатый октаэдр — двадцать четыре треугольные грани и тридцать шесть скрепок; в нём впервые встречаются рёбра-впадины, где плавник уходит внутрь щели между лучами.',
    'The cuboctahedron is assembled from eight triangular and six square faces on twenty-four clips; the sides of the triangles and squares must be of one length, so take squares whose side equals the side of the triangle. The stella octangula is twenty-four triangular faces and thirty-six clips; it is the first solid with hollow edges, where the fin goes into the crevice between the points.',
  ),
  minutes: 260,
  uses: ['origami.stellation', 'origami.dual-polyhedron', 'origami.unit'],
  parts: [
    player('face3', 'origami.unit.face-3'),
    player('face4', 'origami.unit.face-4'),
    assembly('cubocta', 'origami.model.archimedean-cuboctahedron'),
    assembly('stella', 'origami.model.stella-octangula'),
  ],
  sources: [['wiki-archimedean', 'wiki-stellation'], ['ru-stellation']],
});

export const M08_LABS: Lesson[] = [LAB_SONOBE, LAB_CARDS, LAB_DODECAHEDRON, LAB_STARS];
