// SVG drawing shared by both maps: the axis header (eras, years, versions),
// the background grid, the hatch and arrow definitions, and feature bars.

import { s } from '../../../core/dom';
import { t } from '../../../core/i18n';
import { VERSIONS, type Era } from '../data/versions';
import type { Axis } from './axis';
import { ERA_TITLES } from './labels';
import { BAR_Y, LABEL_Y, ROW_H, estimateLabel, type Bar, type FeatureBar } from './layout';

export const AXIS_H = 68;
const ERA_H = 16;
const YEAR_Y = 30;

let seq = 0;

export interface Defs {
  el: SVGElement;
  hatch: string;
  hatchGrey: string;
  arrow: string;
}

/** Pattern and marker definitions with ids unique to one mounted map. */
export function makeDefs(): Defs {
  const n = ++seq;
  const hatch = `tmm-hatch-${n}`;
  const hatchGrey = `tmm-hatchg-${n}`;
  const arrow = `tmm-arrow-${n}`;
  const pattern = (id: string, cls: string) =>
    s('pattern', { id, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      s(`rect.${cls}-bg`, { width: 5, height: 5 }),
      s(`line.${cls}`, { x1: 0, y1: 0, x2: 0, y2: 5, 'stroke-width': 2.2 }));
  const el = s('defs', {},
    pattern(hatch, 'tmm-hatch'),
    pattern(hatchGrey, 'tmm-hatchg'),
    s('marker', { id: arrow, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
      s('path.tmm-arrowhead', { d: 'M0,0 L8,4 L0,8 z' })));
  return { el, hatch, hatchGrey, arrow };
}

/** Era bands, year lines and the light column grid behind the bars. */
export function drawGrid(axis: Axis, height: number): SVGElement {
  const g = s('g.tmm-grid', { 'aria-hidden': 'true' });
  for (const e of axis.eras) g.append(s(`rect.tmm-era-bg.era-${e.era}`, { x: e.x0, y: 0, width: e.x1 - e.x0, height }));
  if (axis.prefixW) g.append(s('rect.tmm-prefix-bg', { x: 0, y: 0, width: axis.prefixW, height }));
  for (const y of axis.years) g.append(s('line.tmm-year-line', { x1: y.x, x2: y.x, y1: 0, y2: height }));
  return g;
}

/** The sticky header over the plot: eras, years and one rotated label per version. */
export function drawAxisHeader(axis: Axis, opts: { prefixLabel?: string; eraLabel?: (e: Era, w: number) => string } = {}): SVGSVGElement {
  const svg = s('svg.tmm-axis-svg', { width: axis.width, height: AXIS_H, viewBox: `0 0 ${axis.width} ${AXIS_H}`, role: 'group' }) as SVGSVGElement;
  svg.append(s('rect.tmm-axis-cur', { x: 0, y: ERA_H + 18, width: axis.colW, height: AXIS_H - ERA_H - 18, rx: 3 }));
  for (const e of axis.eras) {
    const w = e.x1 - e.x0;
    const label = opts.eraLabel ? opts.eraLabel(e.era, w) : eraLabel(e.era, w);
    svg.append(s(`g.tmm-era.era-${e.era}`, { 'data-era': e.era, tabindex: 0, role: 'button', 'aria-label': `${t(ERA_TITLES[e.era])}, ${e.from}–${e.to}` },
      s('rect', { x: e.x0 + 1, y: 1, width: w - 2, height: ERA_H - 2, rx: 3 }),
      s('text', { x: e.x0 + w / 2, y: ERA_H - 4.5, 'text-anchor': 'middle' }, label)));
  }
  if (axis.prefixW && opts.prefixLabel) {
    svg.append(s('text.tmm-prefix-label', { x: axis.prefixW / 2, y: ERA_H - 4.5, 'text-anchor': 'middle' }, opts.prefixLabel));
  }
  for (const y of axis.years) {
    svg.append(s('line.tmm-year-tick', { x1: y.x, x2: y.x, y1: ERA_H + 2, y2: AXIS_H }));
    svg.append(s('text.tmm-year', { x: y.x + 3, y: YEAR_Y }, String(y.year)));
  }
  VERSIONS.forEach((v, i) => {
    const cx = axis.xOfIndex(i) + axis.colW / 2;
    svg.append(s('text.tmm-ver', { 'data-ver': i, x: 0, y: 0, transform: `translate(${cx + 3.5},${AXIS_H - 3}) rotate(-90)` }, v.id));
  });
  return svg;
}

/** "A", or the whole era title when the band is wide enough. */
export function eraLabel(era: Era, w: number): string {
  const full = t(ERA_TITLES[era]);
  return full.length * 6 + 8 <= w ? full : era;
}

/** Draw one feature bar: label, stage segments, cut-off mark and a hit area as tall as its row. */
export function drawFeatureBar(b: FeatureBar, defs: Defs, aria: string): SVGElement {
  const g = s('g.tmm-bar', { 'data-id': b.id, tabindex: 0, role: 'button', 'aria-label': aria, transform: `translate(0,${b.y})` });
  g.append(s('rect.tmm-hit', { x: b.extent[0] - 2, y: 0, width: b.extent[1] - b.extent[0] + 4, height: ROW_H }));
  for (const seg of b.segments) g.append(drawSegment(seg.stage, seg.x0, seg.x1, defs));
  if (b.endX !== undefined) g.append(s('path.tmm-cut', { d: `M${b.endX},${BAR_Y - 6} v12 M${b.endX - 3},${BAR_Y - 6} l6,12` }));
  g.append(drawLabel(b));
  return g;
}

/** A bar's label; a label at the bar's start can slide right to stay readable when the map is scrolled. */
export function drawLabel(b: AnyBar): SVGElement {
  return s('text.tmm-label', { x: b.labelX, y: LABEL_Y, 'text-anchor': b.labelAnchor, ...(b.labelAnchor === 'start' ? { 'data-lx': b.labelX, 'data-x1': b.x1 } : {}) }, b.label);
}

/**
 * Keep the labels of bars that start left of the visible part of the map at
 * its left edge, as long as the bar itself reaches that far.
 */
export function slideLabels(scroll: HTMLElement, plot: SVGSVGElement): void {
  const left = scroll.scrollLeft;
  for (const el of plot.querySelectorAll<SVGTextElement>('.tmm-label[data-lx]')) {
    const lx = Number(el.dataset.lx);
    const x1 = Number(el.dataset.x1);
    let w = Number(el.dataset.w);
    if (!w) {
      // Measured once the text is laid out; until then the packing estimate stands in.
      const m = typeof el.getComputedTextLength === 'function' ? el.getComputedTextLength() : 0;
      if (m > 0) el.dataset.w = String(m);
      w = m > 0 ? m : estimateLabel(el.textContent ?? '');
    }
    const x = Math.max(lx, Math.min(left + 4, x1 - w - 4));
    el.setAttribute('x', String(x));
  }
}

export function drawSegment(stage: string, x0: number, x1: number, defs: Defs): SVGElement {
  switch (stage) {
    case 'alpha':
      return s('line.tmm-seg.seg-alpha', { x1: x0, x2: x1, y1: BAR_Y, y2: BAR_Y });
    case 'beta':
      return s('line.tmm-seg.seg-beta', { x1: x0, x2: x1, y1: BAR_Y, y2: BAR_Y });
    case 'deprecated':
      return s('rect.tmm-seg.seg-deprecated', { x: x0, y: BAR_Y - 3.5, width: x1 - x0, height: 7, fill: `url(#${defs.hatch})` });
    default:
      return s(`rect.tmm-seg.seg-${stage}`, { x: x0, y: BAR_Y - 3.5, width: x1 - x0, height: 7, rx: 1 });
  }
}

/** Bar generic over the landscape and the map, for code that only needs its box. */
export type AnyBar = Bar<string, unknown>;
