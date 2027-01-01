// The things of the living models of module 6 that the shared library does
// not have: a relay contact that closes (or, as a break contact, opens) when
// its button is pressed, a logic gate with its output value, a truth table
// with the current row and the rows where two formulas differ, the pan
// scales of formulas, a waveform of several signals and a cell of a
// Karnaugh map. Each kind draws itself from its state; the engine moves it
// between frames (engine/scene). A value is always written as 0 or 1 next to
// its colour (plan §11: never colour alone).

import { s } from '../../../core/dom';
import { defineKind, rect, txt, type Placed } from '../../../engine/scene';
import '../m01/kinds';
import './m06.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);
const ln = (x1: number, y1: number, x2: number, y2: number, cls: string) => s('line', { x1, y1, x2, y2, class: cls });
const path = (d: string, cls: string) => s('path', { d, class: cls });

/**
 * A relay contact between two wire ends. A make contact (the default) is open
 * until its button is pressed; a break contact (`props.nc`) is closed until
 * pressed. `state` is 'on' when current can pass.
 */
defineKind('m6-contact', {
  size: [90, 44],
  draw(o) {
    const on = o.state === 'on';
    const nc = P(o, 'nc', false);
    const y = o.h - 12;
    const a = 22, b = o.w - 22;
    return [
      ln(0, y, a, y, `sc-line sc-line-${on ? 'live' : 'wire'}`),
      ln(b, y, o.w, y, `sc-line sc-line-${on ? 'live' : 'wire'}`),
      s('circle', { cx: a, cy: y, r: 3.5, class: 'am-dot' }),
      s('circle', { cx: b, cy: y, r: 3.5, class: 'am-dot' }),
      on ? ln(a, y, b, y, 'am-arm am-arm-on') : ln(a, y, b - 4, y - 16, 'am-arm'),
      nc ? ln(o.w / 2 - 10, y + 7, o.w / 2 + 10, y + 7, 'm6-nc') : null,
      rect(o.w / 2 - 16, 0, 32, 16, `m6-tag${on ? ' m6-tag-on' : ''}`, 4),
      txt(o.w / 2, 12, o.label ?? '', 'sc-t sc-t-small sc-t-mono', 'middle'),
      o.sub ? txt(o.w / 2, o.h + 10, o.sub, 'sc-t sc-t-tiny sc-t-muted', 'middle') : null,
    ];
  },
});

/** A gate: AND (flat back, round front), OR (curved), NOT (triangle and ring); the output value sits at its tip. */
defineKind('m6-gate', {
  size: [64, 48],
  draw(o) {
    const type = P<string>(o, 'type', 'and');
    const v = o.state === '1' ? '1' : o.state === '0' ? '0' : '?';
    const cls = `m6-gate${v === '1' ? ' m6-gate-1' : ''}`;
    const w = o.w, h = o.h;
    let body: SVGElement;
    if (type === 'and') body = path(`M0 0H${w / 2}A${h / 2} ${h / 2} 0 0 1 ${w / 2} ${h}H0Z`, cls);
    else if (type === 'or') body = path(`M0 0Q${w * 0.6} 0 ${w} ${h / 2}Q${w * 0.6} ${h} 0 ${h}Q${w * 0.25} ${h / 2} 0 0Z`, cls);
    else body = path(`M0 4L${w - 12} ${h / 2}L0 ${h - 4}Z`, cls);
    return [
      body,
      type === 'not' ? s('circle', { cx: w - 7, cy: h / 2, r: 5, class: cls }) : null,
      txt(type === 'not' ? w / 3 : w / 2 - 6, h / 2 + 4, o.label ?? '', 'sc-t sc-t-small', 'middle'),
      txt(w + 6, h / 2 - 6, v, `sc-t sc-t-small sc-t-mono m6-v m6-v-${v === '?' ? 'x' : v}`),
    ];
  },
});

/**
 * A truth table: `head` (the inputs, then the outputs), `rows` of numbers
 * (2 for «×», a row that never happens; 3 for «?», not computed yet), the current row `cur`, the rows
 * `bad` where two formulas differ, and `outs` columns drawn bold.
 */
defineKind('m6-table', {
  size: [120, 200],
  draw(o) {
    const head = P<string[]>(o, 'head', []);
    const rows = P<number[][]>(o, 'rows', []);
    const cur = P(o, 'cur', -1);
    const bad = P<number[]>(o, 'bad', []);
    const outs = P(o, 'outs', 1);
    const cw = o.w / Math.max(1, head.length);
    const rh = Math.min(18, (o.h - 18) / Math.max(1, rows.length));
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, 18 + rh * rows.length, 'm6-tbl', 4)];
    head.forEach((hd, j) => out.push(txt(cw * j + cw / 2, 13, hd, `sc-t sc-t-tiny sc-t-mono${j >= head.length - outs ? ' m6-out' : ''}`, 'middle')));
    out.push(ln(0, 18, o.w, 18, 'm6-rule'));
    out.push(ln(cw * (head.length - outs), 0, cw * (head.length - outs), 18 + rh * rows.length, 'm6-rule'));
    rows.forEach((r, i) => {
      const y = 18 + i * rh;
      if (bad.includes(i)) out.push(rect(1, y, o.w - 2, rh, 'm6-row-bad', 2));
      else if (i === cur) out.push(rect(1, y, o.w - 2, rh, 'm6-row-cur', 2));
      r.forEach((v, j) => out.push(txt(cw * j + cw / 2, y + rh - 4, v === 2 ? '×' : v === 3 ? '?' : String(v), `sc-t sc-t-tiny sc-t-mono${j >= head.length - outs ? ' m6-out' : ''}`, 'middle')));
    });
    return out;
  },
});

/** Pan scales: `tilt` from −1 (the left pan down) to 1 (the right pan down), 0 balanced; the formulas lie on the pans. */
defineKind('m6-scale', {
  size: [400, 150],
  draw(o) {
    const tilt = Math.max(-1, Math.min(1, P(o, 'tilt', 0)));
    const cx = o.w / 2;
    const arm = o.w / 2 - 50;
    const dy = tilt * 18;
    const lx = cx - arm, rx = cx + arm;
    const ly = 40 - dy, ry = 40 + dy;
    const left = P(o, 'left', ''), right = P(o, 'right', '');
    const ok = Math.abs(tilt) < 0.01;
    return [
      path(`M${cx - 30} ${o.h}H${cx + 30}L${cx} ${o.h - 20}Z`, 'm6-stand'),
      ln(cx, o.h - 20, cx, 40, 'm6-post'),
      ln(lx, ly, rx, ry, `m6-beam${ok ? '' : ' m6-beam-bad'}`),
      s('circle', { cx, cy: 40, r: 5, class: 'm6-pivot' }),
      ln(lx, ly, lx, ly + 34, 'm6-post'), ln(rx, ry, rx, ry + 34, 'm6-post'),
      path(`M${lx - 60} ${ly + 34}h120l-14 16h-92z`, 'm6-pan'),
      path(`M${rx - 60} ${ry + 34}h120l-14 16h-92z`, 'm6-pan'),
      txt(lx, ly + 28, left, 'sc-t sc-t-small sc-t-mono', 'middle'),
      txt(rx, ry + 28, right, `sc-t sc-t-small sc-t-mono${ok ? '' : ' m6-bad-t'}`, 'middle'),
      txt(cx, 18, ok ? '=' : '≠', `sc-t m6-eq${ok ? '' : ' m6-bad-t'}`, 'middle'),
    ];
  },
});

/**
 * Waveforms: `signals` with a value per time unit (`v[t]`), drawn up to time
 * `now`; `mark` draws a red band where a signal dips although it should not.
 */
defineKind('m6-wave', {
  size: [560, 120],
  draw(o) {
    const sig = P<{ name: string; v: number[]; mark?: [number, number] }[]>(o, 'signals', []);
    const tmax = P(o, 'tmax', 10);
    const now = P(o, 'now', tmax);
    const lw = 60;
    const dx = (o.w - lw - 10) / tmax;
    const rh = o.h / Math.max(1, sig.length);
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, o.h, 'm6-tbl', 4)];
    for (let t = 0; t <= tmax; t++) out.push(ln(lw + t * dx, 0, lw + t * dx, o.h, 'm6-grid'));
    sig.forEach((sg, i) => {
      const top = i * rh + 6, bot = (i + 1) * rh - 6;
      out.push(txt(6, (top + bot) / 2 + 4, sg.name, 'sc-t sc-t-tiny sc-t-mono'));
      if (sg.mark && sg.mark[0] <= now) out.push(rect(lw + sg.mark[0] * dx, i * rh + 2, (Math.min(now, sg.mark[1]) - sg.mark[0]) * dx, rh - 4, 'm6-row-bad', 2));
      let d = '';
      for (let t = 0; t < Math.min(now, tmax); t++) {
        const y = sg.v[t] ? top : bot;
        d += t === 0 ? `M${lw} ${y}` : `V${y}`;
        d += `H${lw + (t + 1) * dx}`;
      }
      if (d) out.push(path(d, 'm6-trace'));
      const last = sg.v[Math.max(0, Math.min(now, tmax) - 1)];
      if (now > 0) out.push(txt(lw + Math.min(now, tmax) * dx + 3, (top + bot) / 2 + 4, String(last ?? 0), `sc-t sc-t-tiny sc-t-mono m6-v-${last ? '1' : '0'}`));
    });
    return out;
  },
});

/** A cell of a Karnaugh map: 1, 0 or × (a code that never comes), selected or not. */
defineKind('m6-cell', {
  size: [52, 40],
  draw(o) {
    const v = o.state ?? '0';
    const sel = P(o, 'sel', false);
    const hint = P(o, 'hint', false);
    return [
      rect(1, 1, o.w - 2, o.h - 2, `m6-cell m6-cell-${v === '×' ? 'x' : v}${sel ? ' m6-cell-sel' : ''}${hint ? ' m6-cell-hint' : ''}`, 4),
      txt(o.w / 2, o.h / 2 + 5, v, 'sc-t sc-t-mono', 'middle'),
      o.sub ? txt(o.w - 4, 11, o.sub, 'sc-t sc-t-tiny sc-t-muted', 'end') : null,
    ];
  },
});

/** The outline of a group on a Karnaugh map (one rectangle; a group across an edge is several). */
defineKind('m6-loop', {
  size: [52, 40],
  draw(o) {
    return [rect(0, 0, o.w, o.h, `m6-loop m6-loop-${P(o, 'c', 0) % 4}`, 12)];
  },
});

/** A small seven-segment digit with the segment of the task highlighted and the lit segments of `digit`. */
defineKind('m6-seg', {
  size: [60, 96],
  draw(o) {
    const on = P<string>(o, 'on', '');
    const mark = P<string>(o, 'mark', '');
    const x = 12, y = 10, L = 34;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x, y, x + L, y], b: [x + L, y, x + L, y + L], c: [x + L, y + L, x + L, y + 2 * L], d: [x, y + 2 * L, x + L, y + 2 * L],
      e: [x, y + L, x, y + 2 * L], f: [x, y, x, y + L], g: [x, y + L, x + L, y + L],
    };
    const out: (SVGElement | null)[] = [rect(0, 0, o.w, o.h, 'm6-tbl', 6)];
    for (const [k, [a, b, c, d]] of Object.entries(seg)) {
      out.push(ln(a, b, c, d, `m6-seg${on.includes(k) ? ' m6-seg-on' : ''}${mark === k ? ' m6-seg-mark' : ''}`));
      if (mark === k) out.push(txt(k === 'e' || k === 'f' ? a - 8 : a + 8, (b + d) / 2 + 4, k, 'sc-t sc-t-tiny sc-t-mono', 'middle'));
    }
    return out;
  },
});
