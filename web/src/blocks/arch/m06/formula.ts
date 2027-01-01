// Boolean formulas of module 6 and the bridge to the logic engine. A formula
// is written with the letters A–D, ¬ for NOT, · for AND and + for OR
// («¬(¬A + ¬B) + A·¬B»). The living models never compute a truth table
// themselves: a formula becomes a circuit of NOT, AND and OR gates, and the
// engine's event simulator (engine/logic) settles it for every row. The
// engine is loaded on first use (`lazyEngineScene`), so the course chunk
// does not carry it until a model of this module opens.

import type { Bi } from '../../../core/i18n';
import type { ExplainerReg, Mounted } from '../../../core/types';
import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { EventSim as EventSimT } from '../../../engine/logic/event';
import type { flatten as flattenT } from '../../../engine/logic/flatten';
import type { CircuitFile, Part } from '../../../engine/logic/types';
import { mountScene, type Scene } from '../../deep/explainers/kit';

export type F =
  | { k: 'var'; n: string }
  | { k: 'const'; v: 0 | 1 }
  | { k: 'not'; a: F }
  | { k: 'and' | 'or'; xs: F[] };

// ── parsing and printing ──

/** Parses a formula; throws on a malformed one (the formulas are the course's own). */
export function parse(src: string): F {
  const s = src.replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i];
  function sum(): F {
    const xs = [prod()];
    while (peek() === '+') { i++; xs.push(prod()); }
    return xs.length === 1 ? xs[0] : { k: 'or', xs };
  }
  function prod(): F {
    const xs = [unary()];
    for (;;) {
      if (peek() === '·') { i++; xs.push(unary()); continue; }
      if (peek() !== undefined && /[A-Za-z01¬(]/.test(peek())) { xs.push(unary()); continue; }
      break;
    }
    return xs.length === 1 ? xs[0] : { k: 'and', xs };
  }
  function unary(): F {
    const c = peek();
    if (c === '¬') { i++; return { k: 'not', a: unary() }; }
    if (c === '(') { i++; const e = sum(); if (peek() !== ')') throw new Error(`formula ${src}: ) expected at ${i}`); i++; return e; }
    if (c === '0' || c === '1') { i++; return { k: 'const', v: c === '1' ? 1 : 0 }; }
    if (c !== undefined && /[A-Za-z]/.test(c)) {
      // A letter with the digits after it is one input (b0, d1); letters side by side are a product (AB).
      let n = c;
      i++;
      while (i < s.length && /[0-9]/.test(s[i])) n += s[i++];
      return { k: 'var', n };
    }
    throw new Error(`formula ${src}: unexpected ${c ?? 'end'} at ${i}`);
  }
  const f = sum();
  if (i !== s.length) throw new Error(`formula ${src}: trailing ${s.slice(i)}`);
  return f;
}

/** The formula as text, with brackets only where they are needed. */
export function show(f: F, parent: 'or' | 'and' | 'not' | 'top' = 'top'): string {
  switch (f.k) {
    case 'var': return f.n;
    case 'const': return String(f.v);
    case 'not': return `¬${show(f.a, 'not')}`;
    case 'and': { const t = f.xs.map((x) => show(x, 'and')).join('·'); return parent === 'not' ? `(${t})` : t; }
    case 'or': { const t = f.xs.map((x) => show(x, 'or')).join(' + '); return parent === 'and' || parent === 'not' ? `(${t})` : t; }
  }
}

/** The letters of a formula in alphabetical order. */
export function letters(f: F, out = new Set<string>()): string[] {
  if (f.k === 'var') out.add(f.n);
  else if (f.k === 'not') letters(f.a, out);
  else if (f.k === 'and' || f.k === 'or') f.xs.forEach((x) => letters(x, out));
  return [...out].sort();
}

/** Gates in the circuit of a formula (NOT, AND and OR; a letter or a constant is not a gate). */
export function gateCount(f: F): number {
  if (f.k === 'var' || f.k === 'const') return 0;
  if (f.k === 'not') return 1 + gateCount(f.a);
  return 1 + f.xs.reduce((s, x) => s + gateCount(x), 0);
}

// ── the circuit of a formula ──

/** A circuit of NOT, AND and OR gates with the formula's letters as inputs (in lower case) and the output y. */
export function toCircuit(f: F, inputs: string[], id = 'formula'): CircuitFile {
  const parts: Part[] = [];
  const wires: [string, string][] = [];
  let n = 0;
  const node = (x: F): string => {
    if (x.k === 'var') return x.n.toLowerCase();
    if (x.k === 'const') { const p = `k${n++}`; parts.push(part(p, 'const', { params: { value: x.v } })); return `${p}.y`; }
    const p = `g${n++}`;
    if (x.k === 'not') { parts.push(part(p, 'not')); wires.push([node(x.a), `${p}.a`]); return `${p}.y`; }
    const ins = x.xs.map(node);
    parts.push(part(p, x.k, { inputs: ins.length }));
    ins.forEach((src, j) => wires.push([src, `${p}.${'abcdefgh'[j]}`]));
    return `${p}.y`;
  };
  const out = node(f);
  // A formula that is a bare letter still needs a gate between the input and the output port.
  if (f.k === 'var') { parts.push(part('buf', 'buf')); wires.push([out, 'buf.a'], ['buf.y', 'y']); }
  else wires.push([out, 'y']);
  return circuit(id, chipDef(id, inputs.map((x) => x.toLowerCase()), ['y'], parts, wires));
}

// ── the engine ──

export interface LogicEngine {
  flatten: typeof flattenT;
  EventSim: typeof EventSimT;
}

/**
 * The truth table of a formula from the engine: row r sets the inputs to the
 * bits of r, the first letter being the top bit, and reads y after the
 * circuit settles.
 */
export function engineTable(eng: LogicEngine, f: F, inputs: string[]): number[] {
  const sim = new eng.EventSim(eng.flatten(toCircuit(f, inputs)));
  const k = inputs.length;
  const out: number[] = [];
  for (let r = 0; r < 1 << k; r++) {
    inputs.forEach((x, j) => sim.set(x.toLowerCase(), (r >> (k - 1 - j)) & 1));
    sim.settle();
    out.push(sim.get('y').v & 1);
  }
  return out;
}

/** Rows where two tables differ. */
export const differ = (a: number[], b: number[]): number[] => a.flatMap((x, r) => (x !== b[r] ? [r] : []));

/**
 * A scene whose run needs the logic engine, registered as an explainer: the
 * engine is imported when the model mounts, then the scene is built with it.
 */
export function lazyEngineScene(meta: { id: string; title: Bi; summary: Bi; concepts?: string[] }, make: (eng: LogicEngine) => Scene<any>): ExplainerReg {
  return {
    id: meta.id,
    title: meta.title,
    block: 'arch',
    summary: meta.summary,
    ...(meta.concepts ? { concepts: meta.concepts } : {}),
    mount(el, ctx): Mounted {
      let inner: Mounted | undefined;
      let gone = false;
      void Promise.all([import('../../../engine/logic/flatten'), import('../../../engine/logic/event')]).then(([fl, ev]) => {
        if (!gone) inner = mountScene(make({ flatten: fl.flatten, EventSim: ev.EventSim }), el, ctx);
      });
      return { dispose() { gone = true; inner?.dispose(); }, describe: () => inner?.describe?.() ?? '' };
    },
  };
}
