// The primitives of the logic engine (engine/logic): every kind in both the
// event and the cycle mode, four-valued values (X and Z), tri-state buses
// with conflicts that name both drivers, memories, sequential elements,
// reversible gates and the input/output devices.

import { describe, expect, it } from 'vitest';
import { chipDef, circuit, part, CycleSim, EventSim, flatten, toBits, type Simulator, type CircuitFile } from '../src/engine/logic';
import { Op } from '../src/engine/logic/primitives';
import { OPCODES } from '../src/engine/logic/program';

const both = (file: CircuitFile, opts: { clocks?: string[] } = {}): Simulator[] => [new EventSim(flatten(file), opts), new CycleSim(flatten(file), opts)];
const bits = (s: Simulator, name: string, w = 1) => toBits(s.get(name), w);

function gate(type: string, inputs: number, width = 1) {
  const names = 'abcdefgh'.slice(0, inputs).split('');
  return circuit('g', chipDef('g', names.map((n) => `${n}:${width}`), [`y:${width}`], [part('u', type, { inputs, width })], [...names.map((n) => [n, `u.${n}`] as [string, string]), ['u.y', 'y']]));
}

const truth: Record<string, (xs: number[]) => number> = {
  and: (xs) => xs.reduce((a, b) => a & b, 1),
  or: (xs) => xs.reduce((a, b) => a | b, 0),
  nand: (xs) => 1 - xs.reduce((a, b) => a & b, 1),
  nor: (xs) => 1 - xs.reduce((a, b) => a | b, 0),
  xor: (xs) => xs.reduce((a, b) => a ^ b, 0),
  xnor: (xs) => 1 - xs.reduce((a, b) => a ^ b, 0),
};

describe('gates with 2 to 8 inputs', () => {
  for (const [type, f] of Object.entries(truth)) {
    it.each([2, 3, 5, 8])(`${type} with %i inputs matches its truth table in both modes`, (n) => {
      for (const s of both(gate(type, n))) {
        for (let k = 0; k < 2 ** n; k++) {
          const xs = Array.from({ length: n }, (_, i) => (k >> i) & 1);
          xs.forEach((x, i) => s.set('abcdefgh'[i], x));
          s.settle();
          expect(bits(s, 'y'), `${type} ${xs} in ${s.mode}`).toBe(String(f(xs)));
        }
      }
    });
  }
  it('NOT and buffer on an 8-bit bus', () => {
    for (const type of ['not', 'buf']) {
      for (const s of both(circuit('g', chipDef('g', ['a:8'], ['y:8'], [part('u', type, { width: 8 })], 'a u.a; u.y y')))) {
        s.set('a', 0b10110001);
        s.settle();
        expect(s.get('y').v).toBe(type === 'not' ? 0b01001110 : 0b10110001);
      }
    }
  });
  it('a 0 on an AND input decides the output even when the other input is unknown; XOR needs every input', () => {
    for (const s of both(gate('and', 2))) {
      s.set('a', 0); s.set('b', 'x'); s.settle();
      expect(bits(s, 'y')).toBe('0');
      s.set('a', 1); s.settle();
      expect(bits(s, 'y')).toBe('X');
    }
    for (const s of both(gate('or', 2))) { s.set('a', 1); s.set('b', 'z'); s.settle(); expect(bits(s, 'y')).toBe('1'); }
    for (const s of both(gate('xor', 2))) { s.set('a', 1); s.set('b', 'z'); s.settle(); expect(bits(s, 'y')).toBe('X'); }
  });
  it('an unconnected input reads as unknown, an unconnected output net is Z', () => {
    const f = circuit('g', chipDef('g', ['a'], ['y', 'free'], [part('u', 'and')], 'a u.a; u.y y'));
    for (const s of both(f)) { s.set('a', 1); s.settle(); expect(bits(s, 'y')).toBe('X'); expect(bits(s, 'free')).toBe('Z'); }
  });
});

describe('tri-state buffers and buses', () => {
  const bus = circuit('b', chipDef('b', ['a:4', 'ea', 'b:4', 'eb'], ['y:4'], [part('ta', 'tri', { width: 4 }), part('tb', 'tri', { width: 4 })], 'a ta.a; ea ta.en; b tb.a; eb tb.en; ta.y y; tb.y y'));
  it('one enabled driver owns the bus, none leaves it floating', () => {
    for (const s of both(bus)) {
      s.set('a', 5); s.set('b', 10); s.set('ea', 1); s.set('eb', 0); s.settle();
      expect(s.get('y').v).toBe(5);
      s.set('ea', 0); s.set('eb', 1); s.settle();
      expect(s.get('y').v).toBe(10);
      s.set('eb', 0); s.settle();
      expect(bits(s, 'y', 4)).toBe('ZZZZ');
    }
  });
  it('two enabled drivers with different values give X on the differing bits and a conflict naming both', () => {
    for (const s of both(bus)) {
      s.set('a', 0b0101); s.set('b', 0b0110); s.set('ea', 1); s.set('eb', 1);
      const r = s.settle();
      expect(bits(s, 'y', 4)).toBe('01XX');
      const c = s.mode === 'event' ? r.conflicts[0] : r.conflicts[0];
      expect(c.drivers.sort()).toEqual(['ta', 'tb']);
      expect(c.message.ru).toContain('ta, tb');
      expect(c.message.ru).not.toMatch(/молча|против/);
      expect(c.message.en).toContain('Bus y');
    }
  });
  it('equal values from two drivers are not a conflict', () => {
    for (const s of both(bus)) {
      s.set('a', 3); s.set('b', 3); s.set('ea', 1); s.set('eb', 1);
      expect(s.settle().conflicts).toEqual([]);
      expect(s.get('y').v).toBe(3);
    }
  });
});

describe('multiplexer, decoder, splitter, merger, constants', () => {
  it('a 4-input mux picks by the select bits; an unknown select keeps bits where all inputs agree', () => {
    const f = circuit('m', chipDef('m', ['d0:4', 'd1:4', 'd2:4', 'd3:4', 's:2'], ['y:4'], [part('u', 'mux', { width: 4, inputs: 2 })], 'd0 u.d0; d1 u.d1; d2 u.d2; d3 u.d3; s u.s; u.y y'));
    for (const s of both(f)) {
      [1, 2, 4, 8].forEach((v, k) => s.set(`d${k}`, v | 0b0000));
      for (let k = 0; k < 4; k++) { s.set('s', k); s.settle(); expect(s.get('y').v).toBe(1 << k); }
      [0b1001, 0b1011, 0b1101, 0b1111].forEach((v, k) => s.set(`d${k}`, v));
      s.set('s', 'xx'); s.settle();
      expect(bits(s, 'y', 4)).toBe('1XX1');
    }
  });
  it('a decoder with enable sets exactly one output', () => {
    const f = circuit('d', chipDef('d', ['s:2', 'en'], ['y0', 'y1', 'y2', 'y3'], [part('u', 'decoder', { inputs: 2, params: { en: true } })], 's u.s; en u.en; u.y0 y0; u.y1 y1; u.y2 y2; u.y3 y3'));
    for (const s of both(f)) {
      s.set('en', 1);
      for (let k = 0; k < 4; k++) { s.set('s', k); s.settle(); expect([0, 1, 2, 3].map((j) => bits(s, `y${j}`)).join('')).toBe([0, 1, 2, 3].map((j) => (j === k ? '1' : '0')).join('')); }
      s.set('en', 0); s.settle();
      expect([0, 1, 2, 3].map((j) => bits(s, `y${j}`)).join('')).toBe('0000');
    }
  });
  it('a splitter and a merger swap the halves of a byte, a constant drives its value', () => {
    const f = circuit('sw', chipDef('sw', ['a:8'], ['y:8', 'k:3'], [part('sp', 'split', { params: { parts: [4, 4] } }), part('mg', 'merge', { params: { parts: [4, 4] } }), part('c', 'const', { width: 3, params: { value: 5 } })], 'a sp.a; sp.y0 mg.a1; sp.y1 mg.a0; mg.y y; c.y k'));
    for (const s of both(f)) { s.set('a', 0x3c); s.settle(); expect(s.get('y').v).toBe(0xc3); expect(s.get('k').v).toBe(5); }
  });
  it('a splitter keeps Z bits as Z', () => {
    const f = circuit('sw', chipDef('sw', ['a:2'], ['y0', 'y1'], [part('sp', 'split', { params: { parts: [1, 1] } })], 'a sp.a; sp.y0 y0; sp.y1 y1'));
    for (const s of both(f)) { s.set('a', 'z1'); s.settle(); expect(bits(s, 'y0')).toBe('1'); expect(bits(s, 'y1')).toBe('Z'); }
  });
});

describe('sequential elements', () => {
  it('a D flip-flop takes D on the rising edge only, with enable and synchronous reset', () => {
    const f = circuit('r', chipDef('r', ['d:8', 'clk', 'en', 'rst'], ['q:8'], [part('f', 'dff', { width: 8, params: { en: true, rst: true } })], 'd f.d; clk f.clk; en f.en; rst f.rst; f.q q'));
    for (const s of both(f)) {
      s.set('en', 1); s.set('rst', 0); s.set('d', 42); s.settle();
      expect(s.get('q').v).toBe(0);
      s.tick();
      expect(s.get('q').v).toBe(42);
      s.set('d', 7); s.set('en', 0); s.tick();
      expect(s.get('q').v).toBe(42);
      s.set('en', 1); s.tick();
      expect(s.get('q').v).toBe(7);
      s.set('rst', 1); s.tick();
      expect(s.get('q').v).toBe(0);
    }
  });
  it('in event mode the flip-flop ignores a falling edge and a level', () => {
    const s = new EventSim(flatten(circuit('r', chipDef('r', ['d', 'clk'], ['q'], [part('f', 'dff')], 'd f.d; clk f.clk; f.q q'))));
    s.set('d', 1); s.set('clk', 1); s.settle();
    expect(bits(s, 'q')).toBe('1');
    s.set('d', 0); s.settle();
    expect(bits(s, 'q')).toBe('1');
    s.set('clk', 0); s.settle();
    expect(bits(s, 'q')).toBe('1');
    s.set('clk', 1); s.settle();
    expect(bits(s, 'q')).toBe('0');
  });
  it('a D latch follows D while E is 1 and holds when E is 0', () => {
    const f = circuit('l', chipDef('l', ['d', 'e'], ['q'], [part('l', 'dlatch')], 'd l.d; e l.e; l.q q'));
    for (const s of both(f)) {
      s.set('e', 1); s.set('d', 1); s.settle(); expect(bits(s, 'q')).toBe('1');
      s.set('d', 0); s.settle(); expect(bits(s, 'q')).toBe('0');
      s.set('e', 0); s.set('d', 1); s.settle(); expect(bits(s, 'q')).toBe('0');
    }
  });
  it('a Muller C-element changes only when both inputs agree', () => {
    const f = circuit('c', chipDef('c', ['a', 'b'], ['y'], [part('c', 'celem')], 'a c.a; b c.b; c.y y'));
    for (const s of both(f)) {
      s.set('a', 1); s.set('b', 0); s.settle(); expect(bits(s, 'y')).toBe('0');
      s.set('b', 1); s.settle(); expect(bits(s, 'y')).toBe('1');
      s.set('a', 0); s.settle(); expect(bits(s, 'y')).toBe('1');
      s.set('b', 0); s.settle(); expect(bits(s, 'y')).toBe('0');
    }
  });
});

describe('memories', () => {
  it('a ROM returns its contents; an unknown address gives X', () => {
    const f = circuit('m', chipDef('m', ['a:3'], ['d:8'], [part('r', 'rom', { width: 8, params: { addr: 3, data: [10, 20, 30, 40, 50, 60, 70, 80] } })], 'a r.a; r.d d'));
    for (const s of both(f)) {
      for (let k = 0; k < 8; k++) { s.set('a', k); s.settle(); expect(s.get('d').v).toBe((k + 1) * 10); }
      s.set('a', 'x00'); s.settle();
      expect(bits(s, 'd', 8)).toBe('XXXXXXXX');
    }
  });
  it('a RAM writes on the clock edge when WE is 1 and reads at once', () => {
    const f = circuit('m', chipDef('m', ['a:4', 'din:8', 'we', 'clk'], ['dout:8'], [part('r', 'ram', { width: 8, params: { addr: 4 } })], 'a r.a; din r.din; we r.we; clk r.clk; r.dout dout'));
    for (const s of both(f)) {
      s.set('a', 3); s.set('din', 99); s.set('we', 1); s.tick();
      s.set('a', 4); s.set('din', 11); s.set('we', 0); s.tick();
      s.set('a', 3); s.settle();
      expect(s.get('dout').v).toBe(99);
      s.set('a', 4); s.settle();
      expect(s.get('dout').v).toBe(0);
      expect(s.peek('r', 3).v).toBe(99);
      s.poke('r', 5, 123); s.set('a', 5); s.settle();
      expect(s.get('dout').v).toBe(123);
    }
  });
});

describe('reversible gates', () => {
  it('Toffoli, Fredkin and CNOT on every input', () => {
    const f = circuit('r', chipDef('r', ['a', 'b', 'c'], ['t0', 't1', 't2', 'f0', 'f1', 'f2', 'n0', 'n1'], [part('t', 'toffoli'), part('f', 'fredkin'), part('n', 'cnot')],
      'a t.a; b t.b; c t.c; t.ya t0; t.yb t1; t.yc t2; a f.c; b f.a; c f.b; f.yc f0; f.ya f1; f.yb f2; a n.a; b n.b; n.ya n0; n.yb n1'));
    for (const s of both(f)) {
      for (let k = 0; k < 8; k++) {
        const a = k & 1; const b = (k >> 1) & 1; const c = k >> 2;
        s.set('a', a); s.set('b', b); s.set('c', c); s.settle();
        const v = (n: string) => Number(bits(s, n));
        expect([v('t0'), v('t1'), v('t2')]).toEqual([a, b, c ^ (a & b)]);
        expect([v('f0'), v('f1'), v('f2')]).toEqual([a, a ? c : b, a ? b : c]);
        expect([v('n0'), v('n1')]).toEqual([a, a ^ b]);
      }
    }
  });
});

describe('input and output devices', () => {
  it('a switch and a button drive, an LED, a seven-segment and a hex display report their state', () => {
    const f = circuit('io', chipDef('io', [], [], [
      part('sw', 'switch', { width: 4, params: { value: 0xb } }), part('bt', 'button'),
      part('hx', 'hex'), part('led', 'led'), part('seg', 'seg7'), part('sp', 'split', { params: { parts: [1, 1, 1, 1] } }),
    ], 'sw.y hx.a; bt.y led.a; sw.y sp.a; sp.y0 seg.a; sp.y1 seg.b; sp.y2 seg.c; sp.y3 seg.d'));
    for (const s of both(f)) {
      s.settle();
      let d = s.devices();
      expect(d.find((x) => x.part === 'hx')).toEqual({ part: 'hx', type: 'hex', digit: 'B' });
      expect(d.find((x) => x.part === 'led')).toEqual({ part: 'led', type: 'led', on: false });
      s.set('bt', 1); s.set('sw', 0x5); s.settle();
      d = s.devices();
      expect(d.find((x) => x.part === 'led')).toEqual({ part: 'led', type: 'led', on: true });
      const seg = d.find((x) => x.part === 'seg') as { segments: (boolean | null)[] };
      expect(seg.segments.slice(0, 4)).toEqual([true, false, true, false]);
      expect(seg.segments[4]).toBe(null);
    }
  });
  it('a clock part toggles every half period in event mode', () => {
    const f = circuit('c', chipDef('c', [], ['q:4'], [part('clk', 'clock', { params: { half: 5 } }), part('r', 'dff', { width: 4 }), part('inc', 'not', { width: 4 })], 'clk.y r.clk; r.q inc.a; inc.y r.d; r.q q'));
    const s = new EventSim(flatten(f));
    s.run(100);
    // Ten periods of 10 units: the register toggled ten times, back to 0.
    expect(s.get('q').v).toBe(0);
    s.run(10);
    expect(s.get('q').v).toBe(15);
    const c = new CycleSim(flatten(f));
    c.tick(3);
    expect(c.get('q').v).toBe(15);
  });
  it('a keyboard port hands out queued codes one per clock when RD is 1', () => {
    const f = circuit('k', chipDef('k', ['rd', 'clk'], ['d:8', 'av'], [part('kb', 'keyboard')], 'rd kb.rd; clk kb.clk; kb.d d; kb.av av'));
    for (const s of both(f)) {
      s.settle();
      expect(bits(s, 'av')).toBe('0');
      s.type('kb', [72, 105]); s.settle();
      expect(s.get('d').v).toBe(72);
      s.set('rd', 1); s.tick();
      expect(s.get('d').v).toBe(105);
      s.tick();
      expect(bits(s, 'av')).toBe('0');
    }
  });
  it('a framebuffer stores pixels on the clock and gives a stable frame hash', () => {
    const f = circuit('f', chipDef('f', ['x:2', 'y:2', 'c', 'we', 'clk'], [], [part('fb', 'framebuffer', { params: { xbits: 2, ybits: 2, bpp: 1 } })], 'x fb.x; y fb.y; c fb.c; we fb.we; clk fb.clk'));
    const hashes = both(f).map((s) => {
      const empty = s.framebuffer('fb')!.hash;
      s.set('we', 1); s.set('c', 1);
      for (const [x, y] of [[0, 0], [1, 1], [3, 2]]) { s.set('x', x); s.set('y', y); s.tick(); }
      const fb = s.framebuffer('fb')!;
      expect([...fb.px].map((p) => p).join('')).toBe('1000010000010000');
      expect(fb.hash).not.toBe(empty);
      return fb.hash;
    });
    expect(hashes[0]).toBe(hashes[1]);
  });
});

describe('wiring errors are explained', () => {
  it('a width mismatch names both ends and suggests a splitter', () => {
    const f = circuit('w', chipDef('w', ['a:8'], ['y:4'], [part('n', 'not', { width: 4 })], 'a n.a; n.y y'));
    expect(() => flatten(f)).toThrowError(/splitter/);
    try { flatten(f); } catch (e) { expect((e as { info: { message: { ru: string } } }).info.message.ru).toMatch(/разветвитель/); }
  });
  it('an unknown pin lists the pins the part has', () => {
    const f = circuit('w', chipDef('w', ['a'], ['y'], [part('n', 'not')], 'a n.x; n.y y'));
    expect(() => flatten(f)).toThrowError(/has no pin x; it has a, y/);
  });
});

describe('opcodes', () => {
  it('the literal opcodes of the hot loops equal the opcodes of the primitives', () => {
    expect(OPCODES).toEqual({ ...Op });
  });
});
