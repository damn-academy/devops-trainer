// The presenter layer of module 4, beside the lessons: per lesson, per section
// id, the minutes, what the presenter shows, the reference solution and what
// to drop when short of time; per lesson and for the module, what to prepare.
// The answers to quiz portions are taken from the quiz items themselves, so
// that they never drift from the lesson. The module index puts the layer onto
// the lessons.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote, QText, QuizItem } from '../../../../core/types';
import { ROLLOUT_PRESENTER } from './rollout';
import { STATEFUL_PRESENTER } from './stateful';
import { BATCH_PRESENTER } from './batch';
import { SCHEDULING_PRESENTER } from './scheduling';
import { SPREAD_PRESENTER } from './spread';
import { PRIORITY_PRESENTER } from './priority';
import { DRAIN_PRESENTER } from './drain';
import { PRESSURE_PRESENTER } from './pressure';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.rollout': ROLLOUT_PRESENTER,
  'deep.stateful': STATEFUL_PRESENTER,
  'deep.batch': BATCH_PRESENTER,
  'deep.scheduling': SCHEDULING_PRESENTER,
  'deep.spread': SPREAD_PRESENTER,
  'deep.priority': PRIORITY_PRESENTER,
  'deep.drain': DRAIN_PRESENTER,
  'deep.pressure': PRESSURE_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Все задания модуля идут в браузере у каждого ученика на модели кластера, а там, где задание это позволяет, и на настоящем кластере, поэтому ведущему отдельная машина не нужна. Модуль не делится на занятия: удобно провести его за пять встреч — выкладка; StatefulSet, DaemonSet и Job; планировщик; правила соседства и приоритет; обслуживание узла и нехватка памяти. Практику модуля, лабораторные, квиз и экзамен ученики проходят сами, а на встрече из практики берут одно-два задания на разбор.',
  'Every task of the module runs in each learner’s browser on a model of a cluster, and on a real cluster where the task allows it, so the presenter needs no machine of their own. The module is not split into sessions: five meetings work well — rollouts; StatefulSets, DaemonSets and Jobs; the scheduler; neighbour rules and priority; node maintenance and memory pressure. Learners take the module’s practice, the labs, the quiz and the exam on their own, and a meeting picks one or two practice tasks to go through.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.rollout': bi(
    'Все задания урока идут на одном кластере в браузере у каждого ученика. Ведущему отдельная машина не нужна: покажите свой экран, пока группа повторяет. На настоящем кластере выкладка ждёт срока `progressDeadlineSeconds`, поэтому задание о сломанной версии занимает пару минут ожидания.',
    'All tasks of the lesson run on one cluster in every learner’s browser. The presenter needs no machine of their own: share your screen while the group follows. On a real cluster the rollout waits for `progressDeadlineSeconds`, so the task with the broken version includes a couple of minutes of waiting.',
  ),
  'deep.spread': bi(
    'Самая наглядная часть урока — модель планировщика с узлами в двух зонах. Откройте её заранее и попробуйте переключатель правил распределения.',
    'The most vivid part of the lesson is the scheduler model with nodes in two zones. Open it beforehand and try the switch of spread rules.',
  ),
  'deep.drain': bi(
    'Модель обслуживания узла показывает отказ бюджета до того, как группа увидит его в терминале. Откройте её заранее и проверьте сценарий с бюджетом `minAvailable: 3`.',
    'The node maintenance model shows the budget’s refusal before the group sees it in the terminal. Open it beforehand and check the scenario with the budget `minAvailable: 3`.',
  ),
};

const both = (t: QText): Bi => (typeof t === 'string' ? { ru: t, en: t } : t);
const join = (xs: Bi[], sep: string): Bi => ({ ru: xs.map((x) => x.ru).join(sep), en: xs.map((x) => x.en).join(sep) });

/** The expected answer of one quiz item, in both languages. */
function answerOf(q: QuizItem): Bi {
  switch (q.kind) {
    case 'mcq':
    case 'multi':
      return join(q.options.filter((o) => o.correct).map((o) => both(o.text)), '; ');
    case 'predict-output':
      return q.options ? join(q.options.filter((o) => o.correct).map((o) => both(o.text)), '; ') : both('`' + q.command + '`');
    case 'order':
      return join(q.steps.map((s) => both(s.text)), ' → ');
    case 'fill-command':
      return both('`' + (q.answers?.[0] ?? q.template ?? '') + '`');
    case 'bugfind':
      return join(q.bug.map((n) => ({ ru: `строка ${n}: ${q.why[n]?.ru ?? ''}`, en: `line ${n}: ${q.why[n]?.en ?? ''}` })), '; ');
    default:
      return bi('Верный ответ отмечен в тексте урока.', 'The right answer is marked in the lesson.');
  }
}

/** The answer to a quiz portion: the expected answer of each item, numbered. */
export function quizAnswer(ids: string[], bank: Map<string, QuizItem>): Bi {
  const xs = ids.map((id, i) => {
    const a = answerOf(bank.get(id)!);
    return { ru: `${i + 1}. ${a.ru}`, en: `${i + 1}. ${a.en}` };
  });
  return join(xs, '\n');
}
