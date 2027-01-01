// The reference for the logic simulator's co-simulation harness: RAM at
// address 0 and one record per retired instruction.

import { describe, expect, it } from 'vitest';
import { assemble } from './asm';
import { RvlabStoppedError, rv32Reference } from './cosim';
import { Machine } from './machine';

describe('rvlab as the cpu.rv32.v1 reference', () => {
  it('runs an image placed at address 0 and reports each retired instruction', () => {
    const r = assemble(
      `
      li a0, 5
      la a1, out
      sw a0, 0(a1)
      sb a0, 5(a1)
      jal ra, next
next: lw a2, 0(a1)
      li a7, 93
      ecall
      .data
out:  .word 0, 0`,
      { textBase: 0, dataBase: 0x100 },
    );
    expect(r.errors).toEqual([]);
    const image = new Uint8Array(0x108);
    image.set(r.text.bytes, 0);
    image.set(r.data.bytes, 0x100);
    const ref = rv32Reference();
    ref.reset(image, 0);
    const got = Array.from({ length: 8 }, () => ref.step());
    expect(got.map((x) => x.pc)).toEqual([0, 4, 8, 12, 16, 20, 24, 28]);
    expect(got[0]).toEqual({ pc: 0, insn: 0x00500513, rd: 10, value: 5, memWrite: null });
    expect(got[1]).toMatchObject({ rd: 11, value: 4 }); // auipc at address 4 adds 0 to its own address
    expect(got[2]).toMatchObject({ rd: 11, value: 0x100 });
    expect(got[3].memWrite).toEqual({ addr: 0x100, value: 5, size: 4 });
    expect(got[4].memWrite).toEqual({ addr: 0x105, value: 5, size: 1 });
    expect(got[5]).toMatchObject({ rd: 1, value: 24 });
    expect(got[6]).toMatchObject({ rd: 12, value: 5 });
    expect(ref.disasm(got[0].insn, 0)).toBe('li a0, 5');
    // ecall with a7 = 93 and no trap handler stops the reference.
    expect(() => ref.step()).toThrow(RvlabStoppedError);
    expect(ref.machine.halted).toMatchObject({ reason: 'exit', code: 5 });
  });

  it('limits RAM at address 0 to the space below the power device', () => {
    const m = new Machine({ ramBase: 0, ramSize: 64 << 20 });
    expect(m.ramSize).toBe(0x100000);
    expect(m.harts[0].pc).toBe(0);
    expect(new Machine().harts[0].pc >>> 0).toBe(0x80000000);
  });
});
