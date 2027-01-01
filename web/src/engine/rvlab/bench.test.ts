// Speed of the interpreter. Skipped unless RVLAB_BENCH=1; prints
// instructions per second for a mix of ALU, memory and branch work (a sieve
// and a checksum loop), for four harts, and for the step mode.

import { describe, expect, it } from 'vitest';
import { assemble, loadProgram } from './asm';
import { Machine } from './machine';

const WORK = `
      .equ N, 200000
again:
      la s0, flags
      li t0, 0
      li t1, N
clear: add t2, s0, t0
      sb zero, 0(t2)
      addi t0, t0, 1
      blt t0, t1, clear
      li s1, 2
      li a0, 0
outer: bge s1, t1, sum
      add t2, s0, s1
      lbu t3, 0(t2)
      bnez t3, next
      addi a0, a0, 1
      mul t4, s1, s1
inner: bge t4, t1, next
      add t5, s0, t4
      li t6, 1
      sb t6, 0(t5)
      add t4, t4, s1
      j inner
next: addi s1, s1, 1
      j outer
sum:  li t0, 0
      li a1, 0
2:    lw t2, 0(s0)
      xor a1, a1, t2
      slli a1, a1, 1
      addi s0, s0, 4
      addi t0, t0, 4
      blt t0, t1, 2b
      j again
      .data
flags: .space N`;

function mips(harts: number, steps: number, journal = false): number {
  const m = new Machine({ harts, ramSize: 4 << 20 });
  loadProgram(m, assemble(WORK));
  if (journal) m.setJournal(1000);
  m.run(1_000_000); // warm up
  const t0 = performance.now();
  const r = m.run(steps);
  const dt = (performance.now() - t0) / 1000;
  return r.steps / dt / 1e6;
}

describe.skipIf(!process.env.RVLAB_BENCH)('rvlab speed', () => {
  it('measures instructions per second', () => {
    const runs = [1, 2, 3].map(() => mips(1, 100_000_000));
    const four = mips(4, 40_000_000);
    const step = mips(1, 200_000, true);
    console.log(`rvlab: one hart ${runs.map((x) => x.toFixed(1)).join(', ')} M instr/s; four harts ${four.toFixed(1)} M instr/s; journal/step mode ${step.toFixed(2)} M instr/s`);
    expect(Math.max(...runs)).toBeGreaterThan(1);
  }, 120_000);
});
