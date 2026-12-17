// Module 4 of «Cozystack для команд приложений» (other databases): the module
// shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from '../src/blocks/cozystack/c1/m4';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.mariadb-billing', 'c1.clickhouse-analytics'] as const;

checkModule('C1 module 4', M4_LESSONS, M4_CONCEPTS, M4_QUIZ, { 'cozystack-app-teams.lab-mariadb': 'c1.mariadb-billing', 'cozystack-app-teams.lab-clickhouse': 'c1.clickhouse-analytics' }, 'cozystack-app-teams.m4-final', PENDING_C1_LABS);

it('lists the module 4 lessons in order', () => {
  expect(M4_MODULE.lessons).toEqual(['cozystack-app-teams.which-database', 'cozystack-app-teams.lab-mariadb', 'cozystack-app-teams.clickhouse-tables', 'cozystack-app-teams.lab-clickhouse', 'cozystack-app-teams.m4-final']);
  expect(M4_MODULE.title.ru).toBe('Модуль 4. Другие базы данных');
  expect(M4_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~120 min)', () => {
  expect(M4_LESSONS.map((l) => l.minutes)).toEqual([15, 30, 15, 35, 15]);
});

it('names the objects as the 1.8.0 charts do', () => {
  const all = JSON.stringify(M4_LESSONS);
  for (const name of ['mariadb-billing-primary', 'mariadb-billing-credentials', 'chendpoint-clickhouse-analytics', 'clickhouse-analytics-credentials', 'ON CLUSTER clickhouse', 'maxUserConnections']) expect(all, name).toContain(name);
  // The course uses `analytics` for ClickHouse: `events` is the Kafka of module 5.
  expect(all).not.toMatch(/clickhouse-events/);
});

it('explains each database before its lab (review-01, item 5)', () => {
  const ids = M4_MODULE.lessons;
  expect(ids.indexOf('cozystack-app-teams.clickhouse-tables')).toBeLessThan(ids.indexOf('cozystack-app-teams.lab-clickhouse'));
  expect(ids.indexOf('cozystack-app-teams.lab-mariadb')).toBeLessThan(ids.indexOf('cozystack-app-teams.clickhouse-tables'));
  const ch = JSON.stringify(M4_LESSONS.find((l) => l.id === 'cozystack-app-teams.clickhouse-tables'));
  // The chart adds the user `backup` and keeps all ClickHouse pods of one installation on different nodes.
  for (const fact of ['`backup`', 'на разные узлы', 'on different nodes']) expect(ch, fact).toContain(fact);
});
