// The lambda reducer (engine/lambda): parsing and printing, capture-avoiding
// substitution, normal and applicative order, Ω, Church arithmetic, Y and Z,
// recognition of results, and checks of definitions.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { checkDefinitions, type LambdaTask } from '../src/engine/lambda/check';
import { lambdaFacts } from '../src/engine/lambda/facts';
import { allRedexes, contract, expandAll, findRedex, normalize, recognize, type Env } from '../src/engine/lambda/reduce';
import { alphaEq, churchValue, LambdaSyntaxError, parse, show } from '../src/engine/lambda/term';

const E: Env = { defs: {} };
const nf = (src: string, strategy: 'normal' | 'applicative' = 'normal', limit = 10_000) => normalize(parse(src), E, strategy, limit);
const value = (src: string) => churchValue(expandAll(nf(src).term, E));

describe('syntax', () => {
  it('parses both λ and backslash, several parameters and left-associative application', () => {
    expect(show(parse('\\x y. x y z'))).toBe('λx.λy.x y z');
    expect(show(parse('λf.f (λx.x) a'))).toBe('λf.f (λx.x) a');
    expect(show(parse('(\\x.x) (\\y.y) z'))).toBe('(λx.x) (λy.y) z');
    expect(show(parse('f \\x.x'))).toBe('f (λx.x)');
    expect(parse('PLUS 2 3')).toEqual({ t: 'app', fn: { t: 'app', fn: { t: 'def', name: 'PLUS' }, arg: { t: 'def', name: '2' } }, arg: { t: 'def', name: '3' } });
  });

  it('explains syntax errors in both languages', () => {
    for (const bad of ['(λx.x', 'λ.x', 'λx x', 'x)', '', 'λx.', 'x # y']) {
      try {
        parse(bad);
        throw new Error(`parsed ${bad}`);
      } catch (e) {
        expect(e, bad).toBeInstanceOf(LambdaSyntaxError);
        expect((e as LambdaSyntaxError).msg.ru.length).toBeGreaterThan(5);
      }
    }
  });
});

describe('reduction', () => {
  it('renames a bound variable instead of capturing a free one', () => {
    const t = parse('(λx.λy.x) y');
    const r = findRedex(t, 'normal', E)!;
    const c = contract(t, r, E);
    expect(c.renamed).toEqual([{ from: 'y', to: 'y1' }]);
    expect(show(c.term)).toBe('λy1.y');
  });

  it('counts the copies of the argument', () => {
    const t = parse('(λx.x x x) a');
    expect(contract(t, findRedex(t, 'normal', E)!, E).copies).toBe(3);
  });

  it('stops on Ω: the term reduces to itself', () => {
    const r = nf('(λx.x x) (λx.x x)');
    expect(r.stop).toBe('loop');
    expect(r.steps).toBe(1);
    expect(nf('OMEGA').stop).toBe('loop');
  });

  it('normal order finds a normal form that applicative order misses', () => {
    expect(show(nf('(λx.y) ((λx.x x) (λx.x x))').term)).toBe('y');
    expect(nf('(λx.y) ((λx.x x) (λx.x x))', 'applicative').stop).toBe('loop');
    expect(nf('K a OMEGA').term).toEqual({ t: 'var', name: 'a' });
  });

  it('gives the same normal form in both orders when both terminate', () => {
    for (const src of ['PLUS 2 3', 'MULT 2 3', 'PRED 4', 'IF (ISZERO 0) a b', 'NOT FALSE']) {
      const a = expandAll(nf(src).term, E);
      const b = expandAll(nf(src, 'applicative').term, E);
      expect(alphaEq(a, b), src).toBe(true);
    }
  });

  it('lists every redex for clicking and contracts the chosen one', () => {
    const t = parse('(λx.x) ((λy.y) z)');
    const rs = allRedexes(t, E).filter((r) => r.kind === 'beta');
    expect(rs.map((r) => r.path.join(''))).toEqual(['', 'a']);
    expect(show(contract(t, rs[1], E).term)).toBe('(λx.x) z');
  });

  it('stops at the step limit and at the size limit', () => {
    expect(nf('Y (λf.λx.f x) a', 'normal', 50).stop).toBe('limit');
    expect(normalize(parse('(λx.x x x) (λx.x x x)'), E, 'normal', 10_000, 500).stop).toBe('size');
  });
});

describe('Church encodings', () => {
  it('computes arithmetic', () => {
    expect(value('PLUS 2 3')).toBe(5);
    expect(value('MULT 2 3')).toBe(6);
    expect(value('POW 2 3')).toBe(8);
    expect(value('PRED 5')).toBe(4);
    expect(value('PRED 0')).toBe(0);
    expect(value('SUB 7 3')).toBe(4);
    expect(value('SUCC (SUCC 0)')).toBe(2);
  });

  it('computes logic and recognizes the results by name', () => {
    expect(recognize(nf('IF TRUE a b').term, E)).toEqual([]);
    expect(show(nf('IF TRUE a b').term)).toBe('a');
    expect(recognize(nf('AND TRUE FALSE').term, E)).toEqual(expect.arrayContaining(['FALSE', '0']));
    expect(recognize(nf('ISZERO 0').term, E)).toContain('TRUE');
    expect(recognize(nf('MULT 2 3').term, E)).toEqual(['6']);
  });

  const FACT = 'λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n)))';
  // Under applicative order both branches of IF would be evaluated, so the branches wait inside λu until the test picks one.
  const FACT_CBV = 'λf.λn.ISZERO n (λu.1) (λu.MULT n (f (PRED n))) I';
  it('computes the factorial of 3 with Y in normal order and with Z in applicative order', () => {
    expect(value(`Y (${FACT}) 3`)).toBe(6);
    const z = normalize(parse(`Z (${FACT_CBV}) 3`), E, 'applicative');
    expect(z.stop).toBe('normal');
    expect(churchValue(expandAll(z.term, E))).toBe(6);
  });

  it('Y loops in applicative order', () => {
    expect(['limit', 'size']).toContain(normalize(parse(`Y (${FACT_CBV}) 3`), E, 'applicative', 2000, 5000).stop);
  });

  it('unfolds Y F into F (Y F) step by step', () => {
    let t = parse('Y g');
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = findRedex(t, 'normal', E)!;
      t = contract(t, r, E).term;
      seen.push(show(t));
    }
    expect(seen[2]).toBe('g ((λx.g (x x)) (λx.g (x x)))');
  });
});

describe('checks', () => {
  const task: LambdaTask = {
    id: 'mult',
    define: ['MULT'],
    cases: [0, 1, 2, 3, 4].flatMap((a) => [0, 2, 4].map((b) => ({ expr: `MULT ${a} ${b}`, expect: String(a * b) }))),
  };

  it('passes a correct definition up to renaming', () => {
    expect(checkDefinitions(task, 'MULT = λa.λb.λs.a (b s)').pass).toBe(true);
    expect(checkDefinitions(task, 'MULT = λm.λn.m (PLUS n) 0').pass).toBe(true);
  });

  it('fails a wrong definition and says why', () => {
    const r = checkDefinitions(task, 'MULT = λm.λn.PLUS m n');
    expect(r.pass).toBe(false);
    expect(r.cases.find((c) => !c.pass)?.why?.en).toContain('normal form is');
  });

  it('does not let the learner use the library definition being asked for', () => {
    expect(checkDefinitions(task, 'MULT = MULT').pass).toBe(false);
  });

  it('explains a definition that names itself and a missing one', () => {
    expect(checkDefinitions(task, 'MULT = λm.λn.MULT m n').errors[0].msg.en).toContain('refers to itself');
    expect(checkDefinitions(task, 'TIMES = λm.λn.m').errors[0].msg.ru).toContain('MULT');
  });

  it('reports the step limit in the words of the plan', () => {
    const t: LambdaTask = { id: 'w', define: ['W'], cases: [{ expr: 'W', expect: '0' }], limit: 100 };
    expect(checkDefinitions(t, 'W = Y (λf.λx.f x) 0').cases[0].why?.en).toBe('Did not reach a normal form within 100 steps.');
  });

  it('gives facts that goals read', () => {
    const f = lambdaFacts('l', { term: '6', steps: 9, unfoldings: 3, normal: true, recognized: ['6'], strategy: 'normal', tasks: [{ id: 'mult', pass: true, passed: 15, total: 15 }] });
    expect(evaluateCheck({ when: "lambda.normal = true && lambda.recognized has '6' && lambda.passed has 'mult'" }, f).pass).toBe(true);
  });
});
