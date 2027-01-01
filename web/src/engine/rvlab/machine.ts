// The rvlab machine: up to four harts over one memory, the devices of the
// memory map, the scheduler that interleaves the harts by a seed, and the
// three ways to watch a program: `step` with a record of what one
// instruction did, the journal that `undo` walks back, and the trace stream
// in the `arch.trace/v1` format. `run` is the fast path: it hands whole
// slices to the interpreter and looks at interrupts and devices between them.

import { Clint, Dma, FB_BYTES, FbCtl, Gpio, Keyboard, Plic, Power, Uart, type Device } from './devices';
import { fontRom } from './font8x8';
import { CAUSE, Hart, PRV_M, exec, pendingIrq, raise, remode, tlbFlush, trap } from './hart';
import { MAP } from './map';

export interface MachineConfig {
  /** Number of harts, 1 to 4 (default 1). */
  harts?: number;
  /** RAM size in bytes at 0x8000_0000 (default 1 MiB, at most 64 MiB). */
  ramSize?: number;
  /**
   * Where RAM starts: 0x8000_0000 (default) or 0, for processors built in the
   * logic simulator that fetch from address 0. At 0, RAM is at most 1 MiB so
   * that it ends below the power device.
   */
  ramBase?: 0 | 0x80000000;
  /** The seed of the interleaving of harts (default 1). */
  seed?: number | string;
  /** The longest slice one hart runs before the scheduler may switch, with several harts (default 8). */
  quantum?: number;
  /** Misaligned loads and stores are carried out (default) or raise an exception. */
  misaligned?: boolean;
  /** Number of PMP entries, 0 (default: no memory protection) or 16. */
  pmp?: 0 | 16;
  /** Stop the machine on an exception when no trap handler is installed (mtvec = 0); default true. */
  stopOnUnhandledTrap?: boolean;
  /** When every hart waits and nothing will wake it: stop the machine (default) or wait for input from outside. */
  idle?: 'halt' | 'wait';
  /** The address of `tohost` (riscv-tests): a write of 1 stops with code 0, of 2n + 1 with code n. */
  tohost?: number;
}

export type HaltReason = 'exit' | 'ebreak' | 'trap' | 'idle';

export interface Halt {
  reason: HaltReason;
  code: number;
  /** For `trap`: the exception that had no handler. */
  cause?: number;
  pc?: number;
  tval?: number;
  hart?: number;
}

export interface RunResult {
  /** `halt`: the machine stopped; `limit`: the budget ran out; `breakpoint`: a hart reached a breakpoint; `idle`: every hart waits for input from outside (config idle: 'wait'). */
  reason: 'halt' | 'limit' | 'breakpoint' | 'idle';
  steps: number;
}

export interface MemAccess {
  /** Virtual address as the program computed it. */
  addr: number;
  /** Physical address. */
  pa: number;
  size: number;
  value: number;
}

/** What one step did. */
export interface StepRecord {
  /** `insn` retired an instruction, `trap` an instruction raised an exception, `irq` a hart entered an interrupt handler, `idle` all harts waited and time jumped. */
  kind: 'insn' | 'trap' | 'irq' | 'idle';
  seq: number;
  hart: number;
  time: number;
  pc: number;
  insn: number;
  priv: number;
  /** Destination register written (0 if none). */
  rd: number;
  rdValue: number;
  /** Source registers read (0 if none). */
  rs1: number;
  rs2: number;
  reads: MemAccess[];
  writes: MemAccess[];
  /** For branches and jumps. */
  branch?: { taken: boolean; target: number };
  trap?: { cause: number; irq: boolean; tval: number; to: number };
  nextPc: number;
}

/** The co-simulation record of one retired instruction, interface cpu.rv32.v1. */
export interface RetireRecord {
  pc: number;
  instruction: number;
  /** Register written, 0 if none. */
  rd: number;
  rdValue: number;
  /** The store of the instruction, if any: address, value (low `size` bytes), size in bytes. */
  memWrite?: { addr: number; value: number; size: 1 | 2 | 4 };
}

export interface TrapEvent {
  time: number;
  hart: number;
  kind: 'exception' | 'interrupt' | 'return';
  code: number;
  from: number;
  to: number;
  pc: number;
  tval: number;
}

interface Slot {
  h: Hart;
  n: number;
}

interface JournalEntry {
  harts: unknown[];
  mem: number[];
  devs: [Device, unknown][];
  time: number;
  slots: [number, number][];
  roundT: number;
  roundMax: number;
  halted: Halt | null;
  rng: number;
  events: number;
  counts: Record<string, number>;
  seq: number;
}

function hashSeed(s: number | string): number {
  if (typeof s === 'number') return s >>> 0 || 1;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0 || 1;
}

const HART_KEYS = [
  'pc', 'priv', 'steps', 'traps', 'wfi', 'resv', 'mstatus', 'medeleg', 'mideleg', 'mie', 'mipSw', 'mipHw', 'mtvec', 'mcounteren', 'mscratch', 'mepc', 'mcause', 'mtval',
  'stvec', 'scounteren', 'sscratch', 'sepc', 'scause', 'stval', 'satp', 'mcountinhibit', 'tselect', 'tdata2', 'cycOff', 'retOff', 'cycFrozen', 'retFrozen', 'pmpLocked',
] as const;

const RD_OPS = new Set([0x37, 0x17, 0x6f, 0x67, 0x03, 0x13, 0x33, 0x2f]);

export class Machine {
  readonly ram: ArrayBuffer;
  readonly ram8: Uint8Array;
  readonly ram16: Int16Array;
  readonly ram32: Int32Array;
  readonly ramSize: number;
  readonly ramBase: number;
  readonly fb = new Uint8Array(FB_BYTES);
  readonly font = fontRom();
  readonly harts: Hart[];
  readonly power = new Power();
  readonly clint: Clint;
  readonly plic: Plic;
  readonly uart = new Uart();
  readonly kbd = new Keyboard();
  readonly gpio = new Gpio();
  readonly dma = new Dma();
  readonly fbctl = new FbCtl();
  readonly devices: Device[];
  readonly pmpN: number;
  readonly misaligned: boolean;
  readonly breakpoints = new Set<number>();
  readonly cfg: MachineConfig;
  /** Model time in ticks (microseconds). */
  time = 0;
  halted: Halt | null = null;
  /** Memory accesses go through `read`/`write` (recording, tohost, reservations). */
  watch = false;
  stopSlice = false;
  bpHit = false;
  /** Exceptions, interrupts and returns, in order (the first 10 000). */
  events: TrapEvent[] = [];
  /** Counts of events by `<exception|interrupt|return>:<code>:<mode>`, mode M, S or U. */
  counts: Record<string, number> = {};
  /** Retired instructions, all harts. */
  seq = 0;
  private rng: number;
  private slots: Slot[] = [];
  private roundT = 0;
  private roundMax = 0;
  private cur: Hart;
  private rec = false;
  private log: { w: boolean; va: number; pa: number; size: number; v: number; old?: number[] }[] = [];
  private journal: JournalEntry[] | null = null;
  private journalCap = 0;
  private entry: JournalEntry | null = null;
  private traceSink: ((e: StepRecord) => void) | null = null;
  private breakRound = false;

  constructor(cfg: MachineConfig = {}) {
    this.cfg = cfg;
    const n = Math.min(4, Math.max(1, cfg.harts ?? 1));
    this.ramBase = cfg.ramBase === 0 ? 0 : MAP.RAM;
    this.ramSize = Math.min(this.ramBase ? 64 << 20 : MAP.POWER, Math.max(4096, cfg.ramSize ?? 1 << 20)) & ~3;
    this.ram = new ArrayBuffer(this.ramSize);
    this.ram8 = new Uint8Array(this.ram);
    this.ram16 = new Int16Array(this.ram);
    this.ram32 = new Int32Array(this.ram);
    if (new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1) throw new Error('rvlab needs a little-endian host');
    this.pmpN = cfg.pmp ?? 0;
    this.misaligned = cfg.misaligned ?? true;
    this.harts = Array.from({ length: n }, (_, i) => new Hart(i));
    for (const h of this.harts) h.pc = this.ramBase | 0;
    this.cur = this.harts[0];
    this.clint = new Clint(n);
    this.plic = new Plic(n);
    this.devices = [this.power, this.clint, this.plic, this.uart, this.kbd, this.gpio, this.dma, this.fbctl];
    this.rng = hashSeed(cfg.seed ?? 1);
    this.rewatch();
  }

  // ------------------------------------------------------------ loading

  /** Copies bytes into physical memory (RAM or the framebuffer). */
  loadBytes(addr: number, bytes: Uint8Array): void {
    for (let i = 0; i < bytes.length; i++) if (!this.physWrite((addr + i) | 0, bytes[i], false)) throw new Error(`no memory at 0x${((addr + i) >>> 0).toString(16)}`);
  }

  /** Sets the program counter of every hart (harts start at the same address and tell themselves apart by mhartid). */
  setEntry(pc: number): void {
    for (const h of this.harts) h.pc = pc | 0;
  }

  // ------------------------------------------------------------ memory

  private region(pa: number): [Uint8Array, number, boolean] | null {
    const a = pa >>> 0;
    if (a >= this.ramBase && a < this.ramBase + this.ramSize) return [this.ram8, a - this.ramBase, true];
    if (a >= MAP.FB && a < MAP.FB + FB_BYTES) return [this.fb, a - MAP.FB, true];
    if (a >= MAP.FONT && a < MAP.FONT + this.font.length) return [this.font, a - MAP.FONT, false];
    return null;
  }

  private device(pa: number): Device | null {
    const a = pa >>> 0;
    for (const d of this.devices) if (a >= d.base && a < d.base + d.size) return d;
    return null;
  }

  /** Reads physical memory or a device; raises a load access fault on an address with nothing behind it. */
  read(h: Hart, pa: number, size: number, va: number, cause: number = CAUSE.LOAD_ACCESS): number {
    const r = this.region(pa);
    let v: number;
    if (r) {
      const [b, o] = r;
      if (o + size > b.length) raise(h, cause, va);
      v = b[o] | (size > 1 ? (b[o + 1] << 8) | (size > 2 ? (b[o + 2] << 16) | (b[o + 3] << 24) : 0) : 0);
    } else {
      const d = this.device(pa);
      if (!d) raise(h, cause, va);
      const off = (pa >>> 0) - d.base;
      if (d === this.uart) v = d.read(this, off, size);
      else {
        v = d.read(this, off & ~3, 4) >>> (8 * (off & 3));
        if (size < 4) v &= size === 1 ? 0xff : 0xffff;
      }
    }
    if (this.rec) this.log.push({ w: false, va, pa, size, v });
    return v;
  }

  /** Writes physical memory or a device; raises a store access fault where nothing can be written. */
  write(h: Hart, pa: number, size: number, v: number, va: number): void {
    const r = this.region(pa);
    if (r) {
      const [b, o, writable] = r;
      if (!writable || o + size > b.length) raise(h, CAUSE.STORE_ACCESS, va);
      if (this.rec) {
        const old: number[] = [];
        for (let i = 0; i < size; i++) old.push(b[o + i]);
        this.log.push({ w: true, va, pa, size, v, old });
        if (this.entry) for (let i = 0; i < size; i++) this.entry.mem.push((pa + i) | 0, old[i]);
      }
      for (let i = 0; i < size; i++) b[o + i] = v >> (8 * i);
      if (this.watch) this.afterStore(h, pa, v);
      return;
    }
    const d = this.device(pa);
    if (!d) raise(h, CAUSE.STORE_ACCESS, va);
    if (this.rec) this.log.push({ w: true, va, pa, size, v });
    const off = (pa >>> 0) - d.base;
    d.write(this, d === this.uart ? off : off & ~3, size, d === this.uart ? v : v << (8 * (off & 3)));
    this.stopSlice = true;
  }

  private afterStore(h: Hart, pa: number, v: number): void {
    const w = pa & ~3;
    for (const o of this.harts) if (o !== h && o.resv === w) o.resv = -1;
    if (this.cfg.tohost !== undefined && pa >>> 0 === this.cfg.tohost >>> 0 && v) {
      this.halt('exit', v === 1 ? 0 : v >>> 1);
      this.stopSlice = true;
    }
    this.rewatch();
  }

  /** Physical read for page walks; raises the given access fault. */
  pread(pa: number, size: number, cause: number, va: number): number {
    const rec = this.rec;
    this.rec = false;
    try {
      return this.read(this.cur, pa, size, va, cause) | 0;
    } finally {
      this.rec = rec;
    }
  }

  /** Fetches an instruction word through the slow path (translation or protection on). */
  fetchWord(pa: number, pc: number): number {
    return (this.lastFetch = this.pread(pa, 4, CAUSE.FETCH_ACCESS, pc));
  }

  private lastFetch = 0;

  /**
   * The page walker's update of the accessed and dirty bits of a PTE. It is
   * kept in the journal, so a step back restores the bit, but not in the
   * record of the step: the program did not make this store.
   */
  pwrite(pa: number, size: number, v: number, cause: number, va: number): void {
    const r = this.region(pa);
    if (!r || !r[2] || r[1] + size > r[0].length) raise(this.cur, cause, va);
    const [b, o] = r!;
    if (this.entry) for (let i = 0; i < size; i++) this.entry.mem.push((pa + i) | 0, b[o + i]);
    for (let i = 0; i < size; i++) b[o + i] = v >> (8 * i);
    if (this.watch) this.afterStore(this.cur, pa, v);
  }

  /** A byte of physical memory for DMA, or -1. */
  physRead(pa: number): number {
    const r = this.region(pa);
    return r ? r[0][r[1]] : -1;
  }

  /** Writes a byte of physical memory for DMA and loading; false where there is no writable memory. */
  physWrite(pa: number, b: number, log = true): boolean {
    const r = this.region(pa);
    if (!r || (!r[2] && log)) return false;
    if (log && this.entry) this.entry.mem.push(pa, r[0][r[1]]);
    r[0][r[1]] = b;
    return true;
  }

  /** A 32-bit word of physical memory (for checks and views), or undefined. */
  peek(pa: number, size = 4): number | undefined {
    const r = this.region(pa);
    if (!r || r[1] + size > r[0].length) return undefined;
    const [b, o] = r;
    let v = 0;
    for (let i = size - 1; i >= 0; i--) v = (v << 8) | b[o + i];
    return size === 4 ? v | 0 : v;
  }

  reserve(h: Hart, pa: number): void {
    h.resv = pa;
    this.rewatch();
  }

  private rewatch(): void {
    const w = this.rec || this.cfg.tohost !== undefined || (this.harts.length > 1 && this.harts.some((h) => h.resv !== -1));
    if (w === this.watch) return;
    this.watch = w;
    for (const h of this.harts) remode(this, h);
  }

  // ------------------------------------------------------------ time, lines, traps

  /** Model time as the current hart sees it. */
  now(h: Hart = this.cur): number {
    return this.roundT + (h.steps - (h.roundSteps));
  }

  setTime(t: number): void {
    const d = t - this.now();
    this.time += d;
    this.roundT += d;
  }

  setLines(h: Hart, hw: number): void {
    if (h.mipHw === hw) return;
    h.mipHw = hw;
    this.stopSlice = true;
  }

  touch(d: Device): void {
    const e = this.entry;
    if (e && !e.devs.some(([x]) => x === d)) e.devs.push([d, d.save()]);
  }

  halt(reason: HaltReason, code = 0, extra: Partial<Halt> = {}): void {
    if (!this.halted) this.halted = { reason, code, ...extra };
    this.stopSlice = true;
  }

  /** Called before a trap is taken; true when the machine stopped instead (no handler installed). */
  onTrap(h: Hart, code: number, irq: boolean, tval: number, epc: number): boolean {
    if (irq || this.cfg.stopOnUnhandledTrap === false || h.mtvec !== 0) return false;
    if (h.priv <= 1 && (h.medeleg >>> code) & 1 && h.stvec !== 0) return false;
    if (code >= CAUSE.ECALL_U && code <= CAUSE.ECALL_M && h.x[17] === 93) this.halt('exit', h.x[10], { pc: epc, hart: h.id });
    else if (code === CAUSE.BREAKPOINT) this.halt('ebreak', 0, { pc: epc, hart: h.id });
    else this.halt('trap', 0, { cause: code, pc: epc, tval, hart: h.id });
    h.pc = epc;
    return true;
  }

  private count(key: string): void {
    this.counts[key] = (this.counts[key] ?? 0) + 1;
  }

  noteTrap(h: Hart, code: number, irq: boolean, from: number, to: number, epc: number, tval: number): void {
    const kind = irq ? 'interrupt' : 'exception';
    if (this.events.length < 10000) this.events.push({ time: this.now(h), hart: h.id, kind, code, from, to, pc: epc, tval });
    this.count(`${kind}:${code}:${'USHM'[to]}`);
    this.lastTrap = { cause: code, irq, tval, to };
  }

  noteReturn(h: Hart, from: number, to: number): void {
    if (this.events.length < 10000) this.events.push({ time: this.now(h), hart: h.id, kind: 'return', code: from, from, to, pc: h.pc, tval: 0 });
    this.count(`return:${from === PRV_M ? 'mret' : 'sret'}:${'USHM'[to]}`);
  }

  noteCsr(_h: Hart, _n: number): void {}

  private lastTrap: StepRecord['trap'] | undefined;

  // ------------------------------------------------------------ scheduling

  private nextRand(): number {
    let t = (this.rng = (this.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private advanceDevices(): void {
    for (const d of this.devices) d.advance?.(this, this.time);
  }

  private nextEvent(): number {
    let n = Infinity;
    for (const d of this.devices) {
      const t = d.next?.(this) ?? Infinity;
      if (t < n) n = t;
    }
    return n;
  }

  /** Ends the current round at once (external input arrived). */
  poke(): void {
    this.breakRound = true;
  }

  /** Finishes the round: time moves by the longest slice run in it. */
  private endRound(): void {
    this.time = this.roundT + this.roundMax;
    this.roundT = this.time;
    for (const h of this.harts) h.roundSteps = h.steps;
    this.slots = [];
    this.roundMax = 0;
  }

  /**
   * Starts a round: devices catch up with the time, pending interrupts are
   * reported (returns the hart that takes one), waiting harts wake up, and
   * the runnable harts get their slices in an order drawn from the seed.
   */
  private beginRound(budget: number): Hart | 'idle' | 'wait' | null {
    this.breakRound = false;
    this.advanceDevices();
    for (const h of this.harts) {
      if (h.wfi && (h.mipSw | h.mipHw) & h.mie) h.wfi = false;
      if (pendingIrq(h) >= 0) return h;
    }
    const run = this.harts.filter((h) => !h.wfi);
    const nxt = this.nextEvent();
    if (!run.length) {
      if (nxt === Infinity) {
        if (this.cfg.idle === 'wait') return 'wait';
        this.halt('idle');
        return null;
      }
      this.time = Math.max(this.time, Math.ceil(nxt));
      return 'idle';
    }
    const room = nxt === Infinity ? 1 << 20 : Math.max(1, Math.ceil(nxt - this.time));
    let q: number;
    if (this.harts.length === 1) q = Math.min(room, Math.max(1, budget), 1 << 20);
    else q = Math.min(room, 1 + Math.floor(this.nextRand() * (this.cfg.quantum ?? 8)));
    if (run.length > 1)
      for (let i = run.length - 1; i > 0; i--) {
        const j = Math.floor(this.nextRand() * (i + 1));
        [run[i], run[j]] = [run[j], run[i]];
      }
    this.roundT = this.time;
    this.roundMax = 0;
    for (const h of run) h.roundSteps = h.steps;
    this.slots = run.map((h) => ({ h, n: q }));
    return null;
  }

  private takeIrq(h: Hart): void {
    const code = pendingIrq(h);
    this.cur = h;
    h.roundSteps = h.steps;
    this.roundT = this.time;
    h.wfi = false;
    trap(this, h, code, true, 0, h.pc);
  }

  private runSlot(s: Slot, n: number, bpSkip: boolean): number {
    const h = s.h;
    this.cur = h;
    const k = exec(this, h, n, bpSkip);
    s.n -= k;
    const used = h.steps - (h.roundSteps);
    if (used > this.roundMax) this.roundMax = used;
    if (this.stopSlice || h.wfi || this.breakRound) s.n = 0;
    if (s.n <= 0) this.slots.shift();
    if (!this.slots.length || this.breakRound) this.endRound();
    return k;
  }

  /** Runs up to `limit` steps (instructions on all harts). */
  run(limit = 1e9): RunResult {
    if (this.journal || this.traceSink) {
      let i = 0;
      let first = true;
      while (i < limit && !this.halted) {
        const r = this.stepInner(first);
        first = false;
        if (this.bpHit) return { reason: 'breakpoint', steps: i };
        if (!r && !this.halted) return { reason: 'idle', steps: i };
        if (r && r.kind !== 'irq' && r.kind !== 'idle') i++;
      }
      return { reason: this.halted ? 'halt' : 'limit', steps: i };
    }
    let done = 0;
    let first = true;
    this.bpHit = false;
    while (done < limit && !this.halted) {
      if (!this.slots.length) {
        const b = this.beginRound(limit - done);
        if (b instanceof Hart) {
          this.takeIrq(b);
          continue;
        }
        if (b === 'wait') return { reason: 'idle', steps: done };
        if (b === 'idle' || this.halted) continue;
      }
      const s = this.slots[0];
      done += this.runSlot(s, Math.min(s.n, limit - done), first);
      first = false;
      if (this.bpHit) return { reason: 'breakpoint', steps: done };
    }
    return { reason: this.halted ? 'halt' : 'limit', steps: done };
  }

  // ------------------------------------------------------------ stepping, journal, trace

  /** Keeps a journal of the last `cap` steps for `undo` (0 switches it off). */
  setJournal(cap: number): void {
    this.journal = cap > 0 ? [] : null;
    this.journalCap = cap;
    this.setRec();
  }

  /** Sends every step to `sink` as a record of the `arch.trace/v1` stream (null switches it off). */
  setTrace(sink: ((e: StepRecord) => void) | null): void {
    this.traceSink = sink;
    this.setRec();
  }

  private setRec(): void {
    this.rec = !!(this.journal || this.traceSink);
    this.rewatch();
  }

  private saveHart(h: Hart): unknown {
    const o: Record<string, unknown> = { x: h.x.slice(), pmpcfg: h.pmpcfg.slice(), pmpaddr: h.pmpaddr.slice() };
    for (const k of HART_KEYS) o[k] = h[k];
    return o;
  }

  private loadHart(h: Hart, s: unknown): void {
    const o = s as Record<string, unknown>;
    h.x.set(o.x as Int32Array);
    h.pmpcfg.set(o.pmpcfg as Uint8Array);
    h.pmpaddr.set(o.pmpaddr as Int32Array);
    for (const k of HART_KEYS) (h as unknown as Record<string, unknown>)[k] = o[k];
    tlbFlush(h);
    remode(this, h);
  }

  /** Executes one step: one instruction of one hart, or the entry into an interrupt handler. */
  step(): StepRecord | null {
    const wasRec = this.rec;
    if (!wasRec) {
      this.rec = true;
      this.rewatch();
    }
    const r = this.stepInner(true);
    if (!wasRec) {
      this.rec = false;
      this.rewatch();
    }
    return r;
  }

  private stepInner(bpSkip: boolean): StepRecord | null {
    if (this.halted) return null;
    this.bpHit = false;
    const e: JournalEntry | null = this.journal
      ? {
          harts: this.harts.map((h) => this.saveHart(h)),
          mem: [],
          devs: [],
          time: this.time,
          slots: this.slots.map((s) => [s.h.id, s.n]),
          roundT: this.roundT,
          roundMax: this.roundMax,
          halted: this.halted,
          rng: this.rng,
          events: this.events.length,
          counts: { ...this.counts },
          seq: this.seq,
        }
      : null;
    this.entry = e;
    let rec: StepRecord | null = null;
    try {
      if (!this.slots.length) {
        const t0 = this.time;
        const b = this.beginRound(1 << 20);
        if (b instanceof Hart) {
          const pc = b.pc;
          const priv = b.priv;
          this.lastTrap = undefined;
          this.takeIrq(b);
          rec = this.record('irq', b, pc, 0, priv, b.pc);
        } else if (b === 'wait') return null;
        else if (b === 'idle') rec = { ...this.record('idle', this.harts[0], this.harts[0].pc, 0, this.harts[0].priv, this.harts[0].pc), time: t0 };
        else if (this.halted) rec = null;
      }
      if (!rec && !this.halted && this.slots.length) {
        const s = this.slots[0];
        const h = s.h;
        const pc = h.pc;
        const priv = h.priv;
        const t = this.now(h);
        const translated = h.satp < 0 && h.priv < PRV_M;
        this.log = [];
        this.lastFetch = 0;
        this.lastTrap = undefined;
        const traps = h.traps;
        this.runSlot(s, 1, bpSkip);
        if (this.bpHit) {
          this.entry = null;
          return null;
        }
        const trapped = h.traps !== traps;
        const insn = translated ? this.lastFetch : (this.peek(pc) ?? 0);
        rec = { ...this.record(trapped ? 'trap' : 'insn', h, pc, insn, priv, h.pc), time: t };
        if (!trapped) this.seq++;
      }
    } finally {
      this.entry = null;
    }
    if (e && rec) {
      this.journal!.push(e);
      if (this.journal!.length > this.journalCap) this.journal!.shift();
    }
    if (rec) this.traceSink?.(rec);
    return rec;
  }

  private record(kind: StepRecord['kind'], h: Hart, pc: number, insn: number, priv: number, nextPc: number): StepRecord {
    const op = insn & 0x7f;
    const reads = this.log.filter((l) => !l.w).map((l) => ({ addr: l.va, pa: l.pa, size: l.size, value: l.v }));
    const writes = this.log.filter((l) => l.w).map((l) => ({ addr: l.va, pa: l.pa, size: l.size, value: l.size === 4 ? l.v | 0 : l.v & (l.size === 1 ? 0xff : 0xffff) }));
    const rd = kind === 'insn' && RD_OPS.has(op) ? (insn >> 7) & 31 : kind === 'insn' && op === 0x73 && (insn >> 12) & 7 ? (insn >> 7) & 31 : 0;
    const usesRs1 = op !== 0x37 && op !== 0x17 && op !== 0x6f && !(op === 0x73 && ((insn >> 12) & 4 || !((insn >> 12) & 7)));
    const usesRs2 = op === 0x63 || op === 0x23 || op === 0x33 || (op === 0x2f && insn >>> 27 !== 2);
    const r: StepRecord = {
      kind,
      seq: this.seq,
      hart: h.id,
      time: this.time,
      pc,
      insn,
      priv,
      rd,
      rdValue: rd ? h.x[rd] : 0,
      rs1: kind === 'irq' || kind === 'idle' || !usesRs1 ? 0 : (insn >> 15) & 31,
      rs2: kind === 'irq' || kind === 'idle' || !usesRs2 ? 0 : (insn >> 20) & 31,
      reads,
      writes,
      nextPc,
    };
    if (kind === 'insn' && (op === 0x63 || op === 0x6f || op === 0x67)) r.branch = { taken: nextPc !== ((pc + 4) | 0), target: nextPc };
    if ((kind === 'trap' || kind === 'irq') && this.lastTrap) r.trap = this.lastTrap;
    return r;
  }

  /** Steps until an instruction retires; the co-simulation reference (cpu.rv32.v1). Null when the machine stopped. */
  retire(limit = 1000): RetireRecord | null {
    for (let i = 0; i < limit && !this.halted; i++) {
      const r = this.step();
      if (r && r.kind === 'insn') return toRetire(r);
    }
    return null;
  }

  /** Walks one step back; false when the journal is empty. */
  undo(): boolean {
    const e = this.journal?.pop();
    if (!e) return false;
    for (let i = e.mem.length - 2; i >= 0; i -= 2) this.physWrite(e.mem[i], e.mem[i + 1], false);
    for (let i = e.devs.length - 1; i >= 0; i--) e.devs[i][0].load(e.devs[i][1]);
    this.harts.forEach((h, i) => this.loadHart(h, e.harts[i]));
    this.time = e.time;
    this.slots = e.slots.map(([id, n]) => ({ h: this.harts[id], n }));
    this.roundT = e.roundT;
    this.roundMax = e.roundMax;
    this.halted = e.halted;
    this.rng = e.rng;
    this.events.length = e.events;
    this.counts = e.counts;
    this.seq = e.seq;
    this.rewatch();
    return true;
  }

  /** Steps that `undo` can still walk back. */
  get journalLength(): number {
    return this.journal?.length ?? 0;
  }

}

export function toRetire(r: StepRecord): RetireRecord {
  const out: RetireRecord = { pc: r.pc >>> 0, instruction: r.insn >>> 0, rd: r.rd, rdValue: r.rd ? r.rdValue >>> 0 : 0 };
  const w = r.writes[0];
  if (w) out.memWrite = { addr: w.addr >>> 0, value: w.value >>> 0, size: w.size as 1 | 2 | 4 };
  return out;
}
