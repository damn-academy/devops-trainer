// The step diagram renderer (contract §6): a folded state as an SVG string in
// the Yoshizawa–Randlett manner. Faces are painted bottom to top in their
// stacking order, so an edge hidden under upper layers is covered the way
// paper covers it; precreases show as thin lines; hidden edges can be drawn
// as x-ray lines; the step's marks (fold lines, arrows, landmarks) come from
// the operation plans. Everything is a pure string, so the same code serves
// the widgets, the snapshots in tests and the stills of origami-render.ts.

import { t, type Bi, type Lang } from '../../../core/i18n';
import { bbox, edgeDistance, pointInPolygon } from '../geom';
import { faceTokens, foldedPoly, isSeam, mapFrame, outlines } from '../state';
import type { FlatState, Mark, Timeline, Vec2 } from '../types';
import { DASH, HALO, INK, INK_DARK, INK_LIGHT, drawSymbol, esc, group, inkOn, line, paperFill, paperHex, ring, type P2, type SymbolStyle } from './symbols';

export interface RenderOpts {
  /** Paper colour tokens of the two sides (`paper.red`, `paper.white`). */
  front: string;
  back: string;
  lang?: Lang;
  /** Width of the viewBox in user units (default 320). */
  size?: number;
  marks?: Mark[];
  /** Draw edges hidden under upper layers as dotted lines. */
  xray?: boolean;
  /** Step number in a circle at the top left. */
  number?: number;
  /** A thumbnail of this state at the bottom right (the result of the step). */
  result?: FlatState;
  /** Plain colours instead of CSS variables (stills, print). */
  resolve?: boolean;
  /** Fixed drawing frame in sheet units (keeps one scale across drawings). */
  frame?: [Vec2, Vec2];
  /** Accessible name of the drawing. */
  title?: string;
  /** Hide precreases (thin lines of unfolded creases). */
  noCreases?: boolean;
  /** Extra class on the <svg>. */
  className?: string;
}

const n2 = (x: number) => (Math.round(x * 100) / 100).toString();
const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);

interface Face {
  f: number;
  poly: Vec2[];
  front: boolean;
  hex: string;
  fill: string;
}

/** Whether a face shows the coloured front to the viewer. */
export const showsFront = (s: FlatState, f: number): boolean => s.up[f] === s.colourUp;

function faces(s: FlatState, o: RenderOpts): Face[] {
  return s.FV.map((_, f) => {
    const front = showsFront(s, f);
    const [ft, bt] = faceTokens(s, f, o.front, o.back);
    const tok = front ? ft : bt;
    return { f, poly: foldedPoly(s, f), front, hex: paperHex(tok), fill: paperFill(tok, o.resolve) };
  }).sort((a, b) => s.z[a.f] - s.z[b.f]);
}

/** The faces of the state that contain a folded point, topmost first. */
function topFace(list: Face[], q: Vec2): Face | undefined {
  for (let i = list.length - 1; i >= 0; i--) if (pointInPolygon(q, list[i].poly)) return list[i];
  return undefined;
}

interface Frame {
  map: (p: Vec2) => P2;
  W: number;
  H: number;
  w: number;
}

function markPoints(m: Mark): Vec2[] {
  const out: Vec2[] = [];
  if (m.a) out.push(m.a);
  if (m.b) out.push(m.b);
  if (m.a && m.b && m.symbol.startsWith('arrow') || ['inside-reverse', 'outside-reverse', 'squash', 'petal', 'rabbit-ear', 'swivel', 'repeat', 'repeat-behind'].includes(m.symbol)) {
    if (m.a && m.b) {
      const mx = (m.a[0] + m.b[0]) / 2;
      const my = (m.a[1] + m.b[1]) / 2;
      const dx = m.b[0] - m.a[0];
      const dy = m.b[1] - m.a[1];
      // The arc's bulge, so the frame leaves room for it.
      out.push([mx - dy * 0.2, my + dx * 0.2], [mx + dy * 0.2, my - dx * 0.2]);
    }
  }
  if (m.points) out.push(...m.points);
  return out;
}

function frameOf(pts: Vec2[], size: number, fixed?: [Vec2, Vec2]): Frame {
  const [[x0, y0], [x1, y1]] = fixed ?? bbox(pts);
  const span = Math.max(x1 - x0, y1 - y0, 1e-6);
  const pad = 0.12 * span;
  const wx = x1 - x0 + 2 * pad;
  const wy = y1 - y0 + 2 * pad;
  const k = size / wx;
  const W = size;
  const H = Math.max(size * 0.45, wy * k);
  const oy = (H - wy * k) / 2;
  return { map: (p) => [(p[0] - x0 + pad) * k, H - oy - (p[1] - y0 + pad) * k], W, H, w: size / 160 };
}

/** The paper of a state: faces in stacking order with their visible edges and precreases. */
function paperSvg(s: FlatState, list: Face[], fr: Frame, o: RenderOpts, xray: boolean): string {
  const edgeOf = new Map<string, number>();
  s.EV.forEach(([a, b], e) => edgeOf.set(key(a, b), e));
  const w = fr.w;
  let out = '';
  for (const fc of list) {
    const pts = fc.poly.map(fr.map);
    const ink = inkOn(fc.hex);
    out += `<path class="ff" data-face="${fc.f}" d="M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}Z" fill="${fc.fill}" stroke="${fc.fill}" stroke-width="${n2(w * 0.3)}" stroke-linejoin="round"/>`;
    const F = s.FV[fc.f];
    let hard = '';
    let soft = '';
    F.forEach((v, i) => {
      const u = F[(i + 1) % F.length];
      const e = edgeOf.get(key(v, u));
      const as = e === undefined ? 'B' : s.EA[e];
      const [x0, y0] = fr.map(s.Vf[v]);
      const [x1, y1] = fr.map(s.Vf[u]);
      const seg = `M${n2(x0)} ${n2(y0)}L${n2(x1)} ${n2(y1)}`;
      if (e !== undefined && isSeam(s, e)) return;
      if (as === 'F') soft += seg;
      else hard += seg;
    });
    if (soft && !o.noCreases) out += `<path class="fc" d="${soft}" fill="none" stroke="${ink}" stroke-width="${n2(w * 0.45)}" opacity=".5"/>`;
    if (hard) out += `<path class="fe" d="${hard}" fill="none" stroke="${ink === INK_LIGHT ? INK_LIGHT : INK_DARK}" stroke-width="${n2(w * 0.9)}" stroke-linecap="round"/>`;
  }
  if (xray) {
    const st: SymbolStyle = { w: w * 0.8, ink: INK, halo: 'none', lang: o.lang ?? 'ru' };
    let body = '';
    s.EV.forEach(([a, b], e) => {
      if (s.EA[e] === 'F') return;
      const m: Vec2 = [(s.Vf[a][0] + s.Vf[b][0]) / 2, (s.Vf[a][1] + s.Vf[b][1]) / 2];
      const zf = Math.max(...s.EF[e].map((f) => s.z[f]));
      const cover = topFace(list, m);
      const hidden = !!cover && s.z[cover.f] > zf && edgeDistance(m, cover.poly) > 1e-6;
      if (hidden) body += `<path d="M${n2(fr.map(s.Vf[a])[0])} ${n2(fr.map(s.Vf[a])[1])}L${n2(fr.map(s.Vf[b])[0])} ${n2(fr.map(s.Vf[b])[1])}" fill="none" stroke="${inkOn(cover.hex)}" stroke-width="${n2(st.w)}" stroke-dasharray="${DASH.xray(st.w * 2)}" stroke-linecap="round"/>`;
    });
    if (body) out += group('xray', undefined, st, body);
  }
  return out;
}

const OWN_POINTS = new Set(['rotate', 'equal-angle', 'swivel']);

function marksSvg(list: Face[], marks: Mark[], fr: Frame, lang: Lang): string {
  let out = '';
  const corner: P2 = [fr.W - fr.w * 22, fr.w * 14];
  const lines = marks.filter((m) => m.symbol.endsWith('-line') || m.symbol === 'crease' || m.symbol === 'cut');
  const rest = marks.filter((m) => !lines.includes(m));
  // Drop a valley line drawn on top of the same mountain line (a reverse fold names both): keep the first.
  const seen = new Set<string>();
  for (const m of [...lines, ...rest]) {
    if (m.a && m.b && (m.symbol === 'valley-line' || m.symbol === 'mountain-line')) {
      const k = [m.a, m.b].map((p) => p.map((x) => x.toFixed(4)).join(',')).sort().join('|');
      if (seen.has(k)) continue;
      seen.add(k);
    }
    let ink = INK;
    let halo = HALO;
    if (m.a && m.b && lines.includes(m)) {
      const top = topFace(list, [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2]);
      if (top && inkOn(top.hex) === INK_LIGHT) {
        ink = INK_LIGHT;
        halo = INK_DARK;
      }
    }
    const st: SymbolStyle = { w: fr.w, ink, halo, lang };
    out += drawSymbol(
      m.symbol,
      {
        a: m.a ? fr.map(m.a) : undefined,
        b: m.b ? fr.map(m.b) : undefined,
        bend: m.bend,
        points: m.points?.map(fr.map),
        value: m.value,
        label: m.label,
        corner,
      },
      st,
    );
    if (m.points && !OWN_POINTS.has(m.symbol)) {
      const st2: SymbolStyle = { w: fr.w, ink: INK, halo: HALO, lang };
      out += group('landmark', undefined, st2, m.points.map((p) => ring(fr.map(p), fr.w * 3.2, st2)).join(''));
    }
  }
  return out;
}

/** The points of a state's drawing in sheet units (folded vertices). */
function statePoints(s: FlatState): Vec2[] {
  const used = new Set<number>();
  for (const F of s.FV) for (const v of F) used.add(v);
  return [...used].map((v) => s.Vf[v]);
}

/** A folded state as an SVG diagram. */
export function renderState(s: FlatState, o: RenderOpts): string {
  const size = o.size ?? 320;
  const lang = o.lang ?? 'ru';
  const marks = o.marks ?? [];
  const pts = [...statePoints(s), ...marks.flatMap(markPoints)];
  // With a result thumbnail the drawing keeps the left three quarters and the thumbnail sits in the right column.
  const fr = frameOf(pts, o.result ? size * 0.76 : size, o.frame);
  const list = faces(s, o);
  let body = paperSvg(s, list, fr, o, !!o.xray);
  body += marksSvg(list, marks, fr, lang);
  if (o.result) {
    const th = thumbnail(o.result, o, size, fr, lang);
    fr.W = size;
    fr.H = Math.max(fr.H, th.h + fr.w * 4);
    body += th.svg.replace('__Y__', n2(fr.H - th.h - fr.w * 2));
  }
  if (o.number !== undefined) {
    const r = fr.w * 8;
    body += `<g class="fold-num"><circle cx="${n2(r + fr.w * 2)}" cy="${n2(r + fr.w * 2)}" r="${n2(r)}" fill="${INK}"/><text x="${n2(r + fr.w * 2)}" y="${n2(r + fr.w * 2)}" font-size="${n2(r * 1.1)}" text-anchor="middle" dominant-baseline="central" font-family="var(--font-ui, sans-serif)" font-weight="600" fill="${HALO}">${o.number}</text></g>`;
  }
  const title = o.title ? `<title>${esc(o.title)}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="fold-svg${o.className ? ' ' + o.className : ''}" viewBox="0 0 ${n2(fr.W)} ${n2(fr.H)}" role="img"${o.title ? ` aria-label="${esc(o.title)}"` : ''}>${title}${body}</svg>`;
}

function thumbnail(s: FlatState, o: RenderOpts, size: number, fr: Frame, lang: Lang): { svg: string; h: number } {
  const box = size * 0.2;
  const inner = frameOf(statePoints(s), box);
  const x0 = size - box - fr.w * 2;
  const list = faces(s, o);
  const paper = paperSvg(s, list, inner, { ...o, noCreases: true }, false);
  const st: SymbolStyle = { w: fr.w, ink: INK, halo: HALO, lang };
  const frameRect = `<rect x="0" y="0" width="${n2(box)}" height="${n2(inner.H)}" rx="${n2(fr.w * 2)}" fill="none" stroke="${INK}" stroke-width="${n2(fr.w * 0.4)}" opacity=".5"/>`;
  return { svg: `<g transform="translate(${n2(x0)} __Y__)">${group('result', undefined, st, paper + frameRect)}</g>`, h: inner.H };
}

/** A step of a timeline: the state before it with the step's marks, its number and the result thumbnail. */
export function renderStep(tl: Timeline, i: number, o: Partial<RenderOpts> & { hideResult?: boolean } = {}): string {
  const st = tl.steps[i];
  const marks = st.plans.flatMap((p) => p.marks);
  const { hideResult, ...rest } = o;
  return renderState(st.before, {
    front: tl.model.paper.front,
    back: tl.model.paper.back,
    xray: st.def.xray,
    number: i + 1,
    marks,
    title: t(st.def.say, o.lang ?? 'ru'),
    ...rest,
    result: hideResult ? undefined : (rest.result ?? st.after),
  });
}

/** The final state of a timeline (the model as folded). */
export function renderFinal(tl: Timeline, o: Partial<RenderOpts> = {}): string {
  return renderState(tl.final, { front: tl.model.paper.front, back: tl.model.paper.back, title: t(tl.model.title, o.lang ?? 'ru'), ...o });
}

/** The same state seen from behind (turned over about the vertical axis). */
export function fromBehind(s: FlatState): FlatState {
  const [[x0], [x1]] = bbox(statePoints(s));
  return mapFrame(s, [-1, 0, 0, 1, x0 + x1, 0]);
}

/** The crease pattern in paper coordinates, seen from the side that faced up at step 0: valley and mountain lines in the notation's styles. */
export function renderCreasePattern(s: FlatState, o: Omit<RenderOpts, 'marks' | 'result' | 'number'> & { cm?: number }): string {
  const size = o.size ?? 320;
  const lang = o.lang ?? 'ru';
  const fr = frameOf(outlines(s).flat(), size, o.frame);
  const startTok = s.colourUp ? o.front : o.back;
  const hex = paperHex(startTok);
  const ink = inkOn(hex);
  const st: SymbolStyle = { w: fr.w * 0.8, ink, halo: 'none', lang };
  // The paper that is left: every face in paper coordinates (a cut may have taken pieces away), then the raw edges.
  // Each sheet of a multi-sheet model in its own colour.
  const byFill = new Map<string, string>();
  s.FV.forEach((F, f) => {
    const [ft, bt] = faceTokens(s, f, o.front, o.back);
    const fill = paperFill(s.colourUp ? ft : bt, o.resolve);
    byFill.set(fill, (byFill.get(fill) ?? '') + `M${F.map((v) => fr.map(s.V[v]).map(n2).join(' ')).join('L')}Z`);
  });
  let body = [...byFill].map(([fill, d]) => `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${n2(fr.w * 0.3)}"/>`).join('');
  let raw = '';
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] === 'B') raw += `M${fr.map(s.V[a]).map(n2).join(' ')}L${fr.map(s.V[b]).map(n2).join(' ')}`;
  });
  body += `<path d="${raw}" fill="none" stroke="${ink}" stroke-width="${n2(fr.w)}" stroke-linecap="round"/>`;
  const groups: Record<string, string> = { V: '', M: '', F: '' };
  s.EV.forEach(([a, b], e) => {
    const as = s.EA[e];
    if (as === 'B' || isSeam(s, e)) return;
    const k = as === 'U' ? 'F' : as;
    groups[k] += line(fr.map(s.V[a]), fr.map(s.V[b]), st, k === 'V' ? DASH.valley(st.w) : k === 'M' ? DASH.mountain(st.w) : undefined, k === 'F' ? st.w * 0.5 : st.w);
  });
  if (groups.V) body += group('valley-line', undefined, st, groups.V);
  if (groups.M) body += group('mountain-line', undefined, st, groups.M);
  if (groups.F) body += group('crease', undefined, st, groups.F);
  const dims = o.cm ? ` width="${o.cm}cm" height="${n2((o.cm * fr.H) / fr.W)}cm"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="fold-svg fold-cp" viewBox="0 0 ${n2(fr.W)} ${n2(fr.H)}"${dims} role="img"${o.title ? ` aria-label="${esc(o.title)}"` : ''}>${o.title ? `<title>${esc(o.title)}</title>` : ''}${body}</svg>`;
}

/** The outline of a state: every face filled, for overlays (photo check) and silhouettes. */
export function renderSilhouette(s: FlatState, o: { size?: number; fill?: string; stroke?: string; frame?: [Vec2, Vec2] } = {}): string {
  const fr = frameOf(statePoints(s), o.size ?? 320, o.frame);
  const d = s.FV.map((_, f) => `M${foldedPoly(s, f).map((p) => fr.map(p).map(n2).join(' ')).join('L')}Z`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="fold-svg fold-silhouette" viewBox="0 0 ${n2(fr.W)} ${n2(fr.H)}"><path d="${d}" fill="${o.fill ?? 'rgba(255,255,255,.25)'}" stroke="${o.stroke ?? '#fff'}" stroke-width="${n2(fr.w * 1.2)}" stroke-linejoin="round"/></svg>`;
}

// ── The diagram sheet ──────────────────────────────────────────────────────

export interface SheetOpts {
  lang?: Lang;
  resolve?: boolean;
  /** Add a «Смотреть сборку» button to every step (data-step = index). */
  build?: boolean;
  /** Labels of the build button. */
  buildLabel?: Bi;
}

/** Layout of the diagram sheet: one column on a phone, two from 720 px, three from 1100 px. */
export const SHEET_CSS = `.fold-sheet{container-type:inline-size}
.fold-sheet ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr;gap:20px}
@container (min-width:720px){.fold-sheet ol{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (min-width:1100px){.fold-sheet ol{grid-template-columns:repeat(3,minmax(0,1fr))}}
.fold-step figure{margin:0;display:grid;gap:8px}
.fold-step svg{width:100%;height:auto;display:block}
.fold-step figcaption{font:inherit;line-height:1.45}
.fold-step .fold-check{opacity:.8;font-size:.92em}
.fold-svg .fs{cursor:help;outline:none}
.fold-svg .fs:focus-visible{outline:2px solid var(--accent,#2f6db5);outline-offset:2px}
@media print{.fold-sheet ol{grid-template-columns:repeat(3,minmax(0,1fr))}.fold-step{break-inside:avoid}.fold-build{display:none}}`;

const BUILD: Bi = { ru: 'Смотреть сборку', en: 'Watch it fold' };

/** The whole diagram of a model as HTML: every step drawn, numbered and captioned. */
export function renderSheet(tl: Timeline, o: SheetOpts = {}): string {
  const lang = o.lang ?? 'ru';
  const items = tl.steps.map((st, i) => {
    const svg = renderStep(tl, i, { lang, resolve: o.resolve });
    const check = st.def.check ? `<p class="fold-check">${esc(t(st.def.check, lang))}</p>` : '';
    const btn = o.build ? `<button type="button" class="btn fold-build" data-step="${i}">${esc(t(o.buildLabel ?? BUILD, lang))}</button>` : '';
    return `<li class="fold-step" data-step="${i}"><figure>${svg}<figcaption><p class="fold-say">${esc(t(st.def.say, lang))}</p>${check}${btn}</figcaption></figure></li>`;
  });
  const fin = `<li class="fold-step fold-final" data-step="${tl.steps.length}"><figure>${renderFinal(tl, { lang, resolve: o.resolve, number: tl.steps.length + 1 })}<figcaption><p class="fold-say">${esc(t(tl.model.title, lang))}</p></figcaption></figure></li>`;
  return `<div class="fold-sheet" lang="${lang}"><ol>${items.join('')}${fin}</ol></div>`;
}
