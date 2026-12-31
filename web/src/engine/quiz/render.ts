// Quiz widgets (08 §3.10). Confidence comes first (01 §14.1), then the
// answer; the feedback explains the chosen distractor, not just "wrong".
// Quizzes teach rather than measure: retry is free, the first attempt is
// what goes into progress.

import { whenAttached } from '../mathcheck/attached';
import { answeredQuiz, externalButton } from '../ai/external-panel';
import { shuffle } from './shuffle';
import { instantiate, seedFor, seedOf } from './params';
export { shuffle };
import { clear, h, icon } from '../../core/dom';
import { bi, t, UI, type Bi } from '../../core/i18n';
import { renderInline, renderMd } from '../../core/markdown';
import { store } from '../../core/store';
import type { Confidence, MathItem, Mounted, QText, QuizGrade, QuizItem } from '../../core/types';
import { fullLine, gradeBugfind, gradeFill, gradeLabel, gradeMatch, gradeMcq, gradeMulti, gradeOrder, gradePredict } from './grade';

export interface QuizCtx {
  context: 'lesson' | 'review' | 'placement' | 'exam';
  /** Show feedback after the answer (off in exams and placement). */
  feedback?: boolean;
  /** Render Bi prose (the lesson passes one with glossary links). */
  md?: (b: Bi) => Node;
  /** The answer given; an exam keeps it in its draft and passes it back as `saved` after a reload. */
  onAnswered?(g: QuizGrade, first: boolean, answer: unknown): void;
  /** An answer to show again, already checked (an exam restored from its draft). */
  saved?: unknown;
}

const Q = {
  order: bi('Расставьте шаги по порядку кнопками «Выше» и «Ниже» или клавишами со стрелками', 'Put in order with the Up and Down buttons or arrow keys'),
  match: bi('Сопоставьте', 'Match'),
  rightPair: bi('Правильно:', 'Right answer:'),
  pick: bi('— выберите —', '— choose —'),
  output: bi('Вывод на самом деле', 'The actual output'),
  yourAnswer: bi('Ваш ответ', 'Your answer'),
  bugline: bi('Нажмите на строку с ошибкой', 'Click the line with the bug'),
  // An item with its own action (a missing line, say) asks for some other line.
  anyLine: bi('Нажмите на нужную строку кода', 'Click the line you mean'),
  saved: bi('Ответ записан', 'Answer saved'),
  up: bi('Выше', 'Up'),
  down: bi('Ниже', 'Down'),
  typeOutput: bi('Что напечатает команда? Впишите вывод', 'What will the command print? Type the output'),
  slot: bi('Место', 'Slot'),
};

/** Backticks of inline code, dropped where the text is shown without markup. */
const unticked = (s: string): string => s.replace(/`([^`]+)`/g, '$1');

/** A plain string is shown as code as it is; only a pair of backticks around the whole of it is dropped. */
const plainCode = (s: string): string => s.replace(/^`([^`]+)`$/, '$1');

/**
 * A select's option cannot hold markup: `code` spans lose their backticks there (personas C1, 17.12.2026).
 * A plain string is already code, so a pair of backticks an author put around it is dropped too (proofreading C2, 30.12.2026).
 */
export const optionText = (q: QText): string => (typeof q === 'string' ? plainCode(q) : unticked(t(q)));

const qtext = (q: QText, cls = ''): HTMLElement => (typeof q === 'string' ? h(`code.qcode${cls}`, {}, plainCode(q)) : h(`span${cls}`, {}, ...renderInline(t(q))));

/**
 * Mount one quiz item. In a lesson an item answered before shows the last
 * answer and its result again after a reload (review round of 11.12.2026:
 * the answer counted, but no option was selected); `fresh` mounts it empty,
 * as the retry button does.
 */
export function mountQuiz(root: HTMLElement, source: QuizItem, ctx: QuizCtx, fresh = false): Mounted {
  // A calculation card gets its numbers here; the retry below mounts the drawn card, so the numbers stay.
  const item = instantiate(source, seedFor(source.id, ctx.context));
  const md = ctx.md ?? ((b: Bi) => renderMd(t(b)));
  const showFeedback = ctx.feedback ?? (ctx.context === 'lesson' || ctx.context === 'review');
  // Confidence marks were removed from the interface; answers are recorded as "I think so".
  const confidence: Confidence = 2;
  let attempts = store.state.quiz[item.id]?.attempts ?? 0;
  const feedback = h('div.q-feedback', { 'aria-live': 'polite' });
  const checkBtn = h('button.btn.primary', { type: 'button', disabled: true }, t(UI.check)) as HTMLButtonElement;
  let answer: () => unknown = () => null;
  let hasAnswer: () => boolean = () => false;
  /** Put a saved answer back into the controls. */
  let restore: (a: unknown) => void = () => {};
  /** Shows a restored answer's result; set when a saved answer is restored. */
  let restoredGrade: (() => void) | null = null;
  const body = h('div.q-body');
  const fire = (el: Element, type = 'change') => el.dispatchEvent(new Event(type));
  const update = () => {
    checkBtn.disabled = !hasAnswer();
  };

  // The options' group is named by the question (ДОС-9/5).
  const promptId = `qp-${Math.random().toString(36).slice(2, 10)}`;
  switch (item.kind) {
    case 'mcq':
    case 'multi': {
      const multi = item.kind === 'multi';
      const name = `q-${item.id}-${Math.random().toString(36).slice(2, 6)}`;
      const picked = new Set<string>();
      const list = h('div.q-options', { role: multi ? 'group' : 'radiogroup', 'aria-labelledby': promptId });
      for (const o of shuffle(item.options, item.id)) {
        const input = h('input', { type: multi ? 'checkbox' : 'radio', name, value: o.id }) as HTMLInputElement;
        input.addEventListener('change', () => {
          if (!multi) picked.clear();
          if (input.checked) picked.add(o.id);
          else picked.delete(o.id);
          update();
        });
        list.append(h('label.q-option', { 'data-id': o.id }, input, qtext(o.text)));
      }
      body.append(list);
      answer = () => (multi ? [...picked] : [...picked][0]);
      hasAnswer = () => picked.size > 0;
      restore = (a) => {
        const ids = new Set((Array.isArray(a) ? a : [a]).filter((x): x is string => typeof x === 'string'));
        for (const input of list.querySelectorAll<HTMLInputElement>('input')) if (ids.has(input.value)) { input.checked = true; fire(input); }
      };
      break;
    }
    case 'order': {
      let order = shuffle(item.steps.map((s) => s.id), item.id);
      const list = h('ol.q-order', { 'aria-label': t(Q.order) });
      // A moved step says its new place (review round 23.12.2026, ДОС-2/2).
      const moved = h('p.sr-only', { 'aria-live': 'polite' });
      const draw = (focusId?: string) => {
        clear(list);
        order.forEach((id, i) => {
          const st = item.steps.find((s) => s.id === id)!;
          const move = (d: number) => {
            const j = i + d;
            if (j < 0 || j >= order.length) return;
            const next = [...order];
            [next[i], next[j]] = [next[j], next[i]];
            order = next;
            draw(id);
            moved.textContent = t(bi('{s}: место {n} из {m}', '{s}: place {n} of {m}')).replace('{s}', optionText(st.text)).replace('{n}', String(j + 1)).replace('{m}', String(order.length));
          };
          const li = h(
            'li.q-order-item',
            {
              tabindex: 0,
              'data-id': id,
              onkeydown: (e: KeyboardEvent) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  move(-1);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  move(1);
                }
              },
            },
            h('span.q-order-n', {}, String(i + 1)),
            qtext(st.text),
            h('span.q-order-btns', {}, h('button.icon-btn', { type: 'button', 'aria-label': t(Q.up), disabled: i === 0, onclick: () => move(-1) }, icon('prev', 'ic rot90')), h('button.icon-btn', { type: 'button', 'aria-label': t(Q.down), disabled: i === order.length - 1, onclick: () => move(1) }, icon('next', 'ic rot90'))),
          );
          list.append(li);
          if (id === focusId) requestAnimationFrame(() => li.focus());
        });
      };
      draw();
      body.append(h('p.q-hint', {}, t(Q.order)), list, moved);
      answer = () => order;
      hasAnswer = () => true;
      restore = (a) => {
        const ids = item.steps.map((s) => s.id);
        if (Array.isArray(a) && a.length === ids.length && ids.every((id) => a.includes(id))) { order = a as string[]; draw(); }
      };
      break;
    }
    case 'match': {
      const chosen: Record<string, string> = {};
      const rights = shuffle(item.pairs, item.id);
      const table = h('div.q-match');
      for (const p of item.pairs) {
        const sel = h('select', { 'aria-label': optionText(p.left) }, h('option', { value: '' }, t(Q.pick)), ...rights.map((r) => h('option', { value: r.id }, optionText(r.right)))) as HTMLSelectElement;
        // The list's face shows the choice whole, wrapped and with its code; the list itself lies over it,
        // transparent, and opens as usual. A closed list cut a long option, and the line that repeated it
        // under the list read as a duplicate (personas p32 Нино and p34 Горан, 31.12.2026).
        const face = h('span.q-pick-face.q-pick-empty', { 'aria-hidden': 'true' }, t(Q.pick));
        sel.addEventListener('change', () => {
          const right = rights.find((r) => r.id === sel.value)?.right;
          clear(face);
          face.append(right !== undefined ? qtext(right) : t(Q.pick));
          face.classList.toggle('q-pick-empty', right === undefined);
          if (sel.value) chosen[p.id] = sel.value;
          else delete chosen[p.id];
          update();
        });
        table.append(h('div.q-match-row', {}, qtext(p.left, '.q-left'), h('span.q-arrow', { 'aria-hidden': 'true' }, '→'), h('div.q-pick', {}, face, sel)));
      }
      body.append(table);
      answer = () => ({ ...chosen });
      hasAnswer = () => Object.keys(chosen).length === item.pairs.length;
      restore = (a) => {
        const saved = (a && typeof a === 'object' ? a : {}) as Record<string, string>;
        table.querySelectorAll<HTMLSelectElement>('select').forEach((sel, i) => { const v = saved[item.pairs[i].id]; if (v && [...sel.options].some((o) => o.value === v)) { sel.value = v; fire(sel); } });
      };
      break;
    }
    case 'fill-command': {
      const input = h('input.q-fill', { type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': t(bi('Команда', 'Command')) }) as HTMLInputElement;
      input.addEventListener('input', update);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !checkBtn.disabled) checkBtn.click();
      });
      const line = h('div.q-cmdline', {}, h('span.prompt', {}, '$ '));
      if (item.template) {
        const [a, b] = item.template.split(/_{3,}/);
        line.append(h('span', {}, a), input, h('span', {}, b ?? ''));
      } else line.append(input);
      body.append(line);
      answer = () => input.value;
      hasAnswer = () => input.value.trim().length > 0;
      restore = (a) => { if (typeof a === 'string') { input.value = a; update(); } };
      break;
    }
    case 'predict-output': {
      body.append(item.program ? h('pre.q-program', { 'data-lang': item.program.lang }, h('code', {}, item.program.src.replace(/\n$/, ''))) : h('pre.q-term', {}, h('span.prompt', {}, '$ '), item.command));
      if (item.options) {
        const name = `q-${item.id}-${Math.random().toString(36).slice(2, 6)}`;
        let picked = '';
        const list = h('div.q-options', { role: 'radiogroup', 'aria-labelledby': promptId });
        for (const o of shuffle(item.options, item.id)) {
          const input = h('input', { type: 'radio', name, value: o.id }) as HTMLInputElement;
          input.addEventListener('change', () => {
            picked = o.id;
            update();
          });
          list.append(h('label.q-option', { 'data-id': o.id }, input, qtext(o.text)));
        }
        body.append(list);
        answer = () => picked;
        hasAnswer = () => !!picked;
        restore = (a) => { for (const input of list.querySelectorAll<HTMLInputElement>('input')) if (input.value === a) { input.checked = true; fire(input); } };
      } else {
        const ta = h('textarea.q-predict', { rows: 3, spellcheck: 'false', placeholder: t(Q.typeOutput), 'aria-label': t(Q.typeOutput) }) as HTMLTextAreaElement;
        ta.addEventListener('input', update);
        body.append(ta);
        answer = () => ta.value;
        hasAnswer = () => ta.value.trim().length > 0;
        restore = (a) => { if (typeof a === 'string') { ta.value = a; update(); } };
      }
      break;
    }
    case 'bugfind': {
      let line = 0;
      const caption = item.action ? Q.anyLine : Q.bugline;
      const code = h('ol.q-code', { 'aria-label': t(caption) });
      t(item.code).split('\n').forEach((text, i) => {
        const b = h('button.q-codeline', { type: 'button', 'aria-pressed': 'false' }, h('span.ln', {}, String(i + 1)), h('code', {}, text || ' '));
        b.addEventListener('click', () => {
          line = i + 1;
          for (const x of code.querySelectorAll('.q-codeline')) x.setAttribute('aria-pressed', 'false');
          b.setAttribute('aria-pressed', 'true');
          update();
        });
        code.append(h('li', {}, b));
      });
      // An item with its own action already says which line to click in the task guide.
      // The lines scroll sideways inside their own block, which core/wide-pre.ts makes reachable from the
      // keyboard and names once it is wider than the screen (accessibility review C2, v10 Н-1).
      body.append(...(item.action ? [] : [h('p.q-hint', {}, t(caption))]), h('div.q-code-scroll', {}, code));
      answer = () => line;
      hasAnswer = () => line > 0;
      restore = (a) => { if (typeof a === 'number') code.querySelectorAll<HTMLButtonElement>('.q-codeline')[a - 1]?.click(); };
      break;
    }
    case 'label': {
      const placed: Record<string, string> = {};
      const { diagram } = item;
      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      svg.setAttribute('viewBox', `0 0 ${diagram.width} ${diagram.height}`);
      svg.setAttribute('class', 'q-label-svg');
      const center = (id: string) => {
        const sl = diagram.slots.find((x) => x.id === id)!;
        return [sl.x + sl.w / 2, sl.y + sl.h / 2];
      };
      for (const e of diagram.edges ?? []) {
        const [x1, y1] = center(e.from);
        const [x2, y2] = center(e.to);
        const ln = document.createElementNS(svgNs, 'line');
        for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) ln.setAttribute(k, String(v));
        ln.setAttribute('class', 'q-label-edge');
        svg.append(ln);
      }
      diagram.slots.forEach((sl, i) => {
        const g = document.createElementNS(svgNs, 'g');
        g.setAttribute('class', `q-slot fam-${sl.family ?? 'neutral'}`);
        const r = document.createElementNS(svgNs, 'rect');
        for (const [k, v] of Object.entries({ x: sl.x, y: sl.y, width: sl.w, height: sl.h, rx: 6 })) r.setAttribute(k, String(v));
        const tx = document.createElementNS(svgNs, 'text');
        tx.setAttribute('x', String(sl.x + sl.w / 2));
        tx.setAttribute('y', String(sl.y + sl.h / 2 + 5));
        tx.setAttribute('text-anchor', 'middle');
        tx.textContent = String(i + 1);
        g.append(r, tx);
        svg.append(g);
      });
      const selects = h('div.q-label-selects');
      diagram.slots.forEach((sl, i) => {
        const sel = h('select', { 'aria-label': `${t(Q.slot)} ${i + 1}` }, h('option', { value: '' }, t(Q.pick)), ...shuffle(item.labels, item.id).map((l) => h('option', { value: l.id }, optionText(l.text)))) as HTMLSelectElement;
        sel.addEventListener('change', () => {
          if (sel.value) placed[sl.id] = sel.value;
          else delete placed[sl.id];
          const txt = svg.querySelectorAll('.q-slot text')[i];
          const lab = item.labels.find((l) => l.id === sel.value);
          if (txt) txt.textContent = lab ? optionText(lab.text) : String(i + 1);
          update();
        });
        selects.append(h('label.q-label-row', {}, h('span.q-order-n', {}, String(i + 1)), sel));
      });
      body.append(h('div.q-label', {}, svg as unknown as HTMLElement, selects));
      answer = () => ({ ...placed });
      hasAnswer = () => Object.keys(placed).length === diagram.slots.length;
      restore = (a) => {
        const saved = (a && typeof a === 'object' ? a : {}) as Record<string, string>;
        selects.querySelectorAll<HTMLSelectElement>('select').forEach((sel, i) => { const v = saved[diagram.slots[i].id]; if (v && [...sel.options].some((o) => o.value === v)) { sel.value = v; fire(sel); } });
      };
      break;
    }
    case 'math': {
      // The formula field, the preview and the checker live in engine/mathcheck and load on first use.
      const seed = seedFor(item.id, ctx.context) ?? seedOf(item.id);
      let field: { value(): unknown; has(): boolean; restore(a: unknown): void } | null = null;
      let pendingRestore: unknown;
      answer = () => field?.value() ?? null;
      hasAnswer = () => !!field?.has();
      restore = (a) => { if (field) field.restore(a); else pendingRestore = a; };
      whenAttached(body, () => void import('../mathcheck/quiz').then((m) => {
        field = m.mountMathItem(body, root.querySelector<HTMLElement>('.q-prompt'), item as MathItem, seed, md, update, () => { if (!checkBtn.disabled) checkBtn.click(); });
        if (pendingRestore !== undefined) {
          field.restore(pendingRestore);
          update();
          if (field.has() && restoredGrade) restoredGrade();
        }
        update();
      }));
      break;
    }
  }

  update();

  const show = (g: QuizGrade, extra?: Node) => {
    clear(feedback);
    if (!showFeedback) {
      feedback.append(h('p.q-result.neutral', { tabindex: -1 }, icon('check'), t(Q.saved)));
      return;
    }
    feedback.append(
      h('p.q-result', { class: g.correct ? 'ok' : 'err', tabindex: -1 }, h('span.st-icon', { 'aria-hidden': 'true' }, g.correct ? '✓' : '⨯'), g.reason && !g.correct ? h('span', {}, ...renderInline(t(g.reason))) : t(g.correct ? UI.correct : UI.wrong), !g.correct && g.score > 0 ? h('span.muted', {}, t(bi(' · Часть ответа верна.', ' · Part of the answer is correct.'))) : null),
      ...g.feedback.map((b) => h('div.q-why', {}, md(b))),
    );
    if (extra) feedback.append(extra);
    // The explanations of a math item hold formulas.
    if (item.kind === 'math')
      import('../mathcheck/tex')
        .then((m) => m.typesetIn(feedback))
        .catch(() => {}); // the checked answer is on the page, so the item is attached
    if (!g.correct || item.kind === 'predict-output') {
      const again = h('button.btn.ghost', { type: 'button' }, icon('repeat'), t(UI.retry));
      again.addEventListener('click', () => {
        mountQuiz(root, item, ctx, true);
      });
      feedback.append(again);
    }
  };

  type Graded = { g: QuizGrade; extra?: Node; actual?: string };
  // Synchronous where the grader is, so a click is answered in the same task as before.
  const grade = (a: unknown): Graded | Promise<Graded> => {
    switch (item.kind) {
      case 'mcq':
        return { g: gradeMcq(item, a as string) };
      case 'multi':
        return { g: gradeMulti(item, a as string[]) };
      case 'order':
        return { g: gradeOrder(item, a as string[]) };
      case 'match':
        return { g: gradeMatch(item, a as Record<string, string>) };
      case 'fill-command':
        // The whole line is shown only for a right answer: under a wrong one it looked like the reference while it
        // only echoed the learner's input (p35 Рафаэль, m7 LogsQL).
        return gradeFill(item, a as string).then((g) => ({ g, extra: showFeedback && g.correct ? h('pre.q-term', {}, h('span.prompt', {}, '$ '), fullLine(item, a as string)) : undefined }));
      case 'predict-output':
        return gradePredict(item, a as string).then((r) => ({ g: r, actual: r.actual, extra: showFeedback ? h('figure.q-actual', {}, h('figcaption', {}, t(Q.output)), item.program ? h('pre.q-term', {}, r.actual) : h('pre.q-term', {}, h('span.prompt', {}, '$ '), item.command, '\n', r.actual)) : undefined }));
      case 'bugfind':
        return { g: gradeBugfind(item, a as number) };
      case 'label':
        return { g: gradeLabel(item, a as Record<string, string>) };
      case 'math':
        return import('../mathcheck/quiz').then((m) => m.gradeMathItem(item, a)).then((g) => ({ g }));
    }
  };

  /** Mark the options, lock the controls and show the result of an answer. */
  const present = (a: unknown, r: Graded) => {
    const { g } = r;
    if (showFeedback) {
      for (const lab of root.querySelectorAll<HTMLElement>('.q-option')) {
        const o = 'options' in item ? item.options?.find((x) => x.id === lab.dataset.id) : undefined;
        lab.classList.toggle('is-right', !!o?.correct && g.correct);
      }
      if (item.kind === 'match') {
        root.querySelectorAll<HTMLElement>('.q-match-row').forEach((row, i) => {
          const pair = item.pairs[i];
          const right = (a as Record<string, string>)[pair.id] === pair.id;
          row.classList.add(right ? 'is-right' : 'is-wrong');
          // A right pair is marked by its border; only a wrong one gets the right answer written out.
          if (!right) row.append(h('span.q-correction', {}, t(Q.rightPair), ' ', qtext(pair.right)));
        });
      }
      root.querySelectorAll<HTMLInputElement>('.q-body input, .q-body select, .q-body textarea, .q-body button').forEach((x) => (x.disabled = true));
    }
    show(g, r.extra);
    if (showFeedback && ctx.context !== 'exam' && ctx.context !== 'placement') feedback.append(externalButton(answeredQuiz(item, a, g, r.actual)));
  };

  checkBtn.addEventListener('click', async () => {
    if (!confidence || !hasAnswer()) return;
    checkBtn.disabled = true;
    const a = answer();
    const pending = grade(a);
    const r = pending instanceof Promise ? await pending : pending;
    const first = attempts === 0;
    attempts++;
    store.record({ kind: 'quiz.answer', item: item.id, correct: r.g.correct, score: r.g.score, confidence, first, concepts: item.concepts ?? [], context: ctx.context, ...(ctx.context === 'lesson' || ctx.context === 'review' ? { answer: a } : {}) });
    present(a, r);
    // The focus goes to the result, so a screen reader keeps its place after «Check» (review round 23.12.2026, ДОС-9/3).
    feedback.querySelector<HTMLElement>('.q-result')?.focus({ preventScroll: true });
    ctx.onAnswered?.(r.g, first, a);
  });

  const actions: Record<QuizItem['kind'], Bi> = {
    mcq: bi('Выберите один ответ ниже.', 'Select one answer below.'),
    multi: bi('Отметьте все верные ответы ниже.', 'Select all correct answers below.'),
    order: bi('Расставьте шаги кнопками «Выше» и «Ниже».', 'Arrange the steps with the Up and Down buttons.'),
    match: bi('Выберите соответствие в каждом списке ниже.', 'Choose a match in every list below.'),
    'fill-command': bi('Впишите команду или пропущенную часть команды в поле ниже.', 'Enter the command or its missing part in the field below.'),
    'predict-output': item.kind === 'predict-output' && item.program
      ? item.options ? bi('Выберите из вариантов ниже, что напечатает программа.', 'Select below what the program prints.') : bi('Впишите в поле ниже, что напечатает программа, строка в строку.', 'Enter below what the program prints, line for line.')
      : item.kind === 'predict-output' && item.options ? bi('Выберите ожидаемый вывод команды из вариантов ниже.', 'Select the expected command output below.') : bi('Впишите ожидаемый вывод команды в поле ниже.', 'Enter the expected command output below.'),
    bugfind: (item.kind === 'bugfind' && item.action) || bi('Нажмите на строку кода, в которой находится ошибка.', 'Click the line of code that contains the error.'),
    label: bi('Выберите подпись для каждого номера на схеме в списках ниже.', 'Choose a label for each diagram number in the lists below.'),
    math: bi('Впишите ответ в поле формулы или в текстовое поле ниже.', 'Enter the answer in the formula field or the text field below.'),
  };
  // A prompt that already asks to mark all correct options is not told so twice (review round 23.12.2026, note of the editor).
  const saysAll = item.kind === 'multi' && /(отметьте|выберите) все|(mark|select|choose|tick) all/i.test(t(item.prompt));
  const guide = h('p.task-guide', {}, saysAll ? '' : `${t(actions[item.kind])} `, t(showFeedback
    ? bi('Затем нажмите «Проверить». Под ответом появятся результат и объяснение.', 'Then press “Check”. The result and explanation appear below.')
    : bi('Затем нажмите «Проверить». Появится «Ответ записан», после чего можно перейти дальше. Оценка появится в итогах проверки.' , 'Then press “Check”. “Answer saved” confirms submission and you can continue. Your grade appears in the final results.')));
  const prompt = h('div.q-prompt', { id: promptId }, md(item.prompt));
  clear(root);
  root.append(h('div.quiz-item', { 'data-kind': item.kind, 'data-id': item.id }, prompt, guide, body, h('div.q-actions', {}, checkBtn), feedback));
  const saved = ctx.saved !== undefined ? ctx.saved : store.state.quiz[item.id]?.last;
  if (!fresh && (ctx.context === 'lesson' || ctx.saved !== undefined) && saved !== undefined) {
    // A math item mounts its field asynchronously: it shows the saved result once the field is there.
    restoredGrade = () => {
      checkBtn.disabled = true;
      const a = answer();
      void Promise.resolve(grade(a)).then((r) => present(a, r));
    };
    restore(saved);
    if (hasAnswer()) restoredGrade();
  }
  return {
    dispose: () => clear(root),
    describe: () => `${t(item.prompt)} (${item.kind})`,
  };
}
