// The things of the living models of module 1 that the shared library of the
// living-model engine does not have: a keyboard matrix with its scanning
// pulse, a monitor whose refresh line runs down the rows, a relay with a coil
// and a contact, a battery, a push button, a voltage scale with the bands a
// receiver reads as 0 and 1, a machine word with coloured fields and a
// transistor drawn as a switch. Each kind draws itself from its state; the
// engine moves it between frames (engine/scene).

import { s } from '../../../core/dom';
import { defineKind, lines, rect, txt, type Placed } from '../../../engine/scene';
import './m01.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);
const ln = (x1: number, y1: number, x2: number, y2: number, cls: string) => s('line', { x1, y1, x2, y2, class: cls });

/** A keyboard: a grid of keys (a matrix of rows and columns), the pressed key and the row the controller is scanning. */
defineKind('arch-kbd', {
  size: [200, 120],
  draw(o) {
    const rows = P(o, 'rows', 3), cols = P(o, 'cols', 4);
    const pressed = P<[number, number] | null>(o, 'pressed', null);
    const scan = P(o, 'scan', -1);
    const keys = P<string[]>(o, 'keys', []);
    const kw = (o.w - 10) / cols, kh = (o.h - 26) / rows;
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, o.h, 'am-frame', 8)];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const on = !!pressed && pressed[0] === r && pressed[1] === c;
        out.push(rect(5 + c * kw + 2, 5 + r * kh + 2, kw - 4, kh - 4, on ? 'am-key am-key-on' : 'am-key', 4));
        const k = keys[r * cols + c];
        if (k) out.push(txt(5 + c * kw + kw / 2, 5 + r * kh + kh / 2 + 4, on ? `${k} ✓` : k, 'sc-t sc-t-small sc-t-mono', 'middle'));
      }
    if (scan >= 0) out.push(rect(3, 5 + scan * kh, o.w - 6, kh, 'am-scan', 5));
    if (o.label) out.push(txt(o.w / 2, o.h - 7, o.label, 'sc-t sc-t-small sc-t-muted', 'middle'));
    return out;
  },
});

/** A monitor: the screen redraws row by row from the top; `beam` is the row being drawn, the letter shows once drawn. */
defineKind('arch-screen', {
  size: [220, 170],
  draw(o) {
    const rows = P(o, 'rows', 10);
    const beam = P(o, 'beam', -1);
    const letterRow = P(o, 'letterRow', 5);
    const letter = P(o, 'letter', '');
    const before = P(o, 'before', '');
    const gx = 10, gy = 10, gw = o.w - 20, gh = o.h - 46;
    const rh = gh / rows;
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, o.h - 14, 'am-frame', 8), rect(gx, gy, gw, gh, 'am-glass', 3)];
    for (let r = 1; r < rows; r++) out.push(ln(gx, gy + r * rh, gx + gw, gy + r * rh, 'am-row'));
    out.push(txt(gx + 8, gy + letterRow * rh + rh - 3, `${before}${letter}`, 'sc-t sc-t-mono'));
    if (beam >= 0 && beam < rows) out.push(ln(gx, gy + beam * rh + rh, gx + gw, gy + beam * rh + rh, 'am-beam'));
    out.push(rect(o.w / 2 - 24, o.h - 14, 48, 10, 'am-frame', 2));
    if (o.label) out.push(txt(o.w / 2, o.h - 20, o.label, 'sc-t sc-t-tiny sc-t-muted', 'middle'));
    return out;
  },
});

/** A relay: a coil that becomes a magnet when current flows through it, and the contact it pulls shut. */
defineKind('arch-relay', {
  size: [110, 90],
  anchors: (o) => ({ coilIn: [0, o.h - 22], coilOut: [o.w, o.h - 22], cIn: [0, 18], cOut: [o.w, 18] }),
  draw(o) {
    const on = o.state === 'on';
    const cy = o.h - 22;
    const out: (SVGElement | null)[] = [
      rect(18, cy - 14, o.w - 36, 28, on ? 'am-coil am-coil-on' : 'am-coil', 6),
      ...[0, 1, 2, 3, 4].map((i) => s('path', { d: `M${26 + i * ((o.w - 52) / 4)} ${cy - 14}v28`, class: 'am-wind' })),
      ln(0, cy, 18, cy, 'sc-line sc-line-wire'), ln(o.w - 18, cy, o.w, cy, 'sc-line sc-line-wire'),
      ln(0, 18, 24, 18, 'sc-line sc-line-wire'), s('circle', { cx: 26, cy: 18, r: 3, class: 'am-dot' }),
      s('circle', { cx: o.w - 26, cy: 18, r: 3, class: 'am-dot' }), ln(o.w - 24, 18, o.w, 18, 'sc-line sc-line-wire'),
      on ? ln(26, 18, o.w - 26, 18, 'am-arm am-arm-on') : ln(26, 18, o.w - 34, 2, 'am-arm'),
      txt(o.w / 2, cy + 4, on ? '⚡' : '', 'sc-t sc-t-small', 'middle'),
    ];
    // The armature: an iron plate hinged at the left above the coil. A spring
    // holds it up; the magnetised coil pulls it down flat. An insulating rod
    // from its middle pushes the moving contact, so the learner sees what
    // links the coil to the contact. The rod keeps its length in both states.
    const hx = 18, hy = cy - 22, ex = o.w - 18, mx = o.w / 2;
    const armY = (x: number) => (on ? 18 : 18 - ((x - 26) * 16) / (o.w - 60));
    const rod = cy - 20 - 18; // the rod's length when the armature lies on the coil
    const midY = armY(mx) + rod;
    const endY = hy + ((midY - hy) * (ex - hx)) / (mx - hx);
    out.push(
      s('circle', { cx: hx, cy: hy, r: 2.5, class: 'am-dot' }),
      ln(hx, hy, ex, endY, on ? 'am-armature am-armature-on' : 'am-armature'),
      ln(mx, midY - 2, mx, armY(mx) + 2, 'am-rod'),
      s('path', { d: `M${ex} ${endY - 2}l-4 -3l8 -3l-8 -3l8 -3l-4 -2`, class: 'am-spring' }),
    );
    if (on) out.push(s('path', { d: `M${hx + 10} ${cy - 16}q${(ex - hx - 20) / 2} -10 ${ex - hx - 20} 0`, class: 'am-field' }));
    const armLabel = P<string>(o, 'armature', '');
    if (armLabel) out.push(txt(ex + 3, endY + 2, armLabel, 'sc-t sc-t-small sc-t-muted', 'start'));
    if (o.label) out.push(txt(o.w / 2, o.h + 12, o.label, 'sc-t sc-t-small', 'middle'));
    return out;
  },
});

/** A battery: the long plate is plus. */
defineKind('arch-battery', {
  size: [40, 60],
  anchors: (o) => ({ plus: [o.w / 2, 0], minus: [o.w / 2, o.h] }),
  draw(o) {
    const m = o.h / 2;
    return [
      ln(o.w / 2, 0, o.w / 2, m - 6, 'sc-line sc-line-wire'), ln(4, m - 6, o.w - 4, m - 6, 'am-plate-thin'),
      ln(12, m + 2, o.w - 12, m + 2, 'am-plate'), ln(o.w / 2, m + 2, o.w / 2, o.h, 'sc-line sc-line-wire'),
      txt(o.w - 2, m - 10, '+', 'sc-t sc-t-small', 'start'),
      o.label ? txt(o.w + 4, m + 20, o.label, 'sc-t sc-t-small sc-t-muted') : null,
    ];
  },
});

/** A push button: pressed, it joins the two wires. */
defineKind('arch-button', {
  size: [70, 50],
  draw(o) {
    const on = o.state === 'on';
    const y = o.h - 14;
    return [
      ln(0, y, 16, y, 'sc-line sc-line-wire'), s('circle', { cx: 18, cy: y, r: 3, class: 'am-dot' }),
      s('circle', { cx: o.w - 18, cy: y, r: 3, class: 'am-dot' }), ln(o.w - 16, y, o.w, y, 'sc-line sc-line-wire'),
      on ? ln(18, y - 4, o.w - 18, y - 4, 'am-arm am-arm-on') : ln(18, y - 14, o.w - 18, y - 14, 'am-arm'),
      ln(o.w / 2, on ? y - 4 : y - 14, o.w / 2, on ? 6 : 0, 'am-arm'),
      rect(o.w / 2 - 14, on ? 0 : -6, 28, 8, on ? 'am-key am-key-on' : 'am-key', 3),
      o.label ? txt(o.w / 2, o.h + 10, o.label, 'sc-t sc-t-small', 'middle') : null,
    ];
  },
});

export interface Band {
  from: number;
  to: number;
  label: string;
  /** '0', '1' (the two levels) or 'bad' (a reading the receiver cannot trust). */
  cls: '0' | '1' | 'bad';
}

/** A vertical voltage scale 0…max with the bands the receiver reads, and a marker at the voltage that arrived. */
defineKind('arch-scale', {
  size: [120, 260],
  draw(o) {
    const max = P(o, 'max', 5);
    const bands = P<Band[]>(o, 'bands', []);
    const marker = P<number | null>(o, 'marker', null);
    const bad = P(o, 'bad', false);
    const top = 10, bottom = o.h - 24, x0 = 44, bw = o.w - 50;
    const y = (v: number) => bottom - ((bottom - top) * v) / max;
    const out: (SVGElement | null)[] = [];
    for (const b of bands) {
      out.push(rect(x0, y(b.to), bw, Math.max(2, y(b.from) - y(b.to)), `am-band-${b.cls}`, 2));
      if (y(b.from) - y(b.to) >= 11) out.push(txt(x0 + bw / 2, (y(b.from) + y(b.to)) / 2 + 4, b.label, 'sc-t sc-t-tiny sc-t-mono', 'middle'));
    }
    for (let v = 0; v <= max; v++) {
      out.push(ln(x0 - 6, y(v), x0, y(v), 'sc-line sc-line-axis'));
      out.push(txt(x0 - 9, y(v) + 4, `${v}`, 'sc-t sc-t-tiny sc-t-mono', 'end'));
    }
    out.push(ln(x0, top, x0, bottom, 'sc-line sc-line-axis'));
    if (marker !== null) {
      const my = y(Math.max(0, Math.min(max, marker)));
      out.push(ln(x0 - 14, my, o.w, my, bad ? 'am-marker am-marker-bad' : 'am-marker'));
      out.push(s('path', { d: `M${x0 - 22} ${my - 6}l8 6l-8 6z`, class: bad ? 'am-key am-key-on am-marker-bad' : 'am-key' }));
    }
    if (o.label) out.push(txt(0, o.h - 6, o.label, 'sc-t sc-t-tiny sc-t-muted'));
    return out;
  },
});

export interface Field {
  bits: string;
  name: string;
  cls: 'op' | 'rd' | 'rs1' | 'rs2' | 'fn';
}

/** A machine word: 32 bit cells grouped into coloured fields with their names under them. */
defineKind('arch-word', {
  size: [800, 70],
  draw(o) {
    const fields = P<Field[]>(o, 'fields', []);
    const n = fields.reduce((a, f) => a + f.bits.length, 0) || 32;
    const cw = o.w / n;
    const out: SVGElement[] = [];
    let i = 0;
    for (const f of fields) {
      const x = i * cw;
      out.push(rect(x + 1, 0, f.bits.length * cw - 2, 30, `am-f-${f.cls}`, 3));
      [...f.bits].forEach((b, k) => out.push(txt(x + k * cw + cw / 2, 20, b, `sc-t sc-t-mono ${cw < 14 ? 'sc-t-tiny' : 'sc-t-small'}`, 'middle')));
      out.push(lines(x + (f.bits.length * cw) / 2, 46, f.name, Math.max(5, Math.floor((f.bits.length * cw) / 6)), 'sc-t sc-t-tiny', 12, 'middle'));
      i += f.bits.length;
    }
    return out;
  },
});

/** A transistor drawn as a switch controlled by its gate: `on` conducts. `props.type` is 'n' or 'p'. */
defineKind('arch-fet', {
  size: [60, 56],
  anchors: (o) => ({ top: [o.w - 14, 0], bottom: [o.w - 14, o.h], gate: [0, o.h / 2] }),
  draw(o) {
    const on = o.state === 'on';
    const p = String(P(o, 'type', 'n' as string)) === 'p';
    const x = o.w - 14, m = o.h / 2;
    return [
      ln(x, 0, x, m - 12, 'sc-line sc-line-wire'), ln(x, m + 12, x, o.h, 'sc-line sc-line-wire'),
      on ? ln(x, m - 12, x, m + 12, 'am-fet am-fet-on') : ln(x, m - 12, x - 10, m + 8, 'am-fet'),
      ln(0, m, x - 18, m, 'sc-line sc-line-wire'),
      p ? s('circle', { cx: x - 21, cy: m, r: 3, class: 'am-key' }) : null,
      txt(x + 6, m + 4, p ? 'p' : 'n', 'sc-t sc-t-tiny sc-t-muted'),
      o.label ? txt(2, m - 6, o.label, 'sc-t sc-t-tiny sc-t-mono') : null,
    ];
  },
});
