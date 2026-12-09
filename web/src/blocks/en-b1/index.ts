// English B1: the B1 level course of the General English track (products.ts,
// track `english`). Phase 0 of the school: module 2, "Narratives", is built
// end to end with every new component of the school in its first working
// form; the other modules are listed and come later. Design:
// ~/projects/damn-academy/english/PLAN.ru.md and RESEARCH.md.
// RU-DRAFT: every Russian string in this folder is an agent's draft waiting for the owner's rewrite.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule } from '../../core/types';
import { LESSONS } from './lessons';
import { timelineExplainer } from './timeline';

/** The ten modules of B1 (RESEARCH.md, section 4.3); only module 2 has lessons in phase 0. */
export const EN_B1_MODULES: CourseModule[] = [
  { title: bi('RU-DRAFT: 1. Жизнь до сих пор', '1. Life so far'), lessons: [] },
  { title: bi('RU-DRAFT: 2. Рассказы о прошлом', '2. Narratives'), lessons: LESSONS.map((l) => l.id) },
  { title: bi('RU-DRAFT: 3. Процессы', '3. Processes'), lessons: [] },
  { title: bi('RU-DRAFT: 4. Воображаемые миры', '4. Imagined worlds'), lessons: [] },
  { title: bi('RU-DRAFT: 5. Кто что сказал', '5. Who said what'), lessons: [] },
  { title: bi('RU-DRAFT: 6. Определения', '6. Defining things'), lessons: [] },
  { title: bi('RU-DRAFT: 7. Догадки', '7. Guessing'), lessons: [] },
  { title: bi('RU-DRAFT: 8. Глагольные конструкции', '8. Verb patterns'), lessons: [] },
  { title: bi('RU-DRAFT: 9. Артикли подробно', '9. Articles in depth'), lessons: [] },
  { title: bi('RU-DRAFT: 10. Дискуссия', '10. Discussion'), lessons: [] },
];

const block: Block = {
  id: 'en-b1',
  order: 1210,
  hidden: true,
  cefr: 'B1',
  title: bi('Английский B1: самостоятельный пользователь', 'English B1: independent user'),
  summary: bi('RU-DRAFT: Курс уровня B1: рассказы о прошлом, процессы, предположения, чужая речь и дискуссия.', 'The B1 course: stories about the past, processes, hypotheticals, reported speech and discussion.'),
  checklistStep: null,
  levels: {
    beginner: bi('RU-DRAFT: Уровень A2 пройден недавно', 'You have just finished A2'),
    intermediate: bi('RU-DRAFT: Учили грамматику раньше, но говорите с трудом', 'You learnt the grammar before but speak with difficulty'),
    experienced: bi('RU-DRAFT: Повторяете B1 перед B2', 'You are revising B1 before B2'),
  },
  modules: EN_B1_MODULES,
  lessons: LESSONS.map((l) => l.id),
  sources: { en: [], ru: [] },
  placement: [],
};

export default defineModule({
  blocks: [block],
  lessons: LESSONS,
  explainers: [timelineExplainer],
});
