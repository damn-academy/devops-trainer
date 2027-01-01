// The widget `proofsteps`: proofs built from steps, in five modes (design:
// foundations/math/COURSE-PLAN §11.2).
//
//   blocks     shuffled lines with distractors, put in order (Proof Blocks)
//   steps      numbered steps with justifications (Lamport)
//   induction  the five-part induction template (Stanford CS103)
//   fitch      Fitch-style natural deduction (rules of forall x: Calgary)
//   finderror  mark the wrong step of a wrong proof and name the reason
//
//   { kind: 'widget', widget: 'proofsteps', props: { id: 'p1', mode: 'blocks', problem: {...} } }
//
// Every check reports facts in dt.facts/v1 (facts.ts); the section counts
// when a check passes (or when the widget's goals hold). Lines move with the
// buttons «up» and «down» or with Alt+arrow keys, and every change is
// announced in a live region.

import { evaluateCheck } from '../../core/check';
import { h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { checkBlocks, type BlocksProblem, type BlocksReport } from './blocks';
import { proofFacts, type ProofMode, type ProofState } from './facts';
import { checkFindError, type FindErrorProblem } from './finderror';
import { checkFitch, ruleName, RULES, type FitchLine, type FitchProblem } from './fitch';
import { checkInduction, type InductionAnswer, type InductionProblem } from './induction';
import { checkSteps, stepLabel, type JustKind, type StepAnswer, type StepsProblem } from './steps';
import './proofsteps.css';

export interface ProofGoal {
  id: string;
  label: Bi;
  check: Check;
}

interface Common {
  id: string;
  title?: Bi;
  prompt?: Bi;
  machine?: string;
  goals?: ProofGoal[];
}

export type ProofstepsProps = Common & (
  | { mode: 'blocks'; problem: BlocksProblem; seed?: number }
  | { mode: 'steps'; problem: StepsProblem; start?: StepAnswer[] }
  | { mode: 'induction'; problem: InductionProblem; start?: Partial<InductionAnswer> }
  | { mode: 'fitch'; problem: FitchProblem; start?: FitchLine[] }
  | { mode: 'finderror'; problem: FindErrorProblem }
);

/** What each Fitch rule allows, in the learner's words (forall x: Calgary). Shown under a derivation and in the rule list. */
export const RULE_HELP: Record<string, Bi> = {
  PR: bi('посылка: формула, данная в условии задачи', 'premise: a formula given in the problem'),
  AS: bi('допущение: первая строка подвывода, она действует только внутри него', 'assumption: the first line of a subproof, which holds only inside it'),
  R: bi('повтор: переписать формулу из строки выше', 'reiteration: copy a formula from a line above'),
  '∧I': bi('введение «и»: из строк A и B записать A ∧ B', 'and introduction: from lines A and B write A ∧ B'),
  '∧E': bi('удаление «и»: из строки A ∧ B записать A или B', 'and elimination: from a line A ∧ B write A or B'),
  '∨I': bi('введение «или»: из строки A записать A ∨ B или B ∨ A', 'or introduction: from a line A write A ∨ B or B ∨ A'),
  '∨E': bi('удаление «или»: из A ∨ B и двух подвыводов, от A к C и от B к C, записать C', 'or elimination: from A ∨ B and two subproofs, from A to C and from B to C, write C'),
  '→I': bi('введение импликации: подвывод от допущения A к строке B даёт A → B', 'conditional introduction: a subproof from the assumption A to a line B gives A → B'),
  '→E': bi('удаление импликации: из A → B и A записать B', 'conditional elimination: from A → B and A write B'),
  '↔I': bi('введение равносильности: подвыводы от A к B и от B к A дают A ↔ B', 'biconditional introduction: subproofs from A to B and from B to A give A ↔ B'),
  '↔E': bi('удаление равносильности: из A ↔ B и одной из сторон записать другую', 'biconditional elimination: from A ↔ B and one side write the other'),
  '¬I': bi('введение отрицания: подвывод от допущения A к противоречию ⊥ даёт ¬A', 'negation introduction: a subproof from the assumption A to a contradiction ⊥ gives ¬A'),
  '¬E': bi('удаление отрицания: из A и ¬A записать противоречие ⊥', 'negation elimination: from A and ¬A write the contradiction ⊥'),
  IP: bi('косвенное доказательство: подвывод от допущения ¬A к противоречию ⊥ даёт A', 'indirect proof: a subproof from the assumption ¬A to a contradiction ⊥ gives A'),
  X: bi('из противоречия ⊥ записать любую формулу', 'from a contradiction ⊥ write any formula'),
  DS: bi('из A ∨ B и ¬A записать B', 'from A ∨ B and ¬A write B'),
  MT: bi('из A → B и ¬B записать ¬A', 'from A → B and ¬B write ¬A'),
  DNE: bi('из ¬¬A записать A', 'from ¬¬A write A'),
  LEM: bi('подвыводы от A к C и от ¬A к C дают C', 'subproofs from A to C and from ¬A to C give C'),
  DeM: bi('законы де Моргана: ¬(A ∧ B) и ¬A ∨ ¬B, ¬(A ∨ B) и ¬A ∧ ¬B выводятся друг из друга', 'De Morgan’s laws: ¬(A ∧ B) and ¬A ∨ ¬B, ¬(A ∨ B) and ¬A ∧ ¬B follow from each other'),
  '∀E': bi('из ∀x A(x) записать A(c) для любого имени c', 'from ∀x A(x) write A(c) for any name c'),
  '∀I': bi('из A(c), где имя c нигде не упомянуто в посылках и допущениях, записать ∀x A(x)', 'from A(c), where the name c appears in no premise or assumption, write ∀x A(x)'),
  '∃I': bi('из A(c) записать ∃x A(x)', 'from A(c) write ∃x A(x)'),
  '∃E': bi('из ∃x A(x) и подвывода от A(c) с новым именем c к строке B записать B', 'from ∃x A(x) and a subproof from A(c) with a new name c to a line B write B'),
  '=I': bi('записать c = c', 'write c = c'),
  '=E': bi('из a = b и формулы с a записать ту же формулу с b', 'from a = b and a formula with a write the same formula with b'),
  CQ: bi('перенос отрицания через квантор: ¬∀x A и ∃x ¬A, ¬∃x A и ∀x ¬A выводятся друг из друга', 'moving a negation across a quantifier: ¬∀x A and ∃x ¬A, ¬∃x A and ∀x ¬A follow from each other'),
};

const T = {
  check: bi('Проверить', 'Check'),
  pass: bi('Доказательство верно.', 'The proof is correct.'),
  fail: bi('Доказательство пока неверно.', 'The proof is not correct yet.'),
  /** «Найдите ошибку» checks the learner's diagnosis of a wrong proof, not a proof of theirs. */
  fePass: bi('Верно: вы нашли ошибку и назвали её причину.', 'Right: you found the error and named its cause.'),
  feFail: bi('Ошибка пока найдена не до конца.', 'The error is not pinned down yet.'),
  pool: bi('Строки на выбор', 'Lines to choose from'),
  proof: bi('Доказательство', 'Proof'),
  add: bi('В доказательство', 'Add to the proof'),
  remove: bi('Убрать', 'Remove'),
  up: bi('Выше', 'Up'),
  down: bi('Ниже', 'Down'),
  empty: bi('Добавьте сюда строки из списка выше в нужном порядке.', 'Add lines from the list above here in the right order.'),
  moved: bi('Строка «{x}» теперь на месте {n}.', 'The line “{x}” is now in place {n}.'),
  added: bi('Строка «{x}» добавлена в доказательство на место {n}.', 'The line “{x}” was added to the proof in place {n}.'),
  removed: bi('Строка «{x}» убрана из доказательства.', 'The line “{x}” was removed from the proof.'),
  firstBad: bi('Первая неверная строка — {n}: ', 'The first wrong line is {n}: '),
  distractor: bi('эта строка не входит в доказательство. ', 'this line does not belong to the proof. '),
  early: bi('она опирается на то, чего выше ещё нет.', 'it rests on something that is not above it yet.'),
  unused: bi('доказательству эта строка не нужна: из неё ничего не выводится.', 'the proof does not need this line: nothing is derived from it.'),
  group: bi('строки одной части доказательства (случая, базы или шага) должны стоять подряд.', 'the lines of one part of the proof (a case, the base or the step) must stand together.'),
  goal: bi('доказательство должно кончаться утверждением теоремы.', 'the proof must end with the statement of the theorem.'),
  stmt: bi('Утверждение', 'Statement'),
  own: bi('Своё равенство…', 'An equation of my own…'),
  ownPh: bi('например, S(k+1) = S(k) + (k+1)', 'for example, S(k+1) = S(k) + (k+1)'),
  by: bi('Обоснование', 'Justification'),
  ref: bi('Что именно', 'Which one'),
  cites: bi('Ссылки на шаги', 'Cited steps'),
  citesPh: bi('номера через запятую', 'numbers, comma-separated'),
  addStep: bi('Добавить шаг', 'Add a step'),
  delStep: bi('Удалить шаг', 'Delete the step'),
  kinds: {
    def: bi('по определению', 'by definition'),
    assume: bi('предположим', 'assume'),
    ih: bi('по предположению индукции', 'by the induction hypothesis'),
    step: bi('из шагов', 'from steps'),
    lemma: bi('по лемме', 'by the lemma'),
    rule: bi('по правилу вывода', 'by a rule of inference'),
    algebra: bi('алгебраически', 'by algebra'),
  } as Record<JustKind, Bi>,
  ind: {
    p1: bi('1. Утверждение P(n)', '1. The statement P(n)'),
    p1h: bi('Запишите P(n) равенством, которое докажете для каждого n.', 'Write P(n) as the equation you will prove for every n.'),
    p2: bi('2. По какой переменной и с какого значения', '2. On which variable and from which value'),
    v: bi('Переменная', 'Variable'),
    start: bi('Первое значение', 'First value'),
    p3: bi('3. База индукции', '3. Base case'),
    p3h: bi('Вычислите обе части P при первом значении.', 'Compute both sides of P at the first value.'),
    lhs: bi('левая часть', 'left side'),
    rhs: bi('правая часть', 'right side'),
    p4: bi('4. Шаг индукции', '4. Inductive step'),
    assume: bi('Предположим, что верно P(k):', 'Assume that P(k) holds:'),
    goal: bi('Докажем P(k + 1):', 'We prove P(k + 1):'),
    chain: bi('Цепочка равенств от левой части P(k + 1) к правой', 'A chain of equalities from the left side of P(k + 1) to the right side'),
    addLink: bi('Добавить звено', 'Add a link'),
    p5: bi('5. Заключение', '5. Conclusion'),
    strongAssume: bi('Предположим, что P(j) верно для всех j от первого значения до k (сильная индукция); запишите P(k):', 'Assume that P(j) holds for every j from the first value up to k (strong induction); write P(k):'),
  },
  fitch: {
    formula: bi('Формула', 'Formula'),
    rule: bi('Правило', 'Rule'),
    cites: bi('Ссылки', 'Citations'),
    addLine: bi('Новая строка', 'New line'),
    openSub: bi('Открыть подвывод', 'Open a subproof'),
    closeSub: bi('Закрыть подвывод', 'Close the subproof'),
    nextSub: bi('Закрыть и начать соседний подвывод', 'Close it and start the next subproof'),
    del: bi('Удалить строку', 'Delete the line'),
    goal: bi('Нужно доказать: {g}', 'To prove: {g}'),
    premises: bi('Посылки: {p}', 'Premises: {p}'),
    none: bi('нет', 'none'),
    syntaxHelp: bi('Знаки формулы можно набирать с клавиатуры, и проверка прочитает их как настоящие: ~ читается как ¬, & как ∧, v как ∨, -> как →, <-> как ↔, # как ⊥.', 'Formula signs can be typed on a keyboard, and the check reads them as the real ones: ~ reads as ¬, & as ∧, v as ∨, -> as →, <-> as ↔, # as ⊥.'),
    syntaxQ: bi(' Кванторы набираются так: Ax даёт ∀x, Ex даёт ∃x.', ' Quantifiers are typed so: Ax gives ∀x, Ex gives ∃x.'),
    rulesTitle: bi('Что значат правила в списке «Правило»', 'What the rules in the Rule list mean'),
  },
  fe: {
    which: bi('Какой шаг неверен?', 'Which step is wrong?'),
    why: bi('Почему он неверен?', 'Why is it wrong?'),
    own: bi('Или объясните своими словами:', 'Or explain in your own words:'),
    stepWrong: bi('Этот шаг верен; ошибка в другом месте.', 'This step is correct; the error is elsewhere.'),
    reasonWrong: bi('Шаг найден верно, но причина названа неверно.', 'The step is found correctly, but the reason is wrong.'),
  },
  goals: bi('Цели', 'Goals'),
};

const fmt = (b: Bi, v: Record<string, string | number>) => t(b).replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
const txt = (x: Bi | string) => (typeof x === 'string' ? x : t(x));

/** Evaluate a small arithmetic expression: numbers, + − * / ^ ** and brackets; NaN when it is not one. */
export function arith(src: string): number {
  const s = src.replace(/−/g, '-').replace(/,/g, '.').replace(/\*\*/g, '^').replace(/\s+/g, '');
  if (!s) return NaN;
  let i = 0;
  const peek = () => s[i];
  const atom = (): number => {
    if (peek() === '-') { i++; return -atom(); }
    if (peek() === '(') { i++; const v = sum(); if (peek() !== ')') return NaN; i++; return v; }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) return NaN;
    i += m[0].length;
    return Number(m[0]);
  };
  const pow = (): number => { const b = atom(); if (peek() === '^') { i++; return b ** pow(); } return b; };
  const prod = (): number => { let v = pow(); while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = pow(); v = op === '*' ? v * r : v / r; } return v; };
  const sum = (): number => { let v = prod(); while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = prod(); v = op === '+' ? v + r : v - r; } return v; };
  const v = sum();
  return i === s.length ? v : NaN;
}

export function mountProofsteps(el: HTMLElement, rawProps: unknown, ctx: WidgetCtx): Mounted {
  const props = rawProps as ProofstepsProps;
  const machineId = props.machine ?? props.id;
  const state: ProofState = { mode: props.mode as ProofMode, problem: props.problem.id, attempts: 0, pass: false, score: 0, lines: 0, passed: [] };
  const live = h('p.ps-live', { 'aria-live': 'polite', role: 'status' });
  const verdict = h('div.ps-verdict', { 'aria-live': 'polite' });
  const goalsBox = h('div.ps-goals');
  const body = h('div.ps-body');
  // In an exam (ctx.exam) the check says only whether the proof is correct:
  // the first wrong line, the reasons and the partial credit stay hidden
  // until the results of the attempt (proofsteps.css, [data-exam]).
  const root = h('section.ps', { 'data-mode': props.mode, ...(ctx.exam ? { 'data-exam': '' } : {}) },
    props.title ? h('h3.ps-title', {}, t(props.title)) : null,
    props.prompt ? h('p.ps-prompt', {}, t(props.prompt)) : null,
    body,
    h('div.ps-toolbar', {}, h('button.btn.primary', { type: 'button', 'data-ps': 'check', onclick: () => doCheck() }, t(T.check))),
    verdict, live, goalsBox);
  el.append(root);
  const say = (s: string) => { live.textContent = s; };

  let check: () => { pass: boolean; score: number; first?: { at: number; kind: string }; lines: number; out: HTMLElement[] };

  // ── blocks ──
  if (props.mode === 'blocks') {
    const pb = props.problem;
    // A deterministic shuffle; if it happens to be a correct proof, it is reversed.
    let shuffled = pb.blocks.map((b) => b.id).sort((a, b) => hash(a + (props.seed ?? pb.id)) - hash(b + (props.seed ?? pb.id)));
    if (checkBlocks(pb, shuffled.filter((id) => !pb.blocks.find((b) => b.id === id)?.distractor)).pass) shuffled = shuffled.reverse();
    let src = shuffled;
    let ans: string[] = [];
    let report: BlocksReport | null = null;
    const byId = new Map(pb.blocks.map((b) => [b.id, b]));
    const label = (id: string) => txt(byId.get(id)!.text);
    const render = () => {
      const row = (id: string, inProof: boolean, i: number) => {
        const bad = report?.first && 'at' in report.first && inProof && report.first.at === i;
        const li = h('li.ps-block', { 'data-block': id, tabindex: 0, class: bad ? 'bad' : '', style: `--indent:${byId.get(id)!.indent ?? 0}` },
          h('span.ps-block-t', {}, label(id)),
          h('span.ps-block-btns', {},
            inProof ? h('button.btn.small', { type: 'button', 'aria-label': `${t(T.up)}: ${label(id)}`, disabled: i === 0, onclick: () => move(i, -1) }, '↑') : null,
            inProof ? h('button.btn.small', { type: 'button', 'aria-label': `${t(T.down)}: ${label(id)}`, disabled: i === ans.length - 1, onclick: () => move(i, 1) }, '↓') : null,
            h('button.btn.small', { type: 'button', 'data-ps': inProof ? 'remove' : 'add', onclick: () => (inProof ? removeAt(i) : addId(id)) }, t(inProof ? T.remove : T.add))));
        li.addEventListener('keydown', (e: KeyboardEvent) => {
          if (!inProof || !e.altKey) return;
          if (e.key === 'ArrowUp') { e.preventDefault(); move(i, -1); }
          if (e.key === 'ArrowDown') { e.preventDefault(); move(i, 1); }
        });
        return li;
      };
      body.replaceChildren(
        h('h4', {}, t(T.pool)),
        h('ul.ps-pool', {}, ...src.map((id, i) => row(id, false, i))),
        h('h4', {}, t(T.proof)),
        ans.length ? h('ol.ps-proof', {}, ...ans.map((id, i) => row(id, true, i))) : h('p.ps-empty', {}, t(T.empty)));
    };
    const focusBlock = (id: string) => (body.querySelector(`[data-block="${id}"]`) as HTMLElement | null)?.focus();
    const addId = (id: string) => { src = src.filter((x) => x !== id); ans = [...ans, id]; report = null; render(); say(fmt(T.added, { x: label(id), n: ans.length })); };
    const removeAt = (i: number) => { const id = ans[i]; ans = ans.filter((_, j) => j !== i); src = [...src, id]; report = null; render(); say(fmt(T.removed, { x: label(id) })); };
    const move = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= ans.length) return;
      const next = [...ans];
      [next[i], next[j]] = [next[j], next[i]];
      ans = next;
      report = null;
      render();
      focusBlock(ans[j]);
      say(fmt(T.moved, { x: label(ans[j]), n: j + 1 }));
    };
    render();
    check = () => {
      report = checkBlocks(pb, ans);
      render();
      const out: HTMLElement[] = [];
      const f = report.first;
      if (f) {
        const n = 'at' in f ? f.at + 1 : ans.length;
        const reason = f.kind === 'distractor' ? t(T.distractor) + t(f.why) : f.kind === 'early' ? t(T.early) : f.kind === 'unused' ? t(T.unused) : f.kind === 'group' ? t(T.group) : t(T.goal);
        out.push(h('p.ps-why', {}, fmt(T.firstBad, { n }), reason));
      }
      return { pass: report.pass, score: report.score, first: f ? { at: 'at' in f ? f.at : ans.length, kind: f.kind } : undefined, lines: ans.length, out };
    };
  }

  // ── steps (Lamport) ──
  else if (props.mode === 'steps') {
    const pb = props.problem;
    let rows: StepAnswer[] = props.start ? props.start.map((x) => ({ ...x })) : [{ by: 'assume' }];
    let msgs: ({ ok: boolean; msg?: Bi } | undefined)[] = [];
    const kinds: JustKind[] = ['assume', 'def', 'ih', 'step', 'lemma', 'rule', 'algebra'];
    const refsFor = (k: JustKind) => (k === 'def' ? pb.defs : k === 'lemma' ? pb.lemmas : k === 'rule' ? pb.rules : undefined);
    const render = () => {
      body.replaceChildren(h('p.ps-theorem', {}, t(pb.theorem)), h('ol.ps-steps', {}, ...rows.map((r, i) => {
        const stmtSel = h('select', { 'aria-label': `${t(T.stmt)} ${stepLabel(i + 1)}`, 'data-ps': 'stmt', onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; rows[i] = { ...rows[i], stmt: v === '__own' ? undefined : v || undefined, eq: v === '__own' ? rows[i].eq ?? '' : undefined }; msgs = []; render(); } },
          h('option', { value: '' }, '—'),
          ...pb.statements.map((s) => h('option', { value: s.id, selected: r.stmt === s.id }, txt(s.text))),
          h('option', { value: '__own', selected: r.stmt === undefined && r.eq !== undefined }, t(T.own)));
        const own = r.stmt === undefined && r.eq !== undefined
          ? h('input.ps-input', { type: 'text', value: r.eq, placeholder: t(T.ownPh), 'aria-label': t(T.own), spellcheck: 'false', oninput: (e: Event) => { rows[i] = { ...rows[i], eq: (e.target as HTMLInputElement).value }; } })
          : null;
        const bySel = h('select', { 'aria-label': `${t(T.by)} ${stepLabel(i + 1)}`, 'data-ps': 'by', onchange: (e: Event) => { rows[i] = { ...rows[i], by: (e.target as HTMLSelectElement).value as JustKind, ref: undefined }; render(); } },
          ...kinds.filter((k) => k !== 'lemma' || pb.lemmas?.length).filter((k) => k !== 'rule' || pb.rules?.length).filter((k) => k !== 'def' || pb.defs?.length).filter((k) => k !== 'ih' || pb.ih).map((k) => h('option', { value: k, selected: r.by === k }, t(T.kinds[k]))));
        const refs = refsFor(r.by);
        const refSel = refs?.length ? h('select', { 'aria-label': `${t(T.ref)} ${stepLabel(i + 1)}`, 'data-ps': 'ref', onchange: (e: Event) => { rows[i] = { ...rows[i], ref: (e.target as HTMLSelectElement).value }; } },
          h('option', { value: '' }, '—'), ...refs.map((x) => h('option', { value: x.id, selected: r.ref === x.id }, txt(x.text)))) : null;
        const cites = r.by === 'assume' ? null : h('input.ps-cites', { type: 'text', inputmode: 'numeric', value: (r.cites ?? []).join(', '), placeholder: t(T.citesPh), 'aria-label': `${t(T.cites)} ${stepLabel(i + 1)}`, 'data-ps': 'cites', oninput: (e: Event) => { rows[i] = { ...rows[i], cites: (e.target as HTMLInputElement).value.split(/[^\d]+/).filter(Boolean).map(Number) }; } });
        const m = msgs[i];
        return h('li.ps-step', { class: m ? (m.ok ? 'ok' : 'bad') : '' },
          h('span.ps-num', {}, stepLabel(i + 1)),
          h('div.ps-step-main', {}, stmtSel, own),
          h('div.ps-step-just', {}, bySel, refSel, cites,
            h('button.btn.small', { type: 'button', 'aria-label': `${t(T.delStep)} ${stepLabel(i + 1)}`, onclick: () => { rows = rows.filter((_, j) => j !== i); msgs = []; render(); say(t(T.delStep)); } }, '✕')),
          m?.msg ? h('p.ps-why', {}, t(m.msg)) : null);
      })), h('button.btn.small', { type: 'button', 'data-ps': 'add-step', onclick: () => { rows = [...rows, { by: 'step', cites: [] }]; render(); say(stepLabel(rows.length)); } }, t(T.addStep)));
    };
    render();
    check = () => {
      const r = checkSteps(pb, rows);
      msgs = r.steps;
      render();
      const firstBad = r.steps.findIndex((x) => !x.ok);
      return { pass: r.pass, score: r.pass ? 1 : 0, first: firstBad >= 0 ? { at: firstBad, kind: 'step' } : undefined, lines: rows.length, out: r.why ? [h('p.ps-why', {}, t(r.why))] : [] };
    };
  }

  // ── induction (CS103) ──
  else if (props.mode === 'induction') {
    const pb = props.problem;
    const nBase = pb.strong ? 2 : 1;
    const a: InductionAnswer = {
      P: '', v: '', start: NaN, base: Array.from({ length: nBase }, (_, i) => ({ n: NaN, lhs: NaN, rhs: NaN, i })).map(({ n, lhs, rhs }) => ({ n, lhs, rhs })),
      assume: '', goal: '', chain: [{ expr: '', by: 'algebra' }], conclusion: '', ...props.start,
    };
    let report: ReturnType<typeof checkInduction> | null = null;
    const msg = (part: keyof ReturnType<typeof checkInduction>['parts']) => {
      const p = report?.parts[part];
      return p ? h('p', { class: p.ok ? 'ps-ok' : 'ps-why' }, p.ok ? '✓' : t(p.msg ?? T.fail)) : null;
    };
    const input = (val: string | number, set: (v: string) => void, label: string, attrs: Record<string, string> = {}) =>
      h('input.ps-input', { type: 'text', value: Number.isNaN(val) ? '' : String(val), 'aria-label': label, spellcheck: 'false', oninput: (e: Event) => set((e.target as HTMLInputElement).value), ...attrs });
    // A base value may be typed as arithmetic (2^1 - 1, 2**3, (1+1)*3): it is evaluated, and the field keeps what was typed.
    const num = (s: string) => arith(s);
    const raw = new Map<string, string>();
    const keep = (key: string, val: number) => raw.get(key) ?? val;
    const render = () => {
      body.replaceChildren(
        h('p.ps-theorem', {}, t(pb.theorem)),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.ind.p1)), h('p.ps-help', {}, t(T.ind.p1h)), input(a.P, (v) => { a.P = v; }, t(T.ind.p1), { 'data-ps': 'P' }), msg('P')),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.ind.p2)),
          h('label', {}, `${t(T.ind.v)} `, input(a.v, (v) => { a.v = v.trim(); }, t(T.ind.v), { 'data-ps': 'v', size: '3' })),
          h('label', {}, ` ${t(T.ind.start)} `, input(a.start, (v) => { a.start = num(v); }, t(T.ind.start), { 'data-ps': 'start', size: '4', inputmode: 'numeric' })), msg('start')),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.ind.p3)), h('p.ps-help', {}, t(T.ind.p3h)),
          ...a.base.map((b, i) => h('div.ps-base', {},
            h('label', {}, 'n =', input(keep(`n${i}`, b.n), (v) => { raw.set(`n${i}`, v); a.base[i].n = num(v); }, `n ${i + 1}`, { size: '3', 'data-ps': `base-n-${i}` })),
            h('label', {}, `${t(T.ind.lhs)}:`, input(keep(`l${i}`, b.lhs), (v) => { raw.set(`l${i}`, v); a.base[i].lhs = num(v); }, `${t(T.ind.lhs)} ${i + 1}`, { size: '8', 'data-ps': `base-l-${i}` })),
            h('label', {}, `${t(T.ind.rhs)}:`, input(keep(`r${i}`, b.rhs), (v) => { raw.set(`r${i}`, v); a.base[i].rhs = num(v); }, `${t(T.ind.rhs)} ${i + 1}`, { size: '8', 'data-ps': `base-r-${i}` })))), msg('base')),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.ind.p4)),
          h('label.ps-block-label', {}, t(pb.strong ? T.ind.strongAssume : T.ind.assume), input(a.assume, (v) => { a.assume = v; }, t(T.ind.assume), { 'data-ps': 'assume' })), msg('assume'),
          h('label.ps-block-label', {}, t(T.ind.goal), input(a.goal, (v) => { a.goal = v; }, t(T.ind.goal), { 'data-ps': 'goal' })), msg('goal'),
          h('p.ps-help', {}, t(T.ind.chain)),
          h('ol.ps-chain', {}, ...a.chain.map((c, i) => {
            const l = report?.links[i];
            return h('li', { class: l ? (l.ok ? 'ok' : 'bad') : '' },
              i ? '= ' : '', input(c.expr, (v) => { a.chain[i].expr = v; }, `${t(T.ind.chain)} ${i + 1}`, { 'data-ps': `chain-${i}` }),
              i ? h('select', { 'aria-label': `${t(T.by)} ${i + 1}`, 'data-ps': `chain-by-${i}`, onchange: (e: Event) => { a.chain[i].by = (e.target as HTMLSelectElement).value as 'algebra'; } },
                ...(['algebra', 'def', 'ih'] as const).map((k) => h('option', { value: k, selected: c.by === k }, t(T.kinds[k])))) : null,
              l?.msg ? h('p.ps-why', {}, t(l.msg)) : null);
          })),
          h('button.btn.small', { type: 'button', 'data-ps': 'add-link', onclick: () => { a.chain.push({ expr: '', by: 'algebra' }); render(); } }, t(T.ind.addLink)), msg('chain')),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.ind.p5)),
          ...pb.conclusions.map((c) => h('label.ps-radio', {}, h('input', { type: 'radio', name: `ps-concl-${props.id}`, value: c.id, checked: a.conclusion === c.id, onchange: () => { a.conclusion = c.id; } }), ' ', t(c.text))), msg('conclusion')),
      );
    };
    render();
    check = () => {
      report = checkInduction(pb, a);
      render();
      const parts = Object.entries(report.parts);
      const bad = parts.findIndex(([, p]) => !p.ok);
      return { pass: report.pass, score: report.pass ? 1 : parts.filter(([, p]) => p.ok).length / parts.length, first: bad >= 0 ? { at: bad, kind: parts[bad][0] } : undefined, lines: a.chain.length, out: [] };
    };
  }

  // ── fitch ──
  else if (props.mode === 'fitch') {
    const pb = props.problem;
    // The draft of a derivation survives a reload (not in an exam): a learner on a phone lost seven lines to one.
    const draftKey = ctx.exam ? null : `dt.proofsteps.${ctx.lessonId ?? ''}.${props.id}`;
    const loadDraft = (): FitchLine[] | null => {
      if (!draftKey) return null;
      try {
        const v = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
        return Array.isArray(v) && v.every((x) => x && typeof x.formula === 'string' && typeof x.depth === 'number') ? (v as FitchLine[]) : null;
      } catch { return null; }
    };
    const saveDraft = () => { if (draftKey) try { localStorage.setItem(draftKey, JSON.stringify(rows)); } catch { /* storage full or off */ } };
    let rows: FitchLine[] = loadDraft() ?? props.start?.map((x) => ({ ...x })) ?? [...pb.premises.map((p) => ({ depth: 0, formula: p, rule: 'PR' })), { depth: 0, formula: '', rule: '' }];
    let reps: ({ ok: boolean; msg?: Bi } | undefined)[] = [];
    const rules = ['PR', 'AS', ...(pb.rules ?? RULES).map(ruleName)];
    // Quantifier typing is named only where the derivation has quantifiers.
    const quantified = /[∀∃]/.test([...pb.premises, pb.goal].join(' ')) || rules.some((r) => /^[∀∃]|^CQ$/.test(r));
    const rulesHelp = h('details.ps-rules', {}, h('summary', {}, t(T.fitch.rulesTitle)),
      h('ul', {}, ...rules.filter((r) => RULE_HELP[r]).map((r) => h('li', {}, h('strong', {}, r), ` — ${t(RULE_HELP[r])}`))));
    const render = () => {
      body.replaceChildren(
        h('p.ps-theorem', {}, fmt(T.fitch.premises, { p: pb.premises.length ? pb.premises.join(', ') : t(T.fitch.none) }), ' · ', fmt(T.fitch.goal, { g: pb.goal })),
        h('p.ps-help', {}, t(T.fitch.syntaxHelp), quantified ? t(T.fitch.syntaxQ) : ''),
        rulesHelp,
        h('ol.ps-fitch', {}, ...rows.map((r, i) => {
          const m = reps[i];
          return h('li.ps-fline', { class: m ? (m.ok ? 'ok' : 'bad') : '', style: `--depth:${r.depth}`, 'data-line': i + 1 },
            h('span.ps-num', {}, String(i + 1)),
            // The first line of a subproof draws a corner, so two subproofs that follow each other do not merge into one bar.
            h('span.ps-bars', { 'aria-hidden': 'true' }, r.rule === 'AS' && r.depth > 0 ? '│'.repeat(r.depth - 1) + '┌' : '│'.repeat(r.depth)),
            h('input.ps-input.ps-formula', { type: 'text', value: r.formula, 'aria-label': `${t(T.fitch.formula)} ${i + 1}`, spellcheck: 'false', 'data-ps': 'formula', class: r.rule === 'AS' ? 'ps-as' : '', oninput: (e: Event) => { rows[i] = { ...rows[i], formula: (e.target as HTMLInputElement).value }; saveDraft(); } }),
            h('select', { 'aria-label': `${t(T.fitch.rule)} ${i + 1}`, 'data-ps': 'rule', onchange: (e: Event) => { rows[i] = { ...rows[i], rule: (e.target as HTMLSelectElement).value }; saveDraft(); } },
              h('option', { value: '' }, '—'), ...rules.map((x) => h('option', { value: x, selected: ruleName(r.rule) === x, title: RULE_HELP[x] ? t(RULE_HELP[x]) : undefined }, x))),
            h('input.ps-cites', { type: 'text', value: r.cites ?? '', placeholder: '1, 3–5', 'aria-label': `${t(T.fitch.cites)} ${i + 1}`, 'data-ps': 'fcites', oninput: (e: Event) => { rows[i] = { ...rows[i], cites: (e.target as HTMLInputElement).value }; saveDraft(); } }),
            h('button.btn.small', { type: 'button', 'aria-label': `${t(T.fitch.del)} ${i + 1}`, onclick: () => { rows = rows.filter((_, j) => j !== i); reps = []; saveDraft(); render(); say(t(T.fitch.del)); } }, '✕'),
            m?.msg ? h('p.ps-why', {}, t(m.msg)) : null);
        })),
        h('div.ps-toolbar', {},
          h('button.btn.small', { type: 'button', 'data-ps': 'fline', onclick: () => addLine(0) }, t(T.fitch.addLine)),
          h('button.btn.small', { type: 'button', 'data-ps': 'fopen', onclick: () => addLine(1) }, t(T.fitch.openSub)),
          h('button.btn.small', { type: 'button', 'data-ps': 'fclose', onclick: () => addLine(-1) }, t(T.fitch.closeSub)),
          // Rules such as ∨E need two subproofs side by side: this button opens the second one at the same depth.
          (rows[rows.length - 1]?.depth ?? 0) > 0 ? h('button.btn.small', { type: 'button', 'data-ps': 'fnext', onclick: () => addLine(0, true) }, t(T.fitch.nextSub)) : null));
    };
    const addLine = (d: number, sibling = false) => {
      // An empty last line (as in a starting template) becomes the new line instead of staying above it as a gap.
      const last = rows[rows.length - 1];
      const blank = (d !== 0 || sibling) && !!last && !last.formula.trim() && !last.rule && !last.cites;
      const base = blank ? rows.slice(0, -1) : rows;
      const depth = Math.max(0, (base[base.length - 1]?.depth ?? 0) + d);
      rows = [...base, { depth, formula: '', rule: d === 1 || sibling ? 'AS' : '' }];
      reps = [];
      saveDraft();
      render();
      (body.querySelector(`[data-line="${rows.length}"] input`) as HTMLInputElement | null)?.focus();
      say(`${t(T.fitch.formula)} ${rows.length}`);
    };
    render();
    check = () => {
      const r = checkFitch(pb, rows.filter((x) => x.formula.trim() || x.rule));
      reps = r.lines;
      render();
      const bad = r.lines.findIndex((x) => !x.ok);
      return { pass: r.pass, score: r.pass ? 1 : 0, first: bad >= 0 ? { at: bad, kind: 'line' } : undefined, lines: rows.length, out: r.why ? [h('p.ps-why', {}, t(r.why))] : [] };
    };
  }

  // ── find the error ──
  else {
    const pb = props.problem;
    let step = -1;
    let reason = '';
    let text = '';
    render();
    function render() {
      body.replaceChildren(
        h('p.ps-theorem', {}, t(pb.claim)),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.fe.which)),
          h('ol.ps-fe', {}, ...pb.steps.map((s, i) => h('li', {}, h('label.ps-radio', {}, h('input', { type: 'radio', name: `ps-fe-${props.id}`, value: i, checked: step === i, 'data-ps': `fe-step-${i}`, onchange: () => { step = i; } }), ' ', txt(s)))))),
        h('fieldset.ps-part', {}, h('legend', {}, t(T.fe.why)),
          ...pb.reasons.map((r) => h('label.ps-radio', {}, h('input', { type: 'radio', name: `ps-fer-${props.id}`, value: r.id, checked: reason === r.id, 'data-ps': `fe-reason-${r.id}`, onchange: () => { reason = r.id; text = ''; } }), ' ', t(r.text))),
          pb.keys ? h('label.ps-block-label', {}, t(T.fe.own), h('input.ps-input', { type: 'text', value: text, 'aria-label': t(T.fe.own), 'data-ps': 'fe-text', oninput: (e: Event) => { text = (e.target as HTMLInputElement).value; if (text) reason = ''; } })) : null));
    }
    check = () => {
      const r = checkFindError(pb, { step, reason: reason || undefined, text: text || undefined });
      const out: HTMLElement[] = [];
      if (!r.stepOk) out.push(h('p.ps-why', {}, t(T.fe.stepWrong)));
      else if (!r.reasonOk) out.push(h('p.ps-why', {}, t(T.fe.reasonWrong), r.why ? ` ${t(r.why)}` : ''));
      else out.push(h('p.ps-explain', {}, t(pb.explain)));
      return { pass: r.pass, score: r.pass ? 1 : r.stepOk ? 0.5 : 0, first: r.stepOk ? undefined : { at: step, kind: 'step' }, lines: pb.steps.length, out };
    };
  }

  const passedGoals = new Set<string>();
  function goals(): ProofGoal[] {
    return props.goals ?? [{ id: props.problem.id, label: bi('Доказательство проверено и верно', 'The proof is checked and correct'), check: { when: `proofsteps.passed has '${props.problem.id}'` } }];
  }

  function verdictText(pass: boolean): string {
    if (props.mode === 'finderror') return t(pass ? T.fePass : T.feFail);
    return t(pass ? T.pass : T.fail);
  }

  function doCheck(): void {
    const r = check();
    state.attempts++;
    state.pass = r.pass;
    state.score = Math.round(r.score * 1000) / 1000;
    state.first = r.first;
    state.lines = r.lines;
    if (r.pass && !state.passed.includes(props.problem.id)) state.passed.push(props.problem.id);
    verdict.replaceChildren(h('p', { class: r.pass ? 'ps-ok' : 'ps-fail' }, `${r.pass ? '✓' : '⨯'} ${verdictText(r.pass)}`), ...(ctx.exam ? [] : r.out));
    ctx.record({ kind: 'x.proofsteps.check', problem: props.problem.id, mode: props.mode, pass: r.pass, score: state.score });
    report();
  }

  function report(): void {
    const facts = proofFacts(machineId, { ...state, passed: [...state.passed] });
    ctx.reportFacts?.({ [machineId]: facts });
    const gs = goals();
    for (const g of gs) if (evaluateCheck(g.check, facts).pass) passedGoals.add(g.id);
    goalsBox.replaceChildren();
    if (props.goals?.length) goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g) => h('li', { class: passedGoals.has(g.id) ? 'done' : '' }, `${passedGoals.has(g.id) ? '✓' : '○'} ${t(g.label)}`))));
    if (gs.length && gs.every((g) => passedGoals.has(g.id))) ctx.complete();
  }

  report();

  return {
    dispose() { root.remove(); },
    describe() { return `${props.title ? t(props.title) : props.problem.id}. ${state.attempts ? verdictText(state.pass) : ''}`; },
  };
}

function hash(s: string | number): number {
  let x = 2166136261;
  for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return x >>> 0;
}
