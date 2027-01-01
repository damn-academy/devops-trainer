// Sv32 address translation: a two-level page table built by the program in
// machine mode, a supervisor that uses it, page faults, the accessed and
// dirty bits, and SUM for user pages.

import { describe, expect, it } from 'vitest';
import { OFF, boot, runAsm, reg } from './testutil';

const SETUP = (leafFlags: string) => `
      la t0, mhandler
      csrw mtvec, t0
      # Level 1: a megapage 0x80000000 -> 0x80000000 for the kernel (V R W X A D).
      la a0, pt1
      li t1, (0x80000 << 10) | 0xcf
      li t2, 512 * 4
      add t3, a0, t2
      sw t1, 0(t3)
      # Level 1 entry 256 (VA 0x40000000) points to the level-0 table.
      la a1, pt0
      srli t1, a1, 12
      slli t1, t1, 10
      ori t1, t1, 1
      sw t1, 1024(a0)
      # Level 0 entry 0: VA 0x40000000 -> page.
      la a2, page
      srli t1, a2, 12
      slli t1, t1, 10
      ori t1, t1, ${leafFlags}
      sw t1, 0(a1)
      # satp: Sv32, root = pt1.
      srli t1, a0, 12
      li t2, 0x80000000
      or t1, t1, t2
      csrw satp, t1
      # Enter supervisor mode at super.
      li t0, 0x1800
      csrc mstatus, t0
      li t0, 0x800
      csrs mstatus, t0
      la t0, super
      csrw mepc, t0
      mret`;

const DATA = `
      .data
      .balign 4096
pt1:  .space 4096
pt0:  .space 4096
page: .space 4096`;

describe('rvlab Sv32', () => {
  it('translates a virtual page, sets the accessed and dirty bits and faults on an unmapped page', () => {
    const { m, r } = runAsm(`${SETUP('0x07')}
super:
      li s0, 0x40000000
      li t0, 0x1234
      sw t0, 8(s0)
      lw s1, 8(s0)
      li s2, 0x40001000
      lw s3, 0(s2)         # not mapped: load page fault
      j .
mhandler:
      csrr s4, mcause
      csrr s5, mtval
      csrr s6, mstatus
      ${OFF}
${DATA}`);
    expect(reg(m, 9)).toBe(0x1234);
    expect(m.peek(r.symbols.page + 8)).toBe(0x1234);
    expect(reg(m, 20)).toBe(13);
    expect(reg(m, 21)).toBe(0x40001000);
    expect((reg(m, 22) >> 11) & 3).toBe(1);
    const pte = m.peek(r.symbols.pt0)!;
    expect(pte & 0xc0).toBe(0xc0);
  });

  it('keeps the accessed and dirty updates out of the step record and undoes them', () => {
    const { m, r } = boot(`${SETUP('0x07')}
super:
      li s0, 0x40000000
      li t0, 0x55
      sw t0, 4(s0)
      j .
mhandler:
      ${OFF}
${DATA}`);
    m.setJournal(1000);
    let rec;
    do rec = m.step()!;
    while (!(rec.priv === 1 && rec.writes.length));
    expect(rec.writes).toEqual([{ addr: 0x40000004, pa: r.symbols.page + 4, size: 4, value: 0x55 }]);
    expect(m.peek(r.symbols.pt0)! & 0xc0).toBe(0xc0);
    m.undo();
    expect(m.peek(r.symbols.pt0)! & 0xc0).toBe(0);
    expect(m.peek(r.symbols.page + 4)).toBe(0);
  });

  it('denies a supervisor access to a user page unless SUM is set', () => {
    const { m } = runAsm(`${SETUP('0x17')}
super:
      li s0, 0x40000000
      lw s1, 0(s0)         # U page from S without SUM: fault
      j .
back: li t0, 0x40000
      csrs sstatus, t0     # SUM
      lw s7, 4(s0)
      li s8, 1
      ecall
mhandler:
      csrr t0, mcause
      li t1, 9
      bne t0, t1, 1f
      ${OFF}
1:    mv s4, t0
      la t0, back
      csrw mepc, t0
      mret
${DATA}`);
    expect(reg(m, 20)).toBe(13);
    expect(reg(m, 24)).toBe(1);
    expect(m.counts['exception:13:M']).toBe(1);
  });

  it('delegates a store page fault on a read-only page to the supervisor', () => {
    const { m } = runAsm(`${SETUP('0x43')}
super:
      la t0, shandler
      csrw stvec, t0
      li s0, 0x40000000
      lw s1, 0(s0)
      sw s1, 0(s0)         # R without W: store page fault
      j .
shandler:
      csrr s4, scause
      csrr s5, stval
      ecall
mhandler:
      ${OFF}
${DATA}`.replace('csrw mtvec, t0', 'csrw mtvec, t0\n      li t0, 0x8000\n      csrw medeleg, t0'));
    expect(reg(m, 20)).toBe(15);
    expect(reg(m, 21)).toBe(0x40000000);
    expect(m.counts['exception:15:S']).toBe(1);
  });
});
