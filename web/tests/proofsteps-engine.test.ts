// @vitest-environment jsdom
// The proof engine `proofsteps` in its five modes: valid alternative proofs
// pass; proofs with a missing dependency, a wrong order or a distractor fail;
// partial credit by edit distance; the induction step must use the
// hypothesis; the rules and restrictions of forall x: Calgary; finding the
// error; the widget reports facts in dt.facts/v1; and the showcase block.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';
import { checkBlocks, correctOrders, type BlocksProblem } from '../src/engine/proofsteps/blocks';
import { checkSteps, type StepsProblem } from '../src/engine/proofsteps/steps';
import { checkInduction, type InductionProblem } from '../src/engine/proofsteps/induction';
import { checkFitch, ruleName, type FitchLine } from '../src/engine/proofsteps/fitch';
import { parseFormula, show } from '../src/engine/proofsteps/logic';
import { checkFindError, matchesKey } from '../src/engine/proofsteps/finderror';
import { equivalent, parseExpr, sampler } from '../src/engine/proofsteps/algebra';
import { mountProofsteps } from '../src/engine/proofsteps/widget';
import * as D from '../src/blocks/proofsteps-demo/tasks';
import proofDemo from '../src/blocks/proofsteps-demo';

describe('proof blocks', () => {
  it('accepts every valid order and both routes of the proof', () => {
    expect(checkBlocks(D.ODD_BLOCKS, D.ODD_REFERENCE).pass).toBe(true);
    for (const alt of D.ODD_ALTERNATIVES) expect(checkBlocks(D.ODD_BLOCKS, alt).pass, alt.join()).toBe(true);
    const all = correctOrders(D.ODD_BLOCKS).map((o) => o.join());
    expect(all.sort()).toEqual([D.ODD_REFERENCE, ...D.ODD_ALTERNATIVES].map((o) => o.join()).sort());
  });

  it('fails a missing dependency, a wrong order, a distractor and an unneeded line, naming the first wrong line', () => {
    const miss = checkBlocks(D.ODD_BLOCKS, D.ODD_MISSING);
    expect(miss.pass).toBe(false);
    expect(miss.first).toMatchObject({ kind: 'early', at: 2, id: 'd', missing: ['c'] });
    const order = checkBlocks(D.ODD_BLOCKS, D.ODD_ORDER);
    expect(order.pass).toBe(false);
    expect(order.first).toMatchObject({ kind: 'early', id: 'd' });
    const dis = checkBlocks(D.ODD_BLOCKS, D.ODD_DISTRACTOR);
    expect(dis.pass).toBe(false);
    expect(dis.first).toMatchObject({ kind: 'distractor', at: 1, id: 'x1' });
    expect(checkBlocks(D.ODD_BLOCKS, D.ODD_UNUSED).first).toMatchObject({ kind: 'unused', id: 'e2' });
    expect(checkBlocks(D.ODD_BLOCKS, ['a', 'b', 'c', 'd', 'g', 'e1']).first).toMatchObject({ kind: 'early', id: 'g' });
    expect(checkBlocks(D.ODD_BLOCKS, ['a', 'b', 'c', 'd', 'e1']).first).toMatchObject({ kind: 'goal' });
  });

  it('gives partial credit by the edit distance to the nearest correct proof', () => {
    // One line missing: one insertion away from a proof of six lines.
    const miss = checkBlocks(D.ODD_BLOCKS, D.ODD_MISSING);
    expect(miss.distance).toBe(1);
    expect(miss.score).toBe(0.833);
    // A swapped pair: one deletion and one insertion.
    expect(checkBlocks(D.ODD_BLOCKS, D.ODD_ORDER).distance).toBe(2);
    // A distractor in place of two lines (x1 for b and c): one deletion, then two insertions, five-line route.
    expect(checkBlocks(D.ODD_BLOCKS, D.ODD_DISTRACTOR).distance).toBe(3);
    expect(checkBlocks(D.ODD_BLOCKS, []).score).toBe(0);
  });

  it('keeps the lines of a group together', () => {
    const pb: BlocksProblem = {
      id: 'g', statement: { ru: 'т', en: 't' }, goal: 'z',
      blocks: [
        { id: 'a1', text: 'case 1 start', group: 'c1' },
        { id: 'a2', text: 'case 1 end', need: 'a1', group: 'c1' },
        { id: 'b1', text: 'case 2 start', group: 'c2' },
        { id: 'b2', text: 'case 2 end', need: 'b1', group: 'c2' },
        { id: 'z', text: 'so', need: { all: ['a2', 'b2'] } },
      ],
    };
    expect(checkBlocks(pb, ['b1', 'b2', 'a1', 'a2', 'z']).pass).toBe(true);
    expect(checkBlocks(pb, ['a1', 'b1', 'a2', 'b2', 'z']).first).toMatchObject({ kind: 'group' });
  });

  it('checks a 30-line proof within the budget', () => {
    const blocks = Array.from({ length: 30 }, (_, i) => ({ id: `l${i}`, text: `line ${i}`, need: i ? (i % 3 ? `l${i - 1}` : { all: [`l${i - 1}`, `l${i - 2}`] }) : undefined }));
    const pb: BlocksProblem = { id: 'long', statement: { ru: 'т', en: 't' }, goal: 'l29', blocks };
    const answer = blocks.map((b) => b.id);
    [answer[10], answer[20]] = [answer[20], answer[10]];
    const t0 = performance.now();
    const r = checkBlocks(pb, answer);
    expect(performance.now() - t0).toBeLessThan(30);
    expect(r.pass).toBe(false);
    expect(r.distance).toBe(4);
  });
});

describe('steps with justifications', () => {
  it('accepts the reference and another valid order', () => {
    expect(checkSteps(D.DIV_STEPS, D.DIV_REFERENCE).pass).toBe(true);
    expect(checkSteps(D.DIV_STEPS, D.DIV_ALTERNATIVE).pass).toBe(true);
  });
  it('fails a missing citation, a citation of a later step, a wrong statement and an unproved assumption', () => {
    const miss = checkSteps(D.DIV_STEPS, D.DIV_MISSING);
    expect(miss.pass).toBe(false);
    expect(miss.steps[4].ok).toBe(false);
    const order = checkSteps(D.DIV_STEPS, D.DIV_ORDER);
    expect(order.pass).toBe(false);
    expect(order.steps[2].ok).toBe(false);
    expect(checkSteps(D.DIV_STEPS, [...D.DIV_REFERENCE.slice(0, 4), { stmt: 'w1', by: 'step', cites: [3] }]).steps[4].ok).toBe(false);
    expect(checkSteps(D.DIV_STEPS, [{ stmt: 's7', by: 'assume' }]).steps[0].ok).toBe(false);
    // Stopping before the theorem is not a proof.
    expect(checkSteps(D.DIV_STEPS, D.DIV_REFERENCE.slice(0, 6)).pass).toBe(false);
  });
  it('checks written equations mechanically, and the hypothesis is needed to reach the closed form', () => {
    const pb: StepsProblem = {
      id: 'sum-steps', theorem: { ru: 'т', en: 't' }, goal: 'g', ih: 'h',
      statements: [
        { id: 'h', text: 'S(k) = k(k+1)/2', eq: 'S(k) = k(k+1)/2' },
        { id: 'g', text: 'S(k+1) = (k+1)(k+2)/2', eq: 'S(k+1) = (k+1)(k+2)/2' },
      ],
      defs: [{ id: 'defS', text: 'S(n) = S(n−1) + n', fn: 'S' }],
      fns: [D.SUM_FN],
      domain: { k: { int: 1 } },
    };
    const ok = checkSteps(pb, [
      { stmt: 'h', by: 'assume' },
      { eq: 'S(k+1) = S(k) + k + 1', by: 'def', ref: 'defS' },
      { eq: 'S(k+1) = k(k+1)/2 + k + 1', by: 'ih', cites: [2] },
      { eq: 'S(k+1) = (k+1)(k+2)/2', by: 'step', cites: [3] },
    ]);
    expect(ok.steps.map((s) => s.ok)).toEqual([true, true, true, true]);
    expect(ok.pass).toBe(true);
    // The same closed form claimed straight from the definition fails: S(k) is unknown without the hypothesis.
    const skip = checkSteps(pb, [{ stmt: 'h', by: 'assume' }, { eq: 'S(k+1) = (k+1)(k+2)/2', by: 'def', ref: 'defS' }]);
    expect(skip.steps[1].ok).toBe(false);
  });
});

describe('the induction template', () => {
  it('accepts the reference and an alternative chain', () => {
    const r = checkInduction(D.SUM_INDUCTION, D.SUM_REFERENCE);
    expect(r.links.map((l) => l.ok)).toEqual([true, true, true, true]);
    expect(r.pass).toBe(true);
    expect(checkInduction(D.SUM_INDUCTION, D.SUM_ALTERNATIVE).pass).toBe(true);
  });
  it('requires the step to use the hypothesis', () => {
    const r = checkInduction(D.SUM_INDUCTION, D.SUM_NO_IH);
    expect(r.pass).toBe(false);
    expect(r.parts.chain.ok).toBe(false);
    expect(r.links[2].ok).toBe(false);
    // Every link right, but none by the hypothesis: impossible to close, and if justified wrongly it fails too.
    const mislabeled = checkInduction(D.SUM_INDUCTION, { ...D.SUM_REFERENCE, chain: D.SUM_REFERENCE.chain.map((c) => ({ ...c, by: c.by === 'ih' ? 'algebra' as const : c.by })) });
    expect(mislabeled.pass).toBe(false);
  });
  it('catches the backwards step, a wrong base and a wrong start and conclusion', () => {
    const back = checkInduction(D.SUM_INDUCTION, D.SUM_BACKWARDS);
    expect(back.parts.assume.ok).toBe(false);
    expect(back.parts.assume.msg?.en).toContain('assumed what must be proved');
    expect(checkInduction(D.SUM_INDUCTION, { ...D.SUM_REFERENCE, base: [{ n: 1, lhs: 1, rhs: 2 }] }).parts.base.ok).toBe(false);
    expect(checkInduction(D.SUM_INDUCTION, { ...D.SUM_REFERENCE, start: 0 }).parts.start.ok).toBe(false);
    expect(checkInduction(D.SUM_INDUCTION, { ...D.SUM_REFERENCE, conclusion: 'k' }).parts.conclusion.ok).toBe(false);
    expect(checkInduction(D.SUM_INDUCTION, { ...D.SUM_REFERENCE, P: 'S(n) = n^2' }).parts.P.ok).toBe(false);
  });
  it('strong induction covers P(k) and P(k − 1) with two base cases', () => {
    const phi = (1 + Math.sqrt(5)) / 2, psi = (1 - Math.sqrt(5)) / 2;
    const fib = (n: number) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };
    const pb: InductionProblem = {
      id: 'binet', theorem: { ru: 'т', en: 't' }, v: 'n', start: 0, strong: true,
      P: `F(n) = (${phi}^n - (${psi})^n)/sqrt(5)`,
      fns: [{ name: 'F', real: fib, def: { param: 'n', body: 'F(n-1) + F(n-2)' }, seeds: 2 }],
      conclusions: [{ id: 'ok', text: { ru: 'т', en: 't' }, correct: true }],
    };
    const B = (e: string) => `(${phi}^(${e}) - (${psi})^(${e}))/sqrt(5)`;
    const r = checkInduction(pb, {
      P: pb.P, v: 'n', start: 0, base: [{ n: 0, lhs: 0, rhs: 0 }, { n: 1, lhs: 1, rhs: 1 }],
      assume: `F(k) = ${B('k')}`, goal: `F(k+1) = ${B('k+1')}`,
      chain: [{ expr: 'F(k+1)', by: 'algebra' }, { expr: 'F(k) + F(k-1)', by: 'def' }, { expr: `${B('k')} + ${B('k-1')}`, by: 'ih' }, { expr: B('k+1'), by: 'algebra' }],
      conclusion: 'ok',
    });
    expect(r.parts).toMatchObject({ P: { ok: true }, base: { ok: true }, assume: { ok: true }, goal: { ok: true }, chain: { ok: true } });
    expect(r.pass).toBe(true);
  });
});

describe('natural deduction (forall x: Calgary)', () => {
  it('reads formulas in Unicode and ASCII', () => {
    expect(show(parseFormula('~(P & Q) -> (~P v ~Q)'))).toBe('¬(P ∧ Q) → ¬P ∨ ¬Q');
    expect(show(parseFormula('(P -> Q) -> R'))).toBe('(P → Q) → R');
    expect(show(parseFormula('Ax(Fx -> Ey Rxy)'))).toBe('∀x (Fx → ∃y Rxy)');
    expect(show(parseFormula('a = b'))).toBe('a = b');
    expect(ruleName('->E')).toBe('→E');
    expect(ruleName('~I')).toBe('¬I');
    expect(ruleName('vE')).toBe('∨E');
    expect(ruleName('AI')).toBe('∀I');
    expect(ruleName('EE')).toBe('∃E');
  });
  it('accepts two different proofs of one argument', () => {
    expect(checkFitch(D.HS_FITCH, D.HS_REFERENCE).pass).toBe(true);
    const alt = checkFitch(D.HS_FITCH, D.HS_ALTERNATIVE);
    expect(alt.lines.filter((l) => !l.ok)).toEqual([]);
    expect(alt.pass).toBe(true);
    expect(checkFitch(D.ALL_FITCH, D.ALL_REFERENCE).pass).toBe(true);
  });
  it('fails a citation of a closed subproof, of a later line, and a wrong rule', () => {
    const closed = checkFitch(D.HS_FITCH, D.HS_CLOSED);
    expect(closed.lines[6].ok).toBe(false);
    expect(closed.lines[6].msg?.en).toContain('closed');
    const later = D.HS_REFERENCE.map((l, i) => (i === 3 ? { ...l, cites: '1, 5' } : l));
    expect(checkFitch(D.HS_FITCH, later).lines[3].ok).toBe(false);
    const wrongRule = D.HS_REFERENCE.map((l, i) => (i === 3 ? { ...l, rule: '∧E' } : l));
    expect(checkFitch(D.HS_FITCH, wrongRule).pass).toBe(false);
    // An unknown premise.
    expect(checkFitch(D.HS_FITCH, [{ depth: 0, formula: 'P', rule: 'PR' }]).lines[0].ok).toBe(false);
    // The proof ends inside a subproof.
    expect(checkFitch(D.HS_FITCH, D.HS_REFERENCE.slice(0, 5)).pass).toBe(false);
  });
  it('enforces the restriction on ∀I: the name must not occur in a premise or an assumption in force', () => {
    const bad: FitchLine[] = [{ depth: 0, formula: 'Fa', rule: 'PR' }, { depth: 0, formula: '∀x Fx', rule: '∀I', cites: '1' }];
    const r = checkFitch({ id: 'x', premises: ['Fa'], goal: '∀x Fx' }, bad);
    expect(r.lines[1].ok).toBe(false);
    expect(r.lines[1].msg?.en).toContain('not arbitrary');
    // Not every occurrence replaced: ∀x Rxa from Raa is not an instance of ∀I.
    const partial: FitchLine[] = [{ depth: 0, formula: '∀y Ryy', rule: 'PR' }, { depth: 0, formula: 'Raa', rule: '∀E', cites: '1' }, { depth: 0, formula: '∀x Rxa', rule: '∀I', cites: '2' }];
    expect(checkFitch({ id: 'y', premises: ['∀y Ryy'], goal: '∀x Rxa' }, partial).lines[2].ok).toBe(false);
  });
  it('checks ∃E with its restrictions, ∃I, =E, DeM, CQ, DNE and LEM', () => {
    const pb = { id: 'e', premises: ['∃x Fx', '∀x(Fx → Gx)'], goal: '∃x Gx' };
    const good: FitchLine[] = [
      { depth: 0, formula: '∃x Fx', rule: 'PR' },
      { depth: 0, formula: '∀x(Fx → Gx)', rule: 'PR' },
      { depth: 1, formula: 'Fa', rule: 'AS' },
      { depth: 1, formula: 'Fa → Ga', rule: '∀E', cites: '2' },
      { depth: 1, formula: 'Ga', rule: '→E', cites: '4, 3' },
      { depth: 1, formula: '∃x Gx', rule: '∃I', cites: '5' },
      { depth: 0, formula: '∃x Gx', rule: '∃E', cites: '1, 3–6' },
    ];
    expect(checkFitch(pb, good).pass).toBe(true);
    // Concluding Ga (the name of the instance) out of ∃E breaks the restriction.
    const bad = [...good.slice(0, 5), { depth: 0, formula: 'Ga', rule: '∃E', cites: '1, 3–5' }];
    expect(checkFitch({ ...pb, goal: 'Ga' }, bad).lines[5].ok).toBe(false);
    const eqPb = { id: 'q', premises: ['a = b', 'Fa'], goal: 'Fb' };
    expect(checkFitch(eqPb, [{ depth: 0, formula: 'a = b', rule: 'PR' }, { depth: 0, formula: 'Fa', rule: 'PR' }, { depth: 0, formula: 'Fb', rule: '=E', cites: '1, 2' }]).pass).toBe(true);
    const dem = { id: 'd', premises: ['¬(P ∨ Q)'], goal: '¬P ∧ ¬Q' };
    expect(checkFitch(dem, [{ depth: 0, formula: '¬(P ∨ Q)', rule: 'PR' }, { depth: 0, formula: '¬P ∧ ¬Q', rule: 'DeM', cites: '1' }]).pass).toBe(true);
    const cq = { id: 'c', premises: ['¬∃x Fx'], goal: '∀x ¬Fx' };
    expect(checkFitch(cq, [{ depth: 0, formula: '¬∃x Fx', rule: 'PR' }, { depth: 0, formula: '∀x ¬Fx', rule: 'CQ', cites: '1' }]).pass).toBe(true);
    const lem = { id: 'l', premises: ['P → Q', '¬P → Q'], goal: 'Q' };
    expect(checkFitch(lem, [
      { depth: 0, formula: 'P → Q', rule: 'PR' }, { depth: 0, formula: '¬P → Q', rule: 'PR' },
      { depth: 1, formula: 'P', rule: 'AS' }, { depth: 1, formula: 'Q', rule: '→E', cites: '1, 3' },
      { depth: 1, formula: '¬P', rule: 'AS' }, { depth: 1, formula: 'Q', rule: '→E', cites: '2, 5' },
      { depth: 0, formula: 'Q', rule: 'LEM', cites: '3–4, 5–6' },
    ]).pass).toBe(true);
    // The rules a problem allows: DNE is a derived rule and can be switched off.
    const dne = { id: 'n', premises: ['¬¬P'], goal: 'P', rules: ['R', '¬I', '¬E', 'IP'] };
    expect(checkFitch(dne, [{ depth: 0, formula: '¬¬P', rule: 'PR' }, { depth: 0, formula: 'P', rule: 'DNE', cites: '1' }]).pass).toBe(false);
  });
});

describe('find the error', () => {
  it('passes the right step with the right reason, chosen or written', () => {
    expect(checkFindError(D.HORSES, D.HORSES_RIGHT).pass).toBe(true);
    expect(checkFindError(D.HORSES, D.HORSES_TEXT).pass).toBe(true);
    expect(checkFindError(D.HORSES, { step: 4, text: 'при k = 1 группы не пересекаются' }).pass).toBe(true);
    const wrong = checkFindError(D.HORSES, D.HORSES_WRONG_STEP);
    expect(wrong.pass).toBe(false);
    expect(wrong.stepOk).toBe(false);
    expect(checkFindError(D.HORSES, { step: 4, reason: 'ih' })).toMatchObject({ pass: false, stepOk: true, reasonOk: false });
    expect(matchesKey('the horses are brown', D.HORSES.keys!.en)).toBe(false);
  });
});

describe('algebra', () => {
  it('decides equivalence by evaluation, including the cases a CAS gets wrong', () => {
    const s = sampler({ x: 'real' });
    expect(equivalent(parseExpr('sin(2x)'), parseExpr('2 sin(x) cos(x)'), s)).toBe(true);
    // ln(x²) = 2 ln(x) fails for negative x, where only the left side is defined; with |x| it holds.
    expect(equivalent(parseExpr('ln(x^2)'), parseExpr('2 ln(x)'), s)).toBe(false);
    expect(equivalent(parseExpr('ln(x^2)'), parseExpr('2 ln(abs(x))'), s)).toBe(true);
    expect(equivalent(parseExpr('(x+1)^2'), parseExpr('x^2 + 1'), s)).toBe(false);
    expect(equivalent(parseExpr('sum(i, 1, n, i)'), parseExpr('n(n+1)/2'), sampler({ n: { int: 1 } }))).toBe(true);
  });
});

describe('the proofsteps widget', () => {
  afterEach(() => { document.body.innerHTML = ''; setLang('ru'); });
  it('builds a proof from blocks with the buttons, checks it and reports facts', () => {
    setLang('en');
    const host = document.createElement('div');
    document.body.append(host);
    const reports: Record<string, { proofsteps: { pass: boolean; passed: string[]; score: number } }>[] = [];
    const complete = vi.fn();
    mountProofsteps(host, { id: 'b', mode: 'blocks', problem: D.ODD_BLOCKS }, { level: 'beginner', complete, record: () => {}, openDoc: () => {}, reportFacts: (x) => reports.push(x as never) });
    const add = (id: string) => (host.querySelector(`.ps-pool [data-block="${id}"] [data-ps="add"]`) as HTMLButtonElement).click();
    for (const id of ['a', 'b', 'd']) add(id);
    (host.querySelector('[data-ps="check"]') as HTMLButtonElement).click();
    expect(host.querySelector('.ps-fail')).not.toBeNull();
    expect(host.querySelector('.ps-proof .bad')!.getAttribute('data-block')).toBe('d');
    expect(reports[reports.length - 1].b.proofsteps.pass).toBe(false);
    // Remove d, add the rest in a valid order.
    (host.querySelector('.ps-proof [data-block="d"] [data-ps="remove"]') as HTMLButtonElement).click();
    for (const id of ['c', 'e2', 'g']) add(id);
    // c went after b: move nothing; e2 rests on b and c.
    (host.querySelector('[data-ps="check"]') as HTMLButtonElement).click();
    expect(host.querySelector('.ps-ok')).not.toBeNull();
    const last = reports[reports.length - 1].b.proofsteps;
    expect(last).toMatchObject({ pass: true, score: 1, passed: ['odd-sum'] });
    expect(complete).toHaveBeenCalled();
    expect(host.querySelector('.ps-live')!.textContent).toContain('added');
  });

  it('every mode mounts, and a wrong answer does not complete the section', () => {
    setLang('ru');
    for (const s of proofDemo.lessons![0].sections) {
      if (s.kind !== 'widget') continue;
      const host = document.createElement('div');
      document.body.append(host);
      const complete = vi.fn();
      mountProofsteps(host, s.props, { level: 'beginner', complete, record: () => {}, openDoc: () => {} });
      (host.querySelector('[data-ps="check"]') as HTMLButtonElement).click();
      expect(complete, s.id).not.toHaveBeenCalled();
      expect(host.querySelector('.ps-fail'), s.id).not.toBeNull();
    }
  });
});

const both = (b: unknown) => !!b && typeof b === 'object' && !!(b as { ru?: string }).ru && !!(b as { en?: string }).en;

describe('proofsteps-demo block', () => {
  it('is hidden, has one lesson with a how-to, and every text is in both languages', () => {
    expect(proofDemo.blocks?.[0].hidden).toBe(true);
    const lesson = proofDemo.lessons![0];
    expect(lesson.sections.some((s) => s.kind === 'text' && s.role === 'howto')).toBe(true);
    for (const s of lesson.sections) {
      if (s.kind === 'text') expect(both(s.body), s.id).toBe(true);
      if (s.kind === 'widget') expect(s.widget).toBe('proofsteps');
    }
    const modes = new Set(lesson.sections.filter((s) => s.kind === 'widget').map((s) => (s as { props: { mode: string } }).props.mode));
    expect([...modes].sort()).toEqual(['blocks', 'finderror', 'fitch', 'induction', 'steps']);
  });
});
