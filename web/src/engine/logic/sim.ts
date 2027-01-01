// What the event and cycle modes have in common: setting inputs and
// switches, reading any net by the name of an endpoint, the devices (LEDs,
// displays, keyboard, framebuffer) and the bus conflicts of the moment.

import type { Bi } from '../../core/i18n';
import type { Netlist } from './flatten';
import { Op } from './primitives';
import type { Program } from './program';
import { LogicError, type Mode, type Val } from './types';
import { hash32 } from '../code/rng';
import { maskOf, parseVal } from './values';

export interface Conflict {
  time: number;
  net: string;
  /** Parts that drive the net with different values. */
  drivers: string[];
  message: Bi;
}

export interface Oscillation {
  /** Parts of the ring, in order around it. */
  ring: string[];
  message: Bi;
}

export interface SettleResult {
  stable: boolean;
  time: number;
  events: number;
  oscillation?: Oscillation;
  conflicts: Conflict[];
}

export interface Simulator {
  readonly mode: Mode;
  readonly nl: Netlist;
  /** Sets a top-level input, a switch or a button (by part path). */
  set(name: string, value: number | string | Val): void;
  /** The value of a top-level port, a net by endpoint (`g1.y`) or a part's output. */
  get(name: string): Val;
  /** Brings the circuit to rest after input changes. */
  settle(): SettleResult;
  /** `n` clock periods: every clock goes to 1 and back to 0. */
  tick(n?: number): SettleResult;
  /** Queues key codes for a keyboard port. */
  type(part: string, codes: number[]): void;
  /** State of the output devices. */
  devices(): DeviceState[];
  framebuffer(part: string): { w: number; h: number; px: Uint8Array; hash: string } | undefined;
  /** Reads a memory word of a ROM or RAM part. */
  peek(part: string, addr: number): Val;
  poke(part: string, addr: number, value: number): void;
  /** Bus conflicts present at this moment. */
  activeConflicts(): Conflict[];
}

export type DeviceState =
  | { part: string; type: 'led' | 'lamp'; on: boolean | null }
  | { part: string; type: 'seg7'; segments: (boolean | null)[] }
  | { part: string; type: 'hex'; digit: string | null }
  | { part: string; type: 'framebuffer'; hash: string };

export const bi = (ru: string, en: string): Bi => ({ ru, en });

export class SimBase {
  readonly clockSlots = new Set<number>();
  constructor(readonly nl: Netlist, readonly P: Program, clocks: string[]) {
    nl.cells.forEach((c, i) => { if (c.type === 'clock') this.clockSlots.add(P.cellSlot[i]); });
    nl.inputs.forEach((p, i) => { if (clocks.includes(p.name)) this.clockSlots.add(P.inputSlot[i]); });
  }

  /** The driver slot behind an input name or a source part, or -1. */
  sourceSlot(name: string): number {
    const k = this.nl.inputs.findIndex((p) => p.name === name);
    if (k >= 0) return this.P.inputSlot[k];
    const ci = this.nl.cells.findIndex((c) => c.path === name);
    if (ci >= 0 && this.P.cellSlot[ci] >= 0) return this.P.cellSlot[ci];
    throw new LogicError({ code: 'no-input', message: bi(`В схеме нет входа или переключателя ${name}.`, `The circuit has no input or switch ${name}.`) });
  }

  netOf(name: string): number {
    const top = [...this.nl.inputs, ...this.nl.outputs].find((p) => p.name === name);
    if (top) return top.net;
    let n = this.nl.where.get(name);
    if (n === undefined) {
      const c = this.nl.cells.find((x) => x.path === name);
      const k = c ? c.ports.findIndex((p) => p.dir === 'out') : -1;
      if (c && k >= 0) n = c.nets[k];
    }
    if (n === undefined) throw new LogicError({ code: 'no-net', message: bi(`В схеме нет провода ${name}.`, `The circuit has no wire ${name}.`) });
    return n;
  }

  writeSlot(slot: number, value: number | string | Val): boolean {
    const w = this.P.slotWidth[slot];
    const x = typeof value === 'object' ? value : parseVal(value, w);
    const v = x.v & maskOf(w);
    const d = x.d & maskOf(w);
    if (this.P.V[slot] === v && this.P.D[slot] === d) return false;
    this.P.V[slot] = v;
    this.P.D[slot] = d;
    return true;
  }

  read(net: number): Val {
    return { v: this.P.V[net] >>> 0, d: this.P.D[net] >>> 0 };
  }

  cellIndex(part: string, kinds: string[]): number {
    const i = this.nl.cells.findIndex((c) => c.path === part && kinds.includes(c.type));
    if (i < 0) throw new LogicError({ code: 'no-part', message: bi(`В схеме нет элемента ${part} нужного типа.`, `The circuit has no part ${part} of the needed kind.`) });
    return i;
  }

  type(part: string, codes: number[]) {
    const ci = this.cellIndex(part, ['keyboard']);
    this.P.kbd[this.P.kbdCell.indexOf(ci)].push(...codes.map((x) => x & 255));
    this.kbdChanged(ci);
  }

  /** Re-evaluates a keyboard after its queue changed (event mode overrides). */
  protected kbdChanged(_ci: number) {}

  framebuffer(part: string) {
    const ci = this.nl.cells.findIndex((c) => c.path === part && c.type === 'framebuffer');
    if (ci < 0) return undefined;
    const f = this.P.fb[this.P.fbCell.indexOf(ci)];
    return { ...f, hash: frameHash(f.px) };
  }

  memOffset(part: string): { off: number; size: number } {
    const ci = this.cellIndex(part, ['rom', 'ram']);
    const at = this.P.opAt[this.P.cellOp[ci]];
    const aw = typeof this.nl.cells[ci].part.params?.addr === 'number' ? (this.nl.cells[ci].part.params!.addr as number) : 4;
    return { off: this.P.code[at + 5], size: 1 << aw };
  }

  peek(part: string, addr: number): Val {
    const { off, size } = this.memOffset(part);
    const k = off + (addr % size);
    return { v: this.P.memV[k] >>> 0, d: this.P.memD[k] >>> 0 };
  }

  poke(part: string, addr: number, value: number) {
    const { off, size } = this.memOffset(part);
    this.P.memV[off + (addr % size)] = value | 0;
    this.P.memD[off + (addr % size)] = -1;
  }

  devices(): DeviceState[] {
    const out: DeviceState[] = [];
    const bit = (net: number): boolean | null => (this.P.D[net] & 1 ? (this.P.V[net] & 1) === 1 : null);
    this.nl.cells.forEach((c) => {
      if (c.type === 'led' || c.type === 'lamp') out.push({ part: c.path, type: c.type, on: bit(c.nets[0]) });
      else if (c.type === 'seg7') out.push({ part: c.path, type: 'seg7', segments: c.nets.map(bit) });
      else if (c.type === 'hex') {
        const n = c.nets[0];
        out.push({ part: c.path, type: 'hex', digit: (this.P.D[n] & 15) === 15 ? (this.P.V[n] & 15).toString(16).toUpperCase() : null });
      } else if (c.type === 'framebuffer') out.push({ part: c.path, type: 'framebuffer', hash: this.framebuffer(c.path)!.hash });
    });
    return out;
  }

  activeConflicts(): Conflict[] {
    return this.currentConflicts(0);
  }

  /** Bus conflicts present now. */
  currentConflicts(time: number): Conflict[] {
    const out: Conflict[] = [];
    const P = this.P;
    for (let op = 0; op < P.opAt.length; op++) {
      if (P.opCell[op] >= 0) continue;
      const k = P.code[P.opAt[op] + 4];
      if (P.conflicts[k]) out.push(this.describeConflict(P.resolveNet[op], time));
    }
    return out;
  }

  describeConflict(net: number, time: number): Conflict {
    const P = this.P;
    const name = this.nl.nets[net].name;
    const drivers: string[] = [];
    for (const s of P.drivers[net]) {
      if (P.D[s] === 0 && P.V[s] === 0) continue; // this driver is off (Z)
      drivers.push(this.driverName(net, s));
    }
    const list = drivers.join(', ');
    return {
      time, net: name, drivers,
      message: bi(
        `На шине ${name} одновременно пишут ${list}, и они выставляют разные значения. Такое столкновение даёт неизвестное значение, а в настоящей схеме — ток через оба выхода. Включайте буферы с третьим состоянием так, чтобы шину в каждый момент вёл только один источник.`,
        `Bus ${name} is driven at once by ${list} with different values. The collision gives an unknown value, and in a real circuit a current through both outputs. Enable the tri-state buffers so that only one source drives the bus at any moment.`,
      ),
    };
  }

  driverName(net: number, slot: number): string {
    const k = this.nl.inputs.findIndex((_, i) => this.P.inputSlot[i] === slot);
    if (k >= 0) return this.nl.inputs[k].name;
    for (let ci = 0; ci < this.nl.cells.length; ci++) {
      const c = this.nl.cells[ci];
      if (this.P.cellSlot[ci] === slot) return c.path;
      const op = this.P.cellOp[ci];
      if (op < 0) continue;
      const at = this.P.opAt[op];
      const nIn = this.P.code[at + 2];
      const nOut = this.P.code[at + 3];
      for (let j = 0; j < nOut; j++) {
        const o = this.P.code[at + 6 + nIn + j];
        if (o === slot || this.P.realOf[o] === slot) return c.path;
      }
    }
    return this.nl.nets[net].name;
  }
}

/** A short stable hash of a frame (hex). */
export function frameHash(px: Uint8Array): string {
  let s = '';
  for (let i = 0; i < px.length; i++) s += String.fromCharCode(px[i] + 48);
  return hash32(s).toString(16).padStart(8, '0');
}

export const SEQ_CLOCK_INPUT: Partial<Record<number, number>> = { [Op.DFF]: 1, [Op.RAM]: 3, [Op.KBD]: 1, [Op.FB]: 4 };
export const DEFAULT_CLOCKS = ['clk', 'clock', 'CLK'];
