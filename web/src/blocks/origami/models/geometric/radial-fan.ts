// Model «Веер» (Fan), category `geometric`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, type Seg, squareFrame } from '../tessellations/cp-lib';
import { fanPrecrease } from './geo-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 0, 1, 0.19891236738, 'V'],
  [0, 0, 1, 0.414213562373, 'M'],
  [0, 0, 1, 0.668178637919, 'V'],
  [0, 0, 1, 1, 'M'],
  [0, 0, 0.668178637919, 1, 'V'],
  [0, 0, 0.414213562373, 1, 'M'],
  [0, 0, 0.19891236738, 1, 'V'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0], [1.1796, 0.2346], [1.4142, 0], [1.0824, 0]];

export const radialFan: ModelDef = cpModel({
  slug: 'radial-fan',
  title: bi("Веер", "Fan"),
  blurb: bi("Восемь равных секторов, расходящихся из одного угла листа, складывают гармошкой, и получается веер, построенный делением угла пополам.", "Eight equal sectors spreading from one corner of the sheet are pleated like an accordion into a fan built by halving angles."),
  origin: { kind: 'mathematical', note: bi("Узор задан геометрией: прямой угол делится пополам три раза подряд, и получившиеся лучи складываются попеременно горой и долиной.", "Geometry fixes the pattern: the right angle is halved three times in a row, and the rays are folded alternately mountain and valley."), sources: ["math-folding"] },
  catalog: { category: 'geometric', tags: ["radial", "pleat", "beginner"], occasions: ["children", "party"], sheets: 1, bases: [], techniques: ["origami.pleat"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 1,
  minutes: 15,
  frame: squareFrame(),
  precrease: fanPrecrease,
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.6 }], view: { yaw: 30, pitch: 30 } },
  collapse: {
    say: bi("Сложите лист гармошкой по лучам, начиная от нижнего края: первый луч долиной, второй горой, третий снова долиной и так до левого края. Прижмите все сгибы у угла, и лист соберётся в узкий веер.", "Pleat the rays starting from the bottom edge: valley, mountain, valley and so on to the left edge. Press all the creases at the corner, and the sheet gathers into a narrow fan."),
    check: bi("Лист собрался в узкий клин с углом 11,25° у вершины, а противоположный угол листа торчит из него длинным лучом.", "The sheet has gathered into a narrow wedge with an 11.25° angle at the tip, and the opposite corner of the sheet sticks out of it as a long ray."),
  },
  silhouette: SILHOUETTE,
});
