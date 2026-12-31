// Model «Ёлочка» (Chevron pleats), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/16: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 2, 8, 3, 'M'],
  [8, 3, 16, 2, 'M'],
  [0, 4, 8, 5, 'V'],
  [8, 5, 16, 4, 'V'],
  [0, 6, 8, 7, 'M'],
  [8, 7, 16, 6, 'M'],
  [0, 8, 8, 9, 'V'],
  [8, 9, 16, 8, 'V'],
  [0, 10, 8, 11, 'M'],
  [8, 11, 16, 10, 'M'],
  [0, 12, 8, 13, 'V'],
  [8, 13, 16, 12, 'V'],
  [0, 14, 8, 15, 'M'],
  [8, 15, 16, 14, 'M'],
  [8, 0, 8, 3, 'V'],
  [8, 3, 8, 5, 'M'],
  [8, 5, 8, 7, 'V'],
  [8, 7, 8, 9, 'M'],
  [8, 9, 8, 11, 'V'],
  [8, 11, 8, 13, 'M'],
  [8, 13, 8, 15, 'V'],
  [8, 15, 8, 16, 'M'],
] as const;
const SEGS: readonly Seg[] = grid(16, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0.125], [0.5923, 0.199], [0.6077, 0.1385], [0.5923, 0.1346], [0.5923, 0.074], [0.5, 0.0625], [0.5, 0], [0, 0]];

export const chevron: ModelDef = cpModel({
  slug: 'chevron',
  title: bi("Ёлочка", "Chevron pleats"),
  blurb: bi("Ступеньки, которые посередине листа ломаются уголком, образуют один столбец узора Миуры.", "Pleats that bend into a chevron in the middle of the sheet make one column of the Miura pattern."),
  origin: { kind: 'mathematical', note: bi("Узор назван по имени японского астрофизика Корё Миуры, который его описал. Японский аппарат Space Flyer Unit, который работал на орбите с марта 1995 по январь 1996 года, раскрыл в космосе панель, сложенную по этому узору.", "The pattern is named after the Japanese astrophysicist Koryo Miura, who described it. The Japanese Space Flyer Unit, in orbit from March 1995 to January 1996, deployed a panel folded in this pattern."), sources: ["miura-fold", "jaxa-sfu"] },
  catalog: { category: 'tessellations', tags: ["pleat", "miura", "relief"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.miura-ori"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 2,
  minutes: 25,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 2, 'vertical'),
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.5 }], view: { yaw: 30, pitch: 30 } },
  edges: { say: bi("Наметьте сгибы-зигзаги. Каждый зигзаг идёт от отметки на левом краю вверх к отметке на средней линии сгиба, которая лежит выше на половину полосы, и обратно вниз к правому краю. Зигзаги намечайте через один горой и долиной, как показывают линии на схеме.", "Precrease the zigzags: each runs from a mark on the left edge up to a mark on the middle crease half a strip higher, and back down to the right edge. Fold every other zigzag as a mountain and the rest as valleys, as the lines show."), check: bi("На листе семь одинаковых зигзагов, уголки которых лежат на средней линии сгиба и смотрят вверх.", "The sheet has seven equal zigzags whose points lie on the middle crease and point upwards.") },
  collapse: {
    say: bi("Сожмите лист снизу вверх по зигзагам, одновременно перегибая лист по средней линии то горой, то долиной, потому что на каждом зигзаге этот сгиб меняет направление. Лист сложится в узкую ломаную полосу.", "Squeeze the sheet from the bottom up along the zigzags, bending the middle crease alternately as a mountain and a valley: it changes direction at every zigzag. The sheet folds into a narrow bent strip."),
    check: bi("Сложенный лист похож на узкую ёлочную ветку: все зигзаги легли друг на друга, а средний сгиб стал ребром уголка.", "The folded sheet looks like a narrow chevron: all the zigzags lie on one another and the middle crease has become the ridge of the bend."),
  },
  silhouette: SILHOUETTE,
});
