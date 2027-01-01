// The circuit solver of the semi engine (engine/semi/circuit.ts) against
// analytic solutions: a divider, Ohm's law with a meter, Kirchhoff's current
// law at a junction, RC charge with τ = RC, a diode with a series resistor
// solved numerically, LEDs by colour, shorts; the breadboard model and its
// facts; and the budget of plan §9.4 (a 50-node circuit in well under 5 ms
// per step).

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { crossing, kclResidual, LED_VF, runTransient, solve, Transient, VT, type Circuit, type Part } from '../src/engine/semi/circuit';
import { boardFacts, parseValue, runBoard, si, type BoardLayout, type BoardPart } from '../src/engine/semi/board';

const P = (id: string, kind: Part['kind'], a: string, b: string, extra: Partial<Part> = {}): Part => ({ id, kind, a, b, ...extra });

describe('DC', () => {
  it('a divider gives V·R2/(R1+R2)', () => {
    const c: Circuit = { ground: '0', parts: [P('v', 'source', 'in', '0', { value: 3.3 }), P('r1', 'resistor', 'in', 'out', { value: 2100 }), P('r2', 'resistor', 'out', '0', { value: 1200 })] };
    const s = solve(c);
    expect(s.converged).toBe(true);
    expect(s.v.out).toBeCloseTo(1.2, 6);
    expect(s.i.r1).toBeCloseTo(3.3 / 3300, 9);
    // The source current a→b is minus the current it delivers.
    expect(s.i.v).toBeCloseTo(-3.3 / 3300, 9);
  });

  it('Ohm’s law through wires and an ammeter; a voltmeter draws nothing', () => {
    const c: Circuit = { ground: 'g', parts: [
      P('v', 'source', 'a', 'g', { value: 5 }), P('w1', 'wire', 'a', 'b'), P('am', 'ammeter', 'b', 'c'), P('r', 'resistor', 'c', 'g', { value: 2500 }), P('vm', 'voltmeter', 'c', 'g'),
    ] };
    const s = solve(c);
    expect(s.i.am).toBeCloseTo(0.002, 7);
    expect(s.i.w1).toBeCloseTo(0.002, 7);
    expect(s.vd.vm).toBeCloseTo(5, 5);
    expect(s.i.vm).toBe(0);
  });

  it('currents at a junction add up (Kirchhoff’s current law)', () => {
    const c: Circuit = { ground: '0', parts: [P('v', 'source', 'a', '0', { value: 9 }), P('r1', 'resistor', 'a', 'j', { value: 1000 }), P('r2', 'resistor', 'j', '0', { value: 2000 }), P('r3', 'resistor', 'j', '0', { value: 3000 })] };
    const s = solve(c);
    expect(s.i.r1).toBeCloseTo(s.i.r2 + s.i.r3, 9);
    for (const n of ['a', 'j']) expect(Math.abs(kclResidual(c, s, n))).toBeLessThan(1e-9);
  });

  it('an open switch stops the current, a closed one passes it; a wire across the battery is a short', () => {
    const base = (closed: boolean): Circuit => ({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 3 }), P('s', 'switch', 'a', 'b', { closed }), P('r', 'resistor', 'b', '0', { value: 300 })] });
    expect(Math.abs(solve(base(false)).i.r)).toBeLessThan(1e-9);
    expect(solve(base(true)).i.r).toBeCloseTo(0.01, 6);
    const short = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 3 }), P('w', 'wire', 'a', '0')] });
    expect(short.shorts).toEqual(['v']);
  });

  it('a diode with a series resistor matches the Shockley equation solved by bisection', () => {
    const is = 1e-14, n = 1, V = 5, R = 1000;
    const s = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: V }), P('r', 'resistor', 'a', 'k', { value: R }), P('d', 'diode', 'k', '0', { is, n })] });
    expect(s.converged).toBe(true);
    // Reference: I = is·(exp(Vd/nVt) − 1) and I = (V − Vd)/R; bisect on Vd.
    let lo = 0, hi = V;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (is * (Math.exp(m / (n * VT)) - 1) > (V - m) / R) hi = m; else lo = m; }
    const vd = (lo + hi) / 2;
    expect(s.vd.d).toBeCloseTo(vd, 6);
    expect(s.i.d).toBeCloseTo((V - vd) / R, 8);
    expect(vd).toBeGreaterThan(0.6);
    expect(vd).toBeLessThan(0.8);
  });

  it('a reversed diode blocks; a diode straight on a battery converges (step limiting)', () => {
    const rev = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 5 }), P('r', 'resistor', 'a', 'k', { value: 1000 }), P('d', 'diode', '0', 'k')] });
    expect(rev.converged).toBe(true);
    expect(Math.abs(rev.i.r)).toBeLessThan(1e-9);
    const hard = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 5 }), P('d', 'diode', 'a', '0')] });
    expect(hard.converged).toBe(true);
    expect(Number.isFinite(hard.i.d)).toBe(true);
  });

  it('an LED drops about its colour’s forward voltage at 10 mA and lights; over 30 mA it is over the limit', () => {
    for (const color of ['red', 'green', 'blue'] as const) {
      const vf = LED_VF[color];
      const R = (5 - vf) / 0.01;
      const s = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 5 }), P('r', 'resistor', 'a', 'k', { value: R }), P('led', 'led', 'k', '0', { color })] });
      expect(s.vd.led, color).toBeCloseTo(vf, 2);
      expect(s.light.led.on).toBe(true);
      expect(s.light.led.over).toBe(false);
    }
    const bare = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 5 }), P('r', 'resistor', 'a', 'k', { value: 10 }), P('led', 'led', 'k', '0', { color: 'red' })] });
    expect(bare.light.led.over).toBe(true);
    const off = solve({ ground: '0', parts: [P('v', 'source', 'a', '0', { value: 1.2 }), P('r', 'resistor', 'a', 'k', { value: 100 }), P('led', 'led', 'k', '0', { color: 'red' })] });
    expect(off.light.led.on).toBe(false);
  });
});

describe('transient', () => {
  it('RC charge follows V(1 − e^(−t/RC)); τ measured at 63.2 % equals RC within 1 %', () => {
    const R = 2000, C = 1e-12, V = 1;
    const c: Circuit = { ground: '0', parts: [P('v', 'source', 'a', '0', { value: V }), P('r', 'resistor', 'a', 'x', { value: R }), P('c', 'capacitor', 'x', '0', { value: C })] };
    const tau = R * C;
    const { t, v } = runTransient(c, 6 * tau, 1200, ['x']);
    for (let k = 100; k <= 1200; k += 100) expect(v.x[k]).toBeCloseTo(V * (1 - Math.exp(-t[k] / tau)), 2);
    expect(crossing(t, v.x, 0.632 * V)! / tau).toBeCloseTo(1, 1);
    expect(Math.abs(crossing(t, v.x, 0.5 * V)! / (tau * Math.LN2) - 1)).toBeLessThan(0.01);
  });

  it('a capacitor that starts charged discharges; the curve never rings', () => {
    const c: Circuit = { ground: '0', parts: [P('r', 'resistor', 'x', '0', { value: 1000 }), P('c', 'capacitor', 'x', '0', { value: 1e-9, v0: 2 })] };
    const tr = new Transient(c, 1e-8);
    let prev = 2;
    for (let k = 0; k < 700; k++) { const s = tr.step(); expect(s.v.x).toBeLessThanOrEqual(prev + 1e-12); prev = s.v.x; }
    expect(prev).toBeLessThan(0.01);
  });
});

describe('breadboard model and facts', () => {
  const layout: BoardLayout = { cols: 4, rows: 3, ground: 'C1', pins: { B4: { name: 'out', label: { ru: 'выход', en: 'output' } } } };
  const start: BoardPart[] = [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A4' },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 2200 },
    { id: 'r2', kind: 'resistor', from: 'B4', to: 'C4', value: 1200 },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ];
  const goal = { when: 'semi.nodes[label=out].v >= 1.14 && semi.nodes[label=out].v <= 1.26 && semi.shorts = 0' };

  it('any divider that gives 1.2 V passes, whatever the layout; a wrong one fails', () => {
    const f = (ps: BoardPart[]) => evaluateCheck(goal, boardFacts('m', 'divider', runBoard(ps, layout), layout)).pass;
    expect(f(start)).toBe(true); // 3.3 · 1.2/3.4 = 1.165 V, inside 1.14–1.26
    const other: BoardPart[] = [
      { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true },
      { id: 'r1', kind: 'resistor', from: 'A1', to: 'A2', value: 1000 },
      { id: 'r2', kind: 'resistor', from: 'A2', to: 'B4', value: 1100 },
      { id: 'r3', kind: 'resistor', from: 'B4', to: 'C1', value: 1200 },
    ];
    expect(f(other)).toBe(true);
    expect(f(other.map((p) => (p.id === 'r3' ? { ...p, value: 2100 } : p)))).toBe(false);
    expect(f([...start, { id: 'w9', kind: 'wire', from: 'A1', to: 'C1' }])).toBe(false);
  });

  it('parses values with a comma or a point and SI prefixes', () => {
    expect(parseValue('2,2к')).toBeCloseTo(2200);
    expect(parseValue('2.2k')).toBeCloseTo(2200);
    expect(parseValue('1,5 кОм')).toBeCloseTo(1500);
    expect(parseValue('2k2')).toBeCloseTo(2200);
    expect(parseValue('470')).toBe(470);
    expect(parseValue('1 пФ')).toBeCloseTo(1e-12, 20);
    expect(parseValue('10n')).toBeCloseTo(1e-8, 18);
    expect(parseValue('3,3 В')).toBeCloseTo(3.3);
    expect(parseValue('1M')).toBe(1e6);
    expect(parseValue('abc')).toBeNull();
    expect(si(0.00123, { ru: 'А', en: 'A' }, 'ru')).toBe('1,23 мА');
    expect(si(2200, { ru: 'Ом', en: 'Ω' }, 'en')).toBe('2.2 kΩ');
  });

  it('a board with a capacitor runs a transient and reports τ and the time to half the supply', () => {
    const l2: BoardLayout = { cols: 4, rows: 3, ground: 'C1', pins: { B4: { name: 'gate', label: { ru: 'вход вентиля', en: 'gate input' } } } };
    const ps: BoardPart[] = [
      { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 1, fixed: true },
      { id: 'sw1', kind: 'switch', from: 'A1', to: 'A4', closed: true },
      { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 2885 },
      { id: 'c1', kind: 'capacitor', from: 'B4', to: 'C4', value: 1e-12, fixed: true },
      { id: 'w1', kind: 'wire', from: 'C4', to: 'C1' },
    ];
    const run = runBoard(ps, l2, { windowNs: 10 });
    const f = boardFacts('m', 'rc', run, l2);
    expect(evaluateCheck({ when: 'semi.charge[label=gate].halfNs >= 1.8 && semi.charge[label=gate].halfNs <= 2.2' }, f).pass).toBe(true);
    expect(run.charge[0].tauNs!).toBeCloseTo(2.885, 1);
    const open = runBoard(ps.map((p) => (p.id === 'sw1' ? { ...p, closed: false } : p)), l2, { windowNs: 10 });
    expect(open.charge[0].halfNs).toBeNull();
  });
});

describe('budget (plan §9.4)', () => {
  it('a 50-node ladder with diodes and capacitors solves in well under 5 ms per step', () => {
    const parts: Part[] = [P('v', 'source', 'n0', '0', { value: 5 })];
    for (let k = 0; k < 49; k++) {
      parts.push(P(`r${k}`, 'resistor', `n${k}`, `n${k + 1}`, { value: 100 + k }));
      parts.push(k % 5 === 0 ? P(`d${k}`, 'diode', `n${k + 1}`, '0') : P(`c${k}`, 'capacitor', `n${k + 1}`, '0', { value: 1e-12 }));
    }
    const c: Circuit = { ground: '0', parts };
    const tr = new Transient(c, 1e-11);
    tr.step();
    const t0 = performance.now();
    const steps = 50;
    for (let k = 0; k < steps; k++) expect(tr.step().converged).toBe(true);
    const per = (performance.now() - t0) / steps;
    expect(per).toBeLessThan(5);
  });
});
