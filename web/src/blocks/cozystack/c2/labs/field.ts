// An answer field in a lab step (C2-DESIGN: «ответ в поле шага»): the
// learner types a short answer (a release name, a pool size, the remainder a
// refusal named), the field says at once whether it is right and why, and the
// goal of the field ticks once a right answer was given. Whether an answer is
// right can depend on the platform at the moment (the pool the learner's own
// quotas left): `accept` reads the facts the steps panel last received. The
// question widget of C1 (c1/labs/common.ts `choice`) is the pattern.

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import type { WorkshopWidget } from '../../../../engine/workshop/types';
import { LAB_FIELDS_KEY } from '../../../../engine/cozystack-kw/lab-types';

export interface FieldSpec {
  /** Whether the typed answer is right now; `value` is trimmed. */
  accept: (value: string, f: CozyStepFacts | null) => boolean;
  /** Shown after a right answer: what the answer means. */
  right: Bi | ((f: CozyStepFacts | null) => Bi);
  /** Shown after a wrong answer: where to look, without the answer. */
  wrong: Bi | ((value: string, f: CozyStepFacts | null) => Bi);
  /** The placeholder of the input, e.g. `<namespace>/<name>`; a `Bi` when it is words to translate. */
  placeholder?: string | Bi;
}

// ПРА-9/2: the right answers are kept with the page's storage, so that a reload (the platform comes
// back from its last snapshot) does not send the learner back to fields they already answered.
const load = (): Map<string, string> => {
  try { return new Map(Object.entries(JSON.parse(globalThis.localStorage?.getItem(LAB_FIELDS_KEY) ?? '{}') as Record<string, string>)); } catch { return new Map(); }
};
const answers = load();
const save = () => { try { globalThis.localStorage?.setItem(LAB_FIELDS_KEY, JSON.stringify(Object.fromEntries(answers))); } catch { /* private mode: the answers live as long as the page */ } };

/** Submits `value` to field `key` with the facts of the moment; returns whether it was right. The steps panel and the tests call it. */
export function submit(key: string, spec: FieldSpec, value: string, f: CozyStepFacts | null): boolean {
  const v = value.trim();
  const ok = !!v && spec.accept(v, f);
  if (ok) { answers.set(key, v); save(); }
  return ok;
}

/** Whether field `key` holds a right answer. */
export const filled = (key: string) => answers.has(key);
/** The right answer given to field `key`, if any. */
export const filledWith = (key: string) => answers.get(key);
/** Tests: forget the answers. */
export function resetFields(): void { answers.clear(); save(); }

const UI = {
  right: bi('Верно.', 'Right.'),
  wrong: bi('Ответ не подходит. Перечитайте подсказку шага и попробуйте ещё раз.', 'That answer does not fit. Reread the step’s hint and try again.'),
  check: bi('Проверить', 'Check'),
  empty: bi('Впишите ответ и нажмите «Проверить».', 'Type the answer and press “Check”.'),
};

export type FieldWidget = WorkshopWidget & { field: { key: string; spec: FieldSpec } };

const pick = <A extends unknown[]>(x: Bi | ((...a: A) => Bi), ...a: A): Bi => (typeof x === 'function' ? x(...a) : x);

/** Text with `code` spans as nodes: the code between backticks becomes a `code` element. */
const inline = (text: string): (string | HTMLElement)[] =>
  text.split(/(`[^`]+`)/).filter((part) => part !== '').map((part) => (part.startsWith('`') && part.endsWith('`') && part.length > 1 ? h('code', {}, part.slice(1, -1)) : part));

/** An answer field in a part's text; its goal checks `filled(key)`. */
export function field(key: string, question: Bi, spec: FieldSpec): FieldWidget {
  return {
    field: { key, spec },
    widget(ctx) {
      let last: CozyStepFacts | null = null;
      const note = h('p.ws-an-note', { 'aria-live': 'polite' }, t(UI.empty));
      const say = (ok: boolean, text: Bi) => {
        clear(note);
        // `code` in the explanation is shown as code, as the question widget of C1 does.
        note.append(...inline(`${t(ok ? UI.right : UI.wrong)} ${t(text)}`));
      };
      // The question is shown with its code too; the input's label is read aloud, so it gets the plain words.
      const input = h('input.ws-an-input', { type: 'text', 'aria-label': t(question).replace(/`([^`]+)`/g, '$1'), placeholder: t(spec.placeholder ?? ''), spellcheck: 'false', autocomplete: 'off', 'data-field': key }) as HTMLInputElement;
      input.value = answers.get(key) ?? '';
      const button = h('button.ws-an-tab', { type: 'button' }, t(UI.check)) as HTMLButtonElement;
      const run = () => {
        const v = input.value.trim();
        if (!v) { clear(note); note.append(t(UI.empty)); return; }
        const ok = submit(key, spec, v, last);
        say(ok, ok ? pick(spec.right, last) : pick(spec.wrong, v, last));
        if (ok) ctx.checkNow?.();
      };
      button.addEventListener('click', run);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
      ctx.subscribe((f) => {
        const first = !last;
        last = f as CozyStepFacts;
        if (first && answers.has(key)) say(true, pick(spec.right, last));
      });
      return h('figure.ws-anatomy', { 'data-widget': 'field' }, h('figcaption.ws-an-title', {}, ...inline(t(question))), h('div.ws-an-tabs', {}, input, button), note);
    },
  };
}
