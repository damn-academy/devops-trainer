// Non-flat shaping (§5.3): the 3D pose of a model after its last flat step.
//
// A pose is a solve of the bar-and-hinge solver (../solver) that starts from
// the flat-folded state, with every fold angle where the state has it, and
// changes the targets the shapings name:
//
//   spread(flap, angle)   the folds on the flap's hinge open by `angle` degrees
//   open(region?, angle)  every fold inside the region (or the whole model) opens by `angle` degrees
//   inflate()             every fold opens to 55 % of its angle (a blown-up box or balloon)
//   bend(line, angle)     a new crease along the line through all layers, bent by `angle`
//                         degrees towards the viewer (negative: away)
//   curl(flap|region?, radius, line?)  six parallel bends across the flap, so it curls with that
//                         radius; without a flap or region the whole model curls, the bends
//                         parallel to `line` or across the longer extent of the outline
//   twist(region, deg)    the region turns by `deg` about its axis after the solve
//   fold(crease, angle)   the hinges of a crease (a tag or a paper segment, optionally only in
//                         a region or flap) go to `angle` degrees: a folded crease keeps its
//                         direction (180 stays folded, 90 half open, negative swings over), a
//                         flat precrease folds as a valley (assignment V, seen from the side
//                         that faced up at step 0) when positive;
//                         the solver finds the rest (rigid-origami style)
//   bend(line, angle, region|flap)  as above, but the line creases only the region's faces
//   stand(at)             the finished pose turns so the face at paper point `at` lies on
//                         the ground and the rest of the model stands above it;
//   stand(on: [p, q, r])  ... so the three paper points end on the ground (edges, fins);
//   stand(up: {from, to}) ... so the paper segment ends vertical, the lowest point on the ground
//   stand(..., sheet)     ... only that sheet of a multi-sheet model turns and stands
//   place(sheet, move)    the sheet turns about the vertical (`turn`) and moves so its paper point
//                         `from` lands on another sheet's paper point `to` (plus `offset`): a drawer
//                         in its sleeve, a divider in its box
//   hinge(crease, angle)  the flap beyond the crease turns rigidly about it until the crease
//                         stands at `angle`; the rest keeps its flat stack, and no solver runs
//   cone(region, turns, height)  a strip end lying flat is wound into a cone that stands on the
//                         sheet where the strip leaves the rest of the model (the tips of the
//                         Fröbel star); the strip winds `turns` times and rises by `height`
//   sim (R-P8-4)          the crease pattern folds from the flat sheet to `percent` of its
//                         fold angles (every crease or the tagged ones, with `assign` overrides)
//
// The solver runs only when shaping is asked for: import this module lazily.

import type { FlatState, LineRef, PointRef, Shaping, ShapingSim, Vec2 } from '../types';
import { creaseHas, faceAffines, rebuild } from '../state';
import { paperPoint, resolveLine } from '../resolve';
import { applyA, area, clipLineToConvex, interiorPoint, invertA, pointInPolygon, segDistance, side, type Line } from '../geom';
import { Sim } from '../solver/core';
import { SHEET_GAP } from '../sheet';
import { anglesIn, foldedPose, GAP, simInput, stateMesh } from '../solver/mesh';
import { solvePose, type Pose } from '../solver';

export type { ShapingSim } from '../types';

export type AnyShaping = Shaping | ShapingSim;

export interface ShapedPose extends Pose {
  /** The state the pose is built on (with the creases bend and curl added). */
  state: FlatState;
  /** Faces known not to collide (they keep one flat stack): the collision test skips the pair. */
  apart?: (f: number, g: number) => boolean;
  /** The pose curves its faces (a `puff`): the renderer draws the pose's own triangles, not the face corners. */
  curved?: boolean;
}

const DEG = Math.PI / 180;

/** Faces of the state inside a flap or region tag. */
export function facesOfTag(s: FlatState, name: string | undefined): Set<number> {
  const out = new Set<number>();
  if (!name) return out;
  const tag = s.tags[name];
  if (!tag || (tag.kind !== 'flap' && tag.kind !== 'region')) throw new Error(`shaping: no flap or region tagged "${name}"`);
  s.FV.forEach((F, f) => {
    const q = interiorPoint(F.map((v) => s.V[v]));
    if (tag.polys.some((poly) => pointInPolygon(q, poly))) out.add(f);
  });
  return out;
}

/** Adds a crease along a folded line through every layer (a bend line), returning the new state. */
function addLine(s: FlatState, l: Line, only?: Set<number>, tag?: string): FlatState {
  return addLines(s, [l], only, tag);
}

/** Adds creases along several folded lines that do not cross each other, with one rebuild. */
function addLines(s: FlatState, lines: Line[], only?: Set<number>, tag?: string): FlatState {
  const aff = faceAffines(s);
  const added = lines.flatMap((l) => s.FV.flatMap((F, f) => {
    if (only && only.size && !only.has(f)) return [];
    const folded = F.map((v) => s.Vf[v]);
    const seg = clipLineToConvex(l, folded);
    if (!seg) return [];
    // A bend line along an edge of the face is that edge, already a hinge: a flat crease
    // there would unfold it.
    const m: Vec2 = [(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2];
    if (folded.some((p, i) => segDistance(m, p, folded[(i + 1) % folded.length]) < 1e-9)) return [];
    const inv = invertA(aff[f]);
    const a = applyA(inv, seg[0]);
    const b = applyA(inv, seg[1]);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return [];
    return [{ a, b, as: 'F' as const, step: s.step, tag }];
  }));
  if (!added.length) return s;
  const anchor = interiorPoint(s.FV[0].map((v) => s.V[v]));
  // Splitting faces keeps every pair of layers in its old order, woven cycles included.
  return rebuild(s, [...s.creases, ...added], {
    anchor,
    step: s.step,
    prefer: (f, g, ctx) => {
      const pf = ctx.parent[f];
      const pg = ctx.parent[g];
      if (pf === pg) return 0;
      const v = ctx.prevAbove.get(pf * ctx.prev.FV.length + pg);
      return v === undefined ? 0 : v ? 1 : -1;
    },
  });
}

/** Direction from a flap's hinge to its tip in the folded frame, and its length. */
function flapAxis(s: FlatState, faces: Set<number>, tip?: Vec2): { base: Vec2; dir: Vec2; len: number } {
  const aff = faceAffines(s);
  const pts: Vec2[] = [];
  for (const f of faces) for (const v of s.FV[f]) pts.push(s.Vf[v]);
  const tipF = tip ? applyA(aff[[...faces][0]], tip) : pts[0];
  // The hinge is the part of the flap farthest from the tip.
  let far = pts[0];
  let best = -1;
  for (const p of pts) {
    const d = Math.hypot(p[0] - tipF[0], p[1] - tipF[1]);
    if (d > best) {
      best = d;
      far = p;
    }
  }
  const len = best || 1;
  return { base: far, dir: [(tipF[0] - far[0]) / len, (tipF[1] - far[1]) / len], len };
}

/** The axis of a whole folded model for a curl: across `line` if given, else along its longer extent. */
function sheetAxis(s: FlatState, line?: Line): { base: Vec2; dir: Vec2; len: number } {
  const pts = s.Vf;
  let dir: Vec2;
  if (line) {
    const n = Math.hypot(line.d[0], line.d[1]) || 1;
    dir = [-line.d[1] / n, line.d[0] / n];
  } else {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    dir = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? [1, 0] : [0, 1];
  }
  const t = pts.map((p) => p[0] * dir[0] + p[1] * dir[1]);
  const lo = Math.min(...t);
  const hi = Math.max(...t);
  const i = t.indexOf(lo);
  return { base: pts[i], dir, len: hi - lo || 1 };
}

/** The 3D pose of a flat state after the given shapings. */
export function shapePose(s0: FlatState, shaping: AnyShaping[]): ShapedPose {
  const sim = shaping.find((x): x is ShapingSim => x.kind === 'sim');
  if (sim) {
    const pose = solvePose(s0, { creases: sim.creases, percent: sim.percent, assign: sim.assign });
    return { ...pose, state: s0 };
  }
  let s = s0;
  const puffs = (shaping as Shaping[]).filter((x) => x.kind === 'puff');
  if (puffs.length) {
    if (puffs.length < shaping.length) throw new Error('shaping puff cannot be combined with other shaping kinds');
    return puffPose(s, puffs);
  }
  const rigidKinds = new Set(['hinge', 'stand', 'twist']);
  if ((shaping as Shaping[]).some((x) => x.kind === 'hinge')) {
    if (!(shaping as Shaping[]).every((x) => rigidKinds.has(x.kind))) throw new Error('shaping hinge combines only with stand and twist');
    return hingePose(s, shaping as Shaping[]);
  }
  // Bend lines become creases first, so the mesh has hinges there.
  const bends: { line: Line; deg: number; zone?: string }[] = [];
  const cones: { sh: Shaping; ax: StripAxis }[] = [];
  for (const sh of shaping as Shaping[]) {
    if (sh.kind === 'bend') {
      if (!sh.line) throw new Error('shaping bend needs a line');
      const line = resolveLine(s, sh.line as LineRef);
      const zone = sh.region ?? sh.flap;
      s = addLine(s, line, zone ? facesOfTag(s, zone) : undefined);
      bends.push({ line, deg: sh.angle ?? 90, zone });
    } else if (sh.kind === 'cone') {
      if (!sh.line) throw new Error('shaping cone needs a line across the strip where the cone starts');
      cones.push({ sh, ax: stripAxis(s, facesOfTag(s, sh.region ?? sh.flap), resolveLine(s, sh.line as LineRef)) });
    } else if (sh.kind === 'curl') {
      // Without a flap or region the whole model curls (R-NYF-2): the bends run parallel to
      // `line` if given, else across the longer extent of the folded outline.
      const zone = sh.flap ?? sh.region;
      const tag = zone ? s.tags[zone] : undefined;
      const ax = zone ? flapAxis(s, facesOfTag(s, zone), tag?.kind === 'flap' ? tag.tip : undefined) : sheetAxis(s, sh.line ? resolveLine(s, sh.line as LineRef) : undefined);
      const r = sh.radius ?? 0.2;
      const k = 6;
      for (let i = 1; i <= k; i++) {
        const at: Vec2 = [ax.base[0] + (ax.dir[0] * ax.len * i) / (k + 1), ax.base[1] + (ax.dir[1] * ax.len * i) / (k + 1)];
        const line: Line = { p: at, d: [-ax.dir[1], ax.dir[0]] };
        s = addLine(s, line, zone ? facesOfTag(s, zone) : undefined);
        // The bend stays in the curled flap: flaps stacked on it may lie under the same line.
        bends.push({ line, deg: ((ax.len / (k + 1)) / r) / DEG, zone });
      }
    }
  }
  const mesh = stateMesh(s);
  // The vertices on the sides of slits may be welded in the solve: the thin strip a slit cuts
  // away (a removed region whose area is under a thousandth of its perimeter) leaves edges and
  // sliver triangles too small for the bar-and-hinge model.
  const strips = (s.removed ?? []).filter((r) => {
    let per = 0;
    for (let i = 0; i < r.length; i++) per += Math.hypot(r[(i + 1) % r.length][0] - r[i][0], r[(i + 1) % r.length][1] - r[i][1]);
    return Math.abs(area(r)) < 1e-3 * per;
  });
  // The sides of a slit also run on as flat seam creases across the faces it split, half a kerf from the paper beside them.
  const seams = s.creases.filter((c) => c.seam);
  const onStrip = (p: Vec2) => strips.some((r) => r.some((a, i) => segDistance(p, a, r[(i + 1) % r.length]) < 1e-7)) || seams.some((c) => segDistance(p, c.a, c.b) < 1e-7);
  const weldable = strips.length ? Uint8Array.from(mesh.paper, (p) => (onStrip(p) ? 1 : 0)) : undefined;
  const start = foldedPose(s, mesh);
  if (cones.length) {
    // Cones change no fold and leave the flat state as it is: the mesh of each strip end is cut
    // into short pieces, the folded pose stays, and only the strip ends are wound.
    if (cones.length < shaping.length) throw new Error('shaping cone cannot be combined with other shaping kinds');
    let m: ConeMesh = { paper: [...mesh.paper], tris: Array.from(mesh.tris), faceOf: Array.from(mesh.faceOf), pos: Array.from(start) };
    for (const c of cones) m = refineStrip(s, m, facesOfTag(s, c.sh.region ?? c.sh.flap), c.ax);
    const positions = Float32Array.from(m.pos);
    for (const c of cones) windCone(s, m, positions, c.sh, c.ax);
    return {
      positions,
      tris: Uint32Array.from(m.tris),
      faceOf: Uint32Array.from(m.faceOf),
      vertexCount: s.V.length,
      paper: m.paper,
      strain: 0,
      angleError: 0,
      steps: 0,
      state: s,
    };
  }
  const flat = anglesIn(s, mesh);
  // The start pose keeps the layers a gap apart, so a flat fold measures a
  // little less than ±π there. Folds no shaping changes keep that measured
  // angle; targeting ±π (or opening every fold a little) would swing whole
  // flaps through the layers stacked on them.
  const probe = new Sim({ ...simInput(mesh, start, flat), weldable });
  const theta0 = Float64Array.from(flat, (t, h) => (t ? probe.measuredOf(h, t) : t));
  const target = Float64Array.from(theta0);
  const changed = new Uint8Array(target.length);
  // Hinges a `fold` shaping names: only those get the limit against swinging through.
  const named = new Uint8Array(target.length);
  const faceL = (h: number) => s.EF[mesh.edge[h]][0];
  const faceR = (h: number) => s.EF[mesh.edge[h]][1];
  const openBy = (h: number, deg: number) => {
    const t = theta0[h];
    if (!t) return;
    target[h] = Math.sign(t) * Math.max(0, Math.abs(t) - deg * DEG);
    changed[h] = 1;
  };
  for (const sh of shaping as Shaping[]) {
    switch (sh.kind) {
      case 'spread': {
        const faces = facesOfTag(s, sh.flap ?? sh.region);
        mesh.hinges.forEach((_, h) => {
          if (faces.has(faceL(h)) !== faces.has(faceR(h))) openBy(h, sh.angle ?? 60);
        });
        break;
      }
      case 'open': {
        // Without a region every fold of the model opens (R-NYF-2).
        const zone = sh.region ?? sh.flap;
        const faces = zone ? facesOfTag(s, zone) : null;
        mesh.hinges.forEach((_, h) => {
          if (!faces || (faces.has(faceL(h)) && faces.has(faceR(h)))) openBy(h, sh.angle ?? 60);
        });
        break;
      }
      case 'inflate':
        mesh.hinges.forEach((_, h) => {
          target[h] = theta0[h] * 0.55;
          changed[h] = 1;
        });
        break;
      default:
        break;
    }
  }
  // Bends: valley as the viewer sees it, so the sign depends on which side of the paper faces up.
  for (const b of bends) {
    const zone = b.zone ? facesOfTag(s, b.zone) : null;
    mesh.hinges.forEach((hg, h) => {
      const p = s.Vf[hg.a], q = s.Vf[hg.b];
      if (Math.abs(side(b.line, p)) > 1e-7 || Math.abs(side(b.line, q)) > 1e-7) return;
      if (theta0[h]) return;
      if (zone && !zone.has(faceL(h)) && !zone.has(faceR(h))) return;
      const f = faceL(h);
      const towardViewer = b.deg >= 0;
      const valleyInPaper = s.up[f] === towardViewer;
      target[h] = (valleyInPaper ? -1 : 1) * Math.min(Math.abs(b.deg), 179) * DEG;
      changed[h] = 1;
    });
  }
  // Crease angles: the hinges on the named crease or paper segment go to the given angle.
  for (const sh of shaping as Shaping[]) {
    if (sh.kind !== 'fold') continue;
    const segs = creaseSegments(s, sh);
    const zone = sh.region ?? sh.flap ? facesOfTag(s, sh.region ?? sh.flap) : null;
    let hit = 0;
    mesh.hinges.forEach((hg, h) => {
      const p = mesh.paper[hg.a], q = mesh.paper[hg.b];
      if (!segs.some(([a, b]) => onSeg(p, a, b) && onSeg(q, a, b))) return;
      if (zone && !zone.has(faceL(h)) && !zone.has(faceR(h))) return;
      const deg = sh.angle ?? 90;
      if (theta0[h]) {
        // A folded crease keeps its direction: the angle says how far it stays folded
        // (180 flat, 90 half open, 0 open); a negative angle swings it to the other side.
        target[h] = Math.sign(theta0[h]) * (deg >= 0 ? 1 : -1) * Math.abs(deg) * DEG;
      } else if (sh.sense === 'viewer') {
        // As bend: positive is a valley as the viewer of the flat model sees this layer, so a
        // stack whose layers face both ways folds together.
        const valleyInPaper = s.up[faceL(h)] === deg >= 0;
        target[h] = (valleyInPaper ? -1 : 1) * Math.abs(deg) * DEG;
      } else {
        // A flat crease folds in the crease-pattern sense: positive is a valley seen from the
        // side that faced up at step 0 (assignment V, a negative solver angle), negative a mountain.
        target[h] = -deg * DEG;
      }
      changed[h] = 1;
      named[h] = 1;
      hit++;
    });
    if (!hit) throw new Error(`shaping fold: no crease of the pattern lies on ${typeof sh.crease === 'string' ? `"${sh.crease}"` : 'the given segment'}`);
  }
  // Keep a little gap at the folds a shaping changed, so stacked layers stay apart.
  for (let h = 0; h < target.length; h++) if (changed[h]) target[h] = Math.max(-Math.PI * 0.985, Math.min(Math.PI * 0.985, target[h]));
  const sim2 = new Sim({ ...simInput(mesh, start, theta0), weldable });
  // A crease the shaping folds almost flat may close, but its moving layer must not swing
  // through the layer it closes onto: the solver alone sees only angles, and a wrapped corner
  // pressed by the paper around it would end on the outer side of its wall.
  for (let h = 0; h < target.length; h++) if (named[h] && Math.abs(target[h]) > (160 * Math.PI) / 180) sim2.setLimit(h, Math.max(Math.PI - 0.002, Math.abs(theta0[h])));
  // Crease angles move whole walls and gussets a long way: those solves ramp in more stages
  // and run until the angles arrive, not only until the sheet slows down.
  const rigid = (shaping as Shaping[]).some((x) => x.kind === 'fold');
  const stages = rigid ? 24 : 8;
  for (let k = 1; k <= stages; k++) {
    for (let h = 0; h < target.length; h++) sim2.setTarget(h, theta0[h] + ((target[h] - theta0[h]) * k) / stages);
    sim2.run(rigid ? 1500 : 600, 1e-4, 150);
  }
  sim2.run(1500, 5e-5, 150);
  if (rigid) for (let k = 0; k < 20 && sim2.angleError() > 0.03; k++) sim2.run(1000, 0, 1000);
  const positions = Float32Array.from(sim2.pos);
  for (const sh of shaping as Shaping[]) if (sh.kind === 'twist') twistRegion(s, mesh.paper, positions, sh);
  for (const sh of shaping as Shaping[]) if (sh.kind === 'stand') standOn(s, mesh.paper, mesh.tris, mesh.faceOf, positions, sh);
  for (const sh of shaping as Shaping[]) if (sh.kind === 'place') placeSheet(s, mesh.paper, mesh.tris, mesh.faceOf, positions, sh);
  return {
    positions,
    tris: mesh.tris,
    faceOf: mesh.faceOf,
    vertexCount: s.V.length,
    paper: mesh.paper,
    strain: sim2.strain(),
    angleError: sim2.angleError(),
    steps: sim2.steps,
    state: s,
  };
}

/**
 * The pose of a flat model whose flaps turn rigidly about creases (shaping kind 'hinge'): the
 * flat stack stays as folded and each flap beyond a named crease turns about that crease's
 * folded line, away from the layers it lay on, until the crease stands at the given angle.
 */
function hingePose(s: FlatState, shaping: Shaping[]): ShapedPose {
  const mesh = stateMesh(s);
  const start = foldedPose(s, mesh);
  const positions = Float32Array.from(start);
  const nV = positions.length / 3;
  // Which turned flap each face belongs to (-1: the flat stack that stays).
  const part = new Array<number>(s.FV.length).fill(-1);
  for (const sh of shaping) {
    if (sh.kind !== 'hinge') continue;
    const segs = creaseSegments(s, sh);
    const onCrease = (e: number) => segs.some(([a, b]) => onSeg(s.V[s.EV[e][0]], a, b) && onSeg(s.V[s.EV[e][1]], a, b));
    // Faces on each side of the crease: connected without crossing it.
    const comp = new Array<number>(s.FV.length).fill(-1);
    const areas: number[] = [];
    for (let f0 = 0; f0 < s.FV.length; f0++) {
      if (comp[f0] >= 0) continue;
      const k = areas.length;
      areas.push(0);
      const stack = [f0];
      comp[f0] = k;
      while (stack.length) {
        const f = stack.pop()!;
        areas[k] += Math.abs(area(s.FV[f].map((v) => s.V[v])));
        s.EF.forEach((F, e) => {
          if (F.length < 2 || !F.includes(f) || onCrease(e)) return;
          const g = F[0] === f ? F[1] : F[0];
          if (comp[g] < 0) {
            comp[g] = k;
            stack.push(g);
          }
        });
      }
    }
    if (areas.length < 2) throw new Error('shaping hinge: the crease does not cut a flap off the paper');
    const flapComp = areas.indexOf(Math.min(...areas));
    const flapFaces = new Set(s.FV.map((_, f) => f).filter((f) => comp[f] === flapComp));
    for (const f of flapFaces) part[f] = shaping.indexOf(sh);
    const verts = new Set<number>();
    for (let t = 0; t < mesh.faceOf.length; t++) if (flapFaces.has(mesh.faceOf[t])) for (let k = 0; k < 3; k++) verts.add(mesh.tris[3 * t + k]);
    // The axis: the folded line of the crease, at the mean height of its vertices.
    const axisVerts = [...verts].filter((v) => v < s.V.length && segs.some(([a, b]) => onSeg(s.V[v], a, b)));
    if (axisVerts.length < 2) throw new Error('shaping hinge: the crease has no length in the folded state');
    const P3 = (v: number) => [start[3 * v], start[3 * v + 1], start[3 * v + 2]];
    let i0 = axisVerts[0], i1 = axisVerts[0], best = -1;
    for (const a of axisVerts)
      for (const b of axisVerts) {
        const d = Math.hypot(start[3 * a] - start[3 * b], start[3 * a + 1] - start[3 * b + 1]);
        if (d > best) {
          best = d;
          i0 = a;
          i1 = b;
        }
      }
    const zAxis = axisVerts.reduce((m, v) => m + start[3 * v + 2], 0) / axisVerts.length;
    const o = [start[3 * i0], start[3 * i0 + 1], zAxis];
    const dl = Math.hypot(start[3 * i1] - o[0], start[3 * i1 + 1] - o[1]);
    const d = [(start[3 * i1] - o[0]) / dl, (start[3 * i1 + 1] - o[1]) / dl, 0];
    // The flap turns away from the layers it lies on: up if it lies above the middle of the model.
    let zf = 0;
    for (const v of verts) zf += start[3 * v + 2] / verts.size;
    let zm = 0;
    for (let v = 0; v < nV; v++) zm += start[3 * v + 2] / nV;
    const up = zf >= zm;
    const turn = (180 - (sh.angle ?? 90)) * DEG;
    // Pick the rotation sense that lifts the flap's centre off the plane on its own side.
    const c = [0, 0, 0];
    for (const v of verts) for (let k = 0; k < 3; k++) c[k] += P3(v)[k] / verts.size;
    const rot = (p: number[], ang: number) => {
      const r = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const dot = r[0] * d[0] + r[1] * d[1] + r[2] * d[2];
      const cr = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
      return [0, 1, 2].map((k) => o[k] + r[k] * cs + cr[k] * sn + d[k] * dot * (1 - cs));
    };
    const probe = rot(c, 0.1)[2] - c[2];
    const sign = (probe > 0) === up ? 1 : -1;
    for (const v of verts) {
      if (axisVerts.includes(v)) continue;
      const q = rot(P3(v), sign * turn);
      for (let k = 0; k < 3; k++) positions[3 * v + k] = q[k];
    }
  }
  for (const sh of shaping) if (sh.kind === 'twist') twistRegion(s, mesh.paper, positions, sh);
  for (const sh of shaping) if (sh.kind === 'stand') standOn(s, mesh.paper, mesh.tris, mesh.faceOf, positions, sh);
  // Faces that keep their places relative to each other (the flat stack, or one turned flap) are
  // a flat-folded state already checked layer by layer; only parts that moved apart can collide.
  const apart = (a: number, b: number) => part[a] === part[b];
  return { positions, tris: mesh.tris, faceOf: mesh.faceOf, vertexCount: s.V.length, paper: mesh.paper, strain: 0, angleError: 0, steps: 0, state: s, apart };
}

/**
 * The pose of a flat stack swollen in place (shaping kind 'puff'): no fold changes and no layer
 * moves past another, so a wrapped stack such as the lucky star keeps its wraps. Each vertex of
 * the puffed faces keeps its place in the outline of their stack (its convex hull in the folded
 * frame), rises with the upper half of the faces over it or sinks with the lower half, most at
 * the centre of the outline, and moves towards the centre by the dent, most in the middle of a
 * side. Within each half the layers keep their order, counted from that half's outer surface.
 */
function puffPose(s: FlatState, puffs: Shaping[]): ShapedPose {
  const base = stateMesh(s);
  const start0 = foldedPose(s, base);
  const zones = puffs.map((sh) => {
    const zone = sh.region ?? sh.flap;
    const faces = zone && zone !== 'sheet' ? facesOfTag(s, zone) : new Set(s.FV.map((_, f) => f));
    if (!faces.size) throw new Error('shaping puff: the region holds no faces');
    return faces;
  });
  // The faces that swell are cut into small triangles, so their middles can rise; a face is flat,
  // so the new points take their folded place from the affine map of their triangle.
  const all = new Set(zones.flatMap((z) => [...z]));
  // Each face is cut into pieces of about the same size, as small as the triangle budget
  // allows: a flat piece sags under the curved surface by its size squared, and layers cut into
  // pieces of different sizes would sag through one another.
  const faceSize = new Map<number, number>();
  for (let t = 0; t < base.faceOf.length; t++) {
    const f = base.faceOf[t];
    if (!all.has(f)) continue;
    for (let k = 0; k < 3; k++) {
      const a = base.paper[base.tris[3 * t + k]], b = base.paper[base.tris[3 * t + ((k + 1) % 3)]];
      faceSize.set(f, Math.max(faceSize.get(f) ?? 0, Math.hypot(a[0] - b[0], a[1] - b[1])));
    }
  }
  const splitAt = (h: number) => (f: number) => Math.max(1, Math.min(PUFF_SPLIT_MAX, Math.ceil((faceSize.get(f) ?? 0) / h)));
  const count = (h: number) => {
    const n = splitAt(h);
    let c = 0;
    for (let t = 0; t < base.faceOf.length; t++) c += all.has(base.faceOf[t]) ? n(base.faceOf[t]) ** 2 : 1;
    return c;
  };
  let hLo = 1e-4, hHi = Math.max(1e-3, ...faceSize.values());
  for (let k = 0; k < 40; k++) {
    const h = Math.sqrt(hLo * hHi);
    if (count(h) > PUFF_TRIANGLES) hLo = h;
    else hHi = h;
  }
  const mesh = subdivide(base, start0, all, splitAt(hHi), true);
  const start = mesh.pos;
  // The swelling is a function of the place in the folded outline, so every layer must start
  // from its exact folded place: the start pose pushes folded edges outwards by the paper's
  // thickness, which would let the layers' heights differ under the steep rim.
  const aff = faceAffines(s);
  for (let t = 0; t < mesh.faceOf.length; t++) {
    const f = mesh.faceOf[t];
    if (!all.has(f)) continue;
    for (let k = 0; k < 3; k++) {
      const v = mesh.tris[3 * t + k];
      const q = applyA(aff[f], mesh.paper[v]);
      start[3 * v] = q[0];
      start[3 * v + 1] = q[1];
    }
  }
  const positions = Float32Array.from(start);
  for (let i = 0; i < puffs.length; i++) {
    const sh = puffs[i];
    const faces = zones[i];
    const verts = new Set<number>();
    for (let t = 0; t < mesh.faceOf.length; t++) if (faces.has(mesh.faceOf[t])) for (let k = 0; k < 3; k++) verts.add(mesh.tris[3 * t + k]);
    const hull = convexHull([...verts].map((v): Vec2 => [start[3 * v], start[3 * v + 1]]));
    if (hull.length < 3) throw new Error('shaping puff: the region has no area in the folded state');
    const c = hull.reduce((a, p) => [a[0] + p[0] / hull.length, a[1] + p[1] / hull.length], [0, 0]);
    const radii = hull.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]));
    const H = (sh.height ?? 0.35) * (radii.reduce((a, r) => a + r, 0) / radii.length);
    const dent = sh.dent ?? 0.25;
    let zlo = Infinity, zhi = -Infinity;
    for (const v of verts) {
      zlo = Math.min(zlo, start[3 * v + 2]);
      zhi = Math.max(zhi, start[3 * v + 2]);
    }
    const zmid = (zlo + zhi) / 2;
    const lv = stackLevels(s, mesh, faces, start);
    // The surface rises as H (1 - t²) with t from 0 at the centre to 1 at the outline. A small
    // triangle is flat, so it sags under that curve by up to curvature × size² / 8; faces cut
    // into triangles of other sizes sag differently, and the layers of a side keep a gap larger
    // than that sag, so none passes through the one above it.
    let apothem = Infinity;
    for (let k = 0; k < hull.length; k++) apothem = Math.min(apothem, segDistance(c, hull[k], hull[(k + 1) % hull.length]));
    let size = 0;
    for (let t = 0; t < mesh.faceOf.length; t++) {
      if (!faces.has(mesh.faceOf[t])) continue;
      for (let k = 0; k < 3; k++) {
        const a = mesh.tris[3 * t + k], b = mesh.tris[3 * t + ((k + 1) % 3)];
        size = Math.max(size, Math.hypot(start[3 * a] - start[3 * b], start[3 * a + 1] - start[3 * b + 1]));
      }
    }
    const sag = ((2 * H) / (apothem * apothem)) * ((size * size) / 8);
    const MIN_W = 0.5;
    const gap = Math.max((0.1 * H) / (lv.deepest + 1), (0.25 * sag) / MIN_W);
    const squash = gap * (lv.deepest + 1);
    // Each face keeps its own points, so every layer takes its place in the stack under it; the
    // swelling ends at the outline (w = 0), where the layers close up to half their gaps.
    const rise = (v: number, w: number) => zmid + w * lv.side.get(v)! * H + Math.max(w, MIN_W) * (lv.side.get(v)! * squash - lv.depth.get(v)! * gap);
    // How far out a point lies, 0 at the centre and 1 on the outline: the largest of its
    // distances towards each side of the outline over that side's distance from the centre,
    // blended (a p-norm) so the surface has no ridge along the corner directions, where the
    // flat pieces of layers cut differently would sag through one another.
    const sides = hull.map((a, k) => {
      const b = hull[(k + 1) % hull.length];
      let n: Vec2 = [b[1] - a[1], a[0] - b[0]];
      const l = Math.hypot(n[0], n[1]) || 1;
      n = [n[0] / l, n[1] / l];
      let dist = n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]);
      if (dist < 0) {
        n = [-n[0], -n[1]];
        dist = -dist;
      }
      return { n, dist: Math.max(dist, 1e-12) };
    });
    const P_NORM = 6;
    const outward = (d: Vec2) => Math.min(1, sides.reduce((a, e) => a + Math.max(0, (e.n[0] * d[0] + e.n[1] * d[1]) / e.dist) ** P_NORM, 0) ** (1 / P_NORM));
    // The corner directions of the outline, for the dent.
    const cornerAng = hull.map((p) => Math.atan2(p[1] - c[1], p[0] - c[0]));
    for (const v of verts) {
      const d: Vec2 = [start[3 * v] - c[0], start[3 * v + 1] - c[1]];
      const r = Math.hypot(d[0], d[1]);
      if (r < 1e-12) {
        positions[3 * v + 2] = rise(v, 1);
        continue;
      }
      const ang = Math.atan2(d[1], d[0]);
      // The outline's edge in this direction: the hull edge whose corner angles bracket it.
      let R = r;
      let side = 0;
      for (let i = 0; i < hull.length; i++) {
        const a = hull[i], b = hull[(i + 1) % hull.length];
        const hit = rayHit(c, [d[0] / r, d[1] / r], a, b);
        if (hit === null) continue;
        R = Math.max(hit, 1e-12);
        // How far from the nearer corner along the side, 0 at a corner and 1 in the middle.
        const span = angleBetween(cornerAng[i], cornerAng[(i + 1) % hull.length]);
        const off = Math.min(angleBetween(cornerAng[i], ang), angleBetween(ang, cornerAng[(i + 1) % hull.length]));
        side = span > 1e-9 ? Math.min(1, (2 * off) / span) : 0;
        break;
      }
      const t = Math.min(1, r / R);
      const k = 1 - dent * side * t;
      positions[3 * v] = c[0] + d[0] * k;
      positions[3 * v + 1] = c[1] + d[1] * k;
      // The layers keep their order but close up to a thin core, so the swelling, not the layer
      // gaps of the flat view, gives the stack its thickness.
      const u = outward(d);
      positions[3 * v + 2] = rise(v, 1 - u * u);
    }
  }
  return { positions, tris: Uint32Array.from(mesh.tris), faceOf: Uint32Array.from(mesh.faceOf), vertexCount: s.V.length, paper: mesh.paper, strain: 0, angleError: 0, steps: 0, state: s, curved: true };
}

/**
 * Where every vertex of the swelling faces lies in its stack, the same for all points of a face
 * (each face of a puff keeps its own points). `side` is 1 when fewer faces of the region lie
 * above the face than below it, otherwise -1; `depth` (signed by the side) is the longest chain
 * of overlapping faces between it and that side's outer surface. One level per face keeps every
 * overlapping pair in its order wherever inner layers begin or end (a waterbomb's tucked
 * flaps), so no inner layer rises through an outer one.
 */
function stackLevels(s: FlatState, mesh: { tris: ArrayLike<number>; faceOf: ArrayLike<number> }, faces: Set<number>, pos: ArrayLike<number>): { side: Map<number, number>; depth: Map<number, number>; deepest: number } {
  const polys = new Map<number, Vec2[]>();
  for (const f of faces) polys.set(f, s.FV[f].map((v) => s.Vf[v]));
  // Faces directly above one another, sampled at the middle of every small triangle.
  const over = new Map<number, Set<number>>();
  const under = new Map<number, Set<number>>();
  for (const f of faces) {
    over.set(f, new Set());
    under.set(f, new Set());
  }
  for (let t = 0; t < mesh.faceOf.length; t++) {
    if (!faces.has(mesh.faceOf[t])) continue;
    const ids = [mesh.tris[3 * t], mesh.tris[3 * t + 1], mesh.tris[3 * t + 2]];
    const c: Vec2 = [0, 1].map((k) => ids.reduce((a, v) => a + pos[3 * v + k], 0) / 3) as Vec2;
    const stack = [...faces].filter((g) => g === mesh.faceOf[t] || pointInPolygon(c, polys.get(g)!)).sort((a, b) => s.z[a] - s.z[b]);
    for (let i = 0; i + 1 < stack.length; i++) {
      over.get(stack[i])!.add(stack[i + 1]);
      under.get(stack[i + 1])!.add(stack[i]);
    }
  }
  // The layer order of the state names the pairs that overlap anywhere, also in slivers the
  // samples miss.
  for (const [f, g] of s.orders) {
    if (!faces.has(f) || !faces.has(g)) continue;
    const [lo, hi] = s.z[f] < s.z[g] ? [f, g] : [g, f];
    over.get(lo)!.add(hi);
    under.get(hi)!.add(lo);
  }
  const order = [...faces].sort((a, b) => s.z[b] - s.z[a]);
  const fromTop = new Map<number, number>();
  for (const f of order) fromTop.set(f, Math.max(-1, ...[...over.get(f)!].map((g) => fromTop.get(g)!)) + 1);
  const fromBottom = new Map<number, number>();
  for (const f of [...order].reverse()) fromBottom.set(f, Math.max(-1, ...[...under.get(f)!].map((g) => fromBottom.get(g)!)) + 1);
  const faceSide = new Map<number, number>();
  let deepest = 0;
  for (const f of faces) {
    const up = fromTop.get(f)! <= fromBottom.get(f)!;
    faceSide.set(f, up ? 1 : -1);
    deepest = Math.max(deepest, up ? fromTop.get(f)! : fromBottom.get(f)!);
  }
  const side = new Map<number, number>();
  const depth = new Map<number, number>();
  for (let t = 0; t < mesh.faceOf.length; t++) {
    const f = mesh.faceOf[t];
    if (!faces.has(f)) continue;
    for (let k = 0; k < 3; k++) {
      const v = mesh.tris[3 * t + k];
      side.set(v, faceSide.get(f)!);
      depth.set(v, faceSide.get(f)! > 0 ? fromTop.get(f)! : -fromBottom.get(f)!);
    }
  }
  return { side, depth, deepest };
}

/** The most pieces an edge of a swelling triangle is cut into, and the triangles a puff may use in all (the player's budget is 4000). */
const PUFF_SPLIT_MAX = 16;
const PUFF_TRIANGLES = 3600;

/**
 * The mesh with every triangle of `faces` cut into n × n triangles (n may differ by face). Points are shared by paper
 * position, so neighbouring triangles stay joined; the first vertices are the mesh's own.
 */
function subdivide(m: { paper: Vec2[]; tris: Uint32Array; faceOf: Uint32Array }, pos: ArrayLike<number>, faces: Set<number>, split: number | ((f: number) => number), apart = false): { paper: Vec2[]; tris: number[]; faceOf: number[]; pos: number[] } {
  const paper = [...m.paper];
  const P = Array.from(pos);
  const index = new Map<string, number>();
  // Apart: every face keeps its own points, so faces of different layers that meet at a fold can
  // stand at their own heights; a mesh vertex stays with the first face that uses it.
  let face = -1;
  const keyOf = (p: Vec2) => `${apart ? face + ':' : ''}${p[0].toFixed(9)},${p[1].toFixed(9)}`;
  if (!apart) paper.forEach((p, i) => index.set(keyOf(p), i));
  const owner = new Map<number, number>();
  const own = (v: number): number => {
    if (!apart) return v;
    const k = keyOf(m.paper[v]);
    const hit = index.get(k);
    if (hit !== undefined) return hit;
    let out = v;
    if (owner.has(v)) {
      out = paper.length;
      paper.push(m.paper[v]);
      for (let d = 0; d < 3; d++) P.push(P[3 * v + d]);
    } else owner.set(v, face);
    index.set(k, out);
    return out;
  };
  const tris: number[] = [];
  const faceOf: number[] = [];
  for (let t = 0; t < m.faceOf.length; t++) {
    const [a, b, c] = [m.tris[3 * t], m.tris[3 * t + 1], m.tris[3 * t + 2]];
    if (!faces.has(m.faceOf[t])) {
      tris.push(a, b, c);
      faceOf.push(m.faceOf[t]);
      continue;
    }
    face = m.faceOf[t];
    const n = typeof split === 'number' ? split : split(face);
    // Barycentric grid point (i, j): i steps towards b, j towards c.
    const at = (i: number, j: number): number => {
      if (i === 0 && j === 0) return own(a);
      if (i === n && j === 0) return own(b);
      if (i === 0 && j === n) return own(c);
      const wa = (n - i - j) / n, wb = i / n, wc = j / n;
      const q: Vec2 = [wa * m.paper[a][0] + wb * m.paper[b][0] + wc * m.paper[c][0], wa * m.paper[a][1] + wb * m.paper[b][1] + wc * m.paper[c][1]];
      const k = keyOf(q);
      const hit = index.get(k);
      if (hit !== undefined) return hit;
      const v = paper.length;
      paper.push(q);
      for (let d = 0; d < 3; d++) P.push(wa * P[3 * a + d] + wb * P[3 * b + d] + wc * P[3 * c + d]);
      index.set(k, v);
      return v;
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; i + j < n; j++) {
        tris.push(at(i, j), at(i + 1, j), at(i, j + 1));
        faceOf.push(m.faceOf[t]);
        if (i + j < n - 1) {
          tris.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
          faceOf.push(m.faceOf[t]);
        }
      }
  }
  return { paper, tris, faceOf, pos: P };
}

/** The distance along the ray from `o` in direction `d` (a unit vector) to the segment a–b, or null when it misses. */
function rayHit(o: Vec2, d: Vec2, a: Vec2, b: Vec2): number | null {
  const ex = b[0] - a[0], ey = b[1] - a[1];
  const den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-15) return null;
  const wx = a[0] - o[0], wy = a[1] - o[1];
  const t = (wx * ey - wy * ex) / den;
  const u = (wx * d[1] - wy * d[0]) / den;
  return t > 0 && u >= -1e-9 && u <= 1 + 1e-9 ? t : null;
}

/** The angle from a to b counter-clockwise, in [0, 2π). */
function angleBetween(a: number, b: number): number {
  const x = (b - a) % (2 * Math.PI);
  return x < 0 ? x + 2 * Math.PI : x;
}

/** The convex hull of points, counter-clockwise (monotone chain). */
function convexHull(pts: Vec2[]): Vec2[] {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Vec2[] = [];
  for (const p of P) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 1e-12) lo.pop();
    lo.push(p);
  }
  const hi: Vec2[] = [];
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 1e-12) hi.pop();
    hi.push(p);
  }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

const CONE_SEGMENTS = 32;

interface StripAxis {
  /** The middle of the strip's end that joins the rest of the model, in the folded frame. */
  base: Vec2;
  /** Unit direction along the strip, away from the rest of the model. */
  dir: Vec2;
  len: number;
  /** Half the strip's width. */
  half: number;
  /** +1 when the strip lies on top of the paper under it (the cone rises towards the viewer), -1 below. */
  side: 1 | -1;
}

/** The axis of a strip lying flat that starts at `start` (a line across it) and runs away from it. */
function stripAxis(s: FlatState, faces: Set<number>, start: Line): StripAxis {
  if (!faces.size) throw new Error('shaping cone: the region holds no paper');
  const pts: Vec2[] = [];
  for (const f of faces) for (const v of s.FV[f]) pts.push(s.Vf[v]);
  const n = Math.hypot(start.d[0], start.d[1]);
  const e0: Vec2 = [start.d[0] / n, start.d[1] / n];
  let dir: Vec2 = [-e0[1], e0[0]];
  const along = (p: Vec2) => (p[0] - start.p[0]) * dir[0] + (p[1] - start.p[1]) * dir[1];
  const mean = pts.reduce((t, p) => t + along(p), 0) / pts.length;
  if (mean < 0) dir = [-dir[0], -dir[1]];
  const e: Vec2 = [-dir[1], dir[0]];
  const across = (p: Vec2) => (p[0] - start.p[0]) * e[0] + (p[1] - start.p[1]) * e[1];
  const len = Math.max(...pts.map(along));
  const a0 = Math.min(...pts.map(across));
  const a1 = Math.max(...pts.map(across));
  const mid = (a0 + a1) / 2;
  const base: Vec2 = [start.p[0] + e[0] * mid, start.p[1] + e[1] * mid];
  // Above or below the paper it lies on: compare stacking ranks with the faces it overlaps.
  const others = s.FV.map((_, f) => f).filter((f) => !faces.has(f));
  let above = 0;
  let below = 0;
  for (const f of faces)
    for (const g of others) {
      const q = interiorPoint(s.FV[g].map((v) => s.Vf[v]));
      if (!pointInPolygon(q, s.FV[f].map((v) => s.Vf[v]))) continue;
      if (s.z[f] > s.z[g]) above++;
      else below++;
    }
  return { base, dir, len, half: (a1 - a0) / 2, side: below > above ? -1 : 1 };
}

interface ConeMesh {
  paper: Vec2[];
  tris: number[];
  faceOf: number[];
  pos: number[];
}

/**
 * Cuts the triangles of a strip into pieces CONE_SEGMENTS times shorter along its axis, so the
 * strip can be wound smoothly. The new vertices take the height of their face in the pose.
 */
function refineStrip(s: FlatState, m: ConeMesh, faces: Set<number>, ax: StripAxis): ConeMesh {
  const aff = faceAffines(s);
  const key = (p: Vec2) => `${Math.round(p[0] * 1e9)},${Math.round(p[1] * 1e9)}`;
  const index = new Map<string, number>();
  m.paper.forEach((p, i) => index.set(key(p), i));
  const out: ConeMesh = { paper: [...m.paper], tris: [], faceOf: [], pos: [...m.pos] };
  const step = ax.len / CONE_SEGMENTS;
  for (let t = 0; t < m.faceOf.length; t++) {
    const f = m.faceOf[t];
    const ids = [m.tris[3 * t], m.tris[3 * t + 1], m.tris[3 * t + 2]];
    if (!faces.has(f)) {
      out.tris.push(...ids);
      out.faceOf.push(f);
      continue;
    }
    const z = (ids.reduce((a, i) => a + m.pos[3 * i + 2], 0)) / 3;
    const u = (p: Vec2) => {
      const q = applyA(aff[f], p);
      return ((q[0] - ax.base[0]) * ax.dir[0] + (q[1] - ax.base[1]) * ax.dir[1]) / step;
    };
    const tri = ids.map((i) => m.paper[i]);
    const us = tri.map(u);
    const lo = Math.floor(Math.min(...us) + 1e-9);
    const hi = Math.ceil(Math.max(...us) - 1e-9);
    for (let k = lo; k < hi; k++) {
      let poly = clipHalf(tri, u, k, 1);
      poly = clipHalf(poly, u, k + 1, -1);
      if (poly.length < 3) continue;
      const vid = poly.map((p) => {
        const kk = key(p);
        let i = index.get(kk);
        if (i === undefined) {
          i = out.paper.length;
          index.set(kk, i);
          out.paper.push(p);
          const q = applyA(aff[f], p);
          out.pos.push(q[0], q[1], z);
        }
        return i;
      });
      for (let j = 1; j + 1 < vid.length; j++) {
        if (vid[0] === vid[j] || vid[j] === vid[j + 1] || vid[0] === vid[j + 1]) continue;
        out.tris.push(vid[0], vid[j], vid[j + 1]);
        out.faceOf.push(f);
      }
    }
  }
  return out;
}

/** Keeps the part of a convex polygon where sign·(u − c) ≥ 0 (u affine on the plane). */
function clipHalf(poly: Vec2[], u: (p: Vec2) => number, c: number, sign: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = sign * (u(a) - c);
    const db = sign * (u(b) - c);
    if (da >= -1e-12) out.push(a);
    if ((da > 1e-12 && db < -1e-12) || (da < -1e-12 && db > 1e-12)) {
      const k = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out;
}

/**
 * Winds a strip end into a cone after the solve: the strip runs round an axis that stands on
 * the sheet beside the strip's base, rising and narrowing with every turn, and its width lies
 * along the cone's slant, so the turns sit one above the other without crossing.
 */
function windCone(s: FlatState, mesh: ConeMesh, pos: Float32Array, sh: Shaping, ax: StripAxis): void {
  const paper = mesh.paper;
  const faces = facesOfTag(s, sh.region ?? sh.flap);
  const turns = sh.turns ?? 2;
  const H = sh.height ?? ax.half * 2 * (turns + 1) * 1.3;
  // The radius at the base: the strip's length is spent on the turns of a narrowing circle.
  const r0 = ax.len / (Math.PI * turns);
  const e: Vec2 = [-ax.dir[1], ax.dir[0]];
  // The flat frame of the mesh: the start pose keeps the sheet in z = 0 up to the layer gaps.
  // The vertices of the strip: those of the triangles of its faces.
  // Their folded positions come from the face each triangle belongs to, so points on the
  // sheet's edge are found as well.
  const inside = paper.map(() => false);
  const folded: (Vec2 | null)[] = paper.map(() => null);
  const aff = faceAffines(s);
  for (let t = 0; t < mesh.faceOf.length; t++) {
    const f = mesh.faceOf[t];
    if (!faces.has(f)) continue;
    for (let k = 0; k < 3; k++) {
      const v = mesh.tris[3 * t + k];
      inside[v] = true;
      folded[v] ??= applyA(aff[f], paper[v]);
    }
  }
  // The axis of the cone stands beside the base, on the side of +e, so the strip starts along dir.
  const A: Vec2 = [ax.base[0] + e[0] * r0, ax.base[1] + e[1] * r0];
  const z0 = (() => {
    let z = 0;
    let n = 0;
    paper.forEach((_, i) => {
      if (!inside[i]) return;
      z += pos[3 * i + 2];
      n++;
    });
    return n ? z / n : 0;
  })();
  // The cone rises clear of every layer of the model before it winds, so its turns pass over
  // the knot and the neighbouring strips.
  let top = -Infinity;
  for (let i = 0; i < paper.length; i++) top = Math.max(top, ax.side * mesh.pos[3 * i + 2]);
  const clear = top - ax.side * z0 + 3 * GAP;
  const blend = 3 / CONE_SEGMENTS;
  paper.forEach((_, i) => {
    if (!inside[i]) return;
    const q = folded[i];
    if (!q) return;
    const u = (q[0] - ax.base[0]) * ax.dir[0] + (q[1] - ax.base[1]) * ax.dir[1];
    const v = (q[0] - ax.base[0]) * e[0] + (q[1] - ax.base[1]) * e[1];
    const t = Math.max(0, Math.min(1, u / ax.len));
    if (t <= 1e-9) return;
    // The layers of a doubled strip keep their distance along the cone's normal: the upper
    // layer winds outside.
    const lift = (pos[3 * i + 2] - z0) * ax.side * 1.5;
    const r = r0 * (1 - 0.85 * t);
    // Angle measured from -e (the base lies at A - r0·e), turning towards dir.
    const phi = 2 * Math.PI * turns * t * (1 - 0.425 * t) / (1 - 0.425);
    const rx = -e[0] * Math.cos(phi) + ax.dir[0] * Math.sin(phi);
    const ry = -e[1] * Math.cos(phi) + ax.dir[1] * Math.sin(phi);
    const h = H * t;
    // The width lies along the slant: outward-down at -v, inward-up at +v.
    const slant = Math.hypot(r0, H) || 1;
    const sx = (-rx * r0) / slant;
    const sy = (-ry * r0) / slant;
    const sz = H / slant;
    const nr = H / slant;
    const nz = r0 / slant;
    let x = A[0] + rx * (r + nr * lift) + sx * v;
    let y = A[1] + ry * (r + nr * lift) + sy * v;
    let z = z0 + ax.side * (clear + h + sz * (v + ax.half) + nz * lift);
    if (t < blend) {
      // The first segment joins the flat strip to the first turn.
      const k = t / blend;
      x = pos[3 * i] * (1 - k) + x * k;
      y = pos[3 * i + 1] * (1 - k) + y * k;
      z = pos[3 * i + 2] * (1 - k) + z * k;
    }
    pos[3 * i] = x;
    pos[3 * i + 1] = y;
    pos[3 * i + 2] = z;
  });
}

/** Turns the vertices of a region about its own axis (hinge → tip) by `deg`. */
function twistRegion(s: FlatState, paper: Vec2[], pos: Float32Array, sh: Shaping): void {
  const name = sh.region ?? sh.flap;
  const tag = name ? s.tags[name] : undefined;
  if (!tag || (tag.kind !== 'flap' && tag.kind !== 'region')) throw new Error(`shaping twist: no flap or region tagged "${name}"`);
  const inside = paper.map((p) => tag.polys.some((poly) => pointInPolygon(p, poly)));
  const idx = inside.flatMap((b, i) => (b ? [i] : []));
  if (idx.length < 2) return;
  // Axis: from the region's vertex nearest to the rest of the sheet to its farthest vertex.
  const c = [0, 0, 0];
  for (const i of idx) for (let k = 0; k < 3; k++) c[k] += pos[3 * i + k] / idx.length;
  let far = idx[0];
  let fd = -1;
  for (const i of idx) {
    const d = (pos[3 * i] - c[0]) ** 2 + (pos[3 * i + 1] - c[1]) ** 2 + (pos[3 * i + 2] - c[2]) ** 2;
    if (d > fd) {
      fd = d;
      far = i;
    }
  }
  const ax = [pos[3 * far] - c[0], pos[3 * far + 1] - c[1], pos[3 * far + 2] - c[2]];
  const al = Math.sqrt(ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2) || 1;
  const [ux, uy, uz] = [ax[0] / al, ax[1] / al, ax[2] / al];
  const th = (sh.deg ?? sh.angle ?? 30) * DEG;
  const co = Math.cos(th), si = Math.sin(th);
  for (const i of idx) {
    const x = pos[3 * i] - c[0], y = pos[3 * i + 1] - c[1], z = pos[3 * i + 2] - c[2];
    const d = ux * x + uy * y + uz * z;
    // Rodrigues' rotation formula.
    const cx = uy * z - uz * y, cy = uz * x - ux * z, cz = ux * y - uy * x;
    pos[3 * i] = c[0] + x * co + cx * si + ux * d * (1 - co);
    pos[3 * i + 1] = c[1] + y * co + cy * si + uy * d * (1 - co);
    pos[3 * i + 2] = c[2] + z * co + cz * si + uz * d * (1 - co);
  }
}

function onSeg(q: Vec2, a: Vec2, b: Vec2, eps = 1e-7): boolean {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  if (l < 1e-12) return false;
  if (Math.abs((dx * (q[1] - a[1]) - dy * (q[0] - a[0])) / l) > eps) return false;
  const t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (l * l);
  return t > -eps && t < 1 + eps;
}

/** The paper segments a fold shaping names: the creases with its tag, or one paper segment. */
function creaseSegments(s: FlatState, sh: Shaping): [Vec2, Vec2][] {
  const c = sh.crease;
  if (!c) throw new Error('shaping fold needs a crease (a tag or { from, to })');
  if (typeof c === 'string') {
    const segs = s.creases.filter((x) => creaseHas(x, c)).map((x): [Vec2, Vec2] => [x.a, x.b]);
    if (!segs.length) throw new Error(`shaping fold: no crease tagged "${c}"`);
    return segs;
  }
  const a = paperPoint(s, c.from);
  const b = paperPoint(s, c.to);
  if (!a || !b) throw new Error('shaping fold: the segment ends must be paper points');
  return [[a, b]];
}

/**
 * Turns the pose so that the model stands: by default on the face holding paper point `at`
 * (that face lies in the plane z = 0 and the rest of the model is above it); with `on`, on
 * three paper points that end on the ground (a tube or fins resting on their bottom edges);
 * with `up`, so that the paper segment from → to ends vertical, pointing up, and the lowest
 * point of the model touches the ground. The model stays over the spot where it lay.
 */
function standOn(s: FlatState, paper: Vec2[], tris: Uint32Array, faceOf: Uint32Array, pos: Float32Array, sh: Shaping): void {
  const P3 = (i: number): [number, number, number] => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
  // Where a paper point is in the pose: inside the triangle that holds it, by its barycentric weights.
  const at3 = (ref: PointRef, what: string): [number, number, number] => {
    const q = paperPoint(s, ref);
    if (!q) throw new Error(`shaping stand: ${what} must be a paper point`);
    for (let t = 0; t < faceOf.length; t++) {
      const [ia, ib, ic] = [0, 1, 2].map((k) => tris[3 * t + k]);
      const [a, b, c] = [paper[ia], paper[ib], paper[ic]];
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(d) < 1e-14) continue;
      const wa = ((b[1] - c[1]) * (q[0] - c[0]) + (c[0] - b[0]) * (q[1] - c[1])) / d;
      const wb = ((c[1] - a[1]) * (q[0] - c[0]) + (a[0] - c[0]) * (q[1] - c[1])) / d;
      const wc = 1 - wa - wb;
      if (wa < -1e-9 || wb < -1e-9 || wc < -1e-9) continue;
      const [A, B, C] = [P3(ia), P3(ib), P3(ic)];
      return [0, 1, 2].map((k) => wa * A[k] + wb * B[k] + wc * C[k]) as [number, number, number];
    }
    throw new Error(`shaping stand: ${what} is not on the paper`);
  };
  const sub3 = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const cross = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const unit = (v: number[]) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    if (l < 1e-12) throw new Error('shaping stand: the given points do not fix a direction (they coincide or lie on one line)');
    return v.map((x) => x / l);
  };
  const N = pos.length / 3;
  const mine = sheetMask(s, paper, sh.sheet);
  const c = [0, 0, 0];
  let cnt = 0;
  for (let i = 0; i < N; i++) if (mine(i)) { for (let k = 0; k < 3; k++) c[k] += pos[3 * i + k]; cnt++; }
  if (!cnt) throw new Error(`shaping stand: the model has no sheet ${sh.sheet}`);
  for (let k = 0; k < 3; k++) c[k] /= cnt;
  // n: the direction that ends as +z; ground: a point that ends at z = 0 (undefined: the lowest point).
  let n: number[];
  let ground: number[] | undefined;
  if (sh.up) {
    n = unit(sub3(at3(sh.up.to, '`up.to`'), at3(sh.up.from, '`up.from`')));
  } else {
    let A: number[], B: number[], C: number[];
    if (sh.on) {
      if (sh.on.length !== 3) throw new Error('shaping stand: `on` takes three paper points');
      [A, B, C] = sh.on.map((r, i) => at3(r, `on[${i}]`));
    } else {
      if (!sh.at) throw new Error('shaping stand needs a paper point `at`, three points `on` or a segment `up`');
      const q = paperPoint(s, sh.at);
      if (!q) throw new Error('shaping stand: `at` must be a paper point');
      let tri = -1;
      for (let t = 0; t < faceOf.length && tri < 0; t++) {
        const poly = [0, 1, 2].map((k) => paper[tris[3 * t + k]]);
        if (pointInPolygon(q, poly) || pointInPolygon(q, poly.slice().reverse())) tri = t;
      }
      if (tri < 0) throw new Error('shaping stand: `at` is not on the paper');
      [A, B, C] = [0, 1, 2].map((k) => P3(tris[3 * tri + k]));
    }
    n = unit(cross(sub3(B, A), sub3(C, A)));
    // The model must end above the ground plane: its centroid lies on the side the new +z points to.
    if ((c[0] - A[0]) * n[0] + (c[1] - A[1]) * n[1] + (c[2] - A[2]) * n[2] < 0) n = n.map((x) => -x);
    ground = A;
  }
  // Rotation taking n to +z (Rodrigues about n × z).
  const ax = [n[1], -n[0], 0];
  const sn = Math.hypot(ax[0], ax[1]);
  const co = n[2];
  const rot = (p: number[]): number[] => {
    if (sn < 1e-12) return co > 0 ? p : [p[0], -p[1], -p[2]];
    const k = [ax[0] / sn, ax[1] / sn, 0];
    const d = k[0] * p[0] + k[1] * p[1];
    const cr = [k[1] * p[2], -k[0] * p[2], k[0] * p[1] - k[1] * p[0]];
    return [0, 1, 2].map((i) => p[i] * co + cr[i] * sn + k[i] * d * (1 - co));
  };
  const out: number[][] = [];
  for (let i = 0; i < N; i++) out.push(rot([pos[3 * i] - c[0], pos[3 * i + 1] - c[1], pos[3 * i + 2] - c[2]]));
  const z0 = ground ? rot(sub3(ground, c))[2] : Math.min(...out.filter((_, i) => mine(i)).map((p) => p[2]));
  for (let i = 0; i < N; i++) {
    if (!mine(i)) continue;
    pos[3 * i] = out[i][0] + c[0];
    pos[3 * i + 1] = out[i][1] + c[1];
    pos[3 * i + 2] = out[i][2] - z0;
  }
}

/** Which mesh vertices belong to sheet `k` of a multi-sheet model (every vertex when `k` is not given). */
function sheetMask(s: FlatState, paper: Vec2[], k: number | undefined): (i: number) => boolean {
  if (k === undefined) return () => true;
  if (!s.pieces || k < 0 || k >= s.pieces.length) throw new Error(`shaping: the model has no sheet ${k}`);
  // Sheet k's paper coordinates are shifted by k × SHEET_GAP along x (sheet.ts); every sheet is at
  // most 1 wide, so the boundary between two sheets lies halfway across the gap between them.
  return (i) => Math.floor((paper[i][0] + (SHEET_GAP - 1) / 2) / SHEET_GAP) === k;
}

/** Where a paper point is in the pose: inside the mesh triangle that holds it, by its barycentric weights. */
function poseAt(s: FlatState, paper: Vec2[], tris: Uint32Array, faceOf: Uint32Array, pos: Float32Array, ref: PointRef, what: string): [number, number, number] {
  const q = paperPoint(s, ref);
  if (!q) throw new Error(`shaping place: ${what} must be a paper point`);
  for (let t = 0; t < faceOf.length; t++) {
    const [ia, ib, ic] = [0, 1, 2].map((k) => tris[3 * t + k]);
    const [a, b, c] = [paper[ia], paper[ib], paper[ic]];
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(d) < 1e-14) continue;
    const wa = ((b[1] - c[1]) * (q[0] - c[0]) + (c[0] - b[0]) * (q[1] - c[1])) / d;
    const wb = ((c[1] - a[1]) * (q[0] - c[0]) + (a[0] - c[0]) * (q[1] - c[1])) / d;
    const wc = 1 - wa - wb;
    if (wa < -1e-9 || wb < -1e-9 || wc < -1e-9) continue;
    return [0, 1, 2].map((k) => wa * pos[3 * ia + k] + wb * pos[3 * ib + k] + wc * pos[3 * ic + k]) as [number, number, number];
  }
  throw new Error(`shaping place: ${what} is not on the paper`);
}

/** Turns one sheet of the pose about the vertical through its paper point `from` and moves it so `from` lands on `to` plus `offset`. */
function placeSheet(s: FlatState, paper: Vec2[], tris: Uint32Array, faceOf: Uint32Array, pos: Float32Array, sh: Shaping): void {
  if (sh.sheet === undefined || !sh.move) throw new Error('shaping place needs a `sheet` and a `move` from one paper point to another');
  const mine = sheetMask(s, paper, sh.sheet);
  const from = poseAt(s, paper, tris, faceOf, pos, sh.move.from, '`move.from`');
  const to = poseAt(s, paper, tris, faceOf, pos, sh.move.to, '`move.to`');
  const off = sh.move.offset ?? [0, 0, 0];
  const t = ((sh.move.turn ?? 0) * Math.PI) / 180;
  const [co, sn] = [Math.cos(t), Math.sin(t)];
  for (let i = 0; i < pos.length / 3; i++) {
    if (!mine(i)) continue;
    const x = pos[3 * i] - from[0], y = pos[3 * i + 1] - from[1];
    pos[3 * i] = to[0] + off[0] + x * co - y * sn;
    pos[3 * i + 1] = to[1] + off[1] + x * sn + y * co;
    pos[3 * i + 2] += to[2] + off[2] - from[2];
  }
}
