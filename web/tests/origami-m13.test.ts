// Module 13 of the origami course: every construction task is solved by its
// reference, the untouched sheet does not count, other sequences count too.
// The O1–O7 solver below is written independently of the engine's axioms.ts,
// so it also cross-checks the engine once that lands (request R-P9-5).

import { describe, expect, it } from 'vitest';
import { ALTERNATIVES, EXAM_TASKS, LESSON_TASKS, M13_TASKS } from '../src/blocks/origami/m13/tasks';
import type { ConstructStep, ConstructTaskDef } from '../src/blocks/origami/m13/construct-types';
import type { Facts } from '../src/core/types';
import { M13_CONCEPTS, M13_EXAMS, M13_EXPLAINERS, M13_LESSONS, M13_MODULE, M13_QUIZ } from '../src/blocks/origami/m13';

type Pt = [number, number];
interface Ln { n: Pt; c: number } // n·p = c, |n| = 1

const EPS = 1e-9;
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function norm(n: Pt, c: number): Ln {
  const l = Math.hypot(n[0], n[1]);
  let nn: Pt = [n[0] / l, n[1] / l];
  let cc = c / l;
  if (nn[1] < -1e-12 || (Math.abs(nn[1]) <= 1e-12 && nn[0] > 0)) { nn = [-nn[0], -nn[1]]; cc = -cc; }
  return { n: nn, c: cc };
}
const through = (p: Pt, q: Pt): Ln => norm([-(q[1] - p[1]), q[0] - p[0]], -(q[1] - p[1]) * p[0] + (q[0] - p[0]) * p[1]);
/** Direction of the line in [0, π). */
function dirAngle(l: Ln): number {
  // direction d = (n.y, -n.x)
  let a = Math.atan2(-l.n[0], l.n[1]);
  if (a < 0) a += Math.PI;
  if (a >= Math.PI - 1e-12) a -= Math.PI;
  return a;
}
function sameLine(a: Ln, b: Ln, eps = EPS) {
  return (Math.abs(a.n[0] - b.n[0]) < eps && Math.abs(a.n[1] - b.n[1]) < eps && Math.abs(a.c - b.c) < eps) ||
    (Math.abs(a.n[0] + b.n[0]) < eps && Math.abs(a.n[1] + b.n[1]) < eps && Math.abs(a.c + b.c) < eps);
}
function meet(a: Ln, b: Ln): Pt | null {
  const det = a.n[0] * b.n[1] - a.n[1] * b.n[0];
  if (Math.abs(det) < 1e-12) return null;
  return [(a.c * b.n[1] - a.n[1] * b.c) / det, (a.n[0] * b.c - a.c * b.n[0]) / det];
}
function reflect(p: Pt, l: Ln): Pt {
  const d = dot(l.n, p) - l.c;
  return [p[0] - 2 * d * l.n[0], p[1] - 2 * d * l.n[1]];
}
const bisector = (p: Pt, q: Pt): Ln => { const m = mul(add(p, q), 0.5); const n = sub(q, p); return norm(n, dot(n, m)); };
const perpThrough = (p: Pt, l: Ln): Ln => { const d: Pt = [l.n[1], -l.n[0]]; return norm(d, dot(d, p)); };

function realRootsCubic(a: number, b: number, c: number, d: number): number[] {
  const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  if (scale === 0) return [];
  [a, b, c, d] = [a / scale, b / scale, c / scale, d / scale];
  let roots: number[] = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) { if (Math.abs(c) < 1e-12) return []; roots = [-d / c]; }
    else { const D = c * c - 4 * b * d; if (D < -1e-12) return []; const s = Math.sqrt(Math.max(0, D)); roots = [(-c + s) / (2 * b), (-c - s) / (2 * b)]; }
  } else {
    const B = b / a, C = c / a, Dd = d / a;
    const p = C - B * B / 3, q = 2 * B * B * B / 27 - B * C / 3 + Dd;
    const disc = q * q / 4 + p * p * p / 27;
    if (disc > 1e-14) { const s = Math.sqrt(disc); roots = [Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s) - B / 3]; }
    else if (Math.abs(p) < 1e-14) roots = [-B / 3];
    else { const r = 2 * Math.sqrt(-p / 3); const phi = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * r)))) / 3; roots = [0, 1, 2].map((k) => r * Math.cos(phi - (2 * Math.PI * k) / 3) - B / 3); }
  }
  // Newton polish on the original polynomial
  const f = (t: number) => ((a * t + b) * t + c) * t + d, fp = (t: number) => (3 * a * t + 2 * b) * t + c;
  roots = roots.map((t) => { for (let i = 0; i < 30; i++) { const g = fp(t); if (Math.abs(g) < 1e-15) break; const nt = t - f(t) / g; if (Math.abs(nt - t) < 1e-16) { t = nt; break; } t = nt; } return t; });
  const out: number[] = [];
  for (const r of roots) if (!out.some((x) => Math.abs(x - r) < 1e-9)) out.push(r);
  return out;
}

type Op = 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6' | 'O7';
type Arg = Pt | Ln;
const isPt = (x: Arg): x is Pt => Array.isArray(x);

function solve(op: Op, args: Arg[]): Ln[] {
  const P = (i: number) => { const a = args[i]; if (!isPt(a)) throw new Error(`${op}: argument ${i + 1} must be a point`); return a; };
  const L = (i: number) => { const a = args[i]; if (isPt(a)) throw new Error(`${op}: argument ${i + 1} must be a line`); return a; };
  switch (op) {
    case 'O1': { const p = P(0), q = P(1); return dist(p, q) < EPS ? [] : [through(p, q)]; }
    case 'O2': { const p = P(0), q = P(1); return dist(p, q) < EPS ? [] : [bisector(p, q)]; }
    case 'O3': {
      const a = L(0), b = L(1);
      const x = meet(a, b);
      if (!x) { if (sameLine(a, b)) return []; const s = dot(a.n, b.n) > 0 ? 1 : -1; return [norm(a.n, (a.c + s * b.c) / 2)]; }
      return [norm(add(a.n, b.n), a.c + b.c), norm(sub(a.n, b.n), a.c - b.c)].filter((l) => Math.hypot(l.n[0], l.n[1]) > 0.5);
    }
    case 'O4': return [perpThrough(P(0), L(1))];
    case 'O5': {
      const p = P(0), l = L(1), q = P(2);
      const r = dist(p, q);
      const foot = sub(q, mul(l.n, dot(l.n, q) - l.c));
      const h = dist(q, foot);
      if (h > r + 1e-12) return [];
      const s = Math.sqrt(Math.max(0, r * r - h * h));
      const d: Pt = [l.n[1], -l.n[0]];
      const imgs = s < 1e-12 ? [foot] : [add(foot, mul(d, s)), sub(foot, mul(d, s))];
      return imgs.filter((x) => dist(x, p) > EPS).map((x) => bisector(p, x));
    }
    case 'O6': {
      const p1 = P(0), l1 = L(1), p2 = P(2), l2 = L(3);
      const d1: Pt = [l1.n[1], -l1.n[0]];
      const base = sub(p1, mul(l1.n, dot(l1.n, p1) - l1.c)); // foot of p1 on l1
      const h = (t: number) => {
        const img = add(base, mul(d1, t));
        const v = sub(img, p1);
        const m = mul(add(p1, img), 0.5);
        return (dot(l2.n, p2) - l2.c) * dot(v, v) - 2 * dot(sub(p2, m), v) * dot(l2.n, v);
      };
      // h is a cubic in t: fit from 4 samples (exact for a cubic)
      const ts = [-1, 0, 1, 2], hs = ts.map(h);
      // h is exactly a cubic: solve the Vandermonde system for its coefficients
      const A = ts.map((t) => [t * t * t, t * t, t, 1]);
      const coef = gauss(A, hs);
      const roots = realRootsCubic(coef[0], coef[1], coef[2], coef[3]);
      const out: Ln[] = [];
      for (const t0 of roots) {
        // polish on h directly
        let t = t0;
        for (let i = 0; i < 40; i++) { const e = 1e-7 * Math.max(1, Math.abs(t)); const g = (h(t + e) - h(t - e)) / (2 * e); if (Math.abs(g) < 1e-14) break; const nt = t - h(t) / g; if (Math.abs(nt - t) < 1e-15) { t = nt; break; } t = nt; }
        const img = add(base, mul(d1, t));
        if (dist(img, p1) < 1e-9) continue;
        out.push(bisector(p1, img));
      }
      return out;
    }
    case 'O7': {
      const p = P(0), l1 = L(1), l2 = L(2);
      const d2: Pt = [l2.n[1], -l2.n[0]];
      const den = dot(l1.n, d2);
      if (Math.abs(den) < 1e-12) return [];
      const s = (l1.c - dot(l1.n, p)) / den;
      if (Math.abs(s) < EPS) return [];
      const img = add(p, mul(d2, s));
      return [bisector(p, img)];
    }
  }
}

function gauss(A: number[][], b: number[]): number[] {
  const n = b.length; const M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let piv = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k;
    [M[i], M[piv]] = [M[piv], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}

// ── Sheet and named references ──────────────────────────────────────────

interface Sheet { w: number; corners: Record<string, Pt>; edges: Record<string, Ln>; centre: Pt; poly: Pt[] }
function sheetOf(w = 1): Sheet {
  const bl: Pt = [0, 0], br: Pt = [w, 0], tr: Pt = [w, 1], tl: Pt = [0, 1];
  return { w, corners: { bl, br, tl, tr }, edges: { bottom: through(bl, br), top: through(tl, tr), left: through(bl, tl), right: through(br, tr) }, centre: [w / 2, 0.5], poly: [bl, br, tr, tl] };
}
function crossesInterior(l: Ln, s: Sheet): boolean {
  const sides = s.poly.map((p) => dot(l.n, p) - l.c);
  return sides.some((v) => v > 1e-9) && sides.some((v) => v < -1e-9);
}
const onSheet = (p: Pt, s: Sheet) => p[0] > -1e-9 && p[0] < s.w + 1e-9 && p[1] > -1e-9 && p[1] < 1 + 1e-9;

/** Solutions in the documented order: crossing the sheet, by direction in [0,π), then by distance from the centre. */
function ordered(sols: Ln[], s: Sheet): Ln[] {
  const uniq: Ln[] = [];
  for (const l of sols) if (crossesInterior(l, s) && !uniq.some((u) => sameLine(u, l, 1e-9))) uniq.push(l);
  return uniq.sort((a, b) => {
    const da = dirAngle(a), db = dirAngle(b);
    if (Math.abs(da - db) > 1e-9) return da - db;
    return Math.abs(dot(a.n, s.centre) - a.c) - Math.abs(dot(b.n, s.centre) - b.c);
  });
}

interface World { sheet: Sheet; points: Record<string, Pt>; lines: Record<string, Ln>; creases: Ln[] }
function world(w: number, given?: { points?: Record<string, Pt>; lines?: Record<string, [Pt, Pt]> }): World {
  const sheet = sheetOf(w);
  const lines: Record<string, Ln> = { ...sheet.edges };
  for (const [k, [a, b]] of Object.entries(given?.lines ?? {})) lines[k] = through(a, b);
  return { sheet, points: { ...sheet.corners, ...(given?.points ?? {}) }, lines, creases: [] };
}
function splitArgs(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  out.push(cur.trim()); return out;
}
function resolve(w: World, name: string): Pt | Ln {
  if (name.startsWith('x(') && name.endsWith(')')) {
    const [a, b] = splitArgs(name.slice(2, -1));
    const la = resolve(w, a), lb = resolve(w, b);
    if (isPt(la) || isPt(lb)) throw new Error(`${name}: x() takes two lines`);
    const p = meet(la, lb);
    if (!p) throw new Error(`${name}: lines are parallel`);
    if (!onSheet(p, w.sheet)) throw new Error(`${name}: the intersection ${p} is off the sheet`);
    return p;
  }
  if (name in w.points) return w.points[name];
  if (name in w.lines) return w.lines[name];
  throw new Error(`unknown reference ${name}`);
}
function applyStep(w: World, st: { op: Op; args: string[]; pick?: number; name?: string }, index: number): Ln {
  const args = st.args.map((a) => resolve(w, a));
  const sols = ordered(solve(st.op, args), w.sheet);
  const k = st.pick ?? 0;
  if (k >= sols.length) throw new Error(`step ${index + 1} ${st.op}(${st.args.join(', ')}): pick ${k} but ${sols.length} solution(s)`);
  const l = sols[k];
  w.lines[`f${index + 1}`] = l;
  if (st.name) w.lines[st.name] = l;
  w.creases.push(l);
  return l;
}
/** Every point the learner can pick: corners, given points and pairwise intersections of all lines on the sheet. */
function allPoints(w: World): Pt[] {
  const ls = Object.values(w.lines);
  const uniq: Ln[] = [];
  for (const l of ls) if (!uniq.some((u) => sameLine(u, l))) uniq.push(l);
  const pts: Pt[] = [...Object.values(w.points)];
  for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) { const p = meet(uniq[i], uniq[j]); if (p && onSheet(p, w.sheet)) pts.push(p); }
  return pts;
}
function goalPresent(w: World, goal: { kind: string; at?: Pt | Pt[]; through?: [Pt, Pt] }, eps = 1e-9): boolean {
  if (goal.kind === 'line') { const g = through(goal.through![0], goal.through![1]); return w.creases.some((c) => sameLine(c, g, eps)); }
  const pts = allPoints(w);
  const want = goal.kind === 'point' ? [goal.at as Pt] : (goal.at as Pt[]);
  return want.every((q) => pts.some((p) => dist(p, q) < eps));
}

function run(task: ConstructTaskDef, steps: ConstructStep[]): World {
  const w = world(task.sheet?.kind === 'rect' ? task.sheet.width : 1, task.given);
  steps.forEach((s, i) => applyStep(w, s, i));
  return w;
}

describe('the independent solver', () => {
  it('builds the classic 30° fold with O5', () => {
    const w = world(1);
    applyStep(w, { op: 'O2', args: ['bl', 'br'] }, 0);
    const l = applyStep(w, { op: 'O5', args: ['br', 'f1', 'bl'] }, 1);
    expect(dirAngle(l)).toBeCloseTo(Math.PI / 6, 12);
  });
  it('gives Messer’s ratio ∛2 with O6', () => {
    const w = world(1, { lines: { t1: [[0, 1 / 3], [1, 1 / 3]], t2: [[0, 2 / 3], [1, 2 / 3]] } });
    const f = applyStep(w, { op: 'O6', args: ['br', 'left', 'x(t1,right)', 't2'] }, 0);
    const c = reflect([1, 0], f);
    expect(c[0]).toBeCloseTo(0, 12);
    expect((1 - c[1]) / c[1]).toBeCloseTo(Math.cbrt(2), 12);
  });
  it('trisects angles with Abe’s fold for several angles', () => {
    for (const th of [30, 45, 60, 75, 85]) {
      const t = (th * Math.PI) / 180;
      const w = world(1, { lines: { g: [[0, 0], [Math.cos(t), Math.sin(t)]], l1: [[0, 0.5], [1, 0.5]], l2: [[0, 0.25], [1, 0.25]] } });
      const f = applyStep(w, { op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1 }, 0);
      const o = reflect([0, 0], f);
      expect(o[1]).toBeCloseTo(0.25, 12);
      expect(Math.atan2(o[1], o[0])).toBeCloseTo(t / 3, 12);
    }
  });
  it('finds all three Beloch folds of a cubic with three real roots', () => {
    const w = world(1);
    // x³ − 3x + 1 by Lill's method at O = (0.1, 0.55), s = 0.16
    const O: Pt = [0.1, 0.55], s = 0.16, T: Pt = [0.1 + 4 * s, 0.55 - s];
    const sols = ordered(solve('O6', [O, through([0.1 + 2 * s, 0], [0.1 + 2 * s, 1]), T, through([0, 2 * 0.55 - T[1]], [1, 2 * 0.55 - T[1]])]), w.sheet);
    const roots = sols.map((f) => -(meet(f, through([0.1 + s, 0], [0.1 + s, 1]))![1] - O[1]) / s).sort((a, b) => a - b);
    expect(roots).toHaveLength(3);
    [8, 4, 2].map((k) => 2 * Math.cos((k * Math.PI) / 9)).sort((a, b) => a - b).forEach((r, i) => expect(roots[i]).toBeCloseTo(r, 10));
  });
});

describe('module 13 construction tasks', () => {
  it('has at least 30 tasks in the lessons, unique ids and both languages', () => {
    expect(LESSON_TASKS.length).toBeGreaterThanOrEqual(30);
    const ids = M13_TASKS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of M13_TASKS) for (const f of [t.title, t.prompt, t.explain, t.goal.label]) {
      expect(f.ru.trim(), `${t.id}: Russian text`).not.toBe('');
      expect(f.en.trim(), `${t.id}: English text`).not.toBe('');
    }
  });

  for (const task of [...LESSON_TASKS, ...EXAM_TASKS]) {
    describe(task.id, () => {
      it('is not solved on the untouched sheet', () => {
        expect(goalPresent(run(task, []), task.goal)).toBe(false);
      });
      it('is solved by its reference within 1e-9', () => {
        const w = run(task, task.reference);
        expect(goalPresent(w, task.goal)).toBe(true);
      });
      it('uses only the allowed operations and only O6 where it is taught', () => {
        if (task.ops) for (const s of task.reference) expect(task.ops).toContain(s.op);
      });
      it('reaches the goal only at the last step', () => {
        const w = run(task, task.reference.slice(0, -1));
        expect(goalPresent(w, task.goal)).toBe(false);
      });
    });
  }

  it('accepts other sequences that reach the goal', () => {
    const alt = Object.entries(ALTERNATIVES);
    expect(alt.length).toBeGreaterThanOrEqual(5);
    for (const [id, steps] of alt) {
      const task = M13_TASKS.find((t) => t.id === id)!;
      expect(task, id).toBeDefined();
      expect(JSON.stringify(steps)).not.toBe(JSON.stringify(task.reference));
      expect(goalPresent(run(task, steps), task.goal), id).toBe(true);
    }
  });

  it('does not accept a wrong pick of a cubic fold', () => {
    const task = M13_TASKS.find((t) => t.id === 'origami.c.lill-trisect-mid')!;
    const wrong = task.reference.map((s) => (s.op === 'O6' ? { ...s, pick: 0 } : s));
    expect(goalPresent(run(task, wrong), task.goal)).toBe(false);
  });
});

describe('module 13 lessons, quiz and exam', () => {
  const quizIds = new Set(M13_QUIZ.map((q) => q.id));
  const taskIds = new Set(M13_TASKS.map((t) => t.id));
  const minutes: Record<string, number> = { 'origami.axioms': 35, 'origami.haga': 30, 'origami.limits': 25, 'origami.trisection': 30, 'origami.cube-root': 30, 'origami.beloch': 35, 'origami.heptagon': 30 };

  it('has the nine lessons in order with the planned minutes', () => {
    expect(M13_LESSONS.map((l) => l.id)).toEqual([...Object.keys(minutes), 'origami.m13.practice', 'origami.m13.final']);
    for (const [id, m] of Object.entries(minutes)) expect(M13_LESSONS.find((l) => l.id === id)!.minutes).toBe(m);
    expect(M13_MODULE.lessons).toEqual(M13_LESSONS.map((l) => l.id));
    expect(M13_MODULE.exam).toBe('origami.exam.m13');
  });

  it('every lesson opens with a hook, cites sources and uses known concepts', () => {
    const concepts = new Set(M13_CONCEPTS.map((c) => c.id));
    for (const l of M13_LESSONS) {
      expect(l.block).toBe('origami');
      expect(l.sections[0].step).toBe('hook');
      expect(l.sources.ru.length + l.sources.en.length).toBeGreaterThan(0);
      for (const c of [...l.introduces, ...l.uses]) expect(concepts.has(c), `${l.id}: ${c}`).toBe(true);
      for (const s of l.sections) {
        if (s.kind === 'quiz') for (const it of s.items) expect(typeof it === 'string' ? quizIds.has(it) : true, `${l.id}: ${String(it)}`).toBe(true);
        if (s.kind === 'widget' && s.widget === 'fold.construct') {
          const p = s.props as { task?: { id: string }; tasks?: { id: string }[]; free?: boolean };
          for (const t of p.tasks ?? (p.task ? [p.task] : [])) expect(taskIds.has(t.id)).toBe(true);
        }
        if (s.kind === 'explainer') expect(M13_EXPLAINERS.some((e) => e.id === s.explainer)).toBe(true);
      }
    }
  });

  it('every concept is introduced by a lesson of the module', () => {
    const introduced = new Set(M13_LESSONS.flatMap((l) => l.introduces));
    for (const c of M13_CONCEPTS) expect(introduced.has(c.id), c.id).toBe(true);
  });

  it('the module quiz has 4–6 items of at least two kinds', () => {
    const final = M13_LESSONS.find((l) => l.id === 'origami.m13.final')!;
    const q = final.sections.find((s) => s.kind === 'quiz');
    expect(q && q.kind === 'quiz').toBe(true);
    const items = (q as { items: string[] }).items.map((id) => M13_QUIZ.find((x) => x.id === id)!);
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.length).toBeLessThanOrEqual(6);
    expect(new Set(items.map((i) => i.kind)).size).toBeGreaterThanOrEqual(2);
  });

  it('the exam reads fold facts: unsolved fails, solved passes, too many folds fails the critical task', () => {
    const [exam] = M13_EXAMS;
    expect(exam.inTab?.widget).toBe('origami.fold-exam');
    expect((exam.inTab?.props as { construct: { id: string }[] }).construct.map((t) => t.id)).toEqual(EXAM_TASKS.map((t) => t.id));
    expect(exam.tasks.some((t) => t.critical)).toBe(true);
    expect((exam.explain ?? []).length).toBeGreaterThan(0);
    for (const t of exam.tasks) {
      if (t.kind !== 'real') throw new Error('exam tasks must be real');
      for (const g of t.real.goals ?? []) {
        const when = g.check.when as (f: Facts) => boolean;
        const taskId = EXAM_TASKS.find((x) => x.prompt === t.real.prompt)!.id;
        const ref = EXAM_TASKS.find((x) => x.id === taskId)!.reference.length;
        const facts = (state?: { solved: boolean; folds: number }) => ({ fold: state ? { [taskId]: state } : {} }) as unknown as Facts;
        expect(when(facts())).toBe(false);
        expect(when(facts({ solved: false, folds: ref }))).toBe(false);
        expect(when(facts({ solved: true, folds: ref }))).toBe(true);
        if (g.id === 'minimal') expect(when(facts({ solved: true, folds: ref + 1 }))).toBe(false);
        expect(when({ machines: { fold: facts({ solved: true, folds: ref }) } } as unknown as Facts)).toBe(true);
      }
    }
  });
});

// ── The engine's own construction board agrees (request R-P9-5) ──────────

import { goalReached, runConstruct, startBoard } from '../src/engine/fold/check/construct';

describe('module 13 tasks on the engine board', () => {
  for (const task of M13_TASKS) {
    it(task.id, () => {
      expect(goalReached(startBoard(task), task.goal)).toBe(false);
      const r = runConstruct(task);
      expect(r.error, JSON.stringify(r.error)).toBeUndefined();
      expect(r.reached).toBe(true);
      expect(r.folds).toBe(task.reference.length);
    });
  }
  it('accepts the alternative sequences', () => {
    for (const [id, steps] of Object.entries(ALTERNATIVES)) {
      const task = M13_TASKS.find((t) => t.id === id)!;
      expect(runConstruct(task, steps).reached, id).toBe(true);
    }
  });
});
