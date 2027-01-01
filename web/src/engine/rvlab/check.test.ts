// Checking programs by facts on hidden inputs, the facts themselves, and
// every demo running to its expected end.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../../core/check';
import { assemble, loadProgram } from './asm';
import { checkProgram, type RvlabTask } from './check';
import { DEMOS } from './demos';
import { rvlabFacts } from './facts';
import { Machine } from './machine';

// Sum of an array of words: the array is hidden input placed at `arr`, its length in a1.
const SUM_TASK: RvlabTask = {
  id: 'sum',
  limit: 100_000,
  watch: { out: { at: 'result' } },
  cases: [
    { mem: { arr: [1, 2, 3] }, regs: { a1: 3 }, expect: 'rvlab.mem.out[0] = 6' },
    { mem: { arr: [-5, 5] }, regs: { a1: 2 }, expect: 'rvlab.mem.out[0] = 0' },
  ],
  gen: (rng) => {
    const xs = rng.ints(rng.int(1, 20), -100, 100);
    return { mem: { arr: xs }, regs: { a1: xs.length }, expect: `rvlab.mem.out[0] = ${xs.reduce((a, b) => a + b, 0)}` };
  },
  genCount: 4,
};

const SUM_OK = `
      la a0, arr
      li a2, 0
1:    beqz a1, 2f
      lw t0, 0(a0)
      add a2, a2, t0
      addi a0, a0, 4
      addi a1, a1, -1
      j 1b
2:    la t0, result
      sw a2, 0(t0)
      li a7, 93
      li a0, 0
      ecall
      .data
result: .word 0
arr:  .space 400`;

describe('rvlab checks and facts', () => {
  it('passes a correct program on the fixed and the generated cases', () => {
    const r = checkProgram(SUM_TASK, SUM_OK, 'learner:sum:1');
    expect(r.errors).toEqual([]);
    expect(r).toMatchObject({ pass: true, passed: 6, total: 6 });
  });

  it('fails a program that only knows the fixed answers', () => {
    const cheat = SUM_OK.replace('2:    la t0, result', '2:    li a2, 6\n      la t0, result');
    const r = checkProgram(SUM_TASK, cheat, 'learner:sum:1');
    expect(r.pass).toBe(false);
    expect(r.cases[1].why?.ru).toBe('Программа остановилась, но конечное состояние машины не то, что требует задание.');
  });

  it('explains a loop that never stops and a crash', () => {
    const loop = checkProgram(SUM_TASK, 'j .\n.data\nresult: .word 0\narr: .word 0');
    expect(loop.cases[0].why?.ru).toMatch(/выполнила предельное число команд \(100000\) и не остановилась/);
    const crash = checkProgram(SUM_TASK, 'li t0, 0x40000000\nsw t0, 0(t0)\n.data\nresult: .word 0\narr: .word 0');
    expect(crash.cases[0].why?.en).toMatch(/^The program wrote memory at 0x40000000.*No trap handler is installed/);
  });

  it('returns assembler errors instead of running', () => {
    const r = checkProgram(SUM_TASK, 'addd a0, a0, a0');
    expect(r.pass).toBe(false);
    expect(r.errors[0].line).toBe(1);
  });

  it('judges the event journal: how many times a handler ran and in which mode', () => {
    const task: RvlabTask = {
      id: 'ticks',
      limit: 1_000_000,
      cases: [{ expect: "rvlab.irq.timer = 10 && rvlab.traps[kind=interrupt][code=7][to=M].count = 10 && rvlab.gpio.ledOn = false" }],
    };
    const blink = DEMOS.find((d) => d.id === 'blink')!.source;
    expect(checkProgram(task, blink).pass).toBe(true);
  });

  it('puts the state into dt.facts/v1 under the scope rvlab', () => {
    const m = new Machine();
    loadProgram(m, assemble(DEMOS[0].source));
    m.run(10_000);
    const f = rvlabFacts('demo', m);
    expect(f.schema).toBe('dt.facts/v1');
    const s = f.rvlab as Record<string, unknown>;
    expect(s.schema).toBe('rvlab.facts/v1');
    expect(evaluateCheck({ when: "rvlab.reason = exit && rvlab.code = 0 && rvlab.uart = 'Hello from RISC-V!\n' && rvlab.priv = M" }, f).pass).toBe(true);
    expect(evaluateCheck({ when: 'rvlab.regs.a7 = 93 && rvlab.regs.x17 = 93 && rvlab.steps > 20' }, f).pass).toBe(true);
  });

  it('runs every demo to its expected end', () => {
    const want: Record<string, (m: Machine) => void> = {
      hello: (m) => expect(m.uart.text()).toBe('Hello from RISC-V!\n'),
      checker: (m) => expect(m.fbctl.frames).toBe(1),
      text: (m) => expect(m.fbctl.mode).toBe(2),
      blink: (m) => expect(m.counts['interrupt:7:M']).toBe(10),
      echo: (m) => expect(m.uart.text()).toBe('HELLO, RISC-V\n'),
      race: (m) => expect(m.halted!.code).toBeLessThan(2000),
      atomic: (m) => expect(m.halted!.code).toBe(2000),
      turntable: (m) => expect(m.gpio.angle()).toBeCloseTo(90, 5),
    };
    expect(Object.keys(want).sort()).toEqual(DEMOS.map((d) => d.id).sort());
    for (const d of DEMOS) {
      const r = assemble(d.source);
      expect(r.errors, d.id).toEqual([]);
      const m = new Machine(d.config);
      loadProgram(m, r);
      if (d.input) m.uart.input(m, d.input, 1000);
      m.run(5_000_000);
      expect(m.halted, d.id).not.toBeNull();
      expect(['exit', 'ebreak'], d.id).toContain(m.halted!.reason);
      want[d.id](m);
    }
  });
});
