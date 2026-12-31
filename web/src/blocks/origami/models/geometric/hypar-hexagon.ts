// Model «Шестиугольный гиперпараболоид» (Hexagonal hyperbolic paraboloid), category `geometric`, package P8.
// Precreased flat (radii and rings), then shaped by the solver (`final.shaping`
// kind `sim`, R-P8-4): a pleated hyperbolic paraboloid has no flat folded state
// with exactly these creases, so the flat state the fold test compares is the
// precreased sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, polygonFrame } from '../tessellations/cp-lib';
import { ringSteps } from './geo-lib';

export const hyparHexagon: ModelDef = cpModel({
  slug: 'hypar-hexagon',
  title: bi("Шестиугольный гиперпараболоид", "Hexagonal hyperbolic paraboloid"),
  blurb: bi("Шестиугольник с кольцами и шестью радиусами, который при сжатии закручивается в изогнутую поверхность, как квадратный гиперпараболоид.", "A hexagon with rings and six radii that twists into a curved surface when squeezed, like the square hyperbolic paraboloid."),
  origin: { kind: 'mathematical', note: bi("Обобщение гиперболического параболоида Баухауса на правильный многоугольник: кольца, параллельные краю, и складки-радиусы к вершинам. Такие складчатые многоугольники разбирают Демейны с соавторами в статье 2009 года.", "A generalisation of the Bauhaus hyperbolic paraboloid to a regular polygon: rings parallel to the edge and radius creases to the corners. Such pleated polygons are discussed by the Demaines and co-authors in their 2009 paper."), sources: ['pleated-folds'] },
  catalog: { category: 'geometric', tags: ["hypar", "hexagon", "curved-surface"], occasions: ["table"], sheets: 1, bases: [], techniques: ['origami.hypar', 'origami.pleat'] },
  paper: { shape: 'hexagon', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 45,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => ringSteps(book, 6, 0, { ru: "шестиугольника", acc: "шестиугольник", en: "hexagon" }),
  segs: [],
  after: () => [
    {
      do: [],
      say: bi("Возьмите лист за два противоположных угла и сожмите все складки сразу, начиная от центра: кольца сложатся гармошкой, радиусы соберут их в узкий пучок. Отпустите пучок, и лист раскроется изогнутой поверхностью: края пойдут волной вверх и вниз.", "Hold the sheet by two opposite corners and squeeze all the creases at once, starting from the centre: the rings pleat up and the radii gather them into a narrow bundle. Let the bundle go, and the sheet opens into a curved surface whose edges rise and fall in a wave."),
      check: bi("Лист больше не лежит плоско: кольца остались слегка сложенными, а поверхность изогнулась и держит форму сама.", "The sheet no longer lies flat: the rings stay slightly folded, and the surface is curved and keeps its shape by itself."),
    },
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.7 }], view: { yaw: 35, pitch: 25 } } as unknown as ModelDef['final'], // kind 'sim' waits for R-P8-4
  silhouette: [[1.0, 0.5], [0.75, 0.933], [0.25, 0.933], [0.0, 0.5], [0.25, 0.067], [0.75, 0.067]],
});
