// Every exported type of the `fold` engine contract (arts/origami/FOLD-ENGINE.md).
// Model files import only types from here, the step constructors from ./ops,
// the fold-line constructors from ./axioms and the references from ./refs.
// Everything a model says is data: the engine resolves references against
// the folded state of each step, so a model can never disagree with its
// diagram or its animation.

import type { AssemblySpec } from './polyhedra';
import type { Bi } from '../../core/i18n';

// ── Geometry ───────────────────────────────────────────────────────────────

/** A point in sheet units: the default square is [0,1]×[0,1], origin bottom-left. */
export type Vec2 = [number, number];

/** A crease assignment as seen from the side of the sheet that faces up at step 0 (FOLD letters). */
export type Assign = 'B' | 'M' | 'V' | 'F' | 'U';

// ── References (§4) ────────────────────────────────────────────────────────

/** Square-like corners by position, or any sheet vertex by index (`v0`, counter-clockwise; see sheet.ts). */
export type Corner = 'bl' | 'br' | 'tl' | 'tr' | `v${number}`;
/** Sides by position, or the sheet edge from vertex i to vertex i+1 (`e0`). */
export type EdgeName = 'top' | 'bottom' | 'left' | 'right' | `e${number}`;

/**
 * A point named by its meaning. Paper points (corner, mid, center, frac,
 * paper) name a point of the sheet and follow it through every fold; the
 * others are computed in the current folded state.
 */
export type PointRef =
  | { k: 'corner'; c: Corner }
  | { k: 'mid'; e: EdgeName }
  | { k: 'center' }
  | { k: 'frac'; e: EdgeName; num: number; den: number }
  | { k: 'paper'; x: number; y: number }
  | { k: 'vertex'; tag: string }
  | { k: 'on'; line: LineRef; t: number }
  | { k: 'intersect'; a: LineRef; b: LineRef }
  | { k: 'tip'; flap: string }
  | { k: 'now'; x: number; y: number }
  | { k: 'reflect'; p: PointRef; line: LineRef };

/** A line named by its meaning; every fold line is one of these (O1–O7 build them). */
export type LineRef =
  | { k: 'edge'; e: EdgeName }
  | { k: 'diag'; d: 'a' | 'b' }
  | { k: 'crease'; tag: string }
  | { k: 'O1'; p: PointRef; q: PointRef }
  | { k: 'O2'; p: PointRef; q: PointRef }
  | { k: 'O3'; l1: LineRef; l2: LineRef; pick?: number }
  | { k: 'O4'; p: PointRef; l: LineRef }
  | { k: 'O5'; p: PointRef; l: LineRef; q: PointRef; pick?: number }
  | { k: 'O6'; p1: PointRef; l1: LineRef; p2: PointRef; l2: LineRef; pick?: number }
  | { k: 'O7'; p: PointRef; l1: LineRef; l2: LineRef }
  | { k: 'now'; a: Vec2; b: Vec2 };

/** Which layers an operation takes (§4.1). */
/**
 * Layers a fold takes at its moving point: the top one, the top n, the bottom n (back
 * flaps), a tagged flap, the backmost one, or all. 'page' is a book fold: the layer
 * under the moving point and every layer that lies over it on the moving side, so the
 * whole page of a flap stack turns about the spine. 'flap' is a single flap of a collapsed
 * base: the layers that hold the moving paper point (the flap's tip) and everything hinged to
 * them on the moving side; other flaps stacked between those layers are swung out of the way
 * first (the layer order changes, the creases stay). 'stack' is every layer under the moving
 * point and the paper joined to them on the moving side, but no other paper the line crosses:
 * a strip cut free by slits, or a point of several layers, folds as one piece without the rest.
 */
export type LayerSel = 'all' | 'top' | 'page' | 'flap' | 'stack' | { top: number } | { bottom: number } | { flap: string } | { behind: true };

/** What a tag names (§4.1). */
export type TagSelector =
  /**
   * A flap: the layers that hold `flapAt` and everything joined to them on its side of `hinge`.
   * With `split`, faces that cross the hinge are split along it by a flat seam that is not drawn,
   * so that a later fold of `{ flap: name }` takes whole faces (a leg folded in half).
   */
  | { flapAt: PointRef; hinge?: LineRef; split?: true }
  | { crease: LineRef }
  | { vertex: PointRef }
  | { region: Vec2[] };

// ── Operations (§5) ────────────────────────────────────────────────────────

export interface FoldArgs {
  line: LineRef;
  /** A point on the side that moves. */
  moving: PointRef;
  layers?: LayerSel;
  /** Fold angle for partial folds in 3D poses; flat folds are 180. */
  angle?: number;
  /** Names the new crease for later steps (L.crease(name)). */
  name?: string;
  /** foldUnfold only: crease just the part of the line between these two points. */
  from?: PointRef;
  to?: PointRef;
  /** Put the moving layers directly beneath this tagged flap instead of on top of the stack (tucking). */
  under?: string;
  /**
   * Layer orders where the moved part comes to lie (threading a strip through a loop or a
   * pocket): each stack lists layers from top to bottom, every layer named by a paper point
   * of it in the state before the fold. A pair of layers no stack names follows the usual
   * rule (the moved part on top for a valley fold).
   */
  stacks?: PointRef[][];
}

/** A crease line of a collapse: the line, the layers it goes through, and optionally its assignment. */
export interface CreaseSpec {
  /** The crease line; may be left out when `from` and `to` are given (the line through them). */
  line?: LineRef;
  layers?: LayerSel;
  /** Only the part of the line between these two points (default: across the selected layers). */
  from?: PointRef;
  to?: PointRef;
  /** Seen from the top of the current stack; the solver assigns it when left out. */
  assign?: 'M' | 'V';
  /** Same as `assign`. */
  mv?: 'M' | 'V';
  /** A point on the side of the line whose faces the crease goes through (selects the layers by connectivity). */
  side?: PointRef;
}

export type Op =
  | ({ op: 'valley' } & FoldArgs)
  | ({ op: 'mountain' } & FoldArgs)
  | ({ op: 'foldUnfold'; as?: 'valley' | 'mountain' } & FoldArgs)
  | { op: 'unfold'; step?: number; layers?: LayerSel; all?: boolean }
  | { op: 'turnOver'; axis?: 'vertical' | 'horizontal' }
  | { op: 'rotate'; deg: number }
  | { op: 'tag'; name: string; sel: TagSelector }
  | { op: 'insideReverse'; flap?: string; line: LineRef; moving: PointRef; name?: string }
  | { op: 'outsideReverse'; flap?: string; line: LineRef; moving: PointRef; name?: string }
  | { op: 'squash'; moving: PointRef; line: LineRef; hinge?: LineRef; spine?: LineRef; name?: string; layers?: LayerSel }
  | { op: 'petal'; moving: PointRef; line: LineRef; sides: [LineRef, LineRef]; name?: string }
  | { op: 'rabbitEar'; moving: PointRef; lines: [LineRef, LineRef, LineRef]; layers?: LayerSel }
  | { op: 'sink'; moving: PointRef; line: LineRef; mode: 'open' | 'closed' }
  | { op: 'crimp'; moving: PointRef; lineA: LineRef; lineB: LineRef; flap?: string }
  | { op: 'pleat'; moving: PointRef; lineA: LineRef; lineB: LineRef; layers?: LayerSel }
  | { op: 'swivel'; moving: PointRef; pivot: PointRef; lineFrom: LineRef; lineTo: LineRef }
  | { op: 'openOut'; region: string }
  | { op: 'spreadSquash'; region: string }
  | { op: 'collapse'; creases?: CreaseSpec[] | 'all-existing'; cp?: CollapseCP; fixed?: PointRef; order?: number; flatten?: CreaseSpec[]; pull?: CollapsePull[]; stack?: CollapseStack[] }
  | { op: 'cut'; line: LineRef; keep?: PointRef; from?: PointRef; to?: PointRef }
  | { op: 'score'; curve: CurveDef; as: 'valley' | 'mountain'; name?: string }
  | { op: 'repeat'; times?: number; behind?: boolean; note?: Bi }
  | ({ op: 'weave' } & WeaveArgs);

/**
 * Moves one sheet of a multi-sheet model as a whole and threads it through the others:
 * the sheet holding `piece` turns by `rotate` degrees about that point and then moves so
 * that `piece` lands on `to` (a point of the paper that stays, or of the frame). Where it
 * then overlaps other paper, each of `stacks` lists layers from top to bottom, every layer
 * named by a paper point of it; a pair of layers no stack names keeps the moved sheet on
 * top (`under: true`: below).
 */
export interface WeaveArgs {
  piece: PointRef;
  to?: PointRef;
  rotate?: number;
  stacks?: PointRef[][];
  under?: boolean;
}

/**
 * A crease pattern given directly in paper coordinates; assignments as seen from the side that faced up at step 0.
 * 'F' flattens that paper segment (a pocket opened one layer at a time); the other creases on the same line stay.
 */
/**
 * A collapse that the hands make by pulling: each entry draws an open arrow (pull the
 * layers apart) from `from` toward `to`, both points of the state before the step.
 * The arrows only explain the move; the crease pattern decides the result.
 */
export interface CollapsePull {
  from: PointRef;
  to: PointRef;
}

/**
 * A layer order the collapse prefers where the crease pattern allows more than one: wherever
 * paper inside one of the `above` regions overlaps paper inside one of the `below` regions,
 * the first lies above the second (toward the viewer). Regions are paper polygons; a flap of a
 * blintzed sheet, say, is kept against its own face and not wrapped around the other layers.
 */
export interface CollapseStack {
  above: Vec2[][];
  below: Vec2[][];
}

export interface CollapseCP {
  creases: { a: Vec2; b: Vec2; assign: 'M' | 'V' | 'U' | 'F' }[];
}

/** A curve scored on the flat sheet (curved-crease lessons); angles in degrees, counter-clockwise from +x. */
export type CurveDef =
  | { kind: 'arc'; center: PointRef; radius: number; from: number; to: number }
  | { kind: 'circle'; center: PointRef; radius: number }
  | { kind: 'polyline'; points: PointRef[] };

// ── Steps and models (§3) ──────────────────────────────────────────────────

export interface Mistake {
  do: Op[];
  why: Bi;
}

export interface StepDef {
  do: Op[];
  say: Bi;
  /** What the learner checks after the step; required unless the step only changes the view. */
  check?: Bi;
  mistakes?: Mistake[];
  /** Draw hidden edges as x-ray lines in this step's diagram. */
  xray?: boolean;
  /** Draw this step zoomed in on the named region (a tag) or out. */
  zoom?: 'in' | 'out';
}

/** Expands to the steps of a base or another model (`use('origami.base.bird')`). */
export interface UseStep {
  use: string;
  /** Only the first n steps of the used model. */
  upTo?: number;
}

export type Step = StepDef | UseStep;

export type ShapingKind = 'spread' | 'curl' | 'inflate' | 'open' | 'twist' | 'bend' | 'fold' | 'stand' | 'cone' | 'puff' | 'place' | 'hinge';

export interface Shaping {
  kind: ShapingKind;
  flap?: string;
  region?: string;
  line?: LineRef;
  angle?: number;
  radius?: number;
  deg?: number;
  /**
   * kind 'fold': the crease whose hinges go to `angle` degrees: a crease tag, or a paper
   * segment (its pieces between crease-pattern vertices), limited to `region`/`flap` if
   * given. A folded crease keeps its direction and stays folded by `angle` (180 flat,
   * 90 half open, 0 open); a negative angle swings it to the other side. A flat crease or
   * precrease folds in the crease-pattern sense: positive is a valley seen from the side
   * that faced up at step 0 (as assignment V), negative a mountain.
   */
  crease?: string | { from: PointRef; to: PointRef };
  /*
   * kind 'hinge': the flap beyond `crease` (the smaller part of the paper it cuts off) turns
   * rigidly about the crease until the crease stands at `angle` degrees (180 flat, 90 square);
   * the rest of the model keeps its flat stack. No solver runs, so a body whose layers the
   * solver cannot hold apart (inside reverse folds) stays as folded: the wings of a crane.
   */
  /** kind 'fold' on flat creases: 'viewer' takes positive as a valley seen by the viewer of the flat model in every layer (as bend), so a stack folds together. */
  sense?: 'pattern' | 'viewer';
  /** kind 'stand': a paper point of the face the shaped model rests on; the pose turns so that face lies on the ground with the rest above it. */
  at?: PointRef;
  /** kind 'stand' on edges: three paper points that end on the ground, with the rest of the model above them (a tube or fins resting on their bottom edges). */
  on?: [PointRef, PointRef, PointRef];
  /** kind 'stand' upright: a paper segment that ends vertical, `to` above `from`; the lowest point of the model touches the ground. */
  up?: { from: PointRef; to: PointRef };
  /**
   * kind 'stand' and 'place' in a multi-sheet model: the sheet (index into `paper.sheets`) the
   * shaping moves; the other sheets stay where they are. Without it, `stand` moves the whole pose.
   */
  sheet?: number;
  /**
   * kind 'place': after the solve and every `stand`, the sheet turns by `turn` degrees about the
   * vertical line through its paper point `from` (counter-clockwise seen from above, default 0)
   * and moves so that `from` lands on `to`, a paper point of another sheet, shifted by `offset`
   * (x, y, z in sheet units, z up). A drawer goes into its sleeve, a divider into its box.
   */
  move?: { from: PointRef; to: PointRef; offset?: [number, number, number]; turn?: number };
  /** cone: how many times the strip winds round the cone, and the cone's height (sheet units). */
  turns?: number;
  height?: number;
  /**
   * kind 'puff': a flat stack (the whole model, or `region`/`flap`) swells in place, as a wrapped
   * star or a waterbomb does when its sides are pressed: the layers above the middle of the
   * stack rise and those below sink, most at the centre of its outline and not at all at the
   * edge (`height` times the outline's mean radius, default 0.35), and the middle of each side of
   * a polygonal outline dents towards the centre (`dent` of the way, default 0.25) while the
   * corners stay, so a pentagon becomes a puffy five-pointed star.
   */
  dent?: number;
  /** kind 'puff': how far the lower half sinks, as a share of the upper half's rise (default 1; 0 keeps a flat underside, as a turtle's belly). */
  under?: number;
}

/** How the picture of a model's 3D ending is taken (catalogue and model page). */
export interface ViewDef {
  /** Turn about the vertical axis, degrees: 0 looks from the sheet's bottom edge, positive towards its right edge. */
  yaw?: number;
  /** Tilt from straight above, degrees: 0 looks down on the table, 90 along it. */
  pitch?: number;
  zoom?: number;
}

export interface ActionDef {
  kind: 'flap' | 'jump' | 'talk' | 'spin' | 'fly';
  frames: Shaping[][];
}

/** R-P8-4: fold the crease pattern with the bar-and-hinge solver to `percent` of the target angles. */
export interface ShapingSim {
  kind: 'sim';
  creases: 'all' | string[];
  percent: number;
  assign?: { tag: string; mv: 'M' | 'V' }[];
}

export interface FinalDef {
  shaping?: (Shaping | ShapingSim)[];
  view?: ViewDef;
  action?: ActionDef;
}

export interface ExpectDef {
  /** The final flat state before shaping. */
  /** The outline after the last step, and the holes inside it (a fold-and-cut model that ends unfolded). */
  /**
   * `others`: the outlines of further pieces lying apart from the first (a multi-sheet model whose
   * sheets end separately, as a drawer and its sleeve), compared together with `silhouette`.
   */
  flat: { silhouette: Vec2[]; holes?: Vec2[][]; others?: Vec2[][]; tol?: number };
  /** Tracked points by name: `P.vertex(name)` or a tagged vertex, and where they must end. */
  points?: Record<string, Vec2>;
  layersAt?: { at: Vec2; count: number }[];
  /** For 3D endings: the axis extents of the shaped pose after the best rotation (R-P8-5). */
  pose?: { bbox: [number, number, number]; tol?: number };
}

export type OriginKind = 'traditional' | 'mathematical' | 'course';

export interface OriginDef {
  kind: OriginKind;
  note: Bi;
  /** Source ids from blocks/origami/sources.ts. */
  sources: string[];
}

export type Category =
  | 'bases'
  | 'units'
  | 'traditional'
  | 'new-year'
  | 'modular'
  | 'boxes'
  | 'action'
  | 'animals'
  | 'birds'
  | 'insects'
  | 'flowers'
  | 'vehicles'
  | 'masks'
  | 'tessellations'
  | 'geometric'
  | 'characters'
  | 'design'
  | 'exam'
  | 'demo';

export type Occasion = 'new-year' | 'valentine' | 'birthday' | 'wedding' | 'children' | 'table' | 'gift-wrap' | 'party';

export interface CatalogDef {
  category: Category;
  tags: string[];
  occasions?: Occasion[];
  sheets: number;
  /** Base ids (`origami.base.bird`). */
  bases?: string[];
  /** Concept ids of techniques (`origami.petal-fold`). */
  techniques?: string[];
  featured?: boolean;
  /** Not shown in the catalogue (exam models, demo models). */
  hidden?: boolean;
}

export type SheetShape = 'square' | 'rect' | 'a4' | 'letter' | 'bill' | 'hexagon' | 'pentagon' | 'octagon' | 'strip' | 'circle' | 'custom';

export interface PaperDef {
  shape: SheetShape;
  /**
   * Proportion of 'rect' and 'strip'. The sheet always lies along x with width 1 and height
   * min(ratio, 1/ratio): `ratio: 0.125` and `ratio: 8` both give a strip 1 × 0.125.
   */
  ratio?: number;
  /** Polygon for 'custom', in sheet units. */
  polygon?: Vec2[];
  sizeCm: [number, number];
  /** Paper colour tokens (`paper.crimson`, `paper.white`), see notation/symbols.ts PAPER. */
  front: string;
  back: string;
  kinds?: ('kami' | 'washi' | 'tant' | 'foil' | 'tissue-foil' | 'elephant-hide' | 'printer' | 'kraft' | 'card')[];
  /** Which side faces up at step 0 (default: the white back, 'white-up'). */
  start?: 'white-up' | 'colour-up';
  /** The model cuts the paper (traditional slit models such as the connected cranes). */
  cuts?: boolean;
  /**
   * Several sheets (woven and multi-piece models). Sheet k has its own paper coordinates
   * shifted by k × SHEET_GAP along x (`P.sheet(k, x, y)`), so no two sheets share a paper
   * point; `shape`, `ratio` and `polygon` above describe nothing then. `P.corner`, `P.mid`
   * and the other sheet references name sheet 0.
   */
  sheets?: SheetDef[];
}

/** One sheet of a multi-sheet model: its shape, colours and where it lies at step 0. */
export interface SheetDef {
  shape: SheetShape;
  ratio?: number;
  polygon?: Vec2[];
  /** Colour tokens of this sheet (default: the model's front and back). */
  front?: string;
  back?: string;
  /** Where the sheet's own origin (its paper point (0, 0)) lies at step 0, in the view frame. */
  at?: Vec2;
  /** Turn of the sheet about its origin at step 0, degrees counter-clockwise. */
  rotate?: number;
}

/** One sheet of a multi-sheet state, in the state's paper coordinates. */
export interface Piece {
  /** The sheet's outline, counter-clockwise. */
  outline: Vec2[];
  front?: string;
  back?: string;
}

export interface AlternativeDef {
  id: string;
  title: Bi;
  steps: Step[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  note?: Bi;
  blurb?: Bi;
  minutes?: number;
  /** Other paper for this version (merged over the model's paper). */
  paper?: Partial<PaperDef>;
  /** Required: the fold test compares the version's own result with it. */
  expect: ExpectDef;
  final?: FinalDef;
}

export interface UnitsDef {
  unit: string;
  count: number;
  colours?: string[];
  assembly: AssemblyDef;
}

/** A modular assembly (polyhedra.ts AssemblySpec: a named polyhedron, a Polyhedron object or a compound, scheme, parts, colouring). */
export type AssemblyDef = AssemblySpec;

export interface ModelDef {
  id: string;
  title: Bi;
  blurb: Bi;
  origin: OriginDef;
  catalog: CatalogDef;
  paper: PaperDef;
  difficulty: 1 | 2 | 3 | 4 | 5;
  minutes: number;
  steps: Step[];
  final?: FinalDef;
  expect: ExpectDef;
  variants?: { id: string; title: Bi; paper?: Partial<PaperDef>; final?: FinalDef }[];
  units?: UnitsDef;
  levels?: Partial<Record<'beginner' | 'intermediate' | 'experienced', { keySteps?: number[] }>>;
  printScale?: number;
  /** Required for origin.kind 'course': how it was designed and that the Gilad database was checked. */
  designNote?: Bi;
  alternatives?: AlternativeDef[];
  /** When the model joined the catalogue (YYYY-MM-DD), for the «new» sort. */
  added?: string;
}

// ── Folded state (§1.7: a FOLD subset) ─────────────────────────────────────

/** One source crease segment in paper coordinates. */
export interface Crease {
  a: Vec2;
  b: Vec2;
  as: Assign;
  /** Index of the step that made it (-1: the sheet's boundary). */
  step: number;
  tag?: string;
  /** Older tags of the same edge: a later fold along it (a back wing creased through the front one) keeps them. */
  tags?: string[];
  /** For a precrease (as 'F'): the assignment it was creased with, used by collapse('all-existing'). */
  pre?: 'M' | 'V';
  /** A flat seam no one creased (weave): it only splits faces where woven sheets cross, and is not drawn. */
  seam?: true;
}

export interface FlapTag {
  kind: 'flap';
  /** Paper polygons of the faces that make the flap. */
  polys: Vec2[][];
  /** The flap's tip: the paper point of the flap farthest from its hinge. */
  tip: Vec2;
}
export interface CreaseTag {
  kind: 'crease';
  /** Paper segments of the crease. */
  segs: [Vec2, Vec2][];
  /** The folded line when the tag was made. */
  line: [Vec2, Vec2];
}
export interface VertexTag {
  kind: 'vertex';
  /** The paper point. */
  p: Vec2;
}
export interface RegionTag {
  kind: 'region';
  polys: Vec2[][];
}
export type Tag = FlapTag | CreaseTag | VertexTag | RegionTag;

/**
 * A flat-folded state: the crease pattern in paper coordinates (FOLD
 * vertices_coords, edges_vertices, edges_assignment, faces_vertices), the
 * folded position of every vertex, which faces show the sheet's starting
 * side, and the order of overlapping faces as the viewer sees it.
 */
export interface FlatState {
  /** The sheet outline, counter-clockwise, in paper coordinates. */
  sheet: Vec2[];
  /** Paper regions cut away (convex polygons in paper coordinates); absent when nothing is cut. */
  removed?: Vec2[][];
  /** Scored curves (score op): straight pieces in paper coordinates with as 'F' and `pre`; they mark the paper but do not split faces. */
  scored?: Crease[];
  creases: Crease[];
  V: Vec2[];
  EV: [number, number][];
  EA: Assign[];
  FV: number[][];
  /** Faces on each side of every edge (one for boundary edges). */
  EF: number[][];
  /** Folded vertex positions in the view frame. */
  Vf: Vec2[];
  /** For every face: true when the face shows the sheet's starting side (the side up at step 0) to the viewer. */
  up: boolean[];
  /** Overlapping face pairs [f, g, 1] meaning f lies above g as the viewer sees it. */
  orders: [number, number, 1][];
  /** A stacking rank per face (0 = bottom), consistent with `orders` where the order has no cycle. */
  z: number[];
  /** The sheets of a multi-sheet model (absent for one sheet, whose outline is `sheet`). */
  pieces?: Piece[];
  tags: Record<string, Tag>;
  /** Whether the coloured front faced up at step 0. */
  colourUp: boolean;
  /** The number of steps applied. */
  step: number;
  /** For every fold made so far: its step and a paper point of the part that stayed (unfold uses it). */
  history: { step: number; anchor: Vec2 }[];
}

// ── Plans: what a step draws and animates ──────────────────────────────────

export type SymbolId =
  | 'valley-line'
  | 'mountain-line'
  | 'crease'
  | 'xray'
  | 'arrow-valley'
  | 'arrow-mountain'
  | 'arrow-fold-unfold'
  | 'arrow-push'
  | 'arrow-open'
  | 'turn-over'
  | 'rotate'
  | 'repeat'
  | 'repeat-behind'
  | 'inside-reverse'
  | 'outside-reverse'
  | 'squash'
  | 'petal'
  | 'rabbit-ear'
  | 'sink-open'
  | 'sink-closed'
  | 'swivel'
  | 'pleat'
  | 'crimp'
  | 'zoom-in'
  | 'zoom-out'
  | 'equal-length'
  | 'equal-angle'
  | 'hold'
  | 'pinch'
  | 'inflate'
  | 'cut'
  | 'view-eye'
  | 'result';

/** One thing the diagram draws for an operation, in folded coordinates of the state before the step. */
export interface Mark {
  symbol: SymbolId;
  /** Line marks: the segment. Arrows: from → to. */
  a?: Vec2;
  b?: Vec2;
  /** Arrow bend side (+1 left, -1 right of a→b). */
  bend?: 1 | -1;
  /** Landmark rings, rotation angle, repeat count. */
  points?: Vec2[];
  value?: number;
  /** The symbol's card: what it means in a full sentence. */
  label?: Bi;
}

/** How a step animates. */
export interface AnimPlan {
  kind: 'rigid' | 'solver' | 'crossfade' | 'none' | 'turn' | 'rotate' | 'slide';
  /** For 'slide' (weave): the moved faces (in the state after the step) turn by `deg` about `from` and travel to `to`. */
  from?: Vec2;
  to?: Vec2;
  /** For rigid folds: the folded line, and which faces of the state after the step rotate (by index into its FV). */
  axis?: [Vec2, Vec2];
  moving?: number[];
  /** +1: the moving faces rotate up toward the viewer (valley); -1: away (mountain). */
  dir?: 1 | -1;
  /** Fold angle at the end of the step (180 for flat folds; 0 when the crease is unfolded again). */
  angle?: number;
  /** For foldUnfold: the motion goes to the crease and back. */
  back?: boolean;
  /** Rotation angle for 'rotate', axis for 'turn'. */
  deg?: number;
  turnAxis?: 'vertical' | 'horizontal';
}

export interface OpPlan {
  marks: Mark[];
  anim: AnimPlan;
  /** Words for the text alternative (describe.ts). */
  words: Bi;
}

/** One computed step of a model. */
export interface TimelineStep {
  index: number;
  def: StepDef;
  /** The state before and after the step. */
  before: FlatState;
  after: FlatState;
  plans: OpPlan[];
  /** Index of the `use()` base this step came from, for the diagram. */
  from?: string;
}

export interface Timeline {
  model: ModelDef;
  start: FlatState;
  steps: TimelineStep[];
  final: FlatState;
}

/** The engine's error: a step that cannot be folded, with the reason in words. */
export class FoldError extends Error {
  readonly step?: number;
  constructor(message: string, step?: number) {
    super(message);
    this.name = 'FoldError';
    this.step = step;
  }
}
