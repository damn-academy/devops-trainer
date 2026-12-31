// The machine's facts in the platform's format (dt.facts/v1), so lesson
// goals and exams judge a program with the same predicates as every lab
// (core/predicate.ts). One facts machine per widget, scope `machine`:
//
//   machine.profile                 the profile id (toycpu, ssem…)
//   machine.steps                   instructions executed
//   machine.halted / .reason        true / halt | limit | illegal | input | running
//   machine.pc, machine.regs.A      registers (unsigned in their width)
//   machine.mem[k] / machine.smem[k]  cell k, unsigned / signed
//   machine.out                     the numbers OUT printed, in order
//   machine.selfModified            a program wrote over an executed instruction
//   machine.passed                  ids of tasks whose check passed
//   machine.tasks[id=…].pass / .passed / .total
//
// Example goal: { when: "machine.reason = halt && machine.smem[14] = 55" }.

import type { Facts } from '../../core/types';
import { compile, signed, type MachineState } from './core';

export interface TaskSummary {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
}

export function machineScope(s: MachineState, tasks: TaskSummary[] = [], extra: Record<string, unknown> = {}): Record<string, unknown> {
  const c = compile(s.profile);
  const p = s.profile;
  return {
    profile: p.id,
    steps: s.steps,
    halted: s.halted !== 'running',
    reason: s.halted,
    pc: s.regs[c.pc],
    regs: { ...s.regs },
    files: Object.fromEntries(Object.entries(s.files).map(([k, v]) => [k, [...v]])),
    mem: [...s.mem],
    smem: [...s.mem].map((v) => signed(v, p.cellBits)),
    out: [...s.out],
    sout: s.out.map((v) => signed(v, c.acc ? c.regBits[c.acc] : p.wordBits)),
    inputsUsed: s.inputPos,
    selfModified: s.selfModified,
    passed: tasks.filter((t) => t.pass).map((t) => t.id),
    tasks,
    ...extra,
  };
}

export function machineFacts(machine: string, s: MachineState, tasks: TaskSummary[] = [], extra: Record<string, unknown> = {}): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'machine', machine, kernel: s.profile.id, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    machine: machineScope(s, tasks, extra),
  };
}
