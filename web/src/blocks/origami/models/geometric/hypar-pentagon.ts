// Model «Пятиугольный гиперпараболоид» (Pentagonal hyperbolic paraboloid), category `geometric`, package P8.
// Precreased flat (radii and rings), then shaped by the solver (`final.shaping`
// kind `sim`, R-P8-4): a pleated hyperbolic paraboloid has no flat folded state
// with exactly these creases, so the flat state the fold test compares is the
// precreased sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, polygonFrame } from '../tessellations/cp-lib';
import { ringSteps } from './geo-lib';
import { ringShaping } from './curve-pose';

export const hyparPentagon: ModelDef = cpModel({
  slug: 'hypar-pentagon',
  title: bi("Пятиугольный гиперпараболоид", "Pentagonal hyperbolic paraboloid"),
  blurb: bi("На пятиугольнике намечают кольца и пять радиальных сгибов, и при сжатии лист закручивается в изогнутую поверхность так же, как квадратный гиперпараболоид.", "A pentagon with rings and five radii that twists into a curved surface when squeezed, like the square hyperbolic paraboloid."),
  origin: { kind: 'mathematical', note: bi("Модель обобщает гиперболический параболоид Баухауса на правильный многоугольник: кольца идут параллельно краю, а радиальные сгибы ведут к вершинам. Такие складчатые многоугольники разбирают Демейны с соавторами в статье 2009 года.", "The model generalises the Bauhaus hyperbolic paraboloid to a regular polygon: the rings run parallel to the edge, and radial creases lead to the corners. Such pleated polygons are discussed by the Demaines and co-authors in their 2009 paper."), sources: ['pleated-folds'] },
  catalog: { category: 'geometric', tags: ["hypar", "pentagon", "curved-surface"], occasions: ["table"], sheets: 1, bases: [], techniques: ['origami.hypar', 'origami.pleat'] },
  paper: { shape: 'pentagon', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 40,
  frame: polygonFrame(5, 90, 'pentagon'),
  precrease: (book) => ringSteps(book, 5, 90, { ru: "пятиугольника", acc: "пятиугольник", en: "pentagon" }),
  segs: [],
  after: () => [
    {
      do: ringShaping(polygonFrame(5, 90, 'pentagon'), 5, 90) as never[],
      say: bi("Возьмите лист за два противоположных угла и сожмите лист по всем намеченным сгибам сразу, начиная от центра: кольца сложатся гармошкой, а радиальные сгибы соберут их в узкий пучок. Отпустите пучок, и лист раскроется изогнутой поверхностью: края пойдут волной вверх и вниз. Тонкие линии от центра к серединам сторон на схеме показывают, где полосы между кольцами изгибаются; их не продавливают.", "Hold the sheet by two opposite corners and squeeze all the creases at once, starting from the centre: the rings pleat up and the radii gather them into a narrow bundle. Let the bundle go, and the sheet opens into a curved surface whose edges rise and fall in a wave. The thin lines from the centre to the middles of the edges on the diagram show where the strips between the rings bend; do not crease them."),
      check: bi("Лист больше не лежит плоско: кольца остались слегка сложенными, а поверхность изогнулась и держит форму сама.", "The sheet no longer lies flat: the rings stay slightly folded, and the surface is curved and keeps its shape by itself."),
    },
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.7 }], view: { yaw: 35, pitch: 25 } },
  silhouette: [[0.5, 1.0], [0.0245, 0.6545], [0.2061, 0.0955], [0.7939, 0.0955], [0.9755, 0.6545]],
});
