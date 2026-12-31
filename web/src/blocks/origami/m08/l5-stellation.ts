// Lesson origami.stellation «Звёздчатые формы и двойственные тела» (plan §7,
// module 8, lesson 5). Dual polyhedra (vertices over face centres), why dual
// pairs need the same number of edge units, pyramids raised on faces, the
// Sonobe pyramid as a cube corner, and Kepler's stellations.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, more, options, quiz, solids, text } from './shared';
import { src } from './sources';

export const L5_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m08-dual',
    bi(
      'У додекаэдра 20 вершин, 30 рёбер и 12 граней. Сколько вершин, рёбер и граней у тела, двойственного ему?',
      'The dodecahedron has 20 vertices, 30 edges and 12 faces. How many vertices, edges and faces does its dual have?',
    ),
    options(
      bi('12 вершин, 30 рёбер, 20 граней: это икосаэдр.', '12 vertices, 30 edges, 20 faces: it is the icosahedron.'),
      [bi('20 вершин, 12 рёбер, 30 граней.', '20 vertices, 12 edges, 30 faces.'), bi('У двойственного тела меняются местами вершины и грани, а рёбра остаются: каждое ребро двойника пересекает одно ребро исходного тела.', 'In the dual, vertices and faces swap places while the edges stay: each edge of the dual crosses one edge of the original.')],
      [bi('20 вершин, 30 рёбер, 12 граней: двойник того же вида.', '20 vertices, 30 edges, 12 faces: a dual of the same kind.'), bi('Из правильных многогранников сам себе двойственен только тетраэдр, у которого вершин столько же, сколько граней. У додекаэдра их число разное, поэтому двойник другой.', 'Only the tetrahedron, with as many vertices as faces, is its own dual. The dodecahedron has different numbers, so its dual is different.')],
    ),
    ['origami.dual-polyhedron'],
  ),
  mcq(
    'origami.q.m08-stella',
    bi(
      'На каждую грань октаэдра поставили пирамиду из трёх равносторонних треугольников. Что получилось?',
      'On every face of an octahedron a pyramid of three equilateral triangles is set. What results?',
    ),
    options(
      bi('Звёздчатый октаэдр Кеплера: два правильных тетраэдра, проросшие друг сквозь друга.', 'Kepler\'s stella octangula: two regular tetrahedra grown through each other.'),
      [bi('Звезда из двенадцати модулей Сонобе.', 'The twelve-unit Sonobe star.'), bi('Грани пирамидки Сонобе — прямоугольные равнобедренные треугольники и сходятся под прямыми углами, как угол куба; её высота меньше, и звезда Сонобе ниже звезды Кеплера.', 'The Sonobe pyramid has right-angled faces that meet at right angles, like a corner of a cube; it is lower, and the Sonobe star is flatter than Kepler\'s.')],
      [bi('Куб: пирамиды заполняют промежутки.', 'A cube: the pyramids fill the gaps.'), bi('Если соединить вершины пирамид, получится куб, но само тело — звезда с восемью лучами, а не куб.', 'Joining the apexes of the pyramids does give a cube, but the solid itself is an eight-pointed star, not a cube.')],
    ),
    ['origami.stellation'],
  ),
];

export const L5: Lesson = {
  id: 'origami.stellation',
  block: 'origami',
  title: bi('Звёздчатые формы и двойственные тела', 'Stellated forms and dual polyhedra'),
  summary: bi(
    'Почему у куба и октаэдра поровну рёбер, что вырастает, если поставить пирамиды на грани, и как Кеплер получил звёздчатый октаэдр.',
    'Why the cube and the octahedron have the same number of edges, what grows when pyramids are set on the faces, and how Kepler obtained the stella octangula.',
  ),
  introduces: ['origami.dual-polyhedron', 'origami.stellation'],
  uses: ['origami.platonic-solids', 'origami.euler-formula', 'origami.sonobe-unit', 'origami.three-colouring'],
  tier: 'core',
  minutes: 30,
  sections: [
    text(
      'hook',
      'Поставьте рядом куб Сонобе и звезду из двенадцати модулей. Куб собран из шести модулей, звезда из двенадцати, и кажется, что общего у них нет. Но в первом уроке этой части курса вы заметили, что у куба и октаэдра одинаковое число рёбер, а вершины и грани меняются местами, а звезда — это октаэдр, на каждую грань которого поставлена пирамидка. Этот урок объясняет обе связи: что такое двойственные тела и что получается, когда на гранях вырастают пирамиды. После него вы сможете по одному известному телу находить новые и заранее знать, сколько модулей они потребуют.',
      'Set a Sonobe cube next to the twelve-unit star. The cube is made of six units, the star of twelve, and they seem to have nothing in common. But in the first lesson of the module you noticed that the cube and the octahedron have the same number of edges while their vertices and faces swap, and the star is an octahedron with a pyramid set on each face. This lesson explains both links: what dual polyhedra are and what comes out when pyramids grow on the faces. After it you will be able to find new solids from one known solid and to know in advance how many units they need.',
      'hook',
    ),
    text(
      'dual',
      'Отметьте центр каждой грани куба и соедините центры соседних граней, тех, что делят ребро. Шесть точек и двенадцать отрезков образуют октаэдр внутри куба. Такое тело называют двойственным исходному. Каждой грани исходного тела соответствует вершина двойственного, каждой вершине — грань, а каждому ребру — ребро, которое его пересекает. Поэтому у двойственных тел вершины и грани меняются местами, а число рёбер совпадает. Куб и октаэдр двойственны друг другу, додекаэдр и икосаэдр тоже, а тетраэдр двойственен сам себе: у него четыре вершины и четыре грани.',
      'Mark the centre of each face of a cube and join the centres of neighbouring faces, the ones that share an edge. Six points and twelve segments form an octahedron inside the cube. Such a solid is called the dual of the original. Each face of the original corresponds to a vertex of the dual, each vertex to a face, and each edge to an edge that crosses it. So in dual solids the vertices and faces swap places while the number of edges stays the same. The cube and the octahedron are dual to each other, so are the dodecahedron and the icosahedron, and the tetrahedron is dual to itself: it has four vertices and four faces.',
    ),
    text(
      'look-dual-intro',
      'В живой модели ползунок выращивает двойственное тело из центров граней. Начните с куба при ползунке около середины: синие точки стоят в центрах граней, синие отрезки соединяют соседние грани. Двигайте ползунок вправо и смотрите, как синее тело выходит наружу и становится октаэдром, а исходное тело бледнеет. Затем выберите додекаэдр: из его двенадцати граней вырастет икосаэдр.',
      'In the live model a slider grows the dual from the face centres. Start with the cube with the slider near the middle: the blue points sit at the face centres, and the blue segments join neighbouring faces. Move the slider to the right and watch the blue solid come out and become an octahedron while the original fades. Then pick the dodecahedron: an icosahedron grows from its twelve faces.',
      'look',
    ),
    howto(
      'look-dual-howto',
      'Ползунок над холстом управляет ростом двойственного тела; список выбирает исходное тело. Тяните тело мышью или пальцем, чтобы повернуть его.',
      'The slider above the canvas controls how far the dual has grown; the list picks the original solid. Drag the solid with the mouse or a finger to turn it.',
    ),
    solids('look-dual', { mode: 'dual', solids: ['cube', 'dodecahedron', 'tetrahedron', 'octahedron', 'icosahedron'] }),
    text(
      'dual-units',
      'Для модульного оригами двойственность означает одинаковое число модулей на рёбрах. Тридцать скрепок держат и додекаэдр из пятиугольных граней, и икосаэдр из треугольных; а двенадцать скрепок держат и куб, и октаэдр. Меняется только то, сколько граней и какой формы складывать.',
      'For modular origami duality means the same number of edge units. Thirty clips hold both the dodecahedron of pentagonal faces and the icosahedron of triangular ones; twelve clips hold both the cube and the octahedron. Only the number and shape of the faces to fold changes.',
    ),
    text(
      'pyramids',
      'Вторая операция над телом — поставить на каждую грань пирамиду. Тело становится колючим, граней у него прибавляется: у октаэдра с пирамидами вместо восьми граней двадцать четыре. Высота пирамид может быть любой, и от неё зависит, какое тело выйдет. Модуль Сонобе задаёт одну определённую высоту: три грани его пирамидки сходятся под прямыми углами, как три грани в углу куба. Поэтому звезда из двенадцати модулей — это октаэдр с невысокими пирамидками, у которых каждая вершина похожа на угол коробки.',
      'The second operation on a solid is to set a pyramid on every face. The solid becomes spiky, and it gains faces: the octahedron with pyramids has twenty-four faces instead of eight. The pyramids may have any height, and the height decides which solid comes out. The Sonobe unit sets one particular height: the three faces of its pyramid meet at right angles, like the three faces in a corner of a cube. So the twelve-unit star is an octahedron with low pyramids, each of whose tips looks like the corner of a box.',
    ),
    text(
      'stellation',
      'Звёздчатые формы получаются похожим, но более строгим способом. В 1619 году Кеплер определил звёздчатую форму многоугольника как фигуру, которая получается, если продолжать его стороны, пока они снова не встретятся; так из пятиугольника выходит пятиконечная звезда. Для многогранника продолжают грани или рёбра. Продолжив грани октаэдра, Кеплер получил звёздчатый октаэдр, который по-латыни называют stella octangula, «восьмиконечная звезда»: это два правильных тетраэдра, проросшие друг сквозь друга. На каждой грани октаэдра у него стоит пирамида, грани которой — равносторонние треугольники, то есть пирамида гораздо выше пирамидки Сонобе. Продолжив рёбра додекаэдра, Кеплер получил малый звёздчатый додекаэдр с двенадцатью лучами, каждый из которых — пятиугольная пирамида.',
      'Stellated forms come out in a similar but stricter way. In 1619 Kepler defined the stellation of a polygon as the figure obtained by extending its sides until they meet again; that is how a five-pointed star comes from a pentagon. For a polyhedron the faces or the edges are extended. By extending the faces of the octahedron Kepler obtained the stella octangula, Latin for "eight-pointed star": two regular tetrahedra grown through each other. It has a pyramid on every face of the octahedron whose faces are equilateral triangles, so the pyramid is much taller than the Sonobe one. By extending the edges of the dodecahedron Kepler obtained the small stellated dodecahedron with twelve five-pointed spikes.',
    ),
    text(
      'look-stellate-intro',
      'Во второй живой модели ползунок поднимает пирамиды на гранях. Начните с октаэдра и нажмите «Высота Сонобе»: так выглядит звезда из двенадцати модулей. Потом ведите ползунок дальше: в одном положении ползунка каждая пирамида станет правильным тетраэдром, и модель подпишет, что перед вами звезда Кеплера. Посмотрите и на счётчики под холстом: пока пирамиды не сливаются гранями, у тела одно и то же число граней и рёбер, а формула Эйлера по-прежнему даёт два.',
      'In the second live model a slider raises pyramids on the faces. Start with the octahedron and press "Sonobe height": this is what the twelve-unit star looks like. Then keep moving the slider: at one point every pyramid becomes a regular tetrahedron, and the model labels Kepler\'s star. Look at the counters under the canvas too: at any height the solid with pyramids has the same number of faces and edges, and Euler\'s formula still gives two.',
      'look',
    ),
    howto(
      'look-stellate-howto',
      'Ползунок задаёт высоту пирамид; кнопка «Высота Сонобе» ставит высоту пирамидки модуля Сонобе. Список выбирает тело, тяните его мышью или пальцем, чтобы повернуть.',
      'The slider sets the height of the pyramids; the "Sonobe height" button sets the height of the Sonobe pyramid. The list picks the solid; drag it with the mouse or a finger to turn it.',
    ),
    solids('look-stellate', { mode: 'stellate', solids: ['octahedron', 'icosahedron', 'tetrahedron', 'dodecahedron', 'cube'] }),
    text(
      'fold-them',
      'В практике этой части курса обе звезды есть в каталоге. Звезду из двенадцати модулей Сонобе вы собирали в третьей части курса; звёздчатый октаэдр Кеплера складывается из двадцати четырёх треугольных граней со скрепками. При сборке полосы вдоль сторон соседних граней отгибаются наружу и встают спиной к спине; такой двойной гребень вдоль ребра мы называем плавником, а держит его скрепка, квадратик, сложенный вчетверо. У звёздчатого октаэдра рёбра двух видов: на выпуклых рёбрах плавник стоит снаружи, а во впадинах между лучами уходит в щель.',
      'Both stars are in the catalogue for the practice of this part of the course. You assembled the twelve-unit Sonobe star in the third part of the course; Kepler\'s stella octangula is folded from twenty-four triangular face units with clips. In assembly the strips along the sides of neighbouring faces are bent outwards and stand back to back; we call this double ridge along an edge a fin, and it is held by a clip, a small square folded in four. The stella octangula has edges of two kinds: on the convex ones the fin stands outside, and in the hollows between the points it goes into the crevice.',
    ),
    ...more(
      text(
        'fifty-nine',
        'Если продолжать грани икосаэдра всеми возможными способами, выходит много разных звёздчатых форм. Гарольд Коксетер с соавторами описали их в книге «Пятьдесят девять икосаэдров» по правилам, которые предложил британский математик Джеффри Миллер; по этим правилам у икосаэдра 58 звёздчатых форм, а пятьдесят девятым в названии книги считается сам икосаэдр.',
        'Extending the faces of the icosahedron in every possible way gives many different stellations. Harold Coxeter and his co-authors described them in the book The Fifty-Nine Icosahedra by rules suggested by Miller; by these rules the icosahedron has 58 stellations, and the fifty-ninth in the book\'s title is the icosahedron itself.',
      ),
    ),
    quiz('exit', ...L5_QUIZ.map((q) => q.id)),
  ],
  sources: src(['wiki-dual', 'wiki-stellation', 'wiki-platonic'], ['ru-dual', 'ru-stellation']),
};
