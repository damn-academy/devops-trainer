// Module 11 «Обращения и их разбор» of the course «Оператор платформы
// Cozystack»: the method for working a ticket, twelve common tickets, the lab
// c2.tickets, the shift handover and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { METHOD_QUIZ, ticketMethod } from './l1-ticket-method';
import { TICKETS_QUIZ, tenTickets } from './l2-ten-tickets';
import { labTickets } from './lab-tickets';
import { HANDOVER_QUIZ, shiftHandover } from './l4-shift-handover';
import { M11_FINAL_QUIZ, m11Final } from './final';

export { M11_CONCEPTS } from './concepts';

export const M11_LESSONS: Lesson[] = [ticketMethod, tenTickets, labTickets, shiftHandover, m11Final];
export const M11_QUIZ: QuizItem[] = [...METHOD_QUIZ, ...TICKETS_QUIZ, ...HANDOVER_QUIZ, ...M11_FINAL_QUIZ];
export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. Обращения и их разбор', 'Module 11. Tickets and how to work them'),
  lessons: M11_LESSONS.map((l) => l.id),
};
