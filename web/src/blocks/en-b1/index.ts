// English B1: the B1 level course of the General English track (products.ts,
// track `english`). Module 2, "Narratives", was built first with every new
// component of the school in its first working form; module 1, "Life so
// far", module 3, "Processes", module 4, "Imagined worlds", and module 5, "Who said what",
// follow it on the same engines. The other
// modules are listed and come later. Design:
// ~/projects/damn-academy/english/PLAN.ru.md and RESEARCH.md.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule } from '../../core/types';
import { LESSONS, MODULE2_EXAM } from './lessons';
import { LESSONS_M1, MODULE1_EXAM } from './lessons-m1';
import { LESSONS_M3, MODULE3_EXAM } from './lessons-m3';
import { LESSONS_M4, MODULE4_EXAM } from './lessons-m4';
import { LESSONS_M5, MODULE5_EXAM } from './lessons-m5';
import { LESSONS_M7, MODULE7_EXAM } from './lessons-m7';
import { LESSONS_M8, MODULE8_EXAM } from './lessons-m8';
import { LESSONS_M10, MODULE10_EXAM } from './lessons-m10';
import { LESSONS_M6, MODULE6_EXAM } from './lessons-m6';
import { LESSONS_M9, MODULE9_EXAM } from './lessons-m9';
import { nowlineExplainer } from './nowline';
import { stressExplainer } from './stress';
import { voiceExplainer } from './voice';
import { worldsExplainer } from './worlds';
import { relayExplainer } from './relay';
import { cluesExplainer } from './clues';
import { mindsExplainer } from './minds';
import { aimExplainer } from './aim';
import { toneExplainer } from './tone';
import { whichExplainer } from './which';
import { workdayExplainer } from './workday';
import { timelineExplainer } from './timeline';

/** The ten modules of B1 (RESEARCH.md, section 4.3); all ten modules have lessons. */
export const EN_B1_MODULES: CourseModule[] = [
  { title: bi('1. Что с вами уже случалось', '1. Life so far'), lessons: LESSONS_M1.map((l) => l.id), exam: MODULE1_EXAM.id },
  { title: bi('2. Рассказы о прошлом', '2. Narratives'), lessons: LESSONS.map((l) => l.id), exam: MODULE2_EXAM.id },
  { title: bi('3. Как всё устроено и делается', '3. Processes'), lessons: LESSONS_M3.map((l) => l.id), exam: MODULE3_EXAM.id },
  { title: bi('4. Если бы всё было иначе', '4. Imagined worlds'), lessons: LESSONS_M4.map((l) => l.id), exam: MODULE4_EXAM.id },
  { title: bi('5. Кто что сказал', '5. Who said what'), lessons: LESSONS_M5.map((l) => l.id), exam: MODULE5_EXAM.id },
  { title: bi('6. Как объяснить, о чём речь', '6. Defining things'), lessons: LESSONS_M6.map((l) => l.id), exam: MODULE6_EXAM.id },
  { title: bi('7. Догадки и предположения', '7. Guessing'), lessons: LESSONS_M7.map((l) => l.id), exam: MODULE7_EXAM.id },
  { title: bi('8. Глагольные конструкции', '8. Verb patterns'), lessons: LESSONS_M8.map((l) => l.id), exam: MODULE8_EXAM.id },
  { title: bi('9. Артикли подробно', '9. Articles in depth'), lessons: LESSONS_M9.map((l) => l.id), exam: MODULE9_EXAM.id },
  { title: bi('10. Спор и обсуждение', '10. Discussion'), lessons: LESSONS_M10.map((l) => l.id), exam: MODULE10_EXAM.id },
];

const block: Block = {
  id: 'en-b1',
  order: 1210,
  hidden: true,
  cefr: 'B1',
  title: bi('Английский B1: самостоятельный пользователь', 'English B1: independent user'),
  summary: bi('Курс уровня B1, на котором вы учитесь рассказывать о прошлом, объяснять, как устроены вещи, строить предположения, передавать чужие слова и спорить.', 'The B1 course: stories about the past, processes, hypotheticals, reported speech and discussion.'),
  checklistStep: null,
  levels: {
    beginner: bi('Вы недавно закончили уровень A2', 'You have just finished A2'),
    intermediate: bi('Вы учили грамматику раньше, но говорите с трудом', 'You learnt the grammar before but speak with difficulty'),
    experienced: bi('Вы повторяете B1 перед переходом на B2', 'You are revising B1 before B2'),
  },
  modules: EN_B1_MODULES,
  lessons: [...LESSONS_M1, ...LESSONS, ...LESSONS_M3, ...LESSONS_M4, ...LESSONS_M5, ...LESSONS_M6, ...LESSONS_M7, ...LESSONS_M8, ...LESSONS_M9, ...LESSONS_M10].map((l) => l.id),
  sources: { en: [], ru: [] },
  placement: [],
};

export default defineModule({
  blocks: [block],
  lessons: [...LESSONS_M1, ...LESSONS, ...LESSONS_M3, ...LESSONS_M4, ...LESSONS_M5, ...LESSONS_M6, ...LESSONS_M7, ...LESSONS_M8, ...LESSONS_M9, ...LESSONS_M10],
  exams: [MODULE1_EXAM, MODULE2_EXAM, MODULE3_EXAM, MODULE4_EXAM, MODULE5_EXAM, MODULE6_EXAM, MODULE7_EXAM, MODULE8_EXAM, MODULE9_EXAM, MODULE10_EXAM],
  explainers: [nowlineExplainer, workdayExplainer, timelineExplainer, voiceExplainer, stressExplainer, worldsExplainer, relayExplainer, whichExplainer, cluesExplainer, aimExplainer, mindsExplainer, toneExplainer],
});
