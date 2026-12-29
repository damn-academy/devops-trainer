// The platform of the C2 exam (lab c2.exam, mode 'exam'): a fresh platform
// with the tree of the tickets (tickets/pool.ts TICKETS_TREE), Vellum grown
// for the exam's own tenants, and what the drawn tasks need (exam-tasks.ts):
// the exam page passes the drawn task ids, and `drawn` prepares only their
// failures, the package fault last. Without the ids (a page that draws
// nothing) the lab prepares the tree alone.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { VELLUM_FOR_EXAM, examPrep } from './exam-tasks';
import { TICKETS_TREE } from './tickets/pool';

export const EXAM_LAB_ID = 'c2.exam';

export const examLab: CozyLab = {
  id: EXAM_LAB_ID,
  title: bi('Экзамен курса «Оператор платформы Cozystack»', 'Exam: Cozystack Platform Operator'),
  intro: bi(
    'Экзамен идёт на свежей платформе с тремя узлами, консолью и терминалом, где уже работает дерево тенантов «Веллума» с клиентом Nordline. Каждая задача экзамена проверяется по состоянию этой платформы.',
    'The exam runs on a fresh platform with three nodes, the console and a terminal, where Vellum’s tenant tree with the customer Nordline already runs. Each exam task is checked against the state of this platform.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  prepare: [...TICKETS_TREE, VELLUM_FOR_EXAM],
  drawn(tasks) {
    const p = examPrep(tasks);
    return { prepare: [...TICKETS_TREE, VELLUM_FOR_EXAM, ...p.prepare], files: p.files, setup: p.setup };
  },
  parts: [],
};
