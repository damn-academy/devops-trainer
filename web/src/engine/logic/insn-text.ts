// The text of an RV32I instruction as the computer architecture course
// writes it (module 11): register numbers instead of the names of the
// calling convention, no aliases, offsets as numbers. The co-simulation
// report, the processor tab of the editor and the datapath model share it;
// it does not need the rvlab engine.

const sx = (v: number, bits: number) => (v << (32 - bits)) >> (32 - bits);

/**
 * The text of an instruction as the course writes it: register numbers (x5, not t0), no aliases, and the
 * offset of a branch or jump as a number (`beq x5, x0, 16`), so it reads like the fields of the instruction.
 */
export function courseDisasm(w: number): string | null {
  const op = w & 0x7f, rd = (w >>> 7) & 31, f3 = (w >>> 12) & 7, rs1 = (w >>> 15) & 31, rs2 = (w >>> 20) & 31, f7 = w >>> 25;
  const x = (n: number) => `x${n}`;
  const iImm = w >> 20;
  const sImm = ((w >> 25) << 5) | ((w >>> 7) & 31);
  const bImm = sx((((w >>> 31) & 1) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 63) << 5) | (((w >>> 8) & 15) << 1), 13);
  const jImm = sx((((w >>> 31) & 1) << 20) | (((w >>> 12) & 255) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 1023) << 1), 21);
  switch (op) {
    case 0x37: return `lui ${x(rd)}, 0x${(w >>> 12).toString(16)}`;
    case 0x17: return `auipc ${x(rd)}, 0x${(w >>> 12).toString(16)}`;
    case 0x6f: return `jal ${x(rd)}, ${jImm}`;
    case 0x67: return f3 === 0 ? `jalr ${x(rd)}, ${iImm}(${x(rs1)})` : null;
    case 0x63: { const n = ['beq', 'bne', '', '', 'blt', 'bge', 'bltu', 'bgeu'][f3]; return n ? `${n} ${x(rs1)}, ${x(rs2)}, ${bImm}` : null; }
    case 0x03: { const n = ['lb', 'lh', 'lw', '', 'lbu', 'lhu', '', ''][f3]; return n ? `${n} ${x(rd)}, ${iImm}(${x(rs1)})` : null; }
    case 0x23: { const n = ['sb', 'sh', 'sw', '', '', '', '', ''][f3]; return n ? `${n} ${x(rs2)}, ${sImm}(${x(rs1)})` : null; }
    case 0x13: {
      if (f3 === 1) return `slli ${x(rd)}, ${x(rs1)}, ${rs2}`;
      if (f3 === 5) return `${f7 & 0x20 ? 'srai' : 'srli'} ${x(rd)}, ${x(rs1)}, ${rs2}`;
      return `${['addi', '', 'slti', 'sltiu', 'xori', '', 'ori', 'andi'][f3]} ${x(rd)}, ${x(rs1)}, ${iImm}`;
    }
    case 0x33: {
      if (f7 !== 0 && f7 !== 0x20) return null;
      const n = f7 === 0x20 ? ['sub', '', '', '', '', 'sra', '', ''][f3] : ['add', 'sll', 'slt', 'sltu', 'xor', 'srl', 'or', 'and'][f3];
      return n ? `${n} ${x(rd)}, ${x(rs1)}, ${x(rs2)}` : null;
    }
    case 0x73: return w === 0x00100073 ? 'ebreak' : w === 0x00000073 ? 'ecall' : null;
    default: return null;
  }
}

