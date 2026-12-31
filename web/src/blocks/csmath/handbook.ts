// The course handbook `csmath-handbook` (plan §11.5): the offline corpus the
// module exams open (`allowedDocs: ['csmath-handbook']`). It is built from the
// concept registry, not written by hand: one page per built module and page
// language, with a section per concept giving its definition and the lesson
// that introduces it. A module adds theorems and tables of its own through
// its `_DOCS` export with the same source.

import type { Concept, DocPage, Lesson } from '../../core/types';
import { moduleOfLesson } from './concepts';

export const HANDBOOK = 'csmath-handbook';

const TITLE = { ru: 'Справочник курса «Математика для информатики и ИИ»', en: 'Handbook of the course “Mathematics for computer science and AI”' };

export function handbookPages(concepts: Concept[], lessons: Lesson[]): DocPage[] {
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const modules = new Map<number, Concept[]>();
  for (const c of concepts) {
    if (!lessonById.has(c.introducedIn)) continue;
    const m = moduleOfLesson(c.introducedIn);
    (modules.get(m) ?? modules.set(m, []).get(m)!).push(c);
  }
  return [...modules.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([m, list]) =>
      (['ru', 'en'] as const).map((lang): DocPage => ({
        id: `${HANDBOOK}/${lang}/m${String(m).padStart(2, '0')}`,
        source: HANDBOOK,
        title: `${TITLE[lang]} · ${lang === 'ru' ? 'модуль' : 'module'} ${m}`,
        version: '1',
        sections: list.map((c) => ({
          id: c.id.replace('csmath.', ''),
          title: c.term[lang],
          body: `${c.short[lang]}\n${lang === 'ru' ? 'Урок' : 'Lesson'}: ${lessonById.get(c.introducedIn)!.title[lang]}`,
        })),
      })),
    );
}
