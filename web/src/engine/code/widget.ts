// The widget `code`: an editor with Run, Step by step, Stop, Reset and
// Check over the shared runner of the tab. A lesson section:
//
//   { kind: 'widget', id: 'try-sum', widget: 'code', props: {
//       id: 'sum', lang: 'python', starter: 'def digit_sum(n):\n    ...',
//       task: { id: 'sum', lang: 'python', tests: [ … ] } } }
//
// The widget reports its facts (facts.ts) through ctx.reportFacts, judges
// its goals on them like every lab of the platform, keeps the learner's
// code in IndexedDB (store.ts) and explains errors in the page language
// (errors.ts). Without `task` it is a playground: the section counts as
// done after the first run that ends without an error.

import { evaluateCheck } from '../../core/check';
import { h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { renderInline, renderMd } from '../../core/markdown';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { createEditor, type CodeEditor } from './editor';
import { explain } from './errors';
import { codeFacts, type CodeState } from './facts';
import { tabRunner } from './host';
import { panelOf, type PanelEvents } from './panels';
import { L as RL, renderReport, reportSummary } from './report-view';
import { attemptSeed } from './rng';
import { loadProject, saveProject } from './store';
import { inlineRepr, lineRuns, renderStep, runsTable, traceTable, unreachedLines } from './tracer-view';
import type { CheckReport, CodeTask, ErrInfo, LangId, Limits, RunResult, Trace, TraceStep } from './types';
import './code.css';

export interface CodeGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface CodeWidgetProps {
  /** The editor's id inside the lesson: the key of the saved project and of the facts machine. */
  id: string;
  lang: LangId;
  /** Heading of the task over the editor. */
  title?: Bi;
  /** The task's statement in markdown, shown over the editor. */
  prompt?: Bi;
  /** Languages the learner can switch between; each has its own starter, task and saved text. */
  langs?: LangId[];
  /**
   * The starting code: one text, a text per page language ({ ru, en }: the
   * comments and the strings a beginner reads are in the lesson's language),
   * or either of them per programming language.
   */
  starter: Starter | Partial<Record<LangId, Starter>>;
  /** Tests of the task; absent for a playground. */
  task?: CodeTask | Partial<Record<LangId, CodeTask>>;
  /** Goals over the facts; by default one goal: the task's check passes. */
  goals?: CodeGoal[];
  /** Lines for input() when the page cannot ask interactively (no shared memory). */
  stdin?: string[];
  /** The step tracer: values in the frame (simple) or objects and references (full); false hides the button. */
  trace?: 'simple' | 'full' | false;
  limits?: Limits;
  layers?: string[];
  /** Files of the task put into the program's file system before each run (plan §10.1: «файлы задания кладутся в файловую систему до запуска»). */
  files?: Record<string, string>;
  /** Panels of course layers to show under the editor (panels.ts). */
  panels?: string[];
  /** Props given to the panels. */
  panelProps?: unknown;
  /** The facts machine id (default: the editor id). */
  machine?: string;
  readOnly?: boolean;
}

const T = {
  run: bi('Запустить', 'Run'),
  step: bi('По шагам', 'Step by step'),
  stop: bi('Стоп', 'Stop'),
  reset: bi('Сбросить', 'Reset'),
  check: bi('Проверить', 'Check'),
  lang: bi('Язык', 'Language'),
  editor: bi('Редактор кода', 'Code editor'),
  keys: bi('Tab в редакторе делает отступ. Чтобы перейти от редактора к кнопкам с клавиатуры, нажмите Esc, затем Tab. Ctrl+Enter запускает программу.', 'Tab in the editor indents. To move from the editor to the buttons with the keyboard, press Esc, then Tab. Ctrl+Enter runs the program.'),
  keysTouch: bi('Новая строка начинается с тем же отступом, что и предыдущая. Чтобы убрать отступ, нажмите «⇤», а чтобы добавить его, нажмите «⇥».', 'A new line starts with the same indent as the line before. To remove an indent, press “⇤”; to add one, press “⇥”.'),
  outdent: bi('Убрать отступ', 'Remove indent'),
  indent: bi('Добавить отступ', 'Add indent'),
  checkOutput: bi('Это вывод обычного запуска программы, а результат проверки показан ниже.', 'This is the output of an ordinary run of the program; the result of the check is below.'),
  loading: bi('Загружаю интерпретатор {lang}: редактор уже работает, запуск начнётся, как только он загрузится.', 'Loading the {lang} interpreter: the editor already works, and the run starts as soon as it loads.'),
  loaded: bi('Интерпретатор {lang} загружен за {s} с.', 'The {lang} interpreter loaded in {s} s.'),
  loadFailed: bi('Интерпретатор не загрузился: {msg}. Обновите страницу или проверьте соединение.', 'The interpreter did not load: {msg}. Reload the page or check the connection.'),
  output: bi('Вывод', 'Output'),
  noOutput: bi('Программа ничего не напечатала.', 'The program printed nothing.'),
  onlyDefined: bi('Программа только объявила функцию {name} и ни разу её не вызвала, поэтому ничего не напечатала. Допишите внизу без отступа строку print({name}(...)), а в скобках укажите аргументы.', 'The program only defined the function {name} and never called it, so it printed nothing. Add a line print({name}(...)) at the bottom without an indent, with the arguments in the brackets.'),
  running: bi('Программа работает…', 'The program is running…'),
  checking: bi('Проверяю решение…', 'Checking the solution…'),
  finished: bi('Программа завершилась за {ms} мс.', 'The program finished in {ms} ms.'),
  inputLabel: bi('Программа ждёт ввода: напечатайте строку и нажмите Enter', 'The program waits for input: type a line and press Enter'),
  stdinLabel: bi('Строки для input(), по одной в строке', 'Lines for input(), one per line'),
  errorAt: bi('Ошибка в строке {line}', 'Error on line {line}'),
  error: bi('Ошибка', 'Error'),
  rawError: bi('Сообщение Python целиком (по-английски)', 'Python’s full message'),
  trace: bi('Шаги программы', 'Steps of the program'),
  prev: bi('Шаг назад', 'Step back'),
  next: bi('Шаг вперёд', 'Step forward'),
  first: bi('К началу', 'To the start'),
  last: bi('К концу', 'To the end'),
  stepOf: bi('Шаг {i} из {n}', 'Step {i} of {n}'),
  truncated: bi('Запись оборвалась на {n} шагах: дальше программа шла без записи.', 'The recording stopped at {n} steps: the program went on without it.'),
  modeFull: bi('Объекты и ссылки', 'Objects and references'),
  modeSimple: bi('Значения в кадре', 'Values in the frame'),
  table: bi('Шаги таблицей', 'Steps as a table'),
  counts: bi('Сколько раз выполнилась каждая строка', 'How many times each line ran'),
  nth: bi('Строка {line} выполняется уже в {n}-й раз.', 'This is run number {n} of line {line}.'),
  dimmed: bi('Серым отмечены строки, до которых программа в этом запуске не дошла.', 'Lines in grey are the ones this run never reached.'),
  done: bi('Выполнена строка {line}.', 'Line {line} ran.'),
  start: bi('Программа ещё ничего не сделала.', 'The program has not done anything yet.'),
  made: bi('Появилось имя {name}, его значение {v}.', 'The name {name} appeared with the value {v}.'),
  changed: bi('Имя {name} теперь означает {v} (было {old}).', 'The name {name} now means {v} (it was {old}).'),
  printed: bi('Программа напечатала: {text}.', 'The program printed: {text}.'),
  legend: bi('Кадр — это табличка имён и их значений. Глобальный кадр хранит имена, созданные вне функций; каждый вызов функции получает свой кадр поверх него, а после возврата значения кадр исчезает.', 'A frame is a small table of names and their values. The global frame holds the names made outside functions; each function call gets its own frame on top of it, and the frame disappears when the call returns.'),
  modeHint: bi('Кнопка «{full}» рисует списки и словари отдельно, а стрелки показывают, какое имя на какой объект ссылается; кнопка «{simple}» печатает значения прямо в кадре.', 'The “{full}” button draws lists and dictionaries apart, with arrows from each name to the object it refers to; “{simple}” prints the values right in the frame.'),
  event: {
    line: bi('Дальше выполнится строка {line}.', 'Line {line} runs next.'),
    call: bi('Вызвана функция {func}: для неё создан новый кадр.', 'The function {func} is called: a new frame is made for it.'),
    return: bi('Функция {func} возвращает значение, и её кадр сейчас исчезнет.', 'The function {func} returns a value, and its frame is about to disappear.'),
    exception: bi('В функции {func} возникла ошибка: {exc}.', 'An error happened in {func}: {exc}.'),
  } as Record<string, Bi>,
  goals: bi('Цели', 'Goals'),
  goalDefault: bi('Решение проходит проверку', 'The solution passes the check'),
  allDone: bi('Все цели выполнены.', 'All goals are done.'),
  symbols: bi('Символы', 'Symbols'),
  resetConfirm: bi('Вернуть заготовку? Ваш текст можно будет вернуть отменой (Ctrl+Z).', 'Restore the starter code? Undo (Ctrl+Z) brings your text back.'),
  langName: { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript' } as Record<string, string>,
};

const fmt = (s0: string, v: Record<string, string | number>) => s0.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

/** What one step of the tracer did: the line that ran, the names it made or changed, the text it printed. */
export function happened(prev: TraceStep, cur: TraceStep): string {
  const parts: string[] = [];
  if (prev.event === 'line') parts.push(fmt(t(T.done), { line: prev.line }));
  // Names of the frame that ran the line: the same frame (by id) in the next step, when it is still there.
  const before = prev.frames[prev.frames.length - 1];
  const after = cur.frames.find((f) => f.id === before?.id);
  if (before && after) {
    const old = new Map(before.vars.map(([k, v]) => [k, inlineRepr(v, prev.heap, 'python')]));
    for (const [k, v] of after.vars) {
      const now = inlineRepr(v, cur.heap, 'python');
      if (!old.has(k)) parts.push(fmt(t(T.made), { name: k, v: now }));
      else if (old.get(k) !== now) parts.push(fmt(t(T.changed), { name: k, v: now, old: old.get(k)! }));
    }
  }
  const printed = cur.stdout.slice(prev.stdout.length).trim();
  if (printed) parts.push(fmt(t(T.printed), { text: printed.length > 60 ? `${printed.slice(0, 60)}…` : printed }));
  return parts.join(' ');
}
/**
 * The name of the first function of a Python program whose top level only defines functions, imports
 * and assigns: «Программа ничего не напечатала» after a run of such a program left a beginner looking
 * for the answer (UX round of csmath, 31.12.2026). Null when some top-level line does anything else.
 */
export function onlyDefines(src: string): string | null {
  const name = src.match(/^def\s+(\w+)/m)?.[1];
  if (!name) return null;
  const top = src.split('\n').filter((l) => /^\S/.test(l) && !/^#/.test(l));
  return top.every((l) => /^(def|class|import|from)\b|^@|^\w+\s*=(?!=)/.test(l)) ? name : null;
}
/** The first line whose code (not its comment) holds the `...` gap of a starter, or null. */
export function ellipsisLine(src: string): number | null {
  const i = src.split('\n').findIndex((l) => l.split('#')[0].includes('...'));
  return i < 0 ? null : i + 1;
}
const LEARNER_KEY = 'dt.learner.v1';

/** The learner's id kept in this browser (shared with the proof engine), the base of check seeds. */
function learnerId(): string {
  try {
    let id = localStorage.getItem(LEARNER_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12);
      localStorage.setItem(LEARNER_KEY, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

function nextAttempt(key: string): number {
  try {
    const k = `dt.code.attempt.${key}`;
    const n = Number(localStorage.getItem(k) ?? '0') + 1;
    localStorage.setItem(k, String(n));
    return n;
  } catch {
    return 1;
  }
}

const pick = <T>(v: T | Partial<Record<LangId, T>> | undefined, lang: LangId, isOwn: (x: unknown) => boolean): T | undefined => {
  if (v === undefined) return undefined;
  if (isOwn(v)) return v as T;
  return (v as Partial<Record<LangId, T>>)[lang];
};
/** One starting text, or one per page language. */
export type Starter = string | Bi;
const isStarter = (x: unknown): x is Starter => typeof x === 'string' || (!!x && typeof x === 'object' && typeof (x as Bi).ru === 'string' && typeof (x as Bi).en === 'string' && Object.keys(x as object).length === 2);
const isTask = (x: unknown) => !!x && typeof x === 'object' && 'tests' in (x as object);

export function mountCode(el: HTMLElement, props: CodeWidgetProps, ctx: WidgetCtx): Mounted {
  const runner = tabRunner();
  const langs = props.langs?.length ? props.langs : [props.lang];
  let lang: LangId = props.lang;
  const key = `${ctx.lessonId ?? 'free'}/${props.id}`;
  const machine = props.machine ?? props.id;
  const exam = !!ctx.exam;
  const starterOf = (l: LangId): string => {
    const st = pick<Starter>(props.starter, l, isStarter) ?? '';
    return typeof st === 'string' ? st : t(st);
  };
  const taskOf = (l: LangId) => pick<CodeTask>(props.task, l, isTask);
  const files: Record<string, string> = {};
  const fileOf = (l: LangId) => `main.${l === 'python' ? 'py' : l === 'typescript' ? 'ts' : 'js'}`;
  const state: CodeState = { lang, runs: 0, checks: 0, reports: {} };
  let trace: Trace | null = null;
  let traceAt = 0;
  let traceMode: 'simple' | 'full' = props.trace === 'full' ? 'full' : 'simple';
  let redraw: (() => void) | null = null;
  const passedGoals = new Set<string>();
  let disposed = false;

  // ── layout ──
  const status = h('p.code-load.muted.small', { 'aria-live': 'polite' });
  const langSel = langs.length > 1 ? (h('select.code-lang', { 'aria-label': t(T.lang) }, ...langs.map((l) => h('option', { value: l, ...(l === lang ? { selected: true } : {}) }, T.langName[l] ?? l))) as HTMLSelectElement) : null;
  const btn = (label: Bi, cls: string, onclick: () => void) => h(`button.btn.${cls}`, { type: 'button', onclick }, t(label)) as HTMLButtonElement;
  const runBtn = btn(T.run, 'primary.code-run', () => void run());
  const stepBtn = props.trace === false ? null : btn(T.step, 'code-step', () => void stepThrough());
  const stopBtn = btn(T.stop, 'code-stop', () => {
    if (running) runner.stop();
  });
  stopBtn.disabled = true;
  const resetBtn = btn(T.reset, 'code-reset', () => reset());
  const checkBtn = taskOf(lang) ? btn(T.check, 'code-check', () => void check()) : null;
  const toolbar = h('div.code-toolbar', {}, runBtn, stepBtn, stopBtn, resetBtn, checkBtn, langSel);
  // A phone has no Tab, Esc or Ctrl+Enter: there the hint explains the indent keys of the symbol row instead.
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const keysHint = h('p.code-keys.muted.small', {}, t(touch ? T.keysTouch : T.keys));
  const host = h('div.code-editor');
  const symbols = h(
    'div.code-symbols',
    { role: 'toolbar', 'aria-label': t(T.symbols) },
    // The keys a phone keyboard hides deepest; the indent keys stand in for Tab and Shift+Tab (persona round of 31.12.2026).
    h('button.code-sym.code-sym-ind', { type: 'button', 'aria-label': t(T.outdent), title: t(T.outdent), onmousedown: (e: MouseEvent) => e.preventDefault(), onclick: () => editor.outdent() }, '⇤'),
    h('button.code-sym.code-sym-ind', { type: 'button', 'aria-label': t(T.indent), title: t(T.indent), onmousedown: (e: MouseEvent) => e.preventDefault(), onclick: () => editor.insert('\t') }, '⇥'),
    ...[':', '(', ')', '[', ']', '"', "'", '=', '+', '-', '*', '/', '<', '>', ',', '.', '_', '#'].map((sym) => h('button.code-sym', { type: 'button', onmousedown: (e: MouseEvent) => e.preventDefault(), onclick: () => editor.insert(sym) }, sym)),
  );
  const stdinBox = runner.isolated ? null : (h('textarea.code-stdin', { rows: 2, 'aria-label': t(T.stdinLabel), placeholder: t(T.stdinLabel) }) as HTMLTextAreaElement);
  if (stdinBox && props.stdin) stdinBox.value = props.stdin.join('\n');
  const out = h('pre.code-out', { 'aria-label': t(T.output), tabindex: '0' });
  const outBox = h('div.code-outbox', {}, h('div.code-out-h', {}, t(T.output)), out);
  const errBox = h('div.code-error', { hidden: true });
  const report = h('div.code-report', { role: 'status', 'aria-live': 'polite' });
  const traceBox = h('div.code-trace', { hidden: true });
  const goalsBox = h('div.code-goals');
  const panelsBox = h('div.code-panels');
  const head = [props.title ? h('h3.code-title', {}, t(props.title)) : null, props.prompt ? h('div.code-prompt', {}, renderMd(t(props.prompt))) : null];
  el.append(h('div.code', { 'data-lang': lang }, ...head, status, toolbar, keysHint, host, symbols, stdinBox, outBox, errBox, traceBox, report, goalsBox, panelsBox));
  const root = el.firstElementChild as HTMLElement;

  // ── the editor ──
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  const persist = () => {
    files[fileOf(lang)] = editor.get();
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void saveProject({ key, lang, files: { ...files }, active: fileOf(lang) }), 400);
  };
  const editor: CodeEditor = createEditor(host, { doc: starterOf(lang), lang, label: t(T.editor), readOnly: props.readOnly, onRun: () => void run(), onChange: persist });
  void loadProject(key).then((p) => {
    if (!p || disposed) return;
    Object.assign(files, p.files);
    if (p.lang && langs.includes(p.lang) && p.lang !== lang) switchLang(p.lang, false);
    const saved = files[fileOf(lang)];
    if (saved !== undefined && saved !== editor.get()) editor.set(saved);
  });

  // ── panels of layers ──
  const panels: (Mounted & PanelEvents)[] = [];
  for (const id of props.panels ?? []) {
    const reg = panelOf(id);
    if (!reg) continue;
    const box = h('section.code-panel', { 'data-panel': id }, h('h4', {}, t(reg.title)));
    panelsBox.append(box);
    panels.push(reg.mount(box, { runner, lang: () => lang, source: () => editor.get(), setSource: (x) => editor.set(x) }, props.panelProps));
  }

  // ── loading the interpreter ──
  const preload = () => {
    const name = T.langName[lang] ?? lang;
    status.textContent = fmt(t(T.loading), { lang: name });
    root.dataset.loading = '1';
    const t0 = performance.now();
    runner.load(lang).then(
      (r) => {
        if (disposed) return;
        const ms = performance.now() - t0;
        root.dataset.loadMs = String(Math.round(r.ms || ms));
        if (r.memory) root.dataset.heapMb = String(Math.round(r.memory / 1048576));
        delete root.dataset.loading;
        status.textContent = r.ms > 300 ? fmt(t(T.loaded), { lang: name, s: (r.ms / 1000).toFixed(1) }) : '';
      },
      (e: Error) => {
        if (!disposed) status.textContent = fmt(t(T.loadFailed), { msg: e.message });
      },
    );
  };
  preload();

  const switchLang = (l: LangId, save = true) => {
    files[fileOf(lang)] = editor.get();
    lang = l;
    state.lang = l;
    root.dataset.lang = l;
    editor.setLang(l);
    editor.set(files[fileOf(l)] ?? starterOf(l));
    if (langSel) langSel.value = l;
    if (checkBtn) checkBtn.hidden = !taskOf(l);
    preload();
    if (save) persist();
  };
  langSel?.addEventListener('change', () => switchLang(langSel.value));

  // ── output ──
  const write = (stream: 'stdout' | 'stderr', text: string) => {
    out.append(stream === 'stderr' ? h('span.code-stderr', {}, text) : document.createTextNode(text));
    out.scrollTop = out.scrollHeight;
  };
  // The prompt is already in the output: input() and prompt() print it themselves.
  const askInput = () => {
    const field = h('input.code-input', { type: 'text', 'aria-label': t(T.inputLabel), placeholder: t(T.inputLabel), autocomplete: 'off' }) as HTMLInputElement;
    const row = h('span.code-input-row', {}, field);
    out.append(row);
    field.focus();
    field.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const v = field.value;
      row.replaceWith(document.createTextNode(v + '\n'));
      runner.answerInput(v);
    });
  };
  const showError = (e0: ErrInfo | undefined) => {
    // Python names the line where the `...` gap was used, not where it stands: point at the gap itself.
    const gap = e0 && lang === 'python' && /'ellipsis'/.test(e0.message) ? ellipsisLine(editor.get()) : null;
    const e = e0 && gap ? { ...e0, line: gap } : e0;
    errBox.replaceChildren();
    errBox.hidden = !e;
    editor.mark(e?.line ?? null, 'error');
    if (!e) return;
    // The explanation in the page's language comes first; Python's own English message is kept
    // folded under it for those who want to read it (persona round of 31.12.2026).
    errBox.append(
      h('p.code-error-h', {}, h('strong', {}, e.line ? fmt(t(T.errorAt), { line: e.line }) : t(T.error))),
      h('div.code-explain', {}, ...renderInline(t(explain(e, lang)))),
      ...(e.trace || e.message ? [h('details.code-trace-raw', {}, h('summary', {}, t(T.rawError)), h('pre.code-traceback', {}, e.trace || `${e.type}: ${e.message}`))] : []),
    );
  };
  let running = false;
  const busy = (on: boolean) => {
    running = on;
    runBtn.disabled = on;
    if (stepBtn) stepBtn.disabled = on;
    if (checkBtn) checkBtn.disabled = on;
    stopBtn.disabled = !on;
    root.classList.toggle('busy', on);
  };

  // ── facts and goals ──
  const goals = (): CodeGoal[] => {
    if (props.goals) return props.goals;
    const tk = taskOf(lang);
    return tk ? [{ id: tk.id, label: T.goalDefault, check: { when: `code.passed has '${tk.id}'` } }] : [];
  };
  const renderGoals = () => {
    const gs = goals();
    goalsBox.replaceChildren();
    if (!gs.length || exam) return;
    goalsBox.append(
      h('h4.code-goals-h', {}, t(T.goals)),
      h('ul.code-goal-list', {}, ...gs.map((g) => h(`li${passedGoals.has(g.id) ? '.done' : ''}`, {}, h(`span.st-icon.${passedGoals.has(g.id) ? 'ok' : 'todo'}`, { 'aria-hidden': 'true' }, passedGoals.has(g.id) ? '✓' : '○'), ' ', ...renderInline(t(g.label))))),
    );
    if (gs.every((g) => passedGoals.has(g.id))) goalsBox.append(h('p.code-alldone', {}, t(T.allDone)));
  };
  const judge = () => {
    const facts = codeFacts(machine, state);
    ctx.reportFacts?.({ [machine]: facts });
    const gs = goals();
    let changed = false;
    for (const g of gs) {
      if (passedGoals.has(g.id)) continue;
      if (evaluateCheck(g.check, facts).pass) {
        passedGoals.add(g.id);
        changed = true;
        ctx.record({ kind: 'task.pass', task: `${key}/${g.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: [] });
      }
    }
    if (changed) renderGoals();
    if (gs.length && gs.every((g) => passedGoals.has(g.id))) ctx.complete();
  };
  renderGoals();

  // ── actions ──
  const stdinLines = () => (stdinBox ? stdinBox.value.split('\n').filter((x, i, a) => x !== '' || i < a.length - 1) : props.stdin);
  const run = async () => {
    if (running) return;
    out.replaceChildren();
    report.replaceChildren();
    showError(undefined);
    closeTrace();
    busy(true);
    status.textContent = t(T.running);
    let r: RunResult;
    try {
      r = await runner.run({ lang, src: editor.get(), limits: props.limits, layers: props.layers, ...(props.files ? { files: props.files } : {}), ...(runner.isolated ? {} : { stdin: stdinLines() ?? [] }) }, { onOut: write, onInput: askInput });
    } finally {
      busy(false);
    }
    if (disposed) return;
    if (!out.textContent && !r.error) {
      const name = lang === 'python' ? onlyDefines(editor.get()) : null;
      out.append(h('span.muted', {}, name ? fmt(t(T.onlyDefined), { name }) : t(T.noOutput)));
    }
    status.textContent = r.error ? '' : fmt(t(T.finished), { ms: Math.round(r.ms) });
    showError(r.error);
    state.runs++;
    state.last = r;
    for (const p of panels) p.onRun?.(r);
    if (!taskOf(lang) && !props.goals && r.ok) ctx.complete();
    judge();
  };

  const check = async () => {
    const tk = taskOf(lang);
    if (!tk || running) return;
    report.replaceChildren(h('p.muted', {}, t(T.checking)));
    showError(undefined);
    busy(true);
    let r: CheckReport;
    try {
      r = await runner.check({ ...tk, layers: tk.layers ?? props.layers, limits: tk.limits ?? props.limits }, editor.get(), attemptSeed(learnerId(), `${key}/${tk.id}`, nextAttempt(`${key}/${tk.id}`)), exam);
    } finally {
      busy(false);
    }
    if (disposed) return;
    state.checks++;
    state.reports[tk.id] = r;
    renderReport(report, r, lang);
    if (!r.timedOut) void showPlainOutput();
    const firstErr = r.tests.flatMap((x) => x.cases).find((c) => c.error?.line)?.error;
    if (firstErr && !r.pass) editor.mark(firstErr.line ?? null, 'error');
    for (const p of panels) p.onCheck?.(r);
    judge();
  };

  /**
   * After «Проверить» the output panel shows what the program prints in an ordinary run: the check
   * calls the learner's code on its own data and kept the panel empty, so the learner never saw what
   * the program printed, «€» from `chr(8364)` included (persona round of 31.12.2026). A program that
   * asks for input without prepared lines is not run, so the check never waits for the keyboard.
   */
  const showPlainOutput = async () => {
    if (running || disposed) return;
    const src = editor.get();
    if (/\binput\s*\(/.test(src) && !(stdinLines() ?? []).length) return;
    out.replaceChildren();
    let r: RunResult;
    busy(true);
    try {
      r = await runner.run({ lang, src, limits: props.limits, layers: props.layers, ...(props.files ? { files: props.files } : {}), ...(runner.isolated ? {} : { stdin: stdinLines() ?? [] }) }, { onOut: write, onInput: () => runner.stop() });
    } catch {
      return;
    } finally {
      busy(false);
    }
    if (disposed) return;
    const only = !r.error && lang === 'python' ? onlyDefines(src) : null;
    if (!out.textContent) out.append(h('span.muted', {}, only ? fmt(t(T.onlyDefined), { name: only }) : t(r.error ? T.error : T.noOutput)));
    out.append(h('span.code-out-note.muted', {}, '\n', t(T.checkOutput)));
  };

  // ── the step tracer ──
  const closeTrace = () => {
    trace = null;
    traceBox.hidden = true;
    traceBox.replaceChildren();
    editor.mark(null);
    editor.dim([]);
  };
  const stepThrough = async () => {
    if (running) return;
    out.replaceChildren();
    report.replaceChildren();
    showError(undefined);
    busy(true);
    let tr: Trace;
    try {
      tr = await runner.trace(lang, editor.get(), { layers: props.layers, ...(runner.isolated ? {} : { stdin: stdinLines() ?? [] }) }, { onOut: write, onInput: askInput });
    } finally {
      busy(false);
    }
    if (disposed) return;
    trace = tr;
    traceAt = 0;
    showError(tr.error && tr.error.type !== 'StepLimit' ? tr.error : undefined);
    for (const p of panels) p.onTrace?.(tr);
    if (!tr.steps.length) return;
    drawTrace();
  };
  const caption = h('p.code-trace-cap', { 'aria-live': 'polite' });
  const stage = h('div.code-trace-stage');
  const slider = h('input.code-trace-slider', { type: 'range', min: '0', value: '0', 'aria-label': t(T.trace) }) as HTMLInputElement;
  const go = (i: number) => {
    if (!trace) return;
    traceAt = Math.max(0, Math.min(trace.steps.length - 1, i));
    showTraceStep();
  };
  const tbtn = (label: Bi, sym: string, fn: () => void) => h('button.btn.code-tbtn', { type: 'button', 'aria-label': t(label), title: t(label), onclick: fn }, sym);
  const drawTrace = () => {
    if (!trace) return;
    const modeBtn = h('button.btn.code-mode', { type: 'button', onclick: () => { traceMode = traceMode === 'full' ? 'simple' : 'full'; modeBtn.textContent = t(traceMode === 'full' ? T.modeSimple : T.modeFull); showTraceStep(); } }, t(traceMode === 'full' ? T.modeSimple : T.modeFull));
    slider.max = String(trace.steps.length - 1);
    slider.oninput = () => go(Number(slider.value));
    // The switch between values in the frame and objects with arrows matters only for a program that makes lists or
    // dictionaries: on a first program of numbers and strings it named objects and references nobody had met yet (teen persona, module 1, 01.01.2027).
    const objects = trace.steps.some((st) => Object.keys(st.heap ?? {}).length > 0);
    const controls = h('div.code-trace-controls', {}, tbtn(T.first, '⏮', () => go(0)), tbtn(T.prev, '◀', () => go(traceAt - 1)), slider, tbtn(T.next, '▶', () => go(traceAt + 1)), tbtn(T.last, '⏭', () => go(trace!.steps.length - 1)), objects ? modeBtn : null);
    const table = h('details.code-trace-table', {}, h('summary', {}, t(T.table)), traceTable(trace.steps, lang));
    const counts = h('details.code-trace-counts', trace.truncated ? { open: true } : {}, h('summary', {}, t(T.counts)), runsTable(trace.steps));
    const unreached = unreachedLines(editor.get(), trace.steps, trace.truncated);
    editor.dim(unreached);
    const legend = h('p.code-trace-legend.muted.small', {}, t(T.legend), ...(objects ? [' ', fmt(t(T.modeHint), { full: t(T.modeFull), simple: t(T.modeSimple) })] : []));
    traceBox.replaceChildren(h('h4', {}, t(T.trace)), legend, controls, caption, stage, ...(trace.truncated ? [h('p.muted.small', {}, fmt(t(T.truncated), { n: trace.steps.length }))] : []), ...(unreached.length ? [h('p.muted.small', {}, t(T.dimmed))] : []), counts, table);
    traceBox.hidden = false;
    traceBox.onkeydown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target !== slider) return;
      if (e.key === 'ArrowRight') go(traceAt + 1);
      else if (e.key === 'ArrowLeft') go(traceAt - 1);
      else return;
      e.preventDefault();
    };
    showTraceStep();
  };
  const showTraceStep = () => {
    if (!trace) return;
    const st = trace.steps[traceAt];
    slider.value = String(traceAt);
    editor.mark(st.line, 'step');
    const ev = T.event[st.event];
    const nth = st.event === 'line' ? (lineRuns(trace.steps, traceAt).get(st.line) ?? 1) : 0;
    // The caption says what the previous step did (a line ran, a name appeared or changed, something
    // was printed) before what comes next: «Сейчас выполнится строка 2» alone explained nothing.
    const what = traceAt === 0 ? t(T.start) : happened(trace.steps[traceAt - 1], st);
    caption.textContent = `${fmt(t(T.stepOf), { i: traceAt + 1, n: trace.steps.length, line: st.line })}. ${what} ${fmt(t(ev), { line: st.line, func: st.func, exc: st.exception ?? '' })}${nth > 1 ? ` ${fmt(t(T.nth), { line: st.line, n: nth })}` : ''}`;
    redraw = renderStep(stage, st, { mode: traceMode, lang });
    out.textContent = st.stdout;
  };
  const onResize = () => redraw?.();
  window.addEventListener('resize', onResize);

  const reset = () => {
    if (editor.get() !== starterOf(lang) && !confirm(t(T.resetConfirm))) return;
    editor.set(starterOf(lang));
    out.replaceChildren();
    report.replaceChildren();
    showError(undefined);
    closeTrace();
    persist();
  };

  return {
    dispose() {
      disposed = true;
      window.removeEventListener('resize', onResize);
      if (saveTimer) {
        clearTimeout(saveTimer);
        files[fileOf(lang)] = editor.get();
        void saveProject({ key, lang, files: { ...files }, active: fileOf(lang) });
      }
      if (running) runner.stop();
      for (const p of panels) p.dispose();
      editor.destroy();
    },
    describe() {
      const r = taskOf(lang) && state.reports[taskOf(lang)!.id];
      return [`${T.langName[lang] ?? lang} editor`, editor.get(), state.last ? `Last run: ${state.last.ok ? 'ok' : state.last.error?.type}` : '', r ? reportSummary(r) : ''].filter(Boolean).join('\n');
    },
  };
}

export { RL as REPORT_LABELS };
