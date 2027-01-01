// One RISC-V hart: RV32IMA with Zicsr and Zifencei, the machine, supervisor
// and user modes, exceptions and interrupts, Sv32 address translation and
// physical memory protection. `exec` is the fast interpreter: a single switch
// over the opcode, with aligned RAM accesses done in place when neither
// translation, protection nor a watcher of the machine needs them. Every
// other access goes through `load`/`store`, which translate, check and
// dispatch to the bus.

import type { Machine } from './machine';

export const PRV_U = 0;
export const PRV_S = 1;
export const PRV_M = 3;

// mstatus bits (RV32).
export const MS_SIE = 1 << 1;
export const MS_MIE = 1 << 3;
export const MS_SPIE = 1 << 5;
export const MS_MPIE = 1 << 7;
export const MS_SPP = 1 << 8;
export const MS_MPP = 3 << 11;
export const MS_MPRV = 1 << 17;
export const MS_SUM = 1 << 18;
export const MS_MXR = 1 << 19;
export const MS_TVM = 1 << 20;
export const MS_TW = 1 << 21;
export const MS_TSR = 1 << 22;
const MS_WMASK = MS_SIE | MS_MIE | MS_SPIE | MS_MPIE | MS_SPP | MS_MPP | MS_MPRV | MS_SUM | MS_MXR | MS_TVM | MS_TW | MS_TSR;
const SS_MASK = MS_SIE | MS_SPIE | MS_SPP | MS_SUM | MS_MXR;

// Interrupt bits of mip and mie.
export const IP_SSI = 1 << 1;
export const IP_MSI = 1 << 3;
export const IP_STI = 1 << 5;
export const IP_MTI = 1 << 7;
export const IP_SEI = 1 << 9;
export const IP_MEI = 1 << 11;
const IRQ_ORDER = [11, 3, 7, 9, 1, 5];

/** Exception causes. */
export const CAUSE = {
  FETCH_MISALIGNED: 0,
  FETCH_ACCESS: 1,
  ILLEGAL: 2,
  BREAKPOINT: 3,
  LOAD_MISALIGNED: 4,
  LOAD_ACCESS: 5,
  STORE_MISALIGNED: 6,
  STORE_ACCESS: 7,
  ECALL_U: 8,
  ECALL_S: 9,
  ECALL_M: 11,
  FETCH_PAGE: 12,
  LOAD_PAGE: 13,
  STORE_PAGE: 15,
} as const;

export const MISA = 0x40000000 | (1 << 0) | (1 << 8) | (1 << 12) | (1 << 18) | (1 << 20);

const ACC_X = 0;
const ACC_R = 1;
const ACC_W = 2;
const M64 = (1n << 64n) - 1n;

/** Thrown inside `exec` to abandon an instruction; the cause is on the hart. */
export const TRAP = { trap: true };

export class Hart {
  x = new Int32Array(32);
  pc = 0x80000000 | 0;
  priv = PRV_M;
  /** Executed instructions, trapped ones included (the cycle counter). */
  steps = 0;
  /** `steps` at the start of the scheduler's current round. */
  roundSteps = 0;
  /** Instructions that trapped instead of retiring. */
  traps = 0;
  wfi = false;
  /** Physical address of the LR reservation, or -1. */
  resv = -1;
  // CSRs.
  mstatus = 0;
  medeleg = 0;
  mideleg = 0;
  mie = 0;
  mipSw = 0;
  /** Interrupt lines driven by devices: MTIP, MSIP, MEIP, SEIP. */
  mipHw = 0;
  mtvec = 0;
  mcounteren = 0;
  mscratch = 0;
  mepc = 0;
  mcause = 0;
  mtval = 0;
  stvec = 0;
  scounteren = 0;
  sscratch = 0;
  sepc = 0;
  scause = 0;
  stval = 0;
  satp = 0;
  mcountinhibit = 0;
  tselect = 0;
  tdata2 = 0;
  cycOff = 0n;
  retOff = 0n;
  cycFrozen = 0n;
  retFrozen = 0n;
  pmpcfg = new Uint8Array(16);
  pmpaddr = new Int32Array(16);
  pmpLocked = false;
  /** Fetch and data may use the in-place RAM path. */
  fi = true;
  fd = true;
  tlbTag = new Int32Array(64);
  tlbPte = new Int32Array(64);
  tlbBase = new Int32Array(64);
  // The pending trap of the current instruction.
  tc = 0;
  tv = 0;
  constructor(public id: number) {}
}

export function raise(h: Hart, cause: number, tval: number): never {
  h.tc = cause;
  h.tv = tval;
  throw TRAP;
}

/** Recomputes whether fetch and data can bypass translation and protection. */
export function remode(m: Machine, h: Hart): void {
  const vm = h.satp < 0;
  const pmp = m.pmpN > 0;
  const dpriv = h.priv === PRV_M && h.mstatus & MS_MPRV ? (h.mstatus >> 11) & 3 : h.priv;
  h.fi = !(vm && h.priv < PRV_M) && !(pmp && (h.priv < PRV_M || h.pmpLocked));
  h.fd = !(vm && dpriv < PRV_M) && !(pmp && (dpriv < PRV_M || h.pmpLocked)) && !m.watch;
}

export function tlbFlush(h: Hart): void {
  h.tlbTag.fill(0);
}

// ---------------------------------------------------------------- PMP

function pmpOk(m: Machine, h: Hart, pa: number, size: number, acc: number, priv: number): boolean {
  const a0 = pa >>> 0;
  for (let i = 0; i < m.pmpN; i++) {
    const cfg = h.pmpcfg[i];
    const mode = (cfg >> 3) & 3;
    if (!mode) continue;
    const addr = h.pmpaddr[i] >>> 0;
    let lo: number;
    let hi: number;
    if (mode === 1) {
      lo = i ? (h.pmpaddr[i - 1] >>> 0) * 4 : 0;
      hi = addr * 4;
    } else if (mode === 2) {
      lo = addr * 4;
      hi = lo + 4;
    } else {
      let t = 0;
      while (t < 32 && (addr >>> t) & 1) t++;
      lo = (addr - (addr % 2 ** (t + 1))) * 4;
      hi = lo + 2 ** (t + 3);
    }
    const inLo = a0 >= lo && a0 < hi;
    const inHi = a0 + size - 1 >= lo && a0 + size - 1 < hi;
    if (inLo !== inHi) return false;
    if (!inLo) continue;
    if (priv === PRV_M && !(cfg & 0x80)) return true;
    return acc === ACC_X ? (cfg & 4) !== 0 : acc === ACC_R ? (cfg & 1) !== 0 : (cfg & 2) !== 0;
  }
  return priv === PRV_M;
}

// ---------------------------------------------------------------- Sv32

const FAULT_PAGE = [CAUSE.FETCH_PAGE, CAUSE.LOAD_PAGE, CAUSE.STORE_PAGE];
const FAULT_ACCESS = [CAUSE.FETCH_ACCESS, CAUSE.LOAD_ACCESS, CAUSE.STORE_ACCESS];

function permOk(h: Hart, pte: number, acc: number, priv: number): boolean {
  const u = (pte & 0x10) !== 0;
  if (priv === PRV_U && !u) return false;
  if (priv === PRV_S && u && (acc === ACC_X || !(h.mstatus & MS_SUM))) return false;
  if (acc === ACC_X) return (pte & 8) !== 0;
  if (acc === ACC_R) return (pte & 2) !== 0 || ((pte & 8) !== 0 && (h.mstatus & MS_MXR) !== 0);
  return (pte & 4) !== 0;
}

/** Translates a virtual address; raises a page or access fault. */
export function xlate(m: Machine, h: Hart, va: number, acc: number): number {
  const priv = acc !== ACC_X && h.priv === PRV_M && h.mstatus & MS_MPRV ? (h.mstatus >> 11) & 3 : h.priv;
  let pa = va;
  if (h.satp < 0 && priv < PRV_M) {
    const vpn = va >>> 12;
    const slot = vpn & 63;
    let pte: number;
    if (h.tlbTag[slot] === vpn + 1 && (acc !== ACC_W || h.tlbPte[slot] & 0x80)) {
      pte = h.tlbPte[slot];
      if (!permOk(h, pte, acc, priv)) raise(h, FAULT_PAGE[acc], va);
      pa = h.tlbBase[slot] | (va & 0xfff);
    } else {
      let a = (h.satp & 0x3fffff) * 4096;
      let level = 1;
      for (;;) {
        const pteAddr = (a + ((level ? va >>> 22 : (va >>> 12) & 0x3ff) << 2)) | 0;
        if (m.pmpN && !pmpOk(m, h, pteAddr, 4, ACC_R, PRV_S)) raise(h, FAULT_ACCESS[acc], va);
        pte = m.pread(pteAddr, 4, FAULT_ACCESS[acc], va);
        if (!(pte & 1) || (!(pte & 2) && pte & 4)) raise(h, FAULT_PAGE[acc], va);
        if (pte & 0xa) break;
        if (level === 0) raise(h, FAULT_PAGE[acc], va);
        a = (pte >>> 10) * 4096;
        level = 0;
        continue;
      }
      if (!permOk(h, pte, acc, priv)) raise(h, FAULT_PAGE[acc], va);
      if (level === 1 && (pte >>> 10) & 0x3ff) raise(h, FAULT_PAGE[acc], va);
      const need = 0x40 | (acc === ACC_W ? 0x80 : 0);
      if ((pte & need) !== need) {
        // The hardware sets the accessed and dirty bits (Svadu).
        pte |= need;
        const pteAddr = (a + ((level ? va >>> 22 : (va >>> 12) & 0x3ff) << 2)) | 0;
        m.pwrite(pteAddr, 4, pte, FAULT_ACCESS[acc], va);
      }
      const base = level ? ((pte >>> 20) << 22) | (va & 0x3ff000) : (pte >>> 10) << 12;
      h.tlbTag[slot] = vpn + 1;
      h.tlbPte[slot] = pte;
      h.tlbBase[slot] = base;
      pa = base | (va & 0xfff);
    }
  }
  return pa;
}

function access(m: Machine, h: Hart, va: number, size: number, acc: number): number {
  const pa = xlate(m, h, va, acc);
  if (m.pmpN) {
    const priv = acc !== ACC_X && h.priv === PRV_M && h.mstatus & MS_MPRV ? (h.mstatus >> 11) & 3 : h.priv;
    if ((priv < PRV_M || h.pmpLocked) && !pmpOk(m, h, pa, size, acc, priv)) raise(h, FAULT_ACCESS[acc], va);
  }
  return pa;
}

export function fetch(m: Machine, h: Hart, pc: number): number {
  const pa = access(m, h, pc, 4, ACC_X);
  return m.fetchWord(pa, pc);
}

export function load(m: Machine, h: Hart, va: number, size: number): number {
  if (va & (size - 1) && !m.misaligned) raise(h, CAUSE.LOAD_MISALIGNED, va);
  if (va & (size - 1) && (va & 0xfff) + size > 0x1000) {
    let v = 0;
    for (let i = 0; i < size; i++) v |= load(m, h, (va + i) | 0, 1) << (8 * i);
    return v;
  }
  const pa = access(m, h, va, size, ACC_R);
  return m.read(h, pa, size, va);
}

export function store(m: Machine, h: Hart, va: number, size: number, v: number): void {
  if (va & (size - 1) && !m.misaligned) raise(h, CAUSE.STORE_MISALIGNED, va);
  if (va & (size - 1) && (va & 0xfff) + size > 0x1000) {
    // Check both pages before writing anything.
    access(m, h, va, 1, ACC_W);
    access(m, h, (va + size - 1) | 0, 1, ACC_W);
    for (let i = 0; i < size; i++) store(m, h, (va + i) | 0, 1, v >> (8 * i));
    return;
  }
  const pa = access(m, h, va, size, ACC_W);
  m.write(h, pa, size, v, va);
}

// ---------------------------------------------------------------- traps

/** Takes a trap: an exception (irq false) or an interrupt, with its code. */
export function trap(m: Machine, h: Hart, code: number, irq: boolean, tval: number, epc: number): void {
  if (m.onTrap(h, code, irq, tval, epc)) return;
  const deleg = h.priv <= PRV_S && ((irq ? h.mideleg : h.medeleg) >>> code) & 1;
  const cause = (irq ? 0x80000000 : 0) | code;
  const from = h.priv;
  if (deleg) {
    h.sepc = epc;
    h.scause = cause;
    h.stval = tval;
    let s = h.mstatus & ~(MS_SPP | MS_SPIE | MS_SIE);
    if (h.mstatus & MS_SIE) s |= MS_SPIE;
    if (from === PRV_S) s |= MS_SPP;
    h.mstatus = s;
    h.priv = PRV_S;
    h.pc = (h.stvec & ~3) + (irq && h.stvec & 1 ? 4 * code : 0);
  } else {
    h.mepc = epc;
    h.mcause = cause;
    h.mtval = tval;
    let s = h.mstatus & ~(MS_MPP | MS_MPIE | MS_MIE);
    if (h.mstatus & MS_MIE) s |= MS_MPIE;
    s |= from << 11;
    h.mstatus = s;
    h.priv = PRV_M;
    h.pc = (h.mtvec & ~3) + (irq && h.mtvec & 1 ? 4 * code : 0);
  }
  h.resv = -1;
  h.wfi = false;
  remode(m, h);
  m.noteTrap(h, code, irq, from, deleg ? PRV_S : PRV_M, epc, tval);
}

/** The interrupt a hart takes now, or -1. */
export function pendingIrq(h: Hart): number {
  const pend = (h.mipSw | h.mipHw) & h.mie;
  if (!pend) return -1;
  const mp = pend & ~h.mideleg;
  if (mp && (h.priv < PRV_M || h.mstatus & MS_MIE)) for (const c of IRQ_ORDER) if ((mp >> c) & 1) return c;
  const sp = pend & h.mideleg;
  if (sp && (h.priv < PRV_S || (h.priv === PRV_S && h.mstatus & MS_SIE))) for (const c of IRQ_ORDER) if ((sp >> c) & 1) return c;
  return -1;
}

// ---------------------------------------------------------------- CSRs

function counter(h: Hart, which: 0 | 2): bigint {
  if (which === 0) return h.mcountinhibit & 1 ? h.cycFrozen : (BigInt(h.steps) + h.cycOff) & M64;
  return h.mcountinhibit & 4 ? h.retFrozen : (BigInt(h.steps - h.traps) + h.retOff) & M64;
}

function setCounter(h: Hart, which: 0 | 2, v: bigint): void {
  v &= M64;
  // A write to minstret replaces the increment of the writing instruction.
  if (which === 0) {
    if (h.mcountinhibit & 1) h.cycFrozen = v;
    else h.cycOff = v - BigInt(h.steps + 1);
  } else if (h.mcountinhibit & 4) h.retFrozen = v;
  else h.retOff = v - BigInt(h.steps - h.traps + 1);
}

function pmpWritable(m: Machine, h: Hart, i: number): boolean {
  if (i >= m.pmpN || h.pmpcfg[i] & 0x80) return false;
  return true;
}

function counterAllowed(h: Hart, n: number): boolean {
  const bit = 1 << (n & 31);
  if (h.priv < PRV_M && !(h.mcounteren & bit)) return false;
  if (h.priv === PRV_U && !(h.scounteren & bit)) return false;
  return true;
}

/** Reads a CSR; returns undefined for a CSR that does not exist or may not be read now. */
export function csrRead(m: Machine, h: Hart, n: number): number | undefined {
  if (((n >> 8) & 3) > h.priv) return undefined;
  switch (n) {
    case 0x300:
      return h.mstatus;
    case 0x310:
      return 0;
    case 0x301:
      return MISA;
    case 0x302:
      return h.medeleg;
    case 0x303:
      return h.mideleg;
    case 0x304:
      return h.mie;
    case 0x305:
      return h.mtvec;
    case 0x306:
      return h.mcounteren;
    case 0x30a:
    case 0x31a:
    case 0x10a:
      return 0;
    case 0x320:
      return h.mcountinhibit;
    case 0x340:
      return h.mscratch;
    case 0x341:
      return h.mepc;
    case 0x342:
      return h.mcause;
    case 0x343:
      return h.mtval;
    case 0x344:
      return h.mipSw | h.mipHw;
    case 0xf11:
    case 0xf12:
    case 0xf13:
    case 0xf15:
      return 0;
    case 0xf14:
      return h.id;
    case 0x100:
      return h.mstatus & SS_MASK;
    case 0x104:
      return h.mie & h.mideleg;
    case 0x105:
      return h.stvec;
    case 0x106:
      return h.scounteren;
    case 0x140:
      return h.sscratch;
    case 0x141:
      return h.sepc;
    case 0x142:
      return h.scause;
    case 0x143:
      return h.stval;
    case 0x144:
      return (h.mipSw | h.mipHw) & h.mideleg;
    case 0x180:
      if (h.priv === PRV_S && h.mstatus & MS_TVM) return undefined;
      return h.satp;
    case 0x7a0:
      return h.tselect;
    case 0x7a1:
    case 0x7a3:
      return 0;
    case 0x7a2:
      return h.tdata2;
    case 0xb00:
      return Number(counter(h, 0) & 0xffffffffn) | 0;
    case 0xb80:
      return Number(counter(h, 0) >> 32n) | 0;
    case 0xb02:
      return Number(counter(h, 2) & 0xffffffffn) | 0;
    case 0xb82:
      return Number(counter(h, 2) >> 32n) | 0;
    case 0xc00:
    case 0xc80:
    case 0xc01:
    case 0xc81:
    case 0xc02:
    case 0xc82: {
      if (!counterAllowed(h, n)) return undefined;
      if ((n & 0x1f) === 1) {
        const t = BigInt(m.now(h));
        return Number(n & 0x80 ? t >> 32n : t & 0xffffffffn) | 0;
      }
      const v = counter(h, (n & 0x1f) as 0 | 2);
      return Number(n & 0x80 ? v >> 32n : v & 0xffffffffn) | 0;
    }
  }
  if (n >= 0x3a0 && n <= 0x3a3) {
    const k = (n - 0x3a0) * 4;
    return h.pmpcfg[k] | (h.pmpcfg[k + 1] << 8) | (h.pmpcfg[k + 2] << 16) | (h.pmpcfg[k + 3] << 24);
  }
  if (n >= 0x3b0 && n <= 0x3bf) return n - 0x3b0 < m.pmpN ? h.pmpaddr[n - 0x3b0] : 0;
  if ((n >= 0xb03 && n <= 0xb1f) || (n >= 0xb83 && n <= 0xb9f) || (n >= 0x323 && n <= 0x33f)) return 0;
  if ((n >= 0xc03 && n <= 0xc1f) || (n >= 0xc83 && n <= 0xc9f)) return counterAllowed(h, n) ? 0 : undefined;
  return undefined;
}

/** Writes a CSR that exists and may be written (the caller checked). */
export function csrWrite(m: Machine, h: Hart, n: number, v: number): void {
  m.noteCsr(h, n);
  switch (n) {
    case 0x300: {
      let s = (h.mstatus & ~MS_WMASK) | (v & MS_WMASK);
      if (((s >> 11) & 3) === 2) s = (s & ~MS_MPP) | (h.mstatus & MS_MPP);
      if ((h.mstatus ^ s) & (MS_MPRV | MS_SUM | MS_MXR)) tlbFlush(h);
      h.mstatus = s;
      break;
    }
    case 0x302:
      h.medeleg = v & 0xb3ff;
      break;
    case 0x303:
      h.mideleg = v & (IP_SSI | IP_STI | IP_SEI);
      break;
    case 0x304:
      h.mie = v & (IP_SSI | IP_MSI | IP_STI | IP_MTI | IP_SEI | IP_MEI);
      break;
    case 0x305:
      h.mtvec = v & ~2;
      break;
    case 0x306:
      h.mcounteren = v;
      break;
    case 0x320: {
      const c0 = counter(h, 0);
      const r0 = counter(h, 2);
      h.mcountinhibit = v & 5;
      h.cycFrozen = c0;
      h.retFrozen = r0;
      h.cycOff = c0 - BigInt(h.steps + 1);
      h.retOff = r0 - BigInt(h.steps - h.traps + 1);
      break;
    }
    case 0x340:
      h.mscratch = v;
      break;
    case 0x341:
      h.mepc = v & ~3;
      break;
    case 0x342:
      h.mcause = v;
      break;
    case 0x343:
      h.mtval = v;
      break;
    case 0x344:
      h.mipSw = (h.mipSw & ~(IP_SSI | IP_STI | IP_SEI)) | (v & (IP_SSI | IP_STI | IP_SEI));
      break;
    case 0x100:
      csrWrite(m, h, 0x300, (h.mstatus & ~SS_MASK) | (v & SS_MASK));
      return;
    case 0x104:
      h.mie = (h.mie & ~h.mideleg) | (v & h.mideleg);
      break;
    case 0x105:
      h.stvec = v & ~2;
      break;
    case 0x106:
      h.scounteren = v;
      break;
    case 0x140:
      h.sscratch = v;
      break;
    case 0x141:
      h.sepc = v & ~3;
      break;
    case 0x142:
      h.scause = v;
      break;
    case 0x143:
      h.stval = v;
      break;
    case 0x144:
      h.mipSw = (h.mipSw & ~(IP_SSI & h.mideleg)) | (v & IP_SSI & h.mideleg);
      break;
    case 0x180:
      // MODE and PPN are kept; this machine has no address-space identifiers.
      h.satp = v & 0x803fffff;
      tlbFlush(h);
      break;
    case 0x7a0:
      h.tselect = 0;
      break;
    case 0x7a2:
      h.tdata2 = v;
      break;
    case 0xb00:
      setCounter(h, 0, (counter(h, 0) & ~0xffffffffn) | BigInt(v >>> 0));
      break;
    case 0xb80:
      setCounter(h, 0, (counter(h, 0) & 0xffffffffn) | (BigInt(v >>> 0) << 32n));
      break;
    case 0xb02:
      setCounter(h, 2, (counter(h, 2) & ~0xffffffffn) | BigInt(v >>> 0));
      break;
    case 0xb82:
      setCounter(h, 2, (counter(h, 2) & 0xffffffffn) | (BigInt(v >>> 0) << 32n));
      break;
    default:
      if (n >= 0x3a0 && n <= 0x3a3) {
        for (let j = 0; j < 4; j++) {
          const i = (n - 0x3a0) * 4 + j;
          if (!pmpWritable(m, h, i)) continue;
          let c = (v >>> (8 * j)) & 0x9f;
          if ((c & 3) === 2) c &= ~2;
          h.pmpcfg[i] = c;
        }
        h.pmpLocked = h.pmpcfg.some((c) => (c & 0x80) !== 0);
      } else if (n >= 0x3b0 && n <= 0x3bf) {
        const i = n - 0x3b0;
        const nextTorLocked = i + 1 < m.pmpN && (h.pmpcfg[i + 1] & 0x98) === 0x88;
        if (pmpWritable(m, h, i) && !nextTorLocked) h.pmpaddr[i] = v;
      }
  }
  remode(m, h);
}

function csrOp(m: Machine, h: Hart, insn: number, rd: number, rs1v: number): void {
  const n = insn >>> 20;
  const f3 = (insn >> 12) & 7;
  const rs1 = (insn >> 15) & 31;
  const src = f3 & 4 ? rs1 : rs1v;
  const writes = (f3 & 3) === 1 || rs1 !== 0;
  const reads = (f3 & 3) !== 1 || rd !== 0;
  if (writes && n >>> 10 === 3) raise(h, CAUSE.ILLEGAL, insn);
  const old = csrRead(m, h, n);
  if (old === undefined) raise(h, CAUSE.ILLEGAL, insn);
  if (writes) {
    const nv = (f3 & 3) === 1 ? src : (f3 & 3) === 2 ? old | src : old & ~src;
    csrWrite(m, h, n, nv);
  }
  if (reads && rd) h.x[rd] = old;
}

// ---------------------------------------------------------------- ALU helpers

function mulhu(a: number, b: number): number {
  a >>>= 0;
  b >>>= 0;
  const al = a & 0xffff;
  const ah = a >>> 16;
  const bl = b & 0xffff;
  const bh = b >>> 16;
  const lh = al * bh;
  const hl = ah * bl;
  const mid = ((al * bl) >>> 16) + (lh & 0xffff) + (hl & 0xffff);
  return (ah * bh + (lh >>> 16) + (hl >>> 16) + Math.floor(mid / 65536)) | 0;
}

function muldiv(f3: number, a: number, b: number): number {
  switch (f3) {
    case 0:
      return Math.imul(a, b);
    case 1:
      return (mulhu(a, b) - (a < 0 ? b : 0) - (b < 0 ? a : 0)) | 0;
    case 2:
      return (mulhu(a, b) - (a < 0 ? b : 0)) | 0;
    case 3:
      return mulhu(a, b);
    case 4:
      return b === 0 ? -1 : a === -0x80000000 && b === -1 ? a : (a / b) | 0;
    case 5:
      return b === 0 ? -1 : ((a >>> 0) / (b >>> 0)) | 0;
    case 6:
      return b === 0 ? a : a === -0x80000000 && b === -1 ? 0 : a % b | 0;
    default:
      return b === 0 ? a : (a >>> 0) % (b >>> 0) | 0;
  }
}

function amo(f5: number, old: number, v: number): number {
  switch (f5) {
    case 0x00:
      return (old + v) | 0;
    case 0x01:
      return v;
    case 0x04:
      return old ^ v;
    case 0x08:
      return old | v;
    case 0x0c:
      return old & v;
    case 0x10:
      return old < v ? old : v;
    case 0x14:
      return old > v ? old : v;
    case 0x18:
      return old >>> 0 < v >>> 0 ? old : v;
    default:
      return old >>> 0 > v >>> 0 ? old : v;
  }
}

function system(m: Machine, h: Hart, insn: number, pc: number): number {
  let npc = (pc + 4) | 0;
  const f3 = (insn >> 12) & 7;
  const rd = (insn >> 7) & 31;
  if (f3 === 4) raise(h, CAUSE.ILLEGAL, insn);
  if (f3) {
    csrOp(m, h, insn, rd, h.x[(insn >> 15) & 31]);
    m.stopSlice = true;
    return npc;
  }
  if (insn === 0x00000073) raise(h, CAUSE.ECALL_U + h.priv, 0);
  if (insn === 0x00100073) raise(h, CAUSE.BREAKPOINT, pc);
  if (insn === 0x30200073) {
    if (h.priv < PRV_M) raise(h, CAUSE.ILLEGAL, insn);
    const mpp = (h.mstatus >> 11) & 3;
    let s = h.mstatus & ~(MS_MIE | MS_MPP);
    if (h.mstatus & MS_MPIE) s |= MS_MIE;
    s |= MS_MPIE;
    if (mpp !== PRV_M) s &= ~MS_MPRV;
    h.mstatus = s;
    h.priv = mpp;
    npc = h.mepc;
    m.noteReturn(h, PRV_M, mpp);
  } else if (insn === 0x10200073) {
    if (h.priv < PRV_S || (h.priv === PRV_S && h.mstatus & MS_TSR)) raise(h, CAUSE.ILLEGAL, insn);
    const spp = h.mstatus & MS_SPP ? PRV_S : PRV_U;
    let s = h.mstatus & ~(MS_SIE | MS_SPP);
    if (h.mstatus & MS_SPIE) s |= MS_SIE;
    s |= MS_SPIE;
    s &= ~MS_MPRV;
    h.mstatus = s;
    h.priv = spp;
    npc = h.sepc;
    m.noteReturn(h, PRV_S, spp);
  } else if (insn === 0x10500073) {
    if (h.priv === PRV_U || (h.priv === PRV_S && h.mstatus & MS_TW)) raise(h, CAUSE.ILLEGAL, insn);
    h.wfi = true;
  } else if (insn >>> 25 === 0x09 && rd === 0) {
    if (h.priv === PRV_U || (h.priv === PRV_S && h.mstatus & MS_TVM)) raise(h, CAUSE.ILLEGAL, insn);
    tlbFlush(h);
  } else raise(h, CAUSE.ILLEGAL, insn);
  remode(m, h);
  m.stopSlice = true;
  return npc;
}

// ---------------------------------------------------------------- the interpreter

/**
 * Executes up to `n` instructions of hart `h`. Stops early when an
 * instruction asks the machine to look at interrupts or devices (a CSR
 * write, WFI, MRET, a write to a device) or at a breakpoint. Returns the
 * number of instructions executed, trapped ones included.
 */
export function exec(m: Machine, h: Hart, n: number, bpSkip = false): number {
  const x = h.x;
  const ram32 = m.ram32;
  const ram16 = m.ram16;
  const ram8 = m.ram8;
  const ramSize = m.ramSize;
  const RAMB = m.ramBase | 0;
  const bps = m.breakpoints;
  let done = 0;
  let pc = h.pc;
  m.stopSlice = false;
  while (done < n) {
    try {
      while (done < n) {
        if (bps.size && bps.has(pc >>> 0) && !(bpSkip && done === 0)) {
          m.bpHit = true;
          h.pc = pc;
          return done;
        }
        let insn: number;
        const off = (pc - RAMB) >>> 0;
        if (h.fi && off < ramSize && !(off & 3)) insn = ram32[off >> 2];
        else {
          if (pc & 3) raise(h, CAUSE.FETCH_MISALIGNED, pc);
          insn = fetch(m, h, pc);
        }
        let npc = (pc + 4) | 0;
        const rd = (insn >> 7) & 31;
        const f3 = (insn >> 12) & 7;
        switch (insn & 0x7f) {
          case 0x37:
            if (rd) x[rd] = insn & 0xfffff000;
            break;
          case 0x17:
            if (rd) x[rd] = (pc + (insn & 0xfffff000)) | 0;
            break;
          case 0x6f: {
            const imm = ((insn >> 31) << 20) | (insn & 0xff000) | (((insn >> 20) & 1) << 11) | (((insn >> 21) & 0x3ff) << 1);
            const t = (pc + imm) | 0;
            if (t & 3) raise(h, CAUSE.FETCH_MISALIGNED, t);
            if (rd) x[rd] = npc;
            npc = t;
            break;
          }
          case 0x67: {
            if (f3) raise(h, CAUSE.ILLEGAL, insn);
            const t = (x[(insn >> 15) & 31] + (insn >> 20)) & ~1;
            if (t & 3) raise(h, CAUSE.FETCH_MISALIGNED, t);
            if (rd) x[rd] = npc;
            npc = t;
            break;
          }
          case 0x63: {
            const a = x[(insn >> 15) & 31];
            const b = x[(insn >> 20) & 31];
            let taken: boolean;
            switch (f3) {
              case 0:
                taken = a === b;
                break;
              case 1:
                taken = a !== b;
                break;
              case 4:
                taken = a < b;
                break;
              case 5:
                taken = a >= b;
                break;
              case 6:
                taken = a >>> 0 < b >>> 0;
                break;
              case 7:
                taken = a >>> 0 >= b >>> 0;
                break;
              default:
                raise(h, CAUSE.ILLEGAL, insn);
            }
            if (taken) {
              const imm = ((insn >> 31) << 12) | (((insn >> 7) & 1) << 11) | (((insn >> 25) & 0x3f) << 5) | (((insn >> 8) & 0xf) << 1);
              const t = (pc + imm) | 0;
              if (t & 3) raise(h, CAUSE.FETCH_MISALIGNED, t);
              npc = t;
            }
            break;
          }
          case 0x03: {
            const va = (x[(insn >> 15) & 31] + (insn >> 20)) | 0;
            const o = (va - RAMB) >>> 0;
            let v: number;
            switch (f3) {
              case 0:
                v = h.fd && o < ramSize ? (ram8[o] << 24) >> 24 : (load(m, h, va, 1) << 24) >> 24;
                break;
              case 1:
                v = h.fd && o < ramSize - 1 && !(o & 1) ? ram16[o >> 1] : (load(m, h, va, 2) << 16) >> 16;
                break;
              case 2:
                v = h.fd && o < ramSize - 3 && !(o & 3) ? ram32[o >> 2] : load(m, h, va, 4);
                break;
              case 4:
                v = h.fd && o < ramSize ? ram8[o] : load(m, h, va, 1) & 0xff;
                break;
              case 5:
                v = h.fd && o < ramSize - 1 && !(o & 1) ? ram16[o >> 1] & 0xffff : load(m, h, va, 2) & 0xffff;
                break;
              default:
                raise(h, CAUSE.ILLEGAL, insn);
            }
            if (rd) x[rd] = v;
            break;
          }
          case 0x23: {
            const va = (x[(insn >> 15) & 31] + (((insn >> 25) << 5) | ((insn >> 7) & 31))) | 0;
            const v = x[(insn >> 20) & 31];
            const o = (va - RAMB) >>> 0;
            switch (f3) {
              case 0:
                if (h.fd && o < ramSize) ram8[o] = v;
                else store(m, h, va, 1, v);
                break;
              case 1:
                if (h.fd && o < ramSize - 1 && !(o & 1)) ram16[o >> 1] = v;
                else store(m, h, va, 2, v);
                break;
              case 2:
                if (h.fd && o < ramSize - 3 && !(o & 3)) ram32[o >> 2] = v;
                else store(m, h, va, 4, v);
                break;
              default:
                raise(h, CAUSE.ILLEGAL, insn);
            }
            if (m.stopSlice) {
              pc = npc;
              h.steps++;
              done++;
              h.pc = pc;
              return done;
            }
            break;
          }
          case 0x13: {
            const a = x[(insn >> 15) & 31];
            const imm = insn >> 20;
            let v: number;
            switch (f3) {
              case 0:
                v = (a + imm) | 0;
                break;
              case 1:
                if (insn >>> 25) raise(h, CAUSE.ILLEGAL, insn);
                v = a << imm;
                break;
              case 2:
                v = a < imm ? 1 : 0;
                break;
              case 3:
                v = a >>> 0 < imm >>> 0 ? 1 : 0;
                break;
              case 4:
                v = a ^ imm;
                break;
              case 5: {
                const f7 = insn >>> 25;
                if (f7 === 0) v = a >>> (imm & 31);
                else if (f7 === 0x20) v = a >> (imm & 31);
                else raise(h, CAUSE.ILLEGAL, insn);
                break;
              }
              case 6:
                v = a | imm;
                break;
              default:
                v = a & imm;
            }
            if (rd) x[rd] = v;
            break;
          }
          case 0x33: {
            const a = x[(insn >> 15) & 31];
            const b = x[(insn >> 20) & 31];
            const f7 = insn >>> 25;
            let v: number;
            if (f7 === 0) {
              switch (f3) {
                case 0:
                  v = (a + b) | 0;
                  break;
                case 1:
                  v = a << b;
                  break;
                case 2:
                  v = a < b ? 1 : 0;
                  break;
                case 3:
                  v = a >>> 0 < b >>> 0 ? 1 : 0;
                  break;
                case 4:
                  v = a ^ b;
                  break;
                case 5:
                  v = a >>> b;
                  break;
                case 6:
                  v = a | b;
                  break;
                default:
                  v = a & b;
              }
            } else if (f7 === 0x20 && f3 === 0) v = (a - b) | 0;
            else if (f7 === 0x20 && f3 === 5) v = a >> b;
            else if (f7 === 1) v = muldiv(f3, a, b);
            else raise(h, CAUSE.ILLEGAL, insn);
            if (rd) x[rd] = v;
            break;
          }
          case 0x0f:
            if (f3 > 1) raise(h, CAUSE.ILLEGAL, insn);
            break;
          case 0x73:
            npc = system(m, h, insn, pc);
            if (m.stopSlice) {
              pc = npc;
              h.steps++;
              done++;
              h.pc = pc;
              return done;
            }
            break;
          case 0x2f: {
            if (f3 !== 2) raise(h, CAUSE.ILLEGAL, insn);
            const f5 = insn >>> 27;
            const va = x[(insn >> 15) & 31];
            let v: number;
            if (f5 === 0x02) {
              if ((insn >> 20) & 31) raise(h, CAUSE.ILLEGAL, insn);
              if (va & 3) raise(h, CAUSE.LOAD_MISALIGNED, va);
              const pa = access(m, h, va, 4, ACC_R);
              v = m.read(h, pa, 4, va);
              m.reserve(h, pa);
            } else if (f5 === 0x03) {
              if (va & 3) raise(h, CAUSE.STORE_MISALIGNED, va);
              const pa = access(m, h, va, 4, ACC_W);
              if (h.resv === pa) {
                m.write(h, pa, 4, x[(insn >> 20) & 31], va);
                v = 0;
              } else v = 1;
              m.reserve(h, -1);
            } else if ([0, 1, 4, 8, 0xc, 0x10, 0x14, 0x18, 0x1c].includes(f5)) {
              if (va & 3) raise(h, CAUSE.STORE_MISALIGNED, va);
              const pa = access(m, h, va, 4, ACC_W);
              v = m.read(h, pa, 4, va);
              m.write(h, pa, 4, amo(f5, v, x[(insn >> 20) & 31]), va);
            } else raise(h, CAUSE.ILLEGAL, insn);
            if (rd) x[rd] = v;
            break;
          }
          default:
            raise(h, CAUSE.ILLEGAL, insn);
        }
        pc = npc;
        h.steps++;
        done++;
      }
    } catch (e) {
      if (e !== TRAP) throw e;
      h.steps++;
      h.traps++;
      done++;
      h.pc = pc;
      trap(m, h, h.tc, false, h.tv, pc);
      pc = h.pc;
      if (m.stopSlice || m.halted) break;
    }
  }
  h.pc = pc;
  return done;
}
