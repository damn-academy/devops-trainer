// The typed boundary of the Flat-Folder port (Jason S. Ku, MIT; see
// ./LICENSE.txt). Flat-Folder computes the valid layer orders of a flat
// crease pattern: it overlays the folded faces into cells, writes the
// taco-taco, taco-tortilla, tortilla-tortilla and transitivity constraints of
// every overlapping face pair, and solves them by propagation and search.
// The engine adds one thing: a preference for each pair, tried first, so the
// solution it returns is the one closest to the previous step's layers.

import type { Assign, Vec2 } from '../types';
import { CON } from './constraints';
import { X } from './conversion';
import { M } from './math';
import { SOLVER } from './solver';

let built = false;
function ensureBuilt(): void {
  if (!built) {
    CON.build();
    built = true;
  }
}

export interface CPGraph {
  V: Vec2[];
  EV: [number, number][];
  /** Input line indices on every edge. */
  EL: number[][];
  FV: number[][];
  EF: number[][];
}

/**
 * The widest distance at which two points of a crease pattern are taken as one vertex.
 * Flat-Folder's adaptive tolerance alone merged vertices about 0.01 apart (P1, item 17).
 */
const MAX_MERGE = 1e-4;

/** The planar crease pattern of a set of segments: vertices, edges, faces. */
/**
 * Flat-Folder drops one outer face (the clockwise boundary of the whole drawing); with several
 * separate pieces (a multi-sheet model) the outer boundary of every other piece stays as a
 * clockwise face, so every clockwise face is dropped.
 */
function innerFaces(V: Vec2[], FV: number[][]): number[][] {
  return FV.filter((F) => {
    let a = 0;
    for (let i = 0; i < F.length; i++) {
      const p = V[F[i]];
      const q = V[F[(i + 1) % F.length]];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a > 0;
  });
}

export function linesToCP(lines: [Vec2, Vec2][]): CPGraph {
  const [V, EV, EL] = X.L_2_V_EV_EL(lines, MAX_MERGE) as [Vec2[], [number, number][], number[][]];
  if (!V.length) throw new Error('the crease pattern could not be built from its segments');
  const [, FV0] = X.V_EV_2_VV_FV(V, EV) as [number[][], number[][]];
  const FV = innerFaces(V, FV0);
  const [EF] = X.EV_FV_2_EF_FE(EV, FV) as [number[][], number[][]];
  return { V, EV, EL, FV, EF };
}

/** Folded vertex positions and face flips (Flat-Folder's frame: face 0 not flipped). */
export function foldVertices(V: Vec2[], FV: number[][], EV: [number, number][], EA: Assign[]): { Vf: Vec2[]; Ff: boolean[] } {
  const [Vf, Ff] = X.V_FV_EV_EA_2_Vf_Ff(V, FV, EV, EA) as [Vec2[], boolean[]];
  return { Vf, Ff };
}

/** Kawasaki deviation per vertex (0 for boundary vertices), Maekawa failures as 1. */
export function kawasaki(V: Vec2[], EV: [number, number][], EA: Assign[]): number[] {
  const [VV] = X.V_EV_2_VV_FV(V, EV) as [number[][], number[][]];
  return X.V_VV_EV_EA_2_VK(V, VV, EV, EA) as number[];
}

export type SolveResult =
  | {
      ok: true;
      /** Overlapping face pairs [f, g] with f < g. */
      pairs: [number, number][];
      /** For each pair: true when f lies higher along the normal of unflipped faces (Flat-Folder's +z). */
      fAbove: boolean[];
    }
  | { ok: false; reason: string; faces: number[] };

/**
 * Solves the layer order. `pref(f, g)` (f < g) returns +1 when f should lie
 * higher along Flat-Folder's +z, -1 when lower, 0 for no preference.
 */
export function solveLayers(
  EV: [number, number][],
  EA: Assign[],
  EF: number[][],
  FV: number[][],
  Vf: Vec2[],
  Ff: boolean[],
  pref?: (f: number, g: number) => number,
  /** Orders known before the solve (the faces the fold leaves where they were), same sign as `pref`. */
  known?: (f: number, g: number) => number,
): SolveResult {
  ensureBuilt();
  const L = EV.map(([a, b]) => [Vf[a], Vf[b]]);
  const [P, SP, SE] = X.L_2_V_EV_EL(L) as [Vec2[], [number, number][], number[][]];
  if (!P.length) return { ok: false, reason: 'the folded state could not be overlaid', faces: [] };
  const [, CP0] = X.V_EV_2_VV_FV(P, SP);
  const CP = innerFaces(P, CP0 as number[][]);
  const [SC] = X.EV_FV_2_EF_FE(SP, CP);
  const [CF, FC] = X.EF_FV_P_SP_SE_CP_SC_2_CF_FC(EF, FV, P, SP, SE, CP, SC);
  const BF = X.EF_SP_SE_CP_CF_2_BF(EF, SP, SE, CP, CF) as string[];
  const BI = new Map<string, number>();
  BF.forEach((k, i) => BI.set(k, i));
  const BT = X.BF_BI_EF_SE_CF_SC_2_BT(BF, BI, EF, SE, CF, SC);
  const CC = X.FC_BF_BI_BT_2_CC(FC, BF, BI, BT);
  // One attempt: with `fixed`, an incremental solve that returns null when it finds no order;
  // `guess` fixes more orders whose constraints are still read.
  const attempt = (fixed?: (f: number, g: number) => number, guess?: (f: number, g: number) => number): SolveResult | null => {
    const BA0 = SOLVER.EF_EA_Ff_BF_BI_2_BA0(EF, EA, Ff, BF, BI);
    const count = { all: 0, reduced: 0 };
    // An incremental solve: pairs with a known order (+1: f higher along +z, -1: lower) are fixed,
    // and only the constraints of the other pairs are read. A known order that contradicts a
    // crease, or a search that finds no order, returns null.
    let seeds: number[] | undefined;
    if (fixed) {
      const free: number[] = [];
      let clash = false;
      BF.forEach((k, bi) => {
        const [f, g] = M.decode(k) as [number, number];
        // A guessed order is fixed too, but its pair stays a seed, so its constraints are checked.
        let p = fixed(f, g);
        if (!p) {
          free.push(bi);
          p = guess ? guess(f, g) : 0;
          if (!p) return;
        }
        const v = p > 0 ? 2 : 1;
        if (BA0[bi] && BA0[bi] !== v) clash = true;
        BA0[bi] = v;
      });
      if (clash) return null;
      seeds = free;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const out: any = SOLVER.initial_assignment(BA0, BF, BT, BI, FC, CF, CC, count, seeds);
    if (seeds && out.length === 3 && Array.isArray(out[1])) return null;
    if (out.length === 3 && Array.isArray(out[1])) {
      const [type, , E] = out as [number, number[], number[]];
      return { ok: false, reason: `the layers cannot be ordered (${CON.names[type]})`, faces: E };
    }
    const BA: number[] = out;
    const GB = SOLVER.get_components(BI, BF, BT, BA, FC, CF, CC, count);
    // Flat-Folder's value 1 for the pair [f, g] (f < g) means f is "over" g, which is lower along +z.
    const prefFF = pref
      ? (bi: number) => {
          const [f, g] = M.decode(BF[bi]) as [number, number];
          const p = pref(f, g);
          return p > 0 ? 2 : p < 0 ? 1 : 0;
        }
      : undefined;
    // A value to try first for pairs without a preference, used only when the search has to guess
    // beyond its budget: the face farther from face 0 over the crease pattern (more creases crossed)
    // lies higher along +z, as when the creases fold one after another from face 0.
    const adj: number[][] = FV.map(() => []);
    EF.forEach((F) => {
      if (F.length === 2) {
        adj[F[0]].push(F[1]);
        adj[F[1]].push(F[0]);
      }
    });
    const dist = FV.map(() => -1);
    const queue = [0];
    dist[0] = 0;
    for (let qi = 0; qi < queue.length; qi++) {
      for (const g of adj[queue[qi]]) {
        if (dist[g] < 0) {
          dist[g] = dist[queue[qi]] + 1;
          queue.push(g);
        }
      }
    }
    const hint = (bi: number): number => {
      const [f, g] = M.decode(BF[bi]) as [number, number];
      return dist[f] === dist[g] ? 0 : dist[f] > dist[g] ? 2 : 1;
    };
    const GA = SOLVER.solve(BI, BF, BT, BA, GB, FC, CF, CC, 1, prefFF, hint);
    if (!Array.isArray(GA) && seeds) return null;
    if (!Array.isArray(GA)) {
      const F = new Set<number>();
      for (const bi of GB[GA]) for (const f of M.decode(BF[bi])) F.add(f);
      return { ok: false, reason: 'no layer order folds this crease pattern flat', faces: [...F] };
    }
    // Read every group's single solution back into the assignment array.
    for (let gi = 1; gi < GB.length; gi++) {
      const orders = M.bit_decode(GA[gi][0], GB[gi].length) as number[];
      GB[gi].forEach((bi: number, j: number) => (BA[bi] = orders[j]));
    }
    const pairs: [number, number][] = [];
    const fAbove: boolean[] = [];
    BF.forEach((k, i) => {
      const [f, g] = M.decode(k) as [number, number];
      pairs.push([f, g]);
      fAbove.push(BA[i] === 2);
    });
    return { ok: true, pairs, fAbove };
  };
  // The incremental solve fixes the orders the fold keeps and the fold's own preferences, and
  // reads only the constraints of the pairs that are not kept. It is used only when it meets every
  // preference: when the preferences conflict, several orders meet the same share of them, and the
  // full solve's search is the one the folds were written for.
  if (known && pref) {
    const r = attempt(known, pref);
    if (r) return r;
  }
  return attempt()!;
}
