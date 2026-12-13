// Layout of both maps, without the DOM: bars on the shared axis, packed into
// rows so that no two bars (with their labels) overlap in a lane, lanes
// stacked top to bottom, and the arcs from a replaced feature to the one that
// replaced it. The renderers only draw what this module computes, and the
// tests check the geometry here.

import { LAYERS, type Feature, type Layer } from '../data/features';
import type { CncfStage, Project, ProjectCategory } from '../data/landscape';
import type { Axis } from './axis';
import { CATEGORY_ORDER } from './labels';
import { replacements, vIndex, type LiveStage } from './slice';

export const ROW_H = 22;
/** Bar line inside a row, from the row top. */
export const BAR_Y = 16;
/** Label baseline inside a row, from the row top. */
export const LABEL_Y = 11;
export const LANE_PAD = 6;
export const LANE_GAP = 8;
export const COLLAPSED_H = 40;
const GAP = 8;

/** Width of a label at 11 px Inter; close enough for packing, checked in the browser. */
export const estimateLabel = (s: string) => Math.ceil(s.length * 6.3) + 4;

export interface Segment<S extends string> {
  stage: S;
  x0: number;
  x1: number;
}

export interface Bar<S extends string, T> {
  item: T;
  id: string;
  row: number;
  /** Bar start and end. */
  x0: number;
  x1: number;
  /** Where the bar was cut off (feature removed), when it was. */
  endX?: number;
  segments: Segment<S>[];
  label: string;
  labelX: number;
  labelAnchor: 'start' | 'end';
  /** Horizontal space the bar and its label take in their row. */
  extent: [number, number];
  /** Top of the bar's row, in map coordinates. */
  y: number;
}

export interface Lane<K extends string, S extends string, T> {
  key: K;
  y: number;
  h: number;
  rows: number;
  collapsed: boolean;
  bars: Bar<S, T>[];
}

export type FeatureBar = Bar<LiveStage, Feature>;
export type FeatureLane = Lane<Layer, LiveStage, Feature>;

/** Place the label on the bar, after it, or before it when it would run off the axis. */
function placeLabel(x0: number, x1: number, w: number, width: number): Pick<Bar<string, unknown>, 'labelX' | 'labelAnchor' | 'extent'> {
  if (x0 + 2 + w <= width) return { labelX: x0 + 2, labelAnchor: 'start', extent: [x0, Math.max(x1, x0 + 2 + w)] };
  return { labelX: x0 - 4, labelAnchor: 'end', extent: [x0 - 4 - w, x1] };
}

/** Greedy interval packing: each bar goes to the first row where it fits; returns the row count. */
export function pack<B extends { extent: [number, number]; row: number }>(bars: B[]): number {
  const ends: number[] = [];
  const order = [...bars].sort((a, b) => a.extent[0] - b.extent[0]);
  for (const b of order) {
    let r = ends.findIndex((e) => e + GAP <= b.extent[0]);
    if (r < 0) {
      r = ends.length;
      ends.push(0);
    }
    b.row = r;
    ends[r] = b.extent[1];
  }
  return ends.length;
}

/** Segments of a feature's bar: one per stage up to the next stage; removal cuts the bar. */
export function featureSegments(f: Feature, axis: Axis): { segments: Segment<LiveStage>[]; endX?: number } {
  const segments: Segment<LiveStage>[] = [];
  let endX: number | undefined;
  f.stages.forEach((s, i) => {
    const x0 = axis.xOfVersion(s.version);
    if (s.stage === 'removed') {
      endX = x0;
      return;
    }
    const next = f.stages[i + 1];
    const x1 = next ? axis.xOfVersion(next.version) : axis.width;
    if (x1 > x0) segments.push({ stage: s.stage, x0, x1 });
  });
  return endX === undefined ? { segments } : { segments, endX };
}

export function featureBar(f: Feature, axis: Axis, label: string, measure = estimateLabel): FeatureBar {
  const { segments, endX } = featureSegments(f, axis);
  const x0 = axis.xOfVersion(f.stages[0].version);
  const x1 = endX ?? axis.width;
  return { item: f, id: f.id, row: 0, x0, x1, ...(endX === undefined ? {} : { endX }), segments, label, ...placeLabel(x0, x1, measure(label), axis.width), y: 0 };
}

export interface FeatureMapLayout {
  width: number;
  height: number;
  lanes: FeatureLane[];
  arcs: Arc[];
}

export interface Arc {
  from: FeatureBar;
  to: FeatureBar;
  /** True when the two features sit in different lanes. */
  far: boolean;
  d: string;
  /** Point for the label on the arc. */
  mid: { x: number; y: number };
}

export function layoutFeatureMap(opts: {
  features: Feature[];
  axis: Axis;
  label: (f: Feature) => string;
  collapsed?: ReadonlySet<Layer>;
  layers?: readonly Layer[];
  measure?: (s: string) => number;
}): FeatureMapLayout {
  const { axis } = opts;
  const lanes: FeatureLane[] = [];
  let y = 0;
  for (const layer of opts.layers ?? LAYERS) {
    const fs = opts.features.filter((f) => f.layer === layer).sort((a, b) => vIndex(a.stages[0].version) - vIndex(b.stages[0].version));
    const bars = fs.map((f) => featureBar(f, axis, opts.label(f), opts.measure));
    const rows = pack(bars);
    const collapsed = !!opts.collapsed?.has(layer);
    const h = collapsed ? COLLAPSED_H : LANE_PAD * 2 + Math.max(1, rows) * ROW_H;
    for (const b of bars) b.y = collapsed ? y : y + LANE_PAD + b.row * ROW_H;
    lanes.push({ key: layer, y, h, rows, collapsed, bars });
    y += h + LANE_GAP;
  }
  const where = new Map<string, { bar: FeatureBar; lane: FeatureLane }>();
  for (const lane of lanes) for (const bar of lane.bars) where.set(bar.id, { bar, lane });
  const arcs: Arc[] = [];
  for (const r of replacements(opts.features)) {
    const a = where.get(r.from.id);
    const b = where.get(r.to.id);
    if (!a || !b || a.lane.collapsed || b.lane.collapsed) continue;
    arcs.push({ ...arcBetween(a.bar, b.bar), far: a.lane !== b.lane });
  }
  return { width: axis.width, height: Math.max(0, y - LANE_GAP), lanes, arcs };
}

/**
 * The arc leaves the replaced bar where the replacement appeared and enters
 * the replacing bar at its start from the left, so its arrow reads "this one
 * took over from that one at this version".
 */
export function arcBetween(from: FeatureBar, to: FeatureBar): Omit<Arc, 'far'> {
  const ax = Math.min(Math.max(to.x0, from.x0), from.x1);
  const ay = from.y + BAR_Y;
  const bx = to.x0;
  const by = to.y + BAR_Y;
  const k = 16 + Math.min(60, Math.abs(by - ay) * 0.12);
  const c1x = ax - k;
  const c2x = bx - k;
  const d = `M${r1(ax)},${r1(ay)} C${r1(c1x)},${r1(ay)} ${r1(c2x)},${r1(by)} ${r1(bx)},${r1(by)}`;
  const mid = { x: (ax + 3 * c1x + 3 * c2x + bx) / 8, y: (ay + by) / 2 };
  return { from, to, d, mid };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

// ── landscape ──

export type ProjectStage = CncfStage | 'none';
export type ProjectBar = Bar<ProjectStage, Project>;
export type ProjectLane = Lane<ProjectCategory, ProjectStage, Project>;

export interface StageMark {
  stage: CncfStage;
  date: string;
  x: number;
}

export function projectSegments(p: Project, axis: Axis): Segment<ProjectStage>[] {
  const x0 = axis.xOfDate(p.started);
  const cuts: { stage: ProjectStage; x: number }[] = [{ stage: 'none', x: x0 }];
  for (const s of p.cncf) cuts.push({ stage: s.stage, x: Math.max(x0, axis.xOfDate(s.date)) });
  const out: Segment<ProjectStage>[] = [];
  cuts.forEach((c, i) => {
    const x1 = i + 1 < cuts.length ? cuts[i + 1].x : axis.width;
    if (x1 > c.x) out.push({ stage: c.stage, x0: c.x, x1 });
  });
  return out;
}

export function stageMarks(p: Project, axis: Axis): StageMark[] {
  return p.cncf.map((s) => ({ stage: s.stage, date: s.date, x: axis.xOfDate(s.date) }));
}

export interface LandscapeLayout {
  width: number;
  /** Bottom of the project lanes. */
  projectsHeight: number;
  height: number;
  lanes: ProjectLane[];
  /** The bottom lane: Kubernetes features the projects build on. */
  featureLane: Lane<'features', LiveStage, Feature>;
}

export function layoutLandscape(opts: {
  projects: Project[];
  features: Feature[];
  axis: Axis;
  featureLabel: (f: Feature) => string;
  collapsed?: ReadonlySet<ProjectCategory>;
  measure?: (s: string) => number;
}): LandscapeLayout {
  const { axis } = opts;
  const measure = opts.measure ?? estimateLabel;
  const lanes: ProjectLane[] = [];
  let y = 0;
  for (const cat of CATEGORY_ORDER) {
    const ps = opts.projects.filter((p) => p.category === cat).sort((a, b) => a.started.localeCompare(b.started));
    if (!ps.length) continue;
    const bars: ProjectBar[] = ps.map((p) => {
      const x0 = axis.xOfDate(p.started);
      const x1 = axis.width;
      return { item: p, id: p.id, row: 0, x0, x1, segments: projectSegments(p, axis), label: p.title, ...placeLabel(x0, x1, measure(p.title), axis.width), y: 0 };
    });
    const rows = pack(bars);
    const collapsed = !!opts.collapsed?.has(cat);
    const h = collapsed ? COLLAPSED_H : LANE_PAD * 2 + rows * ROW_H;
    for (const b of bars) b.y = collapsed ? y : y + LANE_PAD + b.row * ROW_H;
    lanes.push({ key: cat, y, h, rows, collapsed, bars });
    y += h + LANE_GAP;
  }
  const projectsHeight = Math.max(0, y - LANE_GAP);
  y += 18;
  const fbars = opts.features.map((f) => featureBar(f, axis, opts.featureLabel(f), measure));
  const rows = pack(fbars);
  for (const b of fbars) b.y = y + LANE_PAD + b.row * ROW_H;
  const featureLane: LandscapeLayout['featureLane'] = { key: 'features', y, h: LANE_PAD * 2 + rows * ROW_H, rows, collapsed: false, bars: fbars };
  return { width: axis.width, projectsHeight, height: y + featureLane.h, lanes, featureLane };
}
