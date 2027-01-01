// Shared helpers of the fold widgets: finding a model, the optional modules
// of other parts of the engine (the notation renderer, the text alternative,
// the self-check), and a plain SVG still of a state for places where the
// notation renderer is not available.

import { loadModel, loadModels, modelRefs } from '../models';
import { interiorPaperOf, pieceAt } from '../state';
import type { FlatState, Mark, ModelDef, Timeline, TimelineStep, Vec2 } from '../types';
import { lang, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../core/types';
import { css, INK, MOUNTAIN, paperRgb, VALLEY } from './colors';
import type { Paint } from './scene';

/** A model by id, or the inline definition a lesson or test passes as `def` or `modelDef`. */
export async function findModel(props: { model?: string; def?: ModelDef; modelDef?: ModelDef }): Promise<ModelDef> {
  const inline = props.def ?? props.modelDef;
  if (inline) {
    // An inline definition may build on a catalogue base through use().
    const refs = modelRefs(inline);
    if (refs.length) await loadModels(refs);
    return inline;
  }
  if (!props.model) throw new Error(t({ ru: 'Не указана модель.', en: 'No model given.' }));
  const m = await loadModel(props.model);
  if (!m) throw new Error(t({ ru: `Модель ${props.model} не найдена.`, en: `Model ${props.model} not found.` }));
  return m;
}

export function paintOf(m: Pick<ModelDef, 'paper'> | undefined): Paint {
  const front = m?.paper.front ?? 'paper.red';
  const back = m?.paper.back ?? 'paper.white';
  const sheets = m?.paper.sheets?.map((d) => ({ front: paperRgb(d.front ?? front), back: paperRgb(d.back ?? back) }));
  return { front: paperRgb(front), back: paperRgb(back), ...(sheets ? { sheets } : {}) };
}

// Optional parts of the engine, written by other packages; each loads only when present.
const renderMod = import.meta.glob<Record<string, unknown>>('../notation/render.ts');
const describeMod = import.meta.glob<Record<string, unknown>>('../describe.ts');
const selfcheckMod = import.meta.glob<Record<string, unknown>>('../widgets/selfcheck.ts');

async function first(mods: Record<string, () => Promise<Record<string, unknown>>>): Promise<Record<string, unknown> | null> {
  const load = Object.values(mods)[0];
  if (!load) return null;
  try {
    return await load();
  } catch {
    return null;
  }
}

type StepRenderer = (tl: Timeline, index: number, opts?: Record<string, unknown>) => string | Element;
type StepDescriber = (step: TimelineStep, l?: string) => string | Bi;

let renderer: Promise<StepRenderer | null> | null = null;
let describer: Promise<StepDescriber | null> | null = null;

/** The notation renderer's step diagram, if that module is present. */
export function stepRenderer(): Promise<StepRenderer | null> {
  renderer ??= first(renderMod).then((m) => (m && typeof m.renderStep === 'function' ? (m.renderStep as StepRenderer) : null));
  return renderer;
}

/** The generated text alternative of a step, if that module is present. */
export function stepDescriber(): Promise<StepDescriber | null> {
  describer ??= first(describeMod).then((m) => {
    const fn = m && (m.describeStep ?? m.describe);
    return typeof fn === 'function' ? (fn as StepDescriber) : null;
  });
  return describer;
}

type SelfcheckMount = (el: HTMLElement, tl: Timeline, i: number, ctx: Pick<WidgetCtx, 'record'>, opt?: { onAnswer?(ok: boolean): void }) => Mounted;

/** The self-check of one step (widgets/selfcheck.ts mountSelfcheck), if present. */
export async function selfcheckMount(): Promise<SelfcheckMount | null> {
  const m = await first(selfcheckMod);
  const fn = m?.mountSelfcheck;
  return typeof fn === 'function' ? (fn as SelfcheckMount) : null;
}

const assemblyMod = import.meta.glob<Record<string, unknown>>('../widgets/assembly.ts');

/** The modular assembly widget (fold.assembly), if present. */
export async function assemblyWidget(): Promise<WidgetReg | null> {
  const m = await first(assemblyMod);
  if (!m) return null;
  const w = Object.values(m).find((v) => !!v && typeof v === 'object' && (v as WidgetReg).id === 'fold.assembly' && typeof (v as WidgetReg).mount === 'function');
  return (w as WidgetReg | undefined) ?? null;
}

/** Text of a describer's answer in the page language. */
export function describeText(fn: StepDescriber | null, step: TimelineStep): string {
  if (!fn) return '';
  try {
    const r = fn(step, lang());
    return typeof r === 'string' ? r : t(r);
  } catch {
    return '';
  }
}

/** Mount a widget registration inside a host element and return its handle. */
export function mountInto(w: WidgetReg, host: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  return w.mount(host, props, ctx);
}

const SVGNS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/**
 * A plain still of a folded state seen from above: faces painted bottom to
 * top in their paper colours, outline in ink, and the valley and mountain
 * lines of the given marks. Used when the notation renderer is absent and by
 * the virtual folding task.
 */
export function stateSvg(s: FlatState, paint: Paint, opts: { marks?: Mark[]; size?: number; pad?: number; frame?: [Vec2, Vec2] } = {}): SVGSVGElement {
  const pad = opts.pad ?? 0.06;
  let [lo, hi] = opts.frame ?? extent(s);
  lo = [lo[0] - pad, lo[1] - pad];
  hi = [hi[0] + pad, hi[1] + pad];
  const w = hi[0] - lo[0];
  const h = hi[1] - lo[1];
  const svg = el('svg', { viewBox: `${lo[0]} ${-hi[1]} ${w} ${h}`, class: 'fold-still' });
  if (opts.size) svg.setAttribute('width', String(opts.size));
  const g = el('g', { transform: 'scale(1,-1)' });
  svg.append(g);
  const order = s.FV.map((_, f) => f).sort((a, b) => s.z[a] - s.z[b]);
  const sw = Math.max(w, h) * 0.006;
  for (const f of order) {
    const pf = (s.pieces && paint.sheets?.[pieceAt(s, interiorPaperOf(s, f))]) || paint;
    const start = s.colourUp ? pf.front : pf.back;
    const other = s.colourUp ? pf.back : pf.front;
    const pts = s.FV[f].map((v) => `${s.Vf[v][0]},${s.Vf[v][1]}`).join(' ');
    g.append(el('polygon', { points: pts, fill: css(s.up[f] ? start : other), stroke: css(INK), 'stroke-width': sw, 'stroke-linejoin': 'round' }));
  }
  for (const m of opts.marks ?? []) {
    if (!m.a || !m.b) continue;
    if (m.symbol !== 'valley-line' && m.symbol !== 'mountain-line') continue;
    g.append(
      el('line', {
        x1: m.a[0],
        y1: m.a[1],
        x2: m.b[0],
        y2: m.b[1],
        stroke: css(m.symbol === 'valley-line' ? VALLEY : MOUNTAIN),
        'stroke-width': sw * 1.6,
        'stroke-dasharray': m.symbol === 'valley-line' ? `${sw * 6} ${sw * 4}` : `${sw * 6} ${sw * 2.5} ${sw} ${sw * 2.5} ${sw} ${sw * 2.5}`,
      }),
    );
  }
  return svg;
}

export function extent(s: FlatState): [Vec2, Vec2] {
  let lo: Vec2 = [Infinity, Infinity];
  let hi: Vec2 = [-Infinity, -Infinity];
  for (const p of s.Vf) {
    lo = [Math.min(lo[0], p[0]), Math.min(lo[1], p[1])];
    hi = [Math.max(hi[0], p[0]), Math.max(hi[1], p[1])];
  }
  return Number.isFinite(lo[0]) ? [lo, hi] : [
    [0, 0],
    [1, 1],
  ];
}
