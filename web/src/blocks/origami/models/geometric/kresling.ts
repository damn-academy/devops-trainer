// Model «Башня Креслинг» (Kresling tower), category `geometric`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel } from '../tessellations/build';
import { PAPER, type Seg, rectFrame } from '../tessellations/cp-lib';
import { kreslingPrecrease } from './geo-lib';

// The collapse pattern in paper coordinates: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 0.166667, 1, 0.166667, 'M'],
  [0, 0.333333, 1, 0.333333, 'M'],
  [0, 0.111111, 0.083333, 0.166667, 'V'],
  [0, 0, 0.25, 0.166667, 'V'],
  [0, 0, 0.083333, 0.166667, 'M'],
  [0.166667, 0, 0.416667, 0.166667, 'V'],
  [0.166667, 0, 0.25, 0.166667, 'M'],
  [0.333333, 0, 0.583333, 0.166667, 'V'],
  [0.333333, 0, 0.416667, 0.166667, 'M'],
  [0.5, 0, 0.75, 0.166667, 'V'],
  [0.5, 0, 0.583333, 0.166667, 'M'],
  [0.666667, 0, 0.916667, 0.166667, 'V'],
  [0.666667, 0, 0.75, 0.166667, 'M'],
  [0.833333, 0, 1, 0.111111, 'V'],
  [0.833333, 0, 0.916667, 0.166667, 'M'],
  [0, 0.222222, 0.166667, 0.333333, 'V'],
  [0.083333, 0.166667, 0.333333, 0.333333, 'V'],
  [0.083333, 0.166667, 0.166667, 0.333333, 'M'],
  [0.25, 0.166667, 0.5, 0.333333, 'V'],
  [0.25, 0.166667, 0.333333, 0.333333, 'M'],
  [0.416667, 0.166667, 0.666667, 0.333333, 'V'],
  [0.416667, 0.166667, 0.5, 0.333333, 'M'],
  [0.583333, 0.166667, 0.833333, 0.333333, 'V'],
  [0.583333, 0.166667, 0.666667, 0.333333, 'M'],
  [0.75, 0.166667, 1, 0.333333, 'V'],
  [0.75, 0.166667, 0.833333, 0.333333, 'M'],
  [0.916667, 0.166667, 1, 0.222222, 'V'],
  [0.916667, 0.166667, 1, 0.333333, 'M'],
  [0, 0.444444, 0.083333, 0.5, 'V'],
  [0, 0.333333, 0.25, 0.5, 'V'],
  [0, 0.333333, 0.083333, 0.5, 'M'],
  [0.166667, 0.333333, 0.416667, 0.5, 'V'],
  [0.166667, 0.333333, 0.25, 0.5, 'M'],
  [0.333333, 0.333333, 0.583333, 0.5, 'V'],
  [0.333333, 0.333333, 0.416667, 0.5, 'M'],
  [0.5, 0.333333, 0.75, 0.5, 'V'],
  [0.5, 0.333333, 0.583333, 0.5, 'M'],
  [0.666667, 0.333333, 0.916667, 0.5, 'V'],
  [0.666667, 0.333333, 0.75, 0.5, 'M'],
  [0.833333, 0.333333, 1, 0.444444, 'V'],
  [0.833333, 0.333333, 0.916667, 0.5, 'M'],
] as const;
const SEGS: readonly Seg[] = RAW as readonly Seg[];
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[-0.1678, 0.0141], [-0.1619, 0.0255], [-0.1672, 0.0372], [-0.1597, 0.0477], [-0.1633, 0.06], [-0.1272, 0.0985], [-0.1095, 0.1482], [-0.1, 0.1448], [-0.0967, 0.151], [-0.1026, 0.1538], [-0.0947, 0.1549], [-0.091, 0.162], [-0.0782, 0.1627], [-0.0708, 0.1732], [-0.058, 0.1721], [-0.0492, 0.1814], [0.0062, 0.1689], [0.0625, 0.1767], [0.0705, 0.1667], [0.0833, 0.1667], [0.0874, 0.1598], [0.0953, 0.1591], [0.0946, 0.1505], [0.1026, 0.1538], [0.1056, 0.1465], [0.1134, 0.1447], [0.1308, 0.0906], [0.1661, 0.0461], [0.1614, 0.0341], [0.1679, 0.0231], [0.1617, 0.0118], [0.1667, 0], [0.159, -0.0103], [0.1622, -0.0227], [0.1251, -0.0602], [0.1061, -0.1094], [0.0934, -0.1115], [0.0872, -0.1227], [0.0744, -0.1231], [0.0667, -0.1333], [0.0539, -0.1319], [0.0449, -0.141], [-0.0063, -0.128], [-0.0583, -0.1367], [-0.0666, -0.1268], [-0.0794, -0.1272], [-0.0862, -0.1163], [-0.099, -0.1149], [-0.1042, -0.1032], [-0.1167, -0.1], [-0.1314, -0.0493], [-0.1653, -0.0089], [-0.161, 0.0032]];

export const kresling: ModelDef = cpModel({
  slug: 'kresling',
  title: bi("Башня Креслинг", "Kresling tower"),
  blurb: bi("Полоса из косых треугольников, которая складывается плоско и раскрывается в башню, поворачиваясь вокруг оси.", "A strip of slanted triangles that folds flat and opens into a tower, turning about its axis as it rises."),
  origin: { kind: 'mathematical', note: bi("Узор описала Бирута Креслинг: если закрутить тонкий бумажный цилиндр, он сминается по косым треугольникам, и эти складки можно заранее нанести на плоский лист.", "Biruta Kresling described the pattern: a thin paper cylinder that is twisted buckles into slanted triangles, and these creases can be laid out on a flat sheet beforehand."), sources: ["kresling-2020"] },
  catalog: { category: 'geometric', tags: ["kresling", "engineering", "tower"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.collapse"] },
  paper: { shape: 'rect', ratio: 0.5, sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 50,
  frame: rectFrame(0.5),
  precrease: kreslingPrecrease,
  segs: SEGS,
  collapse: {
    say: bi("Сожмите полосу ярус за ярусом, поворачивая верхнюю часть относительно нижней: горизонтальные горы и короткие косые горы выйдут наружу, длинные долины уйдут внутрь, и каждый ярус ляжет плоско.", "Squeeze the strip storey by storey, turning the upper part against the lower: the horizontal and short slanted mountains stand out, the long valleys sink in, and each storey lies flat."),
    check: bi("Полоса сложилась в плоскую стопку косых треугольников. Если свести её короткие края в кольцо и потянуть вверх, она раскроется башней, поворачиваясь вокруг оси.", "The strip has folded into a flat stack of slanted triangles. Bring its short edges together into a ring and pull up, and it opens into a tower, turning about its axis."),
  },
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.4 }], view: { yaw: 20, pitch: 30 } } as ModelDef['final'],
  silhouette: SILHOUETTE,
});
