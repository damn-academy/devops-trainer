// Reference circuits of the logic engine pass their specs; wrong circuits
// get a first-mismatch sentence; event and cycle modes agree on random
// combinational circuits; delays, oscillation and loops; verified chips,
// bit slices, measurements, storage, facts, demos, the worker protocol and
// co-simulation with a stub RV32 reference.

import { describe, expect, it } from 'vitest';
import {
  chipDef, circuit, part, checkChip, CycleSim, EventSim, flatten, promote, isVerified, refreshMarks, replicate, behaviouralResolver,
  criticalPath, countTransistors, exportCircuit, importCircuit, logicFacts, cosim, mapLibrary, LogicError,
  type ChipSpec, type CircuitFile, type Rv32Reference, type Rv32Retire, type ChipDef,
} from '../src/engine/logic';
import { alu1, alu1Spec, alu32Spec, dLatchGates, dLatchSpec, fullAdder, fullAdderGates, fullAdderSpec, halfAdder, halfAdderSpec, referenceFile, regfile, regfileSpec, srLatch, srLatchSpec, REFERENCE_SPECS, regfile32Spec } from '../src/engine/logic/refs';
import { DEMOS, DemoPlayer } from '../src/engine/logic/demos';
import { handle } from '../src/engine/logic/worker';
import { evaluate } from '../src/core/predicate';
import { makeRng } from '../src/engine/code/rng';
import { rv32Reference } from '../src/engine/rvlab/cosim';

const specs = new Map(REFERENCE_SPECS.map((s) => [s.id, s]));
const clean = (s: string) => expect(s).not.toMatch(/молча|против|netlist|bytecode|X-state|байт-код/i);

describe('reference circuits pass their specs', () => {
  it('half adder, full adder of half adders, full adder of gates', () => {
    expect(checkChip(circuit('half-adder', halfAdder), 'half-adder', halfAdderSpec).pass).toBe(true);
    const r = checkChip(circuit('full-adder', fullAdder, halfAdder), 'full-adder', fullAdderSpec);
    expect(r).toMatchObject({ pass: true, passed: 8, total: 8 });
    expect(checkChip(circuit('full-adder', fullAdderGates), 'full-adder', fullAdderSpec, { mode: 'cycle' }).pass).toBe(true);
  });
  it('the ALU slice, and the 4-bit and 32-bit ALUs replicated from it', () => {
    expect(checkChip(circuit('alu1', alu1), 'alu1', alu1Spec).pass).toBe(true);
    for (const w of [4, 32]) {
      const { def, spec } = replicate('alu1', alu1Spec, w);
      const file = circuit(def.id, def, alu1);
      for (const mode of ['event', 'cycle'] as const) {
        const r = checkChip(file, def.id, spec, { mode, seed: 'learner:alu:1' });
        expect(r.mismatch?.message.en).toBeUndefined();
        expect(r.pass).toBe(true);
        expect(r.total).toBeGreaterThan(w === 4 ? 1000 : 100);
      }
    }
  });
  it('the replicated 32-bit ALU passes the directly written 32-bit spec', () => {
    const { def, spec } = replicate('alu1', alu1Spec, 32);
    const direct = { ...alu32Spec, id: def.id };
    expect(checkChip(circuit(def.id, def, alu1), def.id, direct, { mode: 'cycle', seed: 'q' }).pass).toBe(true);
    // The chained slice model and the direct model agree.
    const ins = new Uint32Array(4); const o1 = new Uint32Array(2); const o2 = new Uint32Array(2); const st = new Uint32Array(1);
    const rng = makeRng(3);
    for (let k = 0; k < 2000; k++) {
      ins[0] = rng.int(0, 2 ** 32 - 1); ins[1] = rng.int(0, 2 ** 32 - 1); ins[2] = rng.int(0, 1); ins[3] = rng.int(0, 3);
      spec.comb(ins, o1, st); alu32Spec.comb(ins, o2, st);
      expect([...o1]).toEqual([...o2]);
    }
  });
  it('the 32-bit ALU subtracts and adds like JavaScript integers', () => {
    const { def } = replicate('alu1', alu1Spec, 32);
    const s = new CycleSim(flatten(circuit(def.id, def, alu1)));
    const rng = makeRng(7);
    for (let k = 0; k < 50; k++) {
      const a = rng.int(0, 2 ** 32 - 1); const b = rng.int(0, 2 ** 32 - 1);
      s.set('a', a); s.set('b', b); s.set('op', 3); s.set('cin', 1);
      expect(s.get('y').v).toBe((a - b) >>> 0);
      s.set('op', 2); s.set('cin', 0);
      expect(s.get('y').v).toBe((a + b) >>> 0);
      expect(s.get('cout').v).toBe(a + b > 0xffffffff ? 1 : 0);
    }
  });
  it('the register file passes clock sequences in both modes', () => {
    for (const mode of ['event', 'cycle'] as const) {
      const r = checkChip(circuit('regfile4x8', regfile), 'regfile4x8', regfileSpec, { mode, seed: 's' });
      expect(r.mismatch?.message.en).toBeUndefined();
      expect(r.pass).toBe(true);
    }
  });
  it('latches of gates pass level-sensitive specs in event mode and are rejected by cycle mode', () => {
    expect(checkChip(circuit('sr-latch', srLatch), 'sr-latch', srLatchSpec).pass).toBe(true);
    const f = circuit('d-latch', dLatchGates, srLatch);
    const r = checkChip(f, 'd-latch', dLatchSpec);
    expect(r.mismatch?.message.en).toBeUndefined();
    expect(r.pass).toBe(true);
    const c = checkChip(f, 'd-latch', dLatchSpec, { mode: 'cycle' });
    expect(c.pass).toBe(false);
    expect(c.error?.code).toBe('comb-loop');
    expect(c.error?.message.ru).toMatch(/петля без триггера: l\/n\d → l\/n\d → l\/n\d/);
    clean(c.error!.message.ru);
  });
  it('every reference spec runs its own tests without errors', async () => {
    const { selfCheck } = await import('../src/engine/logic');
    for (const s of REFERENCE_SPECS) expect(selfCheck(s), s.id).toBe(true);
  });
});

describe('first mismatch report', () => {
  const wrong = chipDef('full-adder', ['a', 'b', 'cin'], ['s', 'cout'], [part('x1', 'xor'), part('x2', 'xor'), part('g3', 'and'), part('o1', 'or')],
    'a x1.a; b x1.b; x1.y x2.a; cin x2.b; x2.y s; a g3.a; b g3.b; g3.y cout');
  it('names the inputs, the output, the value and the gate that drives it, in both languages', () => {
    const r = checkChip(circuit('full-adder', wrong), 'full-adder', fullAdderSpec);
    expect(r.pass).toBe(false);
    expect(r.mismatch!.message.ru).toBe('При a = 1, b = 0, cin = 1 ваш выход cout равен 0, а по условию должен быть 1. Посмотрите, что получает вентиль И g3, к которому подключён cout.');
    expect(r.mismatch!.message.en).toBe('With a = 1, b = 0, cin = 1 your output cout is 0, but the specification requires 1. Look at what AND gate g3, which drives cout, receives.');
  });
  it('an unconnected output and a missing port are explained', () => {
    const open = chipDef('half-adder', ['a', 'b'], ['s', 'c'], [part('x', 'xor')], 'a x.a; b x.b; x.y s');
    const r = checkChip(circuit('half-adder', open), 'half-adder', halfAdderSpec);
    expect(r.mismatch!.message.ru).toContain('ваш выход c ни к чему не подключён');
    expect(r.mismatch!.message.ru).toContain('Внутри схемы выход c ни к чему не подключён.');
    const noPort = chipDef('half-adder', ['a', 'b'], ['s'], [], []);
    expect(checkChip(circuit('half-adder', noPort), 'half-adder', halfAdderSpec).error!.message.ru).toBe('У микросхемы нет выхода c, а по условию он нужен.');
  });
  it('a sequential mismatch says after which clock period', () => {
    const bad = structuredClone(regfile) as ChipDef;
    // The write enable is not connected: the decoder does not know when to write.
    bad.wires = bad.wires.filter(([a, b]) => !(a === 'we' && b === 'dec.en'));
    const r = checkChip(circuit('regfile4x8', bad), 'regfile4x8', regfileSpec, { seed: 's' });
    expect(r.pass).toBe(false);
    expect(r.mismatch!.message.ru).toMatch(/^После такта номер \d+ при ra = \d, rb = \d, wa = \d, wd = 0x[0-9A-F]{2} \(\d+\), we = [01] ваш выход q[ab] (не определён|определён не полностью|равен)/);
  });
  it('the same seed gives the same random vectors, another seed other ones', async () => {
    const { vectors } = await import('../src/engine/logic');
    const spec = { ...alu1Spec, id: 'a8', inputs: [{ name: 'a', width: 8 }, { name: 'b', width: 8 }, { name: 'c', width: 8 }], tests: { random: 20 } } as ChipSpec;
    expect(vectors(spec, 'x')).toEqual(vectors(spec, 'x'));
    expect(vectors(spec, 'x')).not.toEqual(vectors(spec, 'y'));
    // Edge values are always present.
    const vs = vectors(spec, 'x');
    expect(vs.some((v) => v.a === 255 && v.b === 255)).toBe(true);
    expect(vs.some((v) => v.a === 128)).toBe(true);
  });
});

describe('constraints', () => {
  it('palette, number of parts, depth and bus conflicts', () => {
    const f = circuit('full-adder', fullAdderGates);
    const spec = { ...fullAdderSpec, constraints: { palette: ['nand'], maxParts: 4, maxDepth: 2 } };
    const r = checkChip(f, 'full-adder', spec);
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.code)).toEqual(['palette', 'max-parts', 'max-depth']);
    expect(r.violations[2].message.ru).toBe('Самый длинный путь сигнала проходит через 3 вентилей подряд, а по условию можно не больше 2.'.replace('3 вентилей', '3 вентилей'));
    for (const v of r.violations) clean(v.message.ru);
    expect(r.stats).toEqual({ parts: 5, transistors: 12 + 12 + 6 + 6 + 6, depth: 3, delay: 3 });
  });
  it('a bus conflict during the tests fails the check', () => {
    const def = chipDef('buf1', ['a'], ['y'], [part('t1', 'tri'), part('t2', 'tri'), part('one', 'const', { params: { value: 1 } }), part('n', 'not')],
      'a t1.a; one.y t1.en; a n.a; n.y t2.a; one.y t2.en; t1.y y; t2.y y');
    const spec: ChipSpec = { id: 'buf1', inputs: [{ name: 'a' }], outputs: [{ name: 'y' }], comb(i, o) { o[0] = i[0]; } };
    const r = checkChip(circuit('buf1', def), 'buf1', spec);
    expect(r.pass).toBe(false);
    expect(r.conflicts.length).toBeGreaterThan(0);
  });
});

describe('event and cycle modes agree', () => {
  function randomCircuit(seed: number, gates: number): CircuitFile {
    const rng = makeRng(seed);
    const kinds = ['and', 'or', 'nand', 'nor', 'xor', 'xnor', 'not', 'mux'];
    const parts = [];
    const wires: [string, string][] = [];
    const sources = ['i0', 'i1', 'i2', 'i3', 'i4', 'i5'];
    for (let g = 0; g < gates; g++) {
      const kind = rng.choice(kinds);
      const n = kind === 'not' ? 1 : kind === 'mux' ? 0 : rng.int(2, 4);
      const id = `g${g}`;
      parts.push(part(id, kind, kind === 'mux' ? { inputs: 1 } : kind === 'not' ? {} : { inputs: n }));
      const pins = kind === 'not' ? ['a'] : kind === 'mux' ? ['d0', 'd1', 's'] : 'abcd'.slice(0, n).split('');
      for (const p of pins) wires.push([rng.choice(sources), `${id}.${p}`]);
      sources.push(`${id}.y`);
    }
    const outs = sources.slice(-4);
    outs.forEach((s, k) => wires.push([s, `o${k}`]));
    return circuit('r', chipDef('r', ['i0', 'i1', 'i2', 'i3', 'i4', 'i5'], ['o0', 'o1', 'o2', 'o3'], parts, wires));
  }
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('random circuit %i gives the same outputs on every input', (seed) => {
    const f = randomCircuit(seed, 40);
    const e = new EventSim(flatten(f), { delays: {} });
    const c = new CycleSim(flatten(f));
    const rng = makeRng(seed * 31);
    for (let k = 0; k < 64; k++) {
      for (let i = 0; i < 6; i++) { const v = rng.int(0, 1); e.set(`i${i}`, v); c.set(`i${i}`, v); }
      e.settle();
      for (let o = 0; o < 4; o++) expect(e.get(`o${o}`)).toEqual(c.get(`o${o}`));
    }
  });
  it('random delays in event mode do not change the settled result', () => {
    const f = randomCircuit(99, 60);
    f.chips[0].parts.forEach((p, i) => { p.delay = 1 + (i % 4); });
    const e = new EventSim(flatten(f));
    const c = new CycleSim(flatten(f));
    for (let k = 0; k < 64; k++) {
      for (let i = 0; i < 6; i++) { e.set(`i${i}`, (k >> i) & 1); c.set(`i${i}`, (k >> i) & 1); }
      e.settle();
      for (let o = 0; o < 4; o++) expect(e.get(`o${o}`)).toEqual(c.get(`o${o}`));
    }
  });
});

describe('time in event mode', () => {
  it('delays add up along a chain and XOR can be slower', () => {
    const f = circuit('c', chipDef('c', ['a'], ['y'], [part('n1', 'not'), part('n2', 'not'), part('x', 'xor')], 'a n1.a; n1.y n2.a; n2.y x.a; a x.b; x.y y'));
    const s = new EventSim(flatten(f, { delays: { xor: 2 } }), { trace: true });
    const t0 = s.now;
    s.set('a', 1);
    s.settle();
    const yNet = s.nl.outputs[0].net;
    const changes = s.traceLog.filter((e) => e.net === yNet && e.t > t0).map((e) => e.t - t0);
    // x sees a at once (y = 1 after 2) and the inverted-twice a after 2 (y = 0 after 4): a glitch of width 2.
    expect(changes).toEqual([2, 4]);
  });
  it('the inertial delay swallows a pulse shorter than the gate delay', () => {
    const f = circuit('c', chipDef('c', ['a'], ['y'], [part('n1', 'not'), part('x', 'xor', { delay: 3 })], 'a n1.a; n1.y x.a; a x.b; x.y y'));
    const s = new EventSim(flatten(f), { trace: true });
    const before = s.traceLog.length;
    s.set('a', 1);
    s.settle();
    const yNet = s.nl.outputs[0].net;
    // The XOR inputs differ for 1 unit only, less than its delay of 3: y never moves.
    expect(s.traceLog.slice(before).filter((e) => e.net === yNet)).toEqual([]);
    expect(s.get('y').v).toBe(1);
  });
  it('a ring of three inverters oscillates; the guard stops it and names the ring', () => {
    const f = circuit('ring', chipDef('ring', ['en'], ['y'], [part('g1', 'nand'), part('g2', 'not'), part('g3', 'not')], 'en g1.a; g3.y g1.b; g1.y g2.a; g2.y g3.a; g3.y y'));
    const s = new EventSim(flatten(f), { maxEvents: 5000 });
    s.set('en', 1);
    const r = s.settle();
    expect(r.stable).toBe(false);
    expect(new Set(r.oscillation!.ring)).toEqual(new Set(['g1', 'g2', 'g3']));
    expect(r.oscillation!.message.ru).toMatch(/^Схема колеблется: изменение бежит по кольцу g\d → g\d → g\d → g\d/);
    clean(r.oscillation!.message.ru);
    s.set('en', 0);
    expect(s.settle().stable).toBe(true);
  });
  it('a combinational loop is rejected by cycle mode with the parts of the loop', () => {
    const f = circuit('ring', chipDef('ring', ['en'], ['y'], [part('g1', 'nand'), part('g2', 'not'), part('g3', 'not')], 'en g1.a; g3.y g1.b; g1.y g2.a; g2.y g3.a; g3.y y'));
    try { new CycleSim(flatten(f)); expect.unreachable(); } catch (e) {
      const info = (e as LogicError).info;
      expect(info.code).toBe('comb-loop');
      expect(new Set(info.parts)).toEqual(new Set(['g1', 'g2', 'g3']));
    }
  });
  it('a gated clock is rejected by cycle mode but works in event mode', () => {
    const f = circuit('g', chipDef('g', ['d', 'clk', 'en'], ['q'], [part('a', 'and'), part('f', 'dff')], 'clk a.a; en a.b; a.y f.clk; d f.d; f.q q'));
    expect(() => new CycleSim(flatten(f))).toThrowError(/clock/);
    const s = new EventSim(flatten(f));
    s.set('d', 1); s.set('en', 1); s.tick();
    expect(s.get('q').v).toBe(1);
  });
});

describe('verified chips', () => {
  it('a chip that passes becomes verified, runs as its model in a larger circuit, and loses the mark when changed', () => {
    const file = circuit('adder4', structuredClone(fullAdder), structuredClone(halfAdder));
    const { def } = replicate('full-adder', fullAdderSpec, 4);
    file.chips.push(def);
    file.main = def.id;
    expect(promote(file, 'half-adder', halfAdderSpec, specs).pass).toBe(true);
    expect(promote(file, 'full-adder', fullAdderSpec, specs).pass).toBe(true);
    expect(isVerified(file, 'full-adder')).toBe(true);
    const fast = flatten(file, { behavioural: behaviouralResolver(file, specs) });
    const gates = flatten(file, { behavioural: behaviouralResolver(file, specs, undefined, undefined, true) });
    expect(fast.cells.filter((c) => c.model).length).toBe(4);
    expect(gates.cells.filter((c) => c.model).length).toBe(0);
    expect(gates.cells.length).toBeGreaterThan(fast.cells.length);
    // Both give the same sums.
    const a = new CycleSim(fast); const b = new CycleSim(gates);
    for (let k = 0; k < 512; k++) {
      for (const s of [a, b]) { s.set('a', k & 15); s.set('b', (k >> 4) & 15); s.set('cin', k >> 8); }
      expect(a.get('s')).toEqual(b.get('s'));
      expect(a.get('cout')).toEqual(b.get('cout'));
    }
    // Changing the half adder inside the verified full adder removes both marks.
    file.chips.find((c) => c.id === 'half-adder')!.parts[1].type = 'or';
    expect(isVerified(file, 'full-adder')).toBe(false);
    expect(refreshMarks(file).sort()).toEqual(['full-adder', 'half-adder']);
    const broken = flatten(file, { behavioural: behaviouralResolver(file, specs) });
    expect(broken.cells.filter((c) => c.model).length).toBe(0);
  });
  it('moving a part on the canvas keeps the mark', () => {
    const file = circuit('half-adder', structuredClone(halfAdder));
    promote(file, 'half-adder', halfAdderSpec, specs);
    file.chips[0].parts[0].x = 120;
    file.chips[0].parts[0].label = 'sum';
    expect(isVerified(file, 'half-adder')).toBe(true);
  });
  it('a failing chip is not promoted', () => {
    const file = circuit('half-adder', chipDef('half-adder', ['a', 'b'], ['s', 'c'], [part('x', 'or'), part('n', 'and')], 'a x.a; b x.b; a n.a; b n.b; x.y s; n.y c'));
    expect(promote(file, 'half-adder', halfAdderSpec, specs).pass).toBe(false);
    expect(file.verified?.['half-adder']).toBeUndefined();
  });
  it('a library chip with only a model runs in a circuit', () => {
    const lib = mapLibrary([{ id: 'regfile32', model: regfile32Spec, builtin: true }]);
    const f = circuit('cpu', chipDef('cpu', ['wa:5', 'wd:32', 'we', 'clk', 'ra:5'], ['qa:32'], [part('rf', 'chip:regfile32')], 'wa rf.wa; wd rf.wd; we rf.we; clk rf.clk; ra rf.ra; ra rf.rb; rf.qa qa'));
    const s = new CycleSim(flatten(f, { library: lib }));
    s.set('wa', 5); s.set('wd', 0xdeadbeef); s.set('we', 1); s.tick();
    s.set('wa', 0); s.tick();
    s.set('ra', 5);
    expect(s.get('qa').v).toBe(0xdeadbeef);
    s.set('ra', 0);
    expect(s.get('qa').v).toBe(0);
  });
});

describe('measurements', () => {
  it('counts CMOS transistors by the cost table', () => {
    const f = circuit('g', chipDef('g', ['a', 'b'], ['y'], [part('n', 'not'), part('x', 'nand'), part('y3', 'nor', { inputs: 3 }), part('an', 'and')], 'a n.a; n.y x.a; b x.b; x.y y'));
    expect(countTransistors(flatten(f))).toBe(2 + 4 + 6 + 6);
  });
  it('finds the critical path of the full adder', () => {
    const cp = criticalPath(flatten(circuit('full-adder', fullAdderGates)));
    expect(cp).toMatchObject({ depth: 3, delay: 3, loop: false });
    expect(cp.path).toEqual(['x1', 'a2', 'o1']);
    const ripple = replicate('full-adder', fullAdderSpec, 8);
    const f = circuit(ripple.def.id, ripple.def, fullAdderGates);
    // The carry ripples through eight slices: x1, then a2 and o1 in each slice.
    expect(criticalPath(flatten(f)).depth).toBe(1 + 2 * 8);
  });
});

describe('storage in arch.circuit/v1', () => {
  it('exports and imports a file unchanged', () => {
    const f = referenceFile();
    f.verified = { 'half-adder': 'abc' };
    const r = importCircuit(exportCircuit(f));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.file).toEqual(f);
  });
  it('rejects broken files with reasons', () => {
    expect(importCircuit('nope')).toMatchObject({ ok: false });
    const r = importCircuit(JSON.stringify({ schema: 'arch.circuit/v1', main: 'x', chips: [{ id: 'x', inputs: [], outputs: [{ name: 'y', width: 40 }], parts: [{ id: 'p', type: 'flux' }], wires: [] }] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => e.en)).toEqual(['Chip x has a malformed port.', 'Part p in chip x has an unknown type flux.']);
  });
  it('keeps circuits in memory outside a browser', async () => {
    const { saveCircuit, loadCircuit, circuitKey } = await import('../src/engine/logic');
    const key = circuitKey('arch', 'arch.m06.l1');
    await saveCircuit(key, referenceFile());
    expect((await loadCircuit(key))?.main).toBe('full-adder');
  });
});

describe('facts', () => {
  it('goals read the logic scope with the platform predicates', () => {
    const file = circuit('full-adder', fullAdderGates);
    const r = checkChip(file, 'full-adder', fullAdderSpec);
    const facts = logicFacts('lab', { chip: 'full-adder', mode: 'event', checks: [r], verified: ['full-adder'] });
    expect(facts.schema).toBe('dt.facts/v1');
    expect((facts.logic as { schema: string }).schema).toBe('logic.facts/v1');
    expect(evaluate("logic.passed has 'full-adder' && logic.depth <= 3 && logic.transistors = 42", facts).pass).toBe(true);
    expect(evaluate("logic.specs[id='full-adder'].pass = true", facts).pass).toBe(true);
    expect(evaluate('logic.depth <= 2', facts).pass).toBe(false);
  });
});

describe('demos start running at once', () => {
  it.each(DEMOS.map((d) => d.id))('demo %s plays its script with a full sentence per step', (id) => {
    const d = DEMOS.find((x) => x.id === id)!;
    const p = new DemoPlayer(d);
    for (let k = 0; k < d.script.length + 1; k++) {
      const f = p.step();
      expect(f.caption.ru.length).toBeGreaterThan(40);
      expect(f.caption.en.length).toBeGreaterThan(40);
      expect(f.caption.ru).not.toContain('?');
      clean(f.caption.ru);
      for (const w of d.watch) expect(f.values[w]).toBeDefined();
    }
  });
  it('the counter demo counts', () => {
    const p = new DemoPlayer(DEMOS.find((d) => d.id === 'counter')!);
    expect([1, 2, 3].map(() => p.step().values.q.v)).toEqual([1, 2, 3]);
  });
});

describe('worker protocol', () => {
  it('loads, sets, ticks, reads and checks', () => {
    const file = circuit('full-adder', fullAdderGates);
    expect(handle({ id: 1, type: 'load', file, mode: 'event' })).toMatchObject({ ok: true });
    expect(handle({ id: 2, type: 'set', values: { a: 1, b: 1, cin: 0 } })).toMatchObject({ ok: true });
    const r = handle({ id: 3, type: 'read', names: ['s', 'cout'] }) as { ok: true; result: { values: Record<string, { v: number }> } };
    expect(r.result.values.cout.v).toBe(1);
    expect(r.result.values.s.v).toBe(0);
    const c = handle({ id: 4, type: 'check', file, chip: 'full-adder', spec: 'full-adder', promote: true }) as { ok: true; result: { pass: boolean }; file: CircuitFile };
    expect(c.result.pass).toBe(true);
    expect(c.file.verified?.['full-adder']).toBeTruthy();
    const bad = handle({ id: 5, type: 'check', file, chip: 'full-adder', spec: 'nope' });
    expect(bad).toMatchObject({ ok: false, error: { code: 'no-spec' } });
  });
});

// ── Co-simulation with a stub RV32 reference ──────────────────────────────

/** A tiny RV32I subset: addi, add, lui, sw, beq, jal. */
function stubStep(regs: Uint32Array, mem: { r: (a: number) => number; w: (a: number, v: number) => void }, pc: { v: number }): Rv32Retire {
  const insn = mem.r(pc.v);
  const op = insn & 0x7f; const rd = (insn >> 7) & 31; const f3 = (insn >> 12) & 7; const rs1 = (insn >> 15) & 31; const rs2 = (insn >> 20) & 31;
  const immI = insn >> 20;
  const at = pc.v;
  let next = pc.v + 4;
  let out: Rv32Retire = { pc: at, insn, rd: 0, value: 0, memWrite: null };
  const wr = (r: number, v: number) => { if (r) { regs[r] = v >>> 0; out = { ...out, rd: r, value: v >>> 0 }; } };
  if (op === 0x13 && f3 === 0) wr(rd, regs[rs1] + immI);
  else if (op === 0x33 && f3 === 0) wr(rd, regs[rs1] + regs[rs2]);
  else if (op === 0x37) wr(rd, insn & 0xfffff000);
  else if (op === 0x23 && f3 === 2) { const imm = ((insn >> 25) << 5) | ((insn >> 7) & 31); const a = (regs[rs1] + imm) >>> 0; mem.w(a, regs[rs2]); out.memWrite = { addr: a, value: regs[rs2], size: 4 }; }
  else if (op === 0x63 && f3 === 0) { const imm = (((insn >> 31) << 12) | (((insn >> 7) & 1) << 11) | (((insn >> 25) & 63) << 5) | (((insn >> 8) & 15) << 1)); if (regs[rs1] === regs[rs2]) next = at + imm; }
  else if (op === 0x6f) { const imm = (((insn >> 31) << 20) | (((insn >> 12) & 255) << 12) | (((insn >> 20) & 1) << 11) | (((insn >> 21) & 1023) << 1)); wr(rd, at + 4); next = at + imm; }
  pc.v = next >>> 0;
  return out;
}

class StubRef implements Rv32Reference {
  regs = new Uint32Array(32);
  bytes = new Uint8Array(65536);
  pc = { v: 0 };
  reset(image: Uint8Array, entry: number) { this.regs.fill(0); this.bytes.fill(0); this.bytes.set(image); this.pc.v = entry; }
  step() {
    const b = this.bytes;
    return stubStep(this.regs, { r: (a) => (b[a] | (b[a + 1] << 8) | (b[a + 2] << 16) | (b[a + 3] << 24)) >>> 0, w: (a, v) => { for (let k = 0; k < 4; k++) b[a + k] = (v >>> (8 * k)) & 255; } }, this.pc);
  }
  disasm(insn: number) { return `insn ${insn.toString(16)}`; }
}

/** The learner's "processor" for the test: one behavioural chip with the cpu.rv32.v1 ports, optionally buggy (x3 gets one more). */
function cpuChip(bug: boolean): ChipSpec {
  const r = new Uint32Array(32);
  const run = (i: Uint32Array, s: Uint32Array) => {
    r.set(s.subarray(0, 32));
    r[0] = 0;
    const pc = { v: s[32] };
    const st = { a: 0, v: 0 };
    const x = stubStep(r, { r: () => i[2], w: (a, v) => { st.a = a; st.v = v; } }, pc);
    if (bug && x.rd === 3) x.value = (x.value + 1) >>> 0;
    return { x, pc: pc.v, st };
  };
  return {
    id: 'cpu', inputs: [{ name: 'clk' }, { name: 'rst' }, { name: 'imem_data', width: 32 }, { name: 'dmem_rdata', width: 32 }],
    outputs: [{ name: 'imem_addr', width: 32 }, { name: 'dmem_addr', width: 32 }, { name: 'dmem_wdata', width: 32 }, { name: 'dmem_we' }, { name: 'retire' }, { name: 'retire_pc', width: 32 }, { name: 'retire_rd', width: 5 }, { name: 'retire_value', width: 32 }],
    clock: 'clk', state: 33, through: ['rst', 'imem_data'],
    comb(i, o, s) {
      const { x, st } = run(i, s);
      o[0] = s[32]; o[1] = st.a; o[2] = st.v; o[3] = x.memWrite ? 1 : 0;
      o[4] = i[1] ? 0 : 1; o[5] = x.pc; o[6] = x.rd; o[7] = x.value;
    },
    tick(i, s) {
      if (i[1]) { s.fill(0); return; }
      const { x, pc } = run(i, s);
      if (x.rd) s[x.rd] = x.value;
      s[32] = pc;
    },
  };
}

function program(words: number[]): Uint8Array {
  const b = new Uint8Array(words.length * 4);
  words.forEach((w, k) => { for (let j = 0; j < 4; j++) b[k * 4 + j] = (w >>> (8 * j)) & 255; });
  return b;
}

// addi x1,x0,5; addi x2,x0,7; add x3,x1,x2; lui x4,0x1; sw x3,0(x4)... (sw x3, 16(x0)); beq x0,x0,-4*0 (loop: jal x0,0)
const PROG = program([0x00500093, 0x00700113, 0x002081b3, 0x00001237, 0x00302823, 0x0000006f]);

describe('co-simulation with a reference through cpu.rv32.v1', () => {
  const dut = (bug: boolean) => {
    const spec = cpuChip(bug);
    const lib = mapLibrary([{ id: 'cpu', model: spec, builtin: true }]);
    const f = circuit('top', chipDef('top', ['clk', 'rst', 'imem_data:32', 'dmem_rdata:32'], ['imem_addr:32', 'dmem_addr:32', 'dmem_wdata:32', 'dmem_we', 'retire', 'retire_pc:32', 'retire_rd:5', 'retire_value:32'], [part('c', 'chip:cpu')],
      ['clk', 'rst', 'imem_data', 'dmem_rdata', 'imem_addr', 'dmem_addr', 'dmem_wdata', 'dmem_we', 'retire', 'retire_pc', 'retire_rd', 'retire_value'].map((p) => [p, `c.${p}`] as [string, string])));
    return new CycleSim(flatten(f, { library: lib }));
  };
  it('a correct processor matches the reference instruction by instruction', () => {
    const r = cosim(dut(false), new StubRef(), PROG, { maxInstructions: 12 });
    expect(r.diff?.message.en).toBeUndefined();
    expect(r).toMatchObject({ pass: true, retired: 12, cycles: 12, cpi: 1 });
  });
  it('a wrong register write is reported with the clock period, the instruction and both values', () => {
    const r = cosim(dut(true), new StubRef(), PROG, { maxInstructions: 12 });
    expect(r.pass).toBe(false);
    expect(r.diff).toMatchObject({ index: 3, field: 'value', got: '0x0000000d', want: '0x0000000c' });
    expect(r.diff!.message.ru).toBe('На такте 3 команда номер 3 (insn 2081b3 по адресу 0x00000008) разошлась с эталоном: значение, записанное в регистр у вашего процессора 0x0000000d, а должно быть 0x0000000c.');
    clean(r.diff!.message.ru);
  });
  it('the rvlab emulator serves as the reference: a correct processor passes, a wrong one is caught', () => {
    const good = cosim(dut(false), rv32Reference(), PROG, { maxInstructions: 12 });
    expect(good.diff?.message.en).toBeUndefined();
    expect(good).toMatchObject({ pass: true, retired: 12 });
    const bad = cosim(dut(true), rv32Reference(), PROG, { maxInstructions: 12 });
    expect(bad.diff).toMatchObject({ index: 3, field: 'value', got: '0x0000000d', want: '0x0000000c' });
    expect(bad.diff!.message.en).toContain('add');
  });
});
