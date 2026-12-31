// Small builders for the lessons of module 12: sections of the lesson
// anatomy with both languages side by side, so the lesson files read as text.

import { bi, type Bi } from '../../../core/i18n';
import type { CalloutSection, LessonStep, QuizItem, QuizOption, QuizSection, Section, TextSection, WidgetSection } from '../../../core/types';
import type { CpTaskDef } from './cp-types';

export const text = (id: string, step: LessonStep, ru: string, en: string, title?: [string, string], detail?: boolean): TextSection => ({
  id,
  kind: 'text',
  step,
  body: bi(ru, en),
  ...(title ? { title: bi(title[0], title[1]) } : {}),
  ...(detail ? { detail: true } : {}),
});

/** The instruction panel above a widget: what to press and what to look at. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', role: 'howto', step: 'try', body: bi(ru, en) });

export const why = (id: string, ru: string, en: string, title: [string, string]): CalloutSection => ({ id, kind: 'callout', tone: 'why', step: 'explain', title: bi(title[0], title[1]), body: bi(ru, en) });

export const cpWidget = (id: string, tasks: CpTaskDef[], step: LessonStep = 'try'): WidgetSection => ({
  id,
  kind: 'widget',
  step,
  widget: 'fold.cp',
  props: tasks.length === 1 ? { task: tasks[0] } : { tasks, series: true },
});

export const simWidget = (id: string, props: Record<string, unknown>, step: LessonStep = 'look'): WidgetSection => ({ id, kind: 'widget', step, widget: 'fold.sim', props });

/** A quiz section that shows bank items by id (the items are exported to the module's quiz bank). */
export const quiz = (id: string, items: QuizItem[], title?: [string, string]): QuizSection => ({ id, kind: 'quiz', step: 'exit', items: items.map((i) => i.id), ...(title ? { title: bi(title[0], title[1]) } : {}) });

/** A one-answer question: the right option first, then each wrong one with why it is wrong. */
export function mcq(id: string, prompt: Bi, right: Bi, wrong: [Bi, Bi][], concepts: string[], explain?: Bi): QuizItem {
  const options: QuizOption[] = [{ id: 'a', text: right, correct: true }, ...wrong.map(([text, why], i) => ({ id: String.fromCharCode(98 + i), text, why }))];
  return { id, kind: 'mcq', prompt, options, concepts, ...(explain ? { explain } : {}) };
}

export type { Section };
