// The arithmetic of module 7 as plain functions: words of a given width,
// two's complement, the flags of an addition, the shifter, the ALU operation
// code the lab and module 11 share, and the fields of an IEEE 754 single.
// The specs of the circuit editor (logic-specs.ts), the living models and the
// module test all compute from here, so a figure in a caption is the same
// figure the check compares with.

/** The mask of a word of `w` bits (1–32). */
export const mask = (w: number): number => (w >= 32 ? 0xffffffff : (1 << w) - 1) >>> 0;

/** A word of `w` bits read as a signed number in two's complement. */
export const signed = (x: number, w: number): number => {
  const m = mask(w);
  const v = (x & m) >>> 0;
  return v & (2 ** (w - 1)) ? v - 2 ** w : v;
};

/** The word of `w` bits that stores `n` (any integer) modulo 2^w. */
export const word = (n: number, w: number): number => (((n % 2 ** w) + 2 ** w) % 2 ** w) >>> 0;

/** Binary digits of `x` in `w` bits, the top bit first. */
export const bits = (x: number, w: number): string => ((x >>> 0) & mask(w)).toString(2).padStart(w, '0');

/** Hexadecimal digits of `x` in `w` bits, upper case, without the 0x prefix. */
export const hex = (x: number, w: number): string => ((x >>> 0) & mask(w)).toString(16).toUpperCase().padStart(Math.ceil(w / 4), '0');

export interface Flags {
  /** The result is zero. */
  z: number;
  /** The top bit of the result (the sign of a signed result). */
  n: number;
  /** A carry out of the top bit (for a subtraction: 1 when there was no borrow). */
  c: number;
  /** Signed overflow: the signed result does not fit in the word. */
  v: number;
}

/** a + b + cin in `w` bits, with the flags of the addition. */
export function addFlags(a: number, b: number, cin: number, w: number): { y: number; f: Flags } {
  const m = mask(w);
  const A = (a & m) >>> 0, B = (b & m) >>> 0;
  const t = A + B + (cin & 1);
  const y = (t & m) >>> 0;
  const top = 2 ** (w - 1);
  const sa = A & top ? 1 : 0, sb = B & top ? 1 : 0, sy = y & top ? 1 : 0;
  return { y, f: { z: y === 0 ? 1 : 0, n: sy, c: t > m ? 1 : 0, v: sa === sb && sy !== sa ? 1 : 0 } };
}

/** a − b in `w` bits as the adder does it, a + ¬b + 1, with its flags. */
export const subFlags = (a: number, b: number, w: number) => addFlags(a, ~b & mask(w), 1, w);

// ── the ALU operation code ──
//
// The four bits of `op` are bit 30 of a RISC-V instruction on top of its
// three bits funct3, so the processor of module 11 can pass them straight
// from the instruction word. Bit 3 matters only for 000 (add or sub) and 101
// (logical or arithmetic shift right); with the other funct3 it is ignored.

export interface AluOp {
  code: number;
  name: string;
  ru: string;
  en: string;
}

export const ALU_OPS: AluOp[] = [
  { code: 0b0000, name: 'add', ru: 'сложение a + b', en: 'addition a + b' },
  { code: 0b1000, name: 'sub', ru: 'вычитание a − b', en: 'subtraction a − b' },
  { code: 0b0001, name: 'sll', ru: 'сдвиг a влево на b[4:0] разрядов', en: 'shift a left by b[4:0] places' },
  { code: 0b0010, name: 'slt', ru: '1, если a < b как числа со знаком, иначе 0', en: '1 if a < b as signed numbers, otherwise 0' },
  { code: 0b0011, name: 'sltu', ru: '1, если a < b как числа без знака, иначе 0', en: '1 if a < b as unsigned numbers, otherwise 0' },
  { code: 0b0100, name: 'xor', ru: 'исключающее ИЛИ по разрядам', en: 'bitwise XOR' },
  { code: 0b0101, name: 'srl', ru: 'логический сдвиг a вправо на b[4:0], слева входят нули', en: 'logical shift a right by b[4:0], zeros come in from the left' },
  { code: 0b1101, name: 'sra', ru: 'арифметический сдвиг a вправо на b[4:0], слева входят копии знака', en: 'arithmetic shift a right by b[4:0], copies of the sign come in from the left' },
  { code: 0b0110, name: 'or', ru: 'ИЛИ по разрядам', en: 'bitwise OR' },
  { code: 0b0111, name: 'and', ru: 'И по разрядам', en: 'bitwise AND' },
];

export const opCode = (name: string): number => ALU_OPS.find((o) => o.name === name)!.code;

/** The 32-bit shifter: `right` 0 shifts left, 1 shifts right; `arith` fills a right shift with the sign bit. */
export function shift32(a: number, sh: number, right: number, arith: number): number {
  const k = sh & 31;
  if (!right) return (a << k) >>> 0;
  return arith ? (a >> k) >>> 0 : a >>> k;
}

/** The ALU of width `w` (4 or 32) for every op code; shifts exist only at 32 bits. */
export function alu(a: number, b: number, op: number, w = 32): number {
  const m = mask(w);
  a = (a & m) >>> 0; b = (b & m) >>> 0;
  const f3 = op & 7;
  const hi = (op >> 3) & 1;
  switch (f3) {
    case 0: return hi ? subFlags(a, b, w).y : addFlags(a, b, 0, w).y;
    case 1: return w === 32 ? shift32(a, b, 0, 0) : (a << (b & (w - 1))) & m;
    case 2: return signed(a, w) < signed(b, w) ? 1 : 0;
    case 3: return a < b ? 1 : 0;
    case 4: return (a ^ b) >>> 0;
    case 5: return w === 32 ? shift32(a, b, 1, hi) : hi ? (signed(a, w) >> (b & (w - 1))) & m : a >>> (b & (w - 1));
    case 6: return (a | b) >>> 0;
    default: return (a & b) >>> 0;
  }
}

/** The flags of the 4-bit ALU of lesson 5: z and n from the result, c and v from the adder for add and sub only. */
export function alu4Flags(a: number, b: number, op: number): Flags {
  const y = alu(a, b, op, 4);
  const arith = (op & 7) === 0;
  const r = op === 0b1000 ? subFlags(a, b, 4) : addFlags(a, b, 0, 4);
  return { z: y === 0 ? 1 : 0, n: (y >> 3) & 1, c: arith ? r.f.c : 0, v: arith ? r.f.v : 0 };
}

/** The six operations of the 4-bit ALU of lesson 5. */
export const ALU4_OPS = ['add', 'sub', 'slt', 'xor', 'or', 'and'];

// ── IEEE 754 single precision ──

const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);

/** The 32 bits of the single nearest to `x` (round to nearest, ties to even). */
export function floatBits(x: number): number {
  f32[0] = x;
  return u32[0];
}

/** The value of 32 bits read as a single. */
export function bitsFloat(b: number): number {
  u32[0] = b >>> 0;
  return f32[0];
}

export interface FloatFields {
  sign: number;
  /** The stored exponent, 0–255. */
  exp: number;
  /** The 23 stored bits of the fraction. */
  frac: number;
  kind: 'zero' | 'subnormal' | 'normal' | 'inf' | 'nan';
}

export function fields(b: number): FloatFields {
  const sign = (b >>> 31) & 1;
  const exp = (b >>> 23) & 0xff;
  const frac = b & 0x7fffff;
  const kind = exp === 0 ? (frac ? 'subnormal' : 'zero') : exp === 255 ? (frac ? 'nan' : 'inf') : 'normal';
  return { sign, exp, frac, kind };
}

/** The sum of two singles as a single, the way the hardware computes it. */
export const addF32 = (a: number, b: number): number => Math.fround(Math.fround(a) + Math.fround(b));
