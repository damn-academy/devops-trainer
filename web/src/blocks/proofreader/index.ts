// Hidden profession «Корректор», phase 0 (plan:
// ~/projects/damn-academy/editor-profession/PLAN.ru.md). The corrector track is
// modules 1–7 of the plan. Open: module 1 (the proofreader's job, job.ts),
// module 2 (norms and references, norms.ts), module 3 (spelling, orth.ts),
// module 4 (punctuation, punct.ts), module 5 (grammar and usage, grammar.ts) and module 6 (typography and layout,
// typo.ts); every topic lesson has the theory in the course's own words and a
// trainer or a quiz. Modules 1 and 2 end with a check made of questions: an
// experienced proofreader passes it instead of the lessons (app/status.ts,
// creditedByModuleCheck). Module 5 (grammar and usage errors, grammar.ts) ends
// with a check of questions and a proofreading page. Module 7 is listed and
// comes next. Modules 8–15 (style, structure, authors, AI drafts) make the next
// profession, «Литературный редактор», under the id `editor`. Not on the
// catalog; open it by #/profession/proofreader.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, Lesson } from '../../core/types';
import { GRAMMAR_CHECK, GRAMMAR_LESSONS } from './grammar';
import { JOB_CHECK, JOB_LESSONS } from './job';
import { NORMS_CHECK, NORMS_LESSONS } from './norms';
import { ORTH_LESSONS } from './orth';
import { PUNCT_LESSONS } from './punct';
import { TYPO_LESSONS } from './typo';

const LESSONS: Lesson[] = [...JOB_LESSONS, ...NORMS_LESSONS, ...ORTH_LESSONS, ...PUNCT_LESSONS, ...GRAMMAR_LESSONS, ...TYPO_LESSONS];

const coming = (ru: string, en: string) => ({ title: bi(ru, en), lessons: [] as string[] });
const ids = (list: Lesson[]) => list.map((l) => l.id);

const block: Block = {
  id: 'proofreader',
  order: 1010,
  hidden: true,
  title: bi('Корректор', 'Proofreader of Russian text'),
  summary: bi(
    'Профессия корректора: нормы и справочники, орфография, пунктуация, грамматика, типографика и вычитка на экране и в вёрстке. Открыты модули о работе корректора, нормах и справочниках, орфографии, пунктуации, грамматических и речевых ошибках и типографике; опытный корректор может сдать проверки модулей о работе корректора, нормах и грамматике, не проходя их уроков. Модуль о процессе корректуры выходит следом.',
    'The proofreader of Russian text: norms and references, spelling, punctuation, grammar, typography and proofreading on screen and in layout. The modules on the proofreader’s job, norms and reference books, spelling, punctuation, grammar and usage errors and typography are open; an experienced proofreader can take the checks of the modules on the job, on norms and on grammar instead of their lessons. The module on the proofreading process is coming next.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Только начинаете править тексты или хотите писать без ошибок в школе и на работе', 'Just starting to edit texts or want to write without errors at school and at work'),
    intermediate: bi('Учитесь на филолога или журналиста или много пишете по работе', 'Studying philology or journalism, or writing a lot at work'),
    experienced: bi('Уже правите тексты и хотите привести знания в систему', 'Already editing texts and want to put your knowledge in order'),
  },
  modules: [
    { title: bi('Модуль 1. Работа корректора', 'Module 1. The proofreader’s job'), lessons: ids(JOB_LESSONS), exam: JOB_CHECK.id },
    { title: bi('Модуль 2. Нормы и справочники', 'Module 2. Norms and reference books'), lessons: ids(NORMS_LESSONS), exam: NORMS_CHECK.id },
    { title: bi('Модуль 3. Орфография для корректора', 'Module 3. Spelling for proofreaders'), lessons: ids(ORTH_LESSONS) },
    { title: bi('Модуль 4. Пунктуация', 'Module 4. Russian punctuation'), lessons: ids(PUNCT_LESSONS) },
    { title: bi('Модуль 5. Грамматические и речевые ошибки', 'Module 5. Grammar and usage errors'), lessons: ids(GRAMMAR_LESSONS), exam: GRAMMAR_CHECK.id },
    { title: bi('Модуль 6. Типографика и вёрстка', 'Module 6. Typography and layout'), lessons: ids(TYPO_LESSONS) },
    coming('Модуль 7. Процесс корректуры', 'Module 7. The proofreading process'),
  ],
  lessons: ids(LESSONS),
  sources: { ru: [], en: [] },
  placement: [],
};

export default defineModule({ blocks: [block], lessons: LESSONS, exams: [JOB_CHECK, NORMS_CHECK, GRAMMAR_CHECK] });
