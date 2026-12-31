// Types of the living-model engine. A scene names its things per frame as a
// list of keyed objects; the engine compares two lists by key and moves each
// thing from its old state to the new one with the motion that means what
// happened (see motion.ts).

import type { Bi } from '../../core/i18n';

export type Pt = [number, number];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The motions of the engine; each one means one thing (ENGINE-DESIGN, «Движения»). */
export type MotionKind =
  | 'flight' // hand-over from one participant to another: along an arc
  | 'spin' // work that goes on by itself (background)
  | 'pulse' // a regular signal (background, or one flash on a transition)
  | 'grow' // a quantity changes
  | 'drain' // time runs out towards a deadline
  | 'tilt' // a failure: the thing leans and dims
  | 'fall' // a removal: the thing falls out of the frame, accelerating
  | 'rupture' // a broken rule or link: the rope tears, the ends fly apart
  | 'detach' // a move from one place to another: lift, carry, settle
  | 'stamp' // a decision or a signature lands
  | 'flash' // an instant snapshot
  | 'shake' // a refusal
  | 'layer' // something appears on top
  | 'leave' // something quietly goes away
  | 'none';

/** A background process of an object: it runs on its own while the step is on screen. */
export interface Bg {
  kind: 'pulse' | 'spin' | 'flip';
  /** Model seconds per cycle (a lamp that flashes every 10 s has period 10). */
  period: number;
  /** Shown instead of the motion when reduced motion is on: «the light flashes every 10 seconds». */
  note: Bi;
}

/** A target a draggable object can be dropped on (scene coordinates). */
export interface DropTarget {
  id: string;
  x: number;
  y: number;
  /** Catch radius, 44 by default. */
  r?: number;
  label?: Bi | string;
}

export interface DragSpec {
  /** The control that does the same for keyboard and screen readers: `act:<action id>` or `knob:<knob id>`. */
  alt: string;
  targets: DropTarget[];
  /** Restrict the drag to one axis. */
  axis?: 'x' | 'y';
  /** Do not draw a ring for every target while dragging (a grid of targets is its own picture). */
  quiet?: boolean;
  /** The object stays in place while dragged, and the drag only picks a target (rotating a 3D view). */
  still?: boolean;
}

export interface Obj {
  /** Stable across frames: the engine matches frames by it. */
  key: string;
  /** A kind from the library (library.ts) or one a scene registered. */
  kind: string;
  /** Top-left corner in scene coordinates; with `at`, an offset from the anchor. */
  x?: number;
  y?: number;
  /** Sit on an anchor of another object instead: `rack-2/slot-1`. */
  at?: string;
  w?: number;
  h?: number;
  /** The state the kind draws (`on`, `off`, `down`, `broken`, `removed`…). */
  state?: string;
  /** A quantity 0…1 for vessels, hourglasses, tapes. */
  value?: number;
  label?: string;
  sub?: string;
  /** Kind-specific data. */
  props?: Record<string, unknown>;
  /** The card this object opens; also makes it focusable. */
  card?: string;
  /** Force a motion instead of the one the table picks. */
  motion?: MotionKind;
  /** Order inside a frame: each step of `seq` waits 320 ms, so causes come before effects. */
  seq?: number;
  bg?: Bg;
  drag?: DragSpec;
  /** A new object flies in from the place of this object (a photo from the camera). */
  from?: string;
  /** A removed object flies to this object before it disappears (an envelope to the API server). */
  to?: string;
  /** Extra classes on the object. */
  cls?: string;
}

/** An object with its position resolved. */
export interface Placed extends Obj {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The lean (tilt) the object inherits from its own state or from its parent. */
  lean?: { deg: number; pivot: Pt } | null;
}

export interface World {
  get(key: string): Placed | undefined;
  /** Where ropes attach to an object, in scene coordinates. */
  port(key: string, side?: 'top' | 'bottom' | 'left' | 'right' | 'center'): Pt | undefined;
}

export interface KindDef {
  /** Default width and height. */
  size: [number, number];
  /** Heavy things are carried (detach), not thrown (flight), and fall when removed. */
  heavy?: boolean;
  /** Moves along a straight track instead of an arc (a «today» line on a calendar). */
  glide?: boolean;
  /** Draws in local coordinates: 0…w, 0…h. */
  draw(o: Placed, world: World): (SVGElement | null | false)[];
  /** Named quantities 0…1; elements marked `data-level="<id>"` scale between frames. */
  levels?(o: Placed): Record<string, number>;
  /** Named places on the object (local coordinates) where other objects sit. */
  anchors?(o: Placed): Record<string, Pt>;
  /** A lean the state gives the object, with its pivot in local coordinates. */
  lean?(o: Placed): { deg: number; pivot: Pt } | null;
  /** The area the object covers, when it is not x, y, w, h (ropes). */
  bbox?(o: Placed, world: World): Box;
  /** Absolute geometry: the kind draws in scene coordinates and ignores x, y (ropes). */
  absolute?: boolean;
  /** The motion of a removal when it is not the default (cards are thrown out: `fall`). */
  remove?: MotionKind;
  /** A removed object is crossed out before it goes. */
  strikeOnRemove?: boolean;
  /** A number in `[data-count]` that counts up or down between frames. */
  count?(o: Placed): number | undefined;
}

/** One change between two frames, with the motions picked for it. */
export interface Change {
  key: string;
  prev?: Placed;
  next?: Placed;
  motions: MotionKind[];
}
