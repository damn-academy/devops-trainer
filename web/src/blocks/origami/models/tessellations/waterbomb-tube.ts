// Model «Бомбочковый цилиндр» (Waterbomb tube), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from './build';
import { PAPER, type Seg, grid, rectFrame, waterbombPrecrease } from './cp-lib';

// The collapse pattern in grid units of 1/8: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 1, 8, 1, 'M'],
  [0, 2, 8, 2, 'M'],
  [0, 3, 8, 3, 'M'],
  [0, 0, 2, 2, 'V'],
  [0, 2, 2, 0, 'V'],
  [0, 2, 2, 4, 'V'],
  [0, 4, 2, 2, 'V'],
  [2, 0, 4, 2, 'V'],
  [2, 2, 4, 0, 'V'],
  [2, 2, 4, 4, 'V'],
  [2, 4, 4, 2, 'V'],
  [4, 0, 6, 2, 'V'],
  [4, 2, 6, 0, 'V'],
  [4, 2, 6, 4, 'V'],
  [4, 4, 6, 2, 'V'],
  [6, 0, 8, 2, 'V'],
  [6, 2, 8, 0, 'V'],
  [6, 2, 8, 4, 'V'],
  [6, 4, 8, 2, 'V'],
] as const;
const SEGS: readonly Seg[] = grid(8, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[-0.125, 0.125], [0, 0.25], [0.125, 0.125], [0, 0]];

export const waterbombTube: ModelDef = cpModel({
  slug: 'waterbomb-tube',
  title: bi("Бомбочковый цилиндр", "Waterbomb tube"),
  blurb: bi("Бомбочковая тесселяция на полосе 2 : 1, свёрнутая в трубу, которая сжимается и пружинит.", "The waterbomb tessellation on a 2 : 1 strip, rolled into a tube that squashes and springs back."),
  origin: { kind: 'mathematical', note: bi("Тесселяция повторяет по сетке базовую форму «водяная бомбочка» из модуля 2: каждая клетка складывается как маленькая бомбочка, и все клетки связаны общими складками.", "The tessellation repeats the waterbomb base of module 2 over a grid: each cell folds as a small waterbomb, and all cells are joined by shared creases."), sources: ["lang-twists"] },
  catalog: { category: 'tessellations', tags: ["waterbomb", "tessellation", "3d"], occasions: ["table", "children"], sheets: 1, bases: [], techniques: ["origami.waterbomb-base", "origami.waterbomb-tessellation", "origami.collapse"] },
  paper: { shape: 'rect', ratio: 0.5, sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 60,
  frame: rectFrame(0.5),
  precrease: waterbombPrecrease(0.5),
  segs: SEGS,
  collapse: {
    say: bi("Переложите складки: горизонтальные — горы, диагональные — долины, и сложите полосу ряд за рядом в бомбочки, как в бомбочковой тесселяции. Потом раскройте сложенную полосу наполовину и сведите её короткие края: бомбочки встанут пирамидками по кругу, и полоса замкнётся в трубу, а края соединяются, если вставить крайний ряд пирамидок в соседний.", "Reassign the creases: horizontals as mountains, diagonals as valleys, and collapse the strip row by row into waterbombs, as in the waterbomb tessellation. Then open the folded strip halfway and bring its short edges together: the waterbombs stand up as little pyramids round a circle and the strip closes into a tube; join the edges by tucking the end row of pyramids into the next."),
    check: bi("Полоса собралась в плотный треугольник из восьми бомбочек.", "The strip has gathered into a dense triangle of eight waterbombs."),
  },
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.55 }], view: { yaw: 25, pitch: 20 } } as unknown as ModelDef['final'], // kind 'sim' waits for R-P8-4
  silhouette: SILHOUETTE,
});
