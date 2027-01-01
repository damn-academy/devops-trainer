// Hidden course «Архитектура компьютера» (arch). Plan:
// foundations/arch/COURSE-PLAN.ru.md. Not in the catalog yet (hidden: true);
// reachable by /ru/course/arch and /en/course/arch.
//
// The course is built by parallel packages, each in its own module folder
// (m01…m34, exams/). Instead of a hand-kept import list, this file collects
// their exports by name, so a module is part of the course as soon as its
// folder is merged:
//   m<NN>/index.ts   M<NN>_MODULE (CourseModule titled «Модуль N. …»),
//                    M<NN>_LESSONS, M<NN>_QUIZ, M<NN>_EXAMS, M<NN>_WIDGETS,
//                    M<NN>_EXPLAINERS, M<NN>_DOCS, M<NN>_PLACEMENT and
//                    M<NN>_CONCEPTS (the glossary sentence and word forms of
//                    the module's concepts, see concepts.ts)
//   exams/index.ts   part exams, the final exam and the level checks of parts
//
// Until a module is built, the course page shows its title from the plan
// (plan.ts) with «Модуль готовится», so the page shows the whole ladder of
// the course from the first day instead of an empty page.
//
// A concept is registered with the platform once a built lesson introduces
// it (the platform linter requires `introducedIn` to exist), with
// `scan: false`: the platform still checks `uses` and [[links]], and the
// course test runs the glossary scan inside the course, in plan order, with
// the «машина урока» exemption (order.ts).

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Concept, CourseModule, DocPage, Exam, ExplainerReg, Lesson, PlacementTask, QuizItem, WidgetReg } from '../../core/types';
import { ARCH_CONCEPTS, type ArchConceptText } from './concepts';
import { FINAL_HOURS, MODULE_PLAN } from './plan';
import { ARCH_SOURCES } from './sources';

const parts = import.meta.glob<Record<string, unknown>>(['./m[0-9][0-9]/index.ts', './exams/index.ts'], { eager: true });
const files = Object.keys(parts).sort();

const exportsEnding = <T>(suffix: string): T[] =>
  files.flatMap((f) => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith(suffix) && Array.isArray(value) ? (value as T[]) : [])));
const byId = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

/** The built modules by number, from their M<NN>_MODULE exports. */
export const BUILT_MODULES = new Map<number, CourseModule>(
  files.flatMap((f) =>
    Object.entries(parts[f]).flatMap(([name, value]) => {
      const n = /^M(\d\d)_MODULE$/.exec(name)?.[1];
      return n && value && typeof value === 'object' ? [[Number(n), value as CourseModule] as const] : [];
    }),
  ),
);

const modules: CourseModule[] = MODULE_PLAN.map((p) => BUILT_MODULES.get(p.n) ?? { title: p.title, lessons: [] });

const LESSONS = byId(exportsEnding<Lesson>('_LESSONS'));
const texts = new Map(exportsEnding<ArchConceptText>('_CONCEPTS').map((t) => [t.id, t]));
const introducedIn = new Map(LESSONS.flatMap((l) => l.introduces.filter((id) => id.startsWith('arch.')).map((id) => [id, l.id] as const)));

/** The concepts a built lesson introduces, with the module folder's glossary text. */
export const ARCH_REGISTERED: Concept[] = ARCH_CONCEPTS.flatMap((c) => {
  const lesson = introducedIn.get(c.id);
  if (!lesson) return [];
  const t = texts.get(c.id);
  return [{ id: c.id, term: c.term, short: t?.short ?? c.short ?? bi('', ''), introducedIn: lesson, scan: false as const, ...(t?.forms ?? c.forms ? { forms: t?.forms ?? c.forms } : {}) }];
});

const sum = (k: 0 | 1 | 2) => MODULE_PLAN.reduce((s, m) => s + m.hours[k], 0) + FINAL_HOURS[k];
/** The plan's hours by level (plan §4); the platform replaces block.hours with the sum of the built lessons' minutes. */
export const PLAN_HOURS = { beginner: sum(0), intermediate: sum(1), experienced: sum(2) };

export const ARCH_BLOCK: Block = {
  id: 'arch',
  order: 1210,
  hidden: true,
  title: bi('Архитектура компьютера', 'Computer architecture'),
  summary: bi(
    'Курс открывает компьютер целиком: от электрона в кристалле кремния через транзистор, логический вентиль, сумматор и регистр к процессору, который вы соберёте сами, а затем к операционной системе, памяти, видеокарте и ускорителям нейросетей. Каждую трудную идею вы трогаете на живой модели, схемы проверяются тестами по спецификации, а программы исполняются в эмуляторе RISC-V и в настоящем Linux прямо во вкладке браузера. История вычислительной техники проходит через весь курс как цепочка причин и следствий, а последняя часть показывает, какие другие способы считать люди уже пробовали и пробуют сейчас.',
    'The course opens the computer all the way: from an electron in a silicon crystal through the transistor, the logic gate, the adder and the register to a processor you build yourself, and then on to the operating system, memory, the graphics card and neural network accelerators. You touch every hard idea on a living model, circuits are checked by tests against a specification, and programs run in a RISC-V emulator and in real Linux right in a browser tab. The history of computing runs through the whole course as a chain of causes and consequences, and the last part shows the other ways of computing people have tried and are trying now.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Вы знаете школьную арифметику и пользуетесь компьютером, но не программируете и не помните школьную физику', 'You know school arithmetic and use a computer, but you do not program and do not remember school physics'),
    intermediate: bi('Вы учились в техническом вузе, собирали электронику или пишете программы, но не спускались ниже языка высокого уровня', 'You studied engineering, built electronics or write programs, but have never gone below a high-level language'),
    experienced: bi('Вы читаете ассемблер, слышали о кэшах и конвейере и хотите понимать, как устроен процессор, по первоисточникам и измерениям', 'You read assembly, have heard of caches and pipelines and want to understand how a processor works from the original sources and measurements'),
  },
  hours: { ...PLAN_HOURS },
  modules,
  lessons: modules.flatMap((m) => m.lessons),
  sources: ARCH_SOURCES,
  placement: exportsEnding<PlacementTask>('_PLACEMENT'),
};

export default defineModule({
  blocks: [ARCH_BLOCK],
  lessons: LESSONS,
  concepts: ARCH_REGISTERED,
  quiz: byId(exportsEnding<QuizItem>('_QUIZ')),
  exams: byId(exportsEnding<Exam>('_EXAMS')),
  widgets: byId(exportsEnding<WidgetReg>('_WIDGETS')),
  explainers: byId(exportsEnding<ExplainerReg>('_EXPLAINERS')),
  docs: byId(exportsEnding<DocPage>('_DOCS')),
});
