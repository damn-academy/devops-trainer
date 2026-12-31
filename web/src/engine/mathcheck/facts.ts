// The facts of the mathcheck widget in the platform's format (dt.facts/v1),
// scope `mathcheck`, so lesson goals and exams judge a mathematical answer
// with the same predicates as a lab:
//
//   mathcheck.task              the task id
//   mathcheck.type              the answer type (number, expr, matrix…)
//   mathcheck.pass              the last check passed
//   mathcheck.attempts          checks made
//   mathcheck.mistake           the id of the known mistake the last answer matched, or ''
//   mathcheck.answer            the last answer as plain text
//   mathcheck.seed              the seed of a generated variant, or ''
//   mathcheck.passed            ids of tasks whose check passed
//
// Example goal: { when: "mathcheck.passed has 'chain-rule'" }.

import type { Facts } from '../../core/types';

export interface MathState {
  task: string;
  type: string;
  pass: boolean;
  attempts: number;
  mistake: string;
  answer: string;
  seed: string;
}

export function mathFacts(machine: string, s: MathState): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'mathcheck', machine, kernel: s.type, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    mathcheck: { ...s, passed: s.pass ? [s.task] : [] },
  };
}
