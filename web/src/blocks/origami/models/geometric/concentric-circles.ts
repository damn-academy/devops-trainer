// Model «Кольцевая волна» (Concentric circles), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, polygonFrame, type Step } from '../tessellations/cp-lib';
import { scoredRings } from './geo-lib';
export const concentricCircles: ModelDef = cpModel({
  slug: 'concentric-circles',
  title: bi("Кольцевая волна", "Concentric circles"),
  blurb: bi("На круге продавливают семь колец и складывают их попеременно горой и долиной, после чего лист сам выгибается седлом.", "Seven rings are scored on a circle and folded alternately as mountains and valleys, and then the sheet bends into a saddle by itself."),
  origin: { kind: 'mathematical', note: bi("Концентрические круги, сложенные попеременно, складывали на подготовительном курсе Баухауса в конце 1920-х годов вместе с гиперболическим параболоидом. Кольца нельзя сложить плоско, и бумага выгибается седлом.", "Concentric circles folded alternately were made in the preliminary course of the Bauhaus in the late 1920s together with the hyperbolic paraboloid. The rings cannot fold flat, and the paper bends into a saddle."), sources: ["pleated-folds", "curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "circle", "bauhaus"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'circle', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 40,
  frame: polygonFrame(32, -90 - 180 / 32, 'circle'),
  precrease: (book) => [
    {
      do: scoredRings(book, [0.5, 0.5], 0.5 / 8, 7, 0, 360),
      say: bi("Продавите семь окружностей с общим центром в центре круга, с радиусами от одной восьмой до семи восьмых радиуса листа. Циркуль из полоски картона с проколами поможет провести их ровно.", "Score seven circles about the centre of the sheet, with radii from one eighth to seven eighths of its radius. A compass made of a cardboard strip with holes helps keep them even."),
      check: bi("На круге семь колец на равном расстоянии друг от друга.", "The circle has seven evenly spaced rings."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: [],
      say: bi("Складывайте кольца попеременно, начиная с внутреннего долиной, понемногу сжимая все сразу и поворачивая лист в руках. Круг выгнется седлом: два противоположных края поднимутся, а два других опустятся.", "Fold the rings alternately, starting with the innermost as a valley, squeezing them all a little at a time and turning the sheet in your hands. The circle bends into a saddle: two edges rise and two drop."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль линий сгиба и сам держит форму.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.6 }], view: { yaw: 30, pitch: 30 } },
  silhouette: [[0.451, 0.0024], [0.549, 0.0024], [0.6451, 0.0215], [0.7357, 0.059], [0.8172, 0.1135], [0.8865, 0.1828], [0.941, 0.2643], [0.9785, 0.3549], [0.9976, 0.451], [0.9976, 0.549], [0.9785, 0.6451], [0.941, 0.7357], [0.8865, 0.8172], [0.8172, 0.8865], [0.7357, 0.941], [0.6451, 0.9785], [0.549, 0.9976], [0.451, 0.9976], [0.3549, 0.9785], [0.2643, 0.941], [0.1828, 0.8865], [0.1135, 0.8172], [0.059, 0.7357], [0.0215, 0.6451], [0.0024, 0.549], [0.0024, 0.451], [0.0215, 0.3549], [0.059, 0.2643], [0.1135, 0.1828], [0.1828, 0.1135], [0.2643, 0.059], [0.3549, 0.0215]],
});
