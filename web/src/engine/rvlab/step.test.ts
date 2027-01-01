// Stepping with records, going back through the journal, breakpoints, the
// trace stream arch.trace/v1 and the co-simulation records cpu.rv32.v1.

import { describe, expect, it } from 'vitest';
import { demoById } from './demos';
import { Machine, type RetireRecord } from './machine';
import { TRACE_FORMAT, captureTrace, traceToJsonl } from './trace';
import { boot } from './testutil';

const PROGRAM = `
      la a0, buf
      li t0, 3
loop: sw t0, 0(a0)
      addi a0, a0, 4
      addi t0, t0, -1
      bnez t0, loop
      li t1, 0x10000000
      li t2, 'K'
      sb t2, 0(t1)
      lw a1, -4(a0)
      ebreak
      .data
buf:  .space 16`;

function snapshot(m: Machine) {
  return JSON.stringify({
    x: m.harts.map((h) => [...h.x, h.pc, h.priv, h.steps, h.mstatus]),
    ram: Array.from(m.ram8.slice(0, 0x2000)),
    uart: m.uart.text(),
    time: m.time,
    halted: m.halted,
  });
}

describe('rvlab stepping, journal and trace', () => {
  it('records what each step did', () => {
    const { m, r } = boot(PROGRAM);
    const recs = [];
    while (!m.halted) recs.push(m.step()!);
    const store = recs.find((x) => x.writes.length)!;
    expect(store).toMatchObject({ kind: 'insn', rd: 0, rs1: 10, rs2: 5, writes: [{ addr: r.symbols.buf, size: 4, value: 3 }] });
    const br = recs.filter((x) => x.branch);
    expect(br.map((x) => x.branch!.taken)).toEqual([true, true, false]);
    const load = recs.find((x) => x.reads.length)!;
    expect(load).toMatchObject({ rd: 11, rdValue: 1, reads: [{ addr: r.symbols.buf + 8, size: 4, value: 1 }] });
    const last = recs[recs.length - 1];
    expect(last.kind).toBe('trap');
    expect(last.trap).toBeUndefined();
    expect(m.halted?.reason).toBe('ebreak');
  });

  it('walks back every step to the exact starting state, devices included', () => {
    const { m } = boot(PROGRAM);
    m.setJournal(1000);
    const states = [snapshot(m)];
    while (!m.halted) {
      m.step();
      states.push(snapshot(m));
    }
    expect(m.uart.text()).toBe('K');
    for (let i = states.length - 2; i >= 0; i--) {
      expect(m.undo()).toBe(true);
      expect(snapshot(m)).toBe(states[i]);
    }
    expect(m.undo()).toBe(false);
    // Going forward again gives the same run.
    while (!m.halted) m.step();
    expect(snapshot(m)).toBe(states[states.length - 1]);
  });

  it('walks back through interrupts and device state of the blink demo', () => {
    const { m } = boot(demoById('blink')!.source);
    m.setJournal(100_000);
    m.run(3000);
    const mid = snapshot(m);
    const led = m.gpio.out;
    const n = m.journalLength;
    m.run(2000);
    while (m.journalLength > n) m.undo();
    expect(snapshot(m)).toBe(mid);
    expect(m.gpio.out).toBe(led);
  });

  it('stops at a breakpoint and continues from it', () => {
    const { m, r } = boot(PROGRAM);
    m.breakpoints.add(r.symbols.loop >>> 0);
    const a = m.run(1000);
    expect(a.reason).toBe('breakpoint');
    expect(m.harts[0].pc >>> 0).toBe(r.symbols.loop >>> 0);
    const b = m.run(1000);
    expect(b.reason).toBe('breakpoint');
    expect(m.harts[0].x[5]).toBe(2);
    m.breakpoints.clear();
    expect(m.run(1000).reason).toBe('halt');
  });

  it('streams a trace in the arch.trace/v1 format', () => {
    const { m } = boot(PROGRAM);
    const t = captureTrace(m, 1000);
    expect(t.header).toEqual({ format: TRACE_FORMAT, isa: 'rv32ima_zicsr', harts: 1, seed: 1 });
    const kinds = t.events.map((e) => e.k);
    expect(kinds.filter((k) => k === 'i').length).toBe(t.events.length - 1);
    const st = t.events.find((e) => e.st)!;
    expect(st.st![0].length).toBe(3);
    const br = t.events.filter((e) => e.br).map((e) => e.br![0]);
    expect(br).toEqual([1, 1, 0]);
    expect(t.events.map((e) => e.n)).toEqual(t.events.map((_, i) => Math.min(i, t.events.length - 1)));
    const lines = traceToJsonl(t).trim().split('\n');
    expect(JSON.parse(lines[0]).format).toBe('arch.trace/v1');
    expect(lines.length).toBe(t.events.length + 1);
  });

  it('gives the co-simulation record of each retired instruction', () => {
    const { m, r } = boot(PROGRAM);
    const out: RetireRecord[] = [];
    for (let rec = m.retire(); rec; rec = m.retire()) out.push(rec);
    expect(out[0]).toEqual({ pc: 0x80000000, instruction: 0x00001517, rd: 10, rdValue: 0x80001000 });
    const sw = out.find((x) => x.memWrite)!;
    expect(sw.memWrite).toEqual({ addr: r.symbols.buf >>> 0, value: 3, size: 4 });
    const sb = out.filter((x) => x.memWrite).pop()!;
    expect(sb.memWrite).toEqual({ addr: 0x10000000, value: 75, size: 1 });
    expect(out.every((x) => x.rd !== 0 || x.rdValue === 0)).toBe(true);
    expect(out.length).toBe(2 + 3 * 4 + 5);
  });

  it('runs at the same results with and without the journal', () => {
    const a = boot(demoById('blink')!.source).m;
    a.run(2_000_000);
    const b = boot(demoById('blink')!.source).m;
    b.setJournal(10);
    b.run(2_000_000);
    expect(snapshot(a)).toBe(snapshot(b));
    expect(a.counts).toEqual(b.counts);
  });
});
