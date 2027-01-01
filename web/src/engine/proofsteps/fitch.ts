// Natural deduction in Fitch style with the rules of "forall x: Calgary"
// (P. D. Magnus, Tim Button, Robert Trueman, Aaron Thomas-Bolduc, Richard
// Zach; CC BY 4.0; quick reference, appendix "Proof rules"). The rules are
// mathematical facts; the wording of the messages and the examples are ours.
//
// Basic rules for TFL: R, ∧I, ∧E, →I, →E, ¬I, ¬E, IP, X, ∨I, ∨E, ↔I, ↔E.
// Derived rules for TFL: DS, MT, DNE, LEM, DeM.
// Basic rules for FOL: ∀E, ∀I, ∃I, ∃E, =I, =E; derived: CQ.
// Premises are justified by PR, the assumption that opens a subproof by AS.
//
// Citations follow the book's rules: a line can be cited if it comes before
// and does not lie in a subproof closed before the citing line; a subproof
// i–j can be cited if it comes entirely before, does not lie inside another
// subproof closed at the citing line, and its last line j is not inside a
// nested subproof.

import { bi, type Bi } from '../../core/i18n';
import { eq, freeIn, instance, isName, names, parseFormula, replacesSome, show, LogicSyntaxError, type Formula } from './logic';

export interface FitchLine {
  /** 0 is the main proof; a subproof is one deeper than the proof it lies in. */
  depth: number;
  formula: string;
  /** A rule name: '∧I', '→E', 'PR', 'AS' (ASCII forms such as '&I', '->E', '~I', 'vE', 'AE', 'EI' are accepted). */
  rule: string;
  /** Cited lines and subproofs, «1, 3–5». */
  cites?: string;
}

export interface FitchProblem {
  id: string;
  premises: string[];
  goal: string;
  /** Rules the learner may use (all by default). */
  rules?: string[];
}

export interface FitchLineReport {
  ok: boolean;
  msg?: Bi;
}

export interface FitchReport {
  pass: boolean;
  lines: FitchLineReport[];
  /** Why the proof as a whole is not done (when every line is right). */
  why?: Bi;
}

export const RULES = ['R', '∧I', '∧E', '→I', '→E', '¬I', '¬E', 'IP', 'X', '∨I', '∨E', '↔I', '↔E', 'DS', 'MT', 'DNE', 'LEM', 'DeM', '∀E', '∀I', '∃I', '∃E', '=I', '=E', 'CQ'] as const;
export const BASIC_TFL = ['R', '∧I', '∧E', '→I', '→E', '¬I', '¬E', 'IP', 'X', '∨I', '∨E', '↔I', '↔E'];

/** The canonical name of a rule typed in ASCII or with other symbols. */
export function ruleName(r: string): string {
  const s = r.trim().replace(/\s+/g, '').replace(/<->|<=>/g, '↔').replace(/->|=>|⊃/g, '→').replace(/&|\^/g, '∧').replace(/^[~¬!-](?=[IE]$)/, '¬').replace(/^[v|](?=[IE]$)/i, '∨').replace(/^[A@∀](?=[IE]$)/, '∀').replace(/^[E$∃](?=[IE]$)/, '∃').replace(/^(TND|EM)$/i, 'LEM');
  const up = s.toUpperCase();
  if (['PR', 'AS', 'R', 'IP', 'X', 'DS', 'MT', 'DNE', 'LEM', 'CQ'].includes(up)) return up;
  if (up === 'DEM') return 'DeM';
  return s.replace(/i$/, 'I').replace(/e$/, 'E');
}

interface Cite { kind: 'line'; n: number }
interface CiteSub { kind: 'sub'; i: number; j: number }

function parseCites(src: string | undefined): (Cite | CiteSub)[] | null {
  if (!src || !src.trim()) return [];
  const out: (Cite | CiteSub)[] = [];
  for (const part of src.split(/[,;]/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(part);
    if (m) out.push({ kind: 'sub', i: Number(m[1]), j: Number(m[2]) });
    else if (/^\d+$/.test(part)) out.push({ kind: 'line', n: Number(part) });
    else return null;
  }
  return out;
}

const M = {
  syntax: (e: string) => bi(`Формулу не удалось прочитать: ${e}.`, `The formula cannot be read: ${e}.`),
  cites: bi('Ссылки записываются номерами строк и подвыводов через запятую: «1, 3–5».', 'Citations are line numbers and subproofs separated by commas: “1, 3–5”.'),
  rule: (r: string) => bi(`Правила «${r}» нет в системе вывода этой задачи.`, `There is no rule “${r}” in the proof system of this problem.`),
  depth: bi('Подвывод может начаться только с допущения (AS), и каждый новый уровень вложенности открывается допущением.', 'A subproof can only start with an assumption (AS), and every new level of nesting opens with an assumption.'),
  premise: bi('Посылки (PR) стоят в начале основного вывода, до любой другой строки, и только те, что даны в задаче.', 'Premises (PR) stand at the start of the main proof, before any other line, and only those the problem gives.'),
  asCites: bi('Посылка и допущение ни на что не ссылаются.', 'A premise or an assumption cites nothing.'),
  future: (n: number) => bi(`Строка ${n} ещё не написана: ссылаться можно только на строки выше.`, `Line ${n} is not written yet: you can only cite lines above.`),
  closed: (n: number) => bi(`Строка ${n} лежит в подвыводе, который уже закрыт: его допущение больше не действует, и на его строки ссылаться нельзя. Если нужен весь подвывод, запишите его диапазоном строк, например ${n}–${n} для подвывода из одной строки.`, `Line ${n} lies in a subproof that is already closed: its assumption no longer holds, and its lines cannot be cited. To cite the whole subproof, write it as a range of lines, for example ${n}–${n} for a one-line subproof.`),
  notSub: (i: number, j: number) => bi(`Строки ${i}–${j} не образуют подвывод: подвывод начинается допущением в строке ${i} и кончается его последней строкой ${j} на том же уровне.`, `Lines ${i}–${j} are not a subproof: a subproof starts with the assumption on line ${i} and ends with its last line ${j} at the same level.`),
  subOpen: (i: number, j: number) => bi(`Подвывод ${i}–${j} ещё не закрыт: сослаться на подвывод можно только после него, на уровень выше.`, `The subproof ${i}–${j} is not closed yet: you can cite a subproof only after it, one level up.`),
  subFar: (i: number, j: number) => bi(`Подвывод ${i}–${j} лежит внутри другого подвывода, который уже закрыт.`, `The subproof ${i}–${j} lies inside another subproof that is already closed.`),
  shape: (rule: string, need: string) => bi(`Правило ${rule} ссылается на ${need.split('|')[0]}.`, `The rule ${rule} cites ${need.split('|')[1]}.`),
  wrong: (rule: string) => bi(`Строка не следует по правилу ${rule} из того, на что она ссылается.`, `The line does not follow by ${rule} from what it cites.`),
  forallI: (c: string) => bi(`Имя ${c} встречается в посылке или в действующем допущении, поэтому оно не произвольное и ∀I к нему применять нельзя.`, `The name ${c} occurs in a premise or in an assumption still in force, so it is not arbitrary and ∀I cannot be applied to it.`),
  existsE: (c: string) => bi(`В ∃E имя ${c} должно быть новым: оно не может встречаться в действующих допущениях, в формуле с ∃ и в выводе.`, `In ∃E the name ${c} must be new: it cannot occur in assumptions in force, in the ∃ sentence or in the conclusion.`),
  notMain: bi('Последняя строка доказательства должна стоять в основном выводе, а не в подвыводе.', 'The last line of the proof must stand in the main proof, not in a subproof.'),
  notGoal: (g: string) => bi(`Доказательство должно кончаться формулой ${g}.`, `The proof must end with ${g}.`),
  empty: bi('В доказательстве пока нет строк.', 'The proof has no lines yet.'),
};

const SHAPES: Record<string, string> = {
  line1: 'одну строку|one line',
  line2: 'две строки|two lines',
  sub1: 'один подвывод|one subproof',
  sub2: 'два подвывода|two subproofs',
  line1sub2: 'строку и два подвывода|a line and two subproofs',
  line1sub1: 'строку и подвывод|a line and a subproof',
  none: 'ничего|nothing',
};

interface Sub { start: number; end: number; parent: number[] }

/** Checks a whole proof, line by line, and whether it proves the goal from the premises. */
export function checkFitch(pb: FitchProblem, lines: FitchLine[]): FitchReport {
  const allowed = new Set((pb.rules ?? RULES).map(ruleName));
  const premises = pb.premises.map((p) => parseFormula(p));
  const goal = parseFormula(pb.goal);
  const f: (Formula | null)[] = [];
  const reports: FitchLineReport[] = [];
  // stacks[n]: the subproofs (by index into subs) open at line n, outermost first.
  const stacks: number[][] = [];
  const subs: Sub[] = [];
  let stack: number[] = [];
  let mainStarted = false;
  for (let n = 0; n < lines.length; n++) {
    const ln = lines[n];
    const rule = ruleName(ln.rule);
    let formula: Formula | null = null;
    try {
      formula = parseFormula(ln.formula);
    } catch (e) {
      reports.push({ ok: false, msg: M.syntax(e instanceof LogicSyntaxError ? e.message : String(e)) });
      f.push(null);
      stacks.push([...stack]);
      continue;
    }
    f.push(formula);
    // Structure: close subproofs deeper than this line; an assumption opens a new one.
    if (rule === 'AS') {
      while (stack.length > ln.depth - 1) stack.pop();
      if (stack.length !== ln.depth - 1 || ln.depth < 1) {
        reports.push({ ok: false, msg: M.depth });
        stacks.push([...stack]);
        continue;
      }
      subs.push({ start: n, end: n, parent: [...stack] });
      stack = [...stack, subs.length - 1];
    } else {
      if (ln.depth > stack.length) {
        reports.push({ ok: false, msg: M.depth });
        stacks.push([...stack]);
        continue;
      }
      while (stack.length > ln.depth) stack.pop();
    }
    for (const s of stack) subs[s].end = n;
    stacks.push([...stack]);
    reports.push(checkLine(n));
    if (rule !== 'PR') mainStarted = true;
  }

  function checkLine(n: number): FitchLineReport {
    const ln = lines[n];
    const rule = ruleName(ln.rule);
    const A = f[n]!;
    const cites = parseCites(ln.cites);
    if (!cites) return { ok: false, msg: M.cites };
    if (rule === 'PR') {
      if (ln.depth !== 0 || mainStarted || !premises.some((p) => eq(p, A))) return { ok: false, msg: M.premise };
      return cites.length ? { ok: false, msg: M.asCites } : { ok: true };
    }
    if (rule === 'AS') return cites.length ? { ok: false, msg: M.asCites } : { ok: true };
    if (!allowed.has(rule) || !(RULES as readonly string[]).includes(rule)) return { ok: false, msg: M.rule(ln.rule) };
    // Resolve citations to formulas, checking availability.
    const ls: Formula[] = [];
    const ss: { a: Formula; b: Formula; i: number }[] = [];
    for (const c of cites) {
      if (c.kind === 'line') {
        const i = c.n - 1;
        if (i < 0 || i >= n) return { ok: false, msg: M.future(c.n) };
        if (!prefix(stacks[i], stacks[n])) return { ok: false, msg: M.closed(c.n) };
        if (!f[i]) return { ok: false, msg: M.wrong(rule) };
        ls.push(f[i]!);
      } else {
        const i = c.i - 1, j = c.j - 1;
        if (i < 0 || j >= n || i > j) return { ok: false, msg: M.future(c.j) };
        const si = subs.findIndex((s) => s.start === i);
        if (si < 0 || subs[si].end !== j || stacks[j][stacks[j].length - 1] !== si) return { ok: false, msg: M.notSub(c.i, c.j) };
        if (stacks[n].includes(si)) return { ok: false, msg: M.subOpen(c.i, c.j) };
        if (!prefix(subs[si].parent, stacks[n])) return { ok: false, msg: M.subFar(c.i, c.j) };
        if (!f[i] || !f[j]) return { ok: false, msg: M.wrong(rule) };
        ss.push({ a: f[i]!, b: f[j]!, i });
      }
    }
    const need = (nl: number, ns: number, key: string): FitchLineReport | null => (ls.length !== nl || ss.length !== ns ? { ok: false, msg: M.shape(rule, SHAPES[key]) } : null);
    const ok = (b: boolean): FitchLineReport => (b ? { ok: true } : { ok: false, msg: M.wrong(rule) });
    const anyPerm2 = (test: (x: Formula, y: Formula) => boolean) => test(ls[0], ls[1]) || test(ls[1], ls[0]);
    switch (rule) {
      case 'R': return need(1, 0, 'line1') ?? ok(eq(ls[0], A));
      case '∧I': return need(2, 0, 'line2') ?? ok(A.k === 'and' && ((eq(A.a, ls[0]) && eq(A.b, ls[1])) || (eq(A.a, ls[1]) && eq(A.b, ls[0]))));
      case '∧E': return need(1, 0, 'line1') ?? ok(ls[0].k === 'and' && (eq(ls[0].a, A) || eq(ls[0].b, A)));
      case '→I': return need(0, 1, 'sub1') ?? ok(A.k === 'imp' && eq(A.a, ss[0].a) && eq(A.b, ss[0].b));
      case '→E': return need(2, 0, 'line2') ?? ok(anyPerm2((x, y) => x.k === 'imp' && eq(x.a, y) && eq(x.b, A)));
      case '¬I': return need(0, 1, 'sub1') ?? ok(A.k === 'not' && eq(A.a, ss[0].a) && ss[0].b.k === 'bot');
      case '¬E': return need(2, 0, 'line2') ?? ok(A.k === 'bot' && anyPerm2((x, y) => x.k === 'not' && eq(x.a, y)));
      case 'IP': return need(0, 1, 'sub1') ?? ok(ss[0].a.k === 'not' && eq(ss[0].a.a, A) && ss[0].b.k === 'bot');
      case 'X': return need(1, 0, 'line1') ?? ok(ls[0].k === 'bot');
      case '∨I': return need(1, 0, 'line1') ?? ok(A.k === 'or' && (eq(A.a, ls[0]) || eq(A.b, ls[0])));
      case '∨E': {
        const r = need(1, 2, 'line1sub2');
        if (r) return r;
        const d = ls[0];
        if (d.k !== 'or') return ok(false);
        const [s1, s2] = ss;
        return ok(eq(s1.b, A) && eq(s2.b, A) && ((eq(s1.a, d.a) && eq(s2.a, d.b)) || (eq(s1.a, d.b) && eq(s2.a, d.a))));
      }
      case '↔I': {
        const r = need(0, 2, 'sub2');
        if (r) return r;
        if (A.k !== 'iff') return ok(false);
        const [s1, s2] = ss;
        const fits = (x: typeof s1, y: typeof s1) => eq(x.a, A.a) && eq(x.b, A.b) && eq(y.a, A.b) && eq(y.b, A.a);
        return ok(fits(s1, s2) || fits(s2, s1));
      }
      case '↔E': return need(2, 0, 'line2') ?? ok(anyPerm2((x, y) => x.k === 'iff' && ((eq(x.a, y) && eq(x.b, A)) || (eq(x.b, y) && eq(x.a, A)))));
      case 'DS': return need(2, 0, 'line2') ?? ok(anyPerm2((x, y) => x.k === 'or' && y.k === 'not' && ((eq(y.a, x.a) && eq(A, x.b)) || (eq(y.a, x.b) && eq(A, x.a)))));
      case 'MT': return need(2, 0, 'line2') ?? ok(anyPerm2((x, y) => x.k === 'imp' && y.k === 'not' && eq(y.a, x.b) && A.k === 'not' && eq(A.a, x.a)));
      case 'DNE': return need(1, 0, 'line1') ?? ok(ls[0].k === 'not' && ls[0].a.k === 'not' && eq(ls[0].a.a, A));
      case 'LEM': {
        const r = need(0, 2, 'sub2');
        if (r) return r;
        const [s1, s2] = ss;
        const fits = (x: typeof s1, y: typeof s1) => y.a.k === 'not' && eq(y.a.a, x.a);
        return ok(eq(s1.b, A) && eq(s2.b, A) && (fits(s1, s2) || fits(s2, s1)));
      }
      case 'DeM': return need(1, 0, 'line1') ?? ok(deMorgan(ls[0], A));
      case '∀E': {
        const r = need(1, 0, 'line1');
        if (r) return r;
        const u = ls[0];
        if (u.k !== 'all') return ok(false);
        // A(…c…): every free occurrence of the variable replaced by one name c.
        const cands = [...names(A)];
        return ok((freeIn(u.a, u.v) ? cands : [...cands, 'a']).some((c) => eq(instance(u.a, u.v, c), A)));
      }
      case '∃I': {
        const r = need(1, 0, 'line1');
        if (r) return r;
        if (A.k !== 'ex') return ok(false);
        const src = ls[0];
        // ∃x A(…x…c…) from A(…c…): putting c back for every free x gives the cited line, for some name c.
        const cands = [...names(src)];
        return ok(cands.some((c) => !boundAround(A.a, A.v, c) && eq(instance(A.a, A.v, c), src)) || (!freeIn(A.a, A.v) && eq(A.a, src)));
      }
      case '∀I': {
        const r = need(1, 0, 'line1');
        if (r) return r;
        if (A.k !== 'all') return ok(false);
        const src = ls[0];
        const cands = [...names(src)].filter((c) => !names(A).has(c) && eq(instance(A.a, A.v, c), src));
        if (!cands.length) return ok(!freeIn(A.a, A.v) && eq(A.a, src));
        const inForce = assumptionsInForce(n);
        const good = cands.find((c) => !inForce.some((x) => names(x).has(c)));
        return good ? { ok: true } : { ok: false, msg: M.forallI(cands[0]) };
      }
      case '∃E': {
        const r = need(1, 1, 'line1sub1');
        if (r) return r;
        const e = ls[0];
        if (e.k !== 'ex' || !eq(ss[0].b, A)) return ok(false);
        const asm = ss[0].a;
        const cands = [...names(asm)].filter((c) => eq(instance(e.a, e.v, c), asm));
        if (!cands.length) return ok(false);
        // c must not occur in an assumption undischarged before the subproof, in ∃x A(x), or in B.
        const before = assumptionsInForce(ss[0].i);
        const good = cands.find((c) => !names(e).has(c) && !names(A).has(c) && !before.some((x) => names(x).has(c)));
        return good ? { ok: true } : { ok: false, msg: M.existsE(cands[0]) };
      }
      case '=I': return need(0, 0, 'none') ?? ok(A.k === 'eq' && A.a === A.b && isName(A.a));
      case '=E': {
        const r = need(2, 0, 'line2');
        if (r) return r;
        return ok(anyPerm2((x, y) => x.k === 'eq' && (replacesSome(y, A, x.a, x.b) || replacesSome(y, A, x.b, x.a))));
      }
      case 'CQ': return need(1, 0, 'line1') ?? ok(cq(ls[0], A));
    }
    return { ok: false, msg: M.rule(ln.rule) };
  }

  /** Premises and the assumptions of the subproofs open at line n (n's own subproof included). */
  function assumptionsInForce(n: number): Formula[] {
    const out: Formula[] = [];
    for (let i = 0; i < lines.length && i <= n; i++) if (ruleName(lines[i].rule) === 'PR' && f[i]) out.push(f[i]!);
    for (const s of stacks[n] ?? []) if (f[subs[s].start] && subs[s].start !== n) out.push(f[subs[s].start]!);
    return out;
  }

  const lineOk = reports.every((r) => r.ok);
  if (!lines.length) return { pass: false, lines: reports, why: M.empty };
  if (!lineOk) return { pass: false, lines: reports };
  const last = lines[lines.length - 1];
  if (last.depth !== 0) return { pass: false, lines: reports, why: M.notMain };
  if (!eq(f[f.length - 1]!, goal)) return { pass: false, lines: reports, why: M.notGoal(show(goal)) };
  return { pass: true, lines: reports };
}

function prefix(a: number[], b: number[]): boolean {
  return a.length <= b.length && a.every((x, i) => b[i] === x);
}

/** Whether the name c lies in the scope of a quantifier on v inside f (∃I may not replace it there). */
function boundAround(f: Formula, v: string, c: string, inside = false): boolean {
  switch (f.k) {
    case 'atom': return inside && f.args.includes(c);
    case 'eq': return inside && (f.a === c || f.b === c);
    case 'bot': return false;
    case 'not': return boundAround(f.a, v, c, inside);
    case 'and': case 'or': case 'imp': case 'iff': return boundAround(f.a, v, c, inside) || boundAround(f.b, v, c, inside);
    case 'all': case 'ex': return boundAround(f.a, v, c, inside || f.v === v);
  }
}

function deMorgan(x: Formula, y: Formula): boolean {
  const one = (p: Formula, q: Formula): boolean => {
    // ¬(A ∨ B) ⊢ ¬A ∧ ¬B and ¬(A ∧ B) ⊢ ¬A ∨ ¬B
    if (p.k !== 'not' || (p.a.k !== 'or' && p.a.k !== 'and')) return false;
    const dual = p.a.k === 'or' ? 'and' : 'or';
    return q.k === dual && q.a.k === 'not' && q.b.k === 'not' && eq(q.a.a, p.a.a) && eq(q.b.a, p.a.b);
  };
  return one(x, y) || one(y, x);
}

function cq(x: Formula, y: Formula): boolean {
  const one = (p: Formula, q: Formula): boolean => {
    // ∀x¬A ⊢ ¬∃xA and ∃x¬A ⊢ ¬∀xA
    if ((p.k !== 'all' && p.k !== 'ex') || p.a.k !== 'not') return false;
    const dual = p.k === 'all' ? 'ex' : 'all';
    return q.k === 'not' && q.a.k === dual && q.a.v === p.v && eq(q.a.a, p.a.a);
  };
  return one(x, y) || one(y, x);
}
