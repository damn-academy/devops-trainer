// Facts of the semi engine in the platform's format (dt.facts/v1), scope
// `semi` (schema semi.facts/v1), so lesson goals and exams judge a circuit
// by the values the solver computed, not by how it is drawn, with the same
// predicates as every lab (core/predicate.ts):
//
//   semi.schema                  'semi.facts/v1'
//   semi.circuit                 the id of the board or model
//   semi.converged               the solver found a solution
//   semi.shorts                  number of sources shorted by a wire or switch
//   semi.nodes[label=out].v      voltage of a node, V (label: the pin name, or the node id)
//   semi.parts[id=r1].i / .v     current a→b, A, and voltage a − b, V, of a part
//   semi.parts[kind=led].on / .over / .burnt
//   semi.counts.resistor         number of parts of each kind
//   semi.charge[label=gate].tauNs / .halfNs / .final
//                                a transient: time to 63.2 % of the final voltage and
//                                to half of the supply, ns, and the steady voltage, V
//   semi.t                       model time of the last solve, s
//
// Example goal: { when: "semi.nodes[label=out].v >= 1.14 && semi.nodes[label=out].v <= 1.26 && semi.shorts = 0" }.

import type { Facts } from '../../core/types';
import type { Circuit, PartKind, Solution } from './circuit';

export const SEMI_FACTS_SCHEMA = 'semi.facts/v1';

export interface ChargeFact {
  node: string;
  label: string;
  final: number;
  tauNs: number | null;
  halfNs: number | null;
}

export interface SemiState {
  circuit: string;
  c: Circuit;
  s: Solution;
  /** Node id → the pin name a goal reads (`out`, `gate`). */
  labels?: Record<string, string>;
  charge?: ChargeFact[];
}

const round = (x: number, d = 9): number => (Number.isFinite(x) ? Number(x.toPrecision(d)) : 0);

export function semiScope(st: SemiState): Record<string, unknown> {
  const { c, s } = st;
  const labels = st.labels ?? {};
  const nodes = Object.keys(s.v).map((id) => ({ id, label: labels[id] ?? id, v: round(s.v[id]) }));
  const counts: Partial<Record<PartKind, number>> = {};
  for (const p of c.parts) counts[p.kind] = (counts[p.kind] ?? 0) + 1;
  const parts = c.parts.map((p) => ({
    id: p.id,
    kind: p.kind,
    value: p.value ?? 0,
    i: round(s.i[p.id] ?? 0),
    v: round(s.vd[p.id] ?? 0),
    ...(p.kind === 'led' ? { on: !!s.light[p.id]?.on, over: !!s.light[p.id]?.over, burnt: !!p.burnt, color: p.color ?? 'red' } : {}),
    ...(p.kind === 'switch' ? { closed: !!p.closed } : {}),
  }));
  return {
    schema: SEMI_FACTS_SCHEMA,
    circuit: st.circuit,
    converged: s.converged,
    shorts: s.shorts.length,
    nodes,
    parts,
    counts,
    charge: (st.charge ?? []).map((x) => ({ ...x, final: round(x.final), tauNs: x.tauNs === null ? null : round(x.tauNs, 6), halfNs: x.halfNs === null ? null : round(x.halfNs, 6) })),
    t: s.t,
  };
}

export function semiFacts(machine: string, st: SemiState): Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'semi', machine, kernel: 'mna', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: machine,
    vars: {},
    procs: [],
    files: {},
    term: {},
    semi: semiScope(st),
  };
}
