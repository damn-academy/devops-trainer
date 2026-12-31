// Module 4 of csintro: the pure logic of the gate editor (gates-core), a
// reference circuit for every task, the simplifier chains (every step keeps
// the truth table, the broken chain does not), the models' truth tables
// and the exam variants computed rather than typed.

import { describe, expect, it } from 'vitest';
import { combos, equivalent, evalNode, parse } from '../src/blocks/csintro/m04/expr';
import { ADDITIONS, SIMPLIFY, addOut } from '../src/blocks/csintro/m04/exam';
import { BY_TABLE, FULL_ADDER_DIAGRAM } from '../src/blocks/csintro/m04/final';
import { addGate, check, closesLoop, connect, disconnect, emptyCircuit, gateOut, removeGate, simulate, TASKS, type Circuit, type GateKind } from '../src/blocks/csintro/m04/models/gates-core';
import { relayLit } from '../src/blocks/csintro/m04/models/relay';
import { CHAINS } from '../src/blocks/csintro/m04/models/simplifier';
import { litOf } from '../src/blocks/csintro/m04/models/switches';
import { LIGHT_REF } from '../src/blocks/csintro/m04/tasks';

/** Build a circuit: gates in order (ids g1, g2, …), then wires sink → source. */
function build(task: string, kinds: GateKind[], wires: Record<string, string>): Circuit {
  let c = emptyCircuit(TASKS[task]);
  for (const k of kinds) c = addGate(c, k);
  for (const [sink, src] of Object.entries(wires)) {
    const n = connect(c, sink, src);
    expect(n, `${sink} ← ${src}`).not.toBeNull();
    c = n!;
  }
  return c;
}

const REF: Record<string, () => Circuit> = {
  sandbox: () => build('sandbox', ['XOR'], { 'g1:0': 'in:A', 'g1:1': 'in:B', 'out:Y': 'g1.0' }),
  'nand-not': () => build('nand-not', ['NAND'], { 'g1:0': 'in:A', 'g1:1': 'in:A', 'out:Y': 'g1.0' }),
  'nand-and': () => build('nand-and', ['NAND', 'NAND'], { 'g1:0': 'in:A', 'g1:1': 'in:B', 'g2:0': 'g1.0', 'g2:1': 'g1.0', 'out:Y': 'g2.0' }),
  'nand-or': () => build('nand-or', ['NAND', 'NAND', 'NAND'], { 'g1:0': 'in:A', 'g1:1': 'in:A', 'g2:0': 'in:B', 'g2:1': 'in:B', 'g3:0': 'g1.0', 'g3:1': 'g2.0', 'out:Y': 'g3.0' }),
  'half-adder': () => build('half-adder', ['XOR', 'AND'], { 'g1:0': 'in:A', 'g1:1': 'in:B', 'g2:0': 'in:A', 'g2:1': 'in:B', 'out:S': 'g1.0', 'out:C': 'g2.0' }),
  'full-adder': () => build('full-adder', ['XOR', 'AND', 'XOR', 'AND', 'OR'], {
    'g1:0': 'in:A', 'g1:1': 'in:B', 'g2:0': 'in:A', 'g2:1': 'in:B',
    'g3:0': 'g1.0', 'g3:1': 'in:Cin', 'g4:0': 'g1.0', 'g4:1': 'in:Cin',
    'g5:0': 'g2.0', 'g5:1': 'g4.0', 'out:S': 'g3.0', 'out:Cout': 'g5.0',
  }),
  adder4: () => build('adder4', ['FA', 'FA', 'FA', 'FA'], {
    'g1:0': 'in:A0', 'g1:1': 'in:B0', 'g1:2': 'k:0',
    'g2:0': 'in:A1', 'g2:1': 'in:B1', 'g2:2': 'g1.1',
    'g3:0': 'in:A2', 'g3:1': 'in:B2', 'g3:2': 'g2.1',
    'g4:0': 'in:A3', 'g4:1': 'in:B3', 'g4:2': 'g3.1',
    'out:S0': 'g1.0', 'out:S1': 'g2.0', 'out:S2': 'g3.0', 'out:S3': 'g4.0', 'out:C4': 'g4.1',
  }),
  light: () => build('light', ['AND', 'OR', 'NOT', 'AND'], { 'g1:0': 'in:P', 'g1:1': 'in:D', 'g2:0': 'g1.0', 'g2:1': 'in:M', 'g3:0': 'in:G', 'g4:0': 'g2.0', 'g4:1': 'g3.0', 'out:L': 'g4.0' }),
};

describe('gates-core', () => {
  it('computes each gate by its truth table', () => {
    const t = [[false, false], [false, true], [true, false], [true, true]] as boolean[][];
    expect(t.map((x) => gateOut('AND', x)[0])).toEqual([false, false, false, true]);
    expect(t.map((x) => gateOut('OR', x)[0])).toEqual([false, true, true, true]);
    expect(t.map((x) => gateOut('NAND', x)[0])).toEqual([true, true, true, false]);
    expect(t.map((x) => gateOut('XOR', x)[0])).toEqual([false, true, true, false]);
    expect(gateOut('NOT', [true])).toEqual([false]);
    expect(gateOut('FA', [true, true, true])).toEqual([true, true]);
    expect(gateOut('FA', [true, false, true])).toEqual([false, true]);
  });

  it('has a reference circuit for every task, checked on all combinations', () => {
    for (const [id, spec] of Object.entries(TASKS)) {
      const r = check(REF[id](), spec);
      expect(r.works, id).toBe(true);
      expect(r.ok, id).toBe(true);
      expect(r.rows, id).toBe(2 ** spec.inputs.length);
    }
    expect(check(REF.adder4(), TASKS.adder4).rows).toBe(256);
  });

  it('solves the light task in four gates, within the limit of six', () => {
    expect(check(REF.light(), TASKS.light).gates).toBe(4);
    let c = REF.light();
    for (let i = 0; i < 3; i++) c = addGate(c, 'NOT');
    const r = check(c, TASKS.light);
    expect(r.works).toBe(true);
    expect(r.overLimit).toBe(true);
    expect(r.ok).toBe(false);
  });

  it('does not pass a circuit that is right only for some combinations', () => {
    const or = build('half-adder', ['OR', 'AND'], { 'g1:0': 'in:A', 'g1:1': 'in:B', 'g2:0': 'in:A', 'g2:1': 'in:B', 'out:S': 'g1.0', 'out:C': 'g2.0' });
    const r = check(or, TASKS['half-adder']);
    expect(r.works).toBe(false);
    expect(r.matched).toBe(3);
    expect(r.bad?.env).toEqual({ A: true, B: true });
  });

  it('reports unwired outputs as null and does not pass them', () => {
    const c = disconnect(REF['half-adder'](), 'out:C');
    expect(simulate(c, { A: true, B: true }).outs.C).toBeNull();
    const r = check(c, TASKS['half-adder']);
    expect(r.works).toBe(false);
    expect(r.unwired).toEqual(['C']);
  });

  it('refuses a wire that closes a loop', () => {
    const c = REF['nand-and']();
    expect(closesLoop(c, 'g1:0', 'g2.0')).toBe(true);
    expect(connect(c, 'g1:0', 'g2.0')).toBeNull();
    expect(connect(c, 'g1:0', 'g1.0')).toBeNull();
    expect(connect(c, 'g2:0', 'in:A')).not.toBeNull();
  });

  it('removes a gate together with its wires', () => {
    const c = removeGate(REF['half-adder'](), 'g1');
    expect(c.gates.map((g) => g.id)).toEqual(['g2']);
    expect(Object.keys(c.wires).sort()).toEqual(['g2:0', 'g2:1', 'out:C']);
    expect(addGate(c, 'XOR').gates.map((g) => g.id)).toEqual(['g2', 'g1']);
  });

  it('does not count a gate of a kind the task forbids', () => {
    const c = build('nand-not', ['NAND'], { 'g1:0': 'in:A', 'g1:1': 'in:A', 'out:Y': 'g1.0' });
    const withNot = { ...c, gates: [...c.gates, { id: 'g2', kind: 'NOT' as const }], wires: { ...c.wires, 'g2:0': 'in:A', 'out:Y': 'g2.0' } };
    const r = check(withNot, TASKS['nand-not']);
    expect(r.foreign).toEqual(['g2']);
    expect(r.works).toBe(false);
  });
});

describe('formulas and the simplifier', () => {
  it('parses Python precedence: not, then and, then or', () => {
    expect(evalNode(parse('not True or True and False'), {})).toBe(false);
    expect(evalNode(parse('a or b and c'), { a: true, b: false, c: false })).toBe(true);
    expect(evalNode(parse('(a or b) and c'), { a: true, b: false, c: false })).toBe(false);
    expect(combos(['a', 'b']).length).toBe(4);
  });

  it('keeps the truth table at every step of every chain, and the broken chain does not', () => {
    for (const [id, ch] of Object.entries(CHAINS)) {
      for (const s of ch.steps) expect(equivalent(ch.steps[0].f, s.f), `${id}: ${s.f}`).toBe(true);
      if (ch.fake) expect(ch.fake.slice(1).every((s) => !equivalent(ch.fake![0].f, s.f)), id).toBe(true);
    }
    expect(equivalent(CHAINS.light.steps.at(-1)!.f, LIGHT_REF)).toBe(true);
  });

  it('draws the truth tables of the switch and relay models from the operations', () => {
    for (const a of [0, 1]) for (const b of [0, 1]) {
      expect(litOf('and', a, b)).toBe(a === 1 && b === 1);
      expect(litOf('or', a, b)).toBe(a === 1 || b === 1);
      expect(relayLit('series', a, b)).toBe(a === 1 && b === 1);
      expect(relayLit('parallel', a, b)).toBe(a === 1 || b === 1);
    }
    expect(litOf('not', 1, 0)).toBe(false);
    expect(litOf('not', 0, 0)).toBe(true);
  });
});

describe('exam variants', () => {
  const G: Record<string, (a: boolean, b: boolean) => boolean> = { and: (a, b) => a && b, or: (a, b) => a || b, xor: (a, b) => a !== b, nand: (a, b) => !(a && b) };

  it('every circuit-by-table variant has exactly one set of gates that fits', () => {
    for (const v of BY_TABLE) {
      const fits: string[] = [];
      for (const g1 of Object.keys(G)) for (const g2 of Object.keys(G)) for (const g3 of Object.keys(G)) {
        const col = combos(['A', 'B', 'C']).map((e) => (G[g3](G[g1](e.A, e.B), G[g2](e.B, e.C)) ? '1' : '0')).join('');
        if (col === v.column) fits.push(`${g1},${g2},${g3}`);
      }
      expect(fits, v.id).toEqual([v.answer.join(',')]);
    }
  });

  it('the labelled full adder computes A + B + Cin', () => {
    const g = Object.fromEntries(FULL_ADDER_DIAGRAM.slots.map((s) => [s.id, G[s.answer]]));
    for (const e of combos(['A', 'B', 'Cin'])) {
      const x1 = g.x1(e.A, e.B), a1 = g.a1(e.A, e.B), s = g.x2(x1, e.Cin), a2 = g.a2(x1, e.Cin), cout = g.o1(a1, a2);
      const n = Number(e.A) + Number(e.B) + Number(e.Cin);
      expect([s, cout]).toEqual([n % 2 === 1, n >= 2]);
    }
  });

  it('simplification options: the right one is equivalent, the wrong ones are not', () => {
    for (const s of SIMPLIFY) {
      expect(equivalent(s.formula, s.right), s.id).toBe(true);
      for (const w of s.wrong) expect(equivalent(s.formula, w), `${s.id}: ${w}`).toBe(false);
    }
  });

  it('addition outputs are the sum modulo 16 and the fifth bit', () => {
    for (const x of ADDITIONS) {
      const { s, c } = addOut(x.a, x.b);
      expect(parseInt(s, 2) + 16 * c).toBe(x.a + x.b);
      expect(s).not.toBe((x.a ^ x.b).toString(2).padStart(4, '0'));
    }
    expect(addOut(0b1011, 0b0110)).toEqual({ s: '0001', c: 1 });
    expect(addOut(0b0111, 0b0101)).toEqual({ s: '1100', c: 0 });
  });
});
