// The checker: one function decides whether an answer satisfies a MathSpec,
// for every answer type of the engine. A lesson widget, a quiz item of kind
// `math` and an exam task call the same function; only the page decides
// whether to show the explanation (an exam shows it after the attempt).
//
// Expressions are compared by value at points of the domain (equiv.ts);
// numbers by exact value or within tolerance; structures element by element;
// families of answers by their defining property (the derivative of an
// antiderivative, Av = λv for an eigenvector, edges for a topological
// order). A known mistake is recognised the same way as the reference.

import { bi, pluralRu, type Bi } from '../../core/i18n';
import { parse, ParseError, symbols, type Node } from './expr';
import { derivative, evaluate, EvalError, type Env } from './evaluate';
import { close, equivalent, samplePoints as samplePointsFor } from './equiv';
import { breaksForm } from './form';
import { equations, intervals, listElements, matrixRows, vectorList, type IntervalPart } from './literal';
import { fromNumber, isZero, matVec, rref, type Q } from './rational';
import type { AntiderivativeSpec, CounterexampleSpec, Domain, EigenvectorSpec, EquationSpec, ExprSpec, FormRules, IntervalSpec, KernelBasisSpec, MathResult, MathSpec, MatrixSpec, NumberSpec, PredicateInput, PredicateSpec, SequenceSpec, SetSpec, SystemSpec, Tolerance, TopoOrderSpec, TupleSpec } from './spec';

// ── messages ──

/** A number for a message, in the page's notation (decimal comma in Russian). */
export function fmtNum(v: number, lang: 'ru' | 'en'): string {
  if (Number.isNaN(v)) return lang === 'ru' ? 'не определён' : 'undefined';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  const s = Number.isInteger(v) && Math.abs(v) < 1e15 ? String(v) : String(Number(v.toPrecision(6)));
  const t = s.replace('-', '−');
  return lang === 'ru' ? t.replace('.', ',') : t;
}

const both = (f: (l: 'ru' | 'en') => string): Bi => bi(f('ru'), f('en'));

const M = {
  empty: bi('Ответ пуст: впишите его в поле.', 'The answer is empty: type it into the field.'),
  syntax: (detail: string, pos: number) =>
    bi(`Запись не читается: ${detail} (символ ${pos + 1}). Предпросмотр под полем показывает, как прочитана запись.`, `The answer cannot be read: ${detail} (character ${pos + 1}). The preview under the field shows how the answer was read.`),
  unknownName: (name: string) => bi(`В ответе есть имя «${name}», которого нет в задаче. Переменные этой задачи перечислены под полем.`, `The answer uses the name “${name}”, which this task does not have. The variables of this task are listed under the field.`),
  letterInNumber: (name: string) => bi(`В ответе есть буква «${name}», а здесь нужно число: цифры, дробь или корень.`, `The answer has the letter “${name}”, while a number is needed here: digits, a fraction or a root.`),
  notNumber: bi('Здесь нужно число, а в ответе есть переменная.', 'A number is needed here, but the answer contains a variable.'),
  undefinedValue: bi('Значение ответа не определено: проверьте деление на ноль и корни из отрицательных чисел.', 'The value of the answer is undefined: check for division by zero and roots of negative numbers.'),
  wrong: bi('Ответ неверен.', 'The answer is wrong.'),
  notExact: bi('Нужно точное значение, а это приближение: запишите ответ дробью или выражением с корнем.', 'An exact value is needed, and this is an approximation: write the answer as a fraction or with a root.'),
  close: bi('Ответ близок к верному, но не совпадает с ним в пределах допуска: проверьте округление.', 'The answer is close to the right one but not within the tolerance: check the rounding.'),
  point: (at: Env, yours: number, right: number) =>
    both((l) => {
      const where = Object.entries(at).map(([k, v]) => `${k} = ${fmtNum(v, l)}`).join(', ');
      if (Number.isNaN(yours)) return l === 'ru' ? `При ${where} ваш ответ не определён, а верный равен ${fmtNum(right, l)}.` : `At ${where} your answer is undefined, while the right one equals ${fmtNum(right, l)}.`;
      return l === 'ru' ? `При ${where} ваш ответ равен ${fmtNum(yours, l)}, а верный ${fmtNum(right, l)}.` : `At ${where} your answer equals ${fmtNum(yours, l)}, and the right one ${fmtNum(right, l)}.`;
    }),
  form: {
    expanded: bi('Ответ равен верному, но не раскрыт: в нём остались произведения или степени сумм, а нужно раскрыть скобки и привести подобные.', 'The answer equals the right one but is not expanded: products or powers of sums are left, and the brackets must be multiplied out.'),
    factored: bi('Ответ равен верному, но не разложен на множители до конца: какой-то множитель ещё раскладывается.', 'The answer equals the right one but is not fully factored: one of the factors can still be factored.'),
    noNegativePowers: bi('Ответ равен верному, но в нём есть отрицательная степень, а задача просит записать его дробью без отрицательных степеней.', 'The answer equals the right one but has a negative power, while the task asks for a fraction without negative powers.'),
    noCalculus: bi('В ответе осталась невычисленная производная или интеграл: их нужно вычислить.', 'The answer still contains an unevaluated derivative or integral: it must be evaluated.'),
    functions: bi('Ответ равен верному, но использует функцию, которую задача не разрешает.', 'The answer equals the right one but uses a function the task does not allow.'),
    exactNumbers: bi('Ответ равен верному, но записан десятичными дробями, а задача просит точную запись.', 'The answer equals the right one but uses decimals, while the task asks for an exact form.'),
  } satisfies Record<keyof FormRules, Bi>,
  count: (yours: number, right: number) => bi(`В ответе ${yours} ${pluralRu(yours, ['элемент', 'элемента', 'элементов'])}, а нужно ${right}.`, `The answer has ${yours} element${yours === 1 ? '' : 's'}, and ${right} ${right === 1 ? 'is' : 'are'} needed.`),
  setMissing: bi('Множество не совпадает с верным: какого-то элемента не хватает или есть лишний.', 'The set differs from the right one: an element is missing or extra.'),
  tupleAt: (i: number) => bi(`Компонента номер ${i + 1} неверна.`, `Component number ${i + 1} is wrong.`),
  matrixShape: (r: number, c: number, R: number, C: number) => bi(`Размер матрицы ${r} × ${c}, а нужен ${R} × ${C}.`, `The matrix is ${r} × ${c}, and ${R} × ${C} is needed.`),
  matrixAt: (i: number, j: number) => bi(`Элемент в строке ${i + 1}, столбце ${j + 1} неверен.`, `The entry in row ${i + 1}, column ${j + 1} is wrong.`),
  intervalSyntax: bi('Промежуток записывается скобками: квадратная скобка включает конец, круглая не включает, например [1; 3) или (−∞; 2] ∪ (5; +∞).', 'An interval is written with brackets: a square bracket includes the end, a round one does not, for example [1, 3) or (−∞, 2] ∪ (5, +∞).'),
  intervalWrong: bi('Промежутки не совпадают с верными: проверьте концы и то, входят ли они.', 'The intervals differ from the right ones: check the ends and whether they are included.'),
  sequenceAt: (i: number) => bi(`Член номер ${i + 1} неверен.`, `Term number ${i + 1} is wrong.`),
  notLinear: bi('Одно из уравнений не линейно: эта задача сравнивает системы линейных уравнений.', 'One of the equations is not linear: this task compares systems of linear equations.'),
  systemWrong: bi('Множество решений вашей системы отличается от множества решений исходной.', 'The set of solutions of your system differs from that of the original one.'),
  noRelation: bi('Нужно уравнение или неравенство: в ответе нет знака =, < или >.', 'An equation or inequality is needed: the answer has no =, < or > sign.'),
  relationWrong: bi('Это соотношение задаёт другое множество точек, чем верное.', 'This relation describes a different set of points than the right one.'),
  derivativeWrong: bi('Производная вашего ответа не равна подынтегральной функции.', 'The derivative of your answer is not equal to the integrand.'),
  derivativePoint: (at: Env, yours: number, right: number) =>
    both((l) => {
      const where = Object.entries(at).map(([k, v]) => `${k} = ${fmtNum(v, l)}`).join(', ');
      return l === 'ru' ? `При ${where} производная вашего ответа равна ${fmtNum(yours, l)}, а подынтегральная функция равна ${fmtNum(right, l)}.` : `At ${where} the derivative of your answer equals ${fmtNum(yours, l)}, while the integrand equals ${fmtNum(right, l)}.`;
    }),
  needConstant: bi('Первообразная найдена, но не дописана постоянная интегрирования + C.', 'The antiderivative is right, but the constant of integration + C is missing.'),
  vectorLength: (n: number) => bi(`У каждого вектора должно быть ${n} ${pluralRu(n, ['компонента', 'компоненты', 'компонент'])}.`, `Each vector must have ${n} components.`),
  notRational: bi('Компоненты векторов должны быть рациональными числами (целыми или дробями).', 'Vector components must be rational numbers (integers or fractions).'),
  notInKernel: (i: number) => bi(`Вектор номер ${i + 1} не лежит в ядре: матрица, умноженная на него, не даёт нулевой вектор.`, `Vector number ${i + 1} is not in the kernel: the matrix times it is not the zero vector.`),
  dependent: bi('Векторы линейно зависимы, а базис состоит из независимых векторов.', 'The vectors are linearly dependent, while a basis consists of independent vectors.'),
  kernelDim: (n: number, d: number) => bi(`В ответе ${n} ${pluralRu(n, ['вектор', 'вектора', 'векторов'])}, а размерность ядра равна ${d}.`, `There are ${n} vectors, and the dimension of the kernel is ${d}.`),
  zeroVector: bi('Нулевой вектор не бывает собственным.', 'The zero vector is never an eigenvector.'),
  notEigen: bi('Матрица, умноженная на этот вектор, даёт вектор другого направления, поэтому он не собственный.', 'The matrix times this vector points in another direction, so it is not an eigenvector.'),
  otherEigenvalue: (lam: number) => both((l) => (l === 'ru' ? `Это собственный вектор, но для собственного значения ${fmtNum(lam, l)}, а не для заданного.` : `This is an eigenvector, but for the eigenvalue ${fmtNum(lam, l)}, not the given one.`)),
  topoUnknown: (x: string) => bi(`Вершины «${x}» нет в графе.`, `The graph has no node “${x}”.`),
  topoCount: bi('Каждая вершина графа должна встретиться в порядке ровно один раз.', 'Every node of the graph must appear in the order exactly once.'),
  topoEdge: (a: string, b: string) => bi(`Ребро ${a} → ${b} идёт назад: ${b} стоит раньше ${a}.`, `The edge ${a} → ${b} goes backwards: ${b} comes before ${a}.`),
  ceValues: (vars: string[]) => bi(`Укажите значения: ${vars.join(', ')}, например «${vars.map((v) => `${v} = 1`).join(', ')}».`, `Give the values of ${vars.join(', ')}, for example “${vars.map((v) => `${v} = 1`).join(', ')}”.`),
  ceInt: bi('Значения должны быть целыми.', 'The values must be integers.'),
  ceWhere: (c: string) => bi(`Значения не удовлетворяют условию ${c}.`, `The values do not satisfy the condition ${c}.`),
  ceHolds: bi('При этих значениях утверждение верно, поэтому это не контрпример.', 'The claim holds for these values, so this is not a counterexample.'),
};

// ── reading ──

/** The short reason a parse failed, for the preview line «Запись пока не читается: …»; `noVars` when the answer is a number. */
export function parseErrorWhy(e: ParseError, noVars = false): Bi {
  if (e.code === 'unknown-name') return noVars ? M.letterInNumber(e.detail) : M.unknownName(e.detail);
  const d = parseDetail(e);
  return bi(`${d[0]} (символ ${e.pos + 1}).`, `${d[1]} (character ${e.pos + 1}).`);
}

function parseDetail(e: ParseError): [string, string] {
  return ({
    end: ['запись оборвалась', 'the answer ends too early'],
    paren: ['не хватает закрывающей скобки или стоит лишняя', 'a closing bracket is missing or extra'],
    arity: [`у функции ${e.detail} не тот набор аргументов`, `the function ${e.detail} has the wrong arguments`],
    unexpected: [`неожиданный знак «${e.detail}»`, `unexpected “${e.detail}”`],
    'unknown-name': ['', ''],
    empty: ['', ''],
  } as Record<ParseError['code'], [string, string]>)[e.code];
}

function syntaxResult(e: unknown, noVars = false): MathResult {
  if (e instanceof ParseError) {
    if (e.code === 'unknown-name') return { pass: false, syntax: true, why: noVars ? M.letterInNumber(e.detail) : M.unknownName(e.detail) };
    if (e.code === 'empty') return { pass: false, syntax: true, why: M.empty };
    const detail = parseDetail(e);
    return { pass: false, syntax: true, why: bi(M.syntax(detail[0], e.pos).ru, M.syntax(detail[1], e.pos).en) };
  }
  throw e;
}

/** Read an expression; on failure return the result to show. */
export function readExpr(text: string, vars?: string[], relations = false): Node | MathResult {
  if (!text.trim()) return { pass: false, syntax: true, why: M.empty };
  try {
    return parse(text, { vars, relations });
  } catch (e) {
    return syntaxResult(e, !!vars && vars.length === 0);
  }
}
const isResult = (x: unknown): x is MathResult => !!x && typeof x === 'object' && 'pass' in x;

/** The value of a constant expression ("3/4", "2,5", "25%", "∞"); NaN if undefined. */
export function readNumber(text: string, percent = false): number | MathResult {
  let t = text.trim();
  let scale = 1;
  if (percent && /%\s*$/.test(t)) {
    t = t.replace(/%\s*$/, '');
    scale = 0.01;
  }
  const n = readExpr(t, []);
  if (isResult(n)) return n;
  if (symbols(n).size) return { pass: false, why: M.notNumber };
  try {
    return evaluate(n) * scale;
  } catch (e) {
    if (e instanceof EvalError) return { pass: false, why: M.notNumber };
    throw e;
  }
}

function roundSig(v: number, sig: number): number {
  return v === 0 ? 0 : Number(v.toPrecision(sig));
}

function withinTol(yours: number, right: number, tol?: Tolerance): boolean {
  if (yours === right) return true;
  if (!Number.isFinite(yours) || !Number.isFinite(right)) return false;
  if (tol?.sig) return roundSig(yours, tol.sig) === roundSig(right, tol.sig);
  if (tol?.abs !== undefined && Math.abs(yours - right) <= tol.abs) return true;
  if (tol?.rel !== undefined && Math.abs(yours - right) <= tol.rel * Math.abs(right)) return true;
  if (tol?.abs !== undefined || tol?.rel !== undefined) return false;
  return close(yours, right);
}

// ── answer types ──

function checkNumber(spec: NumberSpec, text: string): MathResult {
  const right = readNumber(spec.value);
  if (isResult(right)) return { pass: false, taskError: `reference "${spec.value}" is not a number` };
  const accPercent = spec.percent || spec.unit === 'percent';
  // A binary answer may carry Python's prefix: 0b1101111 is the same digits as 1101111.
  if (spec.binary) text = text.trim().replace(/^0b/i, '');
  let yours = readNumber(text, accPercent);
  if (isResult(yours)) return yours;
  // With the unit "percent" a bare 25 means 25 %; "25%" also means 25 %.
  if (spec.unit === 'percent' && !/%\s*$/.test(text)) yours = yours / 100;
  const ref = spec.unit === 'percent' ? right / 100 : right;
  if (Number.isNaN(yours)) return { pass: false, why: M.undefinedValue };
  if (spec.exact) {
    if (close(yours, ref, 1e-12)) return { pass: true };
    // «An approximation» only for a decimal typed close to the value: a whole 125 next to 126 is a plain wrong answer.
    const decimal = /\d[.,]\d/.test(text);
    return { pass: false, why: decimal && Math.abs(yours - ref) < 0.01 * Math.max(1, Math.abs(ref)) ? M.notExact : M.wrong };
  }
  if (withinTol(yours, ref, spec.tol)) return { pass: true };
  return { pass: false, why: withinTol(yours, ref, { rel: 0.01 }) ? M.close : M.wrong };
}

function varsOf(d: Domain): string[] {
  return Object.keys(d);
}

async function checkExpr(spec: ExprSpec, text: string, seed: string): Promise<MathResult> {
  const vars = varsOf(spec.vars);
  const ref = readExpr(spec.value, vars);
  if (isResult(ref)) return { pass: false, taskError: `reference "${spec.value}" does not parse` };
  const ans = readExpr(text, vars);
  if (isResult(ans)) return ans;
  const r = equivalent(ans, ref, vars, spec.vars, seed);
  if ('error' in r) return { pass: false, taskError: r.error };
  if (!r.equal) return { pass: false, why: M.point(r.point.at, r.point.yours, r.point.right), point: r.point };
  if (spec.form) {
    const broken = await breaksForm(ans, spec.form);
    if (broken) return { pass: false, form: broken, why: M.form[broken] };
  }
  return { pass: true };
}

function relationOf(text: string, vars: string[]): Node | MathResult {
  const n = readExpr(text, vars, true);
  if (isResult(n)) return n;
  if (n.t !== 'rel') return { pass: false, why: M.noRelation };
  return n;
}

function checkEquation(spec: EquationSpec, text: string, seed: string): MathResult {
  const vars = varsOf(spec.vars);
  const ref = relationOf(spec.value, vars);
  if (isResult(ref)) return { pass: false, taskError: `reference "${spec.value}" is not a relation` };
  const ans = relationOf(text, vars);
  if (isResult(ans)) return ans;
  if (ref.t !== 'rel' || ans.t !== 'rel') return { pass: false, why: M.noRelation };
  const diff = (n: Extract<Node, { t: 'rel' }>): Node => ({ t: 'bin', op: '-', a: n.a, b: n.b });
  if (ref.op === '=' || ref.op === '!=') {
    if (ans.op !== ref.op) return { pass: false, why: M.relationWrong };
    // Same zero set: the two differences are proportional with a constant nonzero factor.
    const fr = diff(ref);
    const fa = diff(ans);
    let ratio: number | null = null;
    for (const env of samplePointsFor(vars, spec.vars, seed)) {
      const a = safeEval(fa, env);
      const b = safeEval(fr, env);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      if (Math.abs(b) < 1e-12) { if (Math.abs(a) > 1e-9) return { pass: false, why: M.relationWrong }; continue; }
      const k = a / b;
      if (ratio === null) ratio = k;
      if (Math.abs(ratio) < 1e-12 || !close(k, ratio, 1e-7)) return { pass: false, why: M.relationWrong };
    }
    return ratio === null ? { pass: false, taskError: 'no valid points' } : { pass: true };
  }
  // Inequalities: the same truth value at every point.
  for (const env of samplePointsFor(vars, spec.vars, seed)) {
    const a = safeEval(ans, env);
    const b = safeEval(ref, env);
    if (Number.isNaN(b)) continue;
    if (a !== b) return { pass: false, why: M.relationWrong };
  }
  return { pass: true };
}

function safeEval(n: Node, env: Env): number {
  try {
    return evaluate(n, env);
  } catch {
    return NaN;
  }
}

/** Value of one element: a number, or, with variables, an expression compared by equivalence. */
type Elem = { n: number } | { e: Node };
function readElem(text: string, vars: Domain | undefined): Elem | MathResult {
  if (!vars || !Object.keys(vars).length) {
    const v = readNumber(text);
    return isResult(v) ? v : { n: v };
  }
  const e = readExpr(text, Object.keys(vars));
  return isResult(e) ? e : { e };
}
function sameElem(a: Elem, b: Elem, vars: Domain | undefined, tol: Tolerance | undefined, seed: string): boolean {
  if ('n' in a && 'n' in b) return withinTol(a.n, b.n, tol);
  if ('e' in a && 'e' in b && vars) {
    const r = equivalent(a.e, b.e, Object.keys(vars), vars, seed);
    return 'equal' in r && r.equal;
  }
  return false;
}
function readElems(texts: string[], vars: Domain | undefined): Elem[] | MathResult {
  const out: Elem[] = [];
  for (const t of texts) {
    const e = readElem(t, vars);
    if (isResult(e)) return e;
    out.push(e);
  }
  return out;
}

function checkSet(spec: SetSpec, text: string, seed: string): MathResult {
  const ref = readElems(spec.value, spec.vars);
  if (isResult(ref)) return { pass: false, taskError: 'reference set does not parse' };
  const ans = readElems(answerElements(text), spec.vars);
  if (isResult(ans)) return ans;
  const has = (xs: Elem[], y: Elem) => xs.some((x) => sameElem(x, y, spec.vars, spec.tol, seed));
  // Repeats do not matter in a set.
  if (ans.every((a) => has(ref, a)) && ref.every((r) => has(ans, r))) return { pass: true };
  return { pass: false, why: M.setMissing };
}

/**
 * The elements of a list answer. Besides commas and semicolons, numbers may be
 * separated by spaces (0 1 0 0), and a column of single digits may be typed as
 * one string (0100) when the reference is a list of single digits.
 */
export function answerElements(text: string, ref?: string[]): string[] {
  const xs = listElements(text);
  if (xs.length !== 1) return xs;
  const num = String.raw`[-−]?\d+(?:[.,/]\d+)?`;
  const one = xs[0].trim();
  if (new RegExp(`^${num}(?:\\s+${num})+$`).test(one)) return one.split(/\s+/);
  if (ref && ref.length > 1 && one.length > 1 && /^\d+$/.test(one) && ref.every((r) => /^\d$/.test(r.trim()))) return [...one];
  return xs;
}

function checkTuple(spec: TupleSpec | SequenceSpec, text: string, seed: string): MathResult {
  const vars = 'vars' in spec ? spec.vars : undefined;
  const ref = readElems(spec.value, vars);
  if (isResult(ref)) return { pass: false, taskError: 'reference does not parse' };
  const ans = readElems(answerElements(text, spec.value), vars);
  if (isResult(ans)) return ans;
  if (ans.length !== ref.length) return { pass: false, why: M.count(ans.length, ref.length) };
  for (let i = 0; i < ref.length; i++) if (!sameElem(ans[i], ref[i], vars, spec.tol, seed)) return { pass: false, why: spec.type === 'sequence' ? M.sequenceAt(i) : M.tupleAt(i) };
  return { pass: true };
}

function checkMatrix(spec: MatrixSpec, text: string, seed: string): MathResult {
  const rows = matrixRows(text);
  const R = spec.value.length;
  const C = spec.value[0]?.length ?? 0;
  const r = rows.length;
  const c = rows[0]?.length ?? 0;
  if (r !== R || rows.some((x) => x.length !== C)) return { pass: false, why: M.matrixShape(r, c, R, C) };
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      const a = readElem(rows[i][j], spec.vars);
      if (isResult(a)) return a;
      const b = readElem(spec.value[i][j], spec.vars);
      if (isResult(b)) return { pass: false, taskError: 'reference matrix does not parse' };
      if (!sameElem(a, b, spec.vars, spec.tol, seed)) return { pass: false, why: M.matrixAt(i, j) };
    }
  }
  return { pass: true };
}

interface Iv { lo: number; hi: number; lc: boolean; hc: boolean }
function numericIntervals(parts: IntervalPart[]): Iv[] | MathResult {
  const out: Iv[] = [];
  for (const p of parts) {
    const lo = readNumber(p.lo);
    const hi = readNumber(p.hi);
    if (isResult(lo)) return lo;
    if (isResult(hi)) return hi;
    // An infinite end is never included.
    out.push({ lo, hi, lc: p.loClosed && Number.isFinite(lo), hc: p.hiClosed && Number.isFinite(hi) });
  }
  // Normalise: sort and merge touching parts.
  out.sort((a, b) => a.lo - b.lo || (a.lc === b.lc ? 0 : a.lc ? -1 : 1));
  const merged: Iv[] = [];
  for (const x of out) {
    if (x.lo > x.hi || (x.lo === x.hi && !(x.lc && x.hc))) continue;
    const last = merged[merged.length - 1];
    if (last && (x.lo < last.hi || (x.lo === last.hi && (last.hc || x.lc)))) {
      if (x.hi > last.hi) { last.hi = x.hi; last.hc = x.hc; }
      else if (x.hi === last.hi) last.hc = last.hc || x.hc;
    } else merged.push({ ...x });
  }
  return merged;
}

function checkInterval(spec: IntervalSpec, text: string): MathResult {
  const rp = intervals(spec.value);
  if (!rp) return { pass: false, taskError: 'reference interval does not parse' };
  const ref = numericIntervals(rp);
  if (isResult(ref)) return { pass: false, taskError: 'reference interval does not parse' };
  const ap = intervals(text);
  if (!ap) return { pass: false, syntax: true, why: M.intervalSyntax };
  const ans = numericIntervals(ap);
  if (isResult(ans)) return ans;
  const same = ans.length === ref.length && ans.every((a, i) => close(a.lo, ref[i].lo) && close(a.hi, ref[i].hi) && a.lc === ref[i].lc && a.hc === ref[i].hc);
  return same ? { pass: true } : { pass: false, why: M.intervalWrong };
}

/** Rows [a_1 … a_n | b] of linear equations, or null when an equation is not linear. */
function linearRows(eqs: string[], vars: string[]): number[][] | MathResult | null {
  const rows: number[][] = [];
  for (const e of eqs) {
    const n = readExpr(e, vars, true);
    if (isResult(n)) return n;
    if (n.t !== 'rel' || n.op !== '=') return { pass: false, why: M.noRelation };
    const f: Node = { t: 'bin', op: '-', a: n.a, b: n.b };
    const at = (p: number[]) => safeEval(f, Object.fromEntries(vars.map((v, i) => [v, p[i]])));
    const c = at(vars.map(() => 0));
    const a = vars.map((_, j) => at(vars.map((__, k) => (k === j ? 1 : 0))) - c);
    // Linearity at a few other points.
    for (const p of [vars.map((_, k) => 1.7 + k), vars.map((_, k) => -2.3 + 0.5 * k), vars.map((_, k) => 3.1 - k)]) {
      const lin = c + a.reduce((s, x, j) => s + x * p[j], 0);
      if (!close(at(p), lin, 1e-8)) return null;
    }
    rows.push([...a, -c]);
  }
  return rows;
}

function floatRref(m: number[][]): number[][] {
  const a = m.map((r) => [...r]);
  const cols = a[0]?.length ?? 0;
  let r = 0;
  for (let c = 0; c < cols && r < a.length; c++) {
    let p = r;
    for (let i = r + 1; i < a.length; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < 1e-10) continue;
    [a[r], a[p]] = [a[p], a[r]];
    const v = a[r][c];
    a[r] = a[r].map((x) => x / v);
    for (let i = 0; i < a.length; i++) if (i !== r) { const f = a[i][c]; a[i] = a[i].map((x, j) => x - f * a[r][j]); }
    r++;
  }
  return a.slice(0, r).map((row) => row.map((x) => (Math.abs(x) < 1e-10 ? 0 : x)));
}

function checkSystem(spec: SystemSpec, text: string): MathResult {
  const ref = linearRows(spec.value, spec.vars);
  if (!ref || isResult(ref)) return { pass: false, taskError: 'reference system is not linear' };
  const ans = linearRows(equations(text), spec.vars);
  if (ans === null) return { pass: false, why: M.notLinear };
  if (isResult(ans)) return ans;
  const n = spec.vars.length;
  const canon = (m: number[][]) => {
    const r = floatRref(m);
    // An inconsistent system: a row 0 … 0 | 1. All inconsistent systems have the same (empty) solution set.
    if (r.some((row) => row.slice(0, n).every((x) => x === 0) && row[n] !== 0)) return 'empty';
    return r;
  };
  const a = canon(ans);
  const b = canon(ref);
  if (a === 'empty' || b === 'empty') return a === b ? { pass: true } : { pass: false, why: M.systemWrong };
  const same = a.length === b.length && a.every((row, i) => row.every((x, j) => close(x, b[i][j], 1e-8)));
  return same ? { pass: true } : { pass: false, why: M.systemWrong };
}

const CONSTANT_NAMES = ['C', 'c', 'K', 'C_1'];

function checkAntiderivative(spec: AntiderivativeSpec, text: string, seed: string): MathResult {
  const vars = varsOf(spec.vars);
  const ref = readExpr(spec.integrand, vars);
  if (isResult(ref)) return { pass: false, taskError: 'integrand does not parse' };
  const ans = readExpr(text, [...vars, ...CONSTANT_NAMES]);
  if (isResult(ans)) return ans;
  let d: Node;
  try {
    d = derivative(ans, spec.variable);
  } catch {
    return { pass: false, why: M.derivativeWrong };
  }
  // The constant takes an arbitrary value: its derivative is zero, but it must be given a value to evaluate.
  const domain: Domain = { ...spec.vars, ...Object.fromEntries(CONSTANT_NAMES.map((c) => [c, { min: -3, max: 3 }])) };
  const usedConsts = CONSTANT_NAMES.filter((c) => symbols(ans).has(c));
  const r = equivalent(d, ref, [...vars, ...usedConsts], domain, seed, 1e-7);
  if ('error' in r) return { pass: false, taskError: r.error };
  if (!r.equal) {
    const at = Object.fromEntries(Object.entries(r.point.at).filter(([k]) => vars.includes(k)));
    return { pass: false, why: M.derivativePoint(at, r.point.yours, r.point.right), point: { ...r.point, at } };
  }
  if (spec.requireConstant && !usedConsts.length) return { pass: false, why: M.needConstant };
  return { pass: true };
}

function rationalMatrix(m: string[][]): Q[][] | null {
  const out: Q[][] = [];
  for (const row of m) {
    const r: Q[] = [];
    for (const x of row) {
      const v = readNumber(x);
      if (isResult(v)) return null;
      const f = fromNumber(v);
      if (!f) return null;
      r.push(f);
    }
    out.push(r);
  }
  return out;
}

function checkKernel(spec: KernelBasisSpec, text: string): MathResult {
  const A = rationalMatrix(spec.matrix);
  if (!A) return { pass: false, taskError: 'matrix is not rational' };
  const n = A[0].length;
  const dim = n - rref(A).rank;
  const vecs = /^\s*(\{\s*\}|∅|0)\s*$/.test(text) ? [] : vectorList(text);
  const V = rationalMatrix(vecs);
  if (!V) return { pass: false, why: M.notRational };
  if (V.some((v) => v.length !== n)) return { pass: false, why: M.vectorLength(n) };
  for (let i = 0; i < V.length; i++) if (!matVec(A, V[i]).every(isZero)) return { pass: false, why: M.notInKernel(i) };
  if (V.length && rref(V).rank < V.length) return { pass: false, why: M.dependent };
  if (V.length !== dim) return { pass: false, why: M.kernelDim(V.length, dim) };
  return { pass: true };
}

function checkEigenvector(spec: EigenvectorSpec, text: string): MathResult {
  const A: number[][] = [];
  for (const row of spec.matrix) {
    const r: number[] = [];
    for (const x of row) {
      const v = readNumber(x);
      if (isResult(v)) return { pass: false, taskError: 'matrix does not parse' };
      r.push(v);
    }
    A.push(r);
  }
  const els = vectorList(text)[0] ?? [];
  const v: number[] = [];
  for (const x of els) {
    const y = readNumber(x);
    if (isResult(y)) return y;
    v.push(y);
  }
  if (v.length !== A.length) return { pass: false, why: M.vectorLength(A.length) };
  const norm = Math.hypot(...v);
  if (norm < 1e-12) return { pass: false, why: M.zeroVector };
  const Av = A.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
  const lam = Av.reduce((s, x, i) => s + x * v[i], 0) / (norm * norm);
  const resid = Math.hypot(...Av.map((x, i) => x - lam * v[i]));
  if (resid > 1e-9 * Math.max(1, Math.hypot(...Av))) return { pass: false, why: M.notEigen };
  if (spec.eigenvalue !== undefined) {
    const want = readNumber(spec.eigenvalue);
    if (isResult(want)) return { pass: false, taskError: 'eigenvalue does not parse' };
    if (!close(lam, want, 1e-9)) return { pass: false, why: M.otherEigenvalue(lam) };
  }
  return { pass: true };
}

function checkTopo(spec: TopoOrderSpec, text: string): MathResult {
  const seq = text.split(/[\s,;→>]+|-+>?/).map((x) => x.trim()).filter(Boolean);
  for (const x of seq) if (!spec.nodes.includes(x)) return { pass: false, why: M.topoUnknown(x) };
  if (seq.length !== spec.nodes.length || new Set(seq).size !== seq.length) return { pass: false, why: M.topoCount };
  const pos = new Map(seq.map((x, i) => [x, i]));
  for (const [a, b] of spec.edges) if (pos.get(a)! > pos.get(b)!) return { pass: false, why: M.topoEdge(a, b) };
  return { pass: true };
}

function checkCounterexample(spec: CounterexampleSpec, text: string): MathResult {
  const env: Env = {};
  const assigns = text.split(/[,;]\s*(?=[A-Za-z_]+\s*=)|[;\n]/).map((x) => x.trim()).filter(Boolean);
  if (assigns.every((a) => a.includes('='))) {
    for (const a of assigns) {
      const [k, v] = a.split('=').map((x) => x.trim());
      const n = readNumber(v);
      if (isResult(n)) return n;
      env[k] = n;
    }
  } else {
    const vals = spec.vars.length === 1 ? [text] : listElements(text);
    if (vals.length !== spec.vars.length) return { pass: false, why: M.ceValues(spec.vars) };
    for (let i = 0; i < vals.length; i++) {
      const n = readNumber(vals[i]);
      if (isResult(n)) return n;
      env[spec.vars[i]] = n;
    }
  }
  if (!spec.vars.every((v) => v in env)) return { pass: false, why: M.ceValues(spec.vars) };
  if (spec.int && !spec.vars.every((v) => Number.isInteger(env[v]))) return { pass: false, why: M.ceInt };
  for (const c of spec.where ?? []) {
    const n = readExpr(c, spec.vars, true);
    if (isResult(n)) return { pass: false, taskError: `condition "${c}" does not parse` };
    if (safeEval(n, env) !== 1) return { pass: false, why: M.ceWhere(c) };
  }
  const claim = readExpr(spec.claim, spec.vars, true);
  if (isResult(claim)) return { pass: false, taskError: 'claim does not parse' };
  const v = safeEval(claim, env);
  if (v === 0) return { pass: true };
  return { pass: false, why: M.ceHolds };
}

function predicateInput(spec: PredicateSpec, text: string): PredicateInput | MathResult {
  switch (spec.parse) {
    case 'number': { const v = readNumber(text); return isResult(v) ? v : { kind: 'number', value: v }; }
    case 'expr': return { kind: 'expr', text };
    case 'list': {
      const vals: number[] = [];
      for (const x of listElements(text)) { const v = readNumber(x); if (isResult(v)) return v; vals.push(v); }
      return { kind: 'list', values: vals };
    }
    case 'matrix': {
      const rows: number[][] = [];
      for (const r of matrixRows(text)) { const row: number[] = []; for (const x of r) { const v = readNumber(x); if (isResult(v)) return v; row.push(v); } rows.push(row); }
      return { kind: 'matrix', rows };
    }
    case 'state': return { kind: 'state', state: text };
  }
}

/** Run a predicate on a typed answer or on a model's state. */
export function runPredicate(spec: PredicateSpec, input: PredicateInput): MathResult {
  const r = spec.test(input);
  const res = typeof r === 'boolean' ? { pass: r } : r;
  return res.pass ? { pass: true } : { pass: false, why: res.why ?? M.wrong };
}

/** Check a living model's state against a predicate task (the plane engine's tasks). */
export function checkState(spec: PredicateSpec, state: unknown): MathResult {
  return runPredicate(spec, { kind: 'state', state });
}

async function checkMain(spec: MathSpec, text: string, seed: string): Promise<MathResult> {
  if (!text.trim() && spec.type !== 'kernel-basis') return { pass: false, syntax: true, why: M.empty };
  switch (spec.type) {
    case 'number': return checkNumber(spec, text);
    case 'expr': return checkExpr(spec, text, seed);
    case 'equation': return checkEquation(spec, text, seed);
    case 'set': return checkSet(spec, text, seed);
    case 'tuple': case 'vector': return checkTuple(spec, text, seed);
    case 'sequence': return checkTuple(spec, text, seed);
    case 'matrix': return checkMatrix(spec, text, seed);
    case 'interval': return checkInterval(spec, text);
    case 'system': return checkSystem(spec, text);
    case 'antiderivative': return checkAntiderivative(spec, text, seed);
    case 'kernel-basis': return checkKernel(spec, text);
    case 'eigenvector': return checkEigenvector(spec, text);
    case 'topo-order': return checkTopo(spec, text);
    case 'counterexample': return checkCounterexample(spec, text);
    case 'predicate': {
      const input = predicateInput(spec, text);
      return isResult(input) ? input : runPredicate(spec, input);
    }
  }
}

/** The spec with a known mistake in place of the reference, for the types where that makes sense. */
function withReference(spec: MathSpec, answer: string): MathSpec | null {
  switch (spec.type) {
    case 'number': return { ...spec, value: answer, tol: spec.tol, exact: false };
    case 'expr': return { ...spec, value: answer, form: undefined };
    case 'equation': case 'interval': return { ...spec, value: answer };
    case 'set': case 'tuple': case 'vector': case 'sequence': return { ...spec, value: listElements(answer) };
    case 'matrix': return { ...spec, value: matrixRows(answer) };
    case 'system': return { ...spec, value: equations(answer) };
    default: return null;
  }
}

/** Is the answer equal to a known mistake? Antiderivatives compare derivatives. */
async function matchesMistake(spec: MathSpec, text: string, mistake: string, seed: string): Promise<boolean> {
  if (spec.type === 'antiderivative') {
    const vars = varsOf(spec.vars);
    const all = [...vars, ...CONSTANT_NAMES];
    const a = readExpr(text, all);
    const m = readExpr(mistake, all);
    if (isResult(a) || isResult(m)) return false;
    try {
      const r = equivalent(derivative(a, spec.variable), derivative(m, spec.variable), all, { ...spec.vars, ...Object.fromEntries(CONSTANT_NAMES.map((c) => [c, { min: -3, max: 3 }])) }, seed, 1e-7);
      return 'equal' in r && r.equal;
    } catch {
      return false;
    }
  }
  const alt = withReference(spec, mistake);
  if (!alt) return false;
  const r = await checkMain(alt, text, seed);
  return r.pass;
}

export interface CheckOptions {
  /** Seed of the points; the same seed gives the same verdict and message. */
  seed?: string;
}

/** Check an answer typed as plain text (the MathLive field converts its LaTeX first). */
export async function checkAnswer(spec: MathSpec, text: string, opts: CheckOptions = {}): Promise<MathResult> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const seed = opts.seed ?? 'mathcheck';
  const r = await checkMain(spec, text, seed);
  if (!r.pass && !r.syntax && !r.taskError && spec.mistakes) {
    for (const m of spec.mistakes) {
      if (await matchesMistake(spec, text, m.answer, seed)) {
        r.mistake = m.id;
        r.why = m.why;
        break;
      }
    }
  }
  r.ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return r;
}

/** The variables a learner may use in an answer to this spec (for the hint under the field). */
export function answerVars(spec: MathSpec): string[] {
  switch (spec.type) {
    case 'expr': case 'equation': return varsOf(spec.vars);
    case 'antiderivative': return [...varsOf(spec.vars), 'C'];
    case 'system': return spec.vars;
    case 'set': case 'tuple': case 'vector': case 'matrix': return spec.vars ? varsOf(spec.vars) : [];
    case 'counterexample': return spec.vars;
    default: return [];
  }
}

