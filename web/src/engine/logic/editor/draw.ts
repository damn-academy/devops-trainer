// SVG drawings of the parts: gate shapes of the usual schematic symbols,
// boxes for flip-flops, memories and chips, lit LEDs and lamps, digits of the
// displays, switches and buttons that show their position, and in the 'keys'
// look (module 1) relay keys whose contact visibly closes, a battery and a
// lamp. Every drawing carries its name as text on the part, so a part is
// understood without its card (ДОС-7: colour is never the only sign).

import { s } from '../../../core/dom';
import { t } from '../../../core/i18n';
import { PRIMS } from '../primitives';
import type { Part } from '../types';
import { partName, type Box, type Look } from './model';

export interface PartState {
  /** A lamp or LED: lit, dark, or unknown. */
  on?: boolean | null;
  /** The position of a switch or button, the value of a constant. */
  value?: number;
  /** A hex display's digit. */
  digit?: string | null;
  /** Seven segments and the point. */
  segments?: (boolean | null)[];
  /** A transistor or key: 1 conducts, 0 open, 2 unknown. */
  conducts?: 0 | 1 | 2;
}

const txt = (x: number, y: number, str: string, cls = 'le-t', anchor = 'middle') => s('text', { x, y, class: cls, 'text-anchor': anchor }, str);

function gateBody(type: string, b: Box): SVGElement[] {
  const { x, y, w, h } = b;
  const bubble = ['nand', 'nor', 'xnor', 'not'].includes(type);
  const right = x + w - (bubble ? 8 : 0);
  const out: SVGElement[] = [];
  const base = type.replace(/^n(and|or)$/, '$1').replace('xnor', 'xor');
  if (type === 'not' || type === 'buf' || type === 'tri') {
    out.push(s('path', { d: `M${x + 8},${y + 4} L${right},${y + h / 2} L${x + 8},${y + h - 4} Z`, class: 'le-body' }));
  } else if (base === 'and') {
    const r = h / 2;
    out.push(s('path', { d: `M${x + 8},${y + 2} H${right - r} A${r - 2},${r - 2} 0 0 1 ${right - r},${y + h - 2} H${x + 8} Z`, class: 'le-body' }));
  } else if (base === 'or' || base === 'xor') {
    const x0 = x + 8;
    out.push(s('path', { d: `M${x0},${y + 2} Q${x0 + (right - x0) * 0.6},${y + 2} ${right},${y + h / 2} Q${x0 + (right - x0) * 0.6},${y + h - 2} ${x0},${y + h - 2} Q${x0 + 12},${y + h / 2} ${x0},${y + 2} Z`, class: 'le-body' }));
    if (base === 'xor') out.push(s('path', { d: `M${x0 - 6},${y + 2} Q${x0 + 6},${y + h / 2} ${x0 - 6},${y + h - 2}`, class: 'le-line' }));
  } else if (type === 'mux') {
    out.push(s('path', { d: `M${x + 6},${y} L${x + w - 6},${y + 12} L${x + w - 6},${y + h - 12} L${x + 6},${y + h} Z`, class: 'le-body' }));
  } else {
    out.push(s('rect', { x, y, width: w, height: h, rx: 4, class: 'le-body' }));
  }
  if (bubble) out.push(s('circle', { cx: right + 4, cy: y + h / 2, r: 4, class: 'le-body' }));
  return out;
}

/** The symbol text written inside a gate: «&», «≥1», «=1», as on IEC symbols, so shape and text agree. */
const GATE_MARK: Record<string, string> = { and: '&', nand: '&', or: '≥1', nor: '≥1', xor: '=1', xnor: '=1', not: '1', buf: '1', tri: '▽', mux: 'MUX', decoder: 'DEC' };

/** Draws one part; `box` from partBox. */
export function drawPart(p: Part, b: Box, look: Look, st: PartState = {}): SVGElement[] {
  const { x, y, w, h } = b;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const name = p.label ?? p.id;
  const out: SVGElement[] = [];
  const fam = PRIMS[p.type]?.family;
  switch (p.type) {
    case 'switch': case 'button': {
      const onv = (st.value ?? 0) & 1;
      out.push(s('rect', { x, y, width: w, height: h, rx: h / 2, class: `le-body le-sw${onv ? ' on' : ''}` }));
      out.push(s('circle', { cx: onv ? x + w - h / 2 : x + h / 2, cy, r: h / 2 - 4, class: 'le-knob' }));
      out.push(txt(cx, y - 4, name, 'le-name'));
      out.push(txt(onv ? x + 14 : x + w - 14, cy + 4, String(onv), 'le-v'));
      break;
    }
    case 'clock': case 'const': {
      out.push(s('rect', { x, y, width: w, height: h, rx: 4, class: 'le-body' }));
      out.push(txt(cx, cy + 4, p.type === 'clock' ? '⎍ clk' : String(p.params?.value ?? 0)));
      out.push(txt(cx, y - 4, name, 'le-name'));
      break;
    }
    case 'led': case 'lamp': {
      const lit = st.on === true;
      out.push(s('circle', { cx, cy, r: w / 2 - 2, class: `le-body le-lamp${lit ? ' lit' : ''}${st.on === null ? ' unk' : ''}` }));
      if (p.type === 'lamp') out.push(s('path', { d: `M${cx - 9},${cy - 9} L${cx + 9},${cy + 9} M${cx + 9},${cy - 9} L${cx - 9},${cy + 9}`, class: 'le-line' }));
      out.push(txt(cx, y + h + 14, lit ? t({ ru: 'горит', en: 'lit' }) : st.on === null ? t({ ru: 'неизвестно', en: 'unknown' }) : t({ ru: 'не горит', en: 'dark' }), 'le-name'));
      out.push(txt(cx, y - 4, name, 'le-name'));
      break;
    }
    case 'hex': {
      out.push(s('rect', { x, y, width: w, height: h, rx: 4, class: 'le-body le-disp' }));
      out.push(txt(cx, cy + 12, st.digit ?? '?', 'le-digit'));
      out.push(txt(cx, y - 4, name, 'le-name'));
      break;
    }
    case 'seg7': {
      out.push(s('rect', { x, y, width: w, height: h, rx: 4, class: 'le-body le-disp' }));
      const sx = x + 14; const sy = y + 50; const L = 30;
      const segs: [number, number, number, number][] = [[sx, sy, sx + L, sy], [sx + L, sy, sx + L, sy + L], [sx + L, sy + L, sx + L, sy + 2 * L], [sx, sy + 2 * L, sx + L, sy + 2 * L], [sx, sy + L, sx, sy + 2 * L], [sx, sy, sx, sy + L], [sx, sy + L, sx + L, sy + L]];
      segs.forEach(([a, bb, c, d], i) => out.push(s('line', { x1: a, y1: bb, x2: c, y2: d, class: `le-seg${st.segments?.[i] ? ' lit' : ''}` })));
      out.push(txt(cx, y - 4, name, 'le-name'));
      break;
    }
    case 'power': {
      if (look === 'keys') {
        out.push(s('rect', { x: x + 6, y: y + 6, width: w - 12, height: h - 12, rx: 3, class: 'le-body le-bat' }));
        out.push(txt(cx, y + 20, '+', 'le-t'));
        out.push(txt(cx, y + h - 10, '−', 'le-t'));
      } else {
        out.push(s('path', { d: `M${x},${y + h / 2} H${x + w} M${cx},${y + h / 2} V${y + h}`, class: 'le-line' }));
        out.push(txt(cx, y + h / 2 - 4, 'VDD', 'le-name'));
      }
      out.push(txt(cx, y - 4, t(partName(p, look)), 'le-name'));
      break;
    }
    case 'ground': {
      out.push(s('path', { d: `M${cx},${y} V${y + 12} M${x},${y + 12} H${x + w} M${x + 6},${y + 18} H${x + w - 6} M${x + 11},${y + 24} H${x + w - 11}`, class: 'le-line' }));
      break;
    }
    case 'pullup': {
      out.push(s('path', { d: `M${x},${cy} l4,-6 l6,12 l6,-12 l6,12 l4,-6`, class: 'le-line' }));
      out.push(txt(cx, y - 2, 'R↑', 'le-name'));
      break;
    }
    case 'nmos': case 'pmos': {
      if (look === 'keys') {
        // A relay key: a coil on top moves the contact; the contact closes when the control wire carries 1.
        const closed = st.conducts === 1;
        out.push(s('rect', { x: cx - 14, y: y + 2, width: 28, height: 14, rx: 3, class: `le-body le-coil${closed ? ' on' : ''}` }));
        out.push(s('path', { d: `M${cx - 10},${y + 9} h20`, class: 'le-line' }));
        const ly = y + h - 15;
        out.push(s('circle', { cx: x + 14, cy: ly, r: 3, class: 'le-dot' }));
        out.push(s('circle', { cx: x + w - 14, cy: ly, r: 3, class: 'le-dot' }));
        out.push(s('path', { d: `M${x},${ly} H${x + 14} M${x + w - 14},${ly} H${x + w}`, class: 'le-line' }));
        out.push(s('line', { x1: x + 14, y1: ly, x2: x + w - 14, y2: closed ? ly : ly - 14, class: `le-contact${closed ? ' on' : ''}` }));
        out.push(txt(cx, y + h + 12, t(closed ? { ru: 'замкнут', en: 'closed' } : st.conducts === 2 ? { ru: 'неизвестно', en: 'unknown' } : { ru: 'разомкнут', en: 'open' }), 'le-name'));
        out.push(txt(x + w + 2, y + 10, name, 'le-name', 'start'));
      } else {
        const gx = cx;
        out.push(s('path', { d: `M${x},${y + h - 15} H${x + 12} V${y + 26} H${x + w - 12} V${y + h - 15} H${x + w} M${x + 10},${y + 20} H${x + w - 10} M${gx},${y} V${p.type === 'pmos' ? y + 12 : y + 20}`, class: `le-line${st.conducts === 1 ? ' on' : ''}` }));
        if (p.type === 'pmos') out.push(s('circle', { cx: gx, cy: y + 16, r: 4, class: 'le-body' }));
        out.push(txt(cx, y + h + 12, `${p.type} ${name}`, 'le-name'));
      }
      break;
    }
    case 'vga': {
      out.push(s('rect', { x, y, width: w, height: h - 14, rx: 6, class: 'le-body le-disp' }));
      out.push(s('rect', { x: cx - 10, y: y + h - 14, width: 20, height: 10, class: 'le-body' }));
      out.push(txt(cx, y + h / 2 - 4, 'VGA', 'le-t'));
      out.push(txt(cx, y - 4, name, 'le-name'));
      break;
    }
    case 'split': case 'merge': {
      out.push(s('rect', { x: x + 6, y, width: 8, height: h, class: 'le-bar' }));
      break;
    }
    default: {
      if (fam === 'gate') {
        out.push(...gateBody(p.type, b));
        out.push(txt(x + w / 2 - 2, cy + 4, GATE_MARK[p.type] ?? ''));
        out.push(txt(cx, y - 4, `${name}`, 'le-name'));
      } else {
        out.push(s('rect', { x, y, width: w, height: h, rx: 4, class: 'le-body' }));
        const title = p.type.startsWith('chip:') ? p.type.slice(5) : t(PRIMS[p.type]?.name ?? { ru: p.type, en: p.type });
        out.push(txt(cx, y + 16, title, 'le-t'));
        if (p.type === 'dff') out.push(s('path', { d: `M${x},${y + h - 20} l8,5 l-8,5`, class: 'le-line' }));
        out.push(txt(cx, y - 4, name, 'le-name'));
      }
    }
  }
  return out;
}
