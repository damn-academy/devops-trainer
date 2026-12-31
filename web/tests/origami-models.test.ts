// The fold test (FOLD-ENGINE.md §9): every diagram of the origami course must
// fold. The test runs over every ModelDef, base and unit found under
// web/src/blocks/origami/models/ and lists every broken condition of a model
// at once:
//
//   1. folds from the flat sheet, no paper lost or doubled;
//   2. no self-intersection: flat layer orders (the kernel's solver), every
//      rigid fold sampled at 16 moments, and the shaped 3D ending;
//   3. matches `expect` (silhouette, points, layers, 3D pose);
//   4. the final crease pattern folds flat on its own (globalFlat);
//   5. the diagram is complete (use() resolves, tags defined before use,
//      say in both languages, check on every step that folds, mistakes
//      differ from the step, every step's SVG renders the same twice);
//   6. modular assemblies have their units and no unit collisions;
//   7. rights fields (origin, sources, designNote for course models);
//   8. the timeline computes in 1.5 s and the final state has ≤ 4000 triangles.
//
// Alternatives are full sequences and pass the same test with their own
// `expect`. The test also writes web/test-results/origami/<id>.svg (the final
// state with the declared silhouette laid over it as a red dashed line) and
// web/test-results/origami/report.md.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { cpsFromState, globalFlat } from '../src/engine/fold/check/cp';
import { checkExpect, type PoseInput } from '../src/engine/fold/check/shape';
import { statesEqual } from '../src/engine/fold/check/state-equal';
import { collisions, type Pose, reverseSide, rigidPose } from '../src/engine/fold/collide';
import { GAP } from '../src/engine/fold/solver/mesh';
import { type Affine, applyA, area } from '../src/engine/fold/geom';
import { loadAllModels, slugOf } from '../src/engine/fold/models';
import { applyOp } from '../src/engine/fold/ops/apply';
import { type AnyShaping, shapePose } from '../src/engine/fold/ops/shape';
import { assemblyMap, type AssemblySpec, unitCollisions } from '../src/engine/fold/polyhedra';
import { clearTimelineCache, expandSteps, getModel, mistakeState, timeline } from '../src/engine/fold/seq';
import { faceAffines, faceMesh, foldedPoly, paperPoly } from '../src/engine/fold/state';
import type { AlternativeDef, ExpectDef, FlatState, ModelDef, Op, StepDef, Timeline, Vec2 } from '../src/engine/fold/types';

const OUT = join(process.cwd(), 'test-results', 'origami');
/** The timeline limit on the pod `work`; a slower machine gets it scaled by SPEED (see below). */
const BASE_LIMIT_MS = 1500;
/** Five timelines of the bird base take this long on the pod `work` (best of six runs after a warm-up). */
const CALIB_REF_MS = 100;
let SPEED = 1;
let TIME_LIMIT_MS = BASE_LIMIT_MS;
const TRI_LIMIT = 4000;
/** One model's test, with the retimed overruns; the timeline limit is what the test checks, not this. */
const MODEL_TEST_TIMEOUT_MS = 30_000;
const SAMPLES = 16;
/** Ops that only change the view: a step made only of these needs no `check`. */
const VIEW_OPS = new Set(['turnOver', 'rotate', 'tag', 'repeat']);

// The renderer and the source lists belong to other parts of the course; the harness uses them when they exist.
const renderers = import.meta.glob<Record<string, unknown>>('../src/engine/fold/notation/render.ts', { eager: true });
const sourceFiles = import.meta.glob<Record<string, unknown>>('../src/blocks/origami/**/sources.ts', { eager: true });

type RenderStep = (tl: Timeline, i: number) => string;
const renderStep = Object.values(renderers)[0]?.renderStep as RenderStep | undefined;

/** Every source id the course knows: keys of the records (or ids of the lists) exported by blocks/origami/**\/sources.ts. */
const KNOWN_SOURCES = new Set<string>();
for (const mod of Object.values(sourceFiles))
  for (const v of Object.values(mod)) {
    if (Array.isArray(v)) {
      for (const x of v) if (x && typeof x === 'object' && 'id' in x) KNOWN_SOURCES.add(String((x as { id: unknown }).id));
    } else if (v && typeof v === 'object') for (const k of Object.keys(v)) KNOWN_SOURCES.add(k);
  }

interface Row {
  id: string;
  variant: string;
  file: string;
  ok: boolean;
  ms: number;
  tris: number;
  failures: string[];
  warnings: string[];
}
const rows: Row[] = [];

const hasBoth = (b: { ru?: string; en?: string } | undefined) => !!b && !!b.ru?.trim() && !!b.en?.trim();

/** Names an op (or anything inside it) refers to: crease tags, vertex tags, flap tips and flap layers. */
function refsIn(x: unknown, out: Set<string> = new Set()): Set<string> {
  if (!x || typeof x !== 'object') return out;
  if (Array.isArray(x)) {
    for (const y of x) refsIn(y, out);
    return out;
  }
  const o = x as Record<string, unknown>;
  if ((o.k === 'crease' || o.k === 'vertex') && typeof o.tag === 'string') out.add(o.tag);
  if (o.k === 'tip' && typeof o.flap === 'string') out.add(o.flap);
  if (typeof o.flap === 'string' && !('k' in o)) out.add(o.flap);
  for (const [k, v] of Object.entries(o)) if (k !== 'name') refsIn(v, out);
  return out;
}

/** Names an op defines for later steps and later ops of its step. */
function defsOf(op: Op): string[] {
  const o = op as Record<string, unknown>;
  const out: string[] = [];
  if (op.op === 'tag') out.push(op.name);
  else if (typeof o.name === 'string') out.push(o.name);
  if (typeof o.as === 'string' && op.op !== 'foldUnfold') out.push(o.as);
  return out;
}

/** The pose of a shaped ending, in the form the collision test takes. */
function poseOfShaping(s: FlatState, shaping: AnyShaping[]): { pose: Pose; input: PoseInput } {
  const p = shapePose(s, shaping);
  const n = p.positions.length / 3;
  const pos: [number, number, number][] = [];
  for (let i = 0; i < n; i++) pos.push([p.positions[3 * i], p.positions[3 * i + 1], p.positions[3 * i + 2]]);
  const tris: [number, number, number][] = [];
  const face: number[] = [];
  for (let t = 0; t < p.tris.length / 3; t++) {
    tris.push([p.tris[3 * t], p.tris[3 * t + 1], p.tris[3 * t + 2]]);
    face.push(p.faceOf[t]);
  }
  // Mesh vertices at the same paper point are one point of the sheet: their triangles are neighbours.
  const ids = new Map<string, number>();
  const paper = p.paper.map((q) => {
    const k = `${Math.round(q[0] * 1e7)},${Math.round(q[1] * 1e7)}`;
    if (!ids.has(k)) ids.set(k, ids.size);
    return ids.get(k)!;
  });
  return { pose: { pos, paper, tris, face, apart: p.apart }, input: { positions: pos } };
}

function invert(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

/** The final state with the declared silhouette over it, for reviewers. */
function svgOf(id: string, s: FlatState, expectSil: Vec2[] | undefined, motion: Affine | undefined): string {
  const all: Vec2[] = [...s.Vf];
  let overlay = '';
  if (expectSil && motion) {
    const q = expectSil.map((p) => applyA(invert(motion), p));
    all.push(...q);
    overlay = `<polygon points="${q.map((p) => `${p[0]},${-p[1]}`).join(' ')}" fill="none" stroke="#d1242f" stroke-width="0.006" stroke-dasharray="0.02 0.01"/>`;
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const pad = 0.05;
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
  const order = s.FV.map((_, f) => f).sort((a, b) => s.z[a] - s.z[b]);
  const faces = order
    .map((f) => {
      const front = s.up[f] === s.colourUp;
      const poly = foldedPoly(s, f);
      return `<polygon points="${poly.map((p) => `${p[0]},${-p[1]}`).join(' ')}" fill="${front ? '#e07a5f' : '#f4f1ea'}" stroke="#333" stroke-width="0.003" stroke-linejoin="round"/>`;
    })
    .join('');
  const w = x1 - x0;
  const h = y1 - y0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${-y1} ${w} ${h}" width="480" height="${Math.round((480 * h) / w)}"><title>${id}</title>${faces}${overlay}</svg>`;
}

/** Runs the fold test on a model or one of its alternatives. */
// Models whose reverse folds land on the wrong side of the layers (requests.md, P0 answers): an
// outside reverse whose mirrored spine falls inside the stationary layers is a plain fold (dolphin,
// whale), and stacks with tips folded behind or flaps closed into a loop are split into halves
// wrongly (snowdrop). The kernel now refuses such a reverse fold, so
// these models are expected to fail until their owners redesign the step; a pending model that
// starts to pass fails the run, so the list stays current.
const REVERSE_PENDING = new Set(['origami.model.dolphin', 'origami.model.whale']);

function foldTest(m: ModelDef, alt?: AlternativeDef): Row {
  const failures: string[] = [];
  const warnings: string[] = [];
  const row: Row = { id: m.id, variant: alt?.id ?? '', file: (m as ModelDef & { file?: string }).file ?? '', ok: false, ms: 0, tris: 0, failures, warnings };
  const steps = alt ? alt.steps : m.steps;
  const exp: ExpectDef | undefined = alt ? alt.expect : m.expect;
  const final = alt?.final ?? m.final;

  // 5. use() resolves (checked before folding, for a clear message).
  try {
    expandSteps(steps);
  } catch (e) {
    failures.push(`use(): ${(e as Error).message}`);
    return row;
  }

  // 1 and 8. Folds from the flat sheet, in time.
  let tl: Timeline;
  const t0 = performance.now();
  try {
    clearTimelineCache();
    tl = timeline(m, alt?.id);
  } catch (e) {
    failures.push(`does not fold: ${(e as Error).message}`);
    return row;
  }
  row.ms = Math.round(performance.now() - t0);
  // A busy runner can stall one run: time an overrun twice more and keep the best, so only a model
  // that is slow every time fails.
  for (let retry = 0; retry < 2 && row.ms > TIME_LIMIT_MS; retry++) {
    const t1 = performance.now();
    clearTimelineCache();
    timeline(m, alt?.id);
    row.ms = Math.min(row.ms, Math.round(performance.now() - t1));
  }
  if (row.ms > TIME_LIMIT_MS) failures.push(`the timeline took ${row.ms} ms (limit ${TIME_LIMIT_MS} ms)`);
  const end = tl.final;
  row.tris = faceMesh(end).faceOf.length;
  if (row.tris > TRI_LIMIT) failures.push(`the final state has ${row.tris} triangles (limit ${TRI_LIMIT})`);

  // 1. No paper lost or doubled: the faces cover the sheet exactly once in paper coordinates (cuts excepted).
  const cuts = tl.steps.some((st) => st.def.do.some((op) => op.op === 'cut'));
  if (!cuts) {
    const sheetArea = end.pieces ? end.pieces.reduce((sum, pc) => sum + Math.abs(area(pc.outline)), 0) : Math.abs(area(end.sheet));
    for (const st of tl.steps) {
      const a = st.after.FV.reduce((sum, _, f) => sum + Math.abs(area(paperPoly(st.after, f))), 0);
      if (Math.abs(a - sheetArea) > 1e-6) {
        failures.push(`step ${st.index + 1}: the faces cover ${a.toFixed(4)} of the sheet's ${sheetArea.toFixed(4)}: paper is lost or doubled`);
        break;
      }
    }
  }

  // 1. Every crease's label agrees with the geometry: a flat crease joins faces in the same place, a folded one joins mirror images.
  for (const st of tl.steps) {
    const A = faceAffines(st.after);
    const det = (m: Affine) => m[0] * m[3] - m[1] * m[2];
    const bad = st.after.EV.findIndex((_, e) => {
      const F = st.after.EF[e];
      if (F.length < 2) return false;
      const [f, g] = F;
      const same = A[f].every((x, i) => Math.abs(x - A[g][i]) < 1e-6);
      const a = st.after.EA[e];
      return a === 'F' ? !same : a === 'M' || a === 'V' || a === 'U' ? det(A[f]) * det(A[g]) > 0 : false;
    });
    if (bad >= 0) {
      const [a, b] = st.after.EV[bad];
      const p = (v: number) => `(${st.after.V[v][0].toFixed(3)}, ${st.after.V[v][1].toFixed(3)})`;
      failures.push(`step ${st.index + 1}: the crease ${p(a)}–${p(b)} is labelled ${st.after.EA[bad]}, but its two faces ${st.after.EA[bad] === 'F' ? 'are folded against each other' : 'lie the same way up'}`);
      break;
    }
  }

  // 2. Rigid folds sampled at 16 moments of their motion.
  for (const st of tl.steps) {
    let s = st.before;
    for (const op of st.def.do) {
      let r;
      try {
        r = applyOp(s, op, st.index);
      } catch {
        break;
      }
      // A reverse fold puts the moved pieces between the layers (inside) or around them (outside).
      if ((op.op === 'insideReverse' || op.op === 'outsideReverse') && r.plan.anim.moving?.length) {
        const got = reverseSide(r.state, r.plan.anim.moving);
        const want = op.op === 'insideReverse' ? 'inside' : 'outside';
        const where = got === 'mixed' ? 'lie partly inside and partly outside the stationary layers' : got === 'folded' ? 'all lie on one side of the stationary layers (a plain fold of the flap)' : `lie ${got} the stationary layers`;
        if (got !== want && !REVERSE_PENDING.has(alt?.id ?? m.id)) failures.push(`step ${st.index + 1} (${op.op}): the moved pieces ${where}, not ${want}`);
      }
      if (r.plan.anim.kind === 'rigid') {
        // The body may turn about one common hinge or bend each layer at its own crease;
        // the fold fails only when neither motion is free of collisions.
        const firstHit = (hinges: 'common' | 'layers'): string | null => {
          for (let k = 1; k < SAMPLES; k++) {
            const hit = collisions(rigidPose(r.state, r.plan.anim, k / SAMPLES, undefined, hinges), undefined, 1);
            if (hit.length) return `step ${st.index + 1} (${op.op}): faces ${hit[0].faceA} and ${hit[0].faceB} pass through each other at ${Math.round((100 * k) / SAMPLES)}% of the motion`;
          }
          return null;
        };
        const hit = firstHit('common');
        if (hit && firstHit('layers')) failures.push(hit);
      }
      s = r.state;
    }
  }

  // 2 and 3. The shaped 3D ending.
  let poseInput: PoseInput | undefined;
  if (final?.shaping?.length) {
    try {
      const { pose, input } = poseOfShaping(end, final.shaping as AnyShaping[]);
      poseInput = input;
      // Solver poses stand for paper a few layer gaps thick (their hinges have no thickness).
      const hit = collisions(pose, undefined, 1, 3 * GAP);
      if (hit.length) failures.push(`the shaped ending: faces ${hit[0].faceA} and ${hit[0].faceB} pass through each other`);
    } catch (e) {
      failures.push(`the shaped ending does not compute: ${(e as Error).message}`);
    }
  }

  // 3. The expected shape.
  let motion: Affine | undefined;
  if (!exp?.flat?.silhouette?.length) failures.push('no expect.flat.silhouette: declare the final silhouette');
  else {
    const rep = checkExpect(end, exp as ExpectDef & { pose?: { bbox: [number, number, number]; tol?: number } }, poseInput);
    motion = rep.motion;
    failures.push(...rep.failures.map((f) => `expect: ${f}`));
  }

  // 4. The final crease pattern folds flat (models that end flat; cuts change the sheet).
  if (!final?.shaping?.length && !cuts) {
    // A multi-sheet model: every sheet's crease pattern folds flat on its own.
    for (const cp of cpsFromState(end)) {
      const g = globalFlat(cp);
      if (g.ok === false) failures.push(`the final crease pattern does not fold flat: ${g.reason}`);
      if (g.ok === null) warnings.push(`globalFlat not checked: ${g.reason}`);
    }
  }

  // 5. Completeness.
  if (!alt) {
    if (!hasBoth(m.title)) failures.push('title: both languages are required');
    if (!hasBoth(m.blurb)) failures.push('blurb: both languages are required');
  } else if (!hasBoth(alt.title)) failures.push('alternative title: both languages are required');
  for (const st of tl.steps) {
    const n = st.index + 1;
    const def: StepDef = st.def;
    if (!hasBoth(def.say)) failures.push(`step ${n}: say needs both languages`);
    const viewOnly = def.do.every((op) => VIEW_OPS.has(op.op));
    if (!viewOnly && !hasBoth(def.check)) failures.push(`step ${n}: a step that folds needs check in both languages`);
    // Tags are defined before use: in the state before the step, or by an earlier op of the same step.
    const known = new Set(Object.keys(st.before.tags));
    for (const op of def.do) {
      for (const r of refsIn(op)) if (!known.has(r)) failures.push(`step ${n} (${op.op}): '${r}' is used before it is defined`);
      for (const d of defsOf(op)) known.add(d);
    }
    (def.mistakes ?? []).forEach((mk, k) => {
      if (!hasBoth(mk.why)) failures.push(`step ${n}, mistake ${k + 1}: why needs both languages`);
      try {
        const ms = mistakeState(tl, st.index, k);
        if (statesEqual(ms, st.after).equal) failures.push(`step ${n}, mistake ${k + 1}: the mistake gives the same state as the step`);
      } catch (e) {
        failures.push(`step ${n}, mistake ${k + 1} does not fold: ${(e as Error).message}`);
      }
    });
    if (renderStep) {
      try {
        const a = renderStep(tl, st.index);
        const b = renderStep(tl, st.index);
        if (!a.includes('<svg')) failures.push(`step ${n}: the diagram renderer returned no SVG`);
        else if (a !== b) failures.push(`step ${n}: the diagram is not stable (two renders differ)`);
      } catch (e) {
        failures.push(`step ${n}: the diagram does not render: ${(e as Error).message}`);
      }
    }
  }

  // 6. Assembly of modular models.
  if (!alt && m.units) {
    if (!getModel(m.units.unit)) failures.push(`units: the unit '${m.units.unit}' is not a registered model`);
    try {
      const spec = m.units.assembly as AssemblySpec;
      const map = assemblyMap(spec);
      const total = m.units.count + (spec.parts ?? []).reduce((s, p) => s + p.count, 0);
      if (map.slots.length !== total) failures.push(`units: ${total} units for ${map.slots.length} places of the assembly`);
      const hits = unitCollisions(map);
      if (hits.length) failures.push(`units: units ${hits[0][0]} and ${hits[0][1]} pass through each other`);
    } catch (e) {
      failures.push(`units: the assembly does not compute: ${(e as Error).message}`);
    }
  }

  // 7. Rights fields.
  if (!alt) {
    const o = m.origin;
    if (!o || !['traditional', 'mathematical', 'course'].includes(o.kind)) failures.push('origin.kind must be traditional, mathematical or course');
    else {
      if (!hasBoth(o.note)) failures.push('origin.note needs both languages');
      if (o.kind === 'traditional' && !o.sources?.length) failures.push('a traditional model names a source that shows it as traditional');
      if (o.kind === 'course' && !hasBoth(m.designNote)) failures.push('a course model needs designNote in both languages (how it was designed, Gilad database checked)');
      if (m.catalog?.category === 'characters' && o.kind !== 'course') failures.push('characters are original designs: origin.kind must be course');
      for (const s of o.sources ?? []) if (KNOWN_SOURCES.size && !KNOWN_SOURCES.has(s)) warnings.push(`source '${s}' is not listed in any sources.ts`);
    }
    if (row.file && !row.file.endsWith(`/${slugOf(m)}.ts`)) warnings.push(`the file ${row.file} does not match the slug '${slugOf(m)}'`);
  }

  try {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, `${alt ? `${m.id}--${alt.id}` : m.id}.svg`), svgOf(m.id, end, exp?.flat?.silhouette, motion));
  } catch {
    // The picture is a convenience for reviewers; the test does not depend on it.
  }
  row.ok = failures.length === 0;
  return row;
}

const models = await loadAllModels();

// The limit is measured on the pod; a shared CI runner can be twice as slow and fail a model
// that is fast enough. The same fixed workload timed on this machine scales the limit, never
// below the pod's value.
{
  const bird = getModel('origami.base.bird');
  if (bird) {
    let best = Infinity;
    for (let k = 0; k < 7; k++) {
      const t0 = performance.now();
      for (let r = 0; r < 5; r++) {
        clearTimelineCache();
        timeline(bird);
      }
      if (k > 0) best = Math.min(best, performance.now() - t0);
    }
    SPEED = Math.max(1, best / CALIB_REF_MS);
    TIME_LIMIT_MS = Math.round(BASE_LIMIT_MS * SPEED);
  }
}

describe('origami models: every diagram folds (§9)', () => {
  it('loads the model files with unique ids', () => {
    // Packages add models in parallel, in different categories: name the clash, not just the count.
    const seen = new Map<string, number>();
    for (const m of models) seen.set(m.id, (seen.get(m.id) ?? 0) + 1);
    const twice = [...seen].filter(([, n]) => n > 1).map(([id]) => id);
    expect(twice, `model ids defined more than once: ${twice.join(', ')}`).toEqual([]);
  });
  for (const m of models) {
    (REVERSE_PENDING.has(m.id) ? it.fails : it)(m.id, () => {
      const r = foldTest(m);
      rows.push(r);
      expect(r.failures).toEqual([]);
    }, MODEL_TEST_TIMEOUT_MS);
    for (const alt of m.alternatives ?? [])
      (REVERSE_PENDING.has(alt.id) ? it.fails : it)(`${m.id} / ${alt.id}`, () => {
        const r = foldTest(m, alt);
        rows.push(r);
        expect(r.failures).toEqual([]);
      }, MODEL_TEST_TIMEOUT_MS);
  }
});

afterAll(() => {
  try {
    mkdirSync(OUT, { recursive: true });
    const byDir = new Map<string, Row[]>();
    for (const r of rows) {
      const dir = r.file.split('/').slice(0, -1).join('/') || '(unknown)';
      byDir.set(dir, [...(byDir.get(dir) ?? []), r]);
    }
    const lines = ['# Fold test report', '', `${rows.filter((r) => r.ok).length} of ${rows.length} models and alternatives pass.`, '', `Timeline limit ${TIME_LIMIT_MS} ms: ${BASE_LIMIT_MS} ms on the pod, scaled by ${SPEED.toFixed(2)} for this machine.`, ''];
    for (const [dir, rs] of [...byDir].sort()) {
      lines.push(`## ${dir}`, '', '| Model | Result | ms | Triangles | Notes |', '|---|---|---|---|---|');
      for (const r of rs) {
        const notes = [...r.failures, ...r.warnings.map((w) => `warning: ${w}`)].join('<br>').replace(/\|/g, '\\|');
        lines.push(`| ${r.id}${r.variant ? ` / ${r.variant}` : ''} | ${r.ok ? 'pass' : 'FAIL'} | ${r.ms} | ${r.tris} | ${notes} |`);
      }
      lines.push('');
    }
    writeFileSync(join(OUT, 'report.md'), lines.join('\n'));
  } catch {
    // Reporting never fails the run.
  }
});
