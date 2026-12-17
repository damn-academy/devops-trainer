// Module 10 «Публикация наружу» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): the request
// path with the living model «Путь запроса», the lab c1.front-https, the
// lesson on an address of its own and the TCP Balancer, the lab
// c1.db-external, and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { REQUEST_QUIZ, requestPath } from './l1-request-path';
import { OWN_ADDRESS_QUIZ, ownAddress } from './l2-own-address';
import { labDbExternal, labFrontHttps } from './labs';
import { M10_FINAL_QUIZ, m10Final } from './final';

export { M10_CONCEPTS } from './concepts';
export { M10_EXPLAINERS } from './explainers';

export const M10_LESSONS: Lesson[] = [requestPath, labFrontHttps, ownAddress, labDbExternal, m10Final];
export const M10_QUIZ: QuizItem[] = [...REQUEST_QUIZ, ...OWN_ADDRESS_QUIZ, ...M10_FINAL_QUIZ];
export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Публикация наружу', 'Module 10. Exposing services'),
  lessons: M10_LESSONS.map((l) => l.id),
};
