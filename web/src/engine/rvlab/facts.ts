// The machine's facts in the platform's format (dt.facts/v1), scope `rvlab`,
// schema rvlab.facts/v1, so lesson goals and exams judge a program with the
// same predicates as every lab (core/predicate.ts):
//
//   rvlab.schema                 'rvlab.facts/v1'
//   rvlab.halted, .reason, .code true / exit | ebreak | trap | idle | running, exit code
//   rvlab.cause                  for reason = trap: the exception that had no handler
//   rvlab.steps                  instructions retired by all harts
//   rvlab.time                   model time in ticks (microseconds)
//   rvlab.pc, rvlab.priv         hart 0: program counter, mode M, S or U
//   rvlab.regs.a0, rvlab.regs.x10  hart 0 registers, signed; rvlab.uregs unsigned
//   rvlab.csr.mcause …           hart 0: mstatus, mie, mip, mtvec, mepc, mcause, mtval, satp, sepc, scause, stval
//   rvlab.harts[id=1].regs.a0    every hart: id, pc, priv, wfi, instret, regs
//   rvlab.mem.<name>             words of the memory windows a task asks for
//   rvlab.uart                   the text written to the UART
//   rvlab.fb.mode/.frames/.hash/.lit  framebuffer mode, presented frames, FNV-1a hash of the pixels, lit pixels
//   rvlab.gpio.out, .led, .ledOn, .buzzerHz, .tones, .stepper.angle/.moves/.missed/.stalls, .servo.angle
//   rvlab.dma.transfers          finished DMA transfers
//   rvlab.kbd.left               keys not read yet
//   rvlab.traps[kind=interrupt][code=7][to=M].count   how many times a handler was entered, by cause and mode
//   rvlab.irq.timer / .external / .software, rvlab.ecalls   the same counts summed over modes
//   rvlab.passed, rvlab.tasks    ids of passed tasks and their summaries
//
// Example goal: { when: "rvlab.reason = exit && rvlab.uart = 'Hello\\n' && rvlab.irq.timer >= 3" }.

import type { Facts } from '../../core/types';
import { ABI } from './isa';
import type { Machine } from './machine';

export interface TaskSummary {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
}

export interface MemWindow {
  /** Physical address. */
  addr: number;
  /** Number of elements (default 1). */
  count?: number;
  /** Element size in bytes (default 4); words are signed, bytes and halves unsigned. */
  size?: 1 | 2 | 4;
}

function regs(x: Int32Array, unsigned: boolean): Record<string, number> {
  const o: Record<string, number> = {};
  for (let i = 0; i < 32; i++) {
    const v = unsigned ? x[i] >>> 0 : x[i];
    o[`x${i}`] = v;
    o[ABI[i]] = v;
  }
  o.fp = o.s0;
  return o;
}

/** FNV-1a over the pixels the current framebuffer mode shows. */
export function frameHash(m: Machine): string {
  const n = m.fbctl.mode === 1 ? 512 : m.fbctl.mode === 2 ? 128 * 96 : 0;
  let h = 0x811c9dc5;
  for (let i = 0; i < n; i++) h = Math.imul(h ^ m.fb[i], 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

function litPixels(m: Machine): number {
  let c = 0;
  if (m.fbctl.mode === 1) for (let i = 0; i < 512; i++) for (let b = m.fb[i]; b; b &= b - 1) c++;
  else if (m.fbctl.mode === 2) for (let i = 0; i < 128 * 96; i++) if (m.fb[i]) c++;
  return c;
}

export function rvlabScope(m: Machine, watch: Record<string, MemWindow> = {}, tasks: TaskSummary[] = [], extra: Record<string, unknown> = {}): Record<string, unknown> {
  const h0 = m.harts[0];
  const mem: Record<string, number[]> = {};
  for (const [name, w] of Object.entries(watch)) {
    const size = w.size ?? 4;
    mem[name] = Array.from({ length: w.count ?? 1 }, (_, i) => m.peek((w.addr + i * size) | 0, size) ?? 0);
  }
  const traps = Object.entries(m.counts).map(([k, count]) => {
    const [kind, code, to] = k.split(':');
    return { kind, code: /^\d+$/.test(code) ? +code : code, to, count };
  });
  const sum = (kind: string, codes: number[]) => traps.filter((t) => t.kind === kind && codes.includes(t.code as number)).reduce((n, t) => n + t.count, 0);
  const g = m.gpio;
  const now = m.time;
  return {
    schema: 'rvlab.facts/v1',
    halted: m.halted !== null,
    reason: m.halted?.reason ?? 'running',
    code: m.halted?.code ?? 0,
    cause: m.halted?.cause ?? -1,
    steps: m.harts.reduce((n, h) => n + h.steps - h.traps, 0),
    time: m.time,
    pc: h0.pc >>> 0,
    priv: 'USHM'[h0.priv],
    regs: regs(h0.x, false),
    uregs: regs(h0.x, true),
    csr: {
      mstatus: h0.mstatus >>> 0,
      mie: h0.mie,
      mip: (h0.mipSw | h0.mipHw) >>> 0,
      mtvec: h0.mtvec >>> 0,
      mepc: h0.mepc >>> 0,
      mcause: h0.mcause >>> 0,
      mtval: h0.mtval >>> 0,
      satp: h0.satp >>> 0,
      sepc: h0.sepc >>> 0,
      scause: h0.scause >>> 0,
      stval: h0.stval >>> 0,
    },
    harts: m.harts.map((h) => ({ id: h.id, pc: h.pc >>> 0, priv: 'USHM'[h.priv], wfi: h.wfi, instret: h.steps - h.traps, regs: regs(h.x, false) })),
    mem,
    uart: m.uart.text(),
    fb: { mode: m.fbctl.mode, frames: m.fbctl.frames, hash: frameHash(m), lit: litPixels(m) },
    gpio: {
      out: g.pins(),
      led: Math.round(g.brightness(now) * 100) / 100,
      ledOn: ((g.pins() >> 0) & 1) === 1,
      buzzerHz: g.buzzerHz(),
      tones: g.buzz.tones.map((t) => t.hz),
      stepper: { angle: g.angle(), pos: g.stepper.pos, moves: g.stepper.moves, missed: g.stepper.missed, stalls: g.stepper.stalls },
      servo: { angle: g.servo.angle, width: g.servo.width },
    },
    dma: { transfers: m.dma.transfers, busy: m.dma.busy },
    kbd: { left: m.kbd.queue.length },
    traps,
    irq: { software: sum('interrupt', [1, 3]), timer: sum('interrupt', [5, 7]), external: sum('interrupt', [9, 11]) },
    ecalls: sum('exception', [8, 9, 11]),
    passed: tasks.filter((t) => t.pass).map((t) => t.id),
    tasks,
    ...extra,
  };
}

export function rvlabFacts(machine: string, m: Machine, watch: Record<string, MemWindow> = {}, tasks: TaskSummary[] = [], extra: Record<string, unknown> = {}): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'rvlab', machine, kernel: 'rv32ima', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    rvlab: rvlabScope(m, watch, tasks, extra),
  };
}
