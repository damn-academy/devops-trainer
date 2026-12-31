// The Turing machine engine: deterministic finite automata, Turing machines
// with one or two tapes, a step history that goes back, and the text format
// of machines (format.ts). The tape is infinite in both directions: a map
// from position to symbol, where a missing cell holds the blank.
//
// A machine halts when no rule fits the current state and the symbols under
// its heads. How the halt is judged:
// - a finite automaton reads its input left to right and, at the end of the
//   input, accepts if its state is accepting; a symbol without a transition
//   rejects at once;
// - a Turing machine with accepting states accepts if it halts in one of
//   them and rejects otherwise;
// - a Turing machine without accepting states halts normally in a final
//   state (a state with no rules, like `done:`) and is stuck when it halts
//   in a state that has rules but none for what it reads.

export type Move = -1 | 0 | 1;

export interface TMRule {
  /** Symbol written on each tape, or null to keep what is there. */
  write: (string | null)[];
  move: Move[];
  next: string;
}

export interface TMSpec {
  name?: string;
  mode: 'tm' | 'dfa';
  tapes: number;
  blank: string;
  start: string;
  input: string;
  /** Accepting states; empty means "halt in a final state". */
  accept: string[];
  /** States in the order they appear in the table. */
  states: string[];
  /** table[state][key]: key is the read symbol, or symbols joined by '|' for two tapes. */
  table: Record<string, Record<string, TMRule>>;
}

export type Outcome = 'accept' | 'reject' | 'halt' | 'stuck' | 'limit';

export interface StepInfo {
  step: number;
  state: string;
  read: string[];
  /** Undefined when the machine halted on this step. */
  rule?: TMRule;
  key: string;
  outcome?: Outcome;
}

interface Undo {
  heads: number[];
  state: string;
  writes: [tape: number, pos: number, old: string | undefined][];
  bounds: [number, number][];
}

interface Checkpoint {
  steps: number;
  tapes: Map<number, string>[];
  heads: number[];
  state: string;
  bounds: [number, number][];
}

export const HISTORY = 10_000;
export const CHECKPOINT_EVERY = 1_000;
const MAX_CHECKPOINTS = 400;

export function finalStates(spec: TMSpec): string[] {
  return spec.states.filter((q) => Object.keys(spec.table[q] ?? {}).length === 0);
}

export function ruleCount(spec: TMSpec): number {
  return spec.states.reduce((n, q) => n + Object.keys(spec.table[q] ?? {}).length, 0);
}

export class TM {
  tapes: Map<number, string>[] = [];
  heads: number[] = [];
  state = '';
  steps = 0;
  outcome: Outcome | null = null;
  /** Leftmost and rightmost cell each head has visited or the input occupies. */
  bounds: [number, number][] = [];
  last: StepInfo | null = null;
  private log: Undo[] = [];
  private checkpoints: Checkpoint[] = [];

  constructor(
    public spec: TMSpec,
    input = spec.input,
  ) {
    this.reset(input);
  }

  reset(input = this.spec.input): void {
    this.tapes = Array.from({ length: this.spec.tapes }, () => new Map<number, string>());
    [...input].forEach((ch, i) => {
      if (ch !== this.spec.blank) this.tapes[0].set(i, ch);
    });
    this.heads = new Array(this.spec.tapes).fill(0);
    this.bounds = this.tapes.map((_, k) => [0, k === 0 ? Math.max(0, input.length - 1) : 0]);
    this.state = this.spec.start;
    this.steps = 0;
    this.outcome = null;
    this.last = null;
    this.log = [];
    this.checkpoints = [this.snapshot()];
  }

  read(k = 0, pos = this.heads[k]): string {
    return this.tapes[k].get(pos) ?? this.spec.blank;
  }

  key(): string {
    return this.heads.map((_, k) => this.read(k)).join('|');
  }

  ruleNow(): TMRule | undefined {
    return this.spec.table[this.state]?.[this.key()];
  }

  /** What the halt means if the machine halts in this state reading this key. */
  private judge(read: string[]): Outcome {
    const s = this.spec;
    if (s.mode === 'dfa') return read[0] === s.blank && s.accept.includes(this.state) ? 'accept' : 'reject';
    if (s.accept.length) return s.accept.includes(this.state) ? 'accept' : 'reject';
    return finalStates(s).includes(this.state) ? 'halt' : 'stuck';
  }

  step(): StepInfo | null {
    if (this.outcome) return null;
    const read = this.heads.map((_, k) => this.read(k));
    const key = read.join('|');
    let rule: TMRule | undefined = this.spec.table[this.state]?.[key];
    if (this.spec.mode === 'dfa' && read[0] === this.spec.blank) rule = undefined;
    const info: StepInfo = { step: this.steps, state: this.state, read, key };
    if (!rule) {
      this.outcome = this.judge(read);
      info.outcome = this.outcome;
      this.last = info;
      return info;
    }
    const u: Undo = { heads: [...this.heads], state: this.state, writes: [], bounds: this.bounds.map((b) => [b[0], b[1]]) };
    rule.write.forEach((w, k) => {
      if (w === null || w === read[k]) return;
      const pos = this.heads[k];
      u.writes.push([k, pos, this.tapes[k].get(pos)]);
      if (w === this.spec.blank) this.tapes[k].delete(pos);
      else this.tapes[k].set(pos, w);
    });
    rule.move.forEach((m, k) => {
      this.heads[k] += m;
      const b = this.bounds[k];
      if (this.heads[k] < b[0]) b[0] = this.heads[k];
      if (this.heads[k] > b[1]) b[1] = this.heads[k];
    });
    this.state = rule.next;
    this.steps++;
    this.log.push(u);
    if (this.log.length > HISTORY + CHECKPOINT_EVERY) this.log.splice(0, CHECKPOINT_EVERY);
    if (this.steps % CHECKPOINT_EVERY === 0) {
      this.checkpoints.push(this.snapshot());
      if (this.checkpoints.length > MAX_CHECKPOINTS) this.checkpoints.splice(1, 1);
    }
    info.rule = rule;
    this.last = info;
    return info;
  }

  run(limit: number): Outcome {
    while (!this.outcome && this.steps < limit) this.step();
    return this.outcome ?? 'limit';
  }

  /** Whether `back` can go one step back from here. */
  canBack(): boolean {
    return this.steps > 0 && (this.log.length > 0 || this.checkpoints.some((c) => c.steps < this.steps) || !!this.outcome);
  }

  back(): boolean {
    if (this.outcome) {
      // Undo the halt itself: the configuration did not change.
      this.outcome = null;
      this.last = null;
      return true;
    }
    if (this.steps === 0) return false;
    const u = this.log.pop();
    if (u) {
      for (let i = u.writes.length - 1; i >= 0; i--) {
        const [k, pos, old] = u.writes[i];
        if (old === undefined) this.tapes[k].delete(pos);
        else this.tapes[k].set(pos, old);
      }
      this.checkpoints = this.checkpoints.filter((c) => c.steps < this.steps);
      this.heads = u.heads;
      this.state = u.state;
      this.bounds = u.bounds;
      this.steps--;
      this.last = null;
      return true;
    }
    const target = this.steps - 1;
    const cp = [...this.checkpoints].reverse().find((c) => c.steps <= target);
    if (!cp) return false;
    this.restore(cp);
    while (this.steps < target && !this.outcome) this.step();
    return true;
  }

  /** Jumps to a configuration computed elsewhere (the fast runner); history before it is dropped. */
  load(cfg: { tape: Map<number, string>; head: number; state: string; steps: number; bounds: [number, number]; outcome: Outcome | null }): void {
    this.tapes = [new Map(cfg.tape)];
    this.heads = [cfg.head];
    this.state = cfg.state;
    this.steps = cfg.steps;
    this.bounds = [[cfg.bounds[0], cfg.bounds[1]]];
    this.outcome = cfg.outcome === 'limit' ? null : cfg.outcome;
    this.log = [];
    this.checkpoints = [this.snapshot()];
    this.last = null;
  }

  private snapshot(): Checkpoint {
    return { steps: this.steps, tapes: this.tapes.map((t) => new Map(t)), heads: [...this.heads], state: this.state, bounds: this.bounds.map((b) => [b[0], b[1]]) };
  }

  private restore(c: Checkpoint): void {
    this.tapes = c.tapes.map((t) => new Map(t));
    this.heads = [...c.heads];
    this.state = c.state;
    this.steps = c.steps;
    this.bounds = c.bounds.map((b) => [b[0], b[1]]);
    this.outcome = null;
    this.log = [];
    this.checkpoints = this.checkpoints.filter((x) => x.steps <= c.steps);
    this.last = null;
  }

  /** Cells the heads have visited, all tapes together. */
  cellsUsed(): number {
    return this.bounds.reduce((n, [a, b]) => n + b - a + 1, 0);
  }

  /** The contents of a tape without blank margins. */
  tapeString(k = 0): string {
    return tapeText(this.tapes[k], this.spec.blank);
  }

  /** The position of the first non-blank cell of a tape (the head position relative to it is head − origin). */
  origin(k = 0): number {
    const keys = [...this.tapes[k].keys()];
    return keys.length ? Math.min(...keys) : 0;
  }
}

export function tapeText(tape: Map<number, string>, blank: string): string {
  const keys = [...tape.keys()];
  if (!keys.length) return '';
  const lo = Math.min(...keys);
  const hi = Math.max(...keys);
  let s = '';
  for (let i = lo; i <= hi; i++) s += tape.get(i) ?? blank;
  return s;
}
