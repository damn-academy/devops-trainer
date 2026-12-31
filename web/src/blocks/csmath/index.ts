// Hidden course «Математика для информатики и ИИ» (csmath). Plan:
// foundations/math/COURSE-PLAN.ru.md. Not in the catalog yet (hidden: true);
// reachable by /ru/course/csmath and /en/course/csmath.
//
// The course is built by parallel packages, each in its own module folder
// (m00…m24, exams/). Instead of a hand-kept import list, this file collects
// their exports by name, so a module is part of the course as soon as its
// folder is merged:
//   m<NN>/index.ts   M<NN>_MODULE (CourseModule), M<NN>_LESSONS, M<NN>_QUIZ,
//                    M<NN>_EXAMS, M<NN>_WIDGETS, M<NN>_EXPLAINERS, M<NN>_DOCS,
//                    M<NN>_PLACEMENT (level-check tasks), M<NN>_TASKS (code
//                    tasks) and M<NN>_PROOFS (proof cases), the last two for
//                    the course test
//   exams/index.ts   part exams, the final exam and the level checks of parts
// Every export whose name ends in _LESSONS, _QUIZ, _EXAMS, _WIDGETS,
// _EXPLAINERS, _DOCS or _PLACEMENT is registered; modules go in folder order.
//
// The concept registry is written whole in concepts.ts. A concept is
// registered once the lesson that introduces it is in the build, because the
// platform linter requires `introducedIn` to name an existing lesson; the
// course test checks the whole registry against the planned order.
//
// The platform's glossary scan runs over the whole route, and mathematical
// words («функция», «множество», «граф», «степень») occur in every course
// before this one. The course therefore registers its concepts with
// `scan: false`: the platform still checks `uses` and [[links]], and the
// course test runs the glossary scan inside the course, in the planned
// order, with each concept's own flag.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, DocPage, Exam, ExplainerReg, Lesson, PlacementTask, QuizItem, WidgetReg } from '../../core/types';
import { lazyWidget } from '../../engine/v86/lazy';
import { CSMATH_CONCEPTS } from './concepts';
import { handbookPages } from './handbook';
import { CSMATH_SOURCES } from './sources';

const parts = import.meta.glob<Record<string, unknown>>(['./m[0-9][0-9]/index.ts', './exams/index.ts'], { eager: true });
const files = Object.keys(parts).sort();

const exportsEnding = <T>(suffix: string): T[] =>
  files.flatMap((f) => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith(suffix) && Array.isArray(value) ? (value as T[]) : [])));
const byId = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

const modules: CourseModule[] = files.flatMap((f) =>
  Object.entries(parts[f]).flatMap(([name, value]) => (/^M\d\d_MODULE$/.test(name) && value && typeof value === 'object' ? [value as CourseModule] : [])),
);

const LESSONS = byId(exportsEnding<Lesson>('_LESSONS'));
const present = new Set(LESSONS.map((l) => l.id));
const CONCEPTS = CSMATH_CONCEPTS.filter((c) => present.has(c.introducedIn));

export const CSMATH_BLOCK: Block = {
  id: 'csmath',
  order: 1205,
  hidden: true,
  title: bi('Математика для информатики и ИИ', 'Mathematics for computer science and AI'),
  summary: bi(
    'Курс учит той математике, на которой стоят информатика, криптография, анализ данных и машинное обучение: от школьной алгебры через логику, доказательства, числа и шифры, графы и вероятность до линейной алгебры, анализа, статистики, оптимизации и теории информации. Каждую трудную идею вы исследуете на живой модели, каждый ответ и каждое доказательство проверяются автоматически, а в лабораторных работах вы пишете на Python то, что объяснил модуль. Курс служит фундаментом для курсов по алгоритмам и по ИИ: они ссылаются на его уроки, а не учат математику заново. При восьми часах в неделю новичок проходит его примерно за год, а каждая часть заканчивается экзаменом и сама даёт законченный навык.',
    'The course teaches the mathematics that computer science, cryptography, data analysis and machine learning stand on: from school algebra through logic, proofs, numbers and ciphers, graphs and probability to linear algebra, calculus, statistics, optimization and information theory. You explore every hard idea on a living model, every answer and every proof is checked automatically, and in the labs you write in Python what the module has explained. The course is the foundation for the algorithms and AI courses: they link to its lessons instead of teaching the mathematics again. At eight hours a week a beginner takes about a year to finish it, and each part ends with an exam and gives a complete skill on its own.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Вы помните школьную арифметику, а остальное забыли или не учили, и формулы вас пугают', 'You remember school arithmetic and have forgotten or never learnt the rest; formulas scare you'),
    intermediate: bi('Вы учили математику в вузе или в сильной школе, но давно и без доказательств: формулы вы читаете, но выводить их не умеете', 'You studied mathematics at university or at a strong school, but long ago and without proofs: you read formulas but cannot derive them'),
    experienced: bi('Вы пользуетесь математикой на работе, знаете готовые рецепты и хотите понимать, откуда они берутся, и уметь их доказывать', 'You use mathematics at work, know the ready-made recipes and want to understand where they come from and to prove them'),
  },
  hours: { beginner: 410, intermediate: 290, experienced: 188 },
  modules,
  lessons: modules.flatMap((m) => m.lessons),
  sources: CSMATH_SOURCES,
  placement: exportsEnding<PlacementTask>('_PLACEMENT'),
};

export default defineModule({
  blocks: [CSMATH_BLOCK],
  lessons: LESSONS,
  concepts: CONCEPTS.map((c) => ({ ...c, scan: false as const })),
  quiz: byId(exportsEnding<QuizItem>('_QUIZ')),
  exams: byId(exportsEnding<Exam>('_EXAMS')),
  widgets: byId([lazyWidget('csmath.exam', async () => (await import('./exam-widget')).mountCsmathExam), ...exportsEnding<WidgetReg>('_WIDGETS')]),
  explainers: byId(exportsEnding<ExplainerReg>('_EXPLAINERS')),
  docs: byId([...handbookPages(CONCEPTS, LESSONS), ...exportsEnding<DocPage>('_DOCS')]),
});
