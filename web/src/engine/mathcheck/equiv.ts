// Equality of two expressions decided by evaluation: both are computed at 32
// points drawn from the declared domain (some of them close to the special
// points), points where the reference is undefined are dropped, and the
// answer must agree with the reference at every remaining point. A
// computer algebra system is not asked: Algebrite, for one, declares
// log(x^2) = 2·log(x) an identity, which is false for every x < 0, and here
// the learner's 2·log(x) is undefined at the negative points where the
// reference log(x^2) has a value, so the answer fails.

import type { Node } from './expr';
import { evaluate, type Env } from './evaluate';
import type { Domain, VarDomain } from './spec';
import { rngFrom, type Rng } from './rng';

export const POINTS = 32;
/** At least this many of the points must lie in the domain of the reference. */
export const MIN_VALID = 16;

export interface Divergence {
  at: Env;
  yours: number;
  right: number;
}

export type EquivResult = { equal: true; points: number } | { equal: false; point: Divergence } | { error: string };

/** Values agree: relative error 1e-9, absolute 1e-9 near zero. */
export function close(a: number, b: number, rel = 1e-9): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));
}

function drawOne(d: VarDomain, r: Rng, nearMode: boolean): number {
  const min = d.min ?? -5;
  const max = d.max ?? 5;
  if (d.int) {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return lo + Math.floor(r() * (hi - lo + 1));
  }
  if (nearMode) {
    const centers = d.near?.length ? d.near : [0, 1, -1];
    const c = centers[Math.floor(r() * centers.length)];
    const off = [1e-3, 1e-2, 0.05, 0.2][Math.floor(r() * 4)] * (r() < 0.5 ? -1 : 1);
    return c + off;
  }
  return min + r() * (max - min);
}

function inDomain(d: VarDomain, v: number): boolean {
  if (v < (d.min ?? -5) || v > (d.max ?? 5)) return false;
  return !(d.exclude ?? []).some((x) => Math.abs(x - v) < 1e-12);
}

/**
 * The points of a check: deterministic for a seed, so the same answer always
 * gets the same verdict and the message names the same point.
 */
export function samplePoints(vars: string[], domain: Domain, seed: string, count = 200): Env[] {
  const r = rngFrom(seed);
  const out: Env[] = [];
  for (let k = 0; k < count; k++) {
    // A quarter of the points lie close to the special points.
    const nearMode = k % 4 === 3;
    const env: Env = {};
    let ok = true;
    for (const v of vars) {
      const d = domain[v] ?? {};
      const x = drawOne(d, r, nearMode && !d.int);
      if (!inDomain(d, x)) { ok = false; break; }
      env[v] = x;
    }
    if (ok) out.push(env);
  }
  return out;
}

/** Points to name in a message: small integers and halves first, they are easy to check by hand. */
function friendlyPoints(vars: string[], domain: Domain): Env[] {
  const cands = [1, 2, 3, -1, -2, 0.5, 4, 5, -3, 0, 1.5, -0.5, 10];
  const out: Env[] = [];
  for (const c of cands) {
    for (const shift of [0, 1, 2]) {
      const env: Env = {};
      let ok = true;
      vars.forEach((v, i) => {
        const d = domain[v] ?? {};
        const x = cands[(cands.indexOf(c) + i * (shift + 1)) % cands.length];
        if (!inDomain(d, x) || (d.int && !Number.isInteger(x))) ok = false;
        env[v] = x;
      });
      if (ok) out.push(env);
    }
  }
  return out;
}

function safe(n: Node, env: Env): number {
  try {
    return evaluate(n, env);
  } catch {
    return NaN;
  }
}

/** Compare `ans` with `ref` on the domain. */
export function equivalent(ans: Node, ref: Node, vars: string[], domain: Domain, seed = 'mathcheck', rel = 1e-9): EquivResult {
  const pts = samplePoints(vars, domain, seed);
  let valid = 0;
  for (const env of pts) {
    const right = safe(ref, env);
    if (!Number.isFinite(right)) continue;
    valid++;
    const yours = safe(ans, env);
    if (!close(yours, right, rel)) {
      // Name a friendlier point if one also shows the difference.
      for (const f of friendlyPoints(vars, domain)) {
        const r2 = safe(ref, f);
        const y2 = safe(ans, f);
        if (Number.isFinite(r2) && !close(y2, r2, rel)) return { equal: false, point: { at: f, yours: y2, right: r2 } };
      }
      return { equal: false, point: { at: env, yours, right } };
    }
    if (valid >= POINTS) return { equal: true, points: valid };
  }
  if (valid < MIN_VALID) return { error: `the reference is defined at only ${valid} of the drawn points; widen the domain` };
  return { equal: true, points: valid };
}
