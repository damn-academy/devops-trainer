import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A triangular box from a regular hexagon: the masu idea with three sides
// instead of four. The hexagon's vertices are v0 … v5 counter-clockwise from
// the right one: v0 (1, 0.5), v1 (0.75, 0.933), v2 (0.25, 0.933),
// v3 (0, 0.5), v4 (0.25, 0.067), v5 (0.75, 0.067). Three alternate vertices
// fold to the centre and give an equilateral triangle; its edges fold to the
// centre and back and mark the walls; the three flaps then open, the walls
// rise, and the flaps wrap over the walls into the box.
// The hexagon's vertices as paper points (v0 at 0°, counter-clockwise), so they follow the paper through folds.
const v = [0, 1, 2, 3, 4, 5].map((i) => P.corner(`v${i}`));
// The centre of the sheet: the crossing of the two creases of step 1, named as a paper point so folds cannot hide it.
const C = P.center();

export const triangleBox: ModelDef = {
  id: 'origami.model.triangle-box',
  title: bi('Треугольная коробка', 'Triangular box'),
  blurb: bi(
    'Коробочка с треугольным дном из шестиугольного листа, которая собирается так же, как масу, только с тремя стенками вместо четырёх.',
    'A little box with a triangular bottom from a hexagonal sheet, assembled the same way as the masu, only with three walls instead of four.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса как трёхсторонний вариант масу.', 'Designed for the course as a three-sided version of the masu.'), sources: ['gilad-db'] },
  designNote: bi(
    'Идея масу перенесена с квадрата на правильный шестиугольник. Если загнуть к центру три вершины через одну, получается равносторонний треугольник, а три клапана сходятся в центре, как четыре клапана у «блинчика». Стенки отмечаются складками на половине расстояния от края до центра, поэтому высота стенки равна половине радиуса вписанной окружности, а клапаны, загнутые через стенки, доходят до центра дна и запирают коробку. Поиск по сети показал треугольные коробки других конструкций, например на странице Эрика Демейна, но коробки из шестиугольника по схеме масу среди найденных описаний нет.',
    'The masu idea is moved from the square to the regular hexagon. Folding every other vertex to the centre gives an equilateral triangle, and three flaps meet at the centre like the four flaps of the blintz. The walls are marked by creases halfway from the edge to the centre, so the wall height is half the radius of the inscribed circle, and the flaps folded over the walls reach the centre of the bottom and lock the box. A web search showed triangular boxes of other constructions, for example on Erik Demaine’s page, but none of the descriptions found is a masu-style box from a hexagon.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'gift', 'hexagon'], occasions: ['gift-wrap', 'birthday', 'table'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease', 'origami.masu'] },
  paper: { shape: 'hexagon', sizeCm: [15, 25], front: 'paper.purple', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(v[0], v[3]), moving: v[1], name: 'd03' }),
        foldUnfold({ line: O1(v[1], v[4]), moving: v[0], name: 'd14' }),
      ],
      say: bi(
        'Положите шестиугольник белой стороной вверх. Сложите его пополам по линии между двумя противоположными вершинами и разверните, затем так же по линии между соседней парой вершин. Точка, где пересекаются складки, — центр листа.',
        'Lay the hexagon white side up. Fold it in half along the line between two opposite vertices and unfold, then do the same along the line between the next pair of vertices. The point where the creases cross is the centre of the sheet.',
      ),
      check: bi('Две складки пересекаются в центре под углом 60°.', 'Two creases cross at the centre at an angle of 60°.'),
    },
    {
      do: [
        valley({ line: O2(v[1], C), moving: v[1], name: 'edge-a' }),
        valley({ line: O2(v[3], C), moving: v[3], name: 'edge-b' }),
        valley({ line: O2(v[5], C), moving: v[5], name: 'edge-c' }),
      ],
      say: bi(
        'Загните к центру три вершины через одну: сначала одну, потом ту, что через вершину от неё, потом третью. Все три вершины должны сойтись в центре.',
        'Fold every other vertex to the centre: first one, then the one after the next, then the third. All three vertices must meet at the centre.',
      ),
      check: bi('Получился равносторонний треугольник, и три клапана сходятся вершинами в его центре.', 'You have an equilateral triangle, and three flaps meet with their tips at its centre.'),
      mistakes: [
        {
          do: [valley({ line: O2(v[1], C), moving: v[1] }), valley({ line: O2(v[2], C), moving: v[2] })],
          why: bi(
            'К центру загнули две соседние вершины, и вместо треугольника получился неправильный пятиугольник. Разверните вторую вершину и загните ту, что через одну.',
            'Two neighbouring vertices were folded to the centre, and instead of a triangle you get an irregular pentagon. Unfold the second vertex and fold the one after the next instead.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O2(P.on(L.through(v[0], v[2]), 0.5), C), moving: P.on(L.through(v[0], v[2]), 0.5), layers: 'all', name: 'wall-a' }),
        foldUnfold({ line: O2(P.on(L.through(v[2], v[4]), 0.5), C), moving: P.on(L.through(v[2], v[4]), 0.5), layers: 'all', name: 'wall-b' }),
        foldUnfold({ line: O2(P.on(L.through(v[4], v[0]), 0.5), C), moving: P.on(L.through(v[4], v[0]), 0.5), layers: 'all', name: 'wall-c' }),
      ],
      say: bi(
        'Сложите каждую сторону треугольника к центру через все слои и разверните. Эти складки отмечают стенки. Затем раскройте три клапана, поднимите стенки по складкам, дайте углам сложиться внутрь по диагоналям и заверните каждый клапан через стенку внутрь, до центра дна.',
        'Fold each side of the triangle to the centre through all the layers and unfold. These creases mark the walls. Then open the three flaps, raise the walls along the creases, let the corners fold inwards along their diagonals, and wrap each flap over its wall into the box, down to the centre of the bottom.',
      ),
      check: bi(
        'Внутри треугольника видны три складки, параллельные его сторонам, а собранная коробка стоит на треугольном дне с тремя одинаковыми стенками.',
        'Three creases parallel to the sides show inside the triangle, and the assembled box stands on a triangular bottom with three equal walls.',
      ),
    },
  ],
  final: { shaping: [{ kind: 'open', region: 'flaps', angle: 180 }, { kind: 'open', region: 'walls', angle: 90 }], view: { yaw: 30, pitch: 35 } },
  expect: {
    // Hand check: the folded vertices v1, v3, v5 leave the triangle on v0,
    // v2, v4, an equilateral triangle of side 0.866 (√3/2).
    flat: { silhouette: [[1, 0.5], [0.25, 0.933], [0.25, 0.067]], tol: 0.01 },
  },
};
