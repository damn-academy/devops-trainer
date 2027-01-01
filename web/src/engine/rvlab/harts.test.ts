// The A extension and several harts: LR/SC, AMOs, reservations broken by
// another hart's store, and the interleaving that depends only on the seed.

import { describe, expect, it } from 'vitest';
import { assemble, loadProgram } from './asm';
import { demoById } from './demos';
import { Machine } from './machine';
import { runAsm, reg } from './testutil';

function runDemo(id: string, seed: number, quantum?: number) {
  const d = demoById(id)!;
  const m = new Machine({ ...d.config, seed, quantum });
  loadProgram(m, assemble(d.source));
  m.run(1_000_000);
  return m;
}

describe('rvlab atomics and harts', () => {
  it('does every AMO and an LR/SC pair on one hart', () => {
    const { m } = runAsm(`
      la a0, v
      li t0, 5
      amoadd.w a1, t0, (a0)    # a1 = 10, v = 15
      li t0, -20
      amomin.w a2, t0, (a0)    # a2 = 15, v = -20
      li t0, 3
      amomaxu.w a3, t0, (a0)   # unsigned: -20 is larger, v stays
      amoswap.w a4, t0, (a0)   # a4 = -20, v = 3
      lr.w a5, (a0)
      addi a5, a5, 1
      sc.w a6, a5, (a0)        # succeeds: a6 = 0, v = 4
      sc.w a7, a5, (a0)        # no reservation: a7 = 1
      lw s0, 0(a0)
      ebreak
      .data
v:    .word 10`);
    expect([reg(m, 11), reg(m, 12), reg(m, 13), reg(m, 14), reg(m, 16), reg(m, 17), reg(m, 8)]).toEqual([10, 15, -20, -20, 0, 1, 4]);
  });

  it('loses increments without atomics and keeps all of them with amoadd.w', () => {
    const race = runDemo('race', 7);
    const atomic = runDemo('atomic', 7);
    expect(atomic.halted).toMatchObject({ reason: 'exit', code: 2000 });
    expect(race.halted?.reason).toBe('exit');
    expect(race.halted!.code).toBeLessThan(2000);
    expect(race.halted!.code).toBeGreaterThan(1000);
  });

  it('gives the same interleaving for the same seed and another one for another seed', () => {
    const a = runDemo('race', 11).halted!.code;
    const b = runDemo('race', 11).halted!.code;
    const others = [1, 2, 3, 4, 5].map((s) => runDemo('race', s).halted!.code);
    expect(a).toBe(b);
    expect(new Set([a, ...others]).size).toBeGreaterThan(1);
    expect(runDemo('race', 3, 1).halted!.code).toBe(runDemo('race', 3, 1).halted!.code);
  });

  it('fails an SC when another hart wrote the reserved word in between', () => {
    const src = `
      csrr t0, mhartid
      la a0, v
      bnez t0, other
      lr.w a1, (a0)
      la a2, flag
      li t1, 1
      sw t1, 0(a2)          # let hart 1 write
1:    lw t1, 4(a2)
      beqz t1, 1b           # wait until it has
      sc.w a3, a1, (a0)     # must fail
      mv a0, a3
      li a7, 93
      ecall
other:
      la a2, flag
2:    lw t1, 0(a2)
      beqz t1, 2b
      li t1, 99
      sw t1, 0(a0)          # store to the reserved word
      li t1, 1
      sw t1, 4(a2)
3:    wfi
      j 3b
      .data
v:    .word 0
flag: .word 0, 0`;
    for (const seed of [1, 2, 3]) {
      const m = new Machine({ harts: 2, seed });
      loadProgram(m, assemble(src));
      m.run(100_000);
      expect(m.halted).toMatchObject({ reason: 'exit', code: 1 });
    }
  });

  it('starts every hart at the entry with its own mhartid', () => {
    const { m } = runAsm(`csrr a0, mhartid\n1: wfi\nj 1b`, { harts: 4, idle: 'wait' });
    expect(m.harts.map((h) => h.x[10])).toEqual([0, 1, 2, 3]);
  });
});
