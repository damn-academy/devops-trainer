// Helpers of the csmath lessons, shared by all module packages.
//
// - Text: `text`, `howto`, `history` (a «where the idea came from» portion
//   that the intermediate and experienced levels see folded), `more`
//   (secondary material under «Подробнее»). Lessons with formulas set
//   `math: true`, and then `$…$` in text is typeset with KaTeX.
// - Answers: `math` builds a quiz item of kind `math` (engine/mathcheck);
//   `task` puts a mathcheck widget into a lesson; `formula` shows a displayed
//   formula. Generators live in `m<NN>/problems/*.ts` and export
//   `generators`, so the engine's tests run each on 1000 seeds and compare
//   the reference with SymPy.
// - Proofs: `proof` puts a proofsteps widget into a lesson. Every problem a
//   lesson or exam uses is also exported in the module's `_PROOFS` list with
//   its reference answer and wrong answers, and the course test runs them
//   through the engine (tests/csmath-content.test.ts).
// - Code: the shared runner (engine/code) with the CsTask of csintro: tests
//   as data, reference solutions that must pass and wrong ones that must fail.
// - Quiz: `mcq`, `options`, `quiz`.
// - Exams: `mathTask` (a quiz task of kind `math`), `proofTask` and
//   `codeTask` (tasks of kind `real` judged on the facts of their editor in
//   the exam widget `csmath.exam`), and `examTab` for that widget.
// - Living models: `scene` registers a scene of the deep kit, `plane` a model
//   of the coordinate plane (engine/plane), both as csmath explainers;
//   `model` puts one into a lesson with its «how to use» panel.

import { bi, type Bi } from '../../core/i18n';
import type { Exam, ExamTask, ExplainerReg, ExplainerSection, Level, MathItem, QuizItem, QuizOption, Section, TextSection } from '../../core/types';
import type { MathGenerator } from '../../engine/mathcheck/gen';
import type { MathSpec } from '../../engine/mathcheck/spec';
import type { MathcheckProps } from '../../engine/mathcheck/widget';
// A `math` quiz item draws the formula field of engine/mathcheck, whose styles come with the
// mathcheck widget; in a lesson without a mathcheck task the field had no styles and collapsed
// to a small square (persona rerun, 01.01.2027), so every csmath lesson loads them.
import '../../engine/mathcheck/mathcheck.css';
import type { BlocksProblem } from '../../engine/proofsteps/blocks';
import type { FindErrorAnswer, FindErrorProblem } from '../../engine/proofsteps/finderror';
import type { FitchLine, FitchProblem } from '../../engine/proofsteps/fitch';
import type { InductionAnswer, InductionProblem } from '../../engine/proofsteps/induction';
import type { StepAnswer, StepsProblem } from '../../engine/proofsteps/steps';
import type { ProofstepsProps } from '../../engine/proofsteps/widget';
import { planeExplainer, type PlaneModel } from '../../engine/plane/model';
import { shuffle } from '../../engine/quiz/shuffle';
import { editorProps, type CsTask } from '../csintro/shared';
import { mountScene, type Scene } from '../deep/explainers/kit';
import type { CsmathExamProps, ExamEditor } from './exam-widget';

export { code, editorProps, starters, taskOf, type CsTask } from '../csintro/shared';

// ── text ──

/** Superscript characters for display text, where «^» would show as a raw caret. */
const SUP: Record<string, string> = Object.fromEntries([...'0123456789+-−=()abcdefghijklmnoprstuvwxyzABDEGHIJKLMNOPRTUVWφ'].map((c, i) => [c, [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂᵠ'][i]]));

/** An exponent written as a superscript: sup(12) = '¹²', sup(-3) = '⁻³', sup('2k+1') = '²ᵏ⁺¹'. Spaces are dropped. */
export function sup(x: string | number | bigint): string {
  const s = String(x).replace(/\s+/g, '');
  const out = [...s].map((c) => SUP[c]);
  if (out.some((c) => c === undefined)) throw new Error(`sup: no superscript for a character of «${s}»`);
  return out.join('');
}

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: Bi): TextSection => ({ id, kind: 'text', step, body: bi(ru, en), ...(title ? { title } : {}) });

/** The «how to use» panel of a model or an editor: the interface's font, not the lesson's (CLAUDE.md, explainers). */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', role: 'howto', title: bi('Как пользоваться', 'How to use it'), body: bi(ru, en) });

/** A «where the idea came from» portion (plan §5.0): open for beginners, a one-line summary plus the full text folded for the other levels. */
export function history(id: string, title: Bi, summary: Bi, body: Bi): Section[] {
  return [
    { id, kind: 'text', step: 'explain', title, body, levels: ['beginner'] },
    { id: `${id}-short`, kind: 'text', step: 'explain', title, body: summary, levels: ['intermediate', 'experienced'] },
    { id: `${id}-full`, kind: 'text', step: 'explain', title: bi('Подробнее об этой истории', 'More about this story'), body, levels: ['intermediate', 'experienced'], detail: true },
  ];
}

/** Secondary material: rendered folded under «Подробнее», not needed to complete the lesson. */
export function more(...parts: (Section | Section[])[]): Section[] {
  return parts.flat().map((s) => ({ ...s, detail: true }));
}

/** A section only some levels see (the beginner's worked example, the experienced learner's challenge). */
export function only(levels: Level[], ...parts: (Section | Section[])[]): Section[] {
  return parts.flat().map((s) => ({ ...s, levels }));
}

// ── answers ──

/** A quiz item of kind `math`: a fixed spec or a generator. */
export function math(id: string, prompt: Bi, spec: MathSpec | MathGenerator, extra: { explain?: Bi; concepts?: string[]; key?: boolean; keyboard?: MathItem['keyboard'] } = {}): MathItem {
  const isGen = 'generate' in spec;
  return { id, kind: 'math', prompt, ...(isGen ? { gen: spec } : { spec }), ...extra };
}

/** A mathcheck task in a lesson. */
export function task(props: MathcheckProps, o: { step?: Section['step']; levels?: Level[] } = {}): Section {
  return { id: props.id, kind: 'widget', step: o.step ?? 'practice', widget: 'mathcheck', props, ...(o.levels ? { levels: o.levels } : {}) };
}

/**
 * A displayed formula, written as a text section with $$…$$: a text section counts once it is
 * seen, while the `formula` widget never reported itself done, so a lesson with a formula stayed
 * open with «Осталось пройти: задание» after every task (persona rerun, 01.01.2027).
 */
export function formula(id: string, tex: string, caption?: Bi): TextSection {
  // The caption comes first: the list «Осталось пройти» names a section by its first words, and raw TeX told nothing.
  const body = (c?: string) => `${c ? `${c}.\n\n` : ''}$$${tex}$$`;
  return { id, kind: 'text', step: 'explain', body: caption ? { ru: body(caption.ru), en: body(caption.en) } : bi(body(), body()) };
}

// ── proofs ──

/**
 * A proof problem with the answers the course test runs through the engine:
 * `right` answers must pass and `wrong` ones must fail. The mode tells the
 * test which checker to use.
 */
export type ProofCase =
  | { mode: 'blocks'; problem: BlocksProblem; right: string[][]; wrong: string[][] }
  | { mode: 'steps'; problem: StepsProblem; right: StepAnswer[][]; wrong: StepAnswer[][] }
  | { mode: 'induction'; problem: InductionProblem; right: InductionAnswer[]; wrong: InductionAnswer[] }
  | { mode: 'fitch'; problem: FitchProblem; right: FitchLine[][]; wrong: FitchLine[][] }
  | { mode: 'finderror'; problem: FindErrorProblem; right: FindErrorAnswer[]; wrong: FindErrorAnswer[] };

/** The widget props of a proof case. */
export function proofProps(c: ProofCase, id: string, title: Bi, prompt?: Bi): ProofstepsProps {
  return { id, title, ...(prompt ? { prompt } : {}), mode: c.mode, problem: c.problem } as ProofstepsProps;
}

/** A proofsteps widget in a lesson. */
export function proof(sectionId: string, c: ProofCase, title: Bi, prompt?: Bi, o: { step?: Section['step']; levels?: Level[] } = {}): Section {
  return { id: sectionId, kind: 'widget', step: o.step ?? 'practice', widget: 'proofsteps', props: proofProps(c, sectionId, title, prompt), ...(o.levels ? { levels: o.levels } : {}) };
}

// ── quiz ──

/** Options of a single-answer item: the first is correct, the rest carry why they are wrong. */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [txt, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: txt, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * The quiz shows options in a deterministic shuffle keyed by the item id
 * (engine/quiz/shuffle.ts), which depends only on the id and the number of
 * options. The source order is arranged so that the correct option lands on
 * the screen in a slot chosen from the id, which spreads the right answers
 * over all slots across the course (tests/quiz-position-balance.test.ts).
 */
function spread(id: string, opts: QuizOption[]): QuizOption[] {
  const n = opts.length;
  if (n < 2) return opts;
  let h = 0;
  for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const slot = h % n;
  const perm = shuffle([...Array(n).keys()], id);
  const right = opts.find((o) => o.correct)!;
  const rest = opts.filter((o) => o !== right);
  const out: QuizOption[] = [];
  for (let i = 0; i < n; i++) out.push(i === perm[slot] ? right : rest.shift()!);
  return out;
}

export const mcq = (id: string, prompt: Bi, opts: QuizOption[], extra: { explain?: Bi; concepts?: string[]; key?: boolean } = {}): QuizItem => ({ id, kind: 'mcq', prompt, options: spread(id, opts), ...extra });

/** A quiz of bank items or inline items after the part they ask about. */
export const quiz = (id: string, items: (string | QuizItem)[], title?: Bi): Section => ({ id, kind: 'quiz', step: 'exit', items, ...(title ? { title } : {}) });

// ── exams ──

interface TaskOpts {
  weight: number;
  critical?: boolean;
  beyond?: boolean;
  pool?: string;
}

const flags = (o: TaskOpts) => ({ weight: o.weight, ...(o.critical ? { critical: true } : {}), ...(o.beyond ? { beyond: true } : {}), ...(o.pool ? { pool: o.pool } : {}) });

/** A math answer as an exam task: the same check as in a lesson, the explanation only in the results. */
export function mathTask(id: string, item: MathItem, o: TaskOpts): ExamTask {
  return { id, ...flags(o), kind: 'quiz', item };
}

/** A proof or program solved in the exam widget, judged by its editor's facts. */
export interface ExamWork {
  task: ExamTask;
  editor: [string, ExamEditor];
}

export function proofTask(id: string, c: ProofCase, title: Bi, prompt: Bi, o: TaskOpts & { concepts?: string[] }): ExamWork {
  return {
    task: { id, ...flags(o), kind: 'real', real: { prompt, ...(o.concepts ? { concepts: o.concepts } : {}), goals: [{ id: 'pass', on: id, label: bi(`Доказательство «${title.ru}» принято проверкой`, `The proof “${title.en}” passes the check`), check: { when: `proofsteps.passed has '${c.problem.id}'` } }] } },
    editor: [id, { kind: 'proof', props: proofProps(c, id, title) }],
  };
}

export function codeTask(id: string, t: CsTask, prompt: Bi, o: TaskOpts & { concepts?: string[] }): ExamWork {
  return {
    task: { id, ...flags(o), kind: 'real', real: { prompt, ...(o.concepts ? { concepts: o.concepts } : {}), goals: [{ id: 'pass', on: id, label: bi(`Программа «${t.title.ru}» проходит проверку`, `The program “${t.title.en}” passes the check`), check: { when: `code.passed has '${t.id}'` } }] } },
    editor: [id, { kind: 'code', props: editorProps(t, false) }],
  };
}

/** The exam widget with an editor for each proof and code task. */
export function examTab(works: ExamWork[]): NonNullable<Exam['inTab']> | undefined {
  if (!works.length) return undefined;
  return {
    widget: 'csmath.exam',
    props: { editors: Object.fromEntries(works.map((w) => w.editor)) } satisfies CsmathExamProps,
    how: [
      bi('Числовые ответы и формулы вы вписываете в карточки заданий. Поле формулы и обычное текстовое поле служат для одного и того же ответа, поэтому заполните любое из них.', 'Type numeric answers and formulas into the task cards. The formula field and the plain text field hold the same answer, so fill in either of them.'),
      bi('Доказательства и программы вы пишете в редакторах над списком заданий. Нажмите «Проверить», когда решение готово: проверка сообщит только, принято ли решение, а подробный разбор появится в итогах попытки.', 'Write proofs and programs in the editors above the list of tasks. Press Check when a solution is ready: the check says only whether it is accepted, and the full review appears in the results of the attempt.'),
      bi('Справочник курса открыт на всё время экзамена: в нём собраны определения и теоремы пройденных модулей.', 'The course handbook is open for the whole exam: it holds the definitions and theorems of the modules you have passed.'),
    ],
  };
}

// ── living models ──

/** A scene of the deep kit (deep/explainers/kit.ts) as an explainer of this course. */
export function scene<S>(sc: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: sc.id, title: sc.title, block: 'csmath', summary: sc.summary, ...(concepts ? { concepts } : {}), mount: (el, ctx) => mountScene(sc, el, ctx) };
}

/** A model of the coordinate plane (engine/plane) as an explainer of this course. */
export function plane<S>(m: PlaneModel<S>, concepts?: string[]): ExplainerReg {
  return { ...planeExplainer(m), ...(concepts ? { concepts } : {}) };
}

/** A living model in a lesson, with its «how to use» panel attached above it. */
export function model(id: string, explainer: string, how: Bi, caption?: Bi, o: { step?: Section['step']; params?: ExplainerSection['params'] } = {}): Section {
  return { id, kind: 'explainer', step: o.step ?? 'look', explainer, howto: how, ...(caption ? { caption } : {}), ...(o.params ? { params: o.params } : {}) };
}

/** The closing callout of a final lesson with the button to the module exam. */
export function toExam(id: string, exam: string, ru: string, en: string): Section {
  return { id, kind: 'callout', tone: 'note', title: bi('Экзамен модуля', 'The module exam'), body: bi(ru, en), action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: `#/exam/${exam}` } };
}
