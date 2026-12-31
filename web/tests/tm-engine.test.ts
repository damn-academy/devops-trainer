// The Turing machine engine (engine/tm): the text format, finite automata,
// one- and two-tape machines, going back through the history, the fast
// runner, Turing's first machine of 1936, the busy beaver champions, the
// universal machine and the checks of tasks.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { checkMachine, type TmTask } from '../src/engine/tm/check';
import { tapeText, TM, type TMSpec } from '../src/engine/tm/core';
import { runFast } from '../src/engine/tm/fast';
import { formatSpec, parseSpec, spec } from '../src/engine/tm/format';
import { tmFacts } from '../src/engine/tm/facts';
import { BB_CHAMPIONS, BINARY_INCREMENT, fromStandard, LIBRARY, libraryMachine, TURING_1936 } from '../src/engine/tm/machines';
import { decode, encode, universalMachine } from '../src/engine/tm/utm';

describe('format', () => {
  it('reads the format of turingmachine.io', () => {
    const s = spec(BINARY_INCREMENT);
    expect(s.start).toBe('scan');
    expect(s.states).toEqual(['scan', 'carry', 'done']);
    expect(s.table.scan['0']).toEqual({ write: [null], move: [1], next: 'scan' });
    expect(s.table.scan[' ']).toEqual({ write: [null], move: [-1], next: 'carry' });
    expect(s.table.carry['1']).toEqual({ write: ['0'], move: [-1], next: 'carry' });
    expect(s.table.carry[' ']).toEqual({ write: ['1'], move: [-1], next: 'done' });
  });

  it('writes a machine back in a form it reads again', () => {
    for (const src of Object.values(LIBRARY)) {
      const a = spec(src);
      const b = spec(formatSpec(a));
      expect(b).toEqual(a);
    }
  });

  it('reports errors with the line in both languages', () => {
    const r = parseSpec("blank: ' '\nstart state: a\ntable:\n  a:\n    1: {write: 12, R}\n    0: {X: b}\n    1: R\n");
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => e.line)).toEqual([5, 6]);
    expect(r.errors[0].msg.ru).toContain('один знак');
    const r2 = parseSpec("blank: ' '\ntable:\n  a:\n    1: R\n");
    expect(r2.ok).toBe(false);
  });
});

describe('finite automata', () => {
  it('accepts strings with an even number of ones', () => {
    const s = libraryMachine('dfa-even-ones');
    for (const [w, ok] of [['', true], ['1', false], ['11', true], ['1001', true], ['10101', false]] as const) {
      const m = new TM(s, w);
      expect(m.run(100), w).toBe(ok ? 'accept' : 'reject');
      expect(m.steps).toBe(w.length);
    }
  });

  it('accepts strings that end with 01 and rejects an unknown symbol', () => {
    const s = libraryMachine('dfa-ends-01');
    expect(new TM(s, '1101').run(100)).toBe('accept');
    expect(new TM(s, '0110').run(100)).toBe('reject');
    expect(new TM(s, '01x').run(100)).toBe('reject');
  });
});

describe('Turing machines', () => {
  it('adds one to binary numbers and halts in done', () => {
    const s = spec(BINARY_INCREMENT);
    for (const [w, r] of [['1011', '1100'], ['111', '1000'], ['0', '1'], ['', '1']]) {
      const m = new TM(s, w);
      expect(m.run(1000)).toBe('halt');
      expect(m.tapeString()).toBe(r);
      expect(m.state).toBe('done');
    }
  });

  it('is stuck when a rule is missing in a state that has rules', () => {
    const s = spec(BINARY_INCREMENT);
    delete s.table.carry[' '];
    const m = new TM(s, '11');
    expect(m.run(100)).toBe('stuck');
    expect(m.last).toMatchObject({ state: 'carry', read: [' '], outcome: 'stuck' });
  });

  it('runs Turing’s first machine of 1936: 0 and 1 on every other square', () => {
    const m = new TM(spec(TURING_1936));
    m.run(40);
    expect(m.outcome).toBeNull();
    expect(m.tapeString()).toBe('0 1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0 1');
    expect(m.state).toBe('b');
    expect(m.heads[0]).toBe(40);
  });

  it('runs a two-tape machine', () => {
    const m = new TM(libraryMachine('two-tape-copy'));
    expect(m.run(100)).toBe('halt');
    expect([m.tapeString(0), m.tapeString(1)]).toEqual(['1101', '1101']);
  });

  it('goes back step by step, beyond the history through checkpoints', () => {
    const s = fromStandard(BB_CHAMPIONS[2].code);
    const m = new TM(s);
    const seen: string[] = [];
    const cfg = () => `${m.steps}:${m.state}:${m.heads[0]}:${tapeText(m.tapes[0], '0')}`;
    while (!m.outcome) {
      seen.push(cfg());
      m.step();
    }
    expect(m.steps).toBe(107);
    expect(m.back()).toBe(true);
    for (let i = seen.length - 1; i >= 0; i--) {
      expect(cfg()).toBe(seen[i]);
      if (i) m.back();
    }
    // A long run keeps 10,000 steps of history and checkpoints for the rest.
    const t = new TM(spec(TURING_1936));
    t.run(25_000);
    const at = (n: number) => {
      const u = new TM(spec(TURING_1936));
      u.run(n);
      return `${u.state}:${u.heads[0]}:${u.tapeString()}`;
    };
    for (let i = 0; i < 12_500; i++) t.back();
    expect(`${t.state}:${t.heads[0]}:${t.tapeString()}`).toBe(at(12_500));
    expect(t.steps).toBe(12_500);
  });
});

describe('fast runner', () => {
  it('agrees with the step-by-step core', () => {
    const cases: [TMSpec, string][] = [
      [spec(BINARY_INCREMENT), '100111'],
      [libraryMachine('dfa-even-ones'), '1101'],
      [libraryMachine('dfa-ends-01'), '0001'],
      ...BB_CHAMPIONS.slice(0, 3).map((c): [TMSpec, string] => [fromStandard(c.code), '']),
    ];
    for (const [s, w] of cases) {
      const m = new TM(s, w);
      const o = m.run(10_000);
      const f = runFast(s, 10_000, { input: w });
      expect([f.outcome, f.steps, f.state, f.head, tapeText(f.tape, s.blank)]).toEqual([o, m.steps, m.state, m.heads[0], m.tapeString()]);
    }
  });

  it('reproduces the busy beaver champions', () => {
    for (const c of BB_CHAMPIONS) {
      const r = runFast(fromStandard(c.code), 50_000_000);
      expect([r.outcome, r.steps, r.marks], `BB(${c.n})`).toEqual(['halt', c.steps, c.ones]);
    }
  }, 60_000);
});

describe('universal machine', () => {
  const U = universalMachine();

  /** Runs the universal machine on `s` and compares every simulated step with the direct run. */
  function lockstep(s: TMSpec, input: string, steps: number): number[] {
    const direct = new TM(s, input);
    const u = new TM(U, encode(s, input));
    const per: number[] = [];
    let k = 0;
    for (let i = 0; i <= steps; i++) {
      const d = decode(s, tapeText(u.tapes[0], '_'));
      // The data region starts after '|'; the simulated position 0 is its first cell, shifted when the data grew left.
      const shift = d.head - direct.heads[0];
      const want = new Map([...direct.tapes[0]].map(([p, v]) => [p + shift, v]));
      expect([d.state, [...d.tape].sort()], `step ${i}`).toEqual([direct.state, [...want].sort()]);
      if (direct.outcome || direct.step()?.outcome) {
        u.run(u.steps + 100_000);
        expect(u.state).toBe('halt');
        break;
      }
      const before = u.steps;
      do u.step();
      while (u.state !== 'find' || u.last?.state === 'find');
      per.push(u.steps - before);
      k++;
    }
    void k;
    return per;
  }

  it('is an ordinary machine of the engine', () => {
    expect(U.states.length).toBeGreaterThan(20);
    expect(spec(formatSpec(U))).toEqual(U);
  });

  it('executes binary increment from its encoding, step by step', () => {
    for (const w of ['1011', '111', '0']) lockstep(spec(BINARY_INCREMENT), w, 100);
  });

  it('executes Turing’s first machine', () => {
    const per = lockstep(spec(TURING_1936), '', 30);
    expect(per.length).toBe(31);
    expect(Math.min(...per)).toBeGreaterThan(30);
  });

  it('executes the busy beavers with 2, 3 and 4 states, growing the data in both directions', () => {
    for (const c of BB_CHAMPIONS.slice(0, 3)) lockstep(fromStandard(c.code), '', c.steps + 1);
  }, 60_000);

  it('rejects machines it cannot encode', () => {
    expect(() => encode(libraryMachine('two-tape-copy'))).toThrow();
    expect(() => encode(spec("blank: ' '\nstart state: a\ntable:\n  a:\n    [1, 2, 3]: R\n"))).toThrow();
  });
});

describe('checks', () => {
  const eraser: TmTask = {
    id: 'eraser',
    mode: 'tm',
    limit: 1000,
    cases: [{ input: '1011', tape: '', halt: true }, { input: '', tape: '', halt: true }],
    gen: (rng) => ({ input: rng.str(rng.int(1, 12), '01'), tape: '', halt: true }),
  };
  const eraserOk = "blank: ' '\nstart state: go\ntable:\n  go:\n    [0, 1]: {write: ' ', R}\n    ' ': {R: done}\n  done:\n";

  it('passes a correct table and fails a wrong one with the reason', () => {
    expect(checkMachine(eraser, eraserOk, 's').pass).toBe(true);
    const wrong = checkMachine(eraser, "blank: ' '\nstart state: go\ntable:\n  go:\n    1: {write: ' ', R}\n    ' ': {R: done}\n  done:\n", 's');
    expect(wrong.pass).toBe(false);
    expect(wrong.cases.find((c) => !c.pass)?.why?.en).toMatch(/final state|tape holds/);
    const loop = checkMachine(eraser, "blank: ' '\nstart state: go\ntable:\n  go:\n    [0, 1, ' ']: R\n", 's');
    expect(loop.cases[0].why?.en).toContain('did not halt');
  });

  it('checks recognition by acceptance', () => {
    const task: TmTask = { id: 'even', mode: 'dfa', limit: 100, cases: [{ input: '11', accept: true }, { input: '1', accept: false }] };
    expect(checkMachine(task, LIBRARY['dfa-even-ones']).pass).toBe(true);
    expect(checkMachine(task, LIBRARY['dfa-ends-01']).pass).toBe(false);
    expect(checkMachine(task, BINARY_INCREMENT).errors[0].msg.en).toContain('mode: dfa');
  });

  it('checks a busy beaver task by the number of steps', () => {
    const task: TmTask = { id: 'bb2', mode: 'tm', limit: 100, cases: [], beaver: { states: 2, steps: 6 } };
    expect(checkMachine(task, fromStandard('1RB1LB_1LA1RZ')).pass).toBe(true);
    expect(checkMachine(task, fromStandard('1RB1RZ_1LA1RA')).pass).toBe(false);
    expect(checkMachine(task, fromStandard(BB_CHAMPIONS[1].code)).cases[0].why?.en).toContain('working states');
  });

  it('gives facts that goals read', () => {
    const m = new TM(spec(BINARY_INCREMENT));
    m.run(100);
    const f = tmFacts('t', m, [{ id: 'inc', pass: true, passed: 3, total: 3 }]);
    expect(evaluateCheck({ when: "tm.outcome = halt && tm.tape = '1100' && tm.passed has 'inc'" }, f).pass).toBe(true);
  });
});
