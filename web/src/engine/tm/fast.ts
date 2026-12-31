// The fast runner: a one-tape machine compiled to integer arrays and run in
// a tight loop over a growing byte tape, for "run to the halt" without
// animation, for checks and for the busy beaver (BB(5) makes 47,176,870
// steps). It halts and judges exactly as TM in core.ts does; tests compare
// the two on every machine of the library.

import { finalStates, type Outcome, type TMRule, type TMSpec } from './core';

export interface FastResult {
  steps: number;
  outcome: Outcome;
  state: string;
  head: number;
  /** The tape as a map, without blanks. */
  tape: Map<number, string>;
  /** Leftmost and rightmost cell the head visited or the input occupied. */
  bounds: [number, number];
  /** Non-blank cells at the end. */
  marks: number;
}

interface Compiled {
  syms: string[];
  states: string[];
  write: Int32Array;
  move: Int32Array;
  next: Int32Array;
  /** Outcome when no rule fits, per state and symbol index (encoded). */
  stop: Int32Array;
}

const OUTCOMES: Outcome[] = ['accept', 'reject', 'halt', 'stuck'];

function compile(spec: TMSpec, input: string): Compiled {
  if (spec.tapes !== 1) throw new Error('tm: the fast runner takes one tape');
  const syms = [spec.blank];
  const add = (s: string) => {
    if (!syms.includes(s)) syms.push(s);
  };
  [...input].forEach(add);
  for (const q of spec.states) for (const [k, r] of Object.entries(spec.table[q] ?? {})) {
    add(k);
    if (r.write[0] !== null) add(r.write[0]);
  }
  const states = spec.states;
  const S = syms.length;
  const n = states.length * S;
  const write = new Int32Array(n).fill(-1);
  const move = new Int32Array(n);
  const next = new Int32Array(n).fill(-1);
  const stop = new Int32Array(n);
  const finals = new Set(finalStates(spec));
  states.forEach((q, qi) => {
    syms.forEach((s, si) => {
      const i = qi * S + si;
      let r: TMRule | undefined = spec.table[q]?.[s];
      if (spec.mode === 'dfa' && si === 0) r = undefined;
      if (r) {
        write[i] = r.write[0] === null ? si : syms.indexOf(r.write[0]);
        move[i] = r.move[0];
        next[i] = states.indexOf(r.next);
      } else {
        let o: Outcome;
        if (spec.mode === 'dfa') o = si === 0 && spec.accept.includes(q) ? 'accept' : 'reject';
        else if (spec.accept.length) o = spec.accept.includes(q) ? 'accept' : 'reject';
        else o = finals.has(q) ? 'halt' : 'stuck';
        stop[i] = OUTCOMES.indexOf(o);
      }
    });
  });
  return { syms, states, write, move, next, stop };
}

/**
 * Runs from the start (or from `from`, a configuration of the same machine)
 * until a halt or `limit` steps. `progress` is called every `every` steps
 * and may return false to cancel.
 */
export function runFast(spec: TMSpec, limit: number, opts: { input?: string; progress?: (steps: number) => boolean | void; every?: number } = {}): FastResult {
  const input = opts.input ?? spec.input;
  const c = compile(spec, input);
  const S = c.syms.length;
  let size = Math.max(1024, input.length * 4);
  let tape = new Uint8Array(size);
  let off = size >> 2;
  for (let i = 0; i < input.length; i++) tape[off + i] = c.syms.indexOf(input[i]);
  let head = off;
  let lo = off;
  let hi = off + Math.max(0, input.length - 1);
  let q = c.states.indexOf(spec.start);
  let steps = 0;
  let outcome: Outcome = 'limit';
  const every = opts.every ?? 1 << 22;
  const { write, move, next, stop } = c;
  outer: while (steps < limit) {
    const chunkEnd = Math.min(limit, steps + every);
    while (steps < chunkEnd) {
      const i = q * S + tape[head];
      const nq = next[i];
      if (nq < 0) {
        outcome = OUTCOMES[stop[i]];
        break outer;
      }
      tape[head] = write[i];
      head += move[i];
      q = nq;
      steps++;
      if (head < lo) {
        lo = head;
        if (head < 0) {
          const grown = new Uint8Array(size * 2);
          grown.set(tape, size);
          head += size;
          lo += size;
          hi += size;
          off += size;
          tape = grown;
          size *= 2;
        }
      } else if (head > hi) {
        hi = head;
        if (head >= size) {
          const grown = new Uint8Array(size * 2);
          grown.set(tape, 0);
          tape = grown;
          size *= 2;
        }
      }
    }
    if (opts.progress && opts.progress(steps) === false) break;
  }
  const map = new Map<number, string>();
  let marks = 0;
  for (let i = lo; i <= hi; i++) {
    if (tape[i] !== 0) {
      map.set(i - off, c.syms[tape[i]]);
      marks++;
    }
  }
  return { steps, outcome, state: c.states[q], head: head - off, tape: map, bounds: [lo - off, hi - off], marks };
}
