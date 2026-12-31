// Colouring rules of modular assemblies (module 8, lesson origami.three-colouring):
// a backtracking solver and the groups of units that must differ. Used by the
// models (a valid default colouring), the live model m08/solids (which faces
// break the rule) and the tests (the minimum number of colours).

import { edges, type Polyhedron } from './geometry';

/**
 * Backtracking colouring of the items 0..n-1 with k colours so that every
 * group in `groups` has pairwise different colours. Returns null if there is
 * none. Small inputs only (at most a few hundred items).
 */
export function colourGroups(n: number, groups: number[][], k: number): number[] | null {
  const of: number[][] = Array.from({ length: n }, () => []);
  groups.forEach((g, gi) => g.forEach((x) => of[x].push(gi)));
  const col = new Array<number>(n).fill(-1);
  // Most-constrained-first order keeps the search short.
  const order = [...Array(n).keys()].sort((a, b) => of[b].length - of[a].length);
  const ok = (x: number, c: number) => of[x].every((gi) => groups[gi].every((y) => y === x || col[y] !== c));
  const go = (i: number): boolean => {
    if (i === order.length) return true;
    const x = order[i];
    for (let c = 0; c < k; c++)
      if (ok(x, c)) {
        col[x] = c;
        if (go(i + 1)) return true;
        col[x] = -1;
      }
    return false;
  };
  return go(0) ? col : null;
}

/** Edge index of every face's edges, in face order (for the Sonobe rule "the units round each face differ"). */
export function faceEdgeGroups(p: Polyhedron): number[][] {
  const es = edges(p);
  const idx = new Map(es.map(([a, b], i) => [`${a}-${b}`, i]));
  return p.faces.map((f) => f.map((a, i) => {
    const b = f[(i + 1) % f.length];
    return idx.get(a < b ? `${a}-${b}` : `${b}-${a}`)!;
  }));
}

/** Pairs of faces that share an edge (for face units: neighbours differ). */
export function faceNeighbourGroups(p: Polyhedron): number[][] {
  const byEdge = new Map<string, number[]>();
  p.faces.forEach((f, fi) => f.forEach((a, i) => {
    const b = f[(i + 1) % f.length];
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    byEdge.set(key, [...(byEdge.get(key) ?? []), fi]);
  }));
  return [...byEdge.values()].filter((g) => g.length === 2);
}

/** Smallest number of colours that satisfies the groups (the chromatic number of that rule). */
export function minColours(n: number, groups: number[][], max = 6): number {
  for (let k = 1; k <= max; k++) if (colourGroups(n, groups, k)) return k;
  return max + 1;
}
