// The model clock. A step of a scene covers some model time («40 seconds have
// passed»); the clock plays that span in a few screen seconds and scales the
// background processes by the same rate, so a lamp that flashes every 10
// model seconds flashes four times while 40 model seconds go by. The learner
// can stop time and run it faster. `now` is injected so tests drive it.

/** Model seconds per screen second when a step covers no model time. */
export const IDLE_RATE = 4;
/** A step's span plays for at least this long, and at most… */
export const MIN_STEP_MS = 1200;
export const MAX_STEP_MS = 5000;
/** …at this many model seconds per screen second before the cap. */
export const BASE_RATE = 10;
/** A background cycle never runs faster than this on screen: it would flicker. */
export const MIN_CYCLE_MS = 550;
export const SPEEDS = [1, 2, 4] as const;

/** Screen ms a step with `dt` model seconds plays for. */
export function stepMs(dt: number): number {
  if (!(dt > 0)) return 0;
  return Math.round(Math.min(MAX_STEP_MS, Math.max(MIN_STEP_MS, (dt / BASE_RATE) * 1000)));
}

/** Model seconds per screen second for a step with `dt` model seconds. */
export function rateFor(dt: number, idle = IDLE_RATE): number {
  const ms = stepMs(dt);
  return ms ? Math.max(idle, dt / (ms / 1000)) : idle;
}

/** Screen ms of one cycle of a background process with `period` model seconds. */
export function cycleMs(period: number, rate: number): number {
  return Math.max(MIN_CYCLE_MS, Math.round((period / rate) * 1000));
}

/** Model time `elapsed` screen ms into a span from → to that plays for `ms`. */
export function modelAt(from: number, to: number, elapsed: number, ms: number): number {
  if (ms <= 0 || elapsed >= ms) return to;
  return from + ((to - from) * Math.max(0, elapsed)) / ms;
}

export class ModelClock {
  from = 0;
  to = 0;
  span = 0;
  rate = IDLE_RATE;
  speed: number = 1;
  paused = false;
  private elapsed = 0;
  private mark: number;
  private listeners = new Set<() => void>();

  constructor(private now: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), private idle = IDLE_RATE) {
    this.mark = now();
  }

  /** Start a step: model time runs from `from` to `to`. Going back or jumping shows `to` at once. */
  start(from: number, to: number, play = true): void {
    this.from = play ? from : to;
    this.to = to;
    const dt = to - this.from;
    this.span = play ? stepMs(dt) : 0;
    this.rate = rateFor(play ? dt : 0, this.idle);
    this.elapsed = 0;
    this.mark = this.now();
  }

  private sync(): void {
    const n = this.now();
    if (!this.paused) this.elapsed += (n - this.mark) * this.speed;
    this.mark = n;
  }

  /** The model time on the readout now. */
  time(): number {
    this.sync();
    return modelAt(this.from, this.to, this.elapsed, this.span);
  }

  /** Screen ms left in the span at speed 1. */
  left(): number {
    this.sync();
    return Math.max(0, this.span - this.elapsed);
  }

  done(): boolean {
    return this.left() === 0;
  }

  pause(on: boolean): void {
    this.sync();
    this.paused = on;
    this.emit();
  }

  setSpeed(s: number): void {
    this.sync();
    this.speed = s;
    this.emit();
  }

  /** The next speed in SPEEDS (×1 → ×2 → ×4 → ×1). */
  faster(): number {
    const i = SPEEDS.indexOf(this.speed as (typeof SPEEDS)[number]);
    this.setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
    return this.speed;
  }

  on(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }
}
