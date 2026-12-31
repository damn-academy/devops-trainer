// The facts of the proofsteps widget in the platform's format (dt.facts/v1),
// scope `proofsteps`:
//
//   proofsteps.mode        blocks | steps | induction | fitch | finderror
//   proofsteps.problem     the problem id
//   proofsteps.attempts    checks so far
//   proofsteps.pass        the last check passed
//   proofsteps.score       0…1 (partial credit of proof blocks; 1 or 0 elsewhere)
//   proofsteps.first       the first wrong line or step of the last check (index, kind), when there is one
//   proofsteps.lines       the number of lines or steps in the answer
//   proofsteps.passed      ids of problems solved in this widget
//
// Example goal: { when: "proofsteps.pass = true" }.

import type { Facts } from '../../core/types';

export type ProofMode = 'blocks' | 'steps' | 'induction' | 'fitch' | 'finderror';

export interface ProofState {
  mode: ProofMode;
  problem: string;
  attempts: number;
  pass: boolean;
  score: number;
  first?: { at: number; kind: string };
  lines: number;
  passed: string[];
}

export function proofFacts(machine: string, s: ProofState): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'proofsteps', machine, kernel: s.mode, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    proofsteps: { ...s },
  };
}
