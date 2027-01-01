// The things of the living models of module 8 that the shared library and
// module 6 do not have: a state of a state diagram (a circle with its name,
// lit when the machine is in it), a traffic light with a pedestrian signal,
// and a strip of cells that shows, for every moment of a data change, what
// a flip-flop stored. Each kind draws itself from its state; a value is
// always written next to its colour (plan §11: never colour alone).

import { s } from '../../../core/dom';
import { defineKind, rect, txt, type Placed } from '../../../engine/scene';
import '../m06/kinds';
import './m08.css';

const P = <T>(o: Placed, k: string, d: T): T => ((o.props?.[k] as T | undefined) ?? d);

/** A state of a state diagram: `state` 'on' when the machine is in it, `sub` the output of the state. */
defineKind('m8-node', {
  size: [110, 56],
  draw(o) {
    const on = o.state === 'on';
    return [
      s('ellipse', { cx: o.w / 2, cy: o.h / 2, rx: o.w / 2 - 2, ry: o.h / 2 - 2, class: `m8-node${on ? ' m8-node-on' : ''}` }),
      txt(o.w / 2, o.h / 2 - (o.sub ? 2 : -4), o.label ?? '', `sc-t sc-t-small${on ? ' sc-t-strong' : ''}`, 'middle'),
      o.sub ? txt(o.w / 2, o.h / 2 + 14, o.sub, 'sc-t sc-t-tiny sc-t-muted', 'middle') : null,
    ];
  },
});

/** A traffic light for cars (red, yellow, green) and a pedestrian signal below; `props.lit` names the lit lamp. */
defineKind('m8-light', {
  size: [70, 190],
  draw(o) {
    const lit = P<string>(o, 'lit', 'g');
    const walk = P(o, 'walk', false);
    const lamp = (k: string, cy: number, name: string) => [
      s('circle', { cx: o.w / 2, cy, r: 17, class: `m8-lamp m8-lamp-${k}${lit === k ? ' m8-lamp-on' : ''}` }),
      txt(o.w / 2, cy + 4, lit === k ? name : '', 'sc-t sc-t-tiny sc-t-strong', 'middle'),
    ];
    return [
      rect(8, 0, o.w - 16, 124, 'm8-case', 8),
      ...lamp('r', 22, 'R'), ...lamp('y', 62, 'Y'), ...lamp('g', 102, 'G'),
      rect(14, 134, o.w - 28, 44, `m8-walk${walk ? ' m8-walk-on' : ''}`, 6),
      txt(o.w / 2, 161, walk ? 'WALK' : 'WAIT', 'sc-t sc-t-tiny sc-t-mono sc-t-strong', 'middle'),
    ];
  },
});

/** A strip of cells, one per moment: `props.cells` holds 'ok', 'old' or 'bad' and `props.sel` the chosen cell. */
defineKind('m8-strip', {
  size: [560, 46],
  draw(o) {
    const cells = P<{ label: string; v: string }[]>(o, 'cells', []);
    const sel = P(o, 'sel', -1);
    const w = o.w / Math.max(1, cells.length);
    return cells.flatMap((c, i) => [
      rect(i * w + 1, 0, w - 2, o.h - 16, `m8-cell m8-cell-${c.v}${i === sel ? ' m8-cell-sel' : ''}`, 3),
      txt(i * w + w / 2, (o.h - 16) / 2 + 4, c.v === 'ok' ? '✓' : c.v === 'old' ? '—' : '⨯', 'sc-t sc-t-tiny sc-t-strong', 'middle'),
      txt(i * w + w / 2, o.h - 2, c.label, 'sc-t sc-t-tiny sc-t-mono sc-t-muted', 'middle'),
    ]);
  },
});
