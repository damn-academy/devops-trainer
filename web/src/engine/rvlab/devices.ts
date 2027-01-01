// Devices mapped into memory. Each device owns a window of addresses and
// answers reads and writes at offsets in it; time-driven devices (the timer,
// DMA, the peripherals of GPIO) are brought up to the machine's time by
// `advance` and say when they next need it by `next`. Before a device changes
// its state it calls `m.touch(this)`, so the journal of the step can restore
// it. The README of the engine documents every register.

import { IP_MEI, IP_MSI, IP_MTI, IP_SEI } from './hart';
import { IRQ, MAP } from './map';
import type { Machine } from './machine';

export interface Device {
  name: string;
  base: number;
  size: number;
  read(m: Machine, off: number, size: number): number;
  write(m: Machine, off: number, size: number, v: number): void;
  advance?(m: Machine, t: number): void;
  /** The next model time at which the device changes by itself, or Infinity. */
  next?(m: Machine): number;
  save(): unknown;
  load(s: unknown): void;
}

const clone = <T>(v: T): T => structuredClone(v);

// ---------------------------------------------------------------- power

/** SiFive test finisher: 0x5555 stops the machine, 0x3333 | code << 16 stops it with an exit code. */
export class Power implements Device {
  name = 'power';
  base = MAP.POWER;
  size = 0x1000;
  read(): number {
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    if (off !== 0) return;
    const low = v & 0xffff;
    if (low === 0x5555) m.halt('exit', 0);
    else if (low === 0x3333) m.halt('exit', v >>> 16);
  }
  save(): unknown {
    return null;
  }
  load(): void {}
}

// ---------------------------------------------------------------- CLINT

export class Clint implements Device {
  name = 'clint';
  base = MAP.CLINT;
  size = 0x10000;
  msip: number[];
  cmp: number[];
  constructor(harts: number) {
    this.msip = new Array(harts).fill(0);
    this.cmp = new Array(harts).fill(Number.MAX_VALUE);
  }
  read(m: Machine, off: number): number {
    const h = off >> 2;
    if (off < 0x4000) return h < this.msip.length ? this.msip[h] : 0;
    if (off >= 0x4000 && off < 0x4000 + 8 * this.cmp.length) {
      const c = this.cmp[(off - 0x4000) >> 3];
      const v = c >= 2 ** 64 - 1 || c === Number.MAX_VALUE ? 2 ** 64 - 1 : c;
      return off & 4 ? Math.floor(v / 2 ** 32) | 0 : Number(BigInt(Math.floor(v)) & 0xffffffffn) | 0;
    }
    if (off === 0xbff8) return m.now() | 0;
    if (off === 0xbffc) return Math.floor(m.now() / 2 ** 32) | 0;
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    if (off < 0x4000) {
      const h = off >> 2;
      if (h < this.msip.length) this.msip[h] = v & 1;
    } else if (off >= 0x4000 && off < 0x4000 + 8 * this.cmp.length) {
      const i = (off - 0x4000) >> 3;
      const c = this.cmp[i] === Number.MAX_VALUE ? 2 ** 64 - 1 : this.cmp[i];
      let hi = Math.floor(c / 2 ** 32);
      let lo = c - hi * 2 ** 32;
      if (off & 4) hi = v >>> 0;
      else lo = v >>> 0;
      this.cmp[i] = hi === 0xffffffff ? Number.MAX_VALUE : hi * 2 ** 32 + lo;
    } else if (off === 0xbff8) m.setTime(Math.floor(m.now() / 2 ** 32) * 2 ** 32 + (v >>> 0));
    else if (off === 0xbffc) m.setTime((v >>> 0) * 2 ** 32 + (m.now() % 2 ** 32));
    this.lines(m);
  }
  lines(m: Machine, t = m.time): void {
    m.harts.forEach((h, i) => {
      let hw = h.mipHw & ~(IP_MTI | IP_MSI);
      if (t >= this.cmp[i]) hw |= IP_MTI;
      if (this.msip[i]) hw |= IP_MSI;
      m.setLines(h, hw);
    });
  }
  advance(m: Machine, t: number): void {
    this.lines(m, t);
  }
  next(m: Machine): number {
    let n = Infinity;
    for (const c of this.cmp) if (c > m.time && c < n) n = c;
    return n;
  }
  save(): unknown {
    return { msip: [...this.msip], cmp: [...this.cmp] };
  }
  load(s: unknown): void {
    const o = s as { msip: number[]; cmp: number[] };
    this.msip = [...o.msip];
    this.cmp = [...o.cmp];
  }
}

// ---------------------------------------------------------------- PLIC

/** A subset of the platform-level interrupt controller: 31 sources, two contexts per hart (M = 2h, S = 2h + 1). */
export class Plic implements Device {
  name = 'plic';
  base = MAP.PLIC;
  size = 0x400000;
  prio = new Array(32).fill(0);
  level = new Array(32).fill(0);
  pending = 0;
  claimed = 0;
  enable: number[];
  threshold: number[];
  constructor(harts: number) {
    this.enable = new Array(2 * harts).fill(0);
    this.threshold = new Array(2 * harts).fill(0);
  }
  read(m: Machine, off: number): number {
    if (off < 0x80) return this.prio[off >> 2] | 0;
    if (off === 0x1000) return this.pending;
    if (off >= 0x2000 && off < 0x200000) {
      const ctx = (off - 0x2000) >> 7;
      return (off & 0x7f) === 0 ? (this.enable[ctx] ?? 0) : 0;
    }
    if (off >= 0x200000) {
      const ctx = (off - 0x200000) >> 12;
      if (ctx >= this.threshold.length) return 0;
      if ((off & 0xfff) === 0) return this.threshold[ctx];
      if ((off & 0xfff) === 4) return this.claim(m, ctx);
    }
    return 0;
  }
  private best(ctx: number): number {
    let id = 0;
    let p = this.threshold[ctx];
    const cand = this.pending & this.enable[ctx];
    for (let s = 1; s < 32; s++) if ((cand >>> s) & 1 && this.prio[s] > p) (id = s), (p = this.prio[s]);
    return id;
  }
  private claim(m: Machine, ctx: number): number {
    m.touch(this);
    const id = this.best(ctx);
    if (id) {
      this.pending &= ~(1 << id);
      this.claimed |= 1 << id;
    }
    this.update(m);
    return id;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    if (off < 0x80) this.prio[off >> 2] = off ? v & 7 : 0;
    else if (off >= 0x2000 && off < 0x200000) {
      const ctx = (off - 0x2000) >> 7;
      if ((off & 0x7f) === 0 && ctx < this.enable.length) this.enable[ctx] = v & ~1;
    } else if (off >= 0x200000) {
      const ctx = (off - 0x200000) >> 12;
      if (ctx < this.threshold.length) {
        if ((off & 0xfff) === 0) this.threshold[ctx] = v & 7;
        else if ((off & 0xfff) === 4 && v > 0 && v < 32) {
          this.claimed &= ~(1 << v);
          if (this.level[v]) this.pending |= 1 << v;
        }
      }
    }
    this.update(m);
  }
  /** A device drives its interrupt line. */
  set(m: Machine, src: number, on: boolean): void {
    const lv = on ? 1 : 0;
    if (this.level[src] === lv) return;
    m.touch(this);
    this.level[src] = lv;
    if (on && !(this.claimed & (1 << src))) this.pending |= 1 << src;
    if (!on) this.pending &= ~(1 << src);
    this.update(m);
  }
  update(m: Machine): void {
    m.harts.forEach((h, i) => {
      let hw = h.mipHw & ~(IP_MEI | IP_SEI);
      if (this.best(2 * i)) hw |= IP_MEI;
      if (this.best(2 * i + 1)) hw |= IP_SEI;
      m.setLines(h, hw);
    });
  }
  save(): unknown {
    return clone({ prio: this.prio, level: this.level, pending: this.pending, claimed: this.claimed, enable: this.enable, threshold: this.threshold });
  }
  load(s: unknown): void {
    Object.assign(this, clone(s as object));
  }
}

// ---------------------------------------------------------------- UART

/** A 16550 subset: RBR/THR, IER, IIR/FCR, LCR, MCR, LSR, MSR, SCR; no real baud rate. */
export class Uart implements Device {
  name = 'uart';
  base = MAP.UART;
  size = 0x100;
  out: number[] = [];
  rx: number[] = [];
  /** Input scheduled at model times: [time, byte]. */
  later: [number, number][] = [];
  ier = 0;
  lcr = 0;
  mcr = 0;
  scr = 0;
  dll = 0;
  dlm = 0;
  thri = false;
  onOutput?: (byte: number) => void;
  read(m: Machine, off: number): number {
    const dlab = this.lcr & 0x80;
    switch (off) {
      case 0:
        if (dlab) return this.dll;
        if (this.rx.length) {
          m.touch(this);
          const b = this.rx.shift()!;
          this.irq(m);
          return b;
        }
        return 0;
      case 1:
        return dlab ? this.dlm : this.ier;
      case 2: {
        let id = 0x01;
        if (this.ier & 1 && this.rx.length) id = 0x04;
        else if (this.ier & 2 && this.thri) {
          id = 0x02;
          m.touch(this);
          this.thri = false;
          this.irq(m);
        }
        return 0xc0 | id;
      }
      case 3:
        return this.lcr;
      case 4:
        return this.mcr;
      case 5:
        return 0x60 | (this.rx.length ? 1 : 0);
      case 6:
        return 0xb0;
      case 7:
        return this.scr;
    }
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    v &= 0xff;
    const dlab = this.lcr & 0x80;
    switch (off) {
      case 0:
        if (dlab) this.dll = v;
        else {
          this.out.push(v);
          this.onOutput?.(v);
          this.thri = true;
        }
        break;
      case 1:
        if (dlab) this.dlm = v;
        else {
          this.ier = v & 0x0f;
          if (v & 2) this.thri = true;
        }
        break;
      case 3:
        this.lcr = v;
        break;
      case 4:
        this.mcr = v;
        break;
      case 7:
        this.scr = v;
        break;
    }
    this.irq(m);
  }
  irq(m: Machine): void {
    m.plic.set(m, IRQ.UART, !!((this.ier & 1 && this.rx.length) || (this.ier & 2 && this.thri)));
  }
  /** Input typed now (or at a model time). */
  input(m: Machine, text: string | number[], at?: number): void {
    const bytes = typeof text === 'string' ? [...new TextEncoder().encode(text)] : text;
    m.touch(this);
    m.poke();
    if (at === undefined || at <= m.time) this.rx.push(...bytes);
    else {
      for (const b of bytes) this.later.push([at, b]);
      this.later.sort((a, b) => a[0] - b[0]);
    }
    this.irq(m);
  }
  advance(m: Machine, t: number): void {
    if (!this.later.length || this.later[0][0] > t) return;
    m.touch(this);
    while (this.later.length && this.later[0][0] <= t) this.rx.push(this.later.shift()![1]);
    this.irq(m);
  }
  next(): number {
    return this.later.length ? this.later[0][0] : Infinity;
  }
  text(): string {
    return new TextDecoder().decode(new Uint8Array(this.out));
  }
  save(): unknown {
    return clone({ out: this.out.length, rx: this.rx, later: this.later, ier: this.ier, lcr: this.lcr, mcr: this.mcr, scr: this.scr, dll: this.dll, dlm: this.dlm, thri: this.thri });
  }
  load(s: unknown): void {
    const o = clone(s as { out: number } & Record<string, unknown>);
    this.out.length = o.out;
    Object.assign(this, { ...o, out: this.out });
  }
}

// ---------------------------------------------------------------- keyboard

/** Key codes: ASCII for printable keys, 10 Enter, 8 Backspace, 27 Escape, 0x80–0x83 arrows left, right, up, down. */
export const KEY = { LEFT: 0x80, RIGHT: 0x81, UP: 0x82, DOWN: 0x83 } as const;

export class Keyboard implements Device {
  name = 'keyboard';
  base = MAP.KBD;
  size = 0x100;
  queue: number[] = [];
  later: [number, number][] = [];
  ctrl = 0;
  read(m: Machine, off: number): number {
    if (off === 0) {
      if (!this.queue.length) return 0;
      m.touch(this);
      const k = this.queue.shift()!;
      this.irq(m);
      return k;
    }
    if (off === 4) return (this.queue.length ? 1 : 0) | (Math.min(this.queue.length, 255) << 8);
    if (off === 8) return this.ctrl;
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    if (off !== 8) return;
    m.touch(this);
    this.ctrl = v & 1;
    this.irq(m);
  }
  irq(m: Machine): void {
    m.plic.set(m, IRQ.KBD, !!(this.ctrl & 1 && this.queue.length));
  }
  press(m: Machine, codes: number | number[] | string, at?: number): void {
    const list = typeof codes === 'string' ? [...codes].map((c) => c.charCodeAt(0)) : typeof codes === 'number' ? [codes] : codes;
    m.touch(this);
    m.poke();
    if (at === undefined || at <= m.time) this.queue.push(...list);
    else {
      for (const c of list) this.later.push([at, c]);
      this.later.sort((a, b) => a[0] - b[0]);
    }
    this.irq(m);
  }
  advance(m: Machine, t: number): void {
    if (!this.later.length || this.later[0][0] > t) return;
    m.touch(this);
    while (this.later.length && this.later[0][0] <= t) this.queue.push(this.later.shift()![1]);
    this.irq(m);
  }
  next(): number {
    return this.later.length ? this.later[0][0] : Infinity;
  }
  save(): unknown {
    return clone({ queue: this.queue, later: this.later, ctrl: this.ctrl });
  }
  load(s: unknown): void {
    Object.assign(this, clone(s as object));
  }
}

// ---------------------------------------------------------------- GPIO and the peripherals of module 23

/** Pins of the peripherals. */
export const PIN = { LED: 0, BUZZER: 1, COIL_A: 4, COIL_B: 5, COIL_C: 6, COIL_D: 7, SERVO: 8, ZERO: 16, BUTTON: 17 } as const;

/** Half-steps per revolution of the stepper (200 full steps of 1.8°). */
export const STEPPER_HALF_STEPS = 400;
/** The shortest time between two half-steps the rotor can follow, in ticks (microseconds). */
export const STEPPER_MIN_TICKS = 1000;
const LED_TAU = 10_000;

interface Pwm {
  period: number;
  duty: number;
  ctrl: number;
  start: number;
}

export class Gpio implements Device {
  name = 'gpio';
  base = MAP.GPIO;
  size = 0x100;
  out = 0;
  inputs = 0;
  irqEn = 0;
  irqPend = 0;
  pwm: Pwm = { period: 0, duty: 0, ctrl: 0, start: 0 };
  /** The LED: level and its smoothed brightness (the eye averages over about 10 ms). */
  led = { level: 0, b: 0, t: 0 };
  /** Rising edges of the buzzer pin (software tone) and the log of tones. */
  buzz = { edges: [] as number[], tones: [] as { t: number; hz: number }[] };
  /** The stepper: rotor position in half-steps, commanded moves, missed steps, conflicting coil patterns. */
  stepper = { pos: 0, last: -Infinity, moves: 0, missed: 0, stalls: 0 };
  /** The servo: the last pulse width in ticks and the angle it sets. */
  servo = { rise: -1, width: 0, angle: -1 };

  private pinLevel(bit: number): number {
    if (this.pwm.ctrl & 1 && ((this.pwm.ctrl >> 8) & 31) === bit) return this.pwm.duty > 0 ? 1 : 0;
    return (this.out >>> bit) & 1;
  }
  read(m: Machine, off: number): number {
    switch (off) {
      case 0x00:
        return this.out;
      case 0x04:
        return this.inputLevels(m);
      case 0x10:
        return this.irqEn;
      case 0x14:
        return this.irqPend;
      case 0x20:
        return this.pwm.period;
      case 0x24:
        return this.pwm.duty;
      case 0x28:
        return this.pwm.ctrl;
    }
    return 0;
  }
  inputLevels(m: Machine): number {
    const zero = ((this.stepper.pos % STEPPER_HALF_STEPS) + STEPPER_HALF_STEPS) % STEPPER_HALF_STEPS === 0 ? 1 : 0;
    void m;
    return (this.inputs & ~(1 << PIN.ZERO)) | (zero << PIN.ZERO);
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    const now = m.now();
    const before = this.inputLevels(m);
    switch (off) {
      case 0x00:
        this.setOut(m, v, now);
        break;
      case 0x08:
        this.setOut(m, this.out | v, now);
        break;
      case 0x0c:
        this.setOut(m, this.out & ~v, now);
        break;
      case 0x10:
        this.irqEn = v;
        break;
      case 0x14:
        this.irqPend &= ~v;
        break;
      case 0x20:
      case 0x24:
      case 0x28: {
        const p = this.pwm;
        const was = p.ctrl & 1 ? (p.ctrl >> 8) & 31 : -1;
        if (off === 0x20) p.period = v >>> 0;
        else if (off === 0x24) p.duty = v >>> 0;
        else {
          if (v & 1 && !(p.ctrl & 1)) p.start = now;
          p.ctrl = v & 0x1f01;
        }
        const pin = p.ctrl & 1 ? (p.ctrl >> 8) & 31 : -1;
        // The pin the generator leaves goes back to the level of OUT.
        if (was !== pin && was === PIN.BUZZER) this.tone(now, 0);
        if (was !== pin && was === PIN.LED) this.ledTo(now, (this.out >>> PIN.LED) & 1);
        if (pin >= 0) this.pwmChanged(now);
        break;
      }
    }
    this.edges(m, before);
  }
  /** Inputs driven from outside (a button, a test). */
  setInput(m: Machine, pin: number, level: boolean): void {
    m.touch(this);
    m.poke();
    const before = this.inputLevels(m);
    if (level) this.inputs |= 1 << pin;
    else this.inputs &= ~(1 << pin);
    this.edges(m, before);
  }
  private edges(m: Machine, before: number): void {
    const rising = this.inputLevels(m) & ~before;
    if (rising & this.irqEn) this.irqPend |= rising & this.irqEn;
    m.plic.set(m, IRQ.GPIO, (this.irqPend & this.irqEn) !== 0);
  }
  private pwmChanged(now: number): void {
    const p = this.pwm;
    const pin = (p.ctrl >> 8) & 31;
    const on = p.ctrl & 1 && p.period > 0;
    if (pin === PIN.BUZZER) this.tone(now, on && p.duty > 0 && p.duty < p.period ? 1e6 / p.period : 0);
    if (pin === PIN.LED) this.ledTo(now, on ? Math.min(1, p.duty / p.period) : (this.out >>> PIN.LED) & 1);
    if (pin === PIN.SERVO && on) this.servoWidth(p.duty);
  }
  private tone(t: number, hz: number): void {
    const last = this.buzz.tones[this.buzz.tones.length - 1];
    const r = Math.round(hz * 10) / 10;
    if (last && Math.abs(last.hz - r) <= Math.max(0.5, r * 0.005)) return;
    if (this.buzz.tones.length >= 1000) this.buzz.tones.shift();
    this.buzz.tones.push({ t, hz: r });
  }
  private ledTo(t: number, level: number): void {
    const l = this.led;
    l.b = l.level + (l.b - l.level) * Math.exp(-(t - l.t) / LED_TAU);
    l.t = t;
    l.level = level;
  }
  brightness(t: number): number {
    const l = this.led;
    return l.level + (l.b - l.level) * Math.exp(-(t - l.t) / LED_TAU);
  }
  private servoWidth(w: number): void {
    this.servo.width = w;
    if (w >= 500 && w <= 2500) this.servo.angle = Math.round(((w - 500) / 2000) * 1800) / 10;
  }
  private setOut(m: Machine, v: number, now: number): void {
    const old = this.out;
    this.out = v;
    const changed = old ^ v;
    if (!changed) return;
    const pwmPin = this.pwm.ctrl & 1 ? (this.pwm.ctrl >> 8) & 31 : -1;
    if ((changed >> PIN.LED) & 1 && pwmPin !== PIN.LED) this.ledTo(now, (v >> PIN.LED) & 1);
    if ((changed >> PIN.BUZZER) & 1 && pwmPin !== PIN.BUZZER && (v >> PIN.BUZZER) & 1) {
      const e = this.buzz.edges;
      e.push(now);
      if (e.length > 9) e.shift();
      if (e.length >= 3) this.tone(now, 1e6 / ((e[e.length - 1] - e[0]) / (e.length - 1)));
    }
    if ((changed >> PIN.SERVO) & 1 && pwmPin !== PIN.SERVO) {
      if ((v >> PIN.SERVO) & 1) this.servo.rise = now;
      else if (this.servo.rise >= 0) this.servoWidth(now - this.servo.rise);
    }
    if (changed & (0xf << PIN.COIL_A)) this.stepTo(m, (v >> PIN.COIL_A) & 0xf, now);
  }
  /** Moves the rotor towards the field of the energised coils. */
  private stepTo(m: Machine, coils: number, now: number): void {
    void m;
    const s = this.stepper;
    const phases: Record<number, number> = { 1: 0, 3: 1, 2: 2, 6: 3, 4: 4, 12: 5, 8: 6, 9: 7 };
    if (!coils) return;
    const e = phases[coils];
    if (e === undefined) {
      s.stalls++;
      return;
    }
    const cur = ((s.pos % 8) + 8) % 8;
    let d = (e - cur + 8) % 8;
    if (d === 0) return;
    if (d === 4) {
      // The field pulls from the opposite side: the rotor shakes in place.
      s.stalls++;
      return;
    }
    if (d > 4) d -= 8;
    s.moves++;
    if (now - s.last < STEPPER_MIN_TICKS * Math.abs(d)) {
      s.missed++;
      return;
    }
    s.pos += d;
    s.last = now;
  }
  /** The measured frequency on the buzzer pin now, in hertz, or 0. */
  buzzerHz(): number {
    const t = this.buzz.tones;
    return t.length ? t[t.length - 1].hz : 0;
  }
  angle(): number {
    return ((((this.stepper.pos % STEPPER_HALF_STEPS) + STEPPER_HALF_STEPS) % STEPPER_HALF_STEPS) * 360) / STEPPER_HALF_STEPS;
  }
  pins(): number {
    let v = this.out;
    const pin = (this.pwm.ctrl >> 8) & 31;
    if (this.pwm.ctrl & 1) v = (v & ~(1 << pin)) | (this.pinLevel(pin) << pin);
    return v >>> 0;
  }
  save(): unknown {
    return clone({ out: this.out, inputs: this.inputs, irqEn: this.irqEn, irqPend: this.irqPend, pwm: this.pwm, led: this.led, buzz: this.buzz, stepper: this.stepper, servo: this.servo });
  }
  load(s: unknown): void {
    Object.assign(this, clone(s as object));
  }
}

// ---------------------------------------------------------------- DMA

/** Copies LEN bytes from SRC to DST at four bytes per tick, then raises its interrupt if asked. */
export class Dma implements Device {
  name = 'dma';
  base = MAP.DMA;
  size = 0x100;
  src = 0;
  dst = 0;
  len = 0;
  ctrl = 0;
  busy = false;
  done = false;
  start = 0;
  copied = 0;
  transfers = 0;
  read(_m: Machine, off: number): number {
    switch (off) {
      case 0x00:
        return this.src;
      case 0x04:
        return this.dst;
      case 0x08:
        return this.len;
      case 0x0c:
        return this.ctrl;
      case 0x10:
        return (this.busy ? 1 : 0) | (this.done ? 2 : 0);
      case 0x14:
        return this.copied;
    }
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    switch (off) {
      case 0x00:
        if (!this.busy) this.src = v;
        break;
      case 0x04:
        if (!this.busy) this.dst = v;
        break;
      case 0x08:
        if (!this.busy) this.len = v >>> 0;
        break;
      case 0x0c:
        this.ctrl = v & 2;
        if (v & 1 && !this.busy) {
          this.busy = true;
          this.done = false;
          this.start = m.now();
          this.copied = 0;
          if (!this.len) this.finish(m);
        }
        break;
      case 0x10:
        if (v & 2) this.done = false;
        break;
    }
    m.plic.set(m, IRQ.DMA, this.done && (this.ctrl & 2) !== 0);
  }
  private finish(m: Machine): void {
    this.busy = false;
    this.done = true;
    this.transfers++;
    m.plic.set(m, IRQ.DMA, (this.ctrl & 2) !== 0);
  }
  advance(m: Machine, t: number): void {
    if (!this.busy) return;
    const want = Math.min(this.len, Math.max(0, (t - this.start) * 4));
    if (want <= this.copied) return;
    m.touch(this);
    for (let i = this.copied; i < want; i++) {
      const b = m.physRead((this.src + i) | 0);
      if (b < 0 || !m.physWrite((this.dst + i) | 0, b)) {
        // A transfer that reaches an address without memory stops there.
        this.len = i;
        break;
      }
    }
    this.copied = Math.min(want, this.len);
    if (this.copied >= this.len) this.finish(m);
  }
  next(): number {
    return this.busy ? this.start + Math.ceil(this.len / 4) : Infinity;
  }
  save(): unknown {
    return clone({ src: this.src, dst: this.dst, len: this.len, ctrl: this.ctrl, busy: this.busy, done: this.done, start: this.start, copied: this.copied, transfers: this.transfers });
  }
  load(s: unknown): void {
    Object.assign(this, clone(s as object));
  }
}

// ---------------------------------------------------------------- framebuffer

/** The 16 colours of the default palette (0x00RRGGBB), the classic CGA set. */
export const PALETTE = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555, 0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
];
export const FB_BYTES = 128 * 96;

/** Framebuffer control: MODE (0 off, 1 64×64 one bit per pixel, 2 128×96 one palette index per pixel), PRESENT, FRAMES, PALETTE. */
export class FbCtl implements Device {
  name = 'fbctl';
  base = MAP.FBCTL;
  size = 0x100;
  mode = 0;
  frames = 0;
  palette = [...PALETTE];
  read(_m: Machine, off: number): number {
    if (off === 0) return this.mode;
    if (off === 4 || off === 8) return this.frames;
    if (off >= 0x40 && off < 0x80) return this.palette[(off - 0x40) >> 2];
    return 0;
  }
  write(m: Machine, off: number, _s: number, v: number): void {
    m.touch(this);
    if (off === 0) this.mode = v >= 0 && v <= 2 ? v : 0;
    else if (off === 8) this.frames++;
    else if (off >= 0x40 && off < 0x80) this.palette[(off - 0x40) >> 2] = v & 0xffffff;
  }
  save(): unknown {
    return { mode: this.mode, frames: this.frames, palette: [...this.palette] };
  }
  load(s: unknown): void {
    Object.assign(this, clone(s as object));
  }
}
