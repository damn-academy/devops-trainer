// Practice lessons of the course: the labs at the end of a module (the
// homework labs, a build-it-yourself task) as lessons of the course `deep`,
// each on a fresh machine of its own (widget linux.lab), with the way back to
// the theory lesson the lab practises. Ids are `deep.mNN.lab-<slug>` (see
// ~/projects/damn-academy/deep/STRUCTURE.md).

import { bi, type Bi } from '../../core/i18n';
import type { Lesson, Level, Section, Sources } from '../../core/types';
import type { DeepLabProps, DeepGoal } from './lab';

/** The link back to the theory lesson `deep.<slug>`. */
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

/** A practice lesson `id` of the course `deep` that practises the theory lesson `deep.<theory.slug>`. */
export function practiceLesson(p: { id: string; title: Bi; summary: Bi; intro: Bi; minutes: number; sources: Sources; sections: Section[]; uses?: string[]; theory: { slug: string; title: Bi } }): Lesson {
  return {
    id: p.id,
    block: 'deep',
    title: p.title,
    summary: p.summary,
    introduces: [],
    uses: p.uses ?? [],
    tier: 'core',
    minutes: p.minutes,
    sources: p.sources,
    sections: [{ id: 'intro', kind: 'text', step: 'hook', body: p.intro }, theory(p.theory.slug, p.theory.title), ...p.sections],
  };
}
