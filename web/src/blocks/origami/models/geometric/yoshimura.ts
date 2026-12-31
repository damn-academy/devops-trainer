// Model «Узор Ёсимуры» (Yoshimura pattern), category `geometric`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, type Seg, rectFrame } from '../tessellations/cp-lib';
import { yoshimuraPrecrease } from './geo-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 0.216506350946, 1, 0.216506350946, 'V'],
  [0, 0.433012701892, 1, 0.433012701892, 'V'],
  [0, 0.649519052838, 1, 0.649519052838, 'V'],
  [0, 0, 0.125, 0.216506350946, 'M'],
  [0.25, 0, 0.125, 0.216506350946, 'M'],
  [0.25, 0, 0.375, 0.216506350946, 'M'],
  [0.5, 0, 0.375, 0.216506350946, 'M'],
  [0.5, 0, 0.625, 0.216506350946, 'M'],
  [0.75, 0, 0.625, 0.216506350946, 'M'],
  [0.75, 0, 0.875, 0.216506350946, 'M'],
  [1, 0, 0.875, 0.216506350946, 'M'],
  [0.125, 0.216506350946, 0, 0.433012701892, 'M'],
  [0.125, 0.216506350946, 0.25, 0.433012701892, 'M'],
  [0.375, 0.216506350946, 0.25, 0.433012701892, 'M'],
  [0.375, 0.216506350946, 0.5, 0.433012701892, 'M'],
  [0.625, 0.216506350946, 0.5, 0.433012701892, 'M'],
  [0.625, 0.216506350946, 0.75, 0.433012701892, 'M'],
  [0.875, 0.216506350946, 0.75, 0.433012701892, 'M'],
  [0.875, 0.216506350946, 1, 0.433012701892, 'M'],
  [0, 0.433012701892, 0.125, 0.649519052838, 'M'],
  [0.25, 0.433012701892, 0.125, 0.649519052838, 'M'],
  [0.25, 0.433012701892, 0.375, 0.649519052838, 'M'],
  [0.5, 0.433012701892, 0.375, 0.649519052838, 'M'],
  [0.5, 0.433012701892, 0.625, 0.649519052838, 'M'],
  [0.75, 0.433012701892, 0.625, 0.649519052838, 'M'],
  [0.75, 0.433012701892, 0.875, 0.649519052838, 'M'],
  [1, 0.433012701892, 0.875, 0.649519052838, 'M'],
  [0.125, 0.649519052838, 0, 0.866025403784, 'M'],
  [0.125, 0.649519052838, 0.25, 0.866025403784, 'M'],
  [0.375, 0.649519052838, 0.25, 0.866025403784, 'M'],
  [0.375, 0.649519052838, 0.5, 0.866025403784, 'M'],
  [0.625, 0.649519052838, 0.5, 0.866025403784, 'M'],
  [0.625, 0.649519052838, 0.75, 0.866025403784, 'M'],
  [0.875, 0.649519052838, 0.75, 0.866025403784, 'M'],
  [0.875, 0.649519052838, 1, 0.866025403784, 'M'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0], [-0.125, 0.2165], [0.125, 0.2165]];

export const yoshimura: ModelDef = cpModel({
  slug: 'yoshimura',
  title: bi("Узор Ёсимуры", "Yoshimura pattern"),
  blurb: bi("Лист из равносторонних треугольников, который складывается в плоскую стопку, а приоткрытый выгибается сводом.", "A sheet of equilateral triangles that folds into a flat stack and arches into a vault when half open."),
  origin: { kind: 'mathematical', note: bi("Узор назван по имени японского инженера Ёсимару Ёсимуры, который в 1955 году описал ромбические вмятины, появляющиеся на тонкой цилиндрической оболочке, когда её сжимают вдоль оси. Эти вмятины ложатся ровно по такому узору складок.", "The pattern is named after the Japanese engineer Yoshimaru Yoshimura, who in 1955 described the diamond-shaped dents that appear on a thin cylindrical shell squeezed along its axis. The dents follow this very crease pattern."), sources: ["yoshimura-1955", "yoshimura-buckling"] },
  catalog: { category: 'geometric', tags: ["yoshimura", "engineering", "triangle-grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.collapse"] },
  paper: { shape: 'rect', ratio: Math.sqrt(3) / 2, sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 40,
  frame: rectFrame(Math.sqrt(3) / 2),
  precrease: yoshimuraPrecrease,
  segs: SEGS,
  collapse: {
    say: bi("Сожмите лист сверху вниз, чтобы горизонтальные складки-долины ушли внутрь, а наклонные горы вышли наружу: треугольники лягут друг на друга, и лист сложится в один треугольник.", "Squeeze the sheet from top to bottom so that the horizontal valleys sink in and the slanted mountains stand out: the triangles stack on one another, and the sheet folds into a single triangle."),
    check: bi("Весь лист сложился в стопку размером с один треугольник, и если её приоткрыть, полосы выгибаются сводом.", "The whole sheet has folded into a stack the size of one triangle, and when half opened the strips arch into a vault."),
  },
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.5 }], view: { yaw: 30, pitch: 25 } } as unknown as ModelDef['final'], // kind 'sim' waits for R-P8-4
  silhouette: SILHOUETTE,
});
