// Model «Бомбочковая тесселяция» (Waterbomb tessellation), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat } from './build';
import { PAPER, type Seg, grid, squareFrame, waterbombPrecrease } from './cp-lib';

// The collapse pattern in grid units of 1/8: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 1, 8, 1, 'M'],
  [0, 2, 8, 2, 'M'],
  [0, 3, 8, 3, 'M'],
  [0, 4, 8, 4, 'M'],
  [0, 5, 8, 5, 'M'],
  [0, 6, 8, 6, 'M'],
  [0, 7, 8, 7, 'M'],
  [0, 0, 2, 2, 'V'],
  [0, 2, 2, 0, 'V'],
  [0, 2, 2, 4, 'V'],
  [0, 4, 2, 2, 'V'],
  [0, 4, 2, 6, 'V'],
  [0, 6, 2, 4, 'V'],
  [0, 6, 2, 8, 'V'],
  [0, 8, 2, 6, 'V'],
  [2, 0, 4, 2, 'V'],
  [2, 2, 4, 0, 'V'],
  [2, 2, 4, 4, 'V'],
  [2, 4, 4, 2, 'V'],
  [2, 4, 4, 6, 'V'],
  [2, 6, 4, 4, 'V'],
  [2, 6, 4, 8, 'V'],
  [2, 8, 4, 6, 'V'],
  [4, 0, 6, 2, 'V'],
  [4, 2, 6, 0, 'V'],
  [4, 2, 6, 4, 'V'],
  [4, 4, 6, 2, 'V'],
  [4, 4, 6, 6, 'V'],
  [4, 6, 6, 4, 'V'],
  [4, 6, 6, 8, 'V'],
  [4, 8, 6, 6, 'V'],
  [6, 0, 8, 2, 'V'],
  [6, 2, 8, 0, 'V'],
  [6, 2, 8, 4, 'V'],
  [6, 4, 8, 2, 'V'],
  [6, 4, 8, 6, 'V'],
  [6, 6, 8, 4, 'V'],
  [6, 6, 8, 8, 'V'],
  [6, 8, 8, 6, 'V'],
] as const;
const SEGS: readonly Seg[] = grid(8, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[-0.125, 0.125], [0, 0.25], [0.125, 0.125], [0, 0]];

export const waterbombTess: ModelDef = cpModel({
  slug: 'waterbomb-tess',
  title: bi("Бомбочковая тесселяция", "Waterbomb tessellation"),
  blurb: bi("На одном листе складывают шестнадцать маленьких бомбочек, и из такого узора делают гибкие шары и трубы.", "Sixteen small waterbombs are folded on one sheet, and this pattern is used for flexible balls and tubes."),
  origin: { kind: 'mathematical', note: bi("Тесселяция повторяет по сетке базовую форму «двойной треугольник» из модуля 2, которую по-английски называют waterbomb base, то есть «водяная бомбочка». Каждая клетка складывается как маленькая бомбочка, и все клетки связаны общими сгибами.", "The tessellation repeats the waterbomb base of module 2 over a grid: each cell folds as a small waterbomb, and all cells are joined by shared creases."), sources: ["lang-twists"] },
  catalog: { category: 'tessellations', tags: ["waterbomb", "tessellation", "grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.waterbomb-base", "origami.waterbomb-tessellation", "origami.collapse"] },
  paper: { shape: 'square', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 60,
  frame: squareFrame(),
  precrease: waterbombPrecrease(1),
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.28 }], view: { yaw: 30, pitch: 30 } },
  collapse: {
    say: bi("Сложите лист по намеченным сгибам: все горизонтальные сгибы горой, а все диагональные долиной. Соберите нижний ряд клеток в маленькие бомбочки одну за другой, затем следующий ряд и так до верха.", "Fold along the precreases: every horizontal crease as a mountain and every diagonal as a valley. Collapse the bottom row of cells into small waterbombs one after another, then the next row, and so on to the top."),
    check: bi("Весь лист собрался в маленький плотный треугольник-бомбочку, внутри которого спрятаны все шестнадцать клеток.", "The whole sheet has gathered into a small dense waterbomb triangle with all sixteen cells hidden inside."),
    mistakes: (book) => [plainPleat(book, [0, 0.125, 1, 0.125, 'M'], [0, 0.25, 1, 0.25, 'M'], bi('Здесь сложены только горизонтальные сгибы, оба горой, и лист свернулся рулоном. Бомбочки получаются, только когда диагонали работают вместе с горизонталями.', 'Here only the horizontal creases are folded, both as mountains, and the sheet has rolled up. The waterbombs appear only when the diagonals work together with the horizontals.'))],
  },
  silhouette: SILHOUETTE,
});
