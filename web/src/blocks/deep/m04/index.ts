// Module 4 «Нагрузки и планирование» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-04/). One course module: eight theory
// lessons with their practice inline, then the practice lessons at the end of
// the module (the module's practice, the labs), then the final lesson with the
// module quiz and the module exam. Every hands-on step is a terminal on a
// Kubernetes cluster of its own (the simulator, or a real cluster where the
// task allows it). The presenter layer goes on top as a view. The pattern:
// ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { batch, BATCH_QUIZ } from './l-batch';
import { drain, DRAIN_QUIZ } from './l-drain';
import { pressure, PRESSURE_QUIZ } from './l-pressure';
import { priority, PRIORITY_QUIZ } from './l-priority';
import { rollout, ROLLOUT_QUIZ } from './l-rollout';
import { scheduling, SCHEDULING_QUIZ } from './l-scheduling';
import { spread, SPREAD_QUIZ } from './l-spread';
import { stateful, STATEFUL_QUIZ } from './l-stateful';
import { m04Practice } from './practice';
import { labRollout } from './lab-rollout';
import { labPending } from './lab-pending';
import { labMaintenance } from './lab-maintenance';
import { labBatch } from './lab-batch';
import { final, FINAL_QUIZ } from './final';
import { M04_EXAM } from './exam';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER, quizAnswer } from './presenter';

export { M04_CONCEPTS } from './concepts';
export { explainersM04 } from './explainers';

/** Theory lessons, in the order of the course plan. */
export const M04_THEORY: Lesson[] = [rollout, stateful, batch, scheduling, spread, priority, drain, pressure];
/** Practice lessons at the end of the module: the module's practice, then the labs. */
export const M04_PRACTICE: Lesson[] = [m04Practice, labRollout, labPending, labMaintenance, labBatch];

export const M04_QUIZ: QuizItem[] = [...ROLLOUT_QUIZ, ...STATEFUL_QUIZ, ...BATCH_QUIZ, ...SCHEDULING_QUIZ, ...SPREAD_QUIZ, ...PRIORITY_QUIZ, ...DRAIN_QUIZ, ...PRESSURE_QUIZ, ...FINAL_QUIZ];
const BANK = new Map(M04_QUIZ.map((q) => [q.id, q]));

// The presenter layer goes onto the sections by id and onto the lesson; a quiz
// portion gets the expected answers of its items.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id];
  if (!notes) return l;
  const sections = l.sections.map((s) => {
    const note = notes[s.id];
    if (!note) return s;
    const answer = s.kind === 'quiz' && !note.answer ? quizAnswer(s.items.map((x) => (typeof x === 'string' ? x : x.id)), BANK) : note.answer;
    return { ...s, presenter: { ...note, ...(answer ? { answer } : {}) } };
  });
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

export const M04_LESSONS: Lesson[] = [...M04_THEORY, ...M04_PRACTICE, final].map(withPresenter);
export const M04_EXAMS: Exam[] = [M04_EXAM];

export const M04_MODULE: CourseModule = {
  title: bi('Модуль 4. Нагрузки и планирование', 'Module 4. Workloads and scheduling'),
  lessons: M04_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M04_EXAM.id,
};
