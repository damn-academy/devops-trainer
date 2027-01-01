// Switch mode (transistors after Bryant's switch-level model) and reversible
// mode of the logic engine: CMOS NOT and NAND, the charge a floating node
// keeps, a six-transistor SRAM cell, short circuits, and the reversibility
// check with ancilla and garbage bits.

import { describe, expect, it } from 'vitest';
import { chipDef, circuit, part, checkReversible, flatten, SwitchSim, toBits } from '../src/engine/logic';
import { cmosNand, cmosNandBroken, cmosNot, reversibleAdder, sram6t } from '../src/engine/logic/refs';

const sw = (def: Parameters<typeof circuit>[1]) => new SwitchSim(flatten(circuit(def.id, def)));
const b = (s: SwitchSim, n: string) => toBits(s.get(n), 1);

describe('switch mode', () => {
  it('a CMOS inverter', () => {
    const s = sw(cmosNot);
    for (const a of [0, 1]) { s.set('a', a); s.settle(); expect(b(s, 'y')).toBe(String(1 - a)); expect(s.held('y').strength).toBe('driven'); }
    expect(s.shorts).toEqual([]);
  });
  it('a CMOS NAND of four transistors', () => {
    const s = sw(cmosNand);
    for (let k = 0; k < 4; k++) {
      s.set('a', k & 1); s.set('b', k >> 1); s.settle();
      expect(b(s, 'y')).toBe(k === 3 ? '0' : '1');
      expect(s.shorts).toEqual([]);
    }
  });
  it('an unknown gate makes the output unknown only when it matters', () => {
    const s = sw(cmosNand);
    s.set('a', 0); s.set('b', 'x'); s.settle();
    expect(b(s, 'y')).toBe('1');
    s.set('a', 1); s.settle();
    expect(b(s, 'y')).toBe('X');
  });
  it('a node cut off from every source keeps its charge, and the charge can leak away', () => {
    // A pass transistor: while g = 1 the input reaches the node; when g drops, the node stores the last value.
    const def = chipDef('pass', ['d', 'g'], ['q'], [part('t', 'nmos')], 'g t.g; d t.a; t.b q');
    const s = new SwitchSim(flatten(circuit('pass', def)), { decayAfter: 2 });
    s.set('g', 1); s.set('d', 1); s.settle();
    expect(b(s, 'q')).toBe('1');
    expect(s.held('q').strength).toBe('driven');
    s.set('g', 0); s.set('d', 0); s.settle();
    expect(b(s, 'q')).toBe('1');
    expect(s.held('q').strength).toBe('charge');
    s.settle(); s.settle();
    expect(b(s, 'q')).toBe('X');
  });
  it('a six-transistor SRAM cell is written through strong access transistors and holds its bit', () => {
    const s = sw(sram6t);
    s.set('wl', 1); s.set('bl', 1); s.set('blb', 0); s.settle();
    expect([b(s, 'q'), b(s, 'qb')]).toEqual(['1', '0']);
    expect(s.shorts).toEqual([]);
    // Word line off, bit lines released: the inverters hold the bit.
    s.set('wl', 0); s.set('bl', 'z'); s.set('blb', 'z'); s.settle();
    expect([b(s, 'q'), b(s, 'qb')]).toEqual(['1', '0']);
    expect(s.held('q').strength).toBe('driven');
    // Write the opposite value: the strong access transistors win the fight with the inverters.
    s.set('wl', 1); s.set('bl', 0); s.set('blb', 1); s.settle();
    expect([b(s, 'q'), b(s, 'qb')]).toEqual(['0', '1']);
    s.set('wl', 0); s.set('bl', 'z'); s.set('blb', 'z'); s.settle();
    expect([b(s, 'q'), b(s, 'qb')]).toEqual(['0', '1']);
  });
  it('with access transistors no stronger than the inverters, the write does not win and the cell stays unknown', () => {
    const weak = structuredClone(sram6t);
    for (const p of weak.parts) if (p.id.startsWith('ax')) delete p.params;
    const s = sw(weak);
    s.set('wl', 1); s.set('bl', 1); s.set('blb', 0); s.settle();
    expect([b(s, 'q'), b(s, 'qb')]).toEqual(['X', 'X']);
  });
  it('a NAND with the nMOS transistors in parallel shorts power to ground and names the transistors', () => {
    const s = sw(cmosNandBroken);
    s.set('a', 1); s.set('b', 0); s.settle();
    expect(b(s, 'y')).toBe('X');
    expect(s.shorts.length).toBe(1);
    const sc = s.shorts[0];
    expect(new Set(sc.transistors)).toEqual(new Set(['p2', 'n1']));
    expect(sc.message.ru).toMatch(/^Короткое замыкание: через открытые транзисторы/);
    expect(sc.message.ru).toContain('vdd и gnd');
    expect(sc.message.ru).not.toMatch(/молча|против/);
    s.set('a', 1); s.set('b', 1); s.settle();
    expect(b(s, 'y')).toBe('0');
    expect(s.shorts).toEqual([]);
  });
  it('a ring of three CMOS inverters never settles', () => {
    const parts = [part('vdd', 'power'), part('gnd', 'ground'), ...[1, 2, 3].flatMap((k) => [part(`p${k}`, 'pmos'), part(`n${k}`, 'nmos')]), part('t', 'nmos', { params: { strength: 'strong' } })];
    // Inverter k drives node p{k}.b, which feeds the gates of inverter k + 1; a pass transistor starts node 1.
    const wires = [1, 2, 3].map((k) => {
      const from = `p${k === 1 ? 3 : k - 1}.b`;
      return `${from} p${k}.g; ${from} n${k}.g; vdd.y p${k}.a; p${k}.b n${k}.a; n${k}.b gnd.y`;
    }).join('; ') + '; go t.g; start t.a; t.b p3.b; p3.b x1';
    const s = new SwitchSim(flatten(circuit('ring', chipDef('ring', ['start', 'go'], ['x1'], parts, wires))));
    s.set('go', 1); s.set('start', 0); s.settle();
    s.set('go', 0);
    const r = s.settle();
    expect(r.stable).toBe(false);
    expect(r.oscillation!.message.ru).toContain('кольцо из нечётного числа инверторов');
  });
  it('rejects parts that are not transistors', () => {
    expect(() => sw(chipDef('g', ['a'], ['y'], [part('g', 'not')], 'a g.a; g.y y'))).toThrowError(/switch mode/);
  });
});

describe('reversible mode', () => {
  it('the reversible full adder is a bijection with one ancilla bit and two garbage bits', () => {
    const r = checkReversible(circuit('rev-adder', reversibleAdder));
    expect(r).toMatchObject({ wellFormed: true, injective: true, bijective: true, inputBits: 4, outputBits: 4, ancilla: 1, garbage: 2 });
    expect(r.message.ru).toMatch(/^Схема обратима: каждому из 16 входов/);
  });
  it('an AND gate erases information and a split wire copies a bit: both are reported', () => {
    const def = chipDef('bad', ['a', 'b'], ['y', 'z'], [part('g', 'and'), part('n', 'cnot')], 'a g.a; b g.b; g.y y; a n.a; b n.b; n.ya z');
    const r = checkReversible(circuit('bad', def));
    expect(r.wellFormed).toBe(false);
    expect(r.problems.map((p) => p.code)).toEqual(['not-reversible', 'fan-out', 'fan-out']);
    expect(r.injective).toBe(false);
    expect(r.collision).toBeDefined();
  });
  it('the sum and carry of the reversible adder are right when the ancilla is 0', async () => {
    const { CycleSim } = await import('../src/engine/logic');
    const s = new CycleSim(flatten(circuit('rev-adder', reversibleAdder)));
    for (let k = 0; k < 8; k++) {
      const a = k & 1; const bb = (k >> 1) & 1; const c = k >> 2;
      s.set('a', a); s.set('b', bb); s.set('c', c); s.set('z', 0);
      expect(s.get('s').v).toBe(a ^ bb ^ c);
      expect(s.get('cout').v).toBe((a & bb) | (a & c) | (bb & c));
    }
  });
});
