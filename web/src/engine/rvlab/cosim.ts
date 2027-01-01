// The reference side of co-simulation `cpu.rv32.v1` in the shape the logic
// simulator's harness calls (`Rv32Reference` in engine/logic/cosim.ts): the
// program image sits at address 0, `step()` retires one instruction and
// reports the register and memory write. The type is repeated here instead of
// imported, so the two engines do not depend on each other.

import { disasm } from './disasm';
import { Machine, type MachineConfig } from './machine';

export interface Rv32RetireRecord {
  pc: number;
  insn: number;
  rd: number;
  value: number;
  memWrite: { addr: number; value: number; size: 1 | 2 | 4 } | null;
}

export interface Rv32ReferenceImpl {
  reset(image: Uint8Array, entry: number): void;
  step(): Rv32RetireRecord;
  disasm(insn: number, pc: number): string;
  /** The machine behind the reference, for views and facts. */
  readonly machine: Machine;
}

/** Raised by `step()` after the program has stopped the reference machine. */
export class RvlabStoppedError extends Error {
  constructor(readonly pc: number) {
    super(`rvlab: the reference machine stopped at 0x${(pc >>> 0).toString(16)}`);
  }
}

/**
 * An RV32IMA reference with RAM at address 0 (at most 1 MiB). Exceptions
 * follow the machine's rules: with `mtvec` at 0 the reference stops, and the
 * next `step()` throws `RvlabStoppedError`.
 */
export function rv32Reference(config: Omit<MachineConfig, 'ramBase' | 'harts'> = {}): Rv32ReferenceImpl {
  let m = new Machine({ ...config, ramBase: 0 });
  return {
    get machine() {
      return m;
    },
    reset(image, entry) {
      m = new Machine({ ...config, ramBase: 0 });
      m.loadBytes(0, image);
      m.setEntry(entry);
    },
    step() {
      const r = m.retire();
      if (!r) throw new RvlabStoppedError(m.harts[0].pc);
      return { pc: r.pc, insn: r.instruction, rd: r.rd, value: r.rdValue, memWrite: r.memWrite ?? null };
    },
    disasm(insn, pc) {
      return disasm(insn, pc) ?? `.word 0x${(insn >>> 0).toString(16).padStart(8, '0')}`;
    },
  };
}
