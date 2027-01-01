// The instruction set: arithmetic, M, branches and jumps, loads and stores,
// misaligned accesses, and a real program (a sieve) end to end.

import { describe, expect, it } from 'vitest';
import { runAsm, reg } from './testutil';

describe('rvlab RV32IM', () => {
  it('computes with every ALU and M instruction like the specification says', () => {
    const { m } = runAsm(`
      li t0, -7
      li t1, 3
      add a0, t0, t1      # -4
      sub a1, t0, t1      # -10
      sll a2, t1, t1      # 24
      slt a3, t0, t1      # 1
      sltu a4, t0, t1     # 0
      srl a5, t0, t1
      sra a6, t0, t1      # -1
      mul s2, t0, t1      # -21
      mulh s3, t0, t1     # -1
      mulhu s4, t0, t1    # 2
      mulhsu s5, t0, t1   # -1
      div s6, t0, t1      # -2
      rem s7, t0, t1      # -1
      divu s8, t0, t1
      remu s9, t0, t1
      li t2, 0
      div s10, t0, t2     # -1
      rem s11, t0, t2     # -7
      li t3, 0x80000000
      li t4, -1
      div t5, t3, t4      # overflow: 0x80000000
      rem t6, t3, t4      # 0
      ebreak`);
    const x = (n: number) => reg(m, n);
    expect([x(10), x(11), x(12), x(13), x(14)]).toEqual([-4, -10, 24, 1, 0]);
    expect(x(15) >>> 0).toBe((0xfffffff9 >>> 3) >>> 0);
    expect(x(16)).toBe(-1);
    expect([x(18), x(19), x(20), x(21), x(22), x(23)]).toEqual([-21, -1, 2, -1, -2, -1]);
    expect(x(24) >>> 0).toBe(Math.floor(0xfffffff9 / 3));
    expect(x(25) >>> 0).toBe(0xfffffff9 % 3);
    expect([x(26), x(27)]).toEqual([-1, -7]);
    expect([x(30) >>> 0, x(31)]).toEqual([0x80000000, 0]);
    expect(m.halted?.reason).toBe('ebreak');
  });

  it('keeps x0 at zero and follows branches, jal and jalr', () => {
    const { m } = runAsm(`
      addi x0, x0, 5
      li a0, 0
      li a1, 10
loop: addi a0, a0, 1
      blt a0, a1, loop
      jal ra, f
      j end
f:    addi a2, a0, 100
      jalr zero, 0(ra)
end:  ebreak`);
    expect([reg(m, 0), reg(m, 10), reg(m, 12)]).toEqual([0, 10, 110]);
  });

  it('loads and stores bytes, halves and words, aligned or not', () => {
    const { m, r } = runAsm(`
      la a0, buf
      li t0, 0x81828384
      sw t0, 0(a0)
      lb a1, 0(a0)
      lbu a2, 0(a0)
      lh a3, 2(a0)
      lhu a4, 2(a0)
      sw t0, 5(a0)        # misaligned store
      lw a5, 5(a0)        # misaligned load
      sh t0, 11(a0)
      lhu a6, 11(a0)
      ebreak
      .data
buf:  .space 16`);
    expect([reg(m, 11), reg(m, 12), reg(m, 13), reg(m, 14)]).toEqual([-124, 0x84, -32382, 0x8182]);
    expect(reg(m, 15) >>> 0).toBe(0x81828384);
    expect(reg(m, 16)).toBe(0x8384);
    expect(m.peek(r.symbols.buf + 5)! >>> 0).toBe(0x81828384);
  });

  it('raises an exception on a misaligned access when the machine is configured to', () => {
    const { m } = runAsm(`li a0, 0x80001001\nlw a1, 0(a0)`, { misaligned: false });
    expect(m.halted).toMatchObject({ reason: 'trap', cause: 4, tval: 0x80001001 | 0 });
  });

  it('runs a sieve of Eratosthenes and counts the primes below 1000', () => {
    const { m } = runAsm(`
      .equ N, 1000
      la s0, flags
      li s1, 2
      li a0, 0
outer: li t0, N
      bge s1, t0, done
      add t1, s0, s1
      lbu t2, 0(t1)
      bnez t2, next
      addi a0, a0, 1
      mul t3, s1, s1
inner: bge t3, t0, next
      add t4, s0, t3
      li t5, 1
      sb t5, 0(t4)
      add t3, t3, s1
      j inner
next: addi s1, s1, 1
      j outer
done: li a7, 93
      ecall
      .data
flags: .space N`);
    expect(m.halted).toMatchObject({ reason: 'exit', code: 168 });
  });
});
