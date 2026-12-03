// Module 7 «Доступ, идентичность и admission» of the course `deep` (text:
// ~/projects/damn-academy/deep/module-07/). The theory lessons follow a
// request through the reception window of module 3: the document check, the
// rights, the admission rules, pod security and the log; each practises in a
// Kubernetes terminal (the simulator, or the real Kubernetes 1.37 control
// plane in the tab). Then the practice lessons, then the final lesson with
// the module quiz and the link to the module exam. The presenter layer goes on
// top as a view. Pattern: ~/projects/damn-academy/deep/STRUCTURE.md.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { authentication, AUTHN_QUIZ } from './l1-authentication';
import { serviceAccounts, SA_QUIZ } from './l2-service-accounts';
import { authorization, RBAC_QUIZ } from './l3-authorization';
import { validatingPolicy, VAP_QUIZ } from './l4-validating-policy';
import { mutatingWebhooks, MUTATING_QUIZ } from './l5-mutating-webhooks';
import { podSecurity, PSA_QUIZ } from './l6-pod-security';
import { apiAudit, AUDIT_QUIZ } from './l7-api-audit';
import { labLeastPrivilege } from './lab-least-privilege';
import { labWebhookOutage } from './lab-webhook-outage';
import { labRestricted } from './lab-restricted';
import { final, FINAL_QUIZ } from './final';
import { M07_EXAM } from './exam';
import { m07Explainers } from './explainers';
import { LESSON_NOTES, MODULE_NOTE, PRESENTER } from './presenter';

// Secondary portions: reference figures and models that render under
// «Подробнее» and are not needed to complete the lesson.
const DETAIL: Record<string, string[]> = {
  'deep.authentication': ['auth-config'],
  'deep.service-accounts': ['payload'],
  'deep.api-audit': ['chain-intro', 'chain'],
};

// The presenter layer goes onto the sections by id and onto the lesson.
const withPresenter = (l: Lesson): Lesson => {
  const notes = PRESENTER[l.id] ?? {};
  const detail = new Set(DETAIL[l.id] ?? []);
  const sections = l.sections.map((s) => ({ ...s, ...(detail.has(s.id) ? { detail: true } : {}), ...(notes[s.id] ? { presenter: notes[s.id] } : {}) }));
  // The lesson's live-teaching estimate is the sum of its main-line portions.
  const minutes = sections.reduce((n, s) => n + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
  return { ...l, sections, ...(minutes ? { minutes } : {}), ...(LESSON_NOTES[l.id] ? { presenter: LESSON_NOTES[l.id] } : {}) };
};

/** Theory lessons, in the order of the course plan. */
export const M07_THEORY: Lesson[] = [authentication, serviceAccounts, authorization, validatingPolicy, mutatingWebhooks, podSecurity, apiAudit];
/** Practice lessons at the end of the module. */
export const M07_PRACTICE: Lesson[] = [labLeastPrivilege, labWebhookOutage, labRestricted];

export const M07_LESSONS: Lesson[] = [...M07_THEORY, ...M07_PRACTICE, final].map(withPresenter);
export const M07_QUIZ: QuizItem[] = [...AUTHN_QUIZ, ...SA_QUIZ, ...RBAC_QUIZ, ...VAP_QUIZ, ...MUTATING_QUIZ, ...PSA_QUIZ, ...AUDIT_QUIZ, ...FINAL_QUIZ];
export const M07_EXAMS: Exam[] = [M07_EXAM];
export const M07_EXPLAINERS: ExplainerReg[] = m07Explainers;

export const M07_MODULE: CourseModule = {
  title: bi('Модуль 7. Доступ, идентичность и допуск', 'Module 7. Access, identity and admission'),
  lessons: M07_LESSONS.map((l) => l.id),
  presenter: MODULE_NOTE,
  exam: M07_EXAM.id,
};
