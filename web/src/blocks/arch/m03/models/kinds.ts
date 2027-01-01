// Things of the semiconductor models of module 3, as kinds of the living-model
// engine (engine/scene): the silicon lattice with its bonds, dopant atoms and
// broken bonds; a free electron; a hole; the strip of a p-n junction with its
// fixed ions. Carriers are separate keyed objects, so the engine carries each
// electron and hole along a straight track from frame to frame.

import { s } from '../../../../core/dom';
import { defineKind, type Placed } from '../../../../engine/scene';
import './semi.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

export interface LatticeProps {
  cols: number;
  rows: number;
  /** Cell size, px. */
  cell: number;
  /** Bonds without their electron pair: middles in cells. */
  broken?: [number, number][];
  dopants?: { col: number; row: number; el: 'P' | 'B'; ion: boolean }[];
  /** Columns painted by the brush: element and strength 0…1, for a tint under the atoms. */
  tint?: ({ el: 'P' | 'B'; k: number } | null)[];
  /** Selected columns (1-based, inclusive), drawn as a frame. */
  sel?: [number, number];
  /** How strongly the atoms tremble: 0…3. */
  shake?: number;
  /** The energy-band view instead of the lattice. */
  bands?: boolean;
}

/** The lattice of silicon atoms: every atom shares a pair of electrons with each of its four neighbours. */
defineKind('si-lattice', {
  size: [360, 200],
  draw(o) {
    const pr = (o.props ?? {}) as unknown as LatticeProps;
    const c = pr.cell;
    const out: (SVGElement | null)[] = [];
    if (pr.bands) {
      // The «floors» of energy: the valence band (filled) below, the conduction band (empty) above, the gap between.
      const w = pr.cols * c, hgt = pr.rows * c;
      out.push(s('rect', { x: 0, y: 0, width: w, height: hgt * 0.3, class: 'si-band si-band-c' }));
      out.push(s('rect', { x: 0, y: hgt * 0.7, width: w, height: hgt * 0.3, class: 'si-band si-band-v' }));
      out.push(s('rect', { x: 0, y: hgt * 0.3, width: w, height: hgt * 0.4, class: 'si-gap' }));
      return out;
    }
    (pr.tint ?? []).forEach((t, i) => {
      if (t) out.push(s('rect', { x: i * c, y: 0, width: c, height: pr.rows * c, class: `si-tint si-tint-${t.el}`, style: `opacity:${(0.12 + 0.5 * t.k).toFixed(2)}` }));
    });
    const broken = new Set((pr.broken ?? []).map(([x, y]) => `${Math.round(x * 2)}:${Math.round(y * 2)}`));
    const isBroken = (x: number, y: number) => broken.has(`${Math.round(x * 2)}:${Math.round(y * 2)}`);
    // Bonds: two short strokes (the electron pair) between neighbours; a broken bond keeps one stroke and a gap.
    for (let r = 0; r < pr.rows; r++)
      for (let k = 0; k < pr.cols; k++) {
        const cx = (k + 0.5) * c, cy = (r + 0.5) * c;
        if (k < pr.cols - 1) {
          const br = isBroken(k + 1, r + 0.5);
          out.push(s('line', { x1: cx + 7, y1: cy - 2, x2: cx + c - 7, y2: cy - 2, class: 'si-bond' }));
          out.push(s('line', { x1: cx + 7, y1: cy + 2, x2: cx + c - 7, y2: cy + 2, class: br ? 'si-bond si-bond-broken' : 'si-bond' }));
        }
        if (r < pr.rows - 1) {
          const br = isBroken(k + 0.5, r + 1);
          out.push(s('line', { x1: cx - 2, y1: cy + 7, x2: cx - 2, y2: cy + c - 7, class: 'si-bond' }));
          out.push(s('line', { x1: cx + 2, y1: cy + 7, x2: cx + 2, y2: cy + c - 7, class: br ? 'si-bond si-bond-broken' : 'si-bond' }));
        }
      }
    const dop = new Map((pr.dopants ?? []).map((d) => [`${d.col}:${d.row}`, d]));
    const shake = Math.max(0, Math.min(3, Math.round(pr.shake ?? 0)));
    for (let r = 0; r < pr.rows; r++)
      for (let k = 0; k < pr.cols; k++) {
        const d = dop.get(`${k}:${r}`);
        const cx = (k + 0.5) * c, cy = (r + 0.5) * c;
        const g = s('g', { class: `si-atom si-jit-${shake}${(k + r) % 2 ? ' si-odd' : ''}` });
        g.append(s('circle', { cx, cy, r: 6.5, class: d ? `si-core si-core-${d.el}` : 'si-core' }));
        if (d) g.append(s('text', { x: cx, y: cy + 3.5, class: 'sc-t sc-t-tiny si-el', 'text-anchor': 'middle' }, d.el));
        if (d?.ion) g.append(s('text', { x: cx + 7, y: cy - 5, class: 'sc-t sc-t-tiny si-ion', 'text-anchor': 'middle' }, d.el === 'P' ? '+' : '−'));
        out.push(g);
      }
    if (pr.sel) {
      const [a, b] = pr.sel;
      out.push(s('rect', { x: (a - 1) * c + 1, y: 1, width: (b - a + 1) * c - 2, height: pr.rows * c - 2, rx: 4, class: 'si-sel' }));
    }
    return out;
  },
});

/** A free electron: it left its bond and moves through the crystal. */
defineKind('si-e', {
  size: [12, 12],
  glide: true,
  draw(o) {
    return [s('circle', { cx: 6, cy: 6, r: 5, class: `si-e${o.state === 'off' ? ' si-faint' : ''}` }), s('text', { x: 6, y: 9, class: 'si-sign', 'text-anchor': 'middle' }, '−')];
  },
});

/** A hole: a bond that lacks one electron; a neighbour's electron can jump into it, and the hole moves the other way. */
defineKind('si-h', {
  size: [12, 12],
  glide: true,
  draw(o) {
    return [s('circle', { cx: 6, cy: 6, r: 5, class: `si-h${o.state === 'off' ? ' si-faint' : ''}` }), s('text', { x: 6, y: 9, class: 'si-sign si-sign-h', 'text-anchor': 'middle' }, '+')];
  },
});

/** A fixed ion in the junction strip: a donor that gave away its electron (+) or an acceptor that took one (−). */
defineKind('si-ion', {
  size: [12, 12],
  draw(o) {
    const el = P<string>(o, 'el', 'P');
    const bare = o.state === 'bare';
    return [
      s('rect', { x: 1, y: 1, width: 10, height: 10, rx: 2, class: `si-ionbox si-ionbox-${el}${bare ? ' si-bare' : ''}` }),
      s('text', { x: 6, y: 9.5, class: 'si-sign si-sign-ion', 'text-anchor': 'middle' }, el === 'P' ? '+' : '−'),
    ];
  },
});

/** A region of the junction strip: the n or p material, or the depletion band between them. */
defineKind('si-region', {
  size: [100, 80],
  glide: true,
  draw(o) {
    const k = P<string>(o, 'k', 'n');
    return [
      s('rect', { x: 0, y: 0, width: o.w, height: o.h, rx: k === 'dep' ? 0 : 6, class: `si-region si-region-${k}` }),
      o.label ? s('text', { x: k === 'dep' ? o.w / 2 : 8, y: k === 'dep' ? o.h + 14 : -6, class: 'sc-t sc-t-small si-region-label', 'text-anchor': k === 'dep' ? 'middle' : 'start' }, o.label) : null,
    ];
  },
});

/** A contact plate with a wire: the electrode of the field, or a contact of the junction. */
defineKind('si-plate', {
  size: [14, 120],
  draw(o) {
    const sign = P<string>(o, 'sign', '');
    return [
      s('rect', { x: 2, y: 0, width: o.w - 4, height: o.h, rx: 3, class: `si-plate${sign === '+' ? ' si-plate-plus' : sign === '−' ? ' si-plate-minus' : ''}` }),
      sign ? s('text', { x: o.w / 2, y: -5, class: 'sc-t sc-t-strong', 'text-anchor': 'middle' }, sign) : null,
    ];
  },
});
