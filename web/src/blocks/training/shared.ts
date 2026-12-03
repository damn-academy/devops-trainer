// Helpers of the trainer lessons: one lesson's tasks again, from scratch, on
// a fresh machine (widget linux.lab), with the way back to the theory lesson
// and the lead's explanations after the lab.

import { bi, type Bi } from '../../core/i18n';
import type { Lesson, Level, Section, Sources } from '../../core/types';
import type { DeepLabProps, DeepGoal } from './lab';

/** The link back to the theory lesson. */
export function theory(slug: string, title: Bi): Section {
  return {
    id: 'theory',
    kind: 'callout',
    tone: 'note',
    step: 'hook',
    body: bi(
      `Теория к этим заданиям — в уроке [«${title.ru}»](#/lesson/deep.${slug}).`,
      `The theory for these tasks is in the lesson [“${title.en}”](#/lesson/deep.${slug}).`,
    ),
  };
}

export function lab(id: string, props: DeepLabProps, levels?: Level[]): Section {
  return { id, kind: 'widget', step: 'practice', widget: 'linux.lab', props, ...(levels ? { levels } : {}) };
}

/** The lead's "Пояснение после выполнения" of the goals, one paragraph each, after the lab. */
export function explanations(id: string, goals: DeepGoal[], levels?: Level[]): Section[] {
  const xs = goals.filter((g) => g.explain).map((g) => g.explain!);
  if (!xs.length) return [];
  return [{ id, kind: 'text', step: 'review', body: bi(xs.map((x) => x.ru).join('\n\n'), xs.map((x) => x.en).join('\n\n')), ...(levels ? { levels } : {}) }];
}

/** `theory` names the theory lesson to link back to (default: deep.<slug> with the same title). */
export function trainerLesson(p: { slug: string; title: Bi; intro: Bi; minutes: number; sources: Sources; sections: Section[]; uses?: string[]; theory?: { slug: string; title: Bi } }): Lesson {
  const back = p.theory ?? { slug: p.slug, title: p.title };
  return {
    id: `training.${p.slug}`,
    block: 'training',
    title: p.title,
    introduces: [],
    uses: p.uses ?? [],
    tier: 'core',
    minutes: p.minutes,
    sources: p.sources,
    sections: [{ id: 'intro', kind: 'text', step: 'hook', body: p.intro }, theory(back.slug, back.title), ...p.sections],
  };
}
