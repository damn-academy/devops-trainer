// Module 6 «Бакеты» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): object storage
// in a tenant, why a bucket is not created, the lab c1.bucket-exports, and the
// module test. The module has no live diagram in the design.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { STORAGE_QUIZ, objectStorage } from './l1-object-storage';
import { labBucket } from './labs';
import { NOT_CREATED_QUIZ, bucketNotCreated } from './l3-bucket-not-created';
import { M6_FINAL_QUIZ, m6Final } from './final';

export { M6_CONCEPTS } from './concepts';

export const M6_LESSONS: Lesson[] = [objectStorage, bucketNotCreated, labBucket, m6Final];
export const M6_QUIZ: QuizItem[] = [...STORAGE_QUIZ, ...NOT_CREATED_QUIZ, ...M6_FINAL_QUIZ];
export const M6_EXPLAINERS: ExplainerReg[] = [];
export const M6_MODULE: CourseModule = {
  title: bi('Модуль 6. Бакеты', 'Module 6. Buckets'),
  lessons: M6_LESSONS.map((l) => l.id),
};
