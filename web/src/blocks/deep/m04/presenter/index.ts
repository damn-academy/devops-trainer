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
  'Все задания модуля идут в браузере у каждого ученика на модели кластера, а там, где задание это позволяет, и на настоящем кластере, поэтому ведущему отдельная машина не нужна. Модуль не делится на занятия: удобно провести его за пять встреч — выкладка; StatefulSet, DaemonSet и Job; планировщик; размещение подов рядом и порознь и приоритет; обслуживание узла и нехватка памяти. Практику модуля, лабораторные, квиз и экзамен ученики проходят сами, а на встрече из практики берут одно-два задания на разбор. Модуль опирается на модули 2 и 3: Deployment и ReplicaSet, цикл согласования, метки и селекторы, проверку готовности и события. Если группа их не проходила, потратьте пять минут в начале первой встречи на цепочку Deployment → ReplicaSet → под, на метки и на проверку готовности. Только в модели идут задания уроков о размещении рядом и порознь, о приоритете, об обслуживании узла и о нехватке памяти, а также лабораторные о застрявших подах и об обслуживании узла и задача экзамена об обслуживании: на настоящем кластере у них другие узлы, и условие там не воспроизводится.',
  'Every task of the module runs in each learner’s browser on a model of a cluster, and on a real cluster where the task allows it, so the presenter needs no machine of their own. The module is not split into sessions: five meetings work well — rollouts; StatefulSets, DaemonSets and Jobs; the scheduler; placing pods together and apart, and priority; node maintenance and memory pressure. Learners take the module’s practice, the labs, the quiz and the exam on their own, and a meeting picks one or two practice tasks to go through. The module builds on modules 2 and 3: Deployments and ReplicaSets, the reconcile loop, labels and selectors, the readiness probe and events. If the group has not taken them, spend five minutes at the start of the first meeting on the chain Deployment → ReplicaSet → pod, on labels and on the readiness probe. Only in the model run the tasks of the lessons on placing pods together and apart, on priority, on node maintenance and on memory pressure, as well as the labs on stuck pods and on node maintenance and the exam task on maintenance: a real cluster has other nodes, and the problem cannot be reproduced there.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.rollout': bi(
    'Каждое задание урока начинается на своём кластере с готовым состоянием, поэтому задание можно пропустить, и следующее от этого не сломается. Отдельная машина ведущему не нужна: покажите свой экран, пока группа повторяет. На настоящем кластере выкладка ждёт срока `progressDeadlineSeconds`, поэтому задание со сломанной версией включает пару минут ожидания.',
    'Every task of the lesson starts on a cluster of its own with a ready state, so a task can be skipped without breaking the next one. The presenter needs no machine of their own: share your screen while the group follows. On a real cluster the rollout waits for `progressDeadlineSeconds`, so the task with the broken version includes a couple of minutes of waiting.',
  ),
  'deep.stateful': bi(
    'Схема четырёх контроллеров свёрнута под «Подробнее»; открывайте её, только если группа просит свести контроллеры вместе. Задание с DaemonSet можно перенести в практику модуля.',
    'The diagram of the four controllers is folded under “More”; open it only if the group asks to put the controllers together. The DaemonSet task can be moved to the module’s practice.',
  ),
  'deep.batch': bi(
    'Задание с расписанием на настоящем кластере ждёт первой минуты расписания по-настоящему, а в модели время идёт быстрее. Пока ждёте, удобно разобрать вывод `kubectl get cronjob`.',
    'On a real cluster the schedule task waits for the first minute of the schedule for real, while in the model time runs faster. While waiting, go through the output of `kubectl get cronjob`.',
  ),
  'deep.scheduling': bi(
    'Справочная схема полного цикла планирования свёрнута под «Подробнее», и на занятии её можно не открывать. Модель планировщика в середине урока показывает только фильтр по ресурсам и оценку, а метки и запреты группа видит уже в терминале.',
    'The reference diagram of the full scheduling cycle is folded under “More”, and a session can leave it closed. The scheduler model in the middle of the lesson shows only the resource filter and scoring; the group sees labels and taints in the terminal.',
  ),
  'deep.priority': bi(
    'Оба задания урока рассчитаны на два рабочих узла ровно по два ядра и идут только в модели: на настоящем кластере у узлов другие размеры, и вытеснение там не воспроизводится. Показывайте их в браузере.',
    'Both tasks of the lesson assume two workers with exactly two cores each and run only in the model: a real cluster has other node sizes, and preemption cannot be reproduced there. Show them in the browser.',
  ),
  'deep.pressure': bi(
    'Задания урока нарочно забивают память узла и поэтому идут только в модели. Модель с банкой памяти стоит после задания; в ней удобно показать, что будет, если выключить порог выселения.',
    'The tasks of the lesson deliberately fill the node’s memory and so run only in the model. The memory-jar model comes after the task; it is a good place to show what happens if the eviction threshold is switched off.',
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
