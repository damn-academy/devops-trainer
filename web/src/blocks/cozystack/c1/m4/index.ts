// Module 4 «Другие базы данных» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): choosing a
// database and MariaDB, the lab c1.mariadb-billing, ClickHouse shards,
// replicas and tables, the lab c1.clickhouse-analytics, and the module test. The module has no live diagram in the design.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { WHICH_DB_QUIZ, whichDatabase } from './l1-which-database';
import { CLICKHOUSE_QUIZ, clickhouseTables } from './l2-clickhouse';
import { labClickhouse, labMariadb } from './labs';
import { M4_FINAL_QUIZ, m4Final } from './final';

export { M4_CONCEPTS } from './concepts';

export const M4_LESSONS: Lesson[] = [whichDatabase, labMariadb, clickhouseTables, labClickhouse, m4Final];
export const M4_QUIZ: QuizItem[] = [...WHICH_DB_QUIZ, ...CLICKHOUSE_QUIZ, ...M4_FINAL_QUIZ];
export const M4_EXPLAINERS: ExplainerReg[] = [];
export const M4_MODULE: CourseModule = {
  title: bi('Модуль 4. Другие базы данных', 'Module 4. Other databases'),
  lessons: M4_LESSONS.map((l) => l.id),
};
