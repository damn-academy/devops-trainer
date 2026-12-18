// Module 3 «Postgres и учётные данные» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): users and roles
// in the manifest, the Credentials API, the lab c1.team-passwords, handing a
// password to a service with the living model «Пароль в работе», a primary
// failure as the service sees it, the lab c1.failover-service and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { PG_USERS_QUIZ, pgUsers } from './l1-pg-users';
import { CREDENTIALS_QUIZ, credentialsApi } from './l2-credentials';
import { labTeamPasswords } from './lab-passwords';
import { HANDOVER_QUIZ, passwordHandover } from './l4-handover';
import { FAILOVER_QUIZ, primaryFailure } from './l5-failover';
import { labFailoverService } from './lab-failover';
import { M3_FINAL_QUIZ, m3Final } from './final';

export { M3_CONCEPTS } from './concepts';
export { M3_EXPLAINERS } from './explainers';

export const M3_LESSONS: Lesson[] = [pgUsers, credentialsApi, labTeamPasswords, passwordHandover, primaryFailure, labFailoverService, m3Final];
export const M3_QUIZ: QuizItem[] = [...PG_USERS_QUIZ, ...CREDENTIALS_QUIZ, ...HANDOVER_QUIZ, ...FAILOVER_QUIZ, ...M3_FINAL_QUIZ];
export const M3_MODULE: CourseModule = {
  title: bi('Модуль 3. Postgres и учётные данные', 'Module 3. Postgres and credentials'),
  lessons: M3_LESSONS.map((l) => l.id),
};
