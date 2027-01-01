// Drawing helpers shared by the graph models of module 10: vertices as
// labelled discs, edges as lines (repeated edges of a multigraph bend apart),
// and small labels next to a vertex. Every model keeps its own layout.

import { line, path, rect, text } from '../../deep/explainers/kit';
import type { Edge, Pt } from './logic';

export interface GraphLook {
  /** Extra class of an edge by its index. */
  edge?(i: number): string;
  /** Extra class of a vertex disc. */
  vertex?(i: number): string;
  /** The label inside a vertex. */
  label(i: number): string;
  /** A small note next to a vertex (its degree, its day). */
  note?(i: number): string;
  /** A label in the middle of an edge (its price). */
  edgeLabel?(i: number): string;
  r?: number;
  /** A control point that bends a single edge around something in its way. */
  bend?(i: number): Pt | undefined;
}

/** Edges first, then vertices, so the discs cover the line ends. */
export function drawGraph(g: SVGGElement, pos: Pt[], edges: Edge[], look: GraphLook): void {
  const r = look.r ?? 15;
  const seen = new Map<string, number>();
  const total = new Map<string, number>();
  for (const [u, v] of edges) { const k = u < v ? `${u}-${v}` : `${v}-${u}`; total.set(k, (total.get(k) ?? 0) + 1); }
  edges.forEach(([u, v], i) => {
    const k = u < v ? `${u}-${v}` : `${v}-${u}`;
    const m = total.get(k)!, j = seen.get(k) ?? 0;
    seen.set(k, j + 1);
    const a = pos[u], b = pos[v];
    const cls = `m10-e ${look.edge?.(i) ?? ''}`;
    const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let at = mid;
    const bend = look.bend?.(i);
    if (bend) {
      at = [(a[0] + 2 * bend[0] + b[0]) / 4, (a[1] + 2 * bend[1] + b[1]) / 4];
      g.append(path(`M${a[0]},${a[1]} Q${bend[0]},${bend[1]} ${b[0]},${b[1]}`, cls));
    } else if (m === 1) g.append(line(a, b, cls));
    else {
      // Bend the copies of one edge apart, symmetrically around the straight line.
      const off = (j - (m - 1) / 2) * 34;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      const c: Pt = [mid[0] + nx * off * 2, mid[1] + ny * off * 2];
      at = [mid[0] + nx * off, mid[1] + ny * off];
      g.append(path(`M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`, cls));
    }
    const lab = look.edgeLabel?.(i);
    if (lab) {
      g.append(rect(at[0] - 11, at[1] - 9, 22, 17, 'm10-tag', 4));
      g.append(text(at[0], at[1] + 4, lab, 'dx-small dx-mono', 0, 'middle'));
    }
  });
  pos.forEach((p, i) => {
    g.append(rect(p[0] - r, p[1] - r, 2 * r, 2 * r, `m10-v ${look.vertex?.(i) ?? ''}`, r));
    g.append(text(p[0], p[1] + 4, look.label(i), 'dx-small m10-vl', 0, 'middle'));
    const note = look.note?.(i);
    if (note) g.append(text(p[0] + r + 3, p[1] - r + 2, note, 'dx-small dx-mono m10-note', 0, 'start'));
  });
}

/** Points on a circle, starting at the top and going clockwise. */
export function ring(n: number, cx: number, cy: number, rad: number, turn = 0): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + turn + (2 * Math.PI * i) / n;
    return [Math.round(cx + rad * Math.cos(a)), Math.round(cy + rad * Math.sin(a))] as Pt;
  });
}

/** Latin capitals for vertex names: A, B, C… */
export const NAME = (i: number): string => String.fromCharCode(65 + i);
