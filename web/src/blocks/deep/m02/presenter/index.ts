// The presenter layer of module 2, kept beside the lessons rather than in
// them so that the lesson files stay the lead's text: per lesson, per section
// id, the minutes, what the presenter shows, the expected answer and what to
// drop when short of time; per lesson and for the module, what to prepare.
// The module index puts it onto the lessons; the lesson page shows it in
// presenter mode, and the plan pages gather it. Detail portions (under
// «Подробнее») get no minutes: they are not part of a live session.

import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { STATIC_POD_PRESENTER } from './static-pod';
import { POD_LIFE_PRESENTER } from './pod-life';
import { POD_CONFIG_PRESENTER } from './pod-config';
import { POD_ORDER_PRESENTER } from './pod-order';
import { POD_DEBUG_PRESENTER } from './pod-debug';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.static-pod': STATIC_POD_PRESENTER,
  'deep.pod-life': POD_LIFE_PRESENTER,
  'deep.pod-config': POD_CONFIG_PRESENTER,
  'deep.pod-order': POD_ORDER_PRESENTER,
  'deep.pod-debug': POD_DEBUG_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Каждый урок модуля идёт на своём узле Kubernetes в браузере. Узел восстанавливается из готового снимка: браузер скачивает около 90 МБ, а с урока 2 около 180 МБ, после чего узел готов через несколько секунд. Начиная с урока 2 etcd и API-сервер на узле уже запущены, и команда `lab-api up` примерно за минуту подключает к ним kubelet. Попросите слушателей запустить узел урока, как только начнёте его рассказывать, и рассказывайте идею урока, пока узлы загружаются. Модуль укладывается в три занятия: урок 1; уроки 2 и 3; уроки 4 и 5 с квизом модуля. Лабораторные и экзамен остаются на самостоятельную работу.',
  'Every lesson of the module runs on its own Kubernetes node in the browser. The node is restored from a ready snapshot: the browser downloads about 90 MB, from lesson 2 on about 180 MB, and then the node is ready in a few seconds. From lesson 2 on, etcd and the API server already run on the node, and `lab-api up` attaches the kubelet to them in about a minute. Ask learners to start the lesson’s node as soon as you begin the lesson, and tell the idea of the lesson while the nodes boot. The module fits into three sessions: lesson 1; lessons 2 and 3; lessons 4 and 5 with the module quiz. The labs and the exam are left for self-study.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.pod-life': bi(
    'Задание try-crash ждёт трёх перезапусков, около полутора минут. Запустите его у себя заранее, чтобы показать вывод, если у кого-то узел отстаёт.',
    'The try-crash task waits for three restarts, about a minute and a half. Start it on your own node beforehand to show the output if someone’s node lags behind.',
  ),
  'deep.pod-config': bi(
    'После правки ConfigMap файл в поде обновляется до минуты. Это нормальное поведение kubelet, а не сбой узла: предупредите слушателей заранее.',
    'After a ConfigMap is edited, the file in the pod is updated within up to a minute. This is normal kubelet behaviour, not a fault of the node: warn the learners beforehand.',
  ),
  'deep.pod-order': bi(
    'В задании try-stop нужны два терминала: в одном журнал спутника, в другом удаление пода. Покажите, как открыть второй терминал машины, до начала задания.',
    'The try-stop task needs two terminals: the sidecar’s log in one and the pod deletion in the other. Show how to open the machine’s second terminal before the task starts.',
  ),
};
