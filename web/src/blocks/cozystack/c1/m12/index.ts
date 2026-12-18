// Module 12 «Наблюдаемость и поиск неисправностей» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): the tenant's
// metrics, dashboards and alerts, the logs in the console, the lab
// c1.load-alert, the way from a symptom to its cause, the lab c1.three-broken
// and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { METRICS_QUIZ, metricsDashboards } from './l1-metrics';
import { LOGS_QUIZ, consoleLogs } from './l2-console-logs';
import { CAUSES_QUIZ, symptomToCause } from './l4-symptom-to-cause';
import { labLoadAlert, labThreeBroken } from './labs';
import { M12_FINAL_QUIZ, m12Final } from './final';

export { M12_CONCEPTS } from './concepts';

export const M12_LESSONS: Lesson[] = [metricsDashboards, consoleLogs, labLoadAlert, symptomToCause, labThreeBroken, m12Final];
export const M12_QUIZ: QuizItem[] = [...METRICS_QUIZ, ...LOGS_QUIZ, ...CAUSES_QUIZ, ...M12_FINAL_QUIZ];
export const M12_EXPLAINERS: ExplainerReg[] = [];
export const M12_MODULE: CourseModule = {
  title: bi('Модуль 12. Наблюдаемость и поиск неисправностей', 'Module 12. Observability and troubleshooting'),
  lessons: M12_LESSONS.map((l) => l.id),
};
