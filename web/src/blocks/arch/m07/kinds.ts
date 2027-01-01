// The things of the living models of module 7 that the shared library does
// not have: a drum of an odometer with the digits above and below the window,
// a cell that holds one digit or bit (coloured by its role: a sign, an
// exponent, a fraction, a bit that has settled or is still changing), the
// dial of the number wheel with two rings of labels and a pointer, and a flag
// lamp with its letter. Each kind draws itself from its state; the engine
// moves it between frames (engine/scene). A value is always written next to
// its colour (plan §11: never colour alone).

import { s } from '../../../core/dom';
import { defineKind, rect, txt, type Placed } from '../../../engine/scene';
import './m07.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

/** A drum of an odometer: the digit in the window, the neighbours above and below; `props.turn` marks a drum that has just turned. */
defineKind('m7-drum', {
  size: [40, 70],
  draw(o) {
    const d = P<string>(o, 'digit', '0');
    const up = P<string>(o, 'up', '');
    const down = P<string>(o, 'down', '');
    const turn = P(o, 'turn', false);
    return [
      rect(0, 0, o.w, o.h, `m7-drum${turn ? ' m7-drum-turn' : ''}`, 6),
      txt(o.w / 2, 14, up, 'sc-t sc-t-tiny sc-t-muted sc-t-mono', 'middle'),
      rect(3, o.h / 2 - 14, o.w - 6, 28, 'm7-window', 4),
      txt(o.w / 2, o.h / 2 + 7, d, 'sc-t sc-t-mono m7-digit', 'middle'),
      txt(o.w / 2, o.h - 6, down, 'sc-t sc-t-tiny sc-t-muted sc-t-mono', 'middle'),
    ];
  },
});

/** A cell with one digit or bit; `props.role` colours it (sign, exp, frac, done, busy, on, off, err). */
defineKind('m7-cell', {
  size: [18, 26],
  draw(o) {
    const role = P<string>(o, 'role', 'off');
    return [
      rect(0, 0, o.w, o.h, `m7-cell m7-cell-${role}`, 3),
      txt(o.w / 2, o.h / 2 + 4, o.label ?? '', 'sc-t sc-t-small sc-t-mono', 'middle'),
      o.sub ? txt(o.w / 2, o.h + 11, o.sub, 'sc-t sc-t-tiny sc-t-muted', 'middle') : null,
    ];
  },
});

/**
 * The number wheel: `n` positions on a circle (up to 16 are labelled, more
 * are drawn as ticks with a few labels), the outer ring unsigned, the inner
 * ring signed, a pointer at `at`, the seam between the largest positive and
 * the smallest negative number in red and the seam between the largest
 * number and 0 in blue.
 */
defineKind('m7-dial', {
  size: [300, 300],
  draw(o) {
    const w = P<number>(o, 'w', 4);
    const at = P<number>(o, 'at', 0);
    const from = P<number>(o, 'from', -1);
    const N = 2 ** w;
    const cx = o.w / 2, cy = o.h / 2;
    const R = Math.min(cx, cy) - 26;
    const ang = (v: number) => -Math.PI / 2 + (2 * Math.PI * v) / N;
    const pt = (v: number, r: number): [number, number] => [cx + r * Math.cos(ang(v)), cy + r * Math.sin(ang(v))];
    const out: (SVGElement | null)[] = [s('circle', { cx, cy, r: R, class: 'm7-ring' })];
    const labelled = N <= 16 ? Array.from({ length: N }, (_, k) => k) : [0, N / 4, (3 * N) / 4];
    for (const k of labelled) {
      const [x1, y1] = pt(k, R - 5), [x2, y2] = pt(k, R + 5);
      out.push(s('line', { x1, y1, x2, y2, class: 'm7-tick' }));
      const [ox, oy] = pt(k, R + 17);
      out.push(txt(ox, oy + 4, String(k), 'sc-t sc-t-tiny sc-t-mono', 'middle'));
      const [ix, iy] = pt(k, R - 20);
      out.push(txt(ix, iy + 4, String(k >= N / 2 ? k - N : k).replace('-', '−'), 'sc-t sc-t-tiny sc-t-mono m7-signed', 'middle'));
    }
    const seam = (v: number, cls: string) => { const [x1, y1] = pt(v, R - 32), [x2, y2] = pt(v, R + 8); return s('line', { x1, y1, x2, y2, class: cls }); };
    out.push(seam(N / 2 - 0.5, 'm7-seam-v'), seam(-0.5, 'm7-seam-c'));
    if (from >= 0 && from !== at) {
      const [fx, fy] = pt(from, R - 44);
      out.push(s('circle', { cx: fx, cy: fy, r: 4, class: 'm7-from' }));
    }
    const [px, py] = pt(at, R - 40);
    out.push(s('line', { x1: cx, y1: cy, x2: px, y2: py, class: 'm7-hand' }), s('circle', { cx, cy, r: 5, class: 'm7-hub' }));
    return out;
  },
});

/** A flag lamp: the letter, lit (1) or dark (0), with its value written next to it. */
defineKind('m7-flag', {
  size: [54, 30],
  draw(o) {
    const on = o.state === '1';
    return [
      s('circle', { cx: 14, cy: o.h / 2, r: 11, class: `m7-flag${on ? ' m7-flag-on' : ''}` }),
      txt(14, o.h / 2 + 4, o.label ?? '', 'sc-t sc-t-small', 'middle'),
      txt(30, o.h / 2 + 4, `= ${on ? 1 : 0}`, 'sc-t sc-t-small sc-t-mono', 'start'),
    ];
  },
});
