// Module 9 «Узлы и жизненный цикл кластера» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-09/). The theory lessons with their
// practice inline (Kubernetes terminals on cp-1 of a kubeadm cluster in the
// simulator), the practice lessons, the final lesson with the module quiz,
// and the module exam. The presenter layer goes on top as a view.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { ANATOMY_QUIZ, nodeAnatomy } from './l1-anatomy';
import { JOIN_QUIZ, nodeJoin } from './l2-join';
import { CERTS_QUIZ, clusterCerts } from './l3-certs';
import { UPGRADE_QUIZ, clusterUpgrade } from './l4-upgrade';
import { ETCD_QUIZ, etcdBackup } from './l5-etcd';
import { IMMUTABLE_QUIZ, immutableNodes } from './l6-immutable';
import { M09_LABS } from './labs';
import { final, FINAL_QUIZ } from './final';
import { M09_EXAM } from './exam';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

export { M09_CONCEPTS } from './concepts';
export { M09_EXPLAINERS } from './explainers';
export { M09_DIAGRAMS } from './diagrams';

// The presenter layer goes onto the sections by id and onto the lesson.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

/** Theory lessons, in the order of the course plan. */
export const M09_THEORY: Lesson[] = [nodeAnatomy, nodeJoin, clusterCerts, clusterUpgrade, etcdBackup, immutableNodes];

export const M09_LESSONS: Lesson[] = [...M09_THEORY, ...M09_LABS, final].map(withPresenter);
export const M09_QUIZ: QuizItem[] = [...ANATOMY_QUIZ, ...JOIN_QUIZ, ...CERTS_QUIZ, ...UPGRADE_QUIZ, ...ETCD_QUIZ, ...IMMUTABLE_QUIZ, ...FINAL_QUIZ];
export const M09_EXAMS: Exam[] = [M09_EXAM];

export const M09_MODULE: CourseModule = {
  title: bi('Модуль 9. Узлы и жизненный цикл кластера', 'Module 9. Nodes and the cluster lifecycle'),
  lessons: M09_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M09_EXAM.id,
};
