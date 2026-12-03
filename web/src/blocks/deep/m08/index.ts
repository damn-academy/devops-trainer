// Module 8 «Расширение API и операторы» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-08/). The theory lessons open with their
// idea and an everyday picture and practise inline: in a Kubernetes terminal
// (the simulator, or the real Kubernetes 1.37 control plane in the tab) and in
// the operator lab widget; then the practice lessons; then the final lesson
// with the module quiz and the link to the module exam. The presenter layer
// goes on top as a view. Pattern: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { crdIntro, CRD_QUIZ } from './l1-crd';
import { crdValidation, VALIDATION_QUIZ } from './l2-validation';
import { crdVersions, VERSIONS_QUIZ } from './l3-versions';
import { operatorLoop, OPERATOR_QUIZ } from './l4-operator';
import { finalizers, FINALIZER_QUIZ } from './l5-finalizers';
import { operatorVsHelm, HELM_QUIZ } from './l6-helm';
import { labCrdDesign, labGoOperator, labOperator, labStuckNamespace } from './labs';
import { final, FINAL_QUIZ } from './final';
import { M08_EXAM } from './exam';
import { m08Explainers } from './explainers';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

// Secondary portions that render under «Подробнее» and are not needed to complete the lesson.
const DETAIL: Record<string, string[]> = {
  'deep.crd-versions': ['look-extension-intro', 'look-extension'],
  'deep.operator-loop': ['look-operator-intro', 'look-operator', 'go', 'go-code'],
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
export const M08_THEORY: Lesson[] = [crdIntro, crdValidation, crdVersions, operatorLoop, finalizers, operatorVsHelm];
/** Practice lessons at the end of the module. */
export const M08_PRACTICE: Lesson[] = [labCrdDesign, labStuckNamespace, labOperator, labGoOperator];

export const M08_LESSONS: Lesson[] = [...M08_THEORY, ...M08_PRACTICE, final].map(withPresenter);
export const M08_QUIZ: QuizItem[] = [...CRD_QUIZ, ...VALIDATION_QUIZ, ...VERSIONS_QUIZ, ...OPERATOR_QUIZ, ...FINALIZER_QUIZ, ...HELM_QUIZ, ...FINAL_QUIZ];
export const M08_EXAMS: Exam[] = [M08_EXAM];
export const M08_EXPLAINERS: ExplainerReg[] = m08Explainers;

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Расширение API и операторы', 'Module 8. Extending the API and operators'),
  lessons: M08_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M08_EXAM.id,
};
