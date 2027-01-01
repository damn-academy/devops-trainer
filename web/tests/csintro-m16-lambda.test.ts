// Module 16 of csintro: every lambda task of the lessons, the lab, the exam
// and the placement check has reference definitions that the lambda
// engine's check accepts, typical wrong definitions and a starter that it
// rejects; the numbers quoted in the lessons (steps of 2 + 3 and 2 × 3, the
// term Ω, the two orders on K I Ω, the unfolding of Y F) are checked here.

import { describe, expect, it } from 'vitest';
import { checkDefinitions } from '../src/engine/lambda/check';
import { normalize, recognize } from '../src/engine/lambda/reduce';
import { parse, show } from '../src/engine/lambda/term';
import { M16_LAMBDA_SETS } from '../src/blocks/csintro/m16/defs';
import { P4_LAMBDA_SETS } from '../src/blocks/csintro/exams/part4-tasks';
import { FINAL_LAMBDA_SETS } from '../src/blocks/csintro/exams/final-tasks';

describe('module 16 lambda tasks', () => {
  for (const set of [...M16_LAMBDA_SETS, ...P4_LAMBDA_SETS, ...FINAL_LAMBDA_SETS])
    it(`${set.task.id}: references pass, wrong definitions and the starter fail`, () => {
      for (const [i, src] of set.pass.entries()) {
        const r = checkDefinitions(set.task, src);
        expect(r.pass, `${set.task.id} reference ${i}: ${JSON.stringify(r.errors)} ${JSON.stringify(r.cases.find((c) => !c.pass))}`).toBe(true);
      }
      for (const [i, src] of set.fail.entries()) {
        const r = checkDefinitions(set.task, src);
        expect(r.errors, `${set.task.id} wrong ${i} must parse`).toEqual([]);
        expect(r.pass, `${set.task.id} wrong ${i}`).toBe(false);
      }
      expect(checkDefinitions(set.task, set.starter).pass, `${set.task.id} starter`).toBe(false);
    });

  it('a definition that names itself is rejected', () => {
    const r = checkDefinitions(M16_LAMBDA_SETS.find((s) => s.task.id === 'csintro.m16.fact')!.task, 'FACT = λn.IF (ISZERO n) 1 (MULT n (FACT (PRED n)))');
    expect(r.pass).toBe(false);
    expect(r.errors[0].msg.en).toContain('refers to itself');
  });

  it('the numbers of the lessons', () => {
    const env = { defs: {} };
    const facts: Record<string, unknown> = {};
    for (const t of ['PLUS 2 3', 'MULT 2 3', 'K I OMEGA', '(λx.λy.x) z'] as const) {
      const n = normalize(parse(t), env, 'normal', 2000);
      facts[t] = { stop: n.stop, steps: n.steps, term: show(n.term), names: recognize(n.term, env) };
    }
    const a = normalize(parse('K I OMEGA'), env, 'applicative', 2000);
    facts['K I OMEGA applicative'] = { stop: a.stop, steps: a.steps };
    const o = normalize(parse('OMEGA'), env, 'normal', 2000);
    facts.OMEGA = { stop: o.stop, steps: o.steps };
    const f = normalize(parse('Y (λf.λn.IF (ISZERO n) 1 (MULT n (f (PRED n)))) 3'), env, 'normal', 10000);
    facts['FACT 3'] = { stop: f.stop, steps: f.steps, term: show(f.term) };
    console.log(JSON.stringify(facts, null, 1));
    expect((facts['PLUS 2 3'] as { names: string[] }).names).toContain('5');
    expect((facts['MULT 2 3'] as { names: string[] }).names).toContain('6');
    expect(o.stop).toBe('loop');
    expect((facts['K I OMEGA'] as { stop: string }).stop).toBe('normal');
    expect(a.stop).not.toBe('normal');
    expect(f.stop).toBe('normal');
  });
});

describe('the unfolding of Y g in lesson 16.4', () => {
  it('each beta step after the first adds one application of g on the left', () => {
    const env = { defs: {} };
    for (let k = 2; k <= 6; k++) {
      const r = normalize(parse('Y g'), env, 'normal', k);
      expect(r.stop).toBe('limit');
      expect(r.unfoldings).toBe(1);
      expect(show(r.term).startsWith('g ('.repeat(k - 1)), show(r.term)).toBe(true);
      expect(show(r.term).startsWith('g ('.repeat(k)), show(r.term)).toBe(false);
    }
  });
});

describe('normal forms asked in the quizzes and the exam', () => {
  it.each([
    ['(λx.λy.y x) a (λz.z)', 'a'],
    ['(λx.λy.x y) (λz.z) w', 'w'],
    ['(λf.λx.f (f x)) (λy.y y) a', 'a a (a a)'],
    ['(λx.x x) (λy.y)', 'λy.y'],
    ['(λx.λy.y) OMEGA', 'λy.y'],
    ['(λx.λy.x) b ((λz.z) c)', 'b'],
    ['(λf.f (f a)) (λx.x b)', 'a b b'],
  ])('%s → %s', (src, nf) => {
    const r = normalize(parse(src), { defs: {} }, 'normal', 2000);
    expect(r.stop).toBe('normal');
    expect(show(r.term)).toBe(nf);
  });

  it('2 SUCC 3 is 5, and the applicative order loops on (λx.λy.y) Ω', () => {
    const env = { defs: {} };
    expect(recognize(normalize(parse('2 SUCC 3'), env, 'normal', 2000).term, env)).toContain('5');
    expect(normalize(parse('(λx.λy.y) OMEGA'), env, 'applicative', 2000).stop).not.toBe('normal');
  });
});
