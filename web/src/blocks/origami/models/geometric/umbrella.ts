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
  [0.5, 0.5, 0.997592363336, 0.450991429835, 'V'],
  [0.5, 0.5, 0.886505226681, 0.817196642082, 'V'],
  [0.5, 0.5, 0.549008570165, 0.997592363336, 'M'],
  [0.5, 0.5, 0.182803357918, 0.886505226681, 'V'],
  [0.5, 0.5, 0.002407636664, 0.549008570165, 'V'],
  [0.5, 0.5, 0.113494773319, 0.182803357918, 'M'],
  [0.5, 0.5, 0.450991429835, 0.002407636664, 'V'],
  [0.5, 0.5, 0.817196642082, 0.113494773319, 'M'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.5, 0.5], [0.9976, 0.451], [0.9976, 0.451], [0.9785, 0.3549], [0.9409, 0.2643], [0.8865, 0.1828], [0.8172, 0.1134]];

export const umbrella: ModelDef = cpModel({
  slug: 'umbrella',
  title: bi("Зонтик", "Umbrella"),
  blurb: bi("На круге намечают восемь сгибов от центра, и круг складывается в узкий сектор, как закрытый зонтик.", "A circle with eight creases from the centre that folds into a narrow sector like an umbrella."),
  origin: { kind: 'mathematical', note: bi("Узор задаёт геометрия: круг делят на восемь равных секторов, а горы и долины расставляют так, чтобы гор было на две больше или на две меньше, чем долин.", "Geometry fixes the pattern: eight equal sectors whose mountains and valleys are arranged so that there are two more of one kind than of the other."), sources: ["math-folding"] },
  catalog: { category: 'geometric', tags: ["radial", "circle"], occasions: ["children", "party"], sheets: 1, bases: [], techniques: ["origami.collapse"] },
  paper: { shape: 'circle', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 2,
  minutes: 15,
  frame: polygonFrame(32, -90 - 180 / 32, 'circle'),
  precrease: umbrellaPrecrease,
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.15 }], view: { yaw: 30, pitch: 30 } },
  collapse: {
    say: bi("Сложите пять сгибов долиной и три сгиба горой в том порядке, который показывает схема. Сведите все сектора вместе, как спицы закрывающегося зонтика.", "Fold five creases as valleys and three as mountains, in the order the diagram shows. Bring all the sectors together like the ribs of a closing umbrella."),
    check: bi("Круг сложился в один сектор с углом 45°, и все восемь слоёв лежат друг на друге.", "The circle has folded into a single 45° sector with all eight layers on one another."),
  },
  silhouette: SILHOUETTE,
});
