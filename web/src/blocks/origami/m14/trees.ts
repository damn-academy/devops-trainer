// Trees and placements of module 14 written out in full, so that tasks and
// exams do not depend on the leaf ids of the engine's presets. The scales
// quoted in the tasks were computed for these trees: the optimum of H is
// about 0.348, of LIZARD about 0.267 (all edges 1), of STAR8 sin 15° ≈ 0.259.

import { bi } from '../../../core/i18n';
import type { LeafPlacement, Tree } from '../../../engine/fold/design/types';

/** Four flaps of length 1 from one point: the tree of the preliminary and bird bases. */
export const STAR4: Tree = {
  nodes: [
    { id: 'c', at: [0.5, 0.5] },
    { id: 'n', at: [0.5, 0.9], label: bi('северный клапан', 'north flap') },
    { id: 'e', at: [0.9, 0.5], label: bi('восточный клапан', 'east flap') },
    { id: 's', at: [0.5, 0.1], label: bi('южный клапан', 'south flap') },
    { id: 'w', at: [0.1, 0.5], label: bi('западный клапан', 'west flap') },
  ],
  edges: [
    { a: 'c', b: 'n', len: 1 },
    { a: 'c', b: 'e', len: 1 },
    { a: 'c', b: 's', len: 1 },
    { a: 'c', b: 'w', len: 1 },
  ],
};

/** Five flaps of length 1 from one point. */
export const STAR5: Tree = {
  nodes: [
    { id: 'c', at: [0.5, 0.5] },
    { id: 'p1', at: [0.5, 0.9], label: bi('клапан 1', 'flap 1') },
    { id: 'p2', at: [0.88, 0.62], label: bi('клапан 2', 'flap 2') },
    { id: 'p3', at: [0.74, 0.18], label: bi('клапан 3', 'flap 3') },
    { id: 'p4', at: [0.26, 0.18], label: bi('клапан 4', 'flap 4') },
    { id: 'p5', at: [0.12, 0.62], label: bi('клапан 5', 'flap 5') },
  ],
  edges: ['p1', 'p2', 'p3', 'p4', 'p5'].map((b) => ({ a: 'c', b, len: 1 })),
};

/** Two pairs of flaps of length 1 joined by a body of length 1: an animal with front and hind legs only. */
export const H: Tree = {
  nodes: [
    { id: 'n1', at: [0.35, 0.5] },
    { id: 'n2', at: [0.65, 0.5] },
    { id: 'a', at: [0.15, 0.8], label: bi('левая передняя нога', 'left front leg') },
    { id: 'b', at: [0.15, 0.2], label: bi('правая передняя нога', 'right front leg') },
    { id: 'c', at: [0.85, 0.8], label: bi('левая задняя нога', 'left hind leg') },
    { id: 'd', at: [0.85, 0.2], label: bi('правая задняя нога', 'right hind leg') },
  ],
  edges: [
    { a: 'n1', b: 'a', len: 1 },
    { a: 'n1', b: 'b', len: 1 },
    { a: 'n1', b: 'n2', len: 1 },
    { a: 'n2', b: 'c', len: 1 },
    { a: 'n2', b: 'd', len: 1 },
  ],
};

/** The lizard of the module's practice: head and front legs at one branching, hind legs and tail at the other, body 1 between them. */
export const LIZARD: Tree = {
  nodes: [
    { id: 'n1', at: [0.4, 0.5] },
    { id: 'n2', at: [0.62, 0.5] },
    { id: 'head', at: [0.12, 0.5], label: bi('голова', 'head') },
    { id: 'fl', at: [0.32, 0.85], label: bi('левая передняя нога', 'left front leg') },
    { id: 'fr', at: [0.32, 0.15], label: bi('правая передняя нога', 'right front leg') },
    { id: 'hl', at: [0.7, 0.85], label: bi('левая задняя нога', 'left hind leg') },
    { id: 'hr', at: [0.7, 0.15], label: bi('правая задняя нога', 'right hind leg') },
    { id: 'tail', at: [0.92, 0.5], label: bi('хвост', 'tail') },
  ],
  edges: [
    { a: 'n1', b: 'head', len: 1 },
    { a: 'n1', b: 'fl', len: 1 },
    { a: 'n1', b: 'fr', len: 1 },
    { a: 'n1', b: 'n2', len: 1 },
    { a: 'n2', b: 'hl', len: 1 },
    { a: 'n2', b: 'hr', len: 1 },
    { a: 'n2', b: 'tail', len: 1 },
  ],
};

/** The star4 preset (leaves r1–r4) on the four corners: scale 0.5 (neighbouring corners are 1 apart, path 2). The widget builds the tree from the preset, so the keys are the preset's leaf ids. */
export const STAR4_CORNERS: LeafPlacement = { r1: [0, 0], r2: [1, 0], r3: [1, 1], r4: [0, 1] };

/** STAR5 on the corners and the centre: scale 0.35 (centre to corner √2/2 over path 2). */
export const STAR5_CENTRE: LeafPlacement = { p1: [0, 1], p2: [1, 1], p3: [1, 0], p4: [0, 0], p5: [0.5, 0.5] };

/** H on the corners, front legs on the bottom: scale 0.33 (a front and a hind leg 1 apart, path 3). */
export const H_CORNERS: LeafPlacement = { a: [0, 0], b: [1, 0], c: [0, 1], d: [1, 1] };

/** STAR5 with flap 5 pushed against flap 4: only the pair p4–p5 overlaps. */
export const STAR5_CROWDED: LeafPlacement = { p1: [0, 1], p2: [1, 1], p3: [1, 0], p4: [0, 0], p5: [0.2, 0.15] };

/** H with the left hind leg pushed against the left front leg: only the pair a–c overlaps. */
export const H_CROWDED: LeafPlacement = { a: [0, 0], b: [1, 0], c: [0.18, 0.3], d: [1, 1] };

/** Eight flaps of length 1 from one point: the base of the module's second practice. Optimum scale sin 15° ≈ 0.259. */
export const STAR8: Tree = {
  nodes: [
    { id: 'c', at: [0.5, 0.5] },
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `r${i + 1}`,
      at: [0.5 + 0.4 * Math.cos((i * Math.PI) / 4), 0.5 + 0.4 * Math.sin((i * Math.PI) / 4)] as [number, number],
      label: bi(`луч ${i + 1}`, `ray ${i + 1}`),
    })),
  ],
  edges: Array.from({ length: 8 }, (_, i) => ({ a: 'c', b: `r${i + 1}`, len: 1 })),
};

// ── Trees of the module exam (not shown in the lessons) ──

/** Three flaps of length 1 and a tail of length 2 from one point. Optimum scale ≈ 0.348. */
export const EX_TAIL: Tree = {
  nodes: [
    { id: 'c', at: [0.45, 0.5] },
    { id: 'n', at: [0.45, 0.85], label: bi('голова', 'head') },
    { id: 'e', at: [0.2, 0.75], label: bi('левое крыло', 'left wing') },
    { id: 's', at: [0.2, 0.25], label: bi('правое крыло', 'right wing') },
    { id: 'w', at: [0.95, 0.5], label: bi('длинный хвост', 'long tail') },
  ],
  edges: [
    { a: 'c', b: 'n', len: 1 },
    { a: 'c', b: 'e', len: 1 },
    { a: 'c', b: 's', len: 1 },
    { a: 'c', b: 'w', len: 2 },
  ],
};

/** Four legs of length 1 and a long body of length 2. Optimum scale ≈ 0.264. */
export const EX_LONG: Tree = {
  nodes: [
    { id: 'n1', at: [0.3, 0.5] },
    { id: 'n2', at: [0.7, 0.5] },
    { id: 'a', at: [0.12, 0.8], label: bi('левая передняя нога', 'left front leg') },
    { id: 'b', at: [0.12, 0.2], label: bi('правая передняя нога', 'right front leg') },
    { id: 'c', at: [0.88, 0.8], label: bi('левая задняя нога', 'left hind leg') },
    { id: 'd', at: [0.88, 0.2], label: bi('правая задняя нога', 'right hind leg') },
  ],
  edges: [
    { a: 'n1', b: 'a', len: 1 },
    { a: 'n1', b: 'b', len: 1 },
    { a: 'n1', b: 'n2', len: 2 },
    { a: 'n2', b: 'c', len: 1 },
    { a: 'n2', b: 'd', len: 1 },
  ],
};

/** EX_LONG with its legs in the corners, front legs at the bottom: scale 0.25 (a front and a hind leg 1 apart, path 4). */
export const EX_LONG_CORNERS: LeafPlacement = { a: [0, 0], b: [1, 0], c: [0, 1], d: [1, 1] };
