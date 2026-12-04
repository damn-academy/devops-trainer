// Module 6 «Хранение данных и резервные копии» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-06/). One course module: the theory
// lessons, each with its practice inline (the cluster simulator with the CSI
// hostpath driver, the snapshot controller and Velero; the lesson machine
// for the node side of CSI), then the homework labs as practice lessons, then
// the module quiz and the module exam. The pattern: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { podVolumes, POD_VOLUMES_QUIZ } from './l1-pod-volumes';
import { pvPvc, PV_PVC_QUIZ } from './l2-pv-pvc';
import { storageClass, STORAGE_CLASS_QUIZ } from './l3-storage-class';
import { csiInside, CSI_QUIZ } from './l4-csi';
import { volumeTopology, TOPOLOGY_QUIZ } from './l5-topology';
import { volumeSnapshots, SNAPSHOTS_QUIZ } from './l6-snapshots';
import { veleroBackup, VELERO_QUIZ } from './l7-velero';
import { labPending } from './lab-pending';
import { labCsi } from './lab-csi';
import { labRestore } from './lab-restore';
import { final, FINAL_QUIZ } from './final';
import { M06_EXAM } from './exam';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';
import { unlinkPending } from './shared';

export { M06_CONCEPTS } from './concepts';

/** Theory lessons, in the order of the course plan. */
export const M06_THEORY: Lesson[] = [podVolumes, pvPvc, storageClass, csiInside, volumeTopology, volumeSnapshots, veleroBackup];
/** Practice lessons at the end of the module: the homework labs. */
export const M06_PRACTICE: Lesson[] = [labPending, labCsi, labRestore];

// The presenter layer goes onto the sections by id and onto the lesson, as in module 1.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = unlinkPending(l.sections).map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

export const M06_LESSONS: Lesson[] = [...M06_THEORY, ...M06_PRACTICE, final].map(withPresenter);
export const M06_QUIZ: QuizItem[] = [...POD_VOLUMES_QUIZ, ...PV_PVC_QUIZ, ...STORAGE_CLASS_QUIZ, ...CSI_QUIZ, ...TOPOLOGY_QUIZ, ...SNAPSHOTS_QUIZ, ...VELERO_QUIZ, ...FINAL_QUIZ];
export const M06_EXAMS: Exam[] = [M06_EXAM];

export const M06_MODULE: CourseModule = {
  title: bi('Модуль 6. Хранение данных и резервные копии', 'Module 6. Storage and backups'),
  lessons: M06_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M06_EXAM.id,
};
