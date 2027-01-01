// Things of the transistor models of module 4, as kinds of the living-model
// engine (engine/scene): the layers of a MOSFET cross-section (gate, oxide,
// source and drain, substrate), the map of carrier concentration the solver
// computed under the gate, the edge of the depletion region, the stream of
// channel carriers, the transistors and the load of the inverter, the chip of
// the scaling model and the three-dimensional transistor bodies. Free
// electrons and holes reuse the kinds of module 3 (si-e, si-h).

import { calm, s } from '../../../../core/dom';
import { defineKind, type Placed } from '../../../../engine/scene';
import '../../m03/models/kinds';
import './mos.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

/** A layer of the cross-section: 'gate', 'oxide', 'nplus' (source or drain), 'pplus', 'sub-p', 'sub-n'. */
defineKind('mos-part', {
  size: [100, 40],
  draw(o) {
    const k = P<string>(o, 'k', 'sub-p');
    const lab = P<string>(o, 'lab', 'in');
    const out: (SVGElement | null)[] = [s('rect', { x: 0, y: 0, width: o.w, height: o.h, rx: k === 'oxide' ? 0 : 3, class: `mos-part mos-${k}${o.state === 'on' ? ' on' : ''}` })];
    if (o.label) {
      const y = lab === 'above' ? -6 : lab === 'below' ? o.h + 13 : lab === 'bottom' ? o.h - 8 : 15;
      out.push(s('text', { x: lab === 'in' || lab === 'bottom' ? 6 : o.w / 2, y, class: 'sc-t sc-t-small mos-lab', 'text-anchor': lab === 'in' || lab === 'bottom' ? 'start' : 'middle' }, o.label));
    }
    if (o.sub) out.push(s('text', { x: 6, y: 29, class: 'sc-t sc-t-tiny mos-sub' }, o.sub));
    return out;
  },
});

export interface GridProps {
  /** Column and row edges in local pixels. */
  xs: number[];
  ys: number[];
  /** Opacity of the channel carriers, and of the cover that pales the substrate where its carriers were driven away (depletion), per cell, row-major. */
  a: number[];
  b: number[];
  /** 'n': electrons blue over a pink substrate; 'p': holes pink over a blue substrate. */
  type: 'n' | 'p';
}

/** The map of concentrations the solver computed under the gate: the channel carriers dark where they gather, the substrate carriers tinted. */
defineKind('mos-grid', {
  size: [200, 200],
  draw(o) {
    const pr = { xs: [], ys: [], a: [], b: [], type: 'n', ...o.props } as GridProps;
    const out: SVGElement[] = [];
    const nx = Math.max(0, pr.xs.length - 1), ny = Math.max(0, pr.ys.length - 1);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = pr.a[j * nx + i], b = pr.b[j * nx + i];
        const x = pr.xs[i], y = pr.ys[j], w = pr.xs[i + 1] - x + 0.4, hh = pr.ys[j + 1] - y + 0.4;
        if (b > 0.02) out.push(s('rect', { x, y, width: w, height: hh, class: 'mos-dep', style: `opacity:${b.toFixed(2)}` }));
        if (a > 0.02) out.push(s('rect', { x, y, width: w, height: hh, class: `mos-ch-c mos-c-${pr.type === 'n' ? 'e' : 'h'}`, style: `opacity:${a.toFixed(2)}` }));
      }
    return out;
  },
});

/** The edge of the depletion region: a dashed line through the points where the substrate carriers fall to half. */
defineKind('mos-edge', {
  size: [200, 100],
  draw(o) {
    const pts = P<[number, number][]>(o, 'pts', []);
    if (!pts.length) return [];
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return [
      s('path', { d, class: 'mos-edge' }),
      o.label ? s('text', { x: pts[Math.floor(pts.length / 2)][0], y: pts[Math.floor(pts.length / 2)][1] - 5, class: 'sc-t sc-t-tiny mos-edge-t', 'text-anchor': 'middle' }, o.label) : null,
    ];
  },
});

export interface FlowProps {
  /** Points of the channel surface, local pixels, from source to drain. */
  x0: number;
  x1: number;
  y: number;
  /** Carriers drawn in the channel and their depth spread, px. */
  n: number;
  spread: number;
  /** Seconds for one carrier to cross; 0 stands still. */
  dur: number;
  /** keyPoints/keyTimes of the crossing: slow where the channel is dense, fast where it is pinched. */
  kp: number[];
  kt: number[];
  type: 'n' | 'p';
}

/**
 * The stream of channel carriers. Each carrier crosses from source to drain
 * with a speed inversely proportional to the density of the channel where it
 * is (the current is the same everywhere), so near a pinched drain the dots
 * race through a thin neck. With reduced motion they stand where the density
 * puts them.
 */
defineKind('mos-flow', {
  size: [200, 20],
  draw(o) {
    const pr = { x0: 0, x1: o.w, y: 0, n: 0, spread: 0, dur: 0, kp: [0, 1], kt: [0, 1], type: 'n', ...o.props } as FlowProps;
    const out: SVGElement[] = [];
    const still = pr.dur <= 0 || calm() || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const at = (u: number) => {
      // Position of a fraction u of the crossing time along the channel, by the keyTimes.
      let k = 1;
      while (k < pr.kt.length - 1 && pr.kt[k] < u) k++;
      const f = (u - pr.kt[k - 1]) / Math.max(1e-9, pr.kt[k] - pr.kt[k - 1]);
      return pr.x0 + (pr.x1 - pr.x0) * (pr.kp[k - 1] + (pr.kp[k] - pr.kp[k - 1]) * f);
    };
    for (let k = 0; k < pr.n; k++) {
      const dy = ((k * 7) % 5) / 4 * pr.spread;
      const cls = pr.type === 'n' ? 'si-e' : 'si-h';
      const g = s('g', { class: 'mos-carrier' });
      const cx = still ? at((k + 0.5) / pr.n) : 0;
      g.append(s('circle', { cx: still ? cx : 0, cy: pr.y + dy, r: 4.2, class: cls }));
      if (!still) {
        const am = s('animateTransform', { attributeName: 'transform', type: 'translate', dur: `${pr.dur.toFixed(2)}s`, repeatCount: 'indefinite', begin: `${(-pr.dur * k / pr.n).toFixed(2)}s`, calcMode: 'linear',
          values: pr.kp.map((p) => `${(pr.x0 + (pr.x1 - pr.x0) * p).toFixed(1)} 0`).join(';'), keyTimes: pr.kt.map((x) => x.toFixed(4)).join(';') });
        g.append(am);
      }
      out.push(g);
    }
    return out;
  },
});

/** A transistor of the inverter: a switch symbol with its gate, glowing when it conducts. */
defineKind('inv-fet', {
  size: [70, 60],
  draw(o) {
    const p = P<boolean>(o, 'p', false);
    const on = P<number>(o, 'on', 0);
    const w = o.w, hh = o.h, cx = w / 2;
    const cls = `inv-fet${on > 0.5 ? ' on' : on > 0.02 ? ' half' : ''}`;
    return [
      s('rect', { x: cx - 4, y: 6, width: 8, height: hh - 12, rx: 2, class: `${cls} inv-ch` }),
      s('line', { x1: cx - 12, y1: 8, x2: cx - 12, y2: hh - 8, class: 'inv-gate' }),
      s('line', { x1: 0, y1: hh / 2, x2: cx - (p ? 22 : 12), y2: hh / 2, class: 'inv-wire' }),
      p ? s('circle', { cx: cx - 17, cy: hh / 2, r: 4.5, class: 'inv-bubble' }) : null,
      s('line', { x1: cx, y1: 0, x2: cx, y2: 6, class: 'inv-wire' }),
      s('line', { x1: cx, y1: hh - 6, x2: cx, y2: hh, class: 'inv-wire' }),
      o.label ? s('text', { x: cx + 10, y: hh / 2 + 4, class: 'sc-t sc-t-small' }, o.label) : null,
      o.sub ? s('text', { x: cx + 10, y: hh / 2 + 18, class: 'sc-t sc-t-tiny mos-sub' }, o.sub) : null,
    ];
  },
});

/** A wire of the inverter with an optional arrow of current and its label. */
defineKind('inv-wire', {
  size: [0, 0],
  absolute: true,
  bbox(o) { const pts0 = P<[number, number][]>(o, 'pts', []); const pts = pts0.length ? pts0 : [[0, 0] as [number, number]]; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(1, Math.max(...xs) - Math.min(...xs)), h: Math.max(1, Math.max(...ys) - Math.min(...ys)) }; },
  draw(o) {
    const pts = P<[number, number][]>(o, 'pts', []);
    const flow = P<number>(o, 'flow', 0);
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
    const out: (SVGElement | null)[] = [s('path', { d, class: `inv-wire${flow > 0.02 ? ' flow' : ''}${o.state === 'short' ? ' short' : ''}` })];
    if (o.label && pts.length) out.push(s('text', { x: pts[0][0] + 6, y: pts[0][1] - 5, class: 'sc-t sc-t-tiny' }, o.label));
    return out;
  },
});

/** The load capacitance drawn as a bucket that fills with charge. */
defineKind('inv-bucket', {
  size: [60, 70],
  levels: (o) => ({ water: Math.max(0, Math.min(1, o.value ?? 0)) }),
  draw(o) {
    const w = o.w, hh = o.h;
    const v = Math.max(0, Math.min(1, o.value ?? 0));
    const water = s('rect', { x: 4, y: 4 + (hh - 8) * (1 - v), width: w - 8, height: (hh - 8) * v, class: 'inv-water' });
    water.setAttribute('data-level', 'water');
    water.setAttribute('data-axis', 'y-up');
    return [
      water,
      s('path', { d: `M2,0 V${hh} H${w - 2} V0`, class: 'inv-bucket' }),
      o.label ? s('text', { x: w / 2, y: hh + 14, class: 'sc-t sc-t-small', 'text-anchor': 'middle' }, o.label) : null,
      o.sub ? s('text', { x: w / 2, y: hh + 27, class: 'sc-t sc-t-tiny mos-sub', 'text-anchor': 'middle' }, o.sub) : null,
    ];
  },
});

/** A chip seen from above, tinted by power density: cool blue at the original density, red above it; switched-off parts grey. */
defineKind('scale-chip', {
  size: [200, 200],
  draw(o) {
    const heat = P<number>(o, 'heat', 1);
    const off = P<number>(o, 'off', 0);
    const cells = P<number>(o, 'cells', 4);
    const out: (SVGElement | null)[] = [];
    const n = Math.max(1, Math.round(cells));
    const cw = o.w / n, ch = o.h / n;
    const total = n * n;
    const dark = Math.round(total * off);
    const t = Math.max(0, Math.min(1, (Math.log2(Math.max(heat, 0.25)) + 0.5) / 3));
    for (let k = 0; k < total; k++) {
      const i = k % n, j = Math.floor(k / n);
      const isOff = k >= total - dark;
      out.push(s('rect', { x: i * cw + 0.5, y: j * ch + 0.5, width: cw - 1, height: ch - 1, class: isOff ? 'scale-off' : 'scale-cell', style: isOff ? '' : `--t:${t.toFixed(3)}` }));
    }
    out.push(s('rect', { x: 0, y: 0, width: o.w, height: o.h, rx: 4, class: 'scale-frame' }));
    if (o.label) out.push(s('text', { x: o.w / 2, y: -8, class: 'sc-t sc-t-small', 'text-anchor': 'middle' }, o.label));
    if (o.sub) out.push(s('text', { x: o.w / 2, y: o.h + 16, class: 'sc-t sc-t-small', 'text-anchor': 'middle' }, o.sub));
    return out;
  },
});

/** Drops of leakage through the gate oxide of the scaling model. */
defineKind('scale-leak', {
  size: [120, 60],
  draw(o) {
    const n = Math.max(0, Math.min(12, Math.round(P<number>(o, 'drops', 0))));
    const out: SVGElement[] = [];
    for (let k = 0; k < n; k++) {
      const x = 8 + ((k * 37) % Math.max(10, o.w - 16)), y = 6 + ((k * 13) % Math.max(8, o.h - 12));
      out.push(s('path', { d: `M${x},${y} q4,6 0,9 q-4,-3 0,-9`, class: 'scale-drop' }));
    }
    return out;
  },
});

export interface Poly3 { pts: [number, number][]; cls: string; card?: string }

/** A three-dimensional transistor body: faces already projected and sorted by the model, drawn back to front. */
defineKind('fet3d', {
  size: [300, 220],
  draw(o) {
    const faces = P<Poly3[]>(o, 'faces', []);
    return faces.map((f) => s('polygon', { points: f.pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), class: `f3 ${f.cls}` }));
  },
});
