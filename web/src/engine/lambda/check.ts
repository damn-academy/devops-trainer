// Checking a definition: the learner writes NAME = term (and helpers), the
// check substitutes it into test expressions, reduces each to its normal
// form in normal order and compares it with the reference up to renaming of
// bound variables (de Bruijn indices). A reference is a term or an
// expression over the library, reduced the same way.

import { bi, pluralRu, type Bi } from '../../core/i18n';
import { expandAll, normalize, STEP_LIMIT, type Env } from './reduce';
import { LIBRARY } from './library';
import { alphaEq, parse, parseDefs, show, LambdaSyntaxError, type Term } from './term';

export interface LambdaCase {
  /** An expression that uses the learner's names: 'MULT 2 3'. */
  expr: string;
  /** The expected normal form, or an expression over the library that reduces to it: '6'. */
  expect: string;
}

export interface LambdaTask {
  id: string;
  /** Names the learner must define. */
  define: string[];
  cases: LambdaCase[];
  /** Library names the learner may use (all when undefined). The names being defined are never taken from the library. */
  allowed?: string[];
  limit?: number;
}

export interface LambdaCaseReport {
  expr: string;
  pass: boolean;
  got?: string;
  want: string;
  steps: number;
  why?: Bi;
}

export interface LambdaReport {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
  errors: { line: number; msg: Bi }[];
  cases: LambdaCaseReport[];
}

export function checkDefinitions(task: LambdaTask, source: string): LambdaReport {
  const { defs, errors } = parseDefs(source);
  const missing = task.define.filter((n) => !(n in defs));
  for (const n of missing) errors.push({ line: 0, msg: bi(`Нет определения ${n}: добавьте строку «${n} = …».`, `There is no definition of ${n}: add a line “${n} = …”.`) });
  if (errors.length) return { id: task.id, pass: false, passed: 0, total: task.cases.length, errors, cases: [] };
  const allowed = task.allowed ? task.allowed.filter((n) => !task.define.includes(n)) : undefined;
  const learner: Env = { defs, allowed: allowed ?? libraryWithout(task.define) };
  const reference: Env = { defs: {} };
  for (const n of Object.keys(defs)) {
    try {
      expandAll({ t: 'def', name: n }, learner);
    } catch {
      return { id: task.id, pass: false, passed: 0, total: task.cases.length, errors: [{ line: 0, msg: bi(`Определение ${n} ссылается само на себя. Лямбда-исчисление не знает имён: рекурсию строят комбинатором Y или Z.`, `The definition of ${n} refers to itself. The lambda calculus knows no names: recursion is built with the Y or Z combinator.`) }], cases: [] };
    }
  }
  const limit = task.limit ?? STEP_LIMIT;
  const cases = task.cases.map((cs): LambdaCaseReport => {
    const want = normalize(parse(cs.expect), reference, 'normal', limit);
    let wantTerm: Term = want.term;
    try {
      wantTerm = expandAll(want.term, reference);
    } catch {
      /* the reference is always finite */
    }
    let r;
    try {
      r = normalize(parse(cs.expr), learner, 'normal', limit);
    } catch (e) {
      return { expr: cs.expr, pass: false, want: show(wantTerm), steps: 0, why: e instanceof LambdaSyntaxError ? e.msg : bi('Терм не удалось вычислить.', 'The term could not be reduced.') };
    }
    if (r.stop !== 'normal') {
      const why = r.stop === 'loop'
        ? bi('Терм сводится сам к себе бесконечно: нормальной формы нет.', 'The term reduces to itself forever: there is no normal form.')
        : r.stop === 'size'
          ? bi('Терм разросся больше чем до 50 000 узлов, не дойдя до нормальной формы.', 'The term grew beyond 50,000 nodes before reaching a normal form.')
          : bi(`Не дошло до нормальной формы за ${limit.toLocaleString('ru-RU')} ${pluralRu(limit, ['шаг', 'шага', 'шагов'])}.`, `Did not reach a normal form within ${limit.toLocaleString('en-US')} steps.`);
      return { expr: cs.expr, pass: false, want: show(wantTerm), steps: r.steps, why };
    }
    const got = expandAll(r.term, learner);
    const ok = alphaEq(got, wantTerm);
    return { expr: cs.expr, pass: ok, got: show(got), want: show(wantTerm), steps: r.steps, ...(ok ? {} : { why: bi(`Нормальная форма ${show(got)}, а должна быть ${show(wantTerm)}.`, `The normal form is ${show(got)}, but it must be ${show(wantTerm)}.`) }) };
  });
  const passed = cases.filter((c) => c.pass).length;
  return { id: task.id, pass: passed === cases.length, passed, total: cases.length, errors: [], cases };
}

function libraryWithout(names: string[]): string[] {
  return Object.keys(LIBRARY).filter((n) => !names.includes(n));
}
