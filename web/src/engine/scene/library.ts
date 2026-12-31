// The object library: recognisable things with behaviour, not boxes with
// captions. Each kind draws itself in local coordinates (0…w, 0…h) from its
// state; the stage positions it, gives it a card and moves it between frames.
// Colours follow design/08 §6.3: the family of a thing by colour, state only
// in green, amber and red, and state always with a glyph (✓ ! ⨯).

import { s } from '../../core/dom';
import type { Box, KindDef, Placed, Pt, World } from './types';
import { plane, planePt } from './plane';

type El = SVGElement | null | false;

// ── drawing helpers ────────────────────────────────────────────────────────

export function rect(x: number, y: number, w: number, h: number, cls = '', r = 6): SVGElement {
  return s('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: r, class: cls });
}

export function txt(x: number, y: number, str: string, cls = '', anchor: 'start' | 'middle' | 'end' = 'start'): SVGElement {
  return s('text', { x, y, class: cls, 'text-anchor': anchor }, str);
}

/** Text wrapped at `max` characters per line, `lh` px apart. */
export function lines(x: number, y: number, str: string, max: number, cls = '', lh = 13, anchor: 'start' | 'middle' | 'end' = 'start'): SVGElement {
  const node = s('text', { x, y, class: cls, 'text-anchor': anchor });
  // A space at the end of every line but the last keeps the words apart in the text a screen reader reads.
  const all = wrapText(str, max);
  all.forEach((l, i) => node.append(s('tspan', { x, dy: i === 0 ? 0 : lh }, i < all.length - 1 ? `${l} ` : l)));
  return node;
}

export function wrapText(str: string, max: number): string[] {
  const out: string[] = [];
  for (const para of str.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if (line && (line + ' ' + word).length > max) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

function path(d: string, cls = '', extra: Record<string, string | number> = {}): SVGElement {
  return s('path', { d, class: cls, ...extra });
}

const glyph = (st?: string) => (st === 'ok' ? '✓' : st === 'err' ? '⨯' : st === 'warn' ? '!' : '');
const clipId = (key: string, part: string) => `sc-clip-${key.replace(/[^\w-]/g, '_')}-${part}`;
const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

/** A level element: scaled between frames by the engine (`data-level`, axis x grows from the left, y from the bottom). */
function level(el: SVGElement, id: string, axis: 'x' | 'y'): SVGElement {
  el.setAttribute('data-level', id);
  el.setAttribute('data-axis', axis);
  return el;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** A drawn size never reaches zero, so a scale animation always has a ratio. */
const sz = (full: number, v: number) => Math.max(full * 0.002, full * clamp01(v));

// ── kinds ──────────────────────────────────────────────────────────────────

/** A labelled block: a participant (control plane as a hexagon, a drawer, a plain box). */
const box: KindDef = {
  size: [160, 60],
  draw(o) {
    const fam = P<string>(o, 'fam', 'neutral');
    const shape = P<string>(o, 'shape', 'rect');
    const off = o.state === 'off';
    const cls = `sc-fill sc-fam-${fam}${off ? ' sc-off' : ''}${o.state === 'err' ? ' sc-st-err' : ''}`;
    const body = shape === 'hex'
      ? path(`M14 0H${o.w - 14}L${o.w} ${o.h / 2}L${o.w - 14} ${o.h}H14L0 ${o.h / 2}Z`, cls)
      : shape === 'drawer'
        ? path(`M0 8Q0 0 8 0H${o.w - 8}Q${o.w} 0 ${o.w} 8V${o.h}H0Z M${o.w / 2 - 20} ${o.h - 10}h40`, cls)
        : rect(0, 0, o.w, o.h, cls, 8);
    const pad = shape === 'hex' ? 18 : 10;
    const max = Math.max(8, Math.floor((o.w - pad * 2) / 6.4));
    return [
      body,
      o.label ? lines(pad, 19, o.label, max, 'sc-t sc-t-strong') : null,
      o.sub ? lines(pad, o.label ? 36 : 19, o.sub, Math.floor((o.w - pad * 2) / 5.8), `sc-t sc-t-small${o.state === 'err' ? ' sc-t-err' : ' sc-t-muted'}`, 12) : null,
    ];
  },
};

/** Plain text on the drawing (a rung label, a caption on a line). */
const text: KindDef = {
  size: [120, 16],
  glide: true,
  draw(o) {
    const size = P<string>(o, 'size', 'normal');
    const anchor = P<'start' | 'middle' | 'end'>(o, 'anchor', 'start');
    const x = anchor === 'middle' ? o.w / 2 : anchor === 'end' ? o.w : 0;
    const cls = `sc-t${size === 'big' ? ' sc-t-big' : size === 'small' ? ' sc-t-small' : ''}${P(o, 'mono', false) ? ' sc-t-mono' : ''}${o.state === 'err' ? ' sc-t-err' : o.state === 'ok' ? ' sc-t-ok' : o.state === 'muted' ? ' sc-t-muted' : ''}`;
    const max = P(o, 'wrap', 0);
    return [max ? lines(x, 12, o.label ?? '', max, cls, 13, anchor) : txt(x, 12, o.label ?? '', cls, anchor)];
  },
};

/** An envelope: a request or a message. Address on the front, a seal (signature, TLS) and an opening flap. */
const envelope: KindDef = {
  size: [108, 54],
  draw(o) {
    const { w, h } = o;
    const open = o.state === 'open';
    const bad = o.state === 'rejected' || o.state === 'broken';
    const seal = P<string | undefined>(o, 'seal', undefined);
    return [
      open ? path(`M0 0L${w / 2} ${-h * 0.3}L${w} 0Z`, 'sc-env-flap-open') : null,
      rect(0, 0, w, h, `sc-env${bad ? ' sc-st-err' : ''}`, 3),
      open ? null : path(`M0 0L${w / 2} ${Math.min(h * 0.3, 12)}L${w} 0`, 'sc-env-flap'),
      o.label ? txt(8, h - (o.sub ? 19 : 10), o.label, 'sc-t sc-t-mono sc-t-small') : null,
      o.sub ? txt(8, h - 8, o.sub, 'sc-t sc-t-small sc-t-muted') : null,
      seal ? s('g', { class: `sc-seal sc-st-${seal}` }, s('circle', { cx: w - 12, cy: h - 12, r: 9 }), txt(w - 12, h - 8, glyph(seal) || '•', 'sc-t sc-t-small sc-seal-g', 'middle')) : null,
    ];
  },
};

/** An index card: an API object or an etcd record, with its revision in the corner. */
const card: KindDef = {
  size: [170, 28],
  remove: 'fall',
  strikeOnRemove: true,
  draw(o) {
    const { w, h } = o;
    const struck = o.state === 'struck';
    const lost = o.state === 'lost';
    const rev = P<number | undefined>(o, 'rev', undefined);
    return [
      path(`M0 0H${w - 10}L${w} 10V${h}H0Z`, `sc-card${lost ? ' sc-st-err' : ''}${struck ? ' sc-off' : ''}`),
      path(`M${w - 10} 0V10H${w}`, 'sc-card-fold'),
      txt(8, h / 2 + 4, o.label ?? '', 'sc-t sc-t-mono sc-t-small'),
      rev !== undefined ? txt(w - 14, h - 5, `#${rev}`, 'sc-t sc-t-tiny sc-t-muted', 'end') : null,
      lost ? txt(w - 14, h / 2 + 4, `⨯ ${P(o, 'note', 'Lost')}`, 'sc-t sc-t-small sc-t-err', 'end') : null,
      struck ? path(`M4 ${h / 2}L${w - 4} ${h / 2 - 2}`, 'sc-strike') : null,
    ];
  },
};

/** A vessel: memory, a disk, a queue, a budget. Water rises to the limit mark and spills over. */
const vessel: KindDef = {
  size: [64, 96],
  levels: (o) => ({ water: clamp01(o.value ?? 0) }),
  draw(o) {
    const { w, h } = o;
    const v = clamp01(o.value ?? 0);
    const limit = P<number | undefined>(o, 'limit', undefined);
    const over = limit !== undefined && v > limit;
    const inner = h - 8;
    const id = clipId(o.key, 'v');
    return [
      s('clipPath', { id }, path(`M4 4H${w - 4}V${h - 10}Q${w - 4} ${h - 4} ${w - 10} ${h - 4}H10Q4 ${h - 4} 4 ${h - 10}Z`)),
      s('g', { 'clip-path': `url(#${id})` }, level(rect(0, h - 4 - sz(inner, v), w, sz(inner, v), `sc-water${over ? ' sc-st-err' : ''}`, 0), 'water', 'y')),
      path(`M2 0V${h - 10}Q2 ${h - 2} 10 ${h - 2}H${w - 10}Q${w - 2} ${h - 2} ${w - 2} ${h - 10}V0`, 'sc-vessel'),
      limit !== undefined ? path(`M-4 ${h - 4 - inner * limit}H${w + 4}`, 'sc-limit') : null,
      o.label ? txt(w / 2, -6, o.label, 'sc-t sc-t-small', 'middle') : null,
      over ? txt(w / 2, h + 14, '⨯', 'sc-t sc-t-err', 'middle') : null,
    ];
  },
};

/** A tape with time ticks and a window (a validity period, a CPU quota) that grows or runs out. */
const tape: KindDef = {
  size: [320, 26],
  levels: (o) => ({ win: clamp01(P(o, 'b', 1) - P(o, 'a', 0)) }),
  draw(o) {
    const { w, h } = o;
    const a = clamp01(P(o, 'a', 0)), b = clamp01(P(o, 'b', 1));
    const ticks = P(o, 'ticks', 0);
    const st = o.state ?? 'ok';
    const out: El[] = [rect(0, 0, w, h, 'sc-tape', 4)];
    for (let i = 1; i < ticks; i++) out.push(path(`M${(w * i) / ticks} 0v5M${(w * i) / ticks} ${h}v-5`, 'sc-tick'));
    out.push(level(rect(w * a, 2, sz(w, b - a), h - 4, `sc-win sc-st-${st}`, 3), 'win', 'x'));
    if (P(o, 'open', false)) out.push(path(`M${w - 2} 3l8 ${h / 2 - 3}l-8 ${h / 2 - 3}`, `sc-tape-more sc-st-${st}`));
    if (o.label) out.push(txt(w * a + 8, h / 2 + 4, `${glyph(st)} ${o.label}`, 'sc-t sc-t-small'));
    return out;
  },
};

/** A lamp: lit, flashing with a pulse, dark, or lit in a warning colour. */
const lamp: KindDef = {
  size: [22, 22],
  draw(o) {
    const r = o.w / 2;
    const st = o.state ?? 'on';
    return [
      s('circle', { cx: r, cy: r, r: r + 5, class: `sc-halo sc-pulse${st === 'on' ? '' : ' sc-hidden'}` }),
      s('circle', { cx: r, cy: r, r, class: `sc-lamp sc-lamp-${st}` }),
      o.label ? txt(-6, r + 4, o.label, 'sc-t sc-t-small sc-t-muted', 'end') : null,
    ];
  },
};

/** An hourglass: a lease, a TTL, a timeout. Sand runs out; a renewal flips it full again. */
const hourglass: KindDef = {
  size: [30, 46],
  levels: (o) => ({ top: clamp01(o.value ?? 1), bottom: 1 - clamp01(o.value ?? 1) }),
  draw(o) {
    const { w, h } = o;
    const v = clamp01(o.value ?? 1);
    const mid = h / 2, bulb = mid - 5;
    const empty = v <= 0.001;
    const id = clipId(o.key, 'g');
    const glass = `M5 3H${w - 5}Q${w - 5} ${mid - 6} ${w / 2 + 2} ${mid}Q${w - 5} ${mid + 6} ${w - 5} ${h - 3}H5Q5 ${mid + 6} ${w / 2 - 2} ${mid}Q5 ${mid - 6} 5 3Z`;
    return [
      s('g', { class: 'sc-glass' },
        s('clipPath', { id }, path(glass)),
        s('g', { 'clip-path': `url(#${id})` },
          level(rect(0, mid - sz(bulb, v), w, sz(bulb, v), 'sc-sand', 0), 'top', 'y'),
          level(rect(0, h - 3 - sz(bulb, 1 - v), w, sz(bulb, 1 - v), 'sc-sand', 0), 'bottom', 'y')),
        path(glass, `sc-glass-line${empty ? ' sc-st-err' : ''}`),
        path(`M2 1.5H${w - 2}M2 ${h - 1.5}H${w - 2}`, 'sc-glass-cap')),
      o.label ? txt(w / 2, h + 13, o.label, 'sc-t sc-t-tiny sc-t-mono', 'middle') : null,
      empty ? txt(w / 2, -4, '⨯', 'sc-t sc-t-err', 'middle') : null,
    ];
  },
};

/** A gear: a reconcile loop. It turns while the controller works and stands still when it does not. */
const gear: KindDef = {
  size: [40, 40],
  draw(o) {
    const r = o.w / 2, n = 9;
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a0 = (i / (n * 2)) * Math.PI * 2, a1 = ((i + 1) / (n * 2)) * Math.PI * 2;
      const rr = i % 2 ? r * 0.78 : r;
      d += `${i ? 'L' : 'M'}${(r + rr * Math.cos(a0)).toFixed(1)} ${(r + rr * Math.sin(a0)).toFixed(1)}L${(r + rr * Math.cos(a1)).toFixed(1)} ${(r + rr * Math.sin(a1)).toFixed(1)}`;
    }
    return [
      s('g', { class: 'sc-spin' }, path(`${d}Z`, `sc-gear${o.state === 'stop' ? ' sc-off' : ''}`), s('circle', { cx: r, cy: r, r: r * 0.3, class: 'sc-gear-hub' })),
      o.state === 'stop' ? txt(r, r + 4, '⨯', 'sc-t sc-t-err', 'middle') : null,
    ];
  },
};

/** A node rack: slots for pods, resource gauges, a pulse lamp. It leans when unreachable and falls when deleted. */
const rack: KindDef = {
  size: [230, 210],
  heavy: true,
  levels: (o) => Object.fromEntries(P<{ value: number }[]>(o, 'gauges', []).map((g, i) => [`g${i}`, clamp01(g.value)])),
  anchors(o) {
    const n = P(o, 'slots', 3);
    const top = P(o, 'slotTop', 58);
    const gap = P(o, 'slotGap', 44);
    const a: Record<string, [number, number]> = { lamp: [o.w - 30, 8], socket: [o.w - 80, 11], stamp: [o.w - 116, 34], floor: [o.w / 2, o.h + 10] };
    for (let i = 0; i < n; i++) a[`slot-${i}`] = [8, top + i * gap];
    // A scene can move the lamp, the socket or the stamp place (the phone layout of a narrow rack).
    return { ...a, ...P<Record<string, [number, number]>>(o, 'anchorsAt', {}) };
  },
  lean: (o) => (o.state === 'down' ? { deg: P(o, 'leanDeg', 4), pivot: [o.w / 2, o.h] } : null),
  draw(o) {
    const { w, h } = o;
    const down = o.state === 'down';
    const quiet = o.state === 'leaving' || o.state === 'starting';
    const n = P(o, 'slots', 3);
    const top = P(o, 'slotTop', 58), gap = P(o, 'slotGap', 44);
    const gauges = P<{ label: string; value: number }[]>(o, 'gauges', []);
    const out: El[] = [
      rect(0, 0, w, h, `sc-rack${down ? ' sc-st-err sc-dim' : ''}${quiet ? ' sc-rack-quiet' : ''}`, 8),
      path(`M10 ${h}v6M${w - 10} ${h}v6`, 'sc-rack-feet'),
      txt(10, 20, o.label ?? '', 'sc-t sc-t-mono sc-t-strong'),
      o.sub ? txt(10, 38, o.sub, `sc-t sc-t-small ${down ? 'sc-t-err' : quiet ? 'sc-t-muted' : 'sc-t-ok'}`) : null,
      P<string>(o, 'note', '') ? txt(10, 54, P<string>(o, 'note', ''), 'sc-t sc-t-tiny sc-t-mono sc-t-muted') : null,
    ];
    for (let i = 0; i < n; i++) out.push(rect(6, top + i * gap - 2, w - 12, gap - 6, 'sc-slot', 5));
    const taints = P<string[]>(o, 'taints', []);
    taints.forEach((t, i) => out.push(txt(10, top + n * gap + 6 + i * 13, `⨯ ${t}`, 'sc-t sc-t-tiny sc-t-mono sc-t-err')));
    gauges.forEach((g, i) => {
      const y = h - 14 - (gauges.length - 1 - i) * 16;
      out.push(txt(10, y + 4, g.label, 'sc-t sc-t-tiny sc-t-muted'));
      out.push(rect(48, y - 4, w - 58, 9, 'sc-gauge', 2));
      out.push(level(rect(48, y - 4, sz(w - 58, g.value), 9, `sc-gauge-fill${g.value > 0.9 ? ' sc-st-err' : ''}`, 2), `g${i}`, 'x'));
    });
    return out;
  },
};

/** A pod in a slot of a rack. */
const pod: KindDef = {
  size: [214, 36],
  draw(o) {
    const st = o.state ?? 'ready';
    const mark = st === 'ready' ? '✓ ' : st === 'notready' ? '! ' : '';
    return [
      rect(0, 0, o.w, o.h, `sc-pod sc-pod-${st}`, 5),
      txt(8, 15, o.label ?? '', 'sc-t sc-t-mono sc-t-small'),
      o.sub ? txt(8, 29, `${mark}${o.sub}`, `sc-t sc-t-tiny ${st === 'ready' ? 'sc-t-ok' : 'sc-t-muted'}`) : null,
    ];
  },
};

/** The plug of a process (the kubelet): pulled out of its socket, it lies beside the rack. */
const plug: KindDef = {
  size: [32, 18],
  draw(o) {
    const out = o.state === 'out';
    return [
      out ? path(`M${o.w} ${o.h / 2}c10 0 14 22 22 26`, 'sc-cable') : null,
      rect(6, 0, o.w - 6, o.h, `sc-plug${out ? ' sc-st-err' : ''}`, 3),
      path(`M6 ${o.h / 2 - 4}h-6M6 ${o.h / 2 + 4}h-6`, 'sc-prong'),
      o.label ? txt(-4, o.h / 2 + 4, o.label, 'sc-t sc-t-tiny sc-t-mono', 'end') : null,
    ];
  },
};

/** A rope between two objects: slack when the rule holds with room, taut at the limit, torn beyond it. */
const rope: KindDef = {
  size: [0, 0],
  absolute: true,
  bbox(o, world) {
    const [a, b] = ropeEnds(o, world);
    const c = ropeBend(o, a, b);
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  },
  draw(o, world) {
    const [a, b] = ropeEnds(o, world);
    const st = o.state ?? 'slack';
    if (st !== 'broken') {
      const [mx, my] = ropeBend(o, a, b);
      return [path(`M${a[0]} ${a[1]}Q${mx} ${my} ${b[0]} ${b[1]}`, `sc-rope sc-rope-${st}`, { 'data-morph': 'rope' })];
    }
    // Two halves hang from their ends; the engine swings them apart around those ends.
    // Each half is at most 80 px long, so the gap between the torn ends stays visible.
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = Math.min(0.3, 80 / len);
    const n = ropeNormal(a, b);
    const ka: Pt = [a[0] + (b[0] - a[0]) * k + n[0] * 14, a[1] + (b[1] - a[1]) * k + n[1] * 14];
    const kb: Pt = [b[0] - (b[0] - a[0]) * k + n[0] * 14, b[1] - (b[1] - a[1]) * k + n[1] * 14];
    return [
      s('g', { class: 'sc-rope-half', 'data-pivot': `${a[0]} ${a[1]}`, 'data-swing': '-1' }, path(`M${a[0]} ${a[1]}Q${(a[0] + ka[0]) / 2 + n[0] * 6} ${(a[1] + ka[1]) / 2 + n[1] * 6} ${ka[0]} ${ka[1]}`, 'sc-rope sc-rope-broken')),
      s('g', { class: 'sc-rope-half', 'data-pivot': `${b[0]} ${b[1]}`, 'data-swing': '1' }, path(`M${b[0]} ${b[1]}Q${(b[0] + kb[0]) / 2 + n[0] * 6} ${(b[1] + kb[1]) / 2 + n[1] * 6} ${kb[0]} ${kb[1]}`, 'sc-rope sc-rope-broken')),
    ];
  },
};

/** The side a rope sags to: down for a lying rope, to the right for a hanging one. */
function ropeNormal(a: Pt, b: Pt): Pt {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let n: Pt = [-dy / len, dx / len];
  if (Math.abs(n[1]) > 0.3 ? n[1] < 0 : n[0] < 0) n = [-n[0], -n[1]];
  return n;
}

/** The control point of a rope: its middle, moved sideways by the sag. */
function ropeBend(o: Placed, a: Pt, b: Pt): Pt {
  const sag = ropeSag(o, a, b);
  const n = ropeNormal(a, b);
  return [(a[0] + b[0]) / 2 + n[0] * sag, (a[1] + b[1]) / 2 + n[1] * sag];
}

export function ropeEnds(o: Placed, world: World): [Pt, Pt] {
  const pa = P<Pt | undefined>(o, 'pa', undefined), pb = P<Pt | undefined>(o, 'pb', undefined);
  const a = pa ?? world.port(P(o, 'a', ''), P(o, 'sideA', 'center')) ?? [0, 0];
  const b = pb ?? world.port(P(o, 'b', ''), P(o, 'sideB', 'center')) ?? [0, 0];
  return [a, b];
}

function ropeSag(o: Placed, a: Pt, b: Pt): number {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (o.state === 'taut') return 0;
  if (o.state === 'broken') return 18;
  // A scene can give each slack rope its own depth, so ropes between the same rungs nest instead of overlapping.
  return P<number | undefined>(o, 'sag', undefined) ?? Math.min(P(o, 'maxSag', 40), 8 + len * 0.1);
}

/** A camera: a flash, then a print where the state froze. */
const camera: KindDef = {
  size: [64, 46],
  draw(o) {
    const { w, h } = o;
    return [
      rect(10, 0, 18, 8, 'sc-cam', 2),
      rect(0, 6, w, h - 6, 'sc-cam', 6),
      s('circle', { cx: w / 2, cy: h / 2 + 3, r: h / 3.2, class: 'sc-lens' }),
      s('circle', { cx: w / 2, cy: h / 2 + 3, r: h / 7, class: 'sc-lens-in' }),
      rect(w - 16, 11, 10, 6, 'sc-bulb', 2),
      o.label ? txt(w / 2, h + 14, o.label, 'sc-t sc-t-small', 'middle') : null,
    ];
  },
};

/** A photograph: what the store looked like at one moment. */
const photo: KindDef = {
  size: [190, 150],
  draw(o) {
    const { w, h } = o;
    const items = P<string[]>(o, 'lines', []);
    const lh = P(o, 'lh', 16);
    return [
      rect(0, 0, w, h, 'sc-photo', 3),
      rect(8, 8, w - 16, h - 34, 'sc-photo-pic', 2),
      ...items.map((l, i) => txt(16, 26 + i * lh, l, 'sc-t sc-t-tiny sc-t-mono sc-t-muted')),
      txt(10, h - 12, o.label ?? '', 'sc-t sc-t-small sc-t-mono'),
    ];
  },
};

/** A key: a certificate or a token. It breaks in two when it expires. */
const key: KindDef = {
  size: [46, 20],
  draw(o) {
    const broken = o.state === 'broken';
    const cls = `sc-key${broken ? ' sc-st-err' : o.state === 'warn' ? ' sc-st-warn' : ''}`;
    const bow = s('circle', { cx: 9, cy: 10, r: 8, class: cls });
    const shaft = path(`M17 8H44V12H40V16H36V12H17Z`, cls);
    if (!broken) return [bow, s('circle', { cx: 9, cy: 10, r: 3, class: 'sc-key-hole' }), shaft];
    return [
      s('g', { transform: 'rotate(-14 9 10)' }, bow, path('M17 8H27V12H17Z', cls)),
      s('g', { transform: 'translate(6 5) rotate(18 30 10)' }, path('M31 8H44V12H40V16H36V12H31Z', cls)),
      txt(29, -3, '⨯', 'sc-t sc-t-small sc-t-err', 'middle'),
    ];
  },
};

/** A padlock: access open or closed. */
const lock: KindDef = {
  size: [26, 32],
  draw(o) {
    const open = o.state === 'open';
    return [
      path(open ? 'M6 14V9a7 7 0 0 1 14 0V6' : 'M6 14V9a7 7 0 0 1 14 0V14', 'sc-shackle'),
      rect(2, 14, 22, 17, `sc-lock${o.state === 'err' ? ' sc-st-err' : ''}`, 3),
      s('circle', { cx: 13, cy: 22, r: 2.4, class: 'sc-key-hole' }),
    ];
  },
};

/** A round seal: a signature on an envelope or a card. */
const seal: KindDef = {
  size: [28, 28],
  draw(o) {
    const st = o.state ?? 'ok';
    return [s('circle', { cx: 14, cy: 14, r: 13, class: `sc-seal-big sc-st-${st}` }), txt(14, 18, glyph(st) || o.label || '', 'sc-t sc-t-small sc-seal-g', 'middle')];
  },
};

/** A rubber stamp: a decision lands on a card (Ready, NotReady). */
const stamp: KindDef = {
  size: [104, 30],
  draw(o) {
    const st = o.state ?? 'ok';
    return [s('g', { class: `sc-stamp sc-st-${st}`, style: 'transform-box: fill-box; transform-origin: 50% 50%; transform: rotate(-7deg)' },
      rect(0, 0, o.w, o.h, 'sc-stamp-frame', 4),
      rect(3, 3, o.w - 6, o.h - 6, 'sc-stamp-frame2', 2),
      txt(o.w / 2, o.h / 2 + 5, `${glyph(st)} ${o.label ?? ''}`.trim(), `sc-t sc-stamp-t${o.props?.keepCase ? ' sc-stamp-keep' : ''}`, 'middle'))];
  },
};

/** A text buffer for editor courses: monospace lines with an optional selected region. */
const buffer: KindDef = {
  size: [320, 120],
  draw(o) {
    const ls = P<string[]>(o, 'lines', []);
    const sel = P<{ line: number; from: number; to: number } | undefined>(o, 'sel', undefined);
    const cw = P(o, 'cw', 7.8), lh = P(o, 'lh', 18);
    return [
      rect(0, 0, o.w, o.h, 'sc-buffer', 4),
      sel ? rect(8 + sel.from * cw, 6 + sel.line * lh, (sel.to - sel.from) * cw, lh - 2, 'sc-sel', 2) : null,
      ...ls.map((l, i) => txt(8, 19 + i * lh, l, 'sc-t sc-t-mono')),
    ];
  },
};

/** An editor cursor: a block in normal mode, a bar in insert mode. It jumps between frames. */
const cursor: KindDef = {
  size: [8, 16],
  draw(o) {
    return [rect(0, 0, o.state === 'insert' ? 2 : o.w, o.h, 'sc-cursor', 1)];
  },
};

/** A wrench: a node repaired by hand. */
const wrench: KindDef = {
  size: [28, 28],
  draw() {
    return [path('M19 3a6 6 0 0 0-6.6 7.9L3.5 19.8a2 2 0 0 0 2.8 2.8l8.9-8.9A6 6 0 0 0 23 7.2l-3.6 3.6-3-1-1-3L19 3Z', 'sc-wrench')];
  },
};

/** A vertical «now» line on a calendar; it glides along the tape. */
const marker: KindDef = {
  size: [2, 200],
  glide: true,
  draw(o) {
    const anchor = P<'start' | 'middle' | 'end'>(o, 'anchor', 'middle');
    return [
      path(`M1 0V${o.h}`, 'sc-marker'),
      s('circle', { cx: 1, cy: 0, r: 4, class: 'sc-marker-dot' }),
      o.label ? txt(1, o.h + 14, o.label, 'sc-t sc-t-small sc-t-mono sc-t-strong', anchor) : null,
    ];
  },
};

/** A counter (revision, replicas): the number counts to its new value between frames. */
const counter: KindDef = {
  size: [120, 40],
  count: (o) => Number(P(o, 'n', 0)),
  draw(o) {
    return [
      o.label ? txt(0, 12, o.label, 'sc-t sc-t-tiny sc-t-muted') : null,
      s('text', { x: 0, y: o.h - 6, class: 'sc-t sc-t-big sc-t-mono', 'data-count': String(P(o, 'n', 0)), 'data-suffix': P(o, 'suffix', '') }, `${P(o, 'n', 0)}${P(o, 'suffix', '')}`),
    ];
  },
};

/** A small labelled part (a component on a version ladder): a rounded block with a centred label. */
const chip: KindDef = {
  size: [70, 30],
  glide: true,
  draw(o) {
    const st = o.state;
    const fam = P<string>(o, 'fam', 'cp');
    const ls = (o.label ?? '').split('\n');
    return [
      rect(0, 0, o.w, o.h, `sc-fill sc-fam-${fam}${st === 'err' ? ' sc-chip-err' : st === 'warn' ? ' sc-chip-warn' : ''}`, 5),
      ...ls.map((l, i) => txt(o.w / 2, o.h / 2 + 4 - ((ls.length - 1) * 12) / 2 + i * 12, l, `sc-t sc-t-mono ${o.w < 50 ? 'sc-t-tiny' : 'sc-t-small'}`, 'middle')),
      st === 'err' ? txt(o.w - 2, -3, '⨯', 'sc-t sc-t-small sc-t-err', 'end') : null,
    ];
  },
};

/** A plain line in scene coordinates (a rung, an axis). */
const line: KindDef = {
  size: [0, 0],
  absolute: true,
  bbox(o) {
    const a = P<Pt>(o, 'pa', [0, 0]), b = P<Pt>(o, 'pb', [0, 0]);
    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
  },
  draw(o) {
    const a = P<Pt>(o, 'pa', [0, 0]), b = P<Pt>(o, 'pb', [0, 0]);
    const cls = `sc-line${o.state ? ` sc-line-${o.state}` : ''}`;
    if (!P(o, 'head', false)) return [path(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, cls)];
    // An arrow: two short strokes at the end, pointing along the line.
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const k = 9, w = 5;
    const l: Pt = [b[0] - ux * k - uy * w, b[1] - uy * k + ux * w], r: Pt = [b[0] - ux * k + uy * w, b[1] - uy * k - ux * w];
    return [path(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}M${l[0]} ${l[1]}L${b[0]} ${b[1]}L${r[0]} ${r[1]}`, cls)];
  },
};

export const KINDS: Record<string, KindDef> = {
  chip, line, box, text, envelope, card, vessel, tape, lamp, hourglass, gear, rack, pod, plug, rope, camera, photo, key, lock, seal, stamp, buffer, cursor, wrench, marker, counter,
  // The coordinate scene of the mathematics courses (plane.ts).
  plane, 'plane-pt': planePt,
};

/** Add or replace a kind (a scene may need a thing of its own). */
export function defineKind(name: string, def: KindDef): void {
  KINDS[name] = def;
}

export type { Box };
