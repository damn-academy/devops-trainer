// Course «Оригами: от первого сгиба до собственных моделей» (plan:
// arts/origami/COURSE-PLAN.ru.md, engine contract FOLD-ENGINE.md). In the catalog
// since 01.01.2027; /ru/course/origami and /en/course/origami, its model
// catalogue by /ru/origami/models.
//
// The course is built by parallel packages, each in its own folders
// (m01…m19, exams/, explainers/, history/). Instead of a hand-kept import
// list, this file collects their exports by name, so a package's folder is
// part of the course as soon as it is merged:
//   m<NN>/index.ts      M<NN>_MODULE (CourseModule), M<NN>_LESSONS, M<NN>_QUIZ,
//                       M<NN>_EXAMS, M<NN>_CONCEPTS, M<NN>_WIDGETS, M<NN>_EXPLAINERS
//   exams/index.ts      ORIGAMI_P14_EXAMS, ORIGAMI_PLACEMENT, ORIGAMI_P14_WIDGETS (R-P14-5)
//   exams/course-page.ts ORIGAMI_BLOCK_TEXT: { summary, levels, hours }
//   explainers/index.ts, history/index.ts  *_LESSONS, *_EXPLAINERS, *_WIDGETS, *_CONCEPTS, *_QUIZ
// Every export whose name ends in _LESSONS, _QUIZ, _EXAMS, _CONCEPTS,
// _WIDGETS or _EXPLAINERS is registered; modules go in folder order. The
// fold widgets themselves (fold.player and the rest) are registered by the
// engine (engine/fold/module.ts); the model catalogue lives in
// engine/fold/catalog*.ts and app/origami-catalog.ts.

import { defineModule } from '../../core/define';
import { bi, type Bi } from '../../core/i18n';
import type { Block, Concept, CourseModule, Exam, ExplainerReg, Lesson, Level, PlacementTask, QuizItem, WidgetReg } from '../../core/types';
import { ORIGAMI_COURSE_SOURCES } from './sources';

const parts = import.meta.glob<Record<string, unknown>>(
  ['./m[0-9][0-9]/index.ts', './exams/index.ts', './exams/course-page.ts', './explainers/index.ts', './history/index.ts'],
  { eager: true },
);

// Modules land from parallel packages. A module joins the course only when every
// concept its lessons use or link to is introduced by a part that is in the
// course, so a later module waits for the modules it builds on (repeated until
// nothing changes: dropping a module can drop the concepts others rely on).
const conceptIdsOf = (f: string): string[] =>
  Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith('_CONCEPTS') && Array.isArray(value) ? (value as Concept[]).map((c) => c.id) : []));
const lessonsOf = (f: string): Lesson[] =>
  Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith('_LESSONS') && Array.isArray(value) ? (value as Lesson[]) : []));
const refsOf = (f: string): string[] =>
  lessonsOf(f).flatMap((l) => [...l.uses, ...l.introduces, ...[...JSON.stringify(l).matchAll(/\[\[([a-z0-9-]+\.[a-z0-9.-]+)/g)].map((m) => m[1]!)]);
let included = Object.keys(parts).sort();
for (;;) {
  const known = new Set(included.flatMap(conceptIdsOf));
  const next = included.filter((f) => !/\/m\d\d\//.test(f) || refsOf(f).every((c) => !c.startsWith('origami.') || known.has(c)));
  if (next.length === included.length) break;
  included = next;
}

const files = included;
const exportsEnding = <T>(suffix: string): T[] =>
  files.flatMap((f) => Object.entries(parts[f]).flatMap(([name, value]) => (name.endsWith(suffix) && Array.isArray(value) ? (value as T[]) : [])));
const byId = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

const modules: CourseModule[] = files.flatMap((f) =>
  Object.entries(parts[f]).flatMap(([name, value]) => (/^M\d\d_MODULE$/.test(name) && value && typeof value === 'object' ? [value as CourseModule] : [])),
).map(({ exam: _exam, ...m }) => m);

const pageText = Object.values(parts['./exams/course-page.ts'] ?? {}).find(
  (v): v is { summary?: Bi; levels?: Record<Level, Bi>; hours?: Record<Level, number> } => !!v && typeof v === 'object' && ('levels' in v || 'summary' in v),
);
// The course is taken for fun (owner's decision 31.12.2026): no level check, no exams, no progress.
// The exam and placement files stay, with their tests, but nothing on the learner's route leads to them.
void (parts['./exams/index.ts']?.ORIGAMI_PLACEMENT as PlacementTask[] | undefined);
const placement: PlacementTask[] = [];

const LESSONS = byId(exportsEnding<Lesson>('_LESSONS'));
const EXAMS = byId(exportsEnding<Exam>('_EXAMS'));

const block: Block = {
  id: 'origami',
  order: 1100,
  // The block stays out of the profession route map; the course is shown by its product card.
  hidden: true,
  casual: true,
  title: bi('Оригами: от первого сгиба до собственных моделей', 'Origami: from the first fold to your own models'),
  summary:
    pageText?.summary ??
    bi(
      'Курс ведёт от первого сгиба долиной до моделей, которые вы придумаете и начертите сами. Сначала вы научитесь читать схемы и сложите девять базовых форм, затем освоите модули, коробки, модели с действием, тесселяции и кривые сгибы, а потом узнаете, почему схема сгибов складывается или не складывается, и как проектируют модели. Каждую схему можно посмотреть на объёмной модели шаг за шагом, а каталог моделей открыт с первого дня.',
      'The course leads from the first valley fold to models you design and draw yourself. First you learn to read diagrams and fold the nine bases, then modular models, boxes, action models, tessellations and curved creases, and then why a crease pattern folds flat or does not, and how models are designed. Every diagram can be watched folding on a 3D model step by step, and the model catalogue is open from day one.',
    ),
  checklistStep: null,
  levels: pageText?.levels ?? {
    beginner: bi('Никогда не складывали по схемам', 'You have never folded from diagrams'),
    intermediate: bi('Складываете журавля и простые модели по схемам', 'You fold the crane and simple models from diagrams'),
    experienced: bi('Складываете сложные модели и знаете утапливание', 'You fold complex models and know sinks'),
  },
  ...(pageText?.hours ? { hours: pageText.hours } : {}),
  modules,
  lessons: modules.flatMap((m) => m.lessons),
  sources: ORIGAMI_COURSE_SOURCES,
  placement,
};

export default defineModule({
  blocks: [block],
  lessons: LESSONS,
  concepts: byId(exportsEnding<Concept>('_CONCEPTS')),
  quiz: byId(exportsEnding<QuizItem>('_QUIZ')),
  exams: EXAMS,
  widgets: byId(exportsEnding<WidgetReg>('_WIDGETS')),
  explainers: byId(exportsEnding<ExplainerReg>('_EXPLAINERS')),
});
