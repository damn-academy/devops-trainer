// Model «Ступеньки» (Pleat steps), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/16: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 2, 16, 2, 'V'],
  [0, 3, 16, 3, 'M'],
  [0, 5, 16, 5, 'V'],
  [0, 6, 16, 6, 'M'],
  [0, 8, 16, 8, 'V'],
  [0, 9, 16, 9, 'M'],
  [0, 11, 16, 11, 'V'],
  [0, 12, 16, 12, 'M'],
  [0, 14, 16, 14, 'V'],
  [0, 15, 16, 15, 'M'],
] as const;
const SEGS: readonly Seg[] = grid(16, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0], [0, 0.375], [1, 0.375], [1, 0]];

export const pleatSteps: ModelDef = cpModel({
  slug: 'pleat-steps',
  title: bi("Ступеньки", "Pleat steps"),
  blurb: bi("Узкие ступеньки разделены широкими гладкими полосами, и лист становится похож на рельефную лестницу.", "Narrow pleats are separated by wide flat bands, and the sheet looks like a relief staircase."),
  origin: { kind: 'mathematical', note: bi("Ступеньки — это гармошка, в которой между узкими сгибами оставлены широкие гладкие полосы. Из таких ступенек строятся повороты и тесселяции.", "Pleat steps are accordion pleats with wide flat bands left between narrow pleats. Twists and tessellations are built from such steps."), sources: ["lang-twists"] },
  catalog: { category: 'tessellations', tags: ["pleat", "grid", "relief"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.grid"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 1,
  minutes: 15,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 16, 'horizontal'),
  segs: SEGS,
  collapse: {
    say: bi("Сложите пять ступенек: в каждой паре соседних сгибов нижний сложите долиной, а верхний горой, и между парами оставьте по две гладкие полосы. Прижмите каждую ступеньку так, чтобы узкая полоса легла под широкую.", "Fold five steps: in each pair of neighbouring creases the lower one is a valley and the upper one a mountain, and leave two flat strips between the pairs. Press each step so that the narrow strip lies under the wide band."),
    check: bi("Лист стал короче на пять узких полос, а на лицевой стороне видны пять ровных ступенек одинаковой высоты.", "The sheet is shorter by five narrow strips, and five even steps of the same height show on the front."),
  },
  silhouette: SILHOUETTE,
});
