// Model «Зонтик» (Umbrella), category `geometric`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, type Seg, polygonFrame } from '../tessellations/cp-lib';
import { umbrellaPrecrease } from './geo-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0.5, 0.5, 1, 0.5, 'V'],
  [0.5, 0.5, 0.853553, 0.853553, 'V'],
  [0.5, 0.5, 0.5, 1, 'M'],
  [0.5, 0.5, 0.146447, 0.853553, 'V'],
  [0.5, 0.5, 0, 0.5, 'V'],
  [0.5, 0.5, 0.146447, 0.146447, 'M'],
  [0.5, 0.5, 0.5, 0, 'V'],
  [0.5, 0.5, 0.853553, 0.146447, 'M'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.5, 0.5], [1, 0.5], [1, 0.5], [0.9904, 0.4025], [0.9619, 0.3087], [0.9157, 0.2222], [0.8536, 0.1464]];

export const umbrella: ModelDef = cpModel({
  slug: 'umbrella',
  title: bi("Зонтик", "Umbrella"),
  blurb: bi("Круг с восемью складками от центра, который складывается в узкий сектор, как зонтик.", "A circle with eight creases from the centre that folds into a narrow sector like an umbrella."),
  origin: { kind: 'mathematical', note: bi("Узор задан геометрией: восемь равных секторов, у которых горы и долины чередуются так, чтобы гор было на две больше или меньше, чем долин.", "Geometry fixes the pattern: eight equal sectors whose mountains and valleys are arranged so that there are two more of one kind than of the other."), sources: ["math-folding"] },
  catalog: { category: 'geometric', tags: ["radial", "circle"], occasions: ["children", "party"], sheets: 1, bases: [], techniques: ["origami.collapse"] },
  paper: { shape: 'circle', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 2,
  minutes: 15,
  frame: polygonFrame(32, 0, 'circle'),
  precrease: umbrellaPrecrease,
  segs: SEGS,
  collapse: {
    say: bi("Переложите складки: пять долин и три горы в порядке, который показывает схема. Сведите все сектора вместе, как спицы закрывающегося зонтика.", "Reassign the creases: five valleys and three mountains in the order the diagram shows. Bring all the sectors together like the ribs of a closing umbrella."),
    check: bi("Круг сложился в один сектор с углом 45°, и все восемь слоёв лежат друг на друге.", "The circle has folded into a single 45° sector with all eight layers on one another."),
  },
  silhouette: SILHOUETTE,
});
