// The square sheet as SVG: sheet units [0,1]² mapped to pixels with the
// origin at the bottom left, as in the rest of the fold engine.

import { s } from '../../../../core/dom';
import type { Assign, Crease, CreaseRole, Vec } from '../types';

export const SIZE = 400;
export const PAD = 28;

export const X = (p: Vec): number => PAD + p[0] * SIZE;
export const Y = (p: Vec): number => PAD + (1 - p[1]) * SIZE;
export const px = (p: Vec): string => `${X(p).toFixed(2)},${Y(p).toFixed(2)}`;

export function sheetSvg(label: string, w = 1, hgt = 1): SVGSVGElement {
  return s('svg.fd-sheet', { viewBox: `0 0 ${SIZE * w + 2 * PAD} ${SIZE * hgt + 2 * PAD}`, role: 'img', 'aria-label': label }) as SVGSVGElement;
}

export function paper(w = 1, hgt = 1): SVGElement {
  return s('rect.fd-paper', { x: PAD, y: PAD + SIZE * (1 - hgt), width: SIZE * w, height: SIZE * hgt });
}

export const poly = (pts: Vec[], cls: string, extra: Record<string, string | number> = {}): SVGElement => s('polygon', { class: cls, points: pts.map(px).join(' '), ...extra });

export const line = (a: Vec, b: Vec, cls: string, extra: Record<string, string | number> = {}): SVGElement => s('line', { class: cls, x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), ...extra });

export const circle = (c: Vec, r: number, cls: string, extra: Record<string, string | number> = {}): SVGElement => s('circle', { class: cls, cx: X(c), cy: Y(c), r: r * SIZE, ...extra });

export const label = (p: Vec, text: string, cls = 'fd-label', dy = 0): SVGElement => s('text', { class: cls, x: X(p), y: Y(p) + dy, 'text-anchor': 'middle' }, text);

/** CSS class of a crease by its role and assignment: valley dashed, mountain dash-dot-dot (FOLD-ENGINE.md §6). */
export function creaseClass(c: { assign: Assign; role?: CreaseRole }): string {
  const a = c.assign === 'M' ? 'fd-m' : c.assign === 'V' ? 'fd-v' : c.assign === 'F' ? 'fd-f' : 'fd-u';
  return `fd-crease ${a} fd-role-${c.role ?? 'other'}`;
}

export function creaseLine(c: Crease, extra: Record<string, string | number> = {}): SVGElement {
  return line(c.a, c.b, creaseClass(c), extra);
}
