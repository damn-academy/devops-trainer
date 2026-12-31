// Model «Складка Миуры» (Miura fold), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/16: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 2, 4, 3, 'M'],
  [4, 3, 8, 2, 'M'],
  [8, 2, 12, 3, 'M'],
  [12, 3, 16, 2, 'M'],
  [0, 4, 4, 5, 'V'],
  [4, 5, 8, 4, 'V'],
  [8, 4, 12, 5, 'V'],
  [12, 5, 16, 4, 'V'],
  [0, 6, 4, 7, 'M'],
  [4, 7, 8, 6, 'M'],
  [8, 6, 12, 7, 'M'],
  [12, 7, 16, 6, 'M'],
  [0, 8, 4, 9, 'V'],
  [4, 9, 8, 8, 'V'],
  [8, 8, 12, 9, 'V'],
  [12, 9, 16, 8, 'V'],
  [0, 10, 4, 11, 'M'],
  [4, 11, 8, 10, 'M'],
  [8, 10, 12, 11, 'M'],
  [12, 11, 16, 10, 'M'],
  [0, 12, 4, 13, 'V'],
  [4, 13, 8, 12, 'V'],
  [8, 12, 12, 13, 'V'],
  [12, 13, 16, 12, 'V'],
  [0, 14, 4, 15, 'M'],
  [4, 15, 8, 14, 'M'],
  [8, 14, 12, 15, 'M'],
  [12, 15, 16, 14, 'M'],
  [4, 0, 4, 3, 'V'],
  [4, 3, 4, 5, 'M'],
  [4, 5, 4, 7, 'V'],
  [4, 7, 4, 9, 'M'],
  [4, 9, 4, 11, 'V'],
  [4, 11, 4, 13, 'M'],
  [4, 13, 4, 15, 'V'],
  [4, 15, 4, 16, 'M'],
  [8, 0, 8, 2, 'M'],
  [8, 2, 8, 4, 'V'],
  [8, 4, 8, 6, 'M'],
  [8, 6, 8, 8, 'V'],
  [8, 8, 8, 10, 'M'],
  [8, 10, 8, 12, 'V'],
  [8, 12, 8, 14, 'M'],
  [8, 14, 8, 16, 'V'],
  [12, 0, 12, 3, 'V'],
  [12, 3, 12, 5, 'M'],
  [12, 5, 12, 7, 'V'],
  [12, 7, 12, 9, 'M'],
  [12, 9, 12, 11, 'V'],
  [12, 11, 12, 13, 'M'],
  [12, 13, 12, 15, 'V'],
  [12, 15, 12, 16, 'M'],
] as const;
const SEGS: readonly Seg[] = grid(16, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0.125], [0.4265, 0.2316], [0.4559, 0.1765], [0.4265, 0.1608], [0.4265, 0.1066], [0.25, 0.0625], [0.25, 0], [0, 0]];

export const miuraOri: ModelDef = cpModel({
  slug: 'miura-ori',
  title: bi("Складка Миуры", "Miura fold"),
  blurb: bi("Лист, размеченный на параллелограммы, складывается и раскрывается одним движением, если потянуть за два угла.", "A sheet marked out in parallelograms folds and opens in one motion when you pull two corners."),
  origin: { kind: 'mathematical', note: bi("Узор назван по имени японского астрофизика Корё Миуры, который его описал. Японский аппарат Space Flyer Unit, который работал на орбите с марта 1995 по январь 1996 года, раскрыл в космосе панель, сложенную по этому узору.", "The pattern is named after the Japanese astrophysicist Koryo Miura, who described it. The Japanese Space Flyer Unit, in orbit from March 1995 to January 1996, deployed a panel folded in this pattern."), sources: ["miura-fold", "jaxa-sfu"] },
  catalog: { category: 'tessellations', tags: ["miura", "deployable", "engineering"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.miura-ori"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 40,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 4, 'vertical'),
  segs: SEGS,
  final: { shaping: [{ kind: 'sim', creases: 'all', percent: 0.4 }], view: { yaw: 30, pitch: 30 } },
  edges: { say: bi("Наметьте поперёк листа семь сгибов-зигзагов: каждый пересекает три вертикальные линии сгиба, поднимаясь и опускаясь на половину полосы. Зигзаги намечайте через один горой и долиной.", "Fold and unfold seven zigzags across the sheet: each crosses the three vertical creases, rising and falling by half a strip. Fold every other zigzag as a mountain and the rest as valleys."), check: bi("Лист покрыт рядами одинаковых параллелограммов, а зигзаги в соседних рядах повторяют друг друга.", "The sheet is covered with rows of equal parallelograms, and the zigzags of neighbouring rows repeat each other.") },
  collapse: {
    say: bi("Сожмите лист сразу в двух направлениях: зигзаги сложатся гармошкой, а вертикальные сгибы на каждом зигзаге сами сменят направление. Если тянуть за противоположные углы, лист раскроется так же одним движением.", "Squeeze the sheet in both directions at once: the zigzags fold like an accordion, and the vertical creases change direction at every zigzag on their own. Pulled by opposite corners, the sheet opens in the same single motion."),
    check: bi("Лист сложился в маленькую стопку параллелограммов, и если потянуть за два противоположных угла, он раскрывается целиком.", "The sheet has folded into a small stack of parallelograms, and pulling two opposite corners opens it fully."),
    mistakes: (book) => [plainPleat(book, [0.25, 0, 0.25, 1, 'V'], [0.5, 0, 0.5, 1, 'M'], bi('Здесь сложены только вертикальные сгибы, и лист стал обычной гармошкой. Узор Миуры держится на зигзагах: они заставляют вертикальные сгибы менять направление и связывают оба сжатия в одно движение.', 'Here only the vertical creases are folded, and the sheet has become ordinary accordion pleats. The Miura pattern rests on the zigzags: they make the vertical creases change direction and tie both squeezes into one motion.'))],
  },
  silhouette: SILHOUETTE,
});
