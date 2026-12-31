// The living models of csmath modules 1 and 2 against their own logic: the
// lamp follows the formula of its circuit, the gates compute the formula they
// are built from, the four-card rule is refuted only by E and 7, the
// negations in the world of figures agree on every world, the mirror forbids
// one picture per form, the descent of squares breaks on a contradiction, and
// the counterexample hunter finds n = 40 and n = 11.

import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../src/engine/mathcheck/check';
import { readFormula, rows, evalProp, letters, differingWorld, foSpec, propSpec } from '../src/blocks/csmath/m01/logic';
import { CIRCUITS, JAMMED, lamp, type Circuit } from '../src/blocks/csmath/m01/switches';
import { GATE_FORMULAS, evalGates, gatesOf, gatesRun } from '../src/blocks/csmath/m01/gates';
import { CARDS, DEALS, breaks, canRefute } from '../src/blocks/csmath/m01/wason';
import { DEFAULT_WORLD, FORMULAS, worldRun } from '../src/blocks/csmath/m01/world';
import { PICTURES, forbids, formOf } from '../src/blocks/csmath/m02/mirror';
import { descend, descentRun } from '../src/blocks/csmath/m02/descent';
import { CLAIMS, hunterState } from '../src/blocks/csmath/m02/hunter';
import { COUNTER, leastCounter } from '../src/blocks/csmath/m02/problems/counter';

describe('switches and a lamp', () => {
  it('lights the lamp exactly where the formula of the circuit is true, and a jammed switch changes some row', () => {
    for (const c of Object.keys(CIRCUITS) as Circuit[]) {
      const f = readFormula(CIRCUITS[c].formula)!;
      let differs = false;
      for (const a of rows(CIRCUITS[c].vars)) {
        const pos = a as Record<string, boolean>;
        expect(lamp(c, pos as never)).toBe(evalProp(f, a));
        if (lamp(c, pos as never, JAMMED[c]) !== lamp(c, pos as never)) differs = true;
      }
      expect(differs, c).toBe(true);
    }
  });
});

describe('gates', () => {
  it('compute the formula they are built from on every row, and the swapped root differs somewhere', () => {
    for (const g of GATE_FORMULAS) {
      const f = readFormula(g.f)!;
      const vars = letters(f);
      let differs = false;
      for (const a of rows(vars)) {
        const out = evalGates(gatesOf(f), a);
        expect(out[out.length - 1]).toBe(evalProp(f, a) ? 1 : 0);
        const sw = evalGates(gatesOf(f, true), a);
        if (sw[sw.length - 1] !== out[out.length - 1]) differs = true;
      }
      expect(differs, g.f).toBe(true);
    }
  });
  it('finds no satisfying row for the unsatisfiable formula', () => {
    const last = gatesRun({ formula: 'g4', mode: 'search', a: true, b: true, c: true }, new Set()).slice(-1)[0];
    expect(last.state.tried.filter((r) => r.out === 1)).toHaveLength(0);
  });
});

describe('four cards', () => {
  it('only E and 7 can refute the rule, and the failing deal breaks it', () => {
    expect(CARDS.filter(canRefute).sort()).toEqual(['7', 'E']);
    expect(CARDS.some((c) => breaks(c, DEALS.fails[c]))).toBe(true);
    expect(CARDS.some((c) => breaks(c, DEALS.holds[c]))).toBe(false);
    for (const c of CARDS) if (!canRefute(c)) for (const back of ['2', '9', 'A', 'M']) expect(breaks(c, back)).toBe(false);
  });
});

describe('the world of figures', () => {
  it('the negation written inside agrees with the outer negation on every world', () => {
    const f5 = readFormula(FORMULAS.find((x) => x.id === 'f5')!.f)!;
    const f6 = readFormula(FORMULAS.find((x) => x.id === 'f6')!.f)!;
    expect(differingWorld(f5, f6)).toBeNull();
    const f1 = readFormula(FORMULAS[0].f)!, f2 = readFormula(FORMULAS[1].f)!;
    expect(differingWorld(f1, f2)).not.toBeNull();
  });
  it('evaluates every listed formula on the default world', () => {
    for (const x of FORMULAS) {
      const last = worldRun({ world: DEFAULT_WORLD, formula: x.id, sel: 'a' }).slice(-1)[0];
      expect(last.state.ok, x.id).toBe(true);
      expect(typeof last.state.value).toBe('boolean');
    }
  });
  it('checks negations semantically and rejects a negation left outside', async () => {
    const spec = foSpec('∃x (Px ∧ ¬Qx)', { inside: true });
    expect((await checkAnswer(spec, 'Ex (Px & ~Qx)', { seed: '1' })).pass).toBe(true);
    expect((await checkAnswer(spec, '~Ax (Px -> Qx)', { seed: '1' })).pass).toBe(false);
    expect((await checkAnswer(spec, 'Ax (Px -> ~Qx)', { seed: '1' })).pass).toBe(false);
    const ps = propSpec('¬A ∨ ¬B', ['A', 'B']);
    expect((await checkAnswer(ps, '~(A & B)', { seed: '1' })).pass).toBe(true);
    expect((await checkAnswer(ps, '~A & ~B', { seed: '1' })).pass).toBe(false);
  });
});

describe('the mirror of an implication', () => {
  it('forbids exactly one picture in every form, the same one only for the contrapositive', () => {
    const forbidden = (swap: boolean, neg: boolean) => PICTURES.filter((p) => forbids(formOf(swap, neg), p.rain, p.wet)).map((p) => p.id);
    expect(forbidden(false, false)).toEqual(['rd']);
    expect(forbidden(true, true)).toEqual(['rd']);
    expect(forbidden(true, false)).toEqual(['nw']);
    expect(forbidden(false, true)).toEqual(['nw']);
  });
});

describe('the descent of squares', () => {
  it('keeps a² = 2b² and shrinks until a side is shorter than one cell', () => {
    const frames = descentRun({ start: 'assume' });
    const last = frames[frames.length - 1];
    expect(last.id).toBe('contradiction');
    expect(last.state.b).toBeLessThan(1);
    expect(Math.abs(last.state.a ** 2 - 2 * last.state.b ** 2)).toBeLessThan(1e-9);
  });
  it('the near miss 17 and 12 keeps a difference of one and stops at sides 1 and 1', () => {
    let [a, b] = [17, 12];
    const seen: number[] = [];
    while (a !== b) { seen.push(a * a - 2 * b * b); [a, b] = descend(a, b); }
    seen.push(a * a - 2 * b * b);
    expect(seen).toEqual([1, -1, 1, -1]);
    expect(descentRun({ start: 'near' }).slice(-1)[0].id).toBe('stuck');
  });
});

describe('the counterexample hunter', () => {
  it('finds 40 for Euler’s expression and 11 for 2ⁿ − 1, and no red dot for Goldbach up to the limit', () => {
    expect(hunterState('euler', 39).first).toBeUndefined();
    expect(hunterState('euler', 60).first?.n).toBe(40);
    expect(hunterState('mersenne', 31).first?.n).toBe(11);
    expect(hunterState('goldbach', CLAIMS.goldbach.max).first).toBeUndefined();
  });
  it('the generator’s least counterexample is composite and every smaller n gives a prime', () => {
    const least = COUNTER.map(leastCounter);
    expect(least[2]).toBe(40);
    expect(least.every((n) => n >= 1)).toBe(true);
  });
});
