// Helpers of the design models (package P10). A designed base is folded the
// way such bases are folded on paper: the main lines are precreased, then
// the sheet is collapsed along the whole crease pattern of the design at
// once. The pattern comes from the design engine (engine/fold/design), the
// same code the living models of modules 14–16 use, so the model and the
// lesson show one and the same pattern.

import { collapse, foldUnfold } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { CreaseSpec, Op, PointRef, Vec2 } from '../../../../engine/fold/types';
import { arrange } from '../../../../engine/fold/design/flatfold';
import type { Crease } from '../../../../engine/fold/design/types';

export const at = (p: Vec2): PointRef => P.paper(p[0], p[1]);

/** One crease of a design pattern as a segment of a collapse. */
export const seg = (a: Vec2, b: Vec2, assign?: 'M' | 'V'): CreaseSpec => ({ line: L.through(at(a), at(b)), from: at(a), to: at(b), ...(assign ? { assign } : {}) });

/** Collapse the sheet along every folded crease of a design pattern. */
export function collapseDesign(creases: Crease[], fixed?: Vec2): Op {
  const folded = creases.filter((c) => c.assign !== 'F' && c.assign !== 'B');
  return collapse({ creases: folded.map((c) => seg(c.a, c.b, c.assign === 'M' || c.assign === 'V' ? c.assign : undefined)), ...(fixed ? { fixed: at(fixed) } : {}) });
}

/** A precrease through two points of the sheet. */
export const pre = (a: Vec2, b: Vec2, moving: Vec2, as: 'valley' | 'mountain' = 'valley'): Op => foldUnfold({ line: L.through(at(a), at(b)), moving: at(moving), as });

/** The eight images of a point under the symmetries of the square. */
export function square8(p: Vec2): Vec2[] {
  const [x, y] = p;
  return [[x, y], [1 - x, y], [x, 1 - y], [1 - x, 1 - y], [y, x], [1 - y, x], [y, 1 - x], [1 - y, 1 - x]];
}

/** The four images of a segment under the mirror symmetries of the square (both midlines). */
export function mirror4(a: Vec2, b: Vec2): [Vec2, Vec2][] {
  const fx = (p: Vec2): Vec2 => [1 - p[0], p[1]];
  const fy = (p: Vec2): Vec2 => [p[0], 1 - p[1]];
  return [[a, b], [fx(a), fx(b)], [fy(a), fy(b)], [fx(fy(a)), fx(fy(b))]];
}

/** Removes duplicate segments (either direction). */
export function uniq(segs: [Vec2, Vec2][]): [Vec2, Vec2][] {
  const key = (p: Vec2) => `${p[0].toFixed(9)},${p[1].toFixed(9)}`;
  const seen = new Set<string>();
  return segs.filter(([a, b]) => {
    const k = [key(a), key(b)].sort().join('|');
    if (seen.has(k) || key(a) === key(b)) return false;
    seen.add(k);
    return true;
  });
}

const SQ: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** The creases split at every crossing, in a fixed order (the order of `assigned`). */
export function pieces(creases: Crease[], sheet: Vec2[] = SQ): Crease[] {
  const arr = arrange({ boundary: sheet, creases });
  return arr.edges.filter((e) => e.assign !== 'B').map((e) => ({ a: arr.vertices[e.a], b: arr.vertices[e.b], assign: e.assign }));
}

/**
 * The pieces with mountain and valley assignments, one letter per piece in
 * the order of `pieces` ('M' or 'V', seen from the white side the sheet
 * starts with). The design models test that the code fits the pattern.
 */
export function assigned(creases: Crease[], code: string, sheet: Vec2[] = SQ): Crease[] {
  const ps = pieces(creases, sheet);
  if (ps.length !== code.length) throw new Error(`assigned: ${ps.length} pieces, ${code.length} letters`);
  return ps.map((p, i) => ({ ...p, assign: code[i] === 'M' ? 'M' : 'V' }));
}
