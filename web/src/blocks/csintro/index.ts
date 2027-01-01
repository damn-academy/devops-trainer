// Hidden course «Введение в информатику» (csintro). Plan:
// foundations/intro/COURSE-PLAN.ru.md. Not in the catalog yet (hidden: true);
// reachable by /ru/course/csintro and /en/course/csintro.
//
// The course is built by parallel packages, each in its own module folder
// (m01…m23, exams/). Instead of a hand-kept import list, this file collects
// their exports by name, so a module is part of the course as soon as its
// folder is merged:
//   m<NN>/index.ts   M<NN>_MODULE (CourseModule), M<NN>_LESSONS, M<NN>_QUIZ,
//                    M<NN>_EXAMS, M<NN>_WIDGETS, M<NN>_EXPLAINERS, M<NN>_DOCS,
//                    M<NN>_PLACEMENT (the level check of a module)
//   exams/index.ts   part exams (PART_EXAM_AFTER: module number → the part exam
//                    shown after that module), the final exam and the placement checks
// Every export whose name ends in _LESSONS, _QUIZ, _EXAMS, _WIDGETS,
// _EXPLAINERS, _DOCS or _PLACEMENT is registered; modules go in folder order.
//
// The concept registry is written whole in concepts.ts. A concept is
// registered once the lesson that introduces it is in the build, because the
// platform linter requires `introducedIn` to name an existing lesson; the
// course test checks the whole registry against the planned order.
//
// The platform's glossary scan runs over the whole route, and the terms of
// an introduction to computer science («баг», «алгоритм», «функция»,
// «сообщение об ошибке») occur in every course before this one. The course
// therefore registers its concepts with `scan: false`: the platform still
// checks `uses` and [[links]], and the course test runs the glossary scan
// inside the course, in the planned order, with each concept's own flag.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, DocPage, Exam, ExplainerReg, Lesson, PlacementTask, QuizItem, WidgetReg } from '../../core/types';
import { CSINTRO_CONCEPTS } from './concepts';
import { CSINTRO_DOCS } from './docs';
import { CSINTRO_SOURCES } from './sources';
import { assemblePlacement } from './exams/placement';

const parts = import.meta.glob<Record<string, unknown>>(['./m[0-9][0-9]/index.ts', './exams/index.ts'], { eager: true });
// Module folders in order, then exams/ (which sorts before them by name).
const files = Object.keys(parts).sort((a, b) => Number(a.includes('/exams/')) - Number(b.includes('/exams/')) || a.localeCompare(b));

const exportsEnding = <T>(suffix: string): T[] =>
  files.flatMap((f) => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith(suffix) && Array.isArray(value) ? (value as T[]) : [])));
const byId = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

// A part exam is shown after the module exam of the module that closes the part (exams/index.ts, PART_EXAM_AFTER).
const partAfter = (parts['./exams/index.ts']?.PART_EXAM_AFTER ?? {}) as Record<string, string>;
const modules: CourseModule[] = files.flatMap((f) =>
  Object.entries(parts[f]).flatMap(([name, value]) => {
    if (!/^M\d\d_MODULE$/.test(name) || !value || typeof value !== 'object') return [];
    const part = partAfter[String(Number(name.slice(1, 3)))];
    return [part ? { ...(value as CourseModule), partExam: part } : (value as CourseModule)];
  }),
);
// The placement check goes part by part (exams/placement.ts): the tasks of each module folder join the check of its part.
const placementOf = (f: string): PlacementTask[] => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith('_PLACEMENT') && Array.isArray(value) ? (value as PlacementTask[]) : []));
const moduleNo = (f: string) => Number(/\/m(\d\d)\//.exec(f)?.[1] ?? 0);
const moduleFiles = files.filter((f) => moduleNo(f) > 0);
const { parts: placementParts, tasks: placement } = assemblePlacement(
  Object.fromEntries(moduleFiles.map((f) => [moduleNo(f), placementOf(f)])),
  Object.fromEntries(moduleFiles.flatMap((f) => Object.entries(parts[f]).filter(([name]) => /^M\d\d_MODULE$/.test(name)).map(([, m]) => [moduleNo(f), m as CourseModule]))),
  (lesson) => CSINTRO_CONCEPTS.filter((c) => c.introducedIn === lesson).map((c) => c.id),
);

const LESSONS = byId(exportsEnding<Lesson>('_LESSONS'));
const present = new Set(LESSONS.map((l) => l.id));

export const CSINTRO_BLOCK: Block = {
  id: 'csintro',
  order: 1200,
  hidden: true,
  title: bi('Введение в информатику', 'Introduction to computer science'),
  summary: bi(
    'Курс отвечает на три вопроса, на которые опирается вся информатика: что такое информация и как машина её хранит, что такое алгоритм и сколько он стоит, и что в принципе можно вычислить. С первого урока вы пишете программы на Python в браузере, а трудные идеи трогаете руками: машину из правил, условную машину, которая показывает память программы по шагам, гонки сортировок, поиск на графе и машину Тьюринга. В конце курса у вас будет карта всей информатики, и с каждой её области можно перейти к подробному курсу.',
    'The course answers three questions all of computer science rests on: what information is and how a machine stores it, what an algorithm is and what it costs, and what can be computed at all. From the first lesson you write Python programs right in the browser, and you touch the hard ideas with your own hands: a machine made of rules, a notional machine that shows a program’s memory step by step, sorting races, graph search and the Turing machine. At the end you get a map of all of computer science, and each of its areas leads on to a detailed course.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Ни разу не программировали или писали код только по инструкции', 'You have never programmed or have only written code by following instructions'),
    intermediate: bi('Пишете код, но информатику не учили', 'You write code but have not studied computer science'),
    experienced: bi('Учили теорию или работаете рядом с ней и хотите освежить её по первоисточникам', 'You have studied the theory or work close to it and want to refresh it from the original sources'),
  },
  hours: { beginner: 140, intermediate: 95, experienced: 60 },
  modules,
  lessons: modules.flatMap((m) => m.lessons),
  sources: CSINTRO_SOURCES,
  placement,
  placementParts,
  exam: 'csintro.exam.final',
};

export default defineModule({
  blocks: [CSINTRO_BLOCK],
  lessons: LESSONS,
  concepts: CSINTRO_CONCEPTS.filter((c) => present.has(c.introducedIn)).map((c) => ({ ...c, scan: false as const })),
  quiz: byId(exportsEnding<QuizItem>('_QUIZ')),
  exams: byId(exportsEnding<Exam>('_EXAMS')),
  widgets: byId(exportsEnding<WidgetReg>('_WIDGETS')),
  explainers: byId(exportsEnding<ExplainerReg>('_EXPLAINERS')),
  docs: byId([...CSINTRO_DOCS, ...exportsEnding<DocPage>('_DOCS')]),
});
