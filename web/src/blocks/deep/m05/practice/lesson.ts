// The practice lessons at the end of module 5 (ids deep.m05.*): the tasks of
// the module's lessons again from scratch, the homework labs, and the module
// quiz. They live in the course `deep` itself, after the theory lessons.

import { bi, type Bi } from '../../../../core/i18n';
import type { Lesson, Section, Sources } from '../../../../core/types';

type Theory = { slug: string; title: Bi };

/** The link back to the theory lesson (or lessons). */
export function theoryLink(t: Theory | Theory[]): Section {
  const all = Array.isArray(t) ? t : [t];
  const ru = all.map((x) => `[«${x.title.ru}»](#/lesson/deep.${x.slug})`).join(', ');
  const en = all.map((x) => `[“${x.title.en}”](#/lesson/deep.${x.slug})`).join(', ');
  return {
    id: 'theory',
    kind: 'callout',
    tone: 'note',
    step: 'hook',
    body: all.length === 1 ? bi(`Теория к этим заданиям — в уроке ${ru}.`, `The theory for these tasks is in the lesson ${en}.`) : bi(`Теория к этим заданиям — в уроках ${ru}.`, `The theory for these tasks is in the lessons ${en}.`),
  };
}

export function practiceLesson(p: { slug: string; title: Bi; intro: Bi; minutes: number; sources: Sources; sections: Section[]; uses?: string[]; theory?: Theory | Theory[] }): Lesson {
  return {
    id: `deep.m05.${p.slug}`,
    block: 'deep',
    title: p.title,
    summary: p.intro,
    introduces: [],
    uses: p.uses ?? [],
    tier: 'core',
    minutes: p.minutes,
    sources: p.sources,
    sections: [{ id: 'intro', kind: 'text', step: 'hook', body: p.intro }, ...(p.theory ? [theoryLink(p.theory)] : []), ...p.sections],
  };
}

/** The last section of a theory lesson of module 5: the way to its practice lesson. */
export function practiceLink(slug: string): Section {
  return {
    id: 'practice',
    kind: 'callout',
    tone: 'note',
    step: 'review',
    title: bi('Практика', 'Practice'),
    body: bi(
      `Задания к этому уроку с нуля, без подсказок урока, собраны в практическом занятии модуля: [открыть задания](#/lesson/deep.m05.${slug}).`,
      `The tasks of this lesson from scratch, without the lesson’s guidance, are in the module’s practice lesson: [open the tasks](#/lesson/deep.m05.${slug}).`,
    ),
  };
}
