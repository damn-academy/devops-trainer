// Model «Кривая гармошка» (Curved pleats), category `geometric`, package P8.
// A curved-crease model: the creases are scored, not folded flat (R-P8-3), and
// the final shape comes from the solver (`final.shaping` kind `sim`, R-P8-4).
// The flat state the fold test compares is the scored sheet itself.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { curvedShaping, verticals } from './curve-pose';
import { PAPER, squareFrame, scoreArc, type Step } from '../tessellations/cp-lib';

const F = squareFrame();

export const curvedPleats: ModelDef = cpModel({
  slug: 'curved-pleats',
  title: bi("Кривая гармошка", "Curved pleats"),
  blurb: bi("Шесть параллельных дуг складывают попеременно горой и долиной, и лист выгибается упругой волной.", "Six parallel arcs are folded alternately as mountains and valleys, and the sheet curves into a springy wave."),
  origin: { kind: 'mathematical', note: bi("Форму гармошки из одинаковых сдвинутых дуг задаёт геометрия: каждая кривая складка заставляет соседние полосы изгибаться, и волна сама держит форму.", "Pleats of equal shifted arcs are fixed by geometry: each curved crease makes the neighbouring strips curve, and the wave keeps its shape by itself."), sources: ["curved-crease-2008"] },
  catalog: { category: 'geometric', tags: ["curved", "pleat"], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.curved-crease'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 2,
  minutes: 25,
  frame: squareFrame(),
  precrease: (book) => [
    {
      do: [-0.8, -0.65, -0.5, -0.35, -0.2, -0.05].map((y, i) => scoreArc(book, `arc${i + 1}`, [0.5, y], 1, 60, 120, i % 2 ? 'M' : 'V')),
      say: bi("Продавите шесть одинаковых дуг одну над другой. Каждая дуга представляет собой часть окружности, радиус которой равен стороне листа: концы дуги лежат на левом и правом краях, а высшая точка находится посередине. Соседние дуги сдвинуты по вертикали на 0,15 стороны. Удобно вырезать шаблон дуги из картона и вести стержень вдоль него.", "Score six equal arcs one above another. Each is part of a circle whose radius equals the side of the sheet, with its ends on the left and right edges and its highest point in the middle; neighbouring arcs are shifted vertically by 0.15 of the side. A cardboard template of the arc makes guiding the stylus easy."),
      check: bi("На листе шесть параллельных дуг на равном расстоянии друг от друга.", "The sheet has six parallel arcs evenly spaced."),
    } as Step,
  ],
  segs: [],
  after: () => [
    {
      do: curvedShaping(F, verticals(F, 12), [-0.8, -0.65, -0.5, -0.35, -0.2, -0.05].map((y, i) => ({ tag: `pose-arc${i + 1}`, c: [0.5, y] as const, r: 1, from: 60, to: 120, mv: (i % 2 ? 'M' : 'V') as 'M' | 'V' }))) as never[],
      say: bi("Складывайте дуги попеременно: нижнюю долиной, следующую горой и так далее, понемногу сжимая все сразу. Лист выгнется волной, и чем сильнее сжатие, тем круче изгиб. Тонкие прямые на схеме показывают, вдоль каких линий бумага изгибается между дугами; их не продавливают, они появляются сами.", "Fold the arcs alternately: the lowest as a valley, the next as a mountain and so on, squeezing them all a little at a time. The sheet curves into a wave, and the harder you squeeze, the steeper the bend. The thin straight lines on the diagram show where the paper bends between the arcs; do not crease them, they appear by themselves."),
      check: bi("Лист больше не лежит плоско: он изогнут вдоль линий сгиба и сам держит форму.", "The sheet no longer lies flat: it is curved along the creases and keeps its shape by itself."),
    } as Step,
  ],
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.8 }], view: { yaw: 30, pitch: 30 } },
  silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]],
});
