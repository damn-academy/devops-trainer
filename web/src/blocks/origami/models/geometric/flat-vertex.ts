// Model «Плоская вершина» (Flat-foldable vertex), category `geometric`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, type Seg, squareFrame } from '../tessellations/cp-lib';
import { vertexPrecrease } from './geo-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0.5, 0.375, 1, 0.375, 'V'],
  [0.5, 0.375, 0.860843918244, 1, 'M'],
  [0.5, 0.375, 0, 0.556985117133, 'V'],
  [0.5, 0.375, 0.566122617766, 0, 'V'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.5, 0.375], [0.9076, 0.717], [1.2913, 0.4955], [1, -0.009], [1, -0.25], [0.8608, -0.25], [0.7165, 0], [0.5661, 0]];

export const flatVertex: ModelDef = cpModel({
  slug: 'flat-vertex',
  title: bi("Плоская вершина", "Flat-foldable vertex"),
  blurb: bi("Четыре складки из одной точки, которые складываются плоско только при правильных углах и правильных горах и долинах.", "Four creases from one point that fold flat only with the right angles and the right mountains and valleys."),
  origin: { kind: 'mathematical', note: bi("Учебный узор: одна вершина с четырьмя складками, углы которой подобраны так, чтобы лист сложился плоско. Почему это работает, объясняет модуль о плоской складываемости.", "A teaching pattern: one vertex with four creases whose angles are chosen so that the sheet folds flat. The module on flat foldability explains why it works."), sources: ["math-folding"] },
  catalog: { category: 'geometric', tags: ["vertex", "math", "beginner"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.collapse"] },
  paper: { shape: 'square', sizeCm: [15, 15], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 1,
  minutes: 10,
  frame: squareFrame(),
  precrease: (book) => vertexPrecrease(book, [0.5, 0.375], RAW),
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.6 }], view: { yaw: 30, pitch: 30 } },
  collapse: {
    say: bi("Сложите все четыре складки одновременно: три долины и одну гору, которая лежит между углами 60° и 100°. Лист ляжет плоско, а все складки сойдутся в общей точке.", "Fold all four creases at once: three valleys and one mountain, the one lying between the 60° and 100° angles. The sheet lies flat with all creases meeting at the common point."),
    check: bi("Лист лежит плоско, все четыре складки сходятся в одной точке, и ни один слой не перекручен.", "The sheet lies flat, all four creases meet at one point, and no layer is twisted."),
  },
  silhouette: SILHOUETTE,
});
