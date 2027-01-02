// The program task: the learner's view (view.ts) with a task statement, a
// running example first, and a check by facts on hidden inputs (lib.ts).
//
// On a wide screen the learner writes the function in the editor. Under
// 768 px typing assembly on a phone keyboard is slow, so the task opens as a
// puzzle: the lines of a working function are given in a shuffled pile, the
// learner taps them in the right order, and the same check runs on the text
// they assembled (any order that works passes, because the check runs the
// program). «Писать текстом» switches a phone to the editor and back.
//
// A passed check completes the section and reports `rvlab.facts/v1` with the
// task in `rvlab.passed`, which is what an exam goal reads.

import { h } from '../../../core/dom';
import { bi, fmt, onLangChange, t, type Bi } from '../../../core/i18n';
import type { Mounted, WidgetCtx } from '../../../core/types';
import { shuffle } from '../../quiz/shuffle';
import { rvlabFacts } from '../facts';
import { Machine } from '../machine';
import { checkFn, fnCases, fullSource, harness, type FnTask } from './lib';
import { createRvView, type RvView } from './view';

export interface RvlabTaskProps {
  /** Unique in the course: the text is saved under it, and an exam reads the facts by it. */
  id: string;
  task: FnTask;
  /** What to write, in full sentences. */
  text: Bi;
  /** The editor's text at the start of the learner's own work. */
  starter: Bi | string;
  /** A worked example the task opens with, already running: a function called by its own harness. */
  demo?: Bi | string;
  /** The function of the example and how the harness calls it (by default the task's own). */
  demoFn?: Pick<FnTask, 'fn' | 'setup' | 'print' | 'space'>;
  demoText?: Bi;
  /** A working function; the phone puzzle is made of its lines. */
  solution: string;
  hints?: Bi[];
  /** Exam: no example, no hints. */
  noDemo?: boolean;
}

const T = {
  own: bi('Писать свою функцию', 'Write your own function'),
  back: bi('Снова показать пример', 'Show the example again'),
  check: bi('Проверить функцию', 'Check the function'),
  checking: bi('Проверяю на {n} скрытых входах…', 'Checking on {n} hidden inputs…'),
  passed: bi('Функция прошла проверку: все {n} скрытых входов дали верный ответ, регистры s0–s11 и sp вернулись такими, какими были.', 'The function passed the check: all {n} hidden inputs gave the right answer, and s0–s11 and sp came back as they were.'),
  failed: bi('Прошло {p} из {n} входов. {why}', '{p} of {n} inputs passed. {why}'),
  asmErr: bi('Ассемблер не собрал программу. Строка {line}: {msg}', 'The assembler did not build the program. Line {line}: {msg}'),
  asmErr0: bi('Ассемблер не собрал программу: {msg}', 'The assembler did not build the program: {msg}'),
  hint: bi('Подсказка', 'Hint'),
  typed: bi('Писать текстом', 'Type the text'),
  puzzle: bi('Собрать из строк', 'Assemble from lines'),
  pool: bi('Строки функции вперемешку: нажимайте их по порядку, сверху вниз.', 'The lines of the function, shuffled: tap them in order, from top to bottom.'),
  built: bi('Ваша функция (нажмите на строку, чтобы вернуть её обратно):', 'Your function (tap a line to put it back):'),
  builtEmpty: bi('Пока ни одной строки.', 'No lines yet.'),
  phone: bi('На узком экране набирать ассемблер неудобно, поэтому здесь функцию собирают из готовых строк. Проверка та же, что на компьютере.', 'Typing assembly on a narrow screen is awkward, so here the function is assembled from given lines. The check is the same as on a computer.'),
  sample: bi('В памяти уже лежит первый пример входа, поэтому «Запустить» и «Шаг вперёд» показывают, как ваша функция его обрабатывает.', 'The first sample input is already in memory, so “Run” and “Step forward” show how your function handles it.'),
  demoLead: bi('Пример', 'Example'),
};

const keyOf = (ctx: WidgetCtx, id: string) => `dt:rvlab:${ctx.lessonId ?? 'free'}:${id}`;
function load(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
function save(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* private mode */ } }

export function mountRvlabTask(root: HTMLElement, props: RvlabTaskProps, ctx: WidgetCtx): Mounted {
  const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
  const seed = `${ctx.lessonId ?? ''}/${props.id}`;
  const store = keyOf(ctx, props.id);
  const showDemo = !!props.demo && !props.noDemo && !ctx.exam;
  let own = !showDemo;
  let puzzle = narrow;
  let passed = false;
  const lines = props.solution.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() && !l.trim().startsWith('#'));
  let built: number[] = [];

  const statement = h('p.rv-task-text', {});
  const demoNote = h('p.small.muted', {});
  const modeBar = h('div.rv-mode', {});
  const btnOwn = h('button.btn', { type: 'button', 'data-rv': 'own' });
  const btnCheck = h('button.btn.btn-primary', { type: 'button', 'data-rv': 'check' });
  const result = h('div.rv-result', { 'aria-live': 'polite', hidden: true });
  const hintBox = h('details.rv-hints', {});
  const order = h('div.rv-order', {});
  const viewBox = h('div', {});
  const box = h('section.rv-task', { 'data-task': props.id }, statement, demoNote, modeBar, order, viewBox, h('div.rv-task-bar', {}, btnOwn, btnCheck), result, hintBox);
  root.append(box);

  const task = props.task;
  const txt = (x: Bi | string | undefined) => (x === undefined ? '' : typeof x === 'string' ? x : t(x));
  const starter = () => load(store) ?? txt(props.starter);
  const demoHarness = harness(props.demoFn ?? task);
  const vp = { id: props.id, source: showDemo ? txt(props.demo) : starter(), hidden: showDemo ? demoHarness : harness(task), still: !showDemo, rows: 12 };
  const view: RvView = createRvView(viewBox, vp, ctx);
  const sample = fnCases(task, seed)[0];
  view.onBuild((errs) => {
    const m = view.machine();
    const p = view.program();
    if (errs.length || !m || !p) return;
    for (const [k, v] of Object.entries(sample.mem)) {
      const a = p.symbols[k];
      if (a === undefined) continue;
      m.loadBytes(a, typeof v === 'string' ? new TextEncoder().encode(v + '\0') : new Uint8Array(new Int32Array(v).buffer));
    }
  });
  view.root.addEventListener('input', () => { if (own) save(store, view.text()); });

  function shuffled(): number[] {
    return shuffle(lines.map((_, i) => i), `${seed}/lines`);
  }

  function renderOrder(): void {
    order.hidden = !(own && puzzle);
    if (order.hidden) return;
    const pool = shuffled().filter((i) => !built.includes(i));
    order.replaceChildren(
      h('p.small', {}, t(T.phone)),
      h('p.small', {}, t(T.built)),
      h('div.rv-order-built', {}, ...(built.length ? built.map((i, k) => {
        const b = h('button.rv-oline', { type: 'button', 'data-line': String(k + 1) }, lines[i]);
        b.addEventListener('click', () => { built.splice(k, 1); syncPuzzle(); });
        return b;
      }) : [h('span.muted.small', {}, t(T.builtEmpty))])),
      h('p.small', {}, t(T.pool)),
      h('div.rv-order-pool', {}, ...pool.map((i) => {
        const b = h('button.btn.btn-small', { type: 'button', 'data-pool': String(i) }, lines[i]);
        b.addEventListener('click', () => { built.push(i); syncPuzzle(); });
        return b;
      })),
    );
  }

  function syncPuzzle(): void {
    view.setText(built.map((i) => lines[i]).join('\n'));
    renderOrder();
  }

  function setOwn(on: boolean): void {
    own = on;
    vp.hidden = on ? harness(task) : demoHarness;
    view.setText(on ? (puzzle ? built.map((i) => lines[i]).join('\n') : starter()) : txt(props.demo));
    view.rebuild({ still: on });
    render();
  }

  btnOwn.addEventListener('click', () => setOwn(!own));
  btnCheck.addEventListener('click', () => {
    if (!own) setOwn(true);
    const src = view.text();
    result.hidden = false;
    result.className = 'rv-result';
    result.textContent = t(fmt(T.checking, { n: task.total ?? 20 }));
    setTimeout(() => {
      const r = checkFn(task, src, seed);
      result.className = `rv-result ${r.pass ? 'ok' : 'bad'}`;
      if (r.errors.length) {
        const e = r.errors[0];
        result.textContent = t(e.line ? fmt(T.asmErr, { line: e.line, msg: t(e.msg) }) : fmt(T.asmErr0, { msg: t(e.msg) }));
        view.rebuild({ still: true });
      } else if (r.pass) {
        result.textContent = t(fmt(T.passed, { n: r.total }));
      } else {
        result.textContent = t(fmt(T.failed, { p: r.passed, n: r.total, why: t(r.first!.why!) }));
      }
      ctx.reportFacts?.({ [props.id]: rvlabFacts(props.id, new Machine(), {}, [{ id: task.id, pass: r.pass, passed: r.passed, total: r.total }], { program: fullSource(task, src).length }) });
      if (r.pass && !passed) {
        passed = true;
        ctx.complete();
        ctx.record({ kind: 'task.pass', task: `${ctx.lessonId ?? ''}/${props.id}`, lesson: ctx.lessonId, hintLevel: 0, docStep: 2, docOpened: false, concepts: [] });
      }
    }, 0);
  });

  function render(): void {
    statement.textContent = t(props.text);
    demoNote.textContent = !own && props.demoText ? `${t(T.demoLead)}: ${t(props.demoText)}` : own ? t(T.sample) : '';
    btnOwn.textContent = t(own ? T.back : T.own);
    btnOwn.hidden = !showDemo;
    btnCheck.textContent = t(T.check);
    modeBar.replaceChildren();
    if (own && narrow) {
      const b = h('button.btn.btn-small', { type: 'button', 'data-rv': 'mode' }, t(puzzle ? T.typed : T.puzzle));
      b.addEventListener('click', () => { puzzle = !puzzle; if (!puzzle) view.setText(starter()); else syncPuzzle(); view.rebuild({ still: true }); render(); });
      modeBar.append(b);
    }
    hintBox.hidden = !props.hints?.length || !!ctx.exam || !own;
    hintBox.replaceChildren(h('summary', {}, t(T.hint)), ...(props.hints ?? []).map((x) => h('p.small', {}, t(x))));
    renderOrder();
  }

  const offLang = onLangChange(render);
  if (own && puzzle) view.setText('');
  render();

  return {
    dispose() { offLang(); view.dispose(); box.remove(); },
    describe: () => `${t(props.text)}\n${view.describe()}\n${result.hidden ? '' : result.textContent ?? ''}`,
  };
}

/** The exam widget of program tasks: one task per drawn exam task, each reporting its facts by its id. */
// The prop is not called `tasks`: an in-tab exam lab reads `tasks` as goals with checks (tests/exam-tab-lab.test.ts).
export interface RvlabExamProps { programs: Record<string, RvlabTaskProps> }

export function mountRvlabExam(root: HTMLElement, props: RvlabExamProps, ctx: WidgetCtx): Mounted {
  const merged: Record<string, unknown> = {};
  const children: Mounted[] = [];
  for (const [taskId, p] of Object.entries(props.programs)) {
    if (ctx.examTasks?.length && !ctx.examTasks.includes(taskId)) continue;
    const el = h('div.rv-exam-task', { 'data-task': taskId });
    root.append(el);
    children.push(mountRvlabTask(el, { ...p, noDemo: true }, { ...ctx, reportFacts: (f) => { Object.assign(merged, f); ctx.reportFacts?.({ ...(merged as Record<string, never>) }); } }));
  }
  ctx.ready?.();
  return { dispose: () => children.splice(0).forEach((c) => c.dispose()), describe: () => children.map((c) => c.describe?.() ?? '').join('\n\n') };
}
