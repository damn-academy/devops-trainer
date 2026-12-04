// Structural diagrams: precise static figures of how a thing is built, for
// analysis in class. Every element carries a label drawn on the element itself
// and a card (what it is, who creates it, what shows it on a real machine).
// Geometry lives in `<name>.ts`, all words in `<name>.text.ts`, keyed by the
// element id, so the texts can be rewritten without touching the layout.

import type { Bi } from '../../../../core/i18n';

/** Colour family of an element (tokens.css); colour encodes the family, never importance. */
export type Tone =
  | 'kernel' // kernel objects and structures
  | 'process' // processes and programs
  | 'ns' // namespaces
  | 'user' // user space, files
  | 'net' // network
  | 'store' // storage, layers, files on disk
  | 'k8s' // what Kubernetes adds
  | 'cgroup' // control groups
  | 'sec' // security layers
  | 'ok'
  | 'warn'
  | 'err'
  | 'neutral';

/**
 * - box: a thing (structure, program, object); label centred.
 * - group: a frame around other elements (a process, a namespace, a machine); label top-left.
 * - cell / head: a table cell and a table header cell; text top-left.
 * - chip: a small pill, usually a file, a field or a number.
 * - note: a frameless remark; still clickable.
 */
export type NodeKind = 'box' | 'group' | 'cell' | 'head' | 'chip' | 'note';

interface ItemBase {
  id: string;
  tone?: Tone;
  /** Shown only while this layer is on. */
  layer?: string;
  /** Hidden while this layer is on (the element the layer replaces). */
  notLayer?: string;
}

export interface NodeItem extends ItemBase {
  kind?: NodeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Label and sub-text in the monospace font (names from code, files, commands). */
  mono?: boolean;
  /** Sub-text in monospace while the label stays in the UI font. */
  monoSub?: boolean;
  /** Text alignment; boxes and chips centre, cells and groups align left. */
  align?: 'center' | 'left';
  /** Dashed border: something optional, transient or virtual. */
  dashed?: boolean;
}

export interface EdgeItem extends ItemBase {
  kind: 'edge';
  from: string;
  to: string;
  /** Bend points between the ends, in diagram units. */
  via?: [number, number][];
  /** Exact end points; otherwise the ends are found on the borders of the nodes. */
  fromAt?: [number, number];
  toAt?: [number, number];
  /** Where to put the label; the middle of the longest segment otherwise. */
  labelAt?: [number, number];
  arrow?: 'end' | 'both' | 'none';
  /** Label in the monospace font; by default only labels that look like code (with _ . / : digits) are. */
  mono?: boolean;
  dashed?: boolean;
}

export type Item = NodeItem | EdgeItem;

/** The words of one element. */
export interface ItemText {
  /** Drawn on the element. A plain string is the same in both languages (a name from code). */
  label: Bi | string;
  /** Smaller second line(s) on the element; '\n' breaks lines. */
  sub?: Bi | string;
  /** The card: what this is and what it does. Empty when `cardOf` borrows another element's card. */
  what?: Bi;
  /** The card: who creates or runs it. */
  who?: Bi;
  /** Commands and files that show it on a real machine. Shown verbatim. */
  see?: string[];
  /** Use the card of another element (table cells of one row, repeated chips). */
  cardOf?: string;
  /** The numbers on this element are invented for the example (inode numbers, PIDs, addresses); the card says so. */
  example?: boolean;
  /** Where the Russian card text comes from: a heading of the lead's entities.ru.md. Without it the text is the builder's. */
  src?: string;
}

export interface LayerDef {
  id: string;
  label: Bi;
  /** Layers with the same group are alternatives: turning one on turns the others off. */
  group?: string;
  on?: boolean;
}

export interface DiagramSpec {
  id: string;
  title: Bi;
  /** One paragraph above the figure: what it shows and the reading order. */
  summary: Bi;
  /** The viewBox. */
  width: number;
  height: number;
  /** Start fitted to the frame's width even on a narrow screen (a wide table of columns); zoom in with +. */
  fitNarrow?: boolean;
  layers?: LayerDef[];
  items: Item[];
  text: Record<string, ItemText>;
  concepts?: string[];
}

export const isEdge = (i: Item): i is EdgeItem => i.kind === 'edge';
