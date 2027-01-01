// Four-valued logic on 32-bit masks. A value is (v, d): where d = 1 the bit
// is 0 or 1 by v; where d = 0, v = 1 is X (unknown or conflict) and v = 0 is
// Z (no driver). All operations work on whole words, so a 32-bit bus costs
// the same as one wire.

import type { Bit4, Val } from './types';

export const maskOf = (w: number): number => (w >= 32 ? -1 : (1 << w) - 1);

export const ZERO: Val = { v: 0, d: -1 };
export const allX = (w: number): Val => ({ v: maskOf(w), d: 0 });
export const allZ = (): Val => ({ v: 0, d: 0 });
export const num = (n: number, w = 32): Val => ({ v: n & maskOf(w), d: maskOf(w) });

/** The bit `i` of a value. */
export function bitOf(x: Val, i: number): Bit4 {
  const m = 1 << i;
  if (x.d & m) return x.v & m ? 1 : 0;
  return x.v & m ? 'X' : 'Z';
}

/** Whether all `w` bits are defined. */
export const defined = (x: Val, w: number): boolean => ((x.d & maskOf(w)) === maskOf(w));

/** An unsigned number, or null when some bit is X or Z. */
export function toNumber(x: Val, w: number): number | null {
  return defined(x, w) ? (x.v & maskOf(w)) >>> 0 : null;
}

/** `0101`, with X and Z where the bits are undefined (high bit first). */
export function toBits(x: Val, w: number): string {
  let s = '';
  for (let i = w - 1; i >= 0; i--) s += String(bitOf(x, i));
  return s;
}

/** Parses `0`, `1`, `x`, `z`, a binary string `01xz`, or a number. */
export function parseVal(s: string | number, w: number): Val {
  if (typeof s === 'number') return num(s, w);
  const t = s.trim().toLowerCase();
  if (/^[01xz]+$/.test(t) && (t.length > 1 || /[xz]/.test(t) || w === 1)) {
    let v = 0;
    let d = 0;
    for (let i = 0; i < t.length; i++) {
      const c = t[t.length - 1 - i];
      if (c === '1') { v |= 1 << i; d |= 1 << i; } else if (c === '0') d |= 1 << i; else if (c === 'x') v |= 1 << i;
    }
    return { v: v & maskOf(w), d: d & maskOf(w) };
  }
  return num(Number(t), w);
}

/**
 * Resolution of several drivers of one net (a bus with tri-state drivers):
 * Z gives way to any value, equal values agree, 0 against 1 is X. Returns
 * the value and the mask of conflicting bits.
 */
export function resolve(vs: Int32Array, ds: Int32Array, slots: ArrayLike<number>): { v: number; d: number; conflict: number } {
  let any0 = 0;
  let any1 = 0;
  let anyX = 0;
  for (let k = 0; k < slots.length; k++) {
    const v = vs[slots[k]];
    const d = ds[slots[k]];
    any0 |= d & ~v;
    any1 |= d & v;
    anyX |= ~d & v;
  }
  const conflict = any0 & any1;
  const x = anyX | conflict;
  return { v: any1 | x, d: (any0 | any1) & ~x, conflict };
}

/** Gate input view: Z on an input reads as X. */
export const zToX = (v: number, d: number): number => v | ~d;
