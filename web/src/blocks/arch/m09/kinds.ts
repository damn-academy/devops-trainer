// The things of the living models of module 9: a gate with its output value
// (AND, OR, XOR, NOT), a wire as a polyline with its value written on it, a
// listing of Verilog whose lines can be highlighted and tapped, a logic block
// of the FPGA with its lookup table (sixteen rows, the ones written in it
// shown), a switch box of the routing network, a pad of the die, a stage of
// the design flow, a standard cell on a row, and a timing bar. Each kind
// draws itself from its state; the engine moves it between frames
// (engine/scene). A value is always written as 0 or 1 next to its colour
// (plan §11: never colour alone).

import { s } from '../../../core/dom';
import { defineKind, rect, txt, type Placed } from '../../../engine/scene';
import './m09.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);
const path = (d: string, cls: string) => s('path', { d, class: cls });

/** A gate; `state` is its output value, `props.type` and, when selected, `props.sel`. The body answers taps as `gate-<label>`. */
defineKind('m9-gate', {
  size: [56, 40],
  draw(o) {
    const type = P<string>(o, 'type', 'and');
    const v = o.state === '1' ? '1' : o.state === '0' ? '0' : '';
    const cls = `m9-gate${v === '1' ? ' m9-gate-1' : ''}${P(o, 'sel', false) ? ' m9-sel' : ''}`;
    const w = o.w, h = o.h;
    const tap = { 'data-tap': `gate-${o.label ?? ''}` };
    const els: (SVGElement | null)[] = [];
    if (type === 'and') els.push(path(`M0 0H${w / 2}A${h / 2} ${h / 2} 0 0 1 ${w / 2} ${h}H0Z`, cls));
    else if (type === 'or' || type === 'xor') {
      els.push(path(`M${type === 'xor' ? 6 : 0} 0Q${w * 0.6} 0 ${w} ${h / 2}Q${w * 0.6} ${h} ${type === 'xor' ? 6 : 0} ${h}Q${w * 0.25 + (type === 'xor' ? 6 : 0)} ${h / 2} ${type === 'xor' ? 6 : 0} 0Z`, cls));
      if (type === 'xor') els.push(path(`M0 0Q${w * 0.25} ${h / 2} 0 ${h}`, 'm9-gate-line'));
    } else els.push(path(`M0 4L${w - 12} ${h / 2}L0 ${h - 4}Z`, cls), s('circle', { cx: w - 7, cy: h / 2, r: 5, class: cls }));
    for (const e of els) if (e) for (const [k, val] of Object.entries(tap)) e.setAttribute(k, val);
    return [
      ...els,
      txt(w / 2 - 4, h / 2 + 4, o.label ?? '', 'sc-t sc-t-small sc-t-mono', 'middle'),
      v ? txt(w + 5, h / 2 - 5, v, `sc-t sc-t-small sc-t-mono m9-v-${v}`) : null,
    ];
  },
});

/** A wire through the points `props.pts` (scene coordinates); `state` is its value, written at `props.at` (an index of a point). */
defineKind('m9-wire', {
  size: [0, 0],
  absolute: true,
  bbox(o) {
    const pts = P<[number, number][]>(o, 'pts', [[0, 0]]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  },
  draw(o) {
    const pts = P<[number, number][]>(o, 'pts', [[0, 0]]);
    const v = o.state === '1' ? '1' : o.state === '0' ? '0' : '';
    const cls = `m9-wire${v === '1' ? ' m9-wire-1' : ''}${P(o, 'hot', false) ? ' m9-wire-hot' : ''}${P(o, 'dim', false) ? ' m9-wire-dim' : ''}`;
    const at = pts[Math.min(pts.length - 1, P(o, 'at', 0))];
    return [
      s('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: cls }),
      v && P(o, 'label', true) ? txt(at[0] + 3, at[1] - 4, v, `sc-t sc-t-tiny sc-t-mono m9-v-${v}`) : null,
    ];
  },
});

/** A listing of code: `props.lines`, `props.hl` (highlighted lines); every line answers taps as `line-<i>`. */
defineKind('m9-code', {
  size: [200, 240],
  draw(o) {
    const lines = P<string[]>(o, 'lines', []);
    const hl = new Set(P<number[]>(o, 'hl', []));
    const lh = P(o, 'lh', 14);
    const out: SVGElement[] = [rect(0, 0, o.w, o.h, 'm9-code-bg', 6)];
    if (o.label) out.push(txt(8, 14, o.label, 'sc-t sc-t-tiny sc-t-muted'));
    const top = o.label ? 22 : 8;
    lines.forEach((l, i) => {
      const y = top + i * lh;
      const g = s('g', { 'data-tap': `line-${i}` });
      g.append(rect(2, y, o.w - 4, lh, hl.has(i) ? 'm9-code-hl' : 'm9-code-row', 2), txt(8, y + lh - 3.5, l, `sc-t sc-t-tiny sc-t-mono${hl.has(i) ? ' m9-code-on' : ''}`));
      out.push(g as unknown as SVGElement);
    });
    return out;
  },
});

/**
 * A logic block of the FPGA with a four-input lookup table: `props.id` (L1…),
 * `props.signal`, `props.inputs`, `props.table` (16 words, or none when the block
 * is free), `props.sel` when picked for a move. Free blocks are pale.
 */
defineKind('m9-clb', {
  size: [92, 70],
  draw(o) {
    const table = P<number[] | null>(o, 'table', null);
    const used = !!table;
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, o.h, `m9-clb${used ? ' m9-clb-used' : ''}${P(o, 'sel', false) ? ' m9-sel' : ''}${P(o, 'target', false) ? ' m9-clb-target' : ''}`, 5)];
    if (!used) { out.push(txt(o.w / 2, o.h / 2 + 4, P(o, 'free', ''), 'sc-t sc-t-tiny sc-t-muted', 'middle')); return out; }
    const sig = P(o, 'signal', '');
    out.push(txt(6, 13, sig ? `${P(o, 'id', '')} → ${sig}` : P(o, 'id', ''), 'sc-t sc-t-tiny sc-t-mono m9-clb-t'));
    // Sixteen rows as a strip of cells, row 0 on the left; a written 1 is filled and labelled.
    const cw = (o.w - 12) / 16;
    const n = table!.length;
    for (let a = 0; a < 16; a++) {
      const v = table![a % n];
      out.push(rect(6 + a * cw, 20, cw - 1, 16, v ? 'm9-row-1' : 'm9-row-0', 1));
      out.push(txt(6 + a * cw + cw / 2 - 0.5, 32, String(v), `sc-t sc-t-micro sc-t-mono m9-v-${v}`, 'middle'));
    }
    const ins = P<string[]>(o, 'inputs', []);
    out.push(txt(6, 50, ins.map((x, j) => `i${j}=${x}`).join(' '), 'sc-t sc-t-micro sc-t-mono sc-t-muted'));
    out.push(txt(6, 63, P(o, 'note', ''), 'sc-t sc-t-micro sc-t-muted'));
    return out;
  },
});

/** A switch box of the routing network; `state` 'on' when a wire passes it. */
defineKind('m9-switch', {
  size: [12, 12],
  draw(o) {
    const on = o.state === 'on';
    return [rect(0, 0, o.w, o.h, `m9-sw${on ? ' m9-sw-on' : ''}`, 2), on ? path(`M2 ${o.h / 2}H${o.w - 2}M${o.w / 2} 2V${o.h - 2}`, 'm9-sw-x') : null];
  },
});

/** A pad on the edge of the die with the name of the signal it carries. */
defineKind('m9-pad', {
  size: [40, 18],
  draw(o) {
    return [rect(0, 0, o.w, o.h, `m9-pad${o.state === '1' ? ' m9-gate-1' : ''}`, 3), txt(o.w / 2, o.h - 5, o.label ?? '', 'sc-t sc-t-tiny sc-t-mono', 'middle')];
  },
});

/** A stage of the design flow: `state` 'done', 'now' or 'next'; the body answers taps as `stage-<index>`. */
defineKind('m9-stage', {
  size: [92, 40],
  draw(o) {
    const st = o.state ?? 'next';
    const g = s('g', { 'data-tap': `stage-${P(o, 'i', 0)}` });
    g.append(rect(0, 0, o.w, o.h, `m9-stage m9-stage-${st}`, 6), txt(o.w / 2, o.h / 2 + 4, o.label ?? '', `sc-t sc-t-tiny${st === 'now' ? ' m9-stage-t-now' : ''}`, 'middle'));
    return [g as unknown as SVGElement];
  },
});

/** A standard cell on a placement row: a rectangle with the gate name; `props.hot` on the critical path. */
defineKind('m9-cell', {
  size: [40, 24],
  draw(o) {
    return [rect(0, 0, o.w, o.h, `m9-cell${P(o, 'hot', false) ? ' m9-cell-hot' : ''}`, 2), txt(o.w / 2, o.h / 2 + 4, o.label ?? '', 'sc-t sc-t-micro sc-t-mono', 'middle')];
  },
});

/** A bar of time: `props.value` out of `props.max`, with a limit line at `props.limit`; red when over the limit. */
defineKind('m9-bar', {
  size: [200, 18],
  draw(o) {
    const max = P(o, 'max', 1), v = P(o, 'value', 0), lim = P<number | null>(o, 'limit', null);
    const over = lim !== null && v > lim;
    const wv = Math.max(0, Math.min(1, v / max)) * o.w;
    return [
      rect(0, 0, o.w, o.h, 'm9-bar-bg', 3),
      rect(0, 0, wv, o.h, `m9-bar${over ? ' m9-bar-over' : ''}`, 3),
      lim !== null ? s('line', { x1: (lim / max) * o.w, y1: -4, x2: (lim / max) * o.w, y2: o.h + 4, class: 'm9-bar-lim' }) : null,
      txt(4, o.h - 5, o.label ?? '', 'sc-t sc-t-tiny'),
    ];
  },
});

/** A layer of a photomask set: a square with a pattern of stripes, stacked with an offset. */
defineKind('m9-mask', {
  size: [60, 60],
  draw(o) {
    const k = P(o, 'k', 0);
    const stripes = Array.from({ length: 4 }, (_, i) => (k % 2 ? rect(8 + i * 12, 8, 6, o.h - 16, 'm9-mask-s', 1) : rect(8, 8 + i * 12, o.w - 16, 6, 'm9-mask-s', 1)));
    return [rect(0, 0, o.w, o.h, 'm9-mask', 3), ...stripes, txt(o.w / 2, o.h + 11, o.label ?? '', 'sc-t sc-t-micro sc-t-muted', 'middle')];
  },
});
