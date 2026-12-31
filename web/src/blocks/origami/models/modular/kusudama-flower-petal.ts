// The petal of the flower kusudama: a widely circulated unit with no known
// author. Five petals glued side by side make a flower, and twelve flowers on
// the faces of a dodecahedron make the ball. Package P2; drawn by the course's
// own engine, the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, squash, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

/** The squash line of a flap: from the corner of the square through the point that splits the corner's angle in half. */
const SPLIT = 1 - Math.SQRT1_2;

export const kusudamaFlowerPetal: ModelDef = {
  id: 'origami.unit.kusudama-flower-petal',
  title: bi('Лепесток цветочной кусудамы', 'Flower kusudama petal'),
  blurb: bi('Лепесток складывают из одного квадрата, раскрывая и расплющивая два клапана, а пять таких лепестков склеивают в цветок.', 'The petal is folded from one square with two squashed flaps, and five petals are glued into a flower.'),
  origin: {
    kind: 'traditional',
    note: bi(
      'Лепесток цветочной кусудамы давно распространяется в сообществе оригами без имени автора: его показывают многие руководства, и ни одно не называет того, кто его придумал. Курс рисует лепесток своими средствами по общеизвестной последовательности шагов.',
      'The flower kusudama petal has long circulated in the origami community without an author’s name: many tutorials show it, and none names who devised it. The course draws the petal with its own tools from the well-known sequence of folds.',
    ),
    sources: ['wiki-kusudama', 'planetjune-kusudama'],
  },
  catalog: {
    category: 'modular',
    tags: ['unit', 'kusudama', 'flower', 'petal'],
    occasions: ['new-year', 'party', 'gift-wrap'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.squash', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 7.5], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: L.diag('b'), moving: P.corner('tr') })],
      say: bi('Положите квадрат белой стороной вверх и сложите его пополам по диагонали в треугольник, чтобы цветная сторона оказалась снаружи.', 'Lay the square white side up and fold it in half along the diagonal into a triangle, so that the coloured side is outside.'),
      check: bi('Получился треугольник в два слоя, а сгиб проходит по его длинной стороне.', 'The result is a triangle of two layers, with the fold along its long side.'),
    },
    {
      do: [valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br') }), valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') })],
      say: bi('Положите треугольник длинной стороной вниз и сложите оба его острых угла к верхнему прямому углу.', 'Lay the triangle with its long side down and fold both of its sharp corners up to the right-angled corner at the top.'),
      check: bi('Получился квадрат, поставленный на угол, а два треугольных клапана встречаются краями по его средней линии.', 'The result is a square standing on its corner, and the two triangular flaps meet edge to edge along its centre line.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br') })],
          why: bi('Острый угол сложен не к прямому углу, а к другому острому, и треугольник сложился пополам. Разогните угол и сложите оба острых угла к верхней вершине.', 'The sharp corner was folded to the other sharp corner instead of the right angle, and the triangle folded in half. Unfold it and take both sharp corners to the top point.'),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O1(P.now(0.5, 0.5), P.now(SPLIT, 0)), moving: P.now(0.2, 0.05) }),
        foldUnfold({ line: O1(P.now(0.5, 0.5), P.now(0, SPLIT)), moving: P.now(0.05, 0.2) }),
      ],
      say: bi(
        'Теперь наметьте сгибы для следующего шага. Согните каждый клапан так, чтобы его средний край лёг на боковую сторону квадрата, прогладьте сгиб и верните клапан на место.',
        'Now precrease for the next step. Fold each flap so that its middle edge lies on the side of the square, crease the fold, and unfold the flap again.',
      ),
      check: bi(
        'Каждый клапан пересекает намеченный сгиб, который идёт от боковой вершины квадрата и делит угол клапана пополам.',
        'A crease crosses each flap, running from the side point of the square and splitting the flap’s corner in half.',
      ),
    },
    {
      do: [
        squash({ moving: P.now(0.2, 0.05), line: O1(P.now(0.5, 0.5), P.now(SPLIT, 0)) }),
        squash({ moving: P.now(0.05, 0.2), line: O1(P.now(0.5, 0.5), P.now(0, SPLIT)) }),
      ],
      say: bi('Приподнимите каждый клапан, раскройте его кармашек и расплющите по намеченному сгибу так, чтобы средний край клапана лёг на боковую сторону квадрата. Клапан ляжет ровным ромбом.', 'Lift each flap, open its pocket and squash it along the precrease, so that the flap’s middle edge lies on the side of the square. The flap lies flat as an even kite.'),
      check: bi('На квадрате лежат два ромба, и острый кончик каждого ромба выступает за край квадрата.', 'Two kites lie on the square, and the sharp tip of each sticks out past the edge of the square.'),
    },
    {
      do: [valley({ line: L.now([0.2, 0], [0.8, 0]), moving: P.now(0.5, -0.15) }), valley({ line: L.now([0, 0.2], [0, 0.8]), moving: P.now(-0.15, 0.5) })],
      say: bi('Согните выступающий кончик каждого ромба вперёд по краю квадрата.', 'Fold the sticking-out tip of each kite forwards along the edge of the square.'),
      check: bi('Кончики больше не выступают, и на месте каждого ромба лежит треугольник с загнутым уголком.', 'The tips no longer stick out, and where each kite was there is a triangle with a folded corner.'),
      mistakes: [
        {
          do: [mountain({ line: L.now([0.2, 0], [0.8, 0]), moving: P.now(0.5, -0.15) }), mountain({ line: L.now([0, 0.2], [0, 0.8]), moving: P.now(-0.15, 0.5) })],
          why: bi('Кончики загнуты назад, под квадрат, и при склейке они будут мешать конусу сомкнуться. Отогните их вперёд, поверх ромбов.', 'The tips were folded back, under the square, and when you glue they will keep the cone from closing. Fold them forwards, on top of the kites.'),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0.5, 0.5], [0.5, 0]), moving: P.now(0.65, 0.02) }), valley({ line: L.now([0.5, 0.5], [0, 0.5]), moving: P.now(0.02, 0.65) })],
      say: bi('Сложите внешнюю половину каждого треугольника внутрь по боковой стороне квадрата.', 'Fold the outer half of each triangle inwards along the side of the square.'),
      check: bi('Квадрат снова гладкий по краям, а на нём лежат две узкие полоски, сложенные из ромбов.', 'The square has clean edges again, with two narrow strips made from the kites lying on it.'),
    },
    {
      do: [mountain({ line: L.now([0, 0], [0.5, 0.5]), moving: P.now(0.1, 0.4), layers: 'all' })],
      say: bi('Сложите лепесток пополам назад по средней линии, чтобы две полоски оказались снаружи. Намажьте клеем одну из полосок и прижмите к ней вторую: лепесток свернётся конусом.', 'Fold the petal in half backwards along the centre line, so that the two strips are outside. Put glue on one strip and press the other against it: the petal rolls into a cone.'),
      check: bi('Лепесток сложен в треугольник, а после склейки стал конусом с острым кончиком.', 'The petal is folded into a triangle, and after gluing it becomes a cone with a sharp tip.'),
    },
  ],
  final: {
    // The glued petal: the centre fold opens and the two halves curve round into a cone.
    shaping: [
      { kind: 'fold', crease: { from: P.paper(0, 0), to: P.paper(0.5, 0.5) }, angle: 110 },
    ],
    view: { yaw: 20, pitch: 25 },
  },
  expect: {
    flat: { silhouette: [[0, 0], [0.5, 0], [0.5, 0.5]], tol: 0.01 },
  },
};
