// Two 32-bit adders written as circuits of plain gates, for the model «Волна
// переноса» and the module test: the ripple-carry adder of 32 full adders,
// and a carry-lookahead adder in three levels (bits, groups of 4, two
// supergroups of 16), where every carry is a sum of products of the
// generate (g = a·b) and propagate (p = a ⊕ b) signals. Every gate has the
// engine's standard delay of one unit, so the event simulator shows how long
// each adder takes. Only the small builder of the engine is imported.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { ChipDef, CircuitFile, Part } from '../../../engine/logic/types';

/** The full adder of five gates: two XOR for the sum, two AND and an OR for the carry. */
export const FA_GATES: ChipDef = chipDef(
  'fa-gates', ['a', 'b', 'cin'], ['s', 'cout'],
  [part('x1', 'xor'), part('x2', 'xor'), part('a1', 'and'), part('a2', 'and'), part('o1', 'or')],
  'a x1.a; b x1.b; x1.y x2.a; cin x2.b; x2.y s; a a1.a; b a1.b; x1.y a2.a; cin a2.b; a1.y o1.a; a2.y o1.b; o1.y cout',
);

const ones = (n: number) => Array.from({ length: n }, () => 1);

/** An n-bit ripple-carry adder of `fa-gates` chips. */
export function rippleDef(n: number, id = `ripple${n}`): ChipDef {
  const parts: Part[] = [
    part('sa', 'split', { params: { parts: ones(n) } }), part('sb', 'split', { params: { parts: ones(n) } }),
    part('ms', 'merge', { params: { parts: ones(n) } }),
  ];
  const w: string[] = ['a sa.a', 'b sb.a', 'ms.y s', `f${n - 1}.cout cout`];
  for (let i = 0; i < n; i++) {
    parts.push(part(`f${i}`, 'chip:fa-gates'));
    w.push(`sa.y${i} f${i}.a`, `sb.y${i} f${i}.b`, i ? `f${i - 1}.cout f${i}.cin` : `cin f${i}.cin`, `f${i}.s ms.a${i}`);
  }
  return chipDef(id, [`a:${n}`, `b:${n}`, 'cin'], [`s:${n}`, 'cout'], parts, w.join(';'));
}

export const ripple32 = (): CircuitFile => circuit('ripple32', rippleDef(32, 'ripple32'), FA_GATES);

/**
 * The 32-bit carry-lookahead adder. With g, p of every bit, a group of four
 * bits has G = g3 + p3·g2 + p3·p2·g1 + p3·p2·p1·g0 and P = p3·p2·p1·p0, a
 * supergroup of four groups the same over G and P. The carry into a bit is a
 * sum of products of at most five terms from the carry into its group; the
 * carry into a group from the carry into its supergroup; the carry into the
 * second supergroup from cin.
 */
export function cla32(): CircuitFile {
  const parts: Part[] = [
    part('sa', 'split', { params: { parts: ones(32) } }), part('sb', 'split', { params: { parts: ones(32) } }),
    part('ms', 'merge', { params: { parts: ones(32) } }),
  ];
  const w: string[] = ['a sa.a', 'b sb.a', 'ms.y s'];
  let k = 0;
  /** An AND of the given nets (or the net itself when it is alone); returns the output net. */
  const and = (xs: string[]): string => {
    if (xs.length === 1) return xs[0];
    const id = `n${k++}`;
    parts.push(part(id, 'and', { inputs: xs.length }));
    xs.forEach((x, i) => w.push(`${x} ${id}.${'abcdefgh'[i]}`));
    return `${id}.y`;
  };
  const or = (xs: string[]): string => {
    if (xs.length === 1) return xs[0];
    const id = `n${k++}`;
    parts.push(part(id, 'or', { inputs: xs.length }));
    xs.forEach((x, i) => w.push(`${x} ${id}.${'abcdefgh'[i]}`));
    return `${id}.y`;
  };
  /** c_out = G_{m-1} + P_{m-1}·G_{m-2} + … + P_{m-1}…P_0·c_in, for the first m of (G, P). */
  const carry = (G: string[], P: string[], cin: string, m: number): string => {
    const terms: string[] = [];
    for (let j = m - 1; j >= 0; j--) terms.push(and([...P.slice(j + 1, m), G[j]]));
    terms.push(and([...P.slice(0, m), cin]));
    return or(terms);
  };
  const g: string[] = [], p: string[] = [];
  for (let i = 0; i < 32; i++) {
    parts.push(part(`g${i}`, 'and'), part(`p${i}`, 'xor'));
    w.push(`sa.y${i} g${i}.a`, `sb.y${i} g${i}.b`, `sa.y${i} p${i}.a`, `sb.y${i} p${i}.b`);
    g.push(`g${i}.y`); p.push(`p${i}.y`);
  }
  // groups of four bits
  const GG: string[] = [], GP: string[] = [];
  for (let j = 0; j < 8; j++) {
    const gs = g.slice(4 * j, 4 * j + 4), ps = p.slice(4 * j, 4 * j + 4);
    GG.push(or([gs[3], and([ps[3], gs[2]]), and([ps[3], ps[2], gs[1]]), and([ps[3], ps[2], ps[1], gs[0]])]));
    GP.push(and(ps));
  }
  // supergroups of four groups
  const SG: string[] = [], SP: string[] = [];
  for (let q = 0; q < 2; q++) {
    const gs = GG.slice(4 * q, 4 * q + 4), ps = GP.slice(4 * q, 4 * q + 4);
    SG.push(or([gs[3], and([ps[3], gs[2]]), and([ps[3], ps[2], gs[1]]), and([ps[3], ps[2], ps[1], gs[0]])]));
    SP.push(and(ps));
  }
  const csg = ['cin', carry(SG, SP, 'cin', 1)];
  w.push(`${carry(SG, SP, 'cin', 2)} cout`);
  const cg: string[] = [];
  for (let q = 0; q < 2; q++) for (let j = 0; j < 4; j++) cg.push(j ? carry(GG.slice(4 * q, 4 * q + 4), GP.slice(4 * q, 4 * q + 4), csg[q], j) : csg[q]);
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 4; i++) {
      const b = 4 * j + i;
      const c = i ? carry(g.slice(4 * j, 4 * j + 4), p.slice(4 * j, 4 * j + 4), cg[j], i) : cg[j];
      parts.push(part(`s${b}`, 'xor'));
      w.push(`${p[b]} s${b}.a`, `${c} s${b}.b`, `s${b}.y ms.a${b}`);
    }
  }
  return circuit('cla32', chipDef('cla32', ['a:32', 'b:32', 'cin'], ['s:32', 'cout'], parts, w.join(';')));
}
