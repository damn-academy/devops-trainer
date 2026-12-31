// Types of fold.design, the design part of the fold engine (course plan §12.2,
// package P10): the tree editor, circle and river packing with the overlap
// check and the scale of the base, the box-pleating grid, crease patterns
// built from a packing (rabbit-ear molecule for triangles, the universal
// molecule for quadrilaterals), grafting and colour change, fold-and-cut,
// rigid folding, the Yoshimura pattern, kirigami and the step editor of the
// final project.
//
// Units: the square sheet is [0,1]×[0,1], origin bottom left, as in the rest
// of the fold engine (FOLD-ENGINE.md §4.1).

import type { Bi } from '../../../core/i18n';

export type Vec = [number, number];

// ── Trees ───────────────────────────────────────────────────────────────

/** A node of the stick figure. Leaves (degree 1) become flaps. */
export interface TreeNode {
  id: string;
  /** Where the node is drawn in the tree editor, in editor units 0..1. */
  at: Vec;
  /** The name of the flap a leaf becomes: «голова», «левая передняя нога». */
  label?: Bi;
}

export interface TreeEdge {
  a: string;
  b: string;
  /** Length in the units of the tree (any positive number). */
  len: number;
}

export interface Tree {
  nodes: TreeNode[];
  edges: TreeEdge[];
}

/** Built-in trees the lessons start from. */
export type PresetId =
  | 'star4'
  | 'star5'
  | 'star8'
  | 'bird'
  | 'lizard'
  | 'beetle'
  | 'human'
  | 'deer'
  | 'spider'
  | 'scorpion';

// ── Circle and river packing ─────────────────────────────────────────────

/** Where each leaf sits on the square: leaf id → point of the sheet. */
export type LeafPlacement = Record<string, Vec>;

export interface PackingReport {
  /** The scale m of the base: the largest m with |p_i − p_j| ≥ m·d_ij for every leaf pair. */
  scale: number;
  /** Pairs whose circles (and rivers) overlap at the requested scale. */
  overlaps: { a: string; b: string; need: number; have: number }[];
  /** Pairs that touch: |p_i − p_j| = m·d_ij within tolerance. These are the active paths. */
  active: { a: string; b: string }[];
  /** Leaves outside the square (a leaf node must be on the paper; its circle may overhang). */
  outside: string[];
  /** Length of the longest flap of the folded base in sheet units: m × the leaf edge. */
  flapLength: Record<string, number>;
}

// ── Crease patterns ──────────────────────────────────────────────────────

/** Assignment as in the FOLD format: M mountain, V valley, B boundary, F flat (drawn, not folded), U unassigned. */
export type Assign = 'M' | 'V' | 'B' | 'F' | 'U';

/** What a crease is in tree theory, for colouring and for the lesson text. */
export type CreaseRole = 'axial' | 'ridge' | 'hinge' | 'gusset' | 'grid' | 'pleat' | 'cut' | 'other';

export interface Crease {
  a: Vec;
  b: Vec;
  assign: Assign;
  role?: CreaseRole;
}

/** A crease pattern on a sheet: the boundary polygon and the creases inside it. */
export interface CreasePattern {
  boundary: Vec[];
  creases: Crease[];
}

/** The FOLD subset fold.design exports (https://github.com/edemaine/fold). */
export interface FoldFile {
  file_spec: 1.1;
  file_creator: string;
  frame_classes: ['creasePattern'];
  vertices_coords: Vec[];
  edges_vertices: [number, number][];
  edges_assignment: Assign[];
}

// ── The widget ───────────────────────────────────────────────────────────

/**
 * Modes of the widget fold.design. Each mode is one living model of a lesson.
 *  - tree:      draw the stick figure; edges get lengths; the panel lists flaps and path lengths.
 *  - circles:   leaf circles on the square; drag them; overlaps turn red; scale of the base live; «Подобрать» optimises.
 *  - rivers:    as circles, plus the inner edges of the tree drawn as rivers along the paths.
 *  - molecule:  from a packing to the crease pattern: active paths, polygons, rabbit-ear and universal molecules, a folded preview of the base.
 *  - grid:      box pleating: an N×N grid (or the 22.5° grid), flaps as squares, rivers as square rings, overlap check and scale.
 *  - graft:     insert strips into a crease pattern and watch pleats and scales appear.
 *  - colour:    which side of the paper shows on each flap of the folded base; flip a flap's colour.
 *  - cut:       fold-and-cut: draw a polygon, the engine builds the straight skeleton, the perpendiculars and the one cut.
 *  - rigid:     rigid folding of a Miura-ori sheet with a fold-angle slider; faces stay flat.
 *  - yoshimura: a paper cylinder under compression and the diamond pattern; strain shown on the faces.
 *  - kirigami:  cuts plus folds: a pop-up card with an opening slider, and a rotating-squares lattice that stretches.
 *  - steps:     the step editor of the final project: a list of fold steps written with O1–O7, exported as a ModelDef.
 *  - tasks:     the exam view: the goals of `tasks` one after another, each in the mode it needs.
 */
export type DesignMode = 'tree' | 'circles' | 'rivers' | 'molecule' | 'grid' | 'graft' | 'colour' | 'cut' | 'rigid' | 'yoshimura' | 'kirigami' | 'steps' | 'tasks';

/** Kirigami scenes. */
export type KirigamiScene = 'popup-box' | 'popup-steps' | 'rotating-squares';

/** Shapes the cut mode can start from. */
export type CutShape = 'square' | 'triangle' | 'star5' | 'heart' | 'letter-L' | 'arrow' | 'house' | 'free';

/**
 * A goal the widget checks live. In a lesson the section is done when the
 * goal holds; in an exam the widget reports the result as facts (see exam.ts).
 */
export type DesignTask =
  /** Draw a tree with exactly `leaves` flaps; with `lengths`, the multiset of leaf edge lengths must match. */
  | { kind: 'tree'; id: string; prompt: Bi; leaves: number; lengths?: number[] }
  /** Place the leaves of `tree` with no overlap and a scale of at least `minScale`. */
  | { kind: 'pack'; id: string; prompt: Bi; tree: PresetId | Tree; minScale: number }
  /** The packing `placement` of `tree` is given; click the pair of circles that overlaps (the answer is computed). */
  | { kind: 'find-overlap'; id: string; prompt: Bi; tree: PresetId | Tree; placement: LeafPlacement }
  /** Type the scale of the base for a given placement, to two decimals. */
  | { kind: 'scale'; id: string; prompt: Bi; tree: PresetId | Tree; placement: LeafPlacement }
  /** Box pleating: place the flaps of `tree` on an N×N grid without overlap (squares and square rivers). */
  | { kind: 'grid-pack'; id: string; prompt: Bi; tree: PresetId | Tree; grid: number }
  /** Grafting: insert strips so that the base gets `strips` extra pleats of width `width` grid units. */
  | { kind: 'graft'; id: string; prompt: Bi; strips: number; width: number }
  /** Fold-and-cut: draw (or pick) a polygon with at least `minSides` sides, convex or not as asked; the skeleton must build. */
  | { kind: 'cut'; id: string; prompt: Bi; minSides: number; convex?: boolean }
  /** Rigid folding: bring the Miura sheet to a footprint of at most `maxArea` of its flat area. */
  | { kind: 'rigid'; id: string; prompt: Bi; maxArea: number };

export interface DesignProps {
  mode: DesignMode;
  /** The tree to start from (tree, circles, rivers, molecule, grid, colour). */
  preset?: PresetId;
  /** Start placement of leaves (circles, rivers, molecule). Without it the leaves stand on a default ring. */
  placement?: LeafPlacement;
  /** Grid size for mode grid (8 by default). */
  grid?: number;
  /** Show the 22.5° grid in mode grid. */
  grid225?: boolean;
  /** Start shape of mode cut. */
  shape?: CutShape;
  /** Scene of mode kirigami. */
  scene?: KirigamiScene;
  /** The tree cannot be edited, only the placement (circles, rivers). */
  lockTree?: boolean;
  /** A live goal (lessons). */
  task?: DesignTask;
  /** All goals of an exam: the widget shows them one after another and reports facts. */
  tasks?: DesignTask[];
}

/** The facts scope an exam reads: facts.design[taskId]. */
export interface DesignFact {
  pass: boolean;
  /** 0..1. */
  score: number;
  /** What the widget saw, for the protocol. */
  seen?: string;
}
