// Privilege modes, CSRs, exceptions, delegation and interrupts: the timer,
// software interrupts and external interrupts through the PLIC.

import { describe, expect, it } from 'vitest';
import { explainHalt, explainTrap } from './explain';
import { OFF, boot, runAsm, reg } from './testutil';

// Drops from M to U at label `user`, with a handler at `mhandler`.
const TO_USER = `
      la t0, mhandler
      csrw mtvec, t0
      li t0, 0x1800
      csrc mstatus, t0      # MPP = U
      la t0, user
      csrw mepc, t0
      mret`;

describe('rvlab traps and CSRs', () => {
  it('enters the handler on ecall from user mode with the right cause and mode', () => {
    const { m } = runAsm(`${TO_USER}
user: li a0, 7
      ecall
      j .
mhandler:
      csrr s0, mcause
      csrr s1, mepc
      csrr s2, mstatus
      ${OFF}`);
    const h = m.harts[0];
    expect(reg(m, 8)).toBe(8);
    expect(m.peek(reg(m, 9))! >>> 0).toBe(0x00000073);
    expect((reg(m, 18) >> 11) & 3).toBe(0);
    expect(h.priv).toBe(3);
    expect(m.counts['exception:8:M']).toBe(1);
    expect(m.counts['return:mret:U']).toBe(1);
  });

  it('forbids machine CSRs and mret in user mode', () => {
    const { m } = runAsm(`${TO_USER}
user: csrr a0, mstatus
      j .
mhandler:
      csrr s0, mcause
      csrr s1, mtval
      ${OFF}`);
    expect(reg(m, 8)).toBe(2);
    expect(reg(m, 9) >>> 0).toBe(0x30002573);
    expect(explainTrap(2, false, reg(m, 9), 0x80000000).ru).toMatch(/csrr a0, mstatus.*недоступна в текущем режиме/);
  });

  it('delegates an exception to supervisor mode with medeleg and returns with sret', () => {
    const { m } = runAsm(`
      la t0, shandler
      csrw stvec, t0
      li t0, 0x100         # ecall from U
      csrw medeleg, t0
      la t0, mhandler
      csrw mtvec, t0
      li t0, 0x1800
      csrc mstatus, t0
      li t0, 0x800
      csrs mstatus, t0     # MPP = S
      la t0, super
      csrw mepc, t0
      mret
super: li t0, 0x100
      csrc sstatus, t0     # SPP = U
      la t0, user
      csrw sepc, t0
      sret
user: ecall
      li s1, 1
      ebreak
shandler:
      csrr s0, scause
      csrr t0, sepc
      addi t0, t0, 4
      csrw sepc, t0
      sret
mhandler:
      csrr s2, mcause
      ${OFF}`);
    expect(reg(m, 8)).toBe(8);
    expect(reg(m, 9)).toBe(1);
    expect(reg(m, 18)).toBe(3);
    expect(m.counts['exception:8:S']).toBe(1);
    expect(m.counts['exception:3:M']).toBe(1);
  });

  it('takes timer interrupts at the compare time and counts them', () => {
    const { m } = runAsm(`
      la t0, h
      csrw mtvec, t0
      li t0, 0x02004000
      li t1, 1000
      sw zero, 4(t0)
      sw t1, 0(t0)
      li t0, 0x80
      csrs mie, t0
      csrsi mstatus, 8
      li s0, 0
1:    wfi
      li t0, 3
      blt s0, t0, 1b
      rdtime s1
      ${OFF}
h:    addi s0, s0, 1
      li t0, 0x02004000
      lw t1, 0(t0)
      addi t1, t1, 1000
      sw t1, 0(t0)
      mret`);
    expect(m.halted?.reason).toBe('exit');
    expect(reg(m, 8)).toBe(3);
    expect(m.counts['interrupt:7:M']).toBe(3);
    expect(m.events.filter((e) => e.kind === 'interrupt').map((e) => e.time)).toEqual([1000, 2000, 3000]);
    expect(reg(m, 9)).toBeGreaterThanOrEqual(3000);
  });

  it('uses vectored mtvec for interrupts and direct entry for exceptions', () => {
    const { m } = runAsm(`
      la t0, vec
      addi t0, t0, 1
      csrw mtvec, t0
      li t0, 8
      csrs mie, t0         # MSIE
      csrsi mstatus, 8
      li t0, 0x02000000
      li t1, 1
      sw t1, 0(t0)         # msip of hart 0
      nop
      j .
      .balign 64
vec:  j exc
      j bad
      j bad
      j msi
bad:  li a0, 99
      ${OFF}
msi:  li t0, 0x02000000
      sw zero, 0(t0)
      li a0, 3
      ${OFF}
exc:  li a0, 1
      ${OFF}`);
    expect(reg(m, 10)).toBe(3);
    expect(m.counts['interrupt:3:M']).toBe(1);
  });

  it('routes a UART interrupt through the PLIC with claim and complete', () => {
    const { m } = boot(`
      la t0, h
      csrw mtvec, t0
      li t0, 0x0c000000
      li t1, 5
      sw t1, 40(t0)        # priority of source 10
      li t2, 0x0c002000
      li t1, 0x400
      sw t1, 0(t2)
      li t0, 0x10000000
      li t1, 1
      sb t1, 1(t0)
      li t0, 0x800
      csrs mie, t0
      csrsi mstatus, 8
1:    wfi
      j 1b
h:    li t2, 0x0c200004
      lw s0, 0(t2)         # claim: 10
      li t0, 0x10000000
      lbu s1, 0(t0)
      sw s0, 0(t2)
      ${OFF}`, { idle: 'wait' });
    expect(m.run(1000).reason).toBe('idle');
    expect(m.halted).toBeNull();
    m.uart.input(m, 'Z', m.time + 50);
    m.run(1000);
    expect(m.halted?.reason).toBe('exit');
    expect([reg(m, 8), reg(m, 9)]).toEqual([10, 90]);
    expect(m.counts['interrupt:11:M']).toBe(1);
  });

  it('stops when every hart waits and nothing will wake it', () => {
    const { m } = runAsm(`wfi\nj .`);
    expect(m.halted?.reason).toBe('idle');
    expect(explainHalt(m.halted!).en).toMatch(/Every hart waits/);
  });

  it('stops on an exception without a handler and explains it', () => {
    const { m } = runAsm(`li a0, 0x40000000\nlw a1, 0(a0)`);
    expect(m.halted).toMatchObject({ reason: 'trap', cause: 5, tval: 0x40000000 });
    const t = explainHalt(m.halted!);
    expect(t.ru).toBe('Программа читала память по адресу 0x40000000, а там нет ни памяти, ни устройства. Обработчик ловушек не установлен (в mtvec ноль), поэтому машина остановилась, а не перешла к обработчику.');
    expect(t.en).toMatch(/^The program read memory at 0x40000000/);
  });

  it('reads the counters and hart id and keeps misa read-only', () => {
    const { m } = runAsm(`
      csrr a0, misa
      li t0, -1
      csrw misa, t0
      csrr a1, misa
      csrr a2, mhartid
      rdinstret a3
      nop
      rdinstret a4
      rdcycle a5
      ebreak`);
    expect(reg(m, 10) >>> 0).toBe(0x40141101);
    expect(reg(m, 11)).toBe(reg(m, 10));
    expect(reg(m, 12)).toBe(0);
    expect(reg(m, 14) - reg(m, 13)).toBe(2);
    expect(reg(m, 15)).toBe(8);
  });
});
