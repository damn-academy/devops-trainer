// The fields of the RV32I instruction formats (RISC-V Unprivileged ISA,
// chapter «RV32I Base Integer Instruction Set», base instruction formats and
// immediate encoding variants): which format an opcode belongs to, where its
// fields lie and how the immediate is gathered from its pieces. Shared by the
// model «Разбор инструкции» and the hand-encoding task; pure, no engine.

export interface BitField {
  name: string;
  /** The highest and the lowest bit of the field. */
  hi: number;
  lo: number;
  cls: string;
}

export type Fmt = 'R' | 'I' | 'S' | 'B' | 'U' | 'J' | '?';

/** The format an opcode belongs to (RISC-V Unprivileged, RV32I base opcode map). */
export function formatOf(w: number): Fmt {
  switch (w & 0x7f) {
    case 0x33: return 'R';
    case 0x13: case 0x03: case 0x67: case 0x73: case 0x0f: return 'I';
    case 0x23: return 'S';
    case 0x63: return 'B';
    case 0x37: case 0x17: return 'U';
    case 0x6f: return 'J';
    default: return '?';
  }
}

const F = (name: string, hi: number, lo: number, cls: string): BitField => ({ name, hi, lo, cls });
/** The fields of a format, from bit 31 down. */
export function fieldsOf(fm: Fmt): BitField[] {
  const op = F('opcode', 6, 0, 'op'), rd = F('rd', 11, 7, 'rd'), f3 = F('funct3', 14, 12, 'f3'), rs1 = F('rs1', 19, 15, 'rs1'), rs2 = F('rs2', 24, 20, 'rs2');
  switch (fm) {
    case 'R': return [F('funct7', 31, 25, 'f7'), rs2, rs1, f3, rd, op];
    case 'I': return [F('imm[11:0]', 31, 20, 'imm'), rs1, f3, rd, op];
    case 'S': return [F('imm[11:5]', 31, 25, 'imm'), rs2, rs1, f3, F('imm[4:0]', 11, 7, 'imm'), op];
    case 'B': return [F('imm[12|10:5]', 31, 25, 'imm'), rs2, rs1, f3, F('imm[4:1|11]', 11, 7, 'imm'), op];
    case 'U': return [F('imm[31:12]', 31, 12, 'imm'), rd, op];
    case 'J': return [F('imm[20|10:1|11|19:12]', 31, 12, 'imm'), rd, op];
    default: return [F('?', 31, 7, 'f7'), op];
  }
}

export const bits = (w: number, hi: number, lo: number) => (w >>> lo) & ((1 << (hi - lo + 1)) - 1 || -1);
const sx = (v: number, n: number) => (v << (32 - n)) >> (32 - n);

/** The immediate of a word, as the processor assembles it (RISC-V Unprivileged, immediate encoding variants). */
export function immOf(w: number, fm: Fmt): number {
  switch (fm) {
    case 'I': return w >> 20;
    case 'S': return sx((bits(w, 31, 25) << 5) | bits(w, 11, 7), 12);
    case 'B': return sx((bits(w, 31, 31) << 12) | (bits(w, 7, 7) << 11) | (bits(w, 30, 25) << 5) | (bits(w, 11, 8) << 1), 13);
    case 'U': return w & 0xfffff000;
    case 'J': return sx((bits(w, 31, 31) << 20) | (bits(w, 19, 12) << 12) | (bits(w, 20, 20) << 11) | (bits(w, 30, 21) << 1), 21);
    default: return 0;
  }
}


/** The three lines of the hand-encoding task (encode.ts): one instruction of each of the formats I, R and S. */
export const ENCODE_LINES = ['addi a0, zero, 7', 'add  a2, a0, a0', 'sw   a2, 0(sp)'];
