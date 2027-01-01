// The things of the living models of module 12 that the shared library does
// not have: a unit of Krokha-8 (a register, the memory, the ALU) that lights
// up when it writes the bus or reads it, a stub that joins a unit to the
// bus, the bus itself with its value in large digits, a row of sixteen
// memory cells, and a dot of the diode matrix. Each kind draws itself from
// its state; who writes and who reads is written next to the colour
// (plan §11: never colour alone).

import { s } from '../../../core/dom';
import { defineKind, rect, txt, type Placed } from '../../../engine/scene';
import './m12.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);
type Pt = [number, number];

/** A unit: `label` is its name, `sub` its value; `state` 'w' (writes the bus), 'r' (reads it), 'x' (in a conflict). */
defineKind('m12-unit', {
  size: [80, 46],
  draw(o) {
    const st = o.state ?? '';
    const role = st === 'w' ? '↑' : st === 'r' ? '↓' : st === 'x' ? '⨯' : '';
    return [
      rect(0, 0, o.w, o.h, `m12-box${st ? ` m12-box-${st}` : ''}`, 6),
      txt(o.w / 2, 15, o.label ?? '', 'sc-t sc-t-small sc-t-strong', 'middle'),
      txt(o.w / 2, o.h - 9, o.sub ?? '', 'sc-t sc-t-mono', 'middle'),
      role ? txt(o.w - 5, 13, role, 'sc-t sc-t-small sc-t-strong', 'end') : null,
    ];
  },
});

/** A stub between a unit and the bus, from `pa` to `pb`, lit like its unit. */
defineKind('m12-stub', {
  size: [0, 0],
  absolute: true,
  bbox(o) {
    const a = P<Pt>(o, 'pa', [0, 0]), b = P<Pt>(o, 'pb', [0, 0]);
    return { x: Math.min(a[0], b[0]) - 3, y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 6, h: Math.abs(a[1] - b[1]) };
  },
  draw(o) {
    const a = P<Pt>(o, 'pa', [0, 0]), b = P<Pt>(o, 'pb', [0, 0]);
    return [s('path', { d: `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, class: `m12-stub${o.state ? ` m12-stub-${o.state}` : ''}` })];
  },
});

/** The bus: a thick line across the drawing with its value in large digits; `state` 'x' on a conflict. */
defineKind('m12-bus', {
  size: [600, 40],
  draw(o) {
    const x = o.state === 'x';
    return [
      s('path', { d: `M4 ${o.h - 6}L${o.w - 4} ${o.h - 6}`, class: `m12-busline${x ? ' m12-busline-x' : ''}` }),
      txt(o.w - 8, o.h - 14, o.label ?? '', `sc-t sc-t-big sc-t-mono${x ? ' sc-t-err' : ''}`, 'end'),
      P<boolean>(o, 'subRight', false) ? txt(o.w - 56, o.h - 14, o.sub ?? '', 'sc-t sc-t-small', 'end') : txt(8, o.h - 14, o.sub ?? '', 'sc-t sc-t-small', 'start'),
    ];
  },
});

/** Sixteen memory cells; `props.mem` the bytes, `props.mar` the address in MAR, `props.role` 'w' or 'r' for that cell. */
defineKind('m12-mem', {
  size: [480, 34],
  draw(o) {
    const mem = P<number[]>(o, 'mem', []);
    const mar = P(o, 'mar', -1);
    const role = P<string>(o, 'role', '');
    const w = o.w / 16;
    return mem.flatMap((v, i) => [
      rect(i * w + 1, 0, w - 2, o.h, `m12-box${i === mar && role ? ` m12-box-${role}` : ''}`, 3),
      txt(i * w + w / 2, 11, String(i), 'sc-t sc-t-tiny sc-t-muted', 'middle'),
      txt(i * w + w / 2, o.h - 5, String(v), `sc-t sc-t-tiny sc-t-mono${i === mar ? ' sc-t-strong' : ''}`, 'middle'),
    ]);
  },
});

/** A dot of the diode matrix: `state` 'on' or 'off'; `props.cur` in the current row, `props.x` in a conflict. */
defineKind('m12-dot', {
  size: [22, 20],
  draw(o) {
    const on = o.state === 'on';
    const cls = `m12-dotc${on ? ' m12-dotc-on' : ''}${P(o, 'cur', false) ? ' m12-dotc-cur' : ''}${on && P(o, 'x', false) ? ' m12-dotc-x' : ''}`;
    return [rect(1, 1, o.w - 2, o.h - 2, 'm12-box', 2), s('circle', { cx: o.w / 2, cy: o.h / 2, r: on ? 6 : 3, class: cls })];
  },
});

/** The cursor of the control store: a bar over the current row. */
defineKind('m12-rowbar', {
  size: [500, 20],
  draw(o) { return [rect(0, 0, o.w, o.h, 'm12-rowbar', 3)]; },
});
