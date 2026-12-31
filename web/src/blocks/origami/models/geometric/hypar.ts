// Model «Гиперболический параболоид» (Hyperbolic paraboloid), category `geometric`, package P8.
// Precreased flat (radii and rings), then shaped by the solver (`final.shaping`
// kind `sim`, R-P8-4): a pleated hyperbolic paraboloid has no flat folded state
// with exactly these creases, so the flat state the fold test compares is the
// precreased sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, squareFrame } from '../tessellations/cp-lib';
import { ringSteps } from './geo-lib';

export const hypar: ModelDef = cpModel({
  slug: 'hypar',
  title: bi("Гиперболический параболоид", "Hyperbolic paraboloid"),
  blurb: bi("Квадрат с вложенными квадратами-кольцами, который сам закручивается в седло, когда складки сжимают одновременно.", "A square of nested square rings that twists into a saddle by itself when all the creases are squeezed at once."),
  origin: { kind: 'mathematical', note: bi("Гиперболический параболоид складывали на подготовительном курсе Баухауса в конце 1920-х годов. В 2009 году Эрик и Мартин Демейны с соавторами доказали, что одними нарисованными складками его сложить нельзя: бумага сама добавляет между ними едва заметные складки и потому закручивается в седло.", "The hyperbolic paraboloid was folded in the preliminary course of the Bauhaus in the late 1920s. In 2009 Erik and Martin Demaine and their co-authors proved that it cannot be folded with the drawn creases alone: the paper adds barely visible creases between them and that is why it twists into a saddle."), sources: ['pleated-folds'] },
  catalog: { category: 'geometric', tags: ["hypar", "bauhaus", "curved-surface"], occasions: ["table"], sheets: 1, bases: [], techniques: ['origami.hypar', 'origami.pleat'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 2,
  minutes: 30,
  frame: squareFrame(),
  precrease: (book) => ringSteps(book, 4, 45, { ru: "квадрата", acc: "квадрат", en: "square" }, Math.SQRT1_2),
  segs: [],
  after: () => [
    {
      do: [],
      say: bi("Возьмите лист за два противоположных угла и сожмите все складки сразу, начиная от центра: кольца сложатся гармошкой, радиусы соберут их в узкий пучок. Отпустите пучок, и лист раскроется седлом: два угла поднимутся, два опустятся.", "Hold the sheet by two opposite corners and squeeze all the creases at once, starting from the centre: the rings pleat up and the radii gather them into a narrow bundle. Let the bundle go, and the sheet opens into a saddle: two corners rise and two drop."),
      check: bi("Лист больше не лежит плоско: кольца остались слегка сложенными, а поверхность изогнулась и держит форму сама.", "The sheet no longer lies flat: the rings stay slightly folded, and the surface is curved and keeps its shape by itself."),
    },
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.7 }], view: { yaw: 35, pitch: 25 } } as unknown as ModelDef['final'], // kind 'sim' waits for R-P8-4
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
});
