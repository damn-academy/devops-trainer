// The labs of C0 on the in-tab Cozystack (engine/cozystack-kw/lab-types.ts).
// A lesson shows one with the section
//   { kind: 'widget', widget: 'cozystack.lab', props: { lab: '<id>' } }
// and the course exam with Exam.inTab { widget: 'cozystack.lab', props: { lab: 'c0.exam', mode: 'exam' } }.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { firstLook } from './first-look';
import { inspect } from './inspect';
import { nodeMaintenance } from './node-maintenance';
import { postgresConsole, postgresKubectl } from './postgres';
import { tenant } from './tenant';
import { vm } from './vm';
import { STUCK_FILES } from './common';

/** The exam runs on a fresh platform without steps; the exam page judges its tasks on the reported facts. */
const exam: CozyLab = {
  id: 'c0.exam',
  title: bi('Экзамен: платформа Cozystack', 'Exam: the Cozystack platform'),
  intro: bi(
    'Экзамен идёт на платформе с тремя узлами, консолью и терминалом. Каждая задача экзамена проверяется по состоянию этой платформы.',
    'This is the exam platform: three nodes, the console and a terminal. Each exam task is checked against its state.',
  ),
  identity: 'platform-admin',
  // The manifests of the exam's diagnosis task (exam.ts, stuckTask).
  files: STUCK_FILES,
  taskFiles: { 'payroll.yaml': 'stuck-cpu', 'invoices.yaml': 'stuck-memory' },
  parts: [],
};

export const C0_LABS: Record<string, CozyLab> = Object.fromEntries(
  [firstLook, inspect, tenant, postgresConsole, postgresKubectl, vm, nodeMaintenance, exam].map((l) => [l.id, l]),
);
