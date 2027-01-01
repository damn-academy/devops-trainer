// Facts of the logic engine in the platform's format (dt.facts/v1), scope
// `logic` (schema logic.facts/v1), so lesson goals and exams judge circuits
// with the same predicates as every lab (core/predicate.ts):
//
//   logic.schema                  'logic.facts/v1'
//   logic.chip, logic.mode        the chip on the canvas, event | cycle | switch
//   logic.passed                  ids of specs the chip passed
//   logic.specs[id=…].pass / .passed / .total / .mismatch
//   logic.verified                ids of chips marked verified in the library
//   logic.parts, .transistors     parts of the chip, CMOS transistors of its gates
//   logic.depth, .delay           critical path: gate levels, sum of delays
//   logic.conflicts               bus conflicts seen
//   logic.oscillating, .shorts    the circuit oscillates / short circuits (switch mode)
//   logic.reversible.bijective / .ancilla / .garbage
//   logic.cosim.pass / .retired / .cycles / .cpi / .diff
//   logic.frameHash               hash of the framebuffer picture
//
// Example goal: { when: "logic.passed has 'full-adder' && logic.depth <= 3" }.

import type { Facts } from '../../core/types';
import type { CosimResult } from './cosim';
import type { ReversibleReport } from './reversible';
import type { CheckResult } from './spec';
import type { Mode } from './types';

export const FACTS_SCHEMA = 'logic.facts/v1';

export interface LogicState {
  chip: string;
  mode: Mode;
  checks?: CheckResult[];
  verified?: string[];
  conflicts?: number;
  oscillating?: boolean;
  shorts?: number;
  reversible?: ReversibleReport;
  cosim?: CosimResult;
  frameHash?: string;
}

export function logicScope(s: LogicState, lang: 'ru' | 'en' = 'en'): Record<string, unknown> {
  const checks = s.checks ?? [];
  const stats = checks.find((c) => c.stats)?.stats;
  return {
    schema: FACTS_SCHEMA,
    chip: s.chip,
    mode: s.mode,
    passed: checks.filter((c) => c.pass).map((c) => c.spec),
    specs: checks.map((c) => ({ id: c.spec, pass: c.pass, passed: c.passed, total: c.total, mismatch: c.mismatch?.message[lang] ?? c.error?.message[lang] ?? c.violations[0]?.message[lang] ?? '' })),
    verified: s.verified ?? [],
    parts: stats?.parts ?? 0,
    transistors: stats?.transistors ?? 0,
    depth: stats?.depth ?? 0,
    delay: stats?.delay ?? 0,
    conflicts: s.conflicts ?? checks.reduce((a, c) => a + c.conflicts.length, 0),
    oscillating: s.oscillating ?? checks.some((c) => !!c.oscillation),
    shorts: s.shorts ?? 0,
    reversible: s.reversible ? { bijective: s.reversible.bijective, injective: s.reversible.injective, ancilla: s.reversible.ancilla, garbage: s.reversible.garbage, wellFormed: s.reversible.wellFormed } : null,
    cosim: s.cosim ? { pass: s.cosim.pass, retired: s.cosim.retired, cycles: s.cosim.cycles, cpi: s.cosim.cpi, diff: s.cosim.diff?.message[lang] ?? '' } : null,
    frameHash: s.frameHash ?? '',
  };
}

export function logicFacts(machine: string, s: LogicState, lang: 'ru' | 'en' = 'en'): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'logic', machine, kernel: s.mode, at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    logic: logicScope(s, lang),
  };
}
