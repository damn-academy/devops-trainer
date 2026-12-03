// Module 5 «Сеть кластера, сервисы и Gateway API» of the course `deep`
// (text: ~/projects/damn-academy/deep/module-05/text-*.ru.md). Seven lessons
// in three live sessions: the pod network on a node and between nodes on a
// real machine, a Service built from DNAT rules on the same machine, then
// Services, DNS, network policies and the Gateway API in the cluster
// simulator. The deep index appends these lessons, the quiz bank and the
// sessions after module 1.

import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../core/types';
import { cniLesson, CNI_QUIZ } from './l1-cni';
import { nodesLesson, NODES_QUIZ } from './l2-nodes';
import { serviceDnatLesson, SVC_DNAT_QUIZ } from './l3-service-dnat';
import { servicesLesson, SERVICES_QUIZ } from './l4-services';
import { dnsLesson, DNS_QUIZ } from './l5-dns';
import { netpolLesson, NETPOL_QUIZ } from './l6-netpol';
import { gatewayLesson, GATEWAY_QUIZ } from './l7-gateway';

export { M05_CONCEPTS } from './concepts';

export const M05_LESSONS: Lesson[] = [cniLesson, nodesLesson, serviceDnatLesson, servicesLesson, dnsLesson, netpolLesson, gatewayLesson];
export const M05_QUIZ: QuizItem[] = [...CNI_QUIZ, ...NODES_QUIZ, ...SVC_DNAT_QUIZ, ...SERVICES_QUIZ, ...DNS_QUIZ, ...NETPOL_QUIZ, ...GATEWAY_QUIZ];

const SESSIONS: [string, string, Lesson[]][] = [
  ['Модуль 5, занятие 1. Сеть подов на узле и между узлами', 'Module 5, session 1. The pod network on a node and between nodes', [cniLesson, nodesLesson]],
  ['Модуль 5, занятие 2. Service: от правил DNAT к kube-proxy', 'Module 5, session 2. Services: from DNAT rules to kube-proxy', [serviceDnatLesson, servicesLesson]],
  ['Модуль 5, занятие 3. Имена, сетевые политики и вход снаружи', 'Module 5, session 3. Names, network policies and the way in from outside', [dnsLesson, netpolLesson, gatewayLesson]],
];
export const M05_SESSIONS: CourseModule[] = SESSIONS.map(([ru, en, ls]) => ({ title: bi(ru, en), lessons: ls.map((l) => l.id) }));
