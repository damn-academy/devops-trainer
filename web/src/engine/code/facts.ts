// The runner's facts in the platform's format (dt.facts/v1, core/types.ts),
// so lesson goals and exams judge code tasks with the same predicates as
// machines (core/predicate.ts). One machine per editor, kind 'code', with
// the scope `code`:
//
//   code.lang                      the language of the editor
//   code.runs                      how many times the program ran
//   code.last.ok / .error / .stdout / .ticks   the last run
//   code.checks                    how many times the learner pressed Check
//   code.passed                    ids of the tasks whose check passed
//   code.tasks[id=…].pass          a task's last check
//   code.tasks[id=…].tests[id=…]   one test: pass, kind, passed, total,
//                                  exponent (growth), killed and total
//                                  mutants (mutation), size (counterexample)
//
// Example goal: { when: "code.passed has 'sum-digits'" } or
// { when: "code.tasks[id=sort].tests[id=growth].exponent <= 1.3" }.

import type { Facts } from '../../core/types';
import type { CheckReport, LangId, RunResult } from './types';

export interface CodeState {
  lang: LangId;
  runs: number;
  checks: number;
  last?: RunResult;
  reports: Record<string, CheckReport>;
}

export function codeFacts(machine: string, s: CodeState): Facts {
  const tasks = Object.values(s.reports).map((r) => ({
    id: r.task,
    pass: r.pass,
    timedOut: !!r.timedOut,
    tests: r.tests.map((t) => ({
      id: t.id,
      kind: t.kind,
      pass: t.pass,
      passed: t.passed,
      total: t.total,
      ...(t.error ? { error: t.error.type } : {}),
      ...(t.growth ? { exponent: t.growth.exponent, ops: t.growth.ops } : {}),
      ...(t.mutants ? { killed: t.mutants.killed, mutants: t.mutants.total } : {}),
      ...(t.counter ? { size: t.counter.size, differs: t.counter.differs } : {}),
      ...(t.extra ?? {}),
    })),
  }));
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'code', machine, kernel: s.lang, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    code: {
      lang: s.lang,
      runs: s.runs,
      checks: s.checks,
      last: s.last ? { ok: s.last.ok, error: s.last.error?.type ?? null, line: s.last.error?.line ?? null, stdout: s.last.stdout.slice(-4000), ticks: s.last.ticks ?? null } : null,
      passed: tasks.filter((t) => t.pass).map((t) => t.id),
      tasks,
    },
  };
}
