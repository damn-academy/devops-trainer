// The facts of the lambda widget in the platform's format (dt.facts/v1),
// scope `lambda`:
//
//   lambda.term                the current term, printed
//   lambda.steps, .unfoldings  beta steps and unfolded definitions so far
//   lambda.normal              the current term is a normal form
//   lambda.recognized          library names and the numeral it equals
//   lambda.strategy            normal | applicative
//   lambda.passed              ids of tasks whose check passed
//   lambda.tasks[id=…].pass / .passed / .total
//
// Example goal: { when: "lambda.normal = true && lambda.recognized has '6'" }.

import type { Facts } from '../../core/types';

export interface LambdaState {
  term: string;
  steps: number;
  unfoldings: number;
  normal: boolean;
  recognized: string[];
  strategy: string;
  tasks: { id: string; pass: boolean; passed: number; total: number }[];
}

export function lambdaFacts(machine: string, s: LambdaState): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'lambda', machine, kernel: s.strategy, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    lambda: { ...s, passed: s.tasks.filter((t) => t.pass).map((t) => t.id) },
  };
}
