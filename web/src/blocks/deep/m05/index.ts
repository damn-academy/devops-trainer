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
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

export { M05_CONCEPTS } from './concepts';

/** Theory lessons, in the order of the course plan. */
export const M05_THEORY: Lesson[] = [cniLesson, nodesLesson, serviceDnatLesson, servicesLesson, dnsLesson, netpolLesson, gatewayLesson];
/** Practice lessons at the end of the module: the homework labs. */
export const M05_PRACTICE: Lesson[] = [labPodnet, labLadder, labSites];

// The presenter layer goes onto the sections by id and onto the lesson, as in module 1.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const sections = l.sections.map((s) => (notes[s.id] ? { ...s, presenter: notes[s.id] } : s));
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

export const M05_LESSONS: Lesson[] = [...M05_THEORY, ...M05_PRACTICE, final].map(withPresenter);
export const M05_QUIZ: QuizItem[] = [...CNI_QUIZ, ...NODES_QUIZ, ...SVC_DNAT_QUIZ, ...SERVICES_QUIZ, ...DNS_QUIZ, ...NETPOL_QUIZ, ...GATEWAY_QUIZ, ...FINAL_QUIZ];
export const M05_EXAMS: Exam[] = [M05_EXAM];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Сеть кластера, сервисы и Gateway API', 'Module 5. The cluster network, Services and the Gateway API'),
  lessons: M05_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M05_EXAM.id,
};
