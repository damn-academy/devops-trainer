// Module 1 «Контейнеризация изнутри» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-01/). One course module: the theory
// lessons, each with its practice inline (deep.step on the lesson's real
// machine right after the idea it practises), then the practice lessons at
// the end of the module (the container by hand, the homework labs), then the
// module quiz and the module exam. The presenter layer goes on top as a view.
// The pattern for other modules: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { intro, INTRO_QUIZ } from './l0-intro';
import { ns, NS_QUIZ } from './l1-ns';
import { pid1, PID1_QUIZ } from './l2-pid1';
import { rootfs, ROOTFS_QUIZ } from './l3-rootfs';
import { boundaries, BOUNDARIES_QUIZ } from './l4-boundaries';
import { cgroups, CGROUPS_QUIZ } from './l5-cgroups';
import { net, NET_QUIZ } from './l6-net';
import { runtime, RUNTIME_QUIZ } from './l7-runtime';
import { hardening, HARDENING_QUIZ } from './l8-hardening';
import { byHand } from './l9-by-hand';
import { hwScript } from './lab-script';
import { hwPod } from './lab-pod';
import { hwNetdebug } from './lab-netdebug';
import { hwOom } from './lab-oom';
import { hwInit } from './lab-init';
import { hwLayers } from './lab-layers';
import { final, FINAL_QUIZ } from './final';
import { M01_EXAM } from './exam';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

// The presenter layer goes onto the sections by id and onto the lesson.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

/** Theory lessons, in the order of the course plan. */
export const M01_THEORY: Lesson[] = [intro, ns, pid1, rootfs, cgroups, net, boundaries, runtime, hardening];
/** Practice lessons at the end of the module: the container by hand, then the homework labs. */
export const M01_PRACTICE: Lesson[] = [byHand, hwScript, hwPod, hwNetdebug, hwOom, hwInit, hwLayers];

export const M01_LESSONS: Lesson[] = [...M01_THEORY, ...M01_PRACTICE, final].map(withPresenter);
export const M01_QUIZ: QuizItem[] = [...INTRO_QUIZ, ...NS_QUIZ, ...PID1_QUIZ, ...ROOTFS_QUIZ, ...BOUNDARIES_QUIZ, ...CGROUPS_QUIZ, ...NET_QUIZ, ...RUNTIME_QUIZ, ...HARDENING_QUIZ, ...FINAL_QUIZ];
export const M01_EXAMS: Exam[] = [M01_EXAM];

export const M01_MODULE: CourseModule = {
  title: bi('Модуль 1. Контейнеризация изнутри', 'Module 1. Containers from the inside'),
  lessons: M01_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M01_EXAM.id,
};
