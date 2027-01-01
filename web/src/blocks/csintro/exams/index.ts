// The part exams of csintro. blocks/csintro/index.ts collects the exports of
// this file by their suffixes, as it does for the modules: _EXAMS, _QUIZ and
// _DOCS.

import type { DocPage, Exam, QuizItem } from '../../../core/types';
import { PART4_QUIZ as P4_QUIZ, EXAM_PART4 } from './part4';
import { PARTIAL_DOC } from './part4-docs';

export const PART_EXAMS: Exam[] = [EXAM_PART4];
export const PART_QUIZ: QuizItem[] = [...P4_QUIZ];
export const PART_DOCS: DocPage[] = [PARTIAL_DOC];
