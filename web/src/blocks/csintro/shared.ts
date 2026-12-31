// Helpers of the csintro lessons, shared by all module packages.
//
// - Text: `text`, `howto`, `history` (a «where it came from» section that the
//   intermediate and experienced levels see folded), `more` (secondary
//   material under «Подробнее»).
// - Code: a CsTask is one editor of the shared runner (engine/code) with its
//   tests as data and the reference and wrong solutions the course test runs
//   through the Node twin (tests/csintro-content.test.ts): every `pass`
//   solution must pass, every `fail` solution and the starter must fail.
//   `code(sectionId, task)` puts it into a lesson.
// - Quiz: `mcq`, `options`, `predict` (a "what will this program print?"
//   item whose reference output comes from running the program), `quiz`.
// - Exams: `examTask` turns a CsTask into an exam task judged on the facts of
//   its editor in the exam widget `code.exam`; `examTab` builds that widget.
// - Placement: `placeCode` turns a CsTask into a practical placement task
//   solved in its own editor; `placeWidget` does the same for any engine
//   widget (`tm`, `lambda`) whose props carry a task. Put the CsTask into the
//   module's _TASKS as well, so the course test runs its solutions.
// - Living models: `scene` registers a scene of the deep kit as a csintro
//   explainer.

import { bi, type Bi } from '../../core/i18n';
import type { ConceptId, ExamTask, Exam, ExplainerReg, Level, PlacementTask, QuizItem, QuizOption, Section, TextSection } from '../../core/types';
import type { CodeExamProps } from '../../engine/code/exam-widget';
import type { CodeTask, Limits, TestSpec } from '../../engine/code/types';
import type { CodeGoal, CodeWidgetProps } from '../../engine/code/widget';
import { mountScene, type Scene } from '../deep/explainers/kit';

/** A practice text of this course always states the task of the quiz, editor or model after it, so it is a `lead`, not a written task. */
export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: Bi): TextSection => ({ id, kind: 'text', step, body: bi(ru, en), ...(step === 'practice' ? { lead: true } : {}), ...(title ? { title } : {}) });

/** The «how to use» panel of a model or an editor: the interface's font, not the lesson's (CLAUDE.md, explainers). */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', role: 'howto', title: bi('Как пользоваться', 'How to use it'), body: bi(ru, en) });

/** A «where it came from» section (plan §3.7): a one-line summary in the lesson and the full story folded under «Подробнее»,
 * on every level. Open for beginners, the story stood as two to four screens of dates and names between the model and the
 * task, and the teen persona left lessons 3, 12 and 16 there (persona rounds of 01.01.2027). */
export function history(id: string, title: Bi, summary: Bi, body: Bi): Section[] {
  return [
    { id: `${id}-short`, kind: 'text', step: 'explain', title, body: summary },
    { id: `${id}-full`, kind: 'text', step: 'explain', title: bi('Подробнее об этой истории', 'More about this story'), body, detail: true },
  ];
}

/** Secondary material: rendered folded under «Подробнее», not needed to complete the lesson. */
export function more(...parts: (Section | Section[])[]): Section[] {
  return parts.flat().map((s) => ({ ...s, detail: true }));
}

// ── code ──

export interface CsTask {
  /** The editor id; unique in the course, because exam editors keep their code under it. */
  id: string;
  title: Bi;
  prompt: Bi;
  /** One text, or one per page language when the starter has comments or strings for the reader. */
  starter: string | Bi;
  /** Absent for a playground: the section counts as done after a run without an error. */
  tests?: TestSpec[];
  /** Correct solutions written differently; each must pass. */
  pass?: string[];
  /** Typical wrong solutions; each must fail on a test of its own, never on a broken task. */
  fail?: string[];
  /** The starter may pass (a "run it" or "predict, then run" editor whose task is already solved). */
  starterPasses?: boolean;
  stdin?: string[];
  trace?: 'simple' | 'full' | false;
  goals?: CodeGoal[];
  layers?: string[];
  readOnly?: boolean;
  /** Time of one run or one call; a short limit makes an endless loop show up in seconds, not after the default five per call. */
  limits?: Limits;
  /** Time of the whole check. */
  totalMs?: number;
}

/** Every variant of a starter (both page languages when it has two). */
export const starters = (t: CsTask): string[] => (typeof t.starter === 'string' ? [t.starter] : [t.starter.ru, t.starter.en]);

export const taskOf = (t: CsTask): CodeTask | undefined => (t.tests ? { id: t.id, lang: 'python', tests: t.tests, ...(t.layers ? { layers: t.layers } : {}), ...(t.limits ? { limits: t.limits } : {}), ...(t.totalMs ? { totalMs: t.totalMs } : {}) } : undefined);

export function editorProps(t: CsTask, trace: CsTask['trace'] = t.trace ?? 'simple'): CodeWidgetProps {
  const task = taskOf(t);
  return {
    id: t.id,
    lang: 'python',
    title: t.title,
    prompt: t.prompt,
    starter: t.starter,
    ...(task ? { task } : {}),
    ...(t.goals ? { goals: t.goals } : {}),
    ...(t.stdin ? { stdin: t.stdin } : {}),
    ...(t.layers ? { layers: t.layers } : {}),
    ...(t.readOnly ? { readOnly: true } : {}),
    ...(t.limits ? { limits: t.limits } : {}),
    trace,
  };
}

/** An editor in a lesson. */
export function code(id: string, t: CsTask, o: { step?: Section['step']; levels?: Level[] } = {}): Section {
  return { id, kind: 'widget', step: o.step ?? 'try', widget: 'code', props: editorProps(t), ...(o.levels ? { levels: o.levels } : {}) };
}

// ── quiz ──

/** Options of a single-answer item: the first is correct, the rest carry why they are wrong. */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [txt, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: txt, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

export const mcq = (id: string, prompt: Bi, opts: QuizOption[], extra: { explain?: Bi; concepts?: string[]; key?: boolean } = {}): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, ...extra });

/**
 * "What will this program print?" The answer is compared with what Python
 * really prints for `src` (the shared runner); with `opts`, a choice whose
 * correct option the course test checks against the real output.
 */
export const predict = (id: string, prompt: Bi, src: string, extra: { options?: QuizOption[]; explain?: Bi; concepts?: string[]; stdin?: string[]; key?: boolean } = {}): QuizItem => {
  const { stdin, ...rest } = extra;
  return { id, kind: 'predict-output', prompt, command: '', program: { lang: 'python', src, ...(stdin ? { stdin } : {}) }, ...rest };
};

/** A quiz of bank items right after the part they ask about. */
export const quiz = (id: string, items: string[], title?: Bi): Section => ({ id, kind: 'quiz', step: 'exit', items, ...(title ? { title } : {}) });

// ── exams ──

/** A code task of a module exam: solved in its editor of the exam widget, judged by the editor's facts. */
export function examTask(t: CsTask, o: { id?: string; weight: number; critical?: boolean; beyond?: boolean; pool?: string; prompt: Bi; concepts?: string[]; solutionTokens?: string[] }): ExamTask {
  return {
    id: o.id ?? t.id,
    weight: o.weight,
    ...(o.critical ? { critical: true } : {}),
    ...(o.beyond ? { beyond: true } : {}),
    ...(o.pool ? { pool: o.pool } : {}),
    kind: 'real',
    real: {
      prompt: o.prompt,
      ...(o.concepts ? { concepts: o.concepts } : {}),
      ...(o.solutionTokens ? { solutionTokens: o.solutionTokens } : {}),
      goals: [{ id: 'pass', on: t.id, label: bi(`Решение в редакторе «${t.title.ru}» проходит проверку`, `The solution in the editor “${t.title.en}” passes the check`), check: { when: `code.passed has '${t.id}'` } }],
    },
  };
}

/** The exam widget with an editor for each code task; exam task ids are the editor ids. */
export function examTab(tasks: CsTask[]): NonNullable<Exam['inTab']> {
  const editors: CodeExamProps['editors'] = Object.fromEntries(tasks.map((t) => [t.id, editorProps(t, false)]));
  return {
    widget: 'code.exam',
    props: { editors } satisfies CodeExamProps,
    how: [
      bi('Каждое задание с кодом решается в своём редакторе в блоке над списком заданий.', 'Each code task is solved in its own editor in the block above the list of tasks.'),
      bi('Запускайте программу сколько угодно раз, а когда решение готово, нажмите «Проверить»: результат проверки появится в карточке задания.', 'Run the program as many times as you like, and when the solution is ready, press Check: the result appears in the task’s card.'),
      bi('Встроенную справку Python можно вызвать в самом редакторе: команда `help(abs)` печатает описание функции `abs`.', 'You can call Python’s built-in help in the editor itself: `help(abs)` prints the description of the function `abs`.'),
    ],
  };
}

// ── placement ──

export interface PlaceOpts {
  id?: string;
  level: Level;
  key: boolean;
  concepts: ConceptId[];
  variant?: number;
}

/** A practical placement task in any engine widget; it counts when the widget completes (all its goals pass). */
export function placeWidget(id: string, widget: string, props: unknown, prompt: Bi, o: Omit<PlaceOpts, 'id'>): PlacementTask {
  return { id, kind: 'widget', widget, props, prompt, level: o.level, key: o.key, concepts: o.concepts, ...(o.variant !== undefined ? { variant: o.variant } : {}) };
}

/** A code task of the placement check, solved in its own editor without the tracer and judged by its hidden tests. */
export function placeCode(t: CsTask, o: PlaceOpts): PlacementTask {
  if (!t.tests) throw new Error(`placement task ${t.id} has no tests`);
  return placeWidget(o.id ?? t.id, 'code', editorProps(t, false), t.prompt, o);
}

// ── living models ──

/** A scene of the deep kit (deep/explainers/kit.ts) as an explainer of this course. */
export function scene<S>(sc: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: sc.id, title: sc.title, block: 'csintro', summary: sc.summary, ...(concepts ? { concepts } : {}), mount: (el, ctx) => mountScene(sc, el, ctx) };
}
