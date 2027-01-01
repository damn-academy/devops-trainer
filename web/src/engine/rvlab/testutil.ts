// Helpers for the engine's tests: assemble a program into a fresh machine.

import { expect } from 'vitest';
import { assemble, loadProgram, type AsmResult } from './asm';
import { Machine, type MachineConfig } from './machine';

export function boot(src: string, cfg: MachineConfig = {}): { m: Machine; r: AsmResult } {
  const r = assemble(src);
  expect(r.errors.map((e) => `${e.line}: ${e.msg.en}`)).toEqual([]);
  const m = new Machine(cfg);
  loadProgram(m, r);
  return { m, r };
}

export function runAsm(src: string, cfg: MachineConfig = {}, limit = 1_000_000): { m: Machine; r: AsmResult } {
  const b = boot(src, cfg);
  b.m.run(limit);
  return b;
}

export const reg = (m: Machine, n: number, hart = 0) => m.harts[hart].x[n];

/** Switches the machine off through the power device (works with a trap handler installed). */
export const OFF = `li t6, 0x100000
      li t5, 0x5555
      sw t5, 0(t6)`;
