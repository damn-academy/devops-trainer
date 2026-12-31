// The teaching machine core (engine/machine): the toy computer and the
// Manchester Baby profiles, the profile-driven assembler, undo, facts and
// checks, and a RISC-V subset profile written only here, which shows that a
// profile of the architecture course needs no change in the core.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { bi } from '../src/core/i18n';
import { assemble } from '../src/engine/machine/asm';
import { checkProgram, type MachineTask } from '../src/engine/machine/check';
import { cloneState, createState, disasm, run, signed, step, undo, type Expr, type Profile } from '../src/engine/machine/core';
import { machineFacts } from '../src/engine/machine/facts';
import { KILBURN_A, kilburn1948, kilburnJuly1948, ssem } from '../src/engine/machine/profiles/ssem';
import { TOY_SELF_MODIFY, TOY_SUM_1_TO_10, toycpu } from '../src/engine/machine/profiles/toycpu';

const asm = (p: Profile, src: string) => {
  const r = assemble(p, src);
  expect(r.errors.map((e) => `${e.line}: ${e.msg.en}`)).toEqual([]);
  return r;
};

describe('toycpu', () => {
  it('encodes every instruction in one cell and disassembles it back', () => {
    const r = asm(toycpu, 'HALT\nIN\nOUT\nLOADP\nLOADI 9\nLOAD 31\nSTORE 1\nADD 2\nSUB 3\nJMP 4\nJZ 5\nJN 6');
    expect(r.cells.slice(0, 12)).toEqual([0x00, 0x01, 0x02, 0x03, 0x19, 0x3f, 0x41, 0x62, 0x83, 0xa4, 0xc5, 0xe6]);
    expect(r.cells.slice(0, 12).map((w, i) => disasm(toycpu, w, i))).toEqual(['HALT', 'IN', 'OUT', 'LOADP', 'LOADI 9', 'LOAD 31', 'STORE 1', 'ADD 2', 'SUB 3', 'JMP 4', 'JZ 5', 'JN 6']);
    expect(disasm(toycpu, 0x07)).toBeNull();
  });

  it('adds the numbers from 1 to 10 and outputs 55', () => {
    const r = asm(toycpu, TOY_SUM_1_TO_10);
    const s = createState(toycpu, r.cells);
    run(s, 1000);
    expect(s.halted).toBe('halt');
    expect(s.out).toEqual([55]);
    expect(s.mem[r.labels.sum]).toBe(55);
    expect(s.regs.PC).toBe(r.labels.n);
  });

  it('runs a program that rewrites its own instruction', () => {
    const r = asm(toycpu, TOY_SELF_MODIFY);
    const s = createState(toycpu, r.cells);
    const trace = [];
    while (s.halted === 'running') trace.push(step(s)!);
    expect(s.out).toEqual([10, 0]);
    expect(s.selfModified).toBe(true);
    expect(trace.filter((e) => e.selfModify).map((e) => e.mnem)).toEqual(['STORE']);
    expect(disasm(toycpu, s.mem[r.labels.op])).toBe(`SUB ${r.labels.five}`);
  });

  it('sets Z, N and V and shows subtraction as addition of the inverse', () => {
    const r = asm(toycpu, 'LOAD x\nADD y\nSUB y\nSUB y\nHALT\nx: DATA 100\ny: DATA 50');
    const s = createState(toycpu, r.cells);
    step(s);
    const add = step(s)!;
    expect(add.alu).toMatchObject({ op: 'add', a: 100, b: 50, r: 150, overflow: true });
    expect(signed(s.regs.A, 8)).toBe(-106);
    expect([s.regs.N, s.regs.V, s.regs.Z]).toEqual([1, 1, 0]);
    const sub = step(s)!;
    expect(sub.alu).toMatchObject({ op: 'sub', r: 100, carry: 1, overflow: true });
    step(s);
    expect([s.regs.A, s.regs.Z, s.regs.N, s.regs.V]).toEqual([50, 0, 0, 0]);
  });

  it('reads input with IN and stops when the input runs out', () => {
    const s = createState(toycpu, asm(toycpu, 'loop: IN\nOUT\nJMP loop').cells, [3, -2]);
    run(s, 100);
    expect(s.out.map((v) => signed(v, 8))).toEqual([3, -2]);
    expect(s.halted).toBe('input');
  });

  it('loads indirectly with LOADP', () => {
    const s = createState(toycpu, asm(toycpu, 'LOADI 6\nLOADP\nOUT\nHALT\n.org 6\nDATA 42').cells);
    run(s, 10);
    expect(s.out).toEqual([42]);
  });

  it('stops on a cell that is not an instruction', () => {
    const s = createState(toycpu, [0x05]);
    run(s, 10);
    expect(s.halted).toBe('illegal');
  });

  it('undoes steps back to the exact earlier state', () => {
    const s = createState(toycpu, asm(toycpu, TOY_SUM_1_TO_10).cells);
    const snaps = [cloneState(s)];
    const log = [];
    for (let i = 0; i < 40; i++) {
      log.push(step(s)!);
      snaps.push(cloneState(s));
    }
    for (let i = 39; i >= 0; i--) {
      undo(s, log[i]);
      expect([...s.mem]).toEqual([...snaps[i].mem]);
      expect(s.regs).toEqual(snaps[i].regs);
      expect(s.out).toEqual(snaps[i].out);
    }
  });

  it('reports assembly errors with the line in both languages', () => {
    const r = assemble(toycpu, 'LOAD x\nFLY 3\nLOADI 99\nADD\nx: DATA 300');
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);
    expect(r.errors[0].msg.ru).toContain('FLY');
    expect(r.errors[1].msg.en).toContain('does not fit');
  });

  it('gives facts that goals read with predicates', () => {
    const r = asm(toycpu, TOY_SUM_1_TO_10);
    const s = createState(toycpu, r.cells);
    run(s, 1000);
    const f = machineFacts('m', s);
    expect(evaluateCheck({ when: `machine.reason = halt && machine.smem[${r.labels.sum}] = 55 && machine.out has 55` }, f).pass).toBe(true);
    expect(evaluateCheck({ when: 'machine.steps < 50' }, f).pass).toBe(false);
  });

  it('checks a task on fixed and generated cases', () => {
    const task: MachineTask = {
      id: 'double',
      profile: 'toycpu',
      limit: 200,
      cases: [{ input: [7], expect: 'machine.sout[0] = 14', label: bi('7', '7') }],
      gen: (rng) => {
        const x = rng.int(-60, 60);
        return { input: [x], expect: `machine.sout[0] = ${2 * x}` };
      },
      genCount: 10,
    };
    const good = 'IN\nSTORE t\nADD t\nOUT\nHALT\nt: DATA 0';
    expect(checkProgram(task, good, 's1')).toMatchObject({ pass: true, passed: 11, total: 11 });
    const hard = 'LOADI 14\nOUT\nHALT';
    expect(checkProgram(task, hard, 's1').pass).toBe(false);
    const loop = 'x: JMP x';
    const rep = checkProgram(task, loop, 's1');
    expect(rep.cases[0].reason).toBe('limit');
    expect(rep.cases[0].why?.en).toContain('did not stop');
    expect(checkProgram(task, '', 's1').pass).toBe(false);
  });
});

describe('ssem', () => {
  it('encodes the function number in digits 13–15 and the line in digits 0–4', () => {
    const r = asm(ssem, 'JMP 1\nJRP 2\nLDN 3\nSTO 4\nSUB 5\nCMP\nSTP');
    expect(r.cells.slice(0, 7)).toEqual([0 << 13 | 1, 1 << 13 | 2, 2 << 13 | 3, 3 << 13 | 4, 4 << 13 | 5, 6 << 13, 7 << 13]);
    expect(disasm(ssem, 5 << 13 | 9)).toBe('SUB 9');
  });

  it('increments CI before the fetch, so the first instruction is in line 1', () => {
    const s = createState(ssem, asm(ssem, 'NUM 0\nSTP').cells);
    const e = step(s)!;
    expect(e.addr).toBe(1);
    expect(s.halted).toBe('halt');
  });

  it('runs the 1996 reconstruction of the 21 June 1948 program on small numbers from the notebook', () => {
    // The 21 June 1948 notebook page records a = 4537 and a = 3141; line 20 holds the answer minus one.
    for (const [a, factor] of [[4537, 349], [3141, 1047]]) {
      const s = createState(ssem, asm(ssem, kilburn1948(a)).cells);
      run(s, 10_000_000);
      expect(s.halted).toBe('halt');
      expect(s.mem[20]).toBe(factor - 1);
    }
  });

  it('finds the highest proper factor of 2^18 with Kilburn’s program', () => {
    const s = createState(ssem, asm(ssem, kilburn1948()).cells);
    run(s, 5_000_000);
    expect(s.halted).toBe('halt');
    expect(s.regs.CI).toBe(17);
    expect(s.mem[20] + 1).toBe(KILBURN_A / 2);
    expect(s.steps).toBe(2_097_157);
  });

  it('runs the amended version of 18 July 1948 to line 13 with the answer in line 27', () => {
    const r = asm(ssem, kilburnJuly1948());
    expect(r.cells.slice(1, 20).filter((w) => w !== 0).length).toBe(19);
    const s = createState(ssem, r.cells);
    run(s, 5_000_000);
    expect(s.regs.CI).toBe(13);
    expect(s.mem[27]).toBe(131072);
    expect(s.steps).toBe(2_097_154);
  });

  it('counts the reconstruction as 17 instructions', () => {
    const r = asm(ssem, kilburn1948());
    expect(r.lineOf.slice(1, 18).filter((x) => x !== undefined).length).toBe(17);
  });
});

// A subset of RV32I, written here as data only. It uses what the toy
// profiles do not: a register file with a hard-wired zero, byte-addressed
// little-endian memory with four-byte instructions, scattered immediate bits
// and PC-relative branches.
const R = (n: string): ['rf', string, Expr] => ['rf', 'x', ['f', n]];
const rv32mini: Profile = {
  id: 'rv32-mini',
  title: bi('RV32I (подмножество)', 'RV32I (subset)'),
  summary: bi('Проверочный профиль.', 'A test profile.'),
  cellBits: 8,
  cells: 256,
  wordBits: 32,
  instrCells: 4,
  endian: 'little',
  fetch: 'post',
  pcStep: 4,
  regs: [{ name: 'pc', bits: 32, role: 'pc' }],
  files: [{ name: 'x', count: 32, bits: 32, zero: true, prefix: 'x', aliases: { zero: 0, ra: 1, sp: 2 } }],
  fields: [
    { name: 'rd', parts: [[11, 7]], kind: 'reg', file: 'x' },
    { name: 'rs1', parts: [[19, 15]], kind: 'reg', file: 'x' },
    { name: 'rs2', parts: [[24, 20]], kind: 'reg', file: 'x' },
    { name: 'imm', parts: [[31, 20]], kind: 'imm', signed: true },
    { name: 'simm', parts: [[11, 7], [31, 25, 5]], kind: 'imm', signed: true },
    { name: 'boff', parts: [[11, 8, 0], [30, 25, 4], [7, 7, 10], [31, 31, 11]], kind: 'imm', signed: true, pcrel: true, scale: 1 },
    { name: 'uimm', parts: [[31, 12]], kind: 'imm' },
  ],
  instrs: [
    { mnem: 'addi', match: 0x13, mask: 0x707f, operands: 'rd, rs1, imm', exec: [['set', R('rd'), ['add', R('rs1'), ['f', 'imm']]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'add', match: 0x33, mask: 0xfe00707f, operands: 'rd, rs1, rs2', exec: [['set', R('rd'), ['add', R('rs1'), R('rs2')]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'sub', match: 0x40000033, mask: 0xfe00707f, operands: 'rd, rs1, rs2', exec: [['set', R('rd'), ['sub', R('rs1'), R('rs2')]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'lui', match: 0x37, mask: 0x7f, operands: 'rd, uimm', exec: [['set', R('rd'), ['shl', ['f', 'uimm'], 12]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'lw', match: 0x2003, mask: 0x707f, operands: 'rd, imm(rs1)', exec: [['set', R('rd'), ['mem', ['add', R('rs1'), ['f', 'imm']], 4]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'sw', match: 0x2023, mask: 0x707f, operands: 'rs2, simm(rs1)', exec: [['set', ['mem', ['add', R('rs1'), ['f', 'simm']], 4], R('rs2')]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'beq', match: 0x63, mask: 0x707f, operands: 'rs1, rs2, boff', exec: [['if', ['eq', R('rs1'), R('rs2')], [['set', ['pc'], ['add', ['ia'], ['f', 'boff']]]]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'bne', match: 0x1063, mask: 0x707f, operands: 'rs1, rs2, boff', exec: [['if', ['ne', R('rs1'), R('rs2')], [['set', ['pc'], ['add', ['ia'], ['f', 'boff']]]]]], say: bi('', ''), doc: bi('', '') },
    { mnem: 'ebreak', match: 0x00100073, mask: 0xffffffff, operands: '', exec: [['halt']], say: bi('', ''), doc: bi('', '') },
  ],
};

describe('a RISC-V subset as one more profile', () => {
  it('encodes like the RISC-V specification', () => {
    const r = asm(rv32mini, 'addi x1, x0, 5\nadd x3, x1, x2\nsw x3, 8(x2)\nlw x4, -4(sp)\nlui x5, 0x12345\nebreak');
    const word = (i: number) => (r.cells[i] | (r.cells[i + 1] << 8) | (r.cells[i + 2] << 16) | (r.cells[i + 3] << 24)) >>> 0;
    expect([0, 4, 8, 12, 16, 20].map(word)).toEqual([0x00500093, 0x002081b3, 0x00312423, 0xffc12203, 0x123452b7, 0x00100073]);
  });

  it('sums 1 to 10 in registers with a backward branch and stores the result', () => {
    const src = `
        addi x1, x0, 10     ; n
        addi x2, x0, 0      ; sum
loop:   add  x2, x2, x1
        addi x1, x1, -1
        bne  x1, x0, loop
        sw   x2, 200(x0)
        lw   x3, 200(x0)
        beq  x3, x3, end
        addi x3, x0, 1      ; skipped
end:    ebreak`;
    const r = asm(rv32mini, src);
    const s = createState(rv32mini, r.cells);
    run(s, 1000);
    expect(s.halted).toBe('halt');
    expect(s.files.x[2]).toBe(55);
    expect(s.files.x[3]).toBe(55);
    expect(s.mem[200]).toBe(55);
    expect(disasm(rv32mini, 0xfe009ce3, 16)).toBe('bne x1, x0, 8');
  });

  it('keeps x0 at zero', () => {
    const s = createState(rv32mini, asm(rv32mini, 'addi x0, x0, 7\nadd x1, x0, x0\nebreak').cells);
    run(s, 10);
    expect([s.files.x[0], s.files.x[1]]).toEqual([0, 0]);
  });
});
