// Module 3 «Управляющий слой изнутри» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-03/). One course module: the theory
// lessons, each opening with its idea and an everyday picture and practising
// it inline in a Kubernetes terminal (the simulator, or the real Kubernetes
// 1.37 control plane in the tab); then the practice lessons; then the final
// lesson with the module quiz and the link to the module exam. The presenter
// layer goes on top as a view. Pattern: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { apiObjects, API_QUIZ } from './l1-api-objects';
import { k8sNamespaces, NS_QUIZ } from './l2-namespaces';
import { requestPath, REQUEST_QUIZ } from './l3-request';
import { etcdRevisions, ETCD_QUIZ } from './l4-etcd';
import { controllers, CONTROLLERS_QUIZ } from './l5-controllers';
import { owners, OWNERS_QUIZ } from './l6-owners';
import { schedulerBind, SCHEDULER_QUIZ } from './l7-scheduler';
import { leases, LEASES_QUIZ } from './l8-leases';
import { apply, APPLY_QUIZ } from './l9-apply';
import { labOrphans } from './lab-orphans';
import { labStaleWrite } from './lab-stale-write';
import { labBrokenCp } from './lab-broken-cp';
import { labFieldOwner } from './lab-field-owner';
import { final, FINAL_QUIZ } from './final';
import { M03_EXAM } from './exam';
import { m03Explainers } from './explainers';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

// Secondary portions: reference diagrams and wrap-ups that render under
// «Подробнее» and are not needed to complete the lesson.
const DETAIL: Record<string, string[]> = {
  'deep.api-objects': ['look-form-intro', 'look-form'],
  'deep.request-path': ['map'],
  'deep.apply': ['module-map', 'look-map-intro', 'look-map'],
};

// The presenter layer goes onto the sections by id and onto the lesson.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const detail = new Set(DETAIL[l.id] ?? []);
  const sections = l.sections.map((s) => ({ ...s, ...(detail.has(s.id) ? { detail: true } : {}), ...(notes[s.id] ? { presenter: notes[s.id] } : {}) }));
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

/** Theory lessons, in the order of the course plan. */
export const M03_THEORY: Lesson[] = [apiObjects, k8sNamespaces, requestPath, etcdRevisions, controllers, owners, schedulerBind, leases, apply];
/** Practice lessons at the end of the module. */
export const M03_PRACTICE: Lesson[] = [labOrphans, labStaleWrite, labBrokenCp, labFieldOwner];

export const M03_LESSONS: Lesson[] = [...M03_THEORY, ...M03_PRACTICE, final].map(withPresenter);
export const M03_QUIZ: QuizItem[] = [...API_QUIZ, ...NS_QUIZ, ...REQUEST_QUIZ, ...ETCD_QUIZ, ...CONTROLLERS_QUIZ, ...OWNERS_QUIZ, ...SCHEDULER_QUIZ, ...LEASES_QUIZ, ...APPLY_QUIZ, ...FINAL_QUIZ];
export const M03_EXAMS: Exam[] = [M03_EXAM];
export const M03_EXPLAINERS: ExplainerReg[] = m03Explainers;

export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Управляющий слой изнутри', 'Module 3. The control plane from the inside'),
  lessons: M03_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M03_EXAM.id,
};
