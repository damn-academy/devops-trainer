// The two engine additions of module 9 of the course arch: the structural
// Verilog of a circuit (verilog.ts) and the mapping of a combinational
// circuit onto four-input lookup tables with its placement on a grid
// (fpga.ts). The Verilog of the reference circuits is stable and names
// every part; a full adder takes two tables, a two-bit adder three and a
// four-bit ripple-carry adder eight; the mapped netlist passes the same
// spec as the circuit, and a circuit that needs more tables than allowed is
// refused; an adder built from learner library chips (built here, not taken
// from module 7) maps like one built from gates; placement is deterministic,
// and carrying a table away from its neighbours makes the wires longer.

import { describe, expect, it } from 'vitest';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { checkFpga, lutCircuit, mapToLuts, moveLut, pathOf, place } from '../src/engine/logic/fpga';
import { libraryFile, mergeLibrary } from '../src/engine/logic/library';
import { referenceFile } from '../src/engine/logic/refs';
import { checkChip, type ChipSpec } from '../src/engine/logic/spec';
import type { CircuitFile, PortDecl } from '../src/engine/logic/types';
import { linesOfPart, toVerilog } from '../src/engine/logic/verilog';

const ports = (...names: string[]): PortDecl[] => names.map((name) => ({ name }));

const FA: CircuitFile = circuit('fa', chipDef('fa', ['a', 'b', 'cin'], ['s', 'cout'],
  [part('x1', 'xor'), part('x2', 'xor'), part('a1', 'and'), part('a2', 'and'), part('o1', 'or')],
  'a x1.a; b x1.b; x1.y x2.a; cin x2.b; x2.y s; a a1.a; b a1.b; x1.y a2.a; cin a2.b; a1.y o1.a; a2.y o1.b; o1.y cout'));

/** A ripple-carry adder of `n` bits from the full adder above. */
function ripple(n: number): CircuitFile {
  const bits = Array.from({ length: n }, (_, k) => k);
  return circuit(`add${n}`, FA.chips[0], chipDef(`add${n}`, [...bits.flatMap((k) => [`a${k}`, `b${k}`]), 'cin'], [...bits.map((k) => `s${k}`), 'cout'],
    bits.map((k) => part(`fa${k}`, 'chip:fa')),
    bits.map((k) => `a${k} fa${k}.a; b${k} fa${k}.b; fa${k}.s s${k}; ${k === 0 ? 'cin' : `fa${k - 1}.cout`} fa${k}.cin`).join('; ') + `; fa${n - 1}.cout cout`));
}

const faSpec: ChipSpec = {
  id: 'test.fa', name: { ru: 'полный сумматор', en: 'full adder' }, inputs: ports('a', 'b', 'cin'), outputs: ports('s', 'cout'),
  comb(i, o) { const t = i[0] + i[1] + i[2]; o[0] = t & 1; o[1] = t >> 1; },
};
const add2Spec: ChipSpec = {
  id: 'test.add2', name: { ru: 'двухбитный сумматор', en: 'two-bit adder' }, inputs: ports('a1', 'a0', 'b1', 'b0'), outputs: ports('s1', 's0', 'c'),
  comb(i, o) { const t = i[0] * 2 + i[1] + i[2] * 2 + i[3]; o[0] = (t >> 1) & 1; o[1] = t & 1; o[2] = (t >> 2) & 1; },
};
const add4Spec: ChipSpec = {
  id: 'test.add4', name: { ru: 'четырёхбитный сумматор', en: 'four-bit adder' },
  inputs: ports('a0', 'b0', 'a1', 'b1', 'a2', 'b2', 'a3', 'b3', 'cin'), outputs: ports('s0', 's1', 's2', 's3', 'cout'),
  comb(i, o) { const a = i[0] + 2 * i[2] + 4 * i[4] + 8 * i[6]; const b = i[1] + 2 * i[3] + 4 * i[5] + 8 * i[7]; const t = a + b + i[8]; for (let k = 0; k < 4; k++) o[k] = (t >> k) & 1; o[4] = (t >> 4) & 1; },
};

const ADD2: CircuitFile = circuit('add2', chipDef('add2', ['a1', 'a0', 'b1', 'b0'], ['s1', 's0', 'c'],
  [part('x0', 'xor'), part('n0', 'and'), part('x1', 'xor'), part('x2', 'xor'), part('n1', 'and'), part('n2', 'and'), part('o1', 'or')],
  'a0 x0.a; b0 x0.b; x0.y s0; a0 n0.a; b0 n0.b; a1 x1.a; b1 x1.b; x1.y x2.a; n0.y x2.b; x2.y s1; a1 n1.a; b1 n1.b; x1.y n2.a; n0.y n2.b; n1.y o1.a; n2.y o1.b; o1.y c'));

describe('structural Verilog', () => {
  it('writes the full adder as a fixed text: one port per line, a wire per inner net, a primitive per gate', () => {
    expect(toVerilog(FA).text).toBe([
      'module fa (', '  input  a,', '  input  b,', '  input  cin,', '  output s,', '  output cout', ');',
      '  wire x1_y;', '  wire a1_y;', '  wire a2_y;',
      '  xor x1 (x1_y, a, b);', '  xor x2 (s, x1_y, cin);', '  and a1 (a1_y, a, b);', '  and a2 (a2_y, x1_y, cin);', '  or o1 (cout, a1_y, a2_y);',
      'endmodule',
    ].join('\n'));
  });

  it('is deterministic and names every part of every chip of the reference circuits, library chips as submodules', () => {
    for (const main of ['full-adder', 'alu1', 'regfile', 'sr-latch']) {
      const f = referenceFile(main);
      if (!f.chips.some((c) => c.id === main)) continue;
      const a = toVerilog(f), b = toVerilog(structuredClone(f));
      expect(a.text, main).toBe(b.text);
      const used = new Set(Object.keys(a.modules));
      for (const c of f.chips.filter((x) => used.has(x.id)))
        for (const p of c.parts) expect(linesOfPart(a, c.id, p.id).length, `${main}: ${c.id}.${p.id}`).toBeGreaterThan(0);
      expect(Object.keys(a.modules).at(-1), main).toBe(main);
    }
    const r = toVerilog(ripple(2));
    expect(Object.keys(r.modules)).toEqual(['fa', 'add2']);
    expect(r.text).toContain('  fa fa1 (.a(a1), .b(b1), .cin(fa0_cout), .s(s1), .cout(cout));');
  });

  it('maps every line of a part back to it, and keeps an input wired straight to an output as an assign', () => {
    const v = toVerilog(FA);
    for (const p of FA.chips[0].parts) { const ls = linesOfPart(v, 'fa', p.id); expect(ls).toHaveLength(1); expect(v.lines[ls[0]].text).toContain(` ${p.id} (`); }
    const wire = toVerilog(circuit('w', chipDef('w', ['a'], ['y'], [], 'a y')));
    expect(wire.text).toContain('  assign y = a;');
  });
});

describe('lookup tables', () => {
  it('a full adder takes two tables, a two-bit adder three and a four-bit ripple adder eight, each with the truth table of its output', () => {
    const fa = mapToLuts(FA);
    expect(fa.luts.map((l) => [l.signal, l.inputs.join(','), l.table.join('')])).toEqual([['s', 'a,b,cin', '01101001'], ['cout', 'a,b,cin', '00010111']]);
    expect(mapToLuts(ADD2).luts).toHaveLength(3);
    expect(mapToLuts(ripple(4)).luts).toHaveLength(8);
    expect(mapToLuts(ripple(4)).depth).toBe(4);
  });

  it('the mapped netlist passes the same spec as the circuit', () => {
    for (const [file, spec] of [[FA, faSpec], [ADD2, add2Spec], [ripple(4), add4Spec]] as const) {
      expect(checkChip(file, file.main, spec).pass, spec.id).toBe(true);
      const luts = lutCircuit(mapToLuts(file), file.chips.find((c) => c.id === file.main)!);
      expect(checkChip(luts, luts.main, spec).pass, spec.id).toBe(true);
      expect(luts.chips[0].parts.filter((p) => p.type === 'rom')).toHaveLength(mapToLuts(file).luts.length);
    }
  });

  it('refuses a circuit that needs more tables than allowed, and one that is wrong after mapping', () => {
    expect(checkFpga(ADD2, 'add2', add2Spec, { maxLuts: 3 }).pass).toBe(true);
    const tight = checkFpga(ADD2, 'add2', add2Spec, { maxLuts: 2 });
    expect(tight.pass).toBe(false);
    expect(tight.message!.ru).toContain('занимает таблиц: 3');
    const wrong = structuredClone(ADD2);
    wrong.chips[0].parts.find((p) => p.id === 'o1')!.type = 'and';
    const w = checkFpga(wrong, 'add2', add2Spec, { maxLuts: 3 });
    expect(w.pass).toBe(false);
    expect(w.message!.ru).toMatch(/не прошла проверку/);
  });

  it('an adder of learner library chips HA and FA maps onto the same three tables', () => {
    const HA = libraryFile(circuit('ha', chipDef('ha', ['a', 'b'], ['s', 'c'], [part('x', 'xor'), part('n', 'and')], 'a x.a; b x.b; x.y s; a n.a; b n.b; n.y c')), 'ha', 'HA', { ru: 'полусумматор', en: 'half adder' });
    const FAL = libraryFile(structuredClone(FA), 'fa', 'FA', { ru: 'полный сумматор', en: 'full adder' });
    const mine = mergeLibrary(circuit('add2', chipDef('add2', ['a1', 'a0', 'b1', 'b0'], ['s1', 's0', 'c'], [part('h', 'chip:HA'), part('f', 'chip:FA')],
      'a0 h.a; b0 h.b; h.s s0; a1 f.a; b1 f.b; h.c f.cin; f.s s1; f.cout c')), [HA, FAL]);
    expect(checkChip(mine, 'add2', add2Spec).pass).toBe(true);
    const r = checkFpga(mine, 'add2', add2Spec, { maxLuts: 3 });
    expect(r.pass, JSON.stringify(r.message)).toBe(true);
    expect(r.mapping!.luts.map((l) => l.table.join(''))).toEqual(mapToLuts(ADD2).luts.map((l) => l.table.join('')));
  });

  it('refuses parts that are not combinational logic with a sentence', () => {
    const latch = circuit('l', chipDef('l', ['d', 'e'], ['q'], [part('m', 'dlatch')], 'd m.d; e m.en; m.q q'));
    expect(() => mapToLuts(latch)).toThrow();
  });
});

describe('placement and routing', () => {
  it('is deterministic, fits the die, and a wire between neighbours passes one switch box', () => {
    const m = mapToLuts(ripple(4));
    const a = place(m, { cols: 5, rows: 3 }), b = place(mapToLuts(ripple(4)), { cols: 5, rows: 3 });
    expect(a).toEqual(b);
    const sites = Object.values(a.at).map((s) => `${s.col},${s.row}`);
    expect(new Set(sites).size).toBe(8);
    for (const s of Object.values(a.at)) { expect(s.col >= 0 && s.col < 5 && s.row >= 0 && s.row < 3).toBe(true); }
    expect(pathOf({ col: 0, row: 0 }, { col: 1, row: 0 }, 5)).toHaveLength(1);
    expect(a.length).toBe(a.routes.reduce((x, r) => x + r.switches.length, 0));
  });

  it('carrying a table to the far corner makes the wires longer than the engine’s placement', () => {
    for (const f of [FA, ADD2, ripple(2), ripple(4)]) {
      const m = mapToLuts(f);
      const p = place(m, { cols: 5, rows: 3 });
      let worst = p.length;
      for (const l of m.luts) for (const to of [{ col: 4, row: 0 }, { col: 4, row: 2 }, { col: 0, row: 2 }]) worst = Math.max(worst, moveLut(p, m, l.id, to).length);
      expect(worst, f.main).toBeGreaterThan(p.length);
      for (const l of m.luts) for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) expect(moveLut(p, m, l.id, { col: c, row: r }).length, `${f.main} ${l.id}`).toBeGreaterThanOrEqual(p.length);
    }
  });
});
