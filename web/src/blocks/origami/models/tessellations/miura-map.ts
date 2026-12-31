// Model «Карта Миуры» (Miura map), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from './build';
import { PAPER, type Seg, rectFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 0.117851, 0.166667, 0.176777, 'M'],
  [0.166667, 0.176777, 0.333333, 0.117851, 'M'],
  [0.333333, 0.117851, 0.5, 0.176777, 'M'],
  [0.5, 0.176777, 0.666667, 0.117851, 'M'],
  [0.666667, 0.117851, 0.833333, 0.176777, 'M'],
  [0.833333, 0.176777, 1, 0.117851, 'M'],
  [0, 0.235702, 0.166667, 0.294628, 'V'],
  [0.166667, 0.294628, 0.333333, 0.235702, 'V'],
  [0.333333, 0.235702, 0.5, 0.294628, 'V'],
  [0.5, 0.294628, 0.666667, 0.235702, 'V'],
  [0.666667, 0.235702, 0.833333, 0.294628, 'V'],
  [0.833333, 0.294628, 1, 0.235702, 'V'],
  [0, 0.353553, 0.166667, 0.412479, 'M'],
  [0.166667, 0.412479, 0.333333, 0.353553, 'M'],
  [0.333333, 0.353553, 0.5, 0.412479, 'M'],
  [0.5, 0.412479, 0.666667, 0.353553, 'M'],
  [0.666667, 0.353553, 0.833333, 0.412479, 'M'],
  [0.833333, 0.412479, 1, 0.353553, 'M'],
  [0, 0.471405, 0.166667, 0.53033, 'V'],
  [0.166667, 0.53033, 0.333333, 0.471405, 'V'],
  [0.333333, 0.471405, 0.5, 0.53033, 'V'],
  [0.5, 0.53033, 0.666667, 0.471405, 'V'],
  [0.666667, 0.471405, 0.833333, 0.53033, 'V'],
  [0.833333, 0.53033, 1, 0.471405, 'V'],
  [0, 0.589256, 0.166667, 0.648181, 'M'],
  [0.166667, 0.648181, 0.333333, 0.589256, 'M'],
  [0.333333, 0.589256, 0.5, 0.648181, 'M'],
  [0.5, 0.648181, 0.666667, 0.589256, 'M'],
  [0.666667, 0.589256, 0.833333, 0.648181, 'M'],
  [0.833333, 0.648181, 1, 0.589256, 'M'],
  [0.166667, 0, 0.166667, 0.176777, 'V'],
  [0.166667, 0.176777, 0.166667, 0.294628, 'M'],
  [0.166667, 0.294628, 0.166667, 0.412479, 'V'],
  [0.166667, 0.412479, 0.166667, 0.53033, 'M'],
  [0.166667, 0.53033, 0.166667, 0.648181, 'V'],
  [0.166667, 0.648181, 0.166667, 0.707107, 'M'],
  [0.333333, 0, 0.333333, 0.117851, 'M'],
  [0.333333, 0.117851, 0.333333, 0.235702, 'V'],
  [0.333333, 0.235702, 0.333333, 0.353553, 'M'],
  [0.333333, 0.353553, 0.333333, 0.471405, 'V'],
  [0.333333, 0.471405, 0.333333, 0.589256, 'M'],
  [0.333333, 0.589256, 0.333333, 0.707107, 'V'],
  [0.5, 0, 0.5, 0.176777, 'V'],
  [0.5, 0.176777, 0.5, 0.294628, 'M'],
  [0.5, 0.294628, 0.5, 0.412479, 'V'],
  [0.5, 0.412479, 0.5, 0.53033, 'M'],
  [0.5, 0.53033, 0.5, 0.648181, 'V'],
  [0.5, 0.648181, 0.5, 0.707107, 'M'],
  [0.666667, 0, 0.666667, 0.117851, 'M'],
  [0.666667, 0.117851, 0.666667, 0.235702, 'V'],
  [0.666667, 0.235702, 0.666667, 0.353553, 'M'],
  [0.666667, 0.353553, 0.666667, 0.471405, 'V'],
  [0.666667, 0.471405, 0.666667, 0.589256, 'M'],
  [0.666667, 0.589256, 0.666667, 0.707107, 'V'],
  [0.833333, 0, 0.833333, 0.176777, 'V'],
  [0.833333, 0.176777, 0.833333, 0.294628, 'M'],
  [0.833333, 0.294628, 0.833333, 0.412479, 'V'],
  [0.833333, 0.412479, 0.833333, 0.53033, 'M'],
  [0.833333, 0.53033, 0.833333, 0.648181, 'V'],
  [0.833333, 0.648181, 0.833333, 0.707107, 'M'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0.1179], [0.3148, 0.2292], [0.3519, 0.1833], [0.3148, 0.1534], [0.3148, 0.1113], [0.1667, 0.0589], [0.1667, 0], [0, 0]];

export const miuraMap: ModelDef = cpModel({
  slug: 'miura-map',
  title: bi("Карта Миуры", "Miura map"),
  blurb: bi("Лист формата A4, сложенный узором Миуры, как карта, которая раскрывается за два угла и складывается обратно без ошибок.", "An A4 sheet folded in the Miura pattern, like a map that opens by two corners and folds back without mistakes."),
  origin: { kind: 'mathematical', note: bi("Узор назван по имени японского астрофизика Корё Миуры, который его описал. В 1996 году японский аппарат Space Flyer Unit раскрыл в космосе панель, сложенную по этому узору.", "The pattern is named after the Japanese astrophysicist Koryo Miura, who described it. In 1996 the Japanese Space Flyer Unit deployed in orbit a panel folded in this pattern."), sources: ["miura-fold"] },
  catalog: { category: 'tessellations', tags: ["miura", "map", "deployable"], occasions: ["gift-wrap"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.miura-ori"] },
  paper: { shape: 'a4', sizeCm: [21, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 50,
  frame: rectFrame(Math.SQRT1_2),
  precrease: (book) => squareGridSteps(book, 6, 'vertical'),
  segs: SEGS,
  edges: { say: bi("Сложите и разверните пять зигзагов вдоль листа: каждый пересекает пять поперечных складок и поднимается и опускается на половину полосы. Зигзаги через один складывайте горой и долиной.", "Fold and unfold five zigzags along the sheet: each crosses the five cross creases, rising and falling by half a strip. Fold every other zigzag as a mountain and the rest as valleys."), check: bi("Лист покрыт шестью рядами по шесть параллелограммов.", "The sheet is covered with six rows of six parallelograms.") },
  collapse: {
    say: bi("Сожмите лист сразу вдоль и поперёк, пока он не сложится в стопку размером с одну клетку. Чтобы раскрыть карту, потяните за два противоположных угла.", "Squeeze the sheet lengthwise and crosswise at once until it folds into a stack the size of one cell. To open the map, pull two opposite corners."),
    check: bi("Карта сложилась в стопку размером с одну клетку и раскрывается одним движением.", "The map has folded into a one-cell stack and opens in one motion."),
  },
  silhouette: SILHOUETTE,
});
