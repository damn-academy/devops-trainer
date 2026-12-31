// The induction template, after the five parts of Stanford CS103's "Guide to
// Induction": (1) define the predicate P(n); (2) say that the proof is by
// induction on n and from which value; (3) prove the base case; (4) prove the
// inductive step: assume P(k) and prove P(k + 1); (5) conclude that P(n)
// holds for every n from the start on.
//
// Each part is checked mechanically: P(n) is compared with the theorem at
// integers; the base case values are computed; the hypothesis must be P at
// n = k and the goal P at n = k + 1 (not the other way round, the error the
// guide warns about); the inductive step is a chain of equalities from the
// left side of P(k + 1) to its right side, each link justified by algebra,
// the definition or the hypothesis (equation.ts), and the chain must use the
// hypothesis. For strong induction with a recursion of depth 2 (Fibonacci),
// the hypothesis covers P(k) and P(k − 1) and there are two base cases.

import { bi, type Bi } from '../../core/i18n';
import { parseExpr, type Expr } from './algebra';
import { parseEquation, realValue, sameOnIntegers, stepHolds, type FnDef, type Rewrite } from './equation';
import { close } from './algebra';

export interface InductionProblem {
  id: string;
  theorem: Bi;
  /** The variable of the theorem and the first value it holds for. */
  v: string;
  start: number;
  /** The theorem as an equation in v: «S(n) = n(n+1)/2». */
  P: string;
  fns: FnDef[];
  /** Strong induction: the hypothesis covers P(k) and P(k − 1) and there are two base cases. */
  strong?: boolean;
  /** Ways to close the proof; one is right. */
  conclusions: { id: string; text: Bi; correct?: boolean; why?: Bi }[];
}

export interface InductionAnswer {
  /** Part 1: P(n) as an equation in the variable. */
  P: string;
  /** Part 2: the variable and the first value. */
  v: string;
  start: number;
  /** Part 3: the values of both sides at each base value. */
  base: { n: number; lhs: number; rhs: number }[];
  /** Part 4: the hypothesis P(k), the goal P(k + 1), and the chain from the goal's left side to its right side. */
  assume: string;
  goal: string;
  chain: { expr: string; by: 'algebra' | 'def' | 'ih' }[];
  /** Part 5. */
  conclusion: string;
}

export type InductionPart = 'P' | 'start' | 'base' | 'assume' | 'goal' | 'chain' | 'conclusion';

export interface InductionReport {
  pass: boolean;
  parts: Record<InductionPart, { ok: boolean; msg?: Bi }>;
  /** Links of the chain, when the chain was checked. */
  links: { ok: boolean; msg?: Bi }[];
}

const M = {
  P: bi('P(n) должно быть утверждением о числе n, равносильным теореме: запишите его равенством.', 'P(n) must be a statement about the number n equivalent to the theorem: write it as an equation.'),
  Pwrong: bi('Это P(n) расходится с теоремой при некоторых n.', 'This P(n) disagrees with the theorem for some n.'),
  v: (v: string) => bi(`Индукция идёт по переменной теоремы ${v}.`, `The induction is on the variable of the theorem, ${v}.`),
  start: (s: number) => bi(`Теорема утверждается начиная с ${s}: с этого значения индукция и начинается.`, `The theorem is claimed from ${s} on: the induction starts at that value.`),
  baseCount: (n: number) => bi(`Нужно проверить ${n === 1 ? 'одно базовое значение' : 'два базовых значения'}.`, `${n === 1 ? 'One base value needs' : 'Two base values need'} checking.`),
  baseVal: (n: number) => bi(`При n = ${n} стороны равенства вычислены неверно.`, `At n = ${n} the sides of the equation are computed wrongly.`),
  assume: bi('Предположение индукции — это P(k), то есть P при n = k, и ничего больше.', 'The induction hypothesis is P(k), that is P at n = k, and nothing more.'),
  backwards: bi('Это P(k + 1): вы предположили то, что нужно доказать. Предполагается P(k), а доказывается P(k + 1).', 'This is P(k + 1): you assumed what must be proved. You assume P(k) and prove P(k + 1).'),
  goal: bi('Цель шага — P(k + 1), то есть P при n = k + 1.', 'The goal of the step is P(k + 1), that is P at n = k + 1.'),
  first: bi('Цепочка начинается с левой части P(k + 1).', 'The chain starts with the left side of P(k + 1).'),
  last: bi('Цепочка должна прийти к правой части P(k + 1).', 'The chain must arrive at the right side of P(k + 1).'),
  link: (by: Bi) => bi(`Это равенство не следует из предыдущего выражения ${by.ru}.`, `This equality does not follow from the previous expression ${by.en}.`),
  noIh: bi('Шаг индукции обязан опираться на предположение индукции, а в цепочке нет ни одного перехода «по предположению индукции».', 'The inductive step must use the induction hypothesis, and no link of the chain is justified by it.'),
  syntax: bi('Выражение не удалось прочитать.', 'The expression cannot be read.'),
  concl: bi('Это заключение не следует из доказанного.', 'This conclusion does not follow from what was proved.'),
};
const BY = { algebra: bi('алгебраически', 'by algebra'), def: bi('по определению', 'by the definition'), ih: bi('по предположению индукции', 'by the induction hypothesis') };

/** P with the variable replaced by an expression (k, k + 1). */
function subst(e: Expr, v: string, by: Expr): Expr {
  switch (e.k) {
    case 'var': return e.name === v ? by : e;
    case 'num': return e;
    case 'neg': return { k: 'neg', a: subst(e.a, v, by) };
    case 'bin': return { ...e, a: subst(e.a, v, by), b: subst(e.b, v, by) };
    case 'call': return e.name === 'sum' && e.args[0]?.k === 'var' && e.args[0].name === v ? e : { ...e, args: e.args.map((a) => subst(a, v, by)) };
  }
}

export function checkInduction(pb: InductionProblem, a: InductionAnswer): InductionReport {
  const fns = pb.fns;
  const names = fns.map((f) => f.name);
  const theorem = parseEquation(pb.P, fns)!;
  const parts = {} as InductionReport['parts'];
  const ok = { ok: true };
  // 1. P(n): the same two sides as the theorem (either way round), compared at integers.
  const P = parseEquation(a.P, fns);
  const sides = (x: { lhs: Expr; rhs: Expr }, y: { lhs: Expr; rhs: Expr }, v: string) =>
    (sameOnIntegers(x.lhs, y.lhs, v, pb.start, fns) && sameOnIntegers(x.rhs, y.rhs, v, pb.start, fns)) ||
    (sameOnIntegers(x.lhs, y.rhs, v, pb.start, fns) && sameOnIntegers(x.rhs, y.lhs, v, pb.start, fns));
  parts.P = !P ? { ok: false, msg: M.P } : sides(P, theorem, pb.v) ? ok : { ok: false, msg: M.Pwrong };
  // 2. The variable and the start.
  parts.start = a.v !== pb.v ? { ok: false, msg: M.v(pb.v) } : a.start !== pb.start ? { ok: false, msg: M.start(pb.start) } : ok;
  // 3. Base cases.
  const nBase = pb.strong ? 2 : 1;
  const want = Array.from({ length: nBase }, (_, i) => pb.start + i);
  if (a.base.length !== nBase || !want.every((n) => a.base.some((b) => b.n === n))) parts.base = { ok: false, msg: M.baseCount(nBase) };
  else {
    const bad = want.find((n) => {
      const b = a.base.find((x) => x.n === n)!;
      const l = realValue(theorem.lhs, { [pb.v]: n }, fns), r = realValue(theorem.rhs, { [pb.v]: n }, fns);
      return !(close(b.lhs, l) && close(b.rhs, r) && close(l, r));
    });
    parts.base = bad === undefined ? ok : { ok: false, msg: M.baseVal(bad) };
  }
  // 4. Hypothesis and goal: P at k and at k + 1, checked on integers through a shifted variable.
  const k: Expr = { k: 'var', name: 'k' };
  const k1: Expr = { k: 'bin', op: '+', a: k, b: { k: 'num', v: 1 } };
  const Pk = { lhs: subst(theorem.lhs, pb.v, k), rhs: subst(theorem.rhs, pb.v, k) };
  const Pk1 = { lhs: subst(theorem.lhs, pb.v, k1), rhs: subst(theorem.rhs, pb.v, k1) };
  const same = (x: { lhs: Expr; rhs: Expr } | null, y: { lhs: Expr; rhs: Expr }) => !!x && sides(x, y, 'k');
  const H = parseEquation(a.assume, fns);
  parts.assume = same(H, Pk) ? ok : same(H, Pk1) ? { ok: false, msg: M.backwards } : { ok: false, msg: M.assume };
  const G = parseEquation(a.goal, fns);
  parts.goal = same(G, Pk1) ? ok : { ok: false, msg: M.goal };
  // The chain from the left side of P(k + 1) to its right side.
  const links: { ok: boolean; msg?: Bi }[] = [];
  let chainOk = true;
  let chainMsg: Bi | undefined;
  const exprs: (Expr | null)[] = a.chain.map((c) => { try { return parseExpr(c.expr, names); } catch { return null; } });
  const domain = { k: { int: pb.start } } as const;
  const rewrites: Rewrite[] = [{ lhs: Pk.lhs, rhs: Pk.rhs }];
  if (pb.strong) {
    const km1: Expr = { k: 'bin', op: '-', a: k, b: { k: 'num', v: 1 } };
    rewrites.push({ lhs: subst(theorem.lhs, pb.v, km1), rhs: subst(theorem.rhs, pb.v, km1) });
  }
  const fnNames = names;
  const isCall = (e: Expr) => e.k === 'call' && fnNames.includes(e.name);
  for (let i = 0; i < a.chain.length; i++) {
    const e = exprs[i];
    if (!e) { links.push({ ok: false, msg: M.syntax }); chainOk = false; continue; }
    if (i === 0) {
      const okFirst = stepHolds(e, Pk1.lhs, { fns, domain });
      links.push(okFirst ? ok : { ok: false, msg: M.first });
      if (!okFirst) chainOk = false;
      continue;
    }
    const prev = exprs[i - 1];
    if (!prev) { links.push({ ok: false, msg: M.syntax }); chainOk = false; continue; }
    const by = a.chain[i].by;
    const holds = stepHolds(prev, e, {
      fns, domain,
      useDefs: by === 'def' ? fnNames : [],
      rewrites: by === 'ih' ? rewrites.filter((r) => isCall(r.lhs)) : [],
    });
    links.push(holds ? ok : { ok: false, msg: M.link(BY[by]) });
    if (!holds) chainOk = false;
  }
  if (chainOk) {
    const last = exprs[exprs.length - 1];
    if (!a.chain.length || !last || !stepHolds(last, Pk1.rhs, { fns, domain })) { chainOk = false; chainMsg = M.last; }
    else if (!a.chain.some((c) => c.by === 'ih')) { chainOk = false; chainMsg = M.noIh; }
  }
  parts.chain = chainOk ? ok : { ok: false, msg: chainMsg };
  // 5. Conclusion.
  const c = pb.conclusions.find((x) => x.id === a.conclusion);
  parts.conclusion = c?.correct ? ok : { ok: false, msg: c?.why ?? M.concl };
  const pass = Object.values(parts).every((p) => p.ok);
  return { pass, parts, links };
}
