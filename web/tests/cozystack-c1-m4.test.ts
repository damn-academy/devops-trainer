// Module 4 of «Cozystack для команд приложений» (other databases): the module
// shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M4_CONCEPTS, M4_EXPLAINERS, M4_LESSONS, M4_MODULE, M4_QUIZ } from '../src/blocks/cozystack/c1/m4';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c1/labs/index.ts. */
export const PENDING_C1_LABS = [] as const;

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

it('keeps the review round of 23.12.2026 fixes of module 4', () => {
  const ch = JSON.stringify(M4_LESSONS.find((l) => l.id === 'cozystack-app-teams.clickhouse-tables'));
  // ЭКС-5/1: shards need a Distributed table; ЭКС-2/4: a password in the order is readable from the `view` level up.
  for (const fact of ['Distributed', 'начиная с уровня `view`', 'from the `view` level up']) expect(ch, fact).toContain(fact);
  // ЗАД-2/2: one right order, the wait for readiness is part of the write step.
  const path = M4_QUIZ.find((q) => q.id === 'cozy.q.c1-m4f-path') as { steps: { id: string }[] };
  expect(path.steps.map((s) => s.id)).toEqual(['apply', 'secret', 'config', 'write']);
  // ЗАД-11/2: every form of a Service address is accepted.
  const client = M4_QUIZ.find((q) => q.id === 'cozy.q.c1-m4f-client') as { answers: string[] };
  expect(client.answers).toContain('chendpoint-clickhouse-analytics.tenant-academy.svc.cluster.local');
  // ЗАД-13/1: cozy.clickhouse is introduced by the next lesson.
  expect((M4_QUIZ.find((q) => q.id === 'cozy.q.c1-m4-match') as { concepts: string[] }).concepts).not.toContain('cozy.clickhouse');
  // ФАК-1/14: mariadb-operator, not the chart, creates the Services.
  expect(JSON.stringify(M4_LESSONS.find((l) => l.id === 'cozystack-app-teams.which-database'))).toContain('Все Service базы создаёт mariadb-operator');
});
