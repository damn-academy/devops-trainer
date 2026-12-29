// The platform of the C2 exam (lab c2.exam, mode 'exam'): a fresh platform
// with the tree of the tickets (tickets/pool.ts TICKETS_TREE), Vellum grown
// for the exam's own tenants, sign-in through Keycloak on (EXAM_BASE), and
// what the drawn tasks need (exam-tasks.ts): the exam page passes the drawn
// task ids, and `drawn` prepares only their failures, the package fault last.
// The base keeps the tasks apart: onboarding needs Keycloak and the restore
// needs volumes, and neither waits for the package task (review round
// 29.12.2026, СЕР-1/1). Without the ids the lab prepares the base alone.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { KEYCLOAK_ON, VELLUM_FOR_EXAM, examPrep } from './exam-tasks';
import { TICKETS_TREE } from './tickets/pool';

export const EXAM_LAB_ID = 'c2.exam';

/** What every variant starts from. */
export const EXAM_BASE = [...TICKETS_TREE, VELLUM_FOR_EXAM, ...KEYCLOAK_ON];

export const examLab: CozyLab = {
  id: EXAM_LAB_ID,
  title: bi('Экзамен курса «Оператор платформы Cozystack»', 'Exam: Cozystack Platform Operator'),
  intro: bi(
    'Экзамен идёт на свежей платформе с тремя узлами, консолью и терминалом, где уже работает дерево тенантов «Веллума» с клиентом Nordline, а вход выполняется через Keycloak. Каждая задача экзамена проверяется по состоянию этой платформы.',
    'The exam runs on a fresh platform with three nodes, the console and a terminal, where Vellum’s tenant tree with the customer Nordline already runs and people sign in through Keycloak. Each exam task is checked against the state of this platform.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  prepare: EXAM_BASE,
  drawn(tasks) {
    const p = examPrep(tasks);
    return { prepare: [...EXAM_BASE, ...p.prepare], files: p.files, setup: p.setup };
  },
  parts: [],
};
