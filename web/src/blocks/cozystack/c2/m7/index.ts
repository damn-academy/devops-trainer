// Module 7 «Здоровье платформы» of the course «Оператор платформы Cozystack»:
// the infrastructure dashboards and the morning round, the platform's rules
// and alerts, the platform's logs, the simulator lab c2.alert-storm and the
// module test (C2-DESIGN «Модуль 7»).

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { DASHBOARDS_QUIZ, platformDashboards } from './l1-platform-dashboards';
import { ALERTS_QUIZ, platformAlerts } from './l2-platform-alerts';
import { LOGS_QUIZ, platformLogs } from './l3-platform-logs';
import { labAlertStorm } from './lab-alert-storm';
import { M7_FINAL_QUIZ, m7Final } from './final';

export { M7_CONCEPTS } from './concepts';

export const M7_LESSONS: Lesson[] = [platformDashboards, platformAlerts, platformLogs, labAlertStorm, m7Final];
export const M7_QUIZ: QuizItem[] = [...DASHBOARDS_QUIZ, ...ALERTS_QUIZ, ...LOGS_QUIZ, ...M7_FINAL_QUIZ];
export const M7_MODULE: CourseModule = {
  title: bi('Модуль 7. Здоровье платформы', 'Module 7. Platform health'),
  lessons: M7_LESSONS.map((l) => l.id),
};
