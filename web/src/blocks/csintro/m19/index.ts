// Module 19 of csintro «Сети» (plan, module 19): packets with addresses and
// numbers, routing tables, TCP's reliable delivery and protocol layers, the
// client and the server with DNS and HTTP, the final quiz and the module
// exam. Practice runs in terminals of the training weather network of
// net.ts (engine sim-net); the exam adds a Python editor through
// csintro.exam-sys of module 17.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M19, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M19_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-packets';
import { L2, L2_QUIZ } from './l2-routing';
import { L3, L3_QUIZ } from './l3-tcp-layers';
import { L4, L4_QUIZ } from './l4-web';
import { lossyScene } from './models/lossy';
import { postScene } from './models/post';
import { routesScene } from './models/routes';
import { webScene } from './models/web';
import { ACK, ASSEMBLE, DELIVERED, NEXT_HOP } from './tasks';

export const M19_LESSONS: Lesson[] = [L1, L2, L3, L4, FINAL];

export const M19_MODULE: CourseModule = {
  title: bi('Модуль 19. Сети', 'Module 19. Networks'),
  lessons: M19_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m19',
};

export const M19_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M19_EXAMS: Exam[] = [EXAM_M19];

export const M19_TASKS: CsTask[] = [ASSEMBLE, NEXT_HOP, ACK, DELIVERED];

export const M19_EXPLAINERS: ExplainerReg[] = [
  scene(postScene, ['csintro.packet', 'csintro.ip-address']),
  scene(routesScene, ['csintro.routing']),
  scene(lossyScene, ['csintro.tcp-reliability', 'csintro.protocol-layers']),
  scene(webScene, ['csintro.client-server', 'csintro.http', 'csintro.dns']),
];

export { M19_PLACEMENT };
