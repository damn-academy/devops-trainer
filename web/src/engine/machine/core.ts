// The core of the teaching machine: one configurable stored-program machine
// whose instruction set is data (a Profile). The core knows nothing about any
// particular machine: registers, register files, memory cells, instruction
// fields and the meaning of every instruction come from the profile, and the
// core compiles the meaning, written in a small register-transfer language,
// into closures once per profile. The intro course's toy computer (toycpu)
// and the Manchester Baby (ssem) are the first profiles; the architecture
// course adds its own (RISC-V in rvlab, the historical machines of retro)
// without touching this file. See README.md.

import type { Bi } from '../../core/i18n';

// ── The profile: a machine described as data ───────────────────────────────

export interface RegDef {
  name: string;
  bits: number;
  /** pc: the program counter; ir: the instruction register; acc: the accumulator; flag: a one-bit flag (Z, N, V, C by name). */
  role?: 'pc' | 'ir' | 'acc' | 'flag' | 'general';
  title?: Bi;
  doc?: Bi;
}

export interface RegFileDef {
  name: string;
  count: number;
  bits: number;
  /** Register 0 always reads 0 and ignores writes (RISC-V x0). */
  zero?: boolean;
  /** Names in assembly: prefix + index (x0…x31) and aliases (zero, ra, sp…). */
  prefix: string;
  aliases?: Record<string, number>;
  title?: Bi;
}

/** A bit range of the instruction word: bits hi..lo go to bit `at` of the field value (default 0). */
export type FieldPart = [hi: number, lo: number, at?: number];

export interface FieldDef {
  name: string;
  parts: FieldPart[];
  signed?: boolean;
  /** How the assembler reads and the disassembler prints the operand. */
  kind: 'addr' | 'imm' | 'reg';
  /** For kind 'reg': the register file. */
  file?: string;
  /** The value is relative to the instruction's own address (branches). */
  pcrel?: boolean;
  /** Low bits that are always zero and not stored (RISC-V branch offsets: 1). */
  scale?: number;
}

// The register-transfer language. Expressions evaluate to numbers; values
// are kept unsigned in their width and read signed with ['s', e, bits].
export type Expr =
  | number
  | ['reg', string]
  | ['rf', string, Expr]
  | ['f', string]
  | ['mem', Expr, number?, boolean?]
  | ['pc']
  | ['ia']
  | ['in']
  | ['s', Expr, number]
  | ['neg' | 'not' | 'bool', Expr]
  | ['add' | 'sub' | 'mul' | 'and' | 'or' | 'xor' | 'shl' | 'shr' | 'sra' | 'lt' | 'ltu' | 'eq' | 'ne' | 'ge' | 'geu', Expr, Expr];

export type LValue = ['reg', string] | ['rf', string, Expr] | ['mem', Expr, number?] | ['pc'];

export type Stmt =
  | ['set', LValue, Expr]
  /** An ALU operation that also sets the flags the profile has (Z, N, V, C) and records the adder for the view. */
  | ['alu', 'add' | 'sub', LValue, Expr, Expr]
  /** Sets Z and N from a value written to the accumulator (loads). */
  | ['zn', Expr]
  | ['if', Expr, Stmt[], Stmt[]?]
  | ['out', Expr]
  | ['halt'];

export interface InstrDef {
  mnem: string;
  match: number;
  mask: number;
  /** Operand template: field names and literal punctuation, e.g. 'a', 'rd, rs1, imm', 'rd, imm(rs1)', ''. */
  operands: string;
  exec: Stmt[];
  /** A full sentence about what the instruction did; placeholders {field}, {ia} (address), {r}, {a}, {b} (ALU), {v} (value written), {out}, {in}. */
  say: Bi;
  doc: Bi;
  /** Only in the engine's reference (beyond tasks), not in the summary card of the course. */
  advanced?: boolean;
}

export interface Profile {
  id: string;
  title: Bi;
  summary: Bi;
  /** Width of one memory cell in bits (8 for the toy computer and RISC-V bytes, 32 for the Baby's lines). */
  cellBits: number;
  cells: number;
  /** Width of an instruction word and how many cells it takes. */
  wordBits: number;
  instrCells: number;
  /** Byte order of multi-cell values. */
  endian?: 'little' | 'big';
  regs: RegDef[];
  files?: RegFileDef[];
  /** 'post': fetch at PC, then PC += step (most machines). 'pre': PC += step, then fetch (the Baby's CI). */
  fetch: 'pre' | 'post';
  /** How far PC moves per instruction (in cells). */
  pcStep: number;
  fields: FieldDef[];
  instrs: InstrDef[];
  /** How the bits of a cell are shown: msb first (usual) or lsb first (the Baby's tube). */
  bitOrder?: 'msb' | 'lsb';
  /** Directive for a data word in assembly ('.word' always works too). */
  dataDirective?: string;
  /** Numbers in cells are shown signed (two's complement). */
  signed?: boolean;
}

// ── State ──────────────────────────────────────────────────────────────────

export type HaltReason = 'halt' | 'limit' | 'illegal' | 'input' | 'running';

export interface Write {
  kind: 'reg' | 'rf' | 'mem';
  /** Register name, register-file name with index, or cell address. */
  name: string;
  index: number;
  old: number;
  value: number;
}

export interface AluEvent {
  op: 'add' | 'sub';
  a: number;
  b: number;
  r: number;
  bits: number;
  carry: number;
  overflow: boolean;
}

export interface TraceEntry {
  step: number;
  /** Address the instruction was fetched from. */
  addr: number;
  ir: number;
  mnem: string;
  text: string;
  fields: Record<string, number>;
  writes: Write[];
  /** Writes before this index belong to the fetch phase (PC and the instruction register). */
  fetchWrites: number;
  reads: { addr: number; value: number }[];
  alu?: AluEvent;
  out?: number;
  input?: number;
  halted?: HaltReason;
  /** A write landed on a cell that held an executed instruction (self-modifying code). */
  selfModify?: boolean;
}

export interface MachineState {
  profile: Profile;
  regs: Record<string, number>;
  files: Record<string, Uint32Array>;
  mem: Uint32Array;
  steps: number;
  halted: HaltReason;
  input: number[];
  inputPos: number;
  out: number[];
  /** Cells ever fetched as instructions. */
  executed: Uint8Array;
  selfModified: boolean;
  /** Writes and reads of the current step, collected when tracing. */
  tr: TraceEntry | null;
}

export const mask = (bits: number): number => (bits >= 32 ? 0xffffffff : (1 << bits) - 1);
export const wrap = (v: number, bits: number): number => (bits >= 32 ? v >>> 0 : v & ((1 << bits) - 1));
export const signed = (v: number, bits: number): number => {
  const w = wrap(v, bits);
  if (bits >= 32) return w | 0;
  return w & (1 << (bits - 1)) ? w - (1 << bits) : w;
};

// ── Fields ─────────────────────────────────────────────────────────────────

export function fieldWidth(f: FieldDef): number {
  return Math.max(...f.parts.map(([hi, lo, at = 0]) => at + hi - lo + 1));
}

export function fieldGet(f: FieldDef, word: number): number {
  let v = 0;
  for (const [hi, lo, at = 0] of f.parts) {
    const n = hi - lo + 1;
    const bits = n >= 32 ? word >>> 0 : (word >>> lo) & ((1 << n) - 1);
    v = (v | (bits << at)) >>> 0;
  }
  if (f.signed) v = signed(v, fieldWidth(f));
  return v * 2 ** (f.scale ?? 0);
}

/** Places a field value into an instruction word; returns null when it does not fit. */
export function fieldPut(f: FieldDef, word: number, value: number): number | null {
  const scale = 2 ** (f.scale ?? 0);
  if (value % scale !== 0) return null;
  const v = value / scale;
  const width = fieldWidth(f);
  if (f.signed) {
    if (v < -(2 ** (width - 1)) || v >= 2 ** (width - 1)) return null;
  } else if (v < 0 || v >= 2 ** width) return null;
  const u = wrap(v, width);
  for (const [hi, lo, at = 0] of f.parts) {
    const n = hi - lo + 1;
    const bits = (u >>> at) & mask(n);
    word = ((word & ~(mask(n) << lo)) | (bits << lo)) >>> 0;
  }
  return word >>> 0;
}

/** The field names an operand template mentions. */
export function operandFields(tpl: string): string[] {
  return tpl.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
}

// ── Compiling the register-transfer language ───────────────────────────────

type Ev = (s: MachineState, f: Record<string, number>, ia: number) => number;
type Ex = (s: MachineState, f: Record<string, number>, ia: number) => void;

export class ProfileError extends Error {}

export interface Compiled {
  profile: Profile;
  pc: string;
  ir?: string;
  acc?: string;
  regBits: Record<string, number>;
  instrs: { def: InstrDef; run: Ex }[];
  fields: Record<string, FieldDef>;
  decodeCache: Map<number, number>;
}

const cache = new WeakMap<Profile, Compiled>();

export function compile(p: Profile): Compiled {
  const hit = cache.get(p);
  if (hit) return hit;
  const regBits: Record<string, number> = {};
  for (const r of p.regs) regBits[r.name] = r.bits;
  const files: Record<string, RegFileDef> = {};
  for (const f of p.files ?? []) files[f.name] = f;
  const fields: Record<string, FieldDef> = {};
  for (const f of p.fields) fields[f.name] = f;
  const pc = p.regs.find((r) => r.role === 'pc')?.name;
  if (!pc) throw new ProfileError(`${p.id}: no register with role pc`);
  const ir = p.regs.find((r) => r.role === 'ir')?.name;
  const acc = p.regs.find((r) => r.role === 'acc')?.name;
  const flag = (n: string) => (p.regs.some((r) => r.name === n && r.role === 'flag') ? n : null);
  const Z = flag('Z');
  const N = flag('N');
  const V = flag('V');
  const C = flag('C');
  const endian = p.endian ?? 'little';
  const norm = (a: number) => ((a % p.cells) + p.cells) % p.cells;

  const readMem = (s: MachineState, addr: number, n: number, sgn: boolean): number => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const a = norm(addr + i);
      const cell = s.mem[a];
      const k = endian === 'little' ? i : n - 1 - i;
      v += cell * 2 ** (k * p.cellBits);
      if (s.tr) s.tr.reads.push({ addr: a, value: cell });
    }
    const bits = n * p.cellBits;
    return sgn ? signed(v, bits) : wrap(v, bits);
  };
  const writeMem = (s: MachineState, addr: number, n: number, value: number): void => {
    const u = wrap(value, Math.min(32, n * p.cellBits));
    for (let i = 0; i < n; i++) {
      const a = norm(addr + i);
      const k = endian === 'little' ? i : n - 1 - i;
      const cell = Math.floor(u / 2 ** (k * p.cellBits)) % 2 ** p.cellBits;
      const old = s.mem[a];
      s.mem[a] = cell;
      if (s.executed[a] && old !== cell) s.selfModified = true;
      if (s.tr) {
        s.tr.writes.push({ kind: 'mem', name: String(a), index: a, old, value: cell });
        if (s.executed[a] && old !== cell) s.tr.selfModify = true;
      }
    }
  };
  const setReg = (s: MachineState, name: string, v: number): void => {
    const nv = wrap(v, regBits[name]);
    const old = s.regs[name];
    s.regs[name] = nv;
    if (s.tr && old !== nv) s.tr.writes.push({ kind: 'reg', name, index: -1, old, value: nv });
  };

  const ex = (e: Expr): Ev => {
    if (typeof e === 'number') return () => e;
    switch (e[0]) {
      case 'reg': {
        const n = e[1];
        if (!(n in regBits)) throw new ProfileError(`${p.id}: unknown register ${n}`);
        return (s) => s.regs[n];
      }
      case 'rf': {
        const file = files[e[1]];
        if (!file) throw new ProfileError(`${p.id}: unknown register file ${e[1]}`);
        const idx = ex(e[2]);
        return (s, f, ia) => {
          const i = idx(s, f, ia) % file.count;
          return file.zero && i === 0 ? 0 : s.files[file.name][i];
        };
      }
      case 'f': {
        if (!fields[e[1]]) throw new ProfileError(`${p.id}: unknown field ${e[1]}`);
        const n = e[1];
        return (_s, f) => f[n];
      }
      case 'mem': {
        const a = ex(e[1]);
        const n = e[2] ?? 1;
        const sg = !!e[3];
        return (s, f, ia) => readMem(s, a(s, f, ia), n, sg);
      }
      case 'pc':
        return (s) => s.regs[pc];
      case 'ia':
        return (_s, _f, ia) => ia;
      case 'in':
        return (s) => {
          if (s.inputPos >= s.input.length) {
            s.halted = 'input';
            return 0;
          }
          const v = s.input[s.inputPos++];
          if (s.tr) s.tr.input = v;
          return v;
        };
      case 's': {
        const a = ex(e[1]);
        const bits = e[2];
        return (s, f, ia) => signed(a(s, f, ia), bits);
      }
      case 'neg': {
        const a = ex(e[1]);
        return (s, f, ia) => -a(s, f, ia);
      }
      case 'not': {
        const a = ex(e[1]);
        return (s, f, ia) => ~a(s, f, ia) >>> 0;
      }
      case 'bool': {
        const a = ex(e[1]);
        return (s, f, ia) => (a(s, f, ia) ? 1 : 0);
      }
      default: {
        const a = ex(e[1]);
        const b = ex(e[2]);
        switch (e[0]) {
          case 'add': return (s, f, ia) => a(s, f, ia) + b(s, f, ia);
          case 'sub': return (s, f, ia) => a(s, f, ia) - b(s, f, ia);
          case 'mul': return (s, f, ia) => Math.imul(a(s, f, ia), b(s, f, ia));
          case 'and': return (s, f, ia) => (a(s, f, ia) & b(s, f, ia)) >>> 0;
          case 'or': return (s, f, ia) => (a(s, f, ia) | b(s, f, ia)) >>> 0;
          case 'xor': return (s, f, ia) => (a(s, f, ia) ^ b(s, f, ia)) >>> 0;
          case 'shl': return (s, f, ia) => (a(s, f, ia) << (b(s, f, ia) & 31)) >>> 0;
          case 'shr': return (s, f, ia) => a(s, f, ia) >>> (b(s, f, ia) & 31);
          case 'sra': return (s, f, ia) => (a(s, f, ia) | 0) >> (b(s, f, ia) & 31);
          case 'lt': return (s, f, ia) => (a(s, f, ia) < b(s, f, ia) ? 1 : 0);
          case 'ltu': return (s, f, ia) => (a(s, f, ia) >>> 0 < b(s, f, ia) >>> 0 ? 1 : 0);
          case 'ge': return (s, f, ia) => (a(s, f, ia) >= b(s, f, ia) ? 1 : 0);
          case 'geu': return (s, f, ia) => (a(s, f, ia) >>> 0 >= b(s, f, ia) >>> 0 ? 1 : 0);
          case 'eq': return (s, f, ia) => (a(s, f, ia) === b(s, f, ia) ? 1 : 0);
          case 'ne': return (s, f, ia) => (a(s, f, ia) !== b(s, f, ia) ? 1 : 0);
        }
        throw new ProfileError(`${p.id}: unknown operation ${String((e as unknown[])[0])}`);
      }
    }
  };

  const lvBits = (lv: LValue): number => {
    switch (lv[0]) {
      case 'reg': return regBits[lv[1]];
      case 'rf': return files[lv[1]].bits;
      case 'mem': return (lv[2] ?? 1) * p.cellBits;
      case 'pc': return regBits[pc];
    }
  };

  const assign = (lv: LValue): ((s: MachineState, f: Record<string, number>, ia: number, v: number) => void) => {
    switch (lv[0]) {
      case 'reg': {
        const n = lv[1];
        if (!(n in regBits)) throw new ProfileError(`${p.id}: unknown register ${n}`);
        return (s, _f, _ia, v) => setReg(s, n, v);
      }
      case 'pc':
        return (s, _f, _ia, v) => setReg(s, pc, v);
      case 'rf': {
        const file = files[lv[1]];
        if (!file) throw new ProfileError(`${p.id}: unknown register file ${lv[1]}`);
        const idx = ex(lv[2]);
        return (s, f, ia, v) => {
          const i = idx(s, f, ia) % file.count;
          if (file.zero && i === 0) return;
          const arr = s.files[file.name];
          const old = arr[i];
          arr[i] = wrap(v, file.bits);
          if (s.tr && old !== arr[i]) s.tr.writes.push({ kind: 'rf', name: file.name, index: i, old, value: arr[i] });
        };
      }
      case 'mem': {
        const a = ex(lv[1]);
        const n = lv[2] ?? 1;
        return (s, f, ia, v) => writeMem(s, a(s, f, ia), n, v);
      }
    }
  };

  const setZN = (s: MachineState, v: number, bits: number) => {
    if (Z) setReg(s, Z, wrap(v, bits) === 0 ? 1 : 0);
    if (N) setReg(s, N, (wrap(v, bits) >>> (bits - 1)) & 1);
  };

  const st = (x: Stmt): Ex => {
    switch (x[0]) {
      case 'set': {
        const put = assign(x[1]);
        const v = ex(x[2]);
        return (s, f, ia) => put(s, f, ia, v(s, f, ia));
      }
      case 'zn': {
        const v = ex(x[1]);
        const bits = acc ? regBits[acc] : p.wordBits;
        return (s, f, ia) => setZN(s, v(s, f, ia), bits);
      }
      case 'alu': {
        const op = x[1];
        const put = assign(x[2]);
        const bits = lvBits(x[2]);
        const a = ex(x[3]);
        const b = ex(x[4]);
        return (s, f, ia) => {
          const av = wrap(a(s, f, ia), bits);
          const bv = wrap(b(s, f, ia), bits);
          // Subtraction is addition of the inverted operand with carry-in 1, as in the adder chain.
          const b2 = op === 'sub' ? wrap(~bv, bits) : bv;
          const full = av + b2 + (op === 'sub' ? 1 : 0);
          const r = wrap(full, bits);
          const carry = full >= 2 ** bits ? 1 : 0;
          const exact = op === 'add' ? signed(av, bits) + signed(bv, bits) : signed(av, bits) - signed(bv, bits);
          const overflow = exact !== signed(r, bits);
          put(s, f, ia, r);
          setZN(s, r, bits);
          if (V) setReg(s, V, overflow ? 1 : 0);
          if (C) setReg(s, C, carry);
          if (s.tr) s.tr.alu = { op, a: av, b: bv, r, bits, carry, overflow };
        };
      }
      case 'if': {
        const c = ex(x[1]);
        const th = block(x[2]);
        const el = x[3] ? block(x[3]) : null;
        return (s, f, ia) => {
          if (c(s, f, ia)) th(s, f, ia);
          else if (el) el(s, f, ia);
        };
      }
      case 'out': {
        const v = ex(x[1]);
        const bits = acc ? regBits[acc] : p.wordBits;
        return (s, f, ia) => {
          const n = wrap(v(s, f, ia), bits);
          s.out.push(n);
          if (s.tr) s.tr.out = n;
        };
      }
      case 'halt':
        return (s) => {
          s.halted = 'halt';
        };
    }
  };
  function block(xs: Stmt[]): Ex {
    const fs = xs.map(st);
    return (s, f, ia) => {
      for (const g of fs) {
        g(s, f, ia);
        if (s.halted === 'input') return;
      }
    };
  }

  for (const i of p.instrs) {
    if (((i.match & ~i.mask) >>> 0) !== 0) throw new ProfileError(`${p.id}: ${i.mnem} match has bits outside its mask`);
    for (const tok of operandFields(i.operands)) if (!fields[tok]) throw new ProfileError(`${p.id}: ${i.mnem} names unknown field ${tok}`);
  }
  const c: Compiled = {
    profile: p,
    pc,
    ir,
    acc,
    regBits,
    instrs: p.instrs.map((def) => ({ def, run: block(def.exec) })),
    fields,
    decodeCache: new Map(),
  };
  cache.set(p, c);
  return c;
}

/** The index of the instruction an instruction word decodes to, or -1. */
export function decode(c: Compiled, word: number): number {
  const hit = c.decodeCache.get(word);
  if (hit !== undefined) return hit;
  let found = -1;
  for (let i = 0; i < c.instrs.length; i++) {
    const d = c.instrs[i].def;
    if (((word & d.mask) >>> 0) === d.match >>> 0) {
      found = i;
      break;
    }
  }
  if (c.decodeCache.size < 4096) c.decodeCache.set(word, found);
  return found;
}

export function fieldsOf(c: Compiled, idx: number, word: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (idx < 0) return out;
  for (const name of operandFields(c.instrs[idx].def.operands)) out[name] = fieldGet(c.fields[name], word);
  return out;
}

// ── Running ────────────────────────────────────────────────────────────────

export function createState(p: Profile, memory: ArrayLike<number> = [], input: number[] = []): MachineState {
  compile(p);
  const regs: Record<string, number> = {};
  for (const r of p.regs) regs[r.name] = 0;
  const files: Record<string, Uint32Array> = {};
  for (const f of p.files ?? []) files[f.name] = new Uint32Array(f.count);
  const mem = new Uint32Array(p.cells);
  for (let i = 0; i < Math.min(memory.length, p.cells); i++) mem[i] = wrap(memory[i], p.cellBits);
  return { profile: p, regs, files, mem, steps: 0, halted: 'running', input: [...input], inputPos: 0, out: [], executed: new Uint8Array(p.cells), selfModified: false, tr: null };
}

export function cloneState(s: MachineState): MachineState {
  const files: Record<string, Uint32Array> = {};
  for (const [k, v] of Object.entries(s.files)) files[k] = v.slice();
  return { ...s, regs: { ...s.regs }, files, mem: s.mem.slice(), input: [...s.input], out: [...s.out], executed: s.executed.slice(), tr: null };
}

function readWord(s: MachineState, addr: number): number {
  const p = s.profile;
  let v = 0;
  for (let i = 0; i < p.instrCells; i++) {
    const a = (addr + i) % p.cells;
    const k = (p.endian ?? 'little') === 'little' ? i : p.instrCells - 1 - i;
    v += s.mem[a] * 2 ** (k * p.cellBits);
    s.executed[a] = 1;
  }
  return wrap(v, p.wordBits);
}

/**
 * Executes one instruction: fetch, decode, execute. With `trace` the step
 * returns a TraceEntry with every write (old and new value), the reads, the
 * ALU operation and the output: enough to undo the step and to draw its
 * phases.
 */
export function step(s: MachineState, trace = true): TraceEntry | null {
  if (s.halted !== 'running') return null;
  const c = compile(s.profile);
  const p = s.profile;
  const tr: TraceEntry | null = trace ? { step: s.steps, addr: 0, ir: 0, mnem: '', text: '', fields: {}, writes: [], fetchWrites: 0, reads: [] } : null;
  s.tr = tr;
  const pcBits = c.regBits[c.pc];
  const setPc = (v: number) => {
    const old = s.regs[c.pc];
    s.regs[c.pc] = wrap(v, pcBits);
    if (tr && old !== s.regs[c.pc]) tr.writes.push({ kind: 'reg', name: c.pc, index: -1, old, value: s.regs[c.pc] });
  };
  if (p.fetch === 'pre') setPc(s.regs[c.pc] + p.pcStep);
  const addr = s.regs[c.pc] % p.cells;
  const word = readWord(s, addr);
  if (c.ir) {
    const old = s.regs[c.ir];
    s.regs[c.ir] = wrap(word, c.regBits[c.ir]);
    if (tr && old !== s.regs[c.ir]) tr.writes.push({ kind: 'reg', name: c.ir, index: -1, old, value: s.regs[c.ir] });
  }
  if (p.fetch === 'post') setPc(s.regs[c.pc] + p.pcStep);
  if (tr) tr.fetchWrites = tr.writes.length;
  const idx = decode(c, word);
  s.steps++;
  if (tr) {
    tr.addr = addr;
    tr.ir = word;
  }
  if (idx < 0) {
    s.halted = 'illegal';
    if (tr) {
      tr.halted = 'illegal';
      tr.mnem = '?';
      tr.text = '?';
    }
    s.tr = null;
    return tr;
  }
  const f = fieldsOf(c, idx, word);
  c.instrs[idx].run(s, f, addr);
  if (tr) {
    tr.mnem = c.instrs[idx].def.mnem;
    tr.text = disasmWith(c, idx, word, addr);
    tr.fields = f;
    if (s.halted !== 'running') tr.halted = s.halted;
  }
  s.tr = null;
  return tr;
}

/** Undoes a traced step: every write goes back to its old value. */
export function undo(s: MachineState, e: TraceEntry): void {
  for (let i = e.writes.length - 1; i >= 0; i--) {
    const w = e.writes[i];
    if (w.kind === 'mem') s.mem[w.index] = w.old;
    else if (w.kind === 'reg') s.regs[w.name] = w.old;
    else s.files[w.name][w.index] = w.old;
  }
  if (e.out !== undefined) s.out.pop();
  if (e.input !== undefined) s.inputPos--;
  s.steps--;
  s.halted = 'running';
}

export interface RunResult {
  steps: number;
  halted: HaltReason;
}

/** Runs without tracing until the machine halts or the step limit is reached. */
export function run(s: MachineState, limit: number): RunResult {
  while (s.halted === 'running' && s.steps < limit) step(s, false);
  if (s.halted === 'running') s.halted = 'limit';
  return { steps: s.steps, halted: s.halted };
}

// ── Disassembly ────────────────────────────────────────────────────────────

export function regName(c: Compiled, file: string, i: number): string {
  const f = (c.profile.files ?? []).find((x) => x.name === file);
  return f ? `${f.prefix}${i}` : String(i);
}

function disasmWith(c: Compiled, idx: number, word: number, addr: number): string {
  const d = c.instrs[idx].def;
  const ops = d.operands.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (name) => {
    const f = c.fields[name];
    const v = fieldGet(f, word);
    if (f.kind === 'reg') return regName(c, f.file ?? '', v);
    if (f.pcrel) return String(addr + v);
    return String(v);
  });
  return ops ? `${d.mnem} ${ops}` : d.mnem;
}

/** The assembly text of an instruction word, or null when it is not an instruction. */
export function disasm(p: Profile, word: number, addr = 0): string | null {
  const c = compile(p);
  const idx = decode(c, word);
  return idx < 0 ? null : disasmWith(c, idx, word, addr);
}

export function instrOf(p: Profile, word: number): InstrDef | null {
  const c = compile(p);
  const idx = decode(c, word);
  return idx < 0 ? null : c.instrs[idx].def;
}
