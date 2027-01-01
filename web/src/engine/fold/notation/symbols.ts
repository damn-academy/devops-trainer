// The Yoshizawa–Randlett symbol library (contract §6): every symbol is SVG
// drawn from geometry in screen coordinates, in the ink token `fold.ink`
// (CSS variable --fold-ink) over a halo in --fold-halo, so a line keeps a
// contrast of at least 3:1 on any paper colour. Every symbol is a focusable
// group that carries its explanation in both languages (data-ru, data-en)
// and in a <title> in the diagram's language, so a widget can open a card
// for it. Pure string building: works in Node for snapshots and stills.

import { bi, type Bi, type Lang } from '../../../core/i18n';
import type { SymbolId, Vec2 } from '../types';

// ── Paper colours ─────────────────────────────────────────────────────────

export interface PaperColour {
  hex: string;
  name: Bi;
}

/** Paper colour tokens (`paper.<name>`), each a CSS variable --paper-<name> with this fallback. */
export const PAPER: Record<string, PaperColour> = {
  white: { hex: '#f7f5ef', name: bi('белая', 'white') },
  ivory: { hex: '#f3ecd6', name: bi('цвета слоновой кости', 'ivory') },
  cream: { hex: '#f1e6c8', name: bi('кремовая', 'cream') },
  yellow: { hex: '#f3c623', name: bi('жёлтая', 'yellow') },
  gold: { hex: '#c9a23f', name: bi('золотая', 'gold') },
  orange: { hex: '#e8772e', name: bi('оранжевая', 'orange') },
  red: { hex: '#d0312d', name: bi('красная', 'red') },
  crimson: { hex: '#a3162b', name: bi('малиновая', 'crimson') },
  pink: { hex: '#ee8fb0', name: bi('розовая', 'pink') },
  purple: { hex: '#6e3a8e', name: bi('фиолетовая', 'purple') },
  blue: { hex: '#2f6db5', name: bi('синяя', 'blue') },
  navy: { hex: '#1f2f57', name: bi('тёмно-синяя', 'navy') },
  sky: { hex: '#8fc3e8', name: bi('голубая', 'sky blue') },
  teal: { hex: '#1f8a84', name: bi('бирюзовая', 'teal') },
  green: { hex: '#2e8b47', name: bi('зелёная', 'green') },
  lime: { hex: '#9cc93b', name: bi('салатовая', 'lime') },
  brown: { hex: '#7a4b2a', name: bi('коричневая', 'brown') },
  kraft: { hex: '#b98f5e', name: bi('крафтовая', 'kraft') },
  silver: { hex: '#b9bec4', name: bi('серебряная', 'silver') },
  grey: { hex: '#8a8d91', name: bi('серая', 'grey') },
  black: { hex: '#23232a', name: bi('чёрная', 'black') },
  // Names the model packages use (P7, P11).
  darkgreen: { hex: '#1e5a32', name: bi('тёмно-зелёная', 'dark green') },
  'dark-green': { hex: '#1e5a32', name: bi('тёмно-зелёная', 'dark green') },
  'light-green': { hex: '#8fd18a', name: bi('светло-зелёная', 'light green') },
  skyblue: { hex: '#8fc3e8', name: bi('голубая', 'sky blue') },
  violet: { hex: '#9a6ad0', name: bi('сиреневая', 'violet') },
  copper: { hex: '#b06a3b', name: bi('медная', 'copper') },
  ochre: { hex: '#c98f2a', name: bi('охристая', 'ochre') },
};

const HEX = /^#[0-9a-f]{6}$/i;

/** The hex colour of a paper token (`paper.red`), of a raw `#rrggbb`, or a neutral grey for an unknown token. */
export function paperHex(token: string): string {
  if (HEX.test(token)) return token;
  const key = token.replace(/^paper\./, '');
  return PAPER[key]?.hex ?? '#c8c4bb';
}

/** The fill of a paper token: a CSS variable with the fallback colour, or the plain colour for stills. */
export function paperFill(token: string, resolve = false): string {
  const hex = paperHex(token);
  if (resolve || HEX.test(token)) return hex;
  return `var(--paper-${token.replace(/^paper\./, '')}, ${hex})`;
}

/** The name of a paper colour in words. */
export function paperName(token: string): Bi {
  return PAPER[token.replace(/^paper\./, '')]?.name ?? bi('цветная', 'coloured');
}

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** WCAG contrast ratio of two hex colours. */
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const INK_DARK = '#1b1b1f';
export const INK_LIGHT = '#f8f7f2';

/** The ink for lines drawn on a paper colour: dark while it keeps 3:1 (the diagrams' usual ink), otherwise light. */
export function inkOn(hex: string): string {
  return contrast(hex, INK_DARK) >= 3 || contrast(hex, INK_DARK) >= contrast(hex, INK_LIGHT) ? INK_DARK : INK_LIGHT;
}

// ── Symbol cards ──────────────────────────────────────────────────────────

export interface SymbolInfo {
  name: Bi;
  /** What the symbol means, in a full sentence (the card and the legend). */
  label: Bi;
}

export const SYMBOLS: Record<SymbolId | 'landmark', SymbolInfo> = {
  'valley-line': { name: bi('Линия сгиба долиной', 'Valley line'), label: bi('Пунктир означает сгиб долиной: часть листа кладут поверх листа, и линия сгиба оказывается внизу, как дно долины.', 'A dashed line marks a valley fold: the paper bends toward you and the crease forms a trough.') },
  'mountain-line': { name: bi('Линия сгиба горой', 'Mountain line'), label: bi('Штрих с двумя точками означает сгиб горой: часть листа убирают под лист, и линия сгиба оказывается сверху, как гребень горы.', 'A dash and two dots mark a mountain fold: the paper bends away from you and the crease forms a ridge.') },
  crease: { name: bi('Намеченный сгиб', 'Crease'), label: bi('Тонкая сплошная линия показывает сгиб, который вы уже наметили: сложили бумагу по этой линии и снова разогнули.', 'A thin solid line shows a crease you made earlier and unfolded.') },
  xray: { name: bi('Скрытый край', 'Hidden edge'), label: bi('Точечная линия показывает край, который сейчас закрыт верхними слоями.', 'A dotted line shows an edge that the upper layers hide at the moment.') },
  'arrow-valley': { name: bi('Стрелка сгиба долиной', 'Valley fold arrow'), label: bi('Стрелка с залитым наконечником показывает, куда переходит бумага при сгибе долиной: сгибаемая часть ложится поверх остального листа.', 'An arrow with a filled head shows where the paper goes in a valley fold: it comes over the top, toward you.') },
  'arrow-mountain': { name: bi('Стрелка сгиба горой', 'Mountain fold arrow'), label: bi('Стрелка с полым половинным наконечником показывает сгиб горой: сгибаемая часть бумаги уходит назад, за модель.', 'An arrow with a hollow half head shows a mountain fold: the paper goes behind the model.') },
  'arrow-fold-unfold': { name: bi('Сложить и разогнуть', 'Fold and unfold'), label: bi('Стрелка с двумя наконечниками просит сложить бумагу и сразу разогнуть, чтобы наметить линию сгиба.', 'An arrow with two heads asks you to fold and unfold at once, so the paper keeps a crease line.') },
  'arrow-push': { name: bi('Надавить', 'Push'), label: bi('Полая тупая стрелка показывает, где надавить, чтобы слои ушли внутрь.', 'A hollow blunt arrow shows where to push so the layers go inside.') },
  'arrow-open': { name: bi('Раскрыть', 'Open'), label: bi('Контурная стрелка просит раздвинуть слои в ту сторону, куда она указывает.', 'An outline arrow asks you to pull the layers apart in its direction.') },
  'turn-over': { name: bi('Перевернуть', 'Turn over'), label: bi('Стрелка с петлёй просит перевернуть модель на другую сторону.', 'An arrow with a loop asks you to turn the model over.') },
  rotate: { name: bi('Повернуть', 'Rotate'), label: bi('Круговая стрелка просит повернуть модель на столе на угол, указанный внутри.', 'A circular arrow asks you to rotate the model on the table by the angle written inside.') },
  repeat: { name: bi('Повторить', 'Repeat'), label: bi('Стрелка с чёрточками просит повторить предыдущие шаги столько раз, сколько на ней чёрточек.', 'An arrow with strokes asks you to repeat the previous steps as many times as it has strokes.') },
  'repeat-behind': { name: bi('Повторить сзади', 'Repeat behind'), label: bi('Точечная стрелка с чёрточками просит повторить те же шаги на обратной стороне.', 'A dotted arrow with strokes asks you to repeat the same steps on the back.') },
  'inside-reverse': { name: bi('Внутренняя обратная складка', 'Inside reverse fold'), label: bi('Внутренняя обратная складка: клапан вдавливают внутрь, между его собственными слоями, и сгиб на его ребре меняет направление.', 'Inside reverse fold: the flap is pushed in between its own layers, and the crease on its spine changes direction.') },
  'outside-reverse': { name: bi('Наружная обратная складка', 'Outside reverse fold'), label: bi('Наружная обратная складка: слои клапана раскрывают и заворачивают снаружи вокруг самого клапана.', 'Outside reverse fold: the layers of the flap open and wrap around it from the outside.') },
  squash: { name: bi('Раскрыть и расплющить', 'Squash fold'), label: bi('Клапан приподнимают, раскрывают его кармашек и расплющивают так, чтобы клапан лёг симметрично.', 'Squash fold: lift the flap, open its pocket and press it flat symmetrically.') },
  petal: { name: bi('Складка-лепесток', 'Petal fold'), label: bi('Складка-лепесток: верхний слой поднимают по сгибу долиной, а его боковые края складываются внутрь.', 'Petal fold: the top layer lifts along the valley line while its sides fold inward.') },
  'rabbit-ear': { name: bi('Складка «заячье ухо»', 'Rabbit ear'), label: bi('Складка «заячье ухо»: три сгиба сходятся в одной точке, а клапан между ними поднимается и ложится набок.', 'Rabbit ear: three creases meet at one point; the flap stands up and lies to one side.') },
  'sink-open': { name: bi('Открытое утапливание', 'Open sink'), label: bi('Открытое утапливание: вершину раскрывают и вдавливают внутрь модели по намеченному сгибу.', 'Open sink: the point is opened and pushed into the model along the crease line.') },
  'sink-closed': { name: bi('Закрытое утапливание', 'Closed sink'), label: bi('Закрытое утапливание: вершину вдавливают внутрь модели, не раскрывая её слоёв.', 'Closed sink: the point is pushed inside without opening its layers.') },
  swivel: { name: bi('Поворотный сгиб', 'Swivel fold'), label: bi('Поворотный сгиб: часть бумаги поворачивают вокруг отмеченной точки, и соседний край складывается вслед за ней.', 'Swivel fold: part of the paper turns about the marked point and the next edge folds along with it.') },
  pleat: { name: bi('Складка-молния', 'Pleat'), label: bi('Складка-молния: сгиб долиной и сгиб горой рядом образуют ступеньку, как показывает зигзаг.', 'Pleat: a valley and a mountain side by side make a step, as the zigzag shows.') },
  crimp: { name: bi('Двойная обратная складка', 'Crimp'), label: bi('Двойная обратная складка: два сгиба проходят через все слои клапана и меняют его направление.', 'Crimp: a pair of creases goes through every layer of the flap and changes its direction.') },
  'zoom-in': { name: bi('Крупнее', 'Zoom in'), label: bi('Круг с лучами внутрь означает, что следующий рисунок показан крупнее.', 'A circle with inward rays means that the next drawing is shown larger.') },
  'zoom-out': { name: bi('Мельче', 'Zoom out'), label: bi('Круг с лучами наружу означает, что следующий рисунок показан мельче.', 'A circle with outward rays means that the next drawing is shown smaller.') },
  'equal-length': { name: bi('Равные отрезки', 'Equal lengths'), label: bi('Одинаковые чёрточки отмечают отрезки равной длины.', 'Matching ticks mark segments of equal length.') },
  'equal-angle': { name: bi('Равные углы', 'Equal angles'), label: bi('Одинаковые дуги отмечают равные углы.', 'Matching arcs mark equal angles.') },
  hold: { name: bi('Держать', 'Hold'), label: bi('Кольцо с рукой показывает, где придерживать бумагу.', 'A ring with a hand shows where to hold the paper.') },
  pinch: { name: bi('Защипнуть', 'Pinch'), label: bi('Кольцо с рукой и коротким сгибом просит защипнуть бумагу только в этом месте.', 'A ring with a hand and a short crease asks you to pinch the paper only at this spot.') },
  inflate: { name: bi('Надуть', 'Inflate'), label: bi('Стрелка, направленная в отверстие, и облачко воздуха просят надуть модель.', 'An arrow pointing into the hole and a puff of air ask you to inflate the model.') },
  cut: { name: bi('Разрезать', 'Cut'), label: bi('Ножницы и сплошная линия показывают, где разрезать бумагу.', 'Scissors and a solid line show where to cut the paper.') },
  'view-eye': { name: bi('Направление взгляда', 'View direction'), label: bi('Глаз показывает, с какой стороны смотреть на модель на следующем рисунке.', 'The eye shows from which side the next drawing looks at the model.') },
  result: { name: bi('Результат', 'Result'), label: bi('Маленький рисунок показывает, как модель выглядит после шага.', 'The small drawing shows how the model looks after the step.') },
  landmark: { name: bi('Опорная точка', 'Landmark'), label: bi('Кольцо отмечает опорную точку, с которой совмещают край или линию сгиба.', 'A ring marks a landmark: an edge or a crease is lined up with it.') },
};

// ── Drawing helpers (screen coordinates, y down) ───────────────────────────

export type P2 = [number, number];

export interface SymbolStyle {
  /** Stroke width of lines in user units. */
  w: number;
  ink: string;
  halo: string;
  lang: Lang;
}

export const INK = 'var(--fold-ink, #1b1b1f)';
export const HALO = 'var(--fold-halo, #ffffff)';

const n2 = (x: number) => (Math.round(x * 100) / 100).toString();
export const pt = (p: P2) => `${n2(p[0])} ${n2(p[1])}`;
const ad = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const sb = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const ml = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
const nm = (a: P2): P2 => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
const pp = (a: P2): P2 => [-a[1], a[0]];
const dst = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The focusable group of a symbol with its card text. */
export function group(id: string, label: Bi | undefined, st: SymbolStyle, body: string): string {
  const info = SYMBOLS[id as SymbolId];
  const lb = label ?? info?.label ?? bi(id, id);
  const text = lb[st.lang] || lb.ru;
  return `<g class="fs fs-${id}" data-symbol="${id}" data-ru="${esc(lb.ru)}" data-en="${esc(lb.en)}" tabindex="0" role="img" aria-label="${esc(text)}"><title>${esc(text)}</title>${body}</g>`;
}

/** A line with a halo under it so it reads on any paper. */
export function line(a: P2, b: P2, st: SymbolStyle, dash?: string, w = st.w): string {
  const d = `M${pt(a)}L${pt(b)}`;
  return `<path d="${d}" fill="none" stroke="${st.halo}" stroke-width="${n2(w * 2.6)}" stroke-linecap="round" opacity=".85"/><path d="${d}" fill="none" stroke="${st.ink}" stroke-width="${n2(w)}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="butt"/>`;
}

function stroke(d: string, st: SymbolStyle, extra = '', w = st.w): string {
  return `<path d="${d}" fill="none" stroke="${st.halo}" stroke-width="${n2(w * 2.6)}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="${d}" fill="none" stroke="${st.ink}" stroke-width="${n2(w)}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
}

function shape(d: string, st: SymbolStyle, fill: string): string {
  return `<path d="${d}" fill="${fill}" stroke="${st.ink}" stroke-width="${n2(st.w)}" stroke-linejoin="round" paint-order="stroke"/>`;
}

/** Control point of an arc arrow from a to b bulging to the given side (+1 left of a→b on screen). */
function ctrl(a: P2, b: P2, bend: number, k = 0.38): P2 {
  const m = ml(ad(a, b), 0.5);
  return ad(m, ml(pp(nm(sb(b, a))), -bend * dst(a, b) * k));
}

/** Arrow head at tip pointing along dir: filled, hollow, or a hollow half head (mountain). */
function head(tip: P2, dir: P2, st: SymbolStyle, kind: 'filled' | 'hollow' | 'half'): string {
  const d = nm(dir);
  const n = pp(d);
  const L = st.w * 6.5;
  const W = st.w * 3.2;
  const back = sb(tip, ml(d, L));
  if (kind === 'half') return shape(`M${pt(tip)}L${pt(ad(back, ml(n, W * 1.4)))}L${pt(back)}Z`, st, st.halo);
  return shape(`M${pt(tip)}L${pt(ad(back, ml(n, W)))}L${pt(sb(back, ml(n, W)))}Z`, st, kind === 'filled' ? st.ink : st.halo);
}

/** An arc arrow from a to b; heads at either end. */
export function arcArrow(a: P2, b: P2, bend: number, st: SymbolStyle, end: 'filled' | 'hollow' | 'half', start?: 'filled' | 'hollow' | 'half', dash?: string): string {
  const c = ctrl(a, b, bend);
  const gap = st.w * 1.5;
  const b2 = ad(b, ml(nm(sb(c, b)), gap));
  const a2 = ad(a, ml(nm(sb(c, a)), gap));
  let out = stroke(`M${pt(a2)}Q${pt(c)} ${pt(b2)}`, st, dash ? ` stroke-dasharray="${dash}"` : '');
  out += head(b2, sb(b2, c), st, end);
  if (start) out += head(a2, sb(a2, c), st, start);
  return out;
}

/** A hollow blunt push arrow whose tip is at `tip`, pointing along dir. */
export function pushArrow(tip: P2, dir: P2, st: SymbolStyle, filled = false): string {
  const d = nm(dir);
  const n = pp(d);
  const s = st.w * 4;
  const neck = sb(tip, ml(d, s * 2));
  const tail = sb(tip, ml(d, s * 6));
  const pts = [tip, ad(neck, ml(n, s * 1.6)), ad(neck, ml(n, s * 0.7)), ad(tail, ml(n, s * 0.7)), sb(tail, ml(n, s * 0.7)), sb(neck, ml(n, s * 0.7)), sb(neck, ml(n, s * 1.6))];
  return shape(`M${pts.map(pt).join('L')}Z`, st, filled ? st.ink : st.halo);
}

/** An outline arrow from a to b (pull the layers apart). */
export function openArrow(a: P2, b: P2, st: SymbolStyle): string {
  const d = nm(sb(b, a));
  const n = pp(d);
  const s = st.w * 3;
  const neck = sb(b, ml(d, s * 2.2));
  const pts = [b, ad(neck, ml(n, s * 1.5)), ad(neck, ml(n, s * 0.55)), ad(a, ml(n, s * 0.55)), sb(a, ml(n, s * 0.55)), sb(neck, ml(n, s * 0.55)), sb(neck, ml(n, s * 1.5))];
  return shape(`M${pts.map(pt).join('L')}Z`, st, st.halo);
}

export function ring(c: P2, r: number, st: SymbolStyle): string {
  return `<circle cx="${n2(c[0])}" cy="${n2(c[1])}" r="${n2(r)}" fill="none" stroke="${st.halo}" stroke-width="${n2(st.w * 2.6)}" opacity=".85"/><circle cx="${n2(c[0])}" cy="${n2(c[1])}" r="${n2(r)}" fill="none" stroke="${st.ink}" stroke-width="${n2(st.w)}"/>`;
}

function text(c: P2, s: string, st: SymbolStyle, size: number): string {
  return `<text x="${n2(c[0])}" y="${n2(c[1])}" font-size="${n2(size)}" text-anchor="middle" dominant-baseline="central" font-family="var(--font-ui, sans-serif)" fill="${st.ink}" stroke="${st.halo}" stroke-width="${n2(size * 0.18)}" paint-order="stroke">${esc(s)}</text>`;
}

/** A hand pictogram (an index finger and thumb) next to a ring. */
function hand(c: P2, r: number, st: SymbolStyle): string {
  const o = ad(c, [r * 0.9, -r * 0.9]);
  const k = r / 6;
  const d = `M${pt(o)}l${n2(2 * k)} ${n2(-5 * k)}l${n2(3 * k)} ${n2(-1 * k)}l${n2(-1 * k)} ${n2(4 * k)}l${n2(5 * k)} ${n2(-2 * k)}l${n2(1 * k)} ${n2(3 * k)}l${n2(-6 * k)} ${n2(4 * k)}z`;
  return shape(d, st, st.halo);
}

export const DASH = {
  valley: (w: number) => `${n2(w * 5)} ${n2(w * 3.2)}`,
  mountain: (w: number) => `${n2(w * 6)} ${n2(w * 2)} ${n2(w)} ${n2(w * 2)} ${n2(w)} ${n2(w * 2)}`,
  xray: (w: number) => `${n2(w * 0.4)} ${n2(w * 2.4)}`,
};

/** Everything a symbol needs, already in screen coordinates. */
export interface SymbolArgs {
  a?: P2;
  b?: P2;
  /** Screen bend side: +1 left of a→b on screen. */
  bend?: number;
  points?: P2[];
  value?: number;
  label?: Bi;
  /** A free spot for symbols without a position (repeat, zoom): the top right of the drawing. */
  corner: P2;
}

/** Draws one symbol of §6 from screen geometry. */
export function drawSymbol(id: SymbolId, g: SymbolArgs, st: SymbolStyle): string {
  const a = g.a ?? g.corner;
  const b = g.b ?? ad(a, [st.w * 30, 0]);
  const bend = g.bend ?? 1;
  const w = st.w;
  let body = '';
  switch (id) {
    case 'valley-line':
      body = line(a, b, st, DASH.valley(w));
      break;
    case 'mountain-line':
      body = line(a, b, st, DASH.mountain(w));
      break;
    case 'crease':
      body = line(a, b, st, undefined, w * 0.5);
      break;
    case 'xray':
      body = line(a, b, st, DASH.xray(w * 2), w);
      break;
    case 'cut':
      body = line(a, b, st, undefined, w * 1.3) + scissors(a, sb(b, a), st);
      break;
    case 'arrow-valley':
    case 'rabbit-ear':
      body = arcArrow(a, b, bend, st, 'filled');
      break;
    case 'petal':
      body = arcArrow(a, b, bend, st, 'filled') + ring(a, w * 3, st);
      break;
    case 'arrow-mountain':
      body = arcArrow(a, b, bend, st, 'half');
      break;
    case 'outside-reverse':
      body = arcArrow(a, b, bend, st, 'half', undefined, DASH.valley(w));
      break;
    case 'arrow-fold-unfold':
      body = arcArrow(a, b, bend, st, 'filled', 'hollow');
      break;
    case 'arrow-push':
      body = pushArrow(a, sb(b, a), st);
      break;
    case 'inside-reverse':
    case 'squash':
      body = arcArrow(a, b, bend, st, 'filled') + pushArrow(a, sb(b, a), st);
      break;
    case 'sink-open':
      body = pushArrow(a, sb(b, a), st);
      break;
    case 'sink-closed':
      body = pushArrow(a, sb(b, a), st, true);
      break;
    case 'arrow-open':
      body = openArrow(a, b, st);
      break;
    case 'swivel':
      body = arcArrow(a, b, bend, st, 'filled') + (g.points?.[0] ? ring(g.points[0], w * 3, st) : '');
      break;
    case 'pleat':
    case 'crimp':
      body = zigzag(a, b, st, id === 'crimp');
      break;
    case 'turn-over': {
      // An arrow with a loop in the middle: turn the model over.
      const m = ml(ad(a, b), 0.5);
      const L = Math.max(dst(a, b), w * 20);
      const r = Math.max(L * 0.16, w * 4);
      const top = ad(m, [0, -2 * r]);
      body = stroke(`M${pt(a)}Q${pt(ad(a, [L * 0.25, r * 1.4]))} ${pt(m)}A${n2(r)} ${n2(r)} 0 1 1 ${pt(top)}A${n2(r)} ${n2(r)} 0 1 1 ${pt(m)}Q${pt(ad(b, [-L * 0.25, r * 1.4]))} ${pt(b)}`, st);
      body += head(b, sb(b, ad(b, [-L * 0.25, r * 1.4])), st, 'filled');
      break;
    }
    case 'rotate': {
      const r = w * 9;
      const c = a;
      const p0: P2 = ad(c, [r, 0]);
      const p1: P2 = ad(c, [r * Math.cos(-1.4 * Math.PI), r * Math.sin(-1.4 * Math.PI)]);
      body = stroke(`M${pt(p0)}A${n2(r)} ${n2(r)} 0 1 0 ${pt(p1)}`, st) + head(p1, [Math.sin(-1.4 * Math.PI), -Math.cos(-1.4 * Math.PI)], st, 'filled');
      body += text(c, `${g.value ?? 90}°`, st, w * 6);
      break;
    }
    case 'repeat':
    case 'repeat-behind': {
      const n = Math.max(1, Math.min(8, Math.round(g.value ?? 1)));
      const dash = id === 'repeat-behind' ? DASH.xray(w * 2) : undefined;
      body = arcArrow(a, b, bend, st, 'filled', undefined, dash);
      const c = ctrl(a, b, bend);
      const m = ml(ad(ad(ml(a, 0.25), ml(c, 0.5)), ml(b, 0.25)), 1);
      const d = nm(sb(b, a));
      for (let i = 0; i < n; i++) {
        const o = ad(m, ml(d, (i - (n - 1) / 2) * w * 2.2));
        body += stroke(`M${pt(ad(o, ml(pp(d), w * 3)))}L${pt(sb(o, ml(pp(d), w * 3)))}`, st);
      }
      break;
    }
    case 'zoom-in':
    case 'zoom-out': {
      const r = w * 6;
      body = ring(a, r, st);
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4;
        const u: P2 = [Math.cos(t), Math.sin(t)];
        const [p, q] = id === 'zoom-in' ? [ad(a, ml(u, r * 2)), ad(a, ml(u, r * 1.3))] : [ad(a, ml(u, r * 1.3)), ad(a, ml(u, r * 2))];
        body += stroke(`M${pt(p)}L${pt(q)}`, st);
      }
      break;
    }
    case 'equal-length': {
      const n = Math.max(1, Math.min(4, Math.round(g.value ?? 1)));
      const m = ml(ad(a, b), 0.5);
      const d = nm(sb(b, a));
      for (let i = 0; i < n; i++) {
        const o = ad(m, ml(d, (i - (n - 1) / 2) * w * 2));
        body += stroke(`M${pt(ad(o, ml(pp(d), w * 3)))}L${pt(sb(o, ml(pp(d), w * 3)))}`, st);
      }
      break;
    }
    case 'equal-angle': {
      const c = g.points?.[0] ?? a;
      const r = w * 8;
      const u = nm(sb(a, c));
      const v = nm(sb(b, c));
      const sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
      const n = Math.max(1, Math.min(3, Math.round(g.value ?? 1)));
      for (let i = 0; i < n; i++) {
        const rr = r + i * w * 2;
        body += stroke(`M${pt(ad(c, ml(u, rr)))}A${n2(rr)} ${n2(rr)} 0 0 ${sweep} ${pt(ad(c, ml(v, rr)))}`, st);
      }
      break;
    }
    case 'hold':
    case 'pinch': {
      const r = w * 4;
      body = ring(a, r, st) + hand(a, r * 1.4, st);
      if (id === 'pinch') body += line(ad(a, [-r * 1.8, 0]), ad(a, [r * 1.8, 0]), st, DASH.valley(w));
      break;
    }
    case 'inflate': {
      const from = g.b ?? ad(a, [-w * 25, -w * 10]);
      body = openArrow(from, a, st);
      for (const [dx, dy, r] of [
        [-1.6, -1.2, 1.4],
        [-2.4, 0.2, 1.1],
        [-1.4, 1.3, 1.2],
      ] as const)
        body += ring(ad(from, [dx * w * 3, dy * w * 3]), r * w * 1.6, st);
      break;
    }
    case 'view-eye':
      body = eye(a, g.b ? sb(g.b, a) : [1, 0], st);
      break;
    case 'result':
      body = '';
      break;
  }
  return group(id, g.label, st, body);
}

function zigzag(a: P2, b: P2, st: SymbolStyle, crimp: boolean): string {
  // The side profile of a pleat (Z) or a crimp (a step through both layers), drawn beside a.
  const d = nm(sb(b, a));
  const n = pp(d);
  const s = st.w * 4;
  const o = ad(a, ml(n, s * 2.5));
  const p = (x: number, y: number): P2 => ad(ad(o, ml(d, x * s)), ml(n, y * s));
  const path = crimp ? [p(-3, 0), p(-1, 0), p(0, 1.2), p(1, 0), p(3, 0)] : [p(-3, 0), p(0, 0), p(-1, 0.8), p(2, 0.8)];
  let out = stroke(`M${path.map(pt).join('L')}`, st);
  if (crimp) out += stroke(`M${[p(-3, 0.5), p(-1, 0.5), p(0, 1.7), p(1, 0.5), p(3, 0.5)].map(pt).join('L')}`, st);
  return out;
}

function scissors(at: P2, dir: P2, st: SymbolStyle): string {
  const d = nm(dir);
  const n = pp(d);
  const s = st.w * 3;
  const c = sb(at, ml(d, s * 1.5));
  const r1 = ad(sb(c, ml(d, s * 1.8)), ml(n, s));
  const r2 = sb(sb(c, ml(d, s * 1.8)), ml(n, s));
  return ring(r1, s * 0.8, st) + ring(r2, s * 0.8, st) + stroke(`M${pt(r1)}L${pt(ad(at, ml(n, -s * 0.3)))}M${pt(r2)}L${pt(ad(at, ml(n, s * 0.3)))}`, st);
}

function eye(at: P2, dir: P2, st: SymbolStyle): string {
  const d = nm(dir);
  const n = pp(d);
  const s = st.w * 4;
  const l = sb(at, ml(d, s * 1.6));
  const r = ad(at, ml(d, s * 1.6));
  const up = ad(at, ml(n, s * 1.3));
  const dn = sb(at, ml(n, s * 1.3));
  return stroke(`M${pt(l)}Q${pt(up)} ${pt(r)}Q${pt(dn)} ${pt(l)}Z`, st) + `<circle cx="${n2(at[0])}" cy="${n2(at[1])}" r="${n2(s * 0.45)}" fill="${st.ink}"/>` + stroke(`M${pt(r)}L${pt(ad(r, ml(d, s * 1.5)))}`, st);
}

/** Points in sheet units → screen, the y axis turned down. */
export type ToScreen = (p: Vec2) => P2;
