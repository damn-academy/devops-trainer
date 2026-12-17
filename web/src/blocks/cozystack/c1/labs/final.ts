// The labs of the last module of C1: the capstone (capstone.ts) and the
// platform of the course exam. labs/index.ts spreads FINAL_LABS into C1_LABS.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { capstone } from './capstone';

/**
 * The exam runs on a fresh platform without steps (mode 'exam' never restores
 * the course's saved platform); the exam page judges its tasks on the facts it
 * reports. The platform team has set up tenant academy and the system backup
 * bucket, as for the capstone, and the learner acts as its administrator.
 */
export const exam: CozyLab = {
  id: 'c1.exam',
  title: bi('Экзамен: Cozystack для команд приложений', 'Exam: Cozystack for application teams'),
  intro: bi(
    'Экзамен идёт на свежей платформе с тремя узлами, консолью и терминалом, где для команды заведён тенант academy. Каждая задача экзамена проверяется по состоянию этой платформы.',
    'The exam runs on a fresh platform with three nodes, the console and a terminal, where the tenant academy is set up for the team. Each exam task is checked against the state of this platform.',
  ),
  identity: 'academy-admin',
  preparePatches: capstone.preparePatches,
  prepare: capstone.prepare,
  files: { 'credential-request.json': '{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}\n' },
  parts: [],
};

export const FINAL_LABS: Record<string, CozyLab> = { [capstone.id]: capstone, [exam.id]: exam };
