// Steps with justifications, in the structured style of Leslie Lamport ("How
// to Write a Proof", 1993; "How to Write a 21st Century Proof", 2012): the
// proof is a numbered list of steps ⟨1⟩1, ⟨1⟩2, …, each with the reason it
// holds, and a reason names exactly what it uses: a definition, an
// assumption, the induction hypothesis, earlier steps by number, a lemma, an
// algebraic transformation or a rule of inference. The last step is the
// theorem (Lamport's Q.E.D.).
//
// A step is either a statement from the problem's palette, which lists the
// justifications it accepts, or a formula the learner writes; a written
// equation is checked mechanically (equation.ts), so a different correct
// route passes too.

import { bi, type Bi } from '../../core/i18n';
import { parseEquation, stepHolds, type Domain, type FnDef, type Rewrite } from './equation';

export type JustKind = 'def' | 'assume' | 'ih' | 'step' | 'lemma' | 'rule' | 'algebra';

export interface Justification {
  by: JustKind;
  /** The definition, lemma or rule this justification names. */
  ref?: string;
  /** Palette statements that must be among the cited steps. */
  steps?: string[];
}

export interface Statement {
  id: string;
  text: Bi | string;
  /** An equation «L = R» this statement says, for the mechanical check of algebraic steps. */
  eq?: string;
  /** The justifications the statement accepts. */
  accept?: Justification[];
  /** The statement is wrong or does not belong here: shown with the reason when chosen. */
  wrong?: Bi;
}

export interface StepsProblem {
  id: string;
  theorem: Bi;
  statements: Statement[];
  /** The statement the proof must end with. */
  goal: string;
  /** Statements that may be introduced as assumptions. */
  assumptions?: string[];
  /** The statement that is the induction hypothesis (introduced as an assumption, then cited as 'ih'). */
  ih?: string;
  defs?: { id: string; text: Bi | string; fn?: string }[];
  lemmas?: { id: string; text: Bi | string; eq?: string }[];
  rules?: { id: string; text: Bi | string }[];
  /** Functions the equations use (S, F) and the domains of their variables. */
  fns?: FnDef[];
  domain?: Domain;
}

export interface StepAnswer {
  /** A palette statement, or … */
  stmt?: string;
  /** … a written equation «L = R». */
  eq?: string;
  by: JustKind;
  ref?: string;
  /** Step numbers cited (1-based). */
  cites?: number[];
}

export interface StepsReport {
  pass: boolean;
  steps: { ok: boolean; msg?: Bi }[];
  why?: Bi;
}

const M = {
  noStmt: bi('Выберите утверждение шага или впишите равенство.', 'Choose the statement of the step or write an equation.'),
  later: (k: number) => bi(`Шаг может ссылаться только на шаги выше, а шаг ${k} ещё не доказан.`, `A step can only cite steps above it, and step ${k} is not proved yet.`),
  wrongStmt: (why: string) => bi(`Это утверждение не годится: ${why}`, `This statement does not fit: ${why}`),
  notAssumption: bi('Это утверждение нельзя просто предположить: его нужно вывести из того, что уже есть.', 'This statement cannot simply be assumed: it must be derived from what is already there.'),
  noIh: bi('Предположение индукции нужно сначала ввести шагом «предположим», и только потом на него ссылаться.', 'The induction hypothesis must first be introduced as an assumption, and only then cited.'),
  missing: (list: Bi) => bi(`Обоснование не называет всё, на что опирается шаг: нужна ссылка на шаг «${list.ru}».`, `The justification does not name everything the step rests on: it needs a citation of the step “${list.en}”.`),
  badJust: bi('Этот шаг не следует из названного обоснования.', 'This step does not follow from the justification given.'),
  badEq: bi('Равенство не удалось прочитать: запишите его как «левая часть = правая часть».', 'The equation cannot be read: write it as “left side = right side”.'),
  eqFails: bi('Равенство не следует из названного обоснования: при случайных значениях переменных его стороны различаются.', 'The equation does not follow from the justification given: at random values of the variables its sides differ.'),
  notGoal: bi('Последний шаг должен быть утверждением теоремы.', 'The last step must be the statement of the theorem.'),
  empty: bi('В доказательстве пока нет шагов.', 'The proof has no steps yet.'),
};

const textOf = (x: Bi | string): Bi => (typeof x === 'string' ? { ru: x, en: x } : x);

/** Lamport's number of a step at level 1: ⟨1⟩3. */
export const stepLabel = (k: number, level = 1) => `⟨${level}⟩${k}`;

export function checkSteps(pb: StepsProblem, answers: StepAnswer[]): StepsReport {
  const stmts = new Map(pb.statements.map((s) => [s.id, s]));
  const ids: (string | null)[] = [];
  const eqs: (string | undefined)[] = [];
  const out: { ok: boolean; msg?: Bi }[] = [];
  const fns = pb.fns ?? [];
  for (let k = 0; k < answers.length; k++) {
    const a = answers[k];
    const st = a.stmt ? stmts.get(a.stmt) : undefined;
    ids.push(st ? st.id : null);
    eqs.push(st?.eq ?? a.eq);
    out.push(check(k, a, st));
  }

  function check(k: number, a: StepAnswer, st: Statement | undefined): { ok: boolean; msg?: Bi } {
    if (!st && !a.eq) return { ok: false, msg: M.noStmt };
    const cites = a.cites ?? [];
    const late = cites.find((c) => c < 1 || c > k);
    if (late !== undefined) return { ok: false, msg: M.later(late) };
    if (st?.wrong) return { ok: false, msg: { ru: M.wrongStmt(st.wrong.ru).ru, en: M.wrongStmt(st.wrong.en).en } };
    const cited = new Set(cites.map((c) => ids[c - 1]).filter((x): x is string => !!x));
    // The induction hypothesis is cited by name: it must have been introduced above.
    const ihStep = pb.ih ? ids.slice(0, k).indexOf(pb.ih) : -1;
    if (a.by === 'ih') {
      if (ihStep < 0) return { ok: false, msg: M.noIh };
      cited.add(pb.ih!);
    }
    if (a.by === 'assume') {
      if (!st || !(pb.assumptions ?? []).concat(pb.ih ? [pb.ih] : []).includes(st.id)) return { ok: false, msg: M.notAssumption };
      return { ok: true };
    }
    // A palette statement with a justification it lists.
    if (st?.accept?.length) {
      const fits = st.accept.filter((j) => j.by === a.by && (j.ref === undefined || j.ref === a.ref));
      const full = fits.find((j) => (j.steps ?? []).every((x) => cited.has(x)));
      if (full) return { ok: true };
      if (fits.length && !eqs[k]) {
        const need = (fits[0].steps ?? []).filter((x) => !cited.has(x)).map((x) => textOf(stmts.get(x)?.text ?? x));
        return { ok: false, msg: M.missing({ ru: need.map((x) => x.ru).join('», «'), en: need.map((x) => x.en).join('”, “') }) };
      }
    }
    // An equation: check it mechanically under the cited rule.
    const src = eqs[k];
    if (!src) return { ok: false, msg: M.badJust };
    const e = parseEquation(src, fns);
    if (!e) return { ok: false, msg: M.badEq };
    const rewrites: Rewrite[] = [];
    const useDefs: string[] = [];
    if (a.by === 'ih' && pb.ih) {
      const ih = parseEquation(stmts.get(pb.ih)?.eq ?? '', fns);
      if (ih) rewrites.push(ih);
    }
    if (a.by === 'def') {
      const d = pb.defs?.find((x) => x.id === a.ref);
      if (d?.fn) useDefs.push(d.fn);
    }
    if (a.by === 'lemma') {
      const l = pb.lemmas?.find((x) => x.id === a.ref);
      const le = l?.eq ? parseEquation(l.eq, fns) : null;
      if (le) rewrites.push(le);
    }
    if (a.by === 'step' || a.by === 'ih' || a.by === 'def' || a.by === 'lemma') {
      for (const c of cites) {
        const ce = eqs[c - 1] ? parseEquation(eqs[c - 1]!, fns) : null;
        if (ce && ce.lhs.k === 'call') rewrites.push(ce);
      }
    }
    if (a.by !== 'algebra' && a.by !== 'step' && a.by !== 'ih' && a.by !== 'def' && a.by !== 'lemma') return { ok: false, msg: M.badJust };
    return stepHolds(e.lhs, e.rhs, { fns, domain: pb.domain ?? {}, useDefs, rewrites }) ? { ok: true } : { ok: false, msg: M.eqFails };
  }

  if (!answers.length) return { pass: false, steps: out, why: M.empty };
  if (!out.every((s) => s.ok)) return { pass: false, steps: out };
  const last = answers.length - 1;
  const goal = stmts.get(pb.goal);
  const reached = ids[last] === pb.goal || (!!goal?.eq && !!eqs[last] && sameEquation(eqs[last]!, goal.eq, pb));
  return reached ? { pass: true, steps: out } : { pass: false, steps: out, why: M.notGoal };
}

/** Two equations say the same thing when each one holds given the other (L₁ − R₁ ≡ ±(L₂ − R₂), checked at random points). */
function sameEquation(a: string, b: string, pb: StepsProblem): boolean {
  const fns = pb.fns ?? [];
  const x = parseEquation(a, fns), y = parseEquation(b, fns);
  if (!x || !y) return false;
  const diff = (e: { lhs: import('./algebra').Expr; rhs: import('./algebra').Expr }) => ({ k: 'bin' as const, op: '-' as const, a: e.lhs, b: e.rhs });
  const zero = { k: 'num' as const, v: 0 };
  const opts = { fns, domain: pb.domain ?? {} };
  return stepHolds({ k: 'bin', op: '-', a: diff(x), b: diff(y) }, zero, opts) || stepHolds({ k: 'bin', op: '+', a: diff(x), b: diff(y) }, zero, opts);
}
