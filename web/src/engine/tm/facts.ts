// The facts of the Turing machine widget in the platform's format
// (dt.facts/v1), scope `tm`:
//
//   tm.mode                  tm | dfa
//   tm.steps, tm.cells       steps made and cells visited
//   tm.outcome               accept | reject | halt | stuck | limit | running
//   tm.state, tm.tape, tm.head
//   tm.states, tm.rules      size of the learner's table
//   tm.passed                ids of tasks whose check passed
//   tm.tasks[id=…].pass / .passed / .total
//
// Example goal: { when: "tm.passed has 'eraser'" }.

import type { Facts } from '../../core/types';
import { ruleCount, type TM } from './core';

export interface TmTaskSummary {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
}

export function tmFacts(machine: string, m: TM, tasks: TmTaskSummary[] = [], extra: Record<string, unknown> = {}): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'tm', machine, kernel: m.spec.mode, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    tm: {
      mode: m.spec.mode,
      steps: m.steps,
      cells: m.cellsUsed(),
      outcome: m.outcome ?? 'running',
      state: m.state,
      tape: m.tapeString(0),
      head: m.heads[0],
      states: m.spec.states.length,
      rules: ruleCount(m.spec),
      passed: tasks.filter((t) => t.pass).map((t) => t.id),
      tasks,
      ...extra,
    },
  };
}
