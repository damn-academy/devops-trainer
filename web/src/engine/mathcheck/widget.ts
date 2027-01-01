// The widgets `mathcheck` and `formula`.
//
// `mathcheck` is one task with an answer field: the prompt (Markdown with
// $LaTeX$ formulas), the MathLive field with its phone keyboard and the
// text field, the preview, «Проверить», the verdict with the explanation of a
// known mistake or the point where the values differ, and hints one by one
// after wrong attempts. A task with a generator draws a new variant from a
// seed («Другой вариант»). In an exam the verdict says only that the answer
// was saved.
//
//   { kind: 'widget', widget: 'mathcheck', props: { id: 'd1', prompt: bi(…), spec: { type: 'expr', value: '2x', vars: { x: {} } } } }
//
// `formula` shows one displayed formula with an optional caption:
//
//   { kind: 'widget', widget: 'formula', props: { tex: '\\int_0^1 x^2\\,dx = \\tfrac13' } }

import { evaluateCheck } from '../../core/check';
import { h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import { renderMd } from '../../core/markdown';
import type { Check, Mounted, WidgetCtx } from '../../core/types';
import { answerVars, checkAnswer } from './check';
import { mathFacts, type MathState } from './facts';
import { fill, generate, type MathGenerator } from './gen';
import { createMathInput, formatFor, type MathInput } from './input';
import type { KeyboardLayout, MathResult, MathSpec } from './spec';
import { texNode, typesetIn } from './tex';
import './mathcheck.css';

export interface MathcheckGoal {
  id: string;
  label: Bi;
  check: Check;
}

export interface MathcheckProps {
  id: string;
  title?: Bi;
  /** The task; {name} placeholders take the values of the generated variant. */
  prompt: Bi;
  spec?: MathSpec;
  /** A generator instead of a fixed spec. */
  gen?: MathGenerator;
  keyboard?: KeyboardLayout[];
  /** The facts machine id (default math-<id>). */
  machine?: string;
  goals?: MathcheckGoal[];
}

const T = {
  check: bi('Проверить', 'Check'),
  another: bi('Другой вариант', 'Another variant'),
  right: bi('Верно.', 'Correct.'),
  wrong: bi('Неверно.', 'Wrong.'),
  unreadable: bi('Ответ пока не читается, и попыткой он не считается. Поправьте запись по подсказке ниже.', 'The answer cannot be read yet, and it does not count as an attempt. Fix the notation as the note below says.'),
  saved: bi('Ответ записан. Оценка появится в итогах проверки.', 'Answer saved. The grade appears in the final results.'),
  hint: bi('Подсказка {n}', 'Hint {n}'),
  taskError: bi('Задача собрана с ошибкой, и ваш ответ здесь ни при чём: сообщите о ней через «Обратную связь».', 'The task itself is broken, and your answer is not to blame: please report it through Feedback.'),
  goals: bi('Цели', 'Goals'),
};

let widgetSeq = 0;

export function mountMathcheck(el: HTMLElement, props: MathcheckProps, ctx: WidgetCtx): Mounted {
  const machineId = props.machine ?? `math-${props.id}`;
  const exam = !!ctx.exam;
  // A lesson task keeps its variant and the last answer across reloads, so the numbers copied into a notebook
  // match the screen the next evening (persona round of csmath 31.12.2026). Exams draw afresh.
  const storeKey = exam ? null : `dt.mathcheck.${ctx.lessonId ?? ''}.${props.id}`;
  const saved = ((): { seed?: string; answer?: string } => {
    if (!storeKey) return {};
    try { return JSON.parse(localStorage.getItem(storeKey) ?? '{}') ?? {}; } catch { return {}; }
  })();
  const save = (answer: string) => {
    if (!storeKey) return;
    try { localStorage.setItem(storeKey, JSON.stringify({ seed, answer })); } catch { /* storage may be off */ }
  };
  let seed = props.gen ? (typeof saved.seed === 'string' && saved.seed ? saved.seed : String(Math.floor(Math.random() * 2 ** 31))) : '';
  let spec: MathSpec;
  let vars: Record<string, string> = {};
  const state: MathState = { task: props.id, type: '', pass: false, attempts: 0, mistake: '', answer: '', seed };
  let hintsShown = 0;

  const root = h('div.mc', { 'data-id': props.id });
  el.append(root);
  const promptBox = h('div.mc-prompt');
  const verdict = h('div.mc-verdict', { 'aria-live': 'polite' });
  const hints = h('div.mc-hints');
  const goalsBox = h('div.mc-goals');
  const checkBtn = h('button.btn.primary', { type: 'button' }, t(T.check)) as HTMLButtonElement;
  const anotherBtn = h('button.btn.ghost', { type: 'button' }, t(T.another)) as HTMLButtonElement;
  let input!: MathInput;
  const uid = `${props.id}-${++widgetSeq}`;
  const inputSlot = h('div.mc-inputslot');

  const draw = () => {
    if (props.gen) {
      const p = generate(props.gen, seed);
      spec = p.spec;
      vars = p.vars;
    } else spec = props.spec!;
    state.type = spec.type;
    state.seed = seed;
    promptBox.replaceChildren(renderMd(fill(t(props.prompt), vars)));
    typesetIn(promptBox);
    input = createMathInput({ id: uid, type: spec.type, vars: answerVars(spec), keyboard: props.keyboard, format: formatFor(spec), binary: spec.type === 'number' && !!spec.binary });
    input.onSubmit(() => void doCheck());
    input.onChange(() => { checkBtn.disabled = !input.value().trim(); });
    inputSlot.replaceChildren(input.el);
    checkBtn.disabled = true;
    verdict.replaceChildren();
    hints.replaceChildren();
    hintsShown = 0;
  };

  const report = () => {
    const facts = mathFacts(machineId, state);
    ctx.reportFacts?.({ [machineId]: facts });
    const gs = props.goals ?? [];
    goalsBox.replaceChildren();
    if (gs.length) {
      const done = gs.map((g) => evaluateCheck(g.check, facts).pass);
      goalsBox.append(h('h4', {}, t(T.goals)), h('ul', {}, ...gs.map((g, i) => h('li', { class: done[i] ? 'done' : '' }, `${done[i] ? '✓' : '○'} ${t(g.label)}`))));
      if (done.every(Boolean)) ctx.complete();
    } else if (state.pass) ctx.complete();
  };

  const show = (r: MathResult) => {
    verdict.replaceChildren();
    if (exam) {
      verdict.append(h('p.mc-result.neutral', {}, t(T.saved)));
      return;
    }
    if (r.taskError) {
      verdict.append(h('p.mc-result.err', {}, t(T.taskError)));
      return;
    }
    // A typing error is not a wrong answer: it gets its own neutral line and does not count as an attempt.
    if (r.syntax) verdict.append(h('p.mc-result.neutral', {}, t(T.unreadable)));
    else verdict.append(h('p.mc-result', { class: r.pass ? 'ok' : 'err' }, h('span', { 'aria-hidden': 'true' }, r.pass ? '✓ ' : '⨯ '), t(r.pass ? T.right : T.wrong)));
    if (r.why) {
      const why = h('div.mc-why', {}, renderMd(t(r.why)));
      typesetIn(why);
      verdict.append(why);
    }
    // A hint after every wrong attempt that is not a typing error, one at a time.
    if (!r.pass && !r.syntax && spec.hints && hintsShown < spec.hints.length) {
      hintsShown++;
      hints.replaceChildren(...spec.hints.slice(0, hintsShown).map((x, i) => {
        const box = h('div.mc-hint', {}, h('strong', {}, t(T.hint).replace('{n}', String(i + 1))), ' ', renderMd(t(x)));
        typesetIn(box);
        return box;
      }));
    }
  };

  async function doCheck(): Promise<void> {
    const answer = input.value();
    if (!answer.trim()) return;
    checkBtn.disabled = true;
    const r = await checkAnswer(spec, answer, { seed: `${props.id}:${seed}` });
    checkBtn.disabled = false;
    if (r.syntax && !exam) { show(r); return; }
    const first = state.attempts === 0;
    state.attempts++;
    state.pass = r.pass;
    state.mistake = r.mistake ?? '';
    state.answer = answer;
    save(answer);
    if (!r.taskError) {
      ctx.record({ kind: 'quiz.answer', item: `math:${ctx.lessonId ?? ''}:${props.id}`, correct: r.pass, score: r.pass ? 1 : 0, confidence: 2, first, concepts: [], context: exam ? 'exam' : 'lesson' });
    }
    show(r);
    report();
  }

  checkBtn.addEventListener('click', () => void doCheck());
  anotherBtn.addEventListener('click', () => {
    // «Другой вариант» must show another task: draw until the variant differs from the one on screen.
    const before = JSON.stringify(vars);
    for (let i = 0; i < 12; i++) {
      seed = String(Math.floor(Math.random() * 2 ** 31));
      if (!props.gen || JSON.stringify(generate(props.gen, seed).vars) !== before) break;
    }
    state.pass = false;
    state.attempts = 0;
    draw();
    save('');
    report();
  });

  root.append(
    ...(props.title ? [h('h3.mc-title', {}, t(props.title))] : []),
    promptBox,
    inputSlot,
    h('div.mc-actions', {}, checkBtn, ...(props.gen && !exam ? [anotherBtn] : [])),
    verdict,
    hints,
    goalsBox,
  );
  draw();
  if (props.gen) save(saved.answer ?? '');
  // The answer given before the reload comes back with its verdict, without a new attempt in the log.
  if (typeof saved.answer === 'string' && saved.answer.trim()) {
    const answer = saved.answer;
    input.set(answer);
    void checkAnswer(spec!, answer, { seed: `${props.id}:${seed}` }).then((r) => {
      if (input.value() !== answer) return;
      state.pass = r.pass;
      state.answer = answer;
      state.mistake = r.mistake ?? '';
      show(r);
      report();
    });
  }
  report();

  return {
    dispose() { root.remove(); },
    describe: () => `${t(props.title ?? bi('Задача', 'Task'))}: ${fill(t(props.prompt), vars)}`,
  };
}

export interface FormulaProps {
  tex: string;
  caption?: Bi;
}

export function mountFormula(el: HTMLElement, props: FormulaProps): Mounted {
  const fig = h('figure.mc-formula', {}, texNode(props.tex, true), ...(props.caption ? [h('figcaption.small.muted', {}, t(props.caption))] : []));
  if (props.caption) typesetIn(fig.querySelector('figcaption') as HTMLElement);
  el.append(fig);
  return { dispose() { fig.remove(); }, describe: () => props.tex };
}
