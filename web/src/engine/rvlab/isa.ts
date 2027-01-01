// Names shared by the assembler and the disassembler: registers, CSRs and the
// instruction table of RV32IMA with Zicsr and Zifencei.

export const ABI = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'];

export function regNumber(s: string): number {
  const t = s.toLowerCase();
  if (/^x([0-9]|[12][0-9]|3[01])$/.test(t)) return +t.slice(1);
  if (t === 'fp') return 8;
  return ABI.indexOf(t);
}

export const CSRS: Record<string, number> = {
  ustatus: 0x000,
  sstatus: 0x100,
  sie: 0x104,
  stvec: 0x105,
  scounteren: 0x106,
  senvcfg: 0x10a,
  sscratch: 0x140,
  sepc: 0x141,
  scause: 0x142,
  stval: 0x143,
  sip: 0x144,
  satp: 0x180,
  mstatus: 0x300,
  misa: 0x301,
  medeleg: 0x302,
  mideleg: 0x303,
  mie: 0x304,
  mtvec: 0x305,
  mcounteren: 0x306,
  menvcfg: 0x30a,
  mstatush: 0x310,
  menvcfgh: 0x31a,
  mcountinhibit: 0x320,
  mscratch: 0x340,
  mepc: 0x341,
  mcause: 0x342,
  mtval: 0x343,
  mip: 0x344,
  pmpcfg0: 0x3a0,
  pmpcfg1: 0x3a1,
  pmpcfg2: 0x3a2,
  pmpcfg3: 0x3a3,
  tselect: 0x7a0,
  tdata1: 0x7a1,
  tdata2: 0x7a2,
  tdata3: 0x7a3,
  mcycle: 0xb00,
  minstret: 0xb02,
  mcycleh: 0xb80,
  minstreth: 0xb82,
  cycle: 0xc00,
  time: 0xc01,
  instret: 0xc02,
  cycleh: 0xc80,
  timeh: 0xc81,
  instreth: 0xc82,
  mvendorid: 0xf11,
  marchid: 0xf12,
  mimpid: 0xf13,
  mhartid: 0xf14,
  mconfigptr: 0xf15,
};
for (let i = 0; i < 16; i++) CSRS[`pmpaddr${i}`] = 0x3b0 + i;

export const CSR_NAMES: Record<number, string> = Object.fromEntries(Object.entries(CSRS).map(([k, v]) => [v, k]));

export type Fmt = 'R' | 'I' | 'SH' | 'L' | 'S' | 'B' | 'U' | 'J' | 'JALR' | 'CSR' | 'CSRI' | 'SYS' | 'FENCE' | 'LR' | 'SC' | 'AMO' | 'SFENCE';

export interface Op {
  fmt: Fmt;
  /** The fixed bits of the encoding. */
  bits: number;
}

const r = (f7: number, f3: number, op = 0x33): Op => ({ fmt: 'R', bits: (f7 << 25) | (f3 << 12) | op });
const i = (f3: number, op = 0x13, fmt: Fmt = 'I'): Op => ({ fmt, bits: (f3 << 12) | op });
const amo = (f5: number, fmt: Fmt = 'AMO'): Op => ({ fmt, bits: (f5 << 27) | (2 << 12) | 0x2f });

export const OPS: Record<string, Op> = {
  add: r(0, 0),
  sub: r(0x20, 0),
  sll: r(0, 1),
  slt: r(0, 2),
  sltu: r(0, 3),
  xor: r(0, 4),
  srl: r(0, 5),
  sra: r(0x20, 5),
  or: r(0, 6),
  and: r(0, 7),
  mul: r(1, 0),
  mulh: r(1, 1),
  mulhsu: r(1, 2),
  mulhu: r(1, 3),
  div: r(1, 4),
  divu: r(1, 5),
  rem: r(1, 6),
  remu: r(1, 7),
  addi: i(0),
  slti: i(2),
  sltiu: i(3),
  xori: i(4),
  ori: i(6),
  andi: i(7),
  slli: { fmt: 'SH', bits: (1 << 12) | 0x13 },
  srli: { fmt: 'SH', bits: (5 << 12) | 0x13 },
  srai: { fmt: 'SH', bits: (0x20 << 25) | (5 << 12) | 0x13 },
  lb: i(0, 0x03, 'L'),
  lh: i(1, 0x03, 'L'),
  lw: i(2, 0x03, 'L'),
  lbu: i(4, 0x03, 'L'),
  lhu: i(5, 0x03, 'L'),
  sb: i(0, 0x23, 'S'),
  sh: i(1, 0x23, 'S'),
  sw: i(2, 0x23, 'S'),
  beq: i(0, 0x63, 'B'),
  bne: i(1, 0x63, 'B'),
  blt: i(4, 0x63, 'B'),
  bge: i(5, 0x63, 'B'),
  bltu: i(6, 0x63, 'B'),
  bgeu: i(7, 0x63, 'B'),
  lui: { fmt: 'U', bits: 0x37 },
  auipc: { fmt: 'U', bits: 0x17 },
  jal: { fmt: 'J', bits: 0x6f },
  jalr: { fmt: 'JALR', bits: 0x67 },
  csrrw: i(1, 0x73, 'CSR'),
  csrrs: i(2, 0x73, 'CSR'),
  csrrc: i(3, 0x73, 'CSR'),
  csrrwi: i(5, 0x73, 'CSRI'),
  csrrsi: i(6, 0x73, 'CSRI'),
  csrrci: i(7, 0x73, 'CSRI'),
  ecall: { fmt: 'SYS', bits: 0x00000073 },
  ebreak: { fmt: 'SYS', bits: 0x00100073 },
  mret: { fmt: 'SYS', bits: 0x30200073 },
  sret: { fmt: 'SYS', bits: 0x10200073 },
  wfi: { fmt: 'SYS', bits: 0x10500073 },
  'sfence.vma': { fmt: 'SFENCE', bits: (0x09 << 25) | 0x73 },
  fence: { fmt: 'FENCE', bits: 0x0f },
  'fence.i': { fmt: 'SYS', bits: 0x0000100f },
  'lr.w': amo(0x02, 'LR'),
  'sc.w': amo(0x03, 'SC'),
  'amoswap.w': amo(0x01),
  'amoadd.w': amo(0x00),
  'amoxor.w': amo(0x04),
  'amoand.w': amo(0x0c),
  'amoor.w': amo(0x08),
  'amomin.w': amo(0x10),
  'amomax.w': amo(0x14),
  'amominu.w': amo(0x18),
  'amomaxu.w': amo(0x1c),
};

/** The operand shape of each format, as the learner writes it (for error messages). */
export const SHAPES: Record<Fmt, string> = {
  R: 'rd, rs1, rs2',
  I: 'rd, rs1, imm',
  SH: 'rd, rs1, shamt',
  L: 'rd, imm(rs1)',
  S: 'rs2, imm(rs1)',
  B: 'rs1, rs2, label',
  U: 'rd, imm',
  J: 'rd, label',
  JALR: 'rd, imm(rs1)',
  CSR: 'rd, csr, rs1',
  CSRI: 'rd, csr, uimm',
  SYS: '',
  FENCE: 'pred, succ',
  LR: 'rd, (rs1)',
  SC: 'rd, rs2, (rs1)',
  AMO: 'rd, rs2, (rs1)',
  SFENCE: 'rs1, rs2',
};
