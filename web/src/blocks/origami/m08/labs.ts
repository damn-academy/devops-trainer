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
  title: bi('Практика: звезда на октаэдре и икосаэдр из модулей Сонобе', 'Practice: an octahedron star and an icosahedron of Sonobe units'),
  summary: bi(
    'Звезда из двенадцати модулей на октаэдре и шар из тридцати модулей, оба раскрашенные в три цвета по правилу пирамидок.',
    'A twelve-unit star on the octahedron and a thirty-unit ball, both coloured in three colours by the pyramid rule.',
  ),
  intro: bi(
    'Здесь вы складываете два тела из модулей Сонобе. Звезда на октаэдре из двенадцати модулей собирается меньше чем за час и показывает, как модуль ложится на ребро тела. Икосаэдр из тридцати модулей станет главной моделью этой части курса: перед сборкой разложите модули по цветам так, как получилось в уроке о раскраске, по десять каждого цвета, и проверяйте каждую пирамидку, пока она не закрылась. Модуль Сонобе вы уже складывали в третьей части курса; если нужно, освежите его по схеме ниже.',
    'Here you fold two solids from Sonobe units. The twelve-unit octahedron star takes less than an hour and shows how a unit lies along an edge of the solid. The thirty-unit icosahedron is the main model of this part of the course: before assembling, sort the units by colour as in the colouring lesson, ten of each colour, and check each pyramid before it closes. You folded the Sonobe unit in the third part of the course; refresh it from the diagram below if you need to.',
  ),
  minutes: 170,
  uses: ['origami.sonobe-unit', 'origami.three-colouring', 'origami.euler-formula'],
  parts: [
    player('unit', 'origami.unit.sonobe'),
    text('octa-intro', 'Звезда на октаэдре складывается из двенадцати модулей, по четыре каждого из трёх цветов. Каждый цвет занимает один из трёх «экваторов» октаэдра, четыре ребра, которые обходят его по кругу, и поэтому у каждой пирамидки три разных цвета.', 'The octahedron star takes twelve units, four of each of three colours. Each colour takes one of the octahedron\'s three "equators", four edges that run round it in a ring, and so every pyramid has three different colours.', 'practice'),
    assembly('octa', 'origami.model.sonobe-octahedron-12'),
    text('icosa-intro', 'Икосаэдр: тридцать модулей, по десять каждого цвета. Собирайте его от одной вершины: пять пирамидок вокруг неё, потом следующий пояс. Когда останется закрыть последние пирамидки, модули будут входить туго; придерживайте уже собранную часть ладонью.', 'The icosahedron: thirty units, ten of each colour. Build it out from one vertex: five pyramids round it, then the next belt. When only the last pyramids are left to close, the units will go in tightly; support the finished part with your palm.', 'practice'),
    assembly('icosa', 'origami.model.sonobe-icosahedron-30'),
  ],
  sources: [['wiki-sonobe', 'phpp-sonobe'], ['ru-modular']],
});

export const LAB_CARDS = lab({
  id: 'origami.m08.lab-cards',
  title: bi('Практика: куб из визитных карточек', 'Practice: a business-card cube'),
  summary: bi('Куб из шести визиток, который держится без клея, и раскладка визиток по трём парам.', 'A cube of six cards that holds without glue, and the cards laid out in three pairs.'),
  intro: bi(
    'Сложите куб из шести визиток. Сначала сложите один модуль по схеме и сверьте его с объёмной моделью, потом сложите остальные пять так же. Модули собирают попарно: две визитки кладут крест-накрест, и три такие пары входят друг в друга так, что клапаны каждой визитки ложатся снаружи на соседние грани. На этом кубе вы проверите, что клапаны лежат снаружи и куб держится без клея.',
    'Fold a cube from six business cards. First fold one unit from the diagram and compare it with the 3D model, then fold the other five in the same way. The units are assembled in pairs: two cards are laid crosswise, and three such pairs fit into one another so that the flaps of each card lie outside on the neighbouring faces. This cube lets you check that the flaps lie outside and the cube holds without glue.',
  ),
  minutes: 25,
  uses: ['origami.business-card-cube'],
  parts: [player('unit', 'origami.unit.business-card'), assembly('cube', 'origami.model.card-cube-6')],
  sources: [['wiki-jeannine-mosely'], ['ru-modular']],
});

export const LAB_DODECAHEDRON = lab({
  id: 'origami.m08.lab-dodecahedron',
  title: bi('Практика: додекаэдр из пятиугольных граней', 'Practice: a dodecahedron of pentagonal faces'),
  summary: bi('Двенадцать пятиугольных граней на тридцати скрепках, раскрашенные в четыре цвета.', 'Twelve pentagonal faces on thirty clips, coloured in four colours.'),
  intro: bi(
    'Додекаэдр складывается из граней со скрепками: двенадцати пятиугольных граней и тридцати скрепок. Пятиугольники получите из квадратов так, как учила четвёртая часть курса, все одного размера. У каждой грани намечаются полосы вдоль сторон; при сборке полосы соседних граней отгибаются наружу и встают спиной к спине, а скрепка держит их вместе. Чтобы соседние грани различались, возьмите четыре цвета, по три грани каждого.',
    'The dodecahedron is folded from faces with clips: twelve pentagonal faces and thirty clips. Make the pentagons from squares as the fourth part of the course taught, all of one size. Each face has strips marked along its sides; in assembly the strips of neighbouring faces are bent outwards and stand back to back, and a clip holds them together. For neighbouring faces to differ, take four colours, three faces of each.',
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
    'Кубооктаэдр собирается из восьми треугольных и шести квадратных граней на двадцати четырёх скрепках; стороны треугольников и квадратов должны быть одной длины, поэтому квадраты берите со стороной, равной стороне треугольника. Звёздчатый октаэдр складывается из двадцати четырёх треугольных граней на тридцати шести скрепках; в нём впервые встречаются рёбра-впадины, где плавник уходит внутрь щели между лучами.',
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

// The Sonobe practice joins the module together with the Sonobe models, once
// the Sonobe unit of module 3 is in the course.
export const M08_LABS: Lesson[] = [LAB_CARDS, LAB_DODECAHEDRON, LAB_STARS];
