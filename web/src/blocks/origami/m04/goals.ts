// The goal states of the virtual folding tasks of module 4 (fold.task and
// fold.predict, FOLD-ENGINE.md §8.1). A goal is written as the op list that
// reaches it from the flat sheet; the engine compares the learner's state with
// the result, so any sequence that reaches the same paper state is accepted.
// Fold lines are built from landmarks with the Huzita–Justin operations; the
// pentagon rays use exact angles because the lesson shows how to fold them from
// the golden ratio and the task starts with them precreased.

import { O1, O2, O5 } from '../../../engine/fold/axioms';
import { cut, foldUnfold, valley } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);

/** The vertical centre crease of the square. */
const centreV = L.through(P.mid('bottom'), P.mid('top'));

/**
 * Hexagon, first step: lay the lower left corner on the vertical centre crease
 * with the fold passing through the lower right corner. The fold line meets the
 * bottom edge at 30°, so the line from the lower right corner to the point
 * where the corner landed makes 60° with the bottom edge.
 */
export const SIXTY_DEGREES = [
  foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' }),
  // pick 1: the corner lands on the centre crease inside the sheet, at (0.5, 0.866).
  valley({ line: O5(P.corner('bl'), centreV, P.corner('br'), 1), moving: P.corner('bl') }),
];

/*
 * Pentagon by fold and cut. The square is folded in half, top edge to bottom
 * edge; the middle of the fold is the centre of the sheet. Four rays from the
 * centre divide the half-plane under the fold into five angles of 36°. Ray 36
 * and ray 144 end on the right and left edges, rays 72 and 108 on the bottom
 * edge (edges run counter-clockwise: `right` from the lower right corner up,
 * `bottom` from the lower left corner to the right, `left` from the upper left
 * corner down).
 */
const ray36 = O1(P.center(), P.on(L.edge('right'), 0.5 - 0.5 * tan(36)));
const ray72 = O1(P.center(), P.on(L.edge('bottom'), 0.5 + 0.5 / tan(72)));
const ray108 = O1(P.center(), P.on(L.edge('bottom'), 0.5 - 0.5 / tan(72)));
const ray144 = O1(P.center(), P.on(L.edge('left'), 0.5 + 0.5 * tan(36)));

/**
 * A paper point inside the first 36° sector (on the right edge, 0.1 under the
 * fold). It moves with the rolled stack and never lands on the next ray.
 */
const inFirst = P.on(L.edge('right'), 0.4);

/** The start of the pentagon task: the square folded in half with the four rays precreased. */
export const PENTAGON_START = [
  valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') }),
  foldUnfold({ line: ray36, moving: inFirst, layers: 'all', as: 'valley' }),
  foldUnfold({ line: ray72, moving: P.corner('br'), layers: 'all', as: 'valley' }),
  foldUnfold({ line: ray108, moving: P.corner('bl'), layers: 'all', as: 'valley' }),
  foldUnfold({ line: ray144, moving: P.mid('left'), layers: 'all', as: 'valley' }),
];

/** The goal: the half-square rolled along the four rays into one wedge of 36° at the left fold edge. */
export const PENTAGON_WEDGE = [
  ...PENTAGON_START,
  valley({ line: ray36, moving: inFirst, layers: 'all' }),
  valley({ line: ray72, moving: inFirst, layers: 'all' }),
  valley({ line: ray108, moving: inFirst, layers: 'all' }),
  valley({ line: ray144, moving: inFirst, layers: 'all' }),
];

/** A point on the left fold edge (from the centre towards the middle of the left edge) at distance r from the centre. */
const onFold = (r: number) => P.on(L.through(P.center(), P.mid('left')), r / 0.5);
/** A point on ray 144 at distance r from the centre; the ray reaches the left edge at distance 0.5 / cos 36°. */
const onRay144 = (r: number) => P.on(L.through(P.center(), P.on(L.edge('left'), 0.5 + 0.5 * tan(36))), r / (0.5 / Math.cos((36 * Math.PI) / 180)));

/**
 * Three cuts of the 36° wedge, all starting on the fold edge. Unfolded, the
 * cut square to the fold edge gives a regular pentagon (the middle of a side
 * lies on the fold edge and a corner on ray 144), the cut that crosses both
 * sides of the wedge at the same distance gives a regular decagon, and the
 * slanted cut from far out on the fold edge to near the centre on ray 144
 * gives a five-pointed star. Each cut runs across the wedge from one of its
 * sides to the other; the piece at the apex (the centre of the sheet) is kept.
 */
export const PENTAGON_CUTS = {
  pentagon: cut({ line: O1(onFold(0.4), onRay144(0.4 / Math.cos((36 * Math.PI) / 180))), keep: P.center() }),
  decagon: cut({ line: O1(onFold(0.4), onRay144(0.4)), keep: P.center() }),
  star: cut({ line: O1(onFold(0.45), onRay144(0.17)), keep: P.center() }),
};
