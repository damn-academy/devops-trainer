// Module 10 «Цепочка поставок образов» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-10/). The theory lessons follow one
// image from the build to the node: what it is made of, how the registry
// names it, one tag for several processors, the signature, the SBOM and
// provenance, and the admission policy that lets only signed images in. Each
// lesson has its practice inline on a real lab-deep machine with the registry
// registry.lab, crane and cosign (machine.ts); then two practice lessons, the
// module quiz and the module exam. The presenter layer goes on top as a view.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { ociImage, IMAGE_QUIZ } from './l1-image';
import { registryTags, REGISTRY_QUIZ } from './l2-registry';
import { multiarch, MULTIARCH_QUIZ } from './l3-multiarch';
import { signing, SIGNING_QUIZ } from './l4-signing';
import { attestations, ATTEST_QUIZ } from './l5-attestations';
import { imagePolicy, POLICY_QUIZ } from './l6-policy';
import { labIncident, labRelease } from './labs';
import { final, FINAL_QUIZ } from './final';
import { M10_EXAM } from './exam';
import { m10Explainers } from './explainers';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

export const M10_THEORY: Lesson[] = [ociImage, registryTags, multiarch, signing, attestations, imagePolicy];
export const M10_PRACTICE: Lesson[] = [labRelease, labIncident];

export const M10_LESSONS: Lesson[] = [...M10_THEORY, ...M10_PRACTICE, final].map(withPresenter);
export const M10_QUIZ: QuizItem[] = [...IMAGE_QUIZ, ...REGISTRY_QUIZ, ...MULTIARCH_QUIZ, ...SIGNING_QUIZ, ...ATTEST_QUIZ, ...POLICY_QUIZ, ...FINAL_QUIZ];
export const M10_EXAMS: Exam[] = [M10_EXAM];
export const M10_EXPLAINERS: ExplainerReg[] = m10Explainers;

export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Цепочка поставок образов', 'Module 10. The image supply chain'),
  lessons: M10_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M10_EXAM.id,
};
