// Module 5 «Сеть кластера, сервисы и Gateway API» of the course `deep`
// (text: ~/projects/damn-academy/deep/module-05/). One course module: the
// theory lessons, each with its practice inline (deep.step on the lesson's
// real machine for the pod network and the Service by hand, the cluster
// simulator for Services, DNS, network policies and the Gateway API), then
// the homework labs as practice lessons, then the module quiz and the module
// exam. The pattern: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { cniLesson, CNI_QUIZ } from './l1-cni';
import { nodesLesson, NODES_QUIZ } from './l2-nodes';
import { serviceDnatLesson, SVC_DNAT_QUIZ } from './l3-service-dnat';
import { servicesLesson, SERVICES_QUIZ } from './l4-services';
import { dnsLesson, DNS_QUIZ } from './l5-dns';
import { netpolLesson, NETPOL_QUIZ } from './l6-netpol';
import { gatewayLesson, GATEWAY_QUIZ } from './l7-gateway';
import { labPodnet } from './lab-podnet';
import { labLadder } from './lab-ladder';
import { labSites } from './lab-sites';
import { final, FINAL_QUIZ } from './final';
import { M05_EXAM } from './exam';

export { M05_CONCEPTS } from './concepts';

/** Theory lessons, in the order of the course plan. */
export const M05_THEORY: Lesson[] = [cniLesson, nodesLesson, serviceDnatLesson, servicesLesson, dnsLesson, netpolLesson, gatewayLesson];
/** Practice lessons at the end of the module: the homework labs. */
export const M05_PRACTICE: Lesson[] = [labPodnet, labLadder, labSites];

export const M05_LESSONS: Lesson[] = [...M05_THEORY, ...M05_PRACTICE, final];
export const M05_QUIZ: QuizItem[] = [...CNI_QUIZ, ...NODES_QUIZ, ...SVC_DNAT_QUIZ, ...SERVICES_QUIZ, ...DNS_QUIZ, ...NETPOL_QUIZ, ...GATEWAY_QUIZ, ...FINAL_QUIZ];
export const M05_EXAMS: Exam[] = [M05_EXAM];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Сеть кластера, сервисы и Gateway API', 'Module 5. The cluster network, Services and the Gateway API'),
  lessons: M05_LESSONS.map((l) => l.id),
  presenter: bi(
    'Первые три урока идут на учебной машине Linux в браузере, а остальные четыре в симуляторе кластера, который загружается сразу. Попросите слушателей запустить машину урока, как только начнёте рассказывать урок: её первая загрузка занимает время.',
    'The first three lessons run on a Linux lab machine in the browser, and the other four in the cluster simulator, which starts at once. Ask learners to start the lesson machine as soon as you begin the lesson: its first boot takes a while.',
  ),
  exam: M05_EXAM.id,
};
