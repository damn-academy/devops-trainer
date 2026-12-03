// Module 5 «Сеть кластера, сервисы и Gateway API» of the course `deep`
// (text: ~/projects/damn-academy/deep/module-05/text-*.ru.md). One course
// module: seven theory lessons with their practice inline (the pod network
// on a node and between nodes and a Service from DNAT rules on the real
// machine, then Services, DNS, network policies and the Gateway API in the
// cluster simulator), four practice lessons, three homework labs, the module
// quiz and the module exam. The deep index appends all of it after module 1.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { MODULE_QUIZ, M05_EXAM, quizLesson } from './assess';
import { M05_HOMEWORK, M05_PRACTICE } from './practice';
import { cniLesson, CNI_QUIZ } from './l1-cni';
import { nodesLesson, NODES_QUIZ } from './l2-nodes';
import { serviceDnatLesson, SVC_DNAT_QUIZ } from './l3-service-dnat';
import { servicesLesson, SERVICES_QUIZ } from './l4-services';
import { dnsLesson, DNS_QUIZ } from './l5-dns';
import { netpolLesson, NETPOL_QUIZ } from './l6-netpol';
import { gatewayLesson, GATEWAY_QUIZ } from './l7-gateway';

export { M05_CONCEPTS } from './concepts';

const THEORY: Lesson[] = [cniLesson, nodesLesson, serviceDnatLesson, servicesLesson, dnsLesson, netpolLesson, gatewayLesson];
/** The theory lessons with their practice inline, then the practice lessons, the homework labs and the module quiz. */
export const M05_LESSONS: Lesson[] = [...THEORY, ...M05_PRACTICE, ...M05_HOMEWORK, quizLesson];
export const M05_QUIZ: QuizItem[] = [...CNI_QUIZ, ...NODES_QUIZ, ...SVC_DNAT_QUIZ, ...SERVICES_QUIZ, ...DNS_QUIZ, ...NETPOL_QUIZ, ...GATEWAY_QUIZ, ...MODULE_QUIZ];
export const M05_MODULES: CourseModule[] = [{ title: bi('Модуль 5. Сеть кластера, сервисы и Gateway API', 'Module 5. The cluster network, Services and the Gateway API'), lessons: M05_LESSONS.map((l) => l.id) }];
export const M05_EXAMS: Exam[] = [M05_EXAM];
