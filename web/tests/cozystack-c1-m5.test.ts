// Module 5 of «Cozystack для команд приложений» (cache and queues): the module
// shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M5_CONCEPTS, M5_EXPLAINERS, M5_LESSONS, M5_MODULE, M5_QUIZ } from '../src/blocks/cozystack/c1/m5';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.redis-cache', 'c1.kafka-events', 'c1.rabbitmq-jobs'] as const;

checkModule('C1 module 5', M5_LESSONS, M5_CONCEPTS, M5_QUIZ, {
  'cozystack-app-teams.lab-redis': 'c1.redis-cache',
  'cozystack-app-teams.lab-kafka': 'c1.kafka-events',
  'cozystack-app-teams.lab-rabbitmq': 'c1.rabbitmq-jobs',
}, 'cozystack-app-teams.m5-final', PENDING_C1_LABS);

it('lists the module 5 lessons in order', () => {
  expect(M5_MODULE.lessons).toEqual([
    'cozystack-app-teams.redis-cache',
    'cozystack-app-teams.lab-redis',
    'cozystack-app-teams.kafka-topics',
    'cozystack-app-teams.lab-kafka',
    'cozystack-app-teams.rabbitmq-jobs',
    'cozystack-app-teams.lab-rabbitmq',
    'cozystack-app-teams.m5-final',
  ]);
  expect(M5_MODULE.title.ru).toBe('Модуль 5. Кэш и очереди');
  expect(M5_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~180 min)', () => {
  expect(M5_LESSONS.map((l) => l.minutes)).toEqual([25, 30, 25, 35, 20, 30, 15]);
});

it('names the objects as the 1.8.0 charts and golden 05-redis.txt do', () => {
  const all = JSON.stringify(M5_LESSONS);
  for (const name of ['rfrm-redis-cache', 'rfs-redis-cache', 'redis-cache-auth', 'kafka-events-kafka-bootstrap', 'kafka-events-orders', 'rabbitmq-jobs-billing-credentials', 'tenantsecrets']) expect(all, name).toContain(name);
  // The golden output is quoted, not invented.
  expect(all).toContain('rfs-redis-cache-74d474fd-6wpml');
});
