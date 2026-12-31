// Model «Раковина» (Shell), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { between, curvedShaping, raysFrom } from './curve-pose';
import { PAPER, squareFrame, type Step } from '../tessellations/cp-lib';
import { scoredRings } from './geo-lib';

const F = squareFrame();

export const shell: ModelDef = cpModel({
  slug: 'shell',
  title: bi("Раковина", "Shell"),
  blurb: bi("Семь дуг вокруг одного угла складывают попеременно горой и долиной, и лист закручивается в раковину.", "Seven arcs round one corner are folded alternately as mountains and valleys, and the sheet curls into a shell."),
  origin: { kind: 'mathematical', note: bi("Концентрические дуги вокруг точки повторяют узор концентрических кругов Баухауса, только на четверти круга, и форму модели задаёт геометрия кривой складки.", "Concentric arcs round a point are the Bauhaus concentric-circle pattern on a quarter circle. Curved-crease geometry fixes its shape."), sources: ["pleated-folds", "curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "shell"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 35,
  frame: squareFrame(),
  precrease: (book) => [
    {
      do: scoredRings(book, [0, 0], 0.125, 7, 0, 90),
      say: bi("Продавите семь дуг с центром в левом нижнем углу листа, с радиусами от одной восьмой до семи восьмых стороны. Удобно сделать циркуль из полоски картона с проколами через каждую восьмую стороны.", "Score seven arcs centred on the bottom-left corner, with radii from one eighth to seven eighths of the side. A compass made of a cardboard strip with holes every eighth is handy."),
      check: bi("Семь дуг расходятся от угла на равных расстояниях друг от друга.", "Seven arcs spread from the corner, evenly spaced."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: curvedShaping(F, raysFrom(F, [0, 0], between(0, 90, 12)), Array.from({ length: 7 }, (_, i) => ({ tag: `pose-arc${i + 1}`, c: [0, 0] as const, r: 0.125 * (i + 1), from: 0, to: 90, mv: (i % 2 ? 'M' : 'V') as 'M' | 'V' }))) as never[],
      say: bi("Складывайте дуги попеременно, начиная с самой маленькой долиной, и сжимайте их понемногу все вместе. Лист закрутится вокруг угла, как раковина улитки. Тонкие прямые на схеме показывают, вдоль каких линий бумага изгибается между дугами; их не продавливают, они появляются сами.", "Fold the arcs alternately, starting with the smallest as a valley, and squeeze them all a little at a time. The sheet curls round the corner like a snail shell. The thin straight lines on the diagram show where the paper bends between the arcs; do not crease them, they appear by themselves."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль линий сгиба и сам держит форму.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.8 }], view: { yaw: 30, pitch: 30 } },
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
});
