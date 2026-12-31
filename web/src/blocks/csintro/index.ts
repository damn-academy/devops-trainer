// Hidden course «Введение в информатику» (csintro). Plan:
// foundations/intro/COURSE-PLAN.ru.md. Not in the catalog yet (hidden: true);
// reachable by /ru/course/csintro and /en/course/csintro.
//
// The course is built by parallel packages, each in its own module folder
// (m01…m23, exams/). Instead of a hand-kept import list, this file collects
// their exports by name, so a module is part of the course as soon as its
// folder is merged:
//   m<NN>/index.ts   M<NN>_MODULE (CourseModule), M<NN>_LESSONS, M<NN>_QUIZ,
//                    M<NN>_EXAMS, M<NN>_WIDGETS, M<NN>_EXPLAINERS, M<NN>_DOCS
//   exams/index.ts   part exams, the final exam and the placement checks
// Every export whose name ends in _LESSONS, _QUIZ, _EXAMS, _WIDGETS,
// _EXPLAINERS or _DOCS is registered; modules go in folder order.
//
// The concept registry is written whole in concepts.ts. A concept is
// registered once the lesson that introduces it is in the build, because the
// platform linter requires `introducedIn` to name an existing lesson; the
// course test checks the whole registry against the planned order.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, DocPage, Exam, ExplainerReg, Lesson, PlacementTask, QuizItem, WidgetReg } from '../../core/types';
import { CSINTRO_CONCEPTS } from './concepts';
import { CSINTRO_SOURCES } from './sources';

const parts = import.meta.glob<Record<string, unknown>>(['./m[0-9][0-9]/index.ts', './exams/index.ts'], { eager: true });
const files = Object.keys(parts).sort();

const exportsEnding = <T>(suffix: string): T[] =>
  files.flatMap((f) => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith(suffix) && Array.isArray(value) ? (value as T[]) : [])));
const byId = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

const modules: CourseModule[] = files.flatMap((f) =>
  Object.entries(parts[f]).flatMap(([name, value]) => (/^M\d\d_MODULE$/.test(name) && value && typeof value === 'object' ? [value as CourseModule] : [])),
);
const placement = (parts['./exams/index.ts']?.CSINTRO_PLACEMENT as PlacementTask[] | undefined) ?? [];

const LESSONS = byId(exportsEnding<Lesson>('_LESSONS'));
const present = new Set(LESSONS.map((l) => l.id));

export const CSINTRO_BLOCK: Block = {
  id: 'csintro',
  order: 1200,
  hidden: true,
  title: bi('Введение в информатику', 'Introduction to computer science'),
  summary: bi(
    'Курс отвечает на три вопроса, на которые опирается вся информатика: что такое информация и как машина её хранит, что такое алгоритм и сколько он стоит, и что вообще можно вычислить. С первого урока вы пишете программы на Python прямо в браузере, а трудные идеи трогаете руками: машину из правил, условную машину, которая показывает память программы по шагам, гонки сортировок, поиск на графе и машину Тьюринга. В конце курса у вас будет карта всей информатики, где у каждой области есть переход в глубокий курс.',
    'The course answers three questions all of computer science rests on: what information is and how a machine stores it, what an algorithm is and what it costs, and what can be computed at all. From the first lesson you write Python programs right in the browser, and you touch the hard ideas with your own hands: a machine made of rules, a notional machine that shows a program’s memory step by step, sorting races, graph search and the Turing machine. At the end you get a map of all of computer science, where each area leads on to a deep course.',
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
};

export default defineModule({
  blocks: [CSINTRO_BLOCK],
  lessons: LESSONS,
  concepts: CSINTRO_CONCEPTS.filter((c) => present.has(c.introducedIn)),
  quiz: byId(exportsEnding<QuizItem>('_QUIZ')),
  exams: byId(exportsEnding<Exam>('_EXAMS')),
  widgets: byId(exportsEnding<WidgetReg>('_WIDGETS')),
  explainers: byId(exportsEnding<ExplainerReg>('_EXPLAINERS')),
  docs: byId(exportsEnding<DocPage>('_DOCS')),
});
