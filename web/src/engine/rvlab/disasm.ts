// The disassembler: one instruction word to text in the style of the GNU
// tools, with the register names of the calling convention and the common
// aliases (nop, li, mv, j, ret, beqz…), as a listing or a debugger shows it.

import { ABI, CSR_NAMES, OPS } from './isa';

const BY_BITS = new Map<string, string>();
for (const [name, op] of Object.entries(OPS)) BY_BITS.set(`${op.fmt}:${op.bits >>> 0}`, name);

const R = (n: number) => ABI[n];
const hex = (v: number) => (v < 0 ? '-0x' + (-v).toString(16) : '0x' + v.toString(16));
const csrName = (n: number) => CSR_NAMES[n] ?? hex(n);

/** Disassembles one word; `pc` turns branch offsets into addresses. Returns null for a word that is not an instruction. */
export function disasm(w: number, pc?: number): string | null {
  const op = w & 0x7f;
  const rd = (w >> 7) & 31;
  const f3 = (w >> 12) & 7;
  const rs1 = (w >> 15) & 31;
  const rs2 = (w >> 20) & 31;
  const f7 = w >>> 25;
  const immI = w >> 20;
  const tgt = (off: number) => (pc === undefined ? (off >= 0 ? '+' : '') + off : hex((pc + off) >>> 0));
  const find = (fmt: string, bits: number) => BY_BITS.get(`${fmt}:${bits >>> 0}`);
  switch (op) {
    case 0x37:
    case 0x17:
      return `${op === 0x37 ? 'lui' : 'auipc'} ${R(rd)}, ${hex(w >>> 12)}`;
    case 0x6f: {
      const off = ((w >> 31) << 20) | (w & 0xff000) | (((w >> 20) & 1) << 11) | (((w >> 21) & 0x3ff) << 1);
      if (rd === 0) return `j ${tgt(off)}`;
      return rd === 1 ? `jal ${tgt(off)}` : `jal ${R(rd)}, ${tgt(off)}`;
    }
    case 0x67:
      if (f3) return null;
      if (rd === 0 && rs1 === 1 && immI === 0) return 'ret';
      if (rd === 0 && immI === 0) return `jr ${R(rs1)}`;
      return `jalr ${R(rd)}, ${immI}(${R(rs1)})`;
    case 0x63: {
      const n = find('B', (f3 << 12) | 0x63);
      if (!n) return null;
      const off = ((w >> 31) << 12) | (((w >> 7) & 1) << 11) | (((w >> 25) & 0x3f) << 5) | (((w >> 8) & 0xf) << 1);
      if (rs2 === 0 && (n === 'beq' || n === 'bne')) return `${n}z ${R(rs1)}, ${tgt(off)}`;
      return `${n} ${R(rs1)}, ${R(rs2)}, ${tgt(off)}`;
    }
    case 0x03: {
      const n = find('L', (f3 << 12) | 0x03);
      return n ? `${n} ${R(rd)}, ${immI}(${R(rs1)})` : null;
    }
    case 0x23: {
      const n = find('S', (f3 << 12) | 0x23);
      const imm = (f7 << 25 >> 20) | rd;
      return n ? `${n} ${R(rs2)}, ${imm}(${R(rs1)})` : null;
    }
    case 0x13: {
      if (f3 === 1 || f3 === 5) {
        const n = find('SH', (f7 << 25) | (f3 << 12) | 0x13);
        return n ? `${n} ${R(rd)}, ${R(rs1)}, ${rs2}` : null;
      }
      const n = find('I', (f3 << 12) | 0x13)!;
      if (n === 'addi' && rd === 0 && rs1 === 0 && immI === 0) return 'nop';
      if (n === 'addi' && rs1 === 0) return `li ${R(rd)}, ${immI}`;
      if (n === 'addi' && immI === 0) return `mv ${R(rd)}, ${R(rs1)}`;
      if (n === 'xori' && immI === -1) return `not ${R(rd)}, ${R(rs1)}`;
      return `${n} ${R(rd)}, ${R(rs1)}, ${immI}`;
    }
    case 0x33: {
      const n = find('R', (f7 << 25) | (f3 << 12) | 0x33);
      if (!n) return null;
      if (n === 'sub' && rs1 === 0) return `neg ${R(rd)}, ${R(rs2)}`;
      return `${n} ${R(rd)}, ${R(rs1)}, ${R(rs2)}`;
    }
    case 0x0f:
      if (f3 === 1) return 'fence.i';
      if (f3 === 0) {
        const set = (v: number) => [...'iorw'].filter((_, k) => (v >> (3 - k)) & 1).join('') || '0';
        return ((w >> 20) & 0xff) === 0xff ? 'fence' : `fence ${set((w >> 24) & 15)}, ${set((w >> 20) & 15)}`;
      }
      return null;
    case 0x73: {
      if (f3 === 0) {
        if (f7 === 0x09 && rd === 0) return rs1 || rs2 ? `sfence.vma ${R(rs1)}, ${R(rs2)}` : 'sfence.vma';
        const n = find('SYS', w);
        return n ?? null;
      }
      if (f3 === 4) return null;
      const csr = csrName(w >>> 20);
      const imm = f3 & 4;
      const base = ['', 'csrrw', 'csrrs', 'csrrc'][f3 & 3] + (imm ? 'i' : '');
      const src = imm ? String(rs1) : R(rs1);
      if (f3 === 2 && rs1 === 0) return `csrr ${R(rd)}, ${csr}`;
      if (rd === 0) return `${['', 'csrw', 'csrs', 'csrc'][f3 & 3]}${imm ? 'i' : ''} ${csr}, ${src}`;
      return `${base} ${R(rd)}, ${csr}, ${src}`;
    }
    case 0x2f: {
      if (f3 !== 2) return null;
      const n = find(w >>> 27 === 2 ? 'LR' : w >>> 27 === 3 ? 'SC' : 'AMO', (w & 0xf8000000) | (2 << 12) | 0x2f);
      if (!n) return null;
      const ord = ['', '.rl', '.aq', '.aqrl'][(w >> 25) & 3];
      if (n === 'lr.w') return `${n}${ord} ${R(rd)}, (${R(rs1)})`;
      return `${n}${ord} ${R(rd)}, ${R(rs2)}, (${R(rs1)})`;
    }
  }
  return null;
}
