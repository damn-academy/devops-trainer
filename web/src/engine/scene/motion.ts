// Pure logic of the engine: place the objects of a frame, compare two frames
// by key and pick a motion for every change from the table of meanings.
// No DOM here, so the tests run it directly.

import type { Box, Change, KindDef, MotionKind, Obj, Placed, Pt, World } from './types';

/** How long each motion lasts on screen, in ms (300–900 ms; drain follows the model clock). */
export const DURATION: Record<MotionKind, number> = {
  flight: 700,
  detach: 900,
  fall: 850,
  tilt: 600,
  rupture: 550,
  stamp: 380,
  flash: 360,
  shake: 450,
  layer: 420,
  leave: 360,
  grow: 650,
  drain: 650,
  pulse: 500,
  spin: 600,
  none: 0,
};

/** Each step of `seq` waits this long, so a cause moves before its effect. */
export const SEQ_MS = 320;

export type Kinds = Record<string, KindDef>;

/** Resolve positions: free objects first, then the ones sitting on anchors of others (also nested). */
export function place(objs: Obj[], kinds: Kinds): Map<string, Placed> {
  const out = new Map<string, Placed>();
  const def = (o: Obj) => kinds[o.kind];
  const base = (o: Obj): Placed => {
    const d = def(o);
    return { ...o, x: o.x ?? 0, y: o.y ?? 0, w: o.w ?? d?.size[0] ?? 40, h: o.h ?? d?.size[1] ?? 40 };
  };
  let rest = [...objs];
  for (let pass = 0; pass < 4 && rest.length; pass++) {
    const later: Obj[] = [];
    for (const o of rest) {
      if (!o.at) {
        out.set(o.key, withLean(base(o), kinds));
        continue;
      }
      const [parentKey, anchor] = splitAt(o.at);
      const parent = out.get(parentKey);
      if (!parent) {
        later.push(o);
        continue;
      }
      const a = def(parent)?.anchors?.(parent)?.[anchor];
      const p = base(o);
      if (a) {
        // On an anchor, x and y are an offset from it.
        p.x = parent.x + a[0] + (o.x ?? 0);
        p.y = parent.y + a[1] + (o.y ?? 0);
      }
      // A child leans with its parent around the parent's pivot.
      const own = def(o)?.lean?.(p) ?? null;
      if (parent.lean && !own) {
        const abs: Pt = [parent.x + parent.lean.pivot[0], parent.y + parent.lean.pivot[1]];
        p.lean = { deg: parent.lean.deg, pivot: [abs[0] - p.x, abs[1] - p.y] };
      } else p.lean = own;
      out.set(o.key, p);
    }
    rest = later;
  }
  // Unresolved anchors: keep the object where its x, y say.
  for (const o of rest) out.set(o.key, withLean(base(o), kinds));
  return out;
}

function withLean(p: Placed, kinds: Kinds): Placed {
  p.lean = kinds[p.kind]?.lean?.(p) ?? null;
  return p;
}

export function splitAt(at: string): [string, string] {
  const i = at.indexOf('/');
  return i < 0 ? [at, ''] : [at.slice(0, i), at.slice(i + 1)];
}

export function makeWorld(placed: Map<string, Placed>): World {
  return {
    get: (k) => placed.get(k),
    port(k, side = 'center') {
      const o = placed.get(k);
      if (!o) return undefined;
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      if (side === 'top') return [cx, o.y];
      if (side === 'bottom') return [cx, o.y + o.h];
      if (side === 'left') return [o.x, cy];
      if (side === 'right') return [o.x + o.w, cy];
      return [cx, cy];
    },
  };
}

export function bboxOf(o: Placed, kinds: Kinds, world: World): Box {
  return kinds[o.kind]?.bbox?.(o, world) ?? { x: o.x, y: o.y, w: o.w, h: o.h };
}

/** Objects that stick out of the drawing (layout check for the wide and the phone size). */
export function outside(placed: Map<string, Placed>, kinds: Kinds, size: { w: number; h: number }, pad = 0): string[] {
  const world = makeWorld(placed);
  const bad: string[] = [];
  for (const o of placed.values()) {
    if (o.state === 'removed') continue;
    const b = bboxOf(o, kinds, world);
    if (b.x < -pad || b.y < -pad || b.x + b.w > size.w + pad || b.y + b.h > size.h + pad) bad.push(o.key);
  }
  return bad;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The motion table: what changed → which motion shows it. An explicit `motion` wins. */
export function pickMotion(prev: Placed | undefined, next: Placed | undefined, kinds: Kinds): MotionKind[] {
  const o = next ?? prev!;
  const def = kinds[o.kind];
  if (next?.motion) return [next.motion];
  // Appears.
  if (!prev && next) {
    if (next.state === 'removed') return ['none'];
    if (next.from) return [def?.heavy ? 'detach' : 'flight'];
    if (def?.heavy) return ['grow']; // a new rack rises from the floor
    if (next.kind === 'stamp' || next.kind === 'seal') return ['stamp'];
    return ['layer'];
  }
  // Goes.
  if (prev && (!next || (next.state === 'removed' && prev.state !== 'removed'))) {
    if (prev.motion && !next) return [prev.motion];
    if (prev.to) return ['flight'];
    return [def?.remove ?? (def?.heavy ? 'fall' : 'leave')];
  }
  if (!prev || !next) return ['none'];
  if (next.state === 'removed') return ['none'];
  const out: MotionKind[] = [];
  const moved = prev.x !== next.x || prev.y !== next.y;
  if (prev.at && next.at && prev.at !== next.at) out.push('detach');
  else if (moved && !def?.absolute) out.push(def?.heavy ? 'detach' : 'flight');
  if (prev.state !== next.state) {
    const s = next.state ?? '';
    if (s === 'broken' && o.kind === 'rope') out.push('rupture');
    else if (s === 'broken' || s === 'rejected') out.push('shake');
    else if (s === 'down') out.push('tilt');
    else if (s === 'flash') out.push('flash');
    else if (s === 'on' && prev.state === 'off') out.push('pulse');
  }
  const lv = (p: Placed) => def?.levels?.(p) ?? (p.value !== undefined ? { value: p.value } : {});
  if (!same(lv(prev), lv(next))) out.push(o.kind === 'hourglass' ? 'drain' : 'grow');
  else if (def?.count && def.count(prev) !== def.count(next)) out.push('grow');
  if (def?.absolute && !same(prev.props, next.props) && !out.includes('rupture')) out.push('grow');
  if (!out.length && prev.lean?.deg !== next.lean?.deg) out.push('tilt');
  return out.length ? out : ['none'];
}

/** Compare two frames by key. Order: the next frame's order, then the objects that left. */
export function diff(prev: Map<string, Placed>, next: Map<string, Placed>, kinds: Kinds): Change[] {
  const out: Change[] = [];
  for (const [key, n] of next) {
    const p = prev.get(key);
    const motions = pickMotion(p, n, kinds);
    if (p && motions.length === 1 && motions[0] === 'none' && same(stripMeta(p), stripMeta(n))) continue;
    out.push({ key, prev: p, next: n, motions });
  }
  for (const [key, p] of prev) if (!next.has(key)) out.push({ key, prev: p, motions: pickMotion(p, undefined, kinds) });
  return out;
}

const stripMeta = (o: Placed) => ({ ...o, seq: undefined, motion: undefined });

/** The longest motion of a list of changes, including the `seq` delays (ms). */
export function settleMs(changes: Change[], drainMs: number): number {
  let end = 0;
  for (const c of changes) {
    const seq = (c.next ?? c.prev)?.seq ?? 0;
    for (const m of c.motions) end = Math.max(end, seq * SEQ_MS + (m === 'drain' ? drainMs : DURATION[m]));
  }
  return end;
}

/** Points of a flight: an arc whose height grows with the distance (light things fly). */
export function arc(from: Pt, to: Pt, steps = 6): Pt[] {
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const lift = Math.min(90, 12 + dist * 0.22);
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - lift * 4 * t * (1 - t)]);
  }
  return pts;
}

/** Keyframe offsets of a detach: lift off, carry, set down (heavy things move slower). */
export function detachPath(dx: number, dy: number, lift = 14): { t: Pt; offset: number }[] {
  return [
    { t: [dx, dy], offset: 0 },
    { t: [dx, dy - lift], offset: 0.18 },
    { t: [0, -lift], offset: 0.82 },
    { t: [0, 0], offset: 1 },
  ];
}
