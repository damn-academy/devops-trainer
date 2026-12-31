// Drawing helpers of the module 3 models: circles, arrows with a head drawn
// as a path (the deep kit has no markers), the lamps of a property and a
// point-element. The models' own colours are in m03.css.

import { s } from '../../../core/dom';
import { path, text, type Pt } from '../../deep/explainers/kit';
import './m03.css';

export const circle = (x: number, y: number, r: number, cls = ''): SVGElement => s('circle', { cx: x, cy: y, r, class: cls });

/** An arrow from a to b that stops `gap` short of both ends, with a head at b; `bend` curves it sideways. */
export function arrow(a: Pt, b: Pt, cls = 'm3-arrow', gap = 12, bend = 0): SVGElement {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const p0: Pt = [a[0] + ux * gap, a[1] + uy * gap];
  const p1: Pt = [b[0] - ux * gap, b[1] - uy * gap];
  const mx = (p0[0] + p1[0]) / 2 - uy * bend, my = (p0[1] + p1[1]) / 2 + ux * bend;
  // The head points along the last part of the curve.
  const hx = p1[0] - mx, hy = p1[1] - my;
  const hl = Math.hypot(hx, hy) || 1;
  const vx = hx / hl, vy = hy / hl;
  const head = `M${p1[0]} ${p1[1]} L${p1[0] - vx * 8 - vy * 4} ${p1[1] - vy * 8 + vx * 4} L${p1[0] - vx * 8 + vy * 4} ${p1[1] - vy * 8 - vx * 4} Z`;
  const g = s('g', { class: cls });
  g.append(path(bend ? `M${p0[0]} ${p0[1]} Q${mx} ${my} ${p1[0]} ${p1[1]}` : `M${p0[0]} ${p0[1]} L${p1[0]} ${p1[1]}`, 'm3-shaft'));
  g.append(path(head, 'm3-head'));
  return g;
}

/** A loop arrow from a point to itself (a pair (a, a) of a relation), drawn above the point. */
export function loop(a: Pt, cls = 'm3-arrow', r = 14): SVGElement {
  const g = s('g', { class: cls });
  g.append(path(`M${a[0] - 6} ${a[1] - r + 2} C${a[0] - 22} ${a[1] - r - 26} ${a[0] + 22} ${a[1] - r - 26} ${a[0] + 6} ${a[1] - r + 2}`, 'm3-shaft'));
  g.append(path(`M${a[0] + 6} ${a[1] - r + 2} l-1 -9 l-6 5 Z`, 'm3-head'));
  return g;
}

/** A lamp: a round light with a label; lit means the property holds. */
export function lamp(x: number, y: number, label: string, lit: boolean): SVGElement[] {
  return [circle(x, y, 8, lit ? 'm3-lamp-on' : 'm3-lamp-off'), text(x + 14, y + 4, label, lit ? 'dx-small' : 'dx-small dx-muted')];
}
