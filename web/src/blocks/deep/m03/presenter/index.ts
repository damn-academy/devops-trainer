// The presenter layer of module 3, kept beside the lessons: per lesson and
// section id the minutes, what the presenter shows, the expected answer and
// what to drop when short of time; per lesson and for the module, what to
// prepare. The module index puts it onto the lessons; the lesson page shows it
// in presenter mode, and the plan pages (#/plan/<lesson>, #/plan/deep/3) gather it.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { API_OBJECTS_PRESENTER } from './api-objects';
import { NAMESPACES_PRESENTER } from './k8s-namespaces';
import { REQUEST_PRESENTER } from './request-path';
import { ETCD_PRESENTER } from './etcd-revisions';
import { CONTROLLERS_PRESENTER } from './controllers';
import { OWNERS_PRESENTER } from './owners';
import { SCHEDULER_PRESENTER } from './scheduler-bind';
import { LEASES_PRESENTER } from './leases';
import { APPLY_PRESENTER } from './apply';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  "deep.api-objects": API_OBJECTS_PRESENTER,
  "deep.k8s-namespaces": NAMESPACES_PRESENTER,
  "deep.request-path": REQUEST_PRESENTER,
  "deep.etcd-revisions": ETCD_PRESENTER,
  "deep.controllers": CONTROLLERS_PRESENTER,
  "deep.owners": OWNERS_PRESENTER,
  "deep.scheduler-bind": SCHEDULER_PRESENTER,
  "deep.leases": LEASES_PRESENTER,
  "deep.apply": APPLY_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi("Модуль удобно вести за четыре встречи по 60–90 минут: уроки 1–2, уроки 3–4, уроки 5–6 и уроки 7–9. Лабораторные, проверку и экзамен модуля слушатели проходят сами. Первую порцию каждого урока с образом ведущий рассказывает без экрана и только потом открывает терминал. Задания с пометкой «только настоящий кластер» в симуляторе не проверяются, а с пометкой «только симулятор» — наоборот.", "The module is easy to teach in four meetings of 60–90 minutes: lessons 1–2, 3–4, 5–6 and 7–9. Learners do the labs, the module check and the module exam on their own. The presenter tells the first portion of each lesson, with its picture, without the screen and only then opens the terminal. Tasks marked “only the real cluster” are not checked in the simulator, and tasks marked “only the simulator” the other way round.");

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  "deep.api-objects": bi("В этом модуле практика идёт в терминале Kubernetes. Для показа с проектора удобнее настоящий кластер во вкладке: он запускается секунд за пятнадцать. Попросите слушателей запустить его в начале урока.", "In this module practice runs in a Kubernetes terminal. For the projector the real cluster in the tab is handier: it starts in about fifteen seconds. Ask learners to start it at the beginning of the lesson."),
  "deep.request-path": bi("Задания с `-v=6` идут только в симуляторе, а ручной запрос `--raw` только на настоящем кластере. Держите открытыми обе среды, чтобы не ждать запуска.", "Tasks with `-v=6` run only in the simulator, and the manual `--raw` request only on the real cluster. Keep both engines open so as not to wait for a start."),
  "deep.etcd-revisions": bi("Шаг с 410 и 409 работает только на настоящем кластере во вкладке; запустите его заранее.", "The step with 410 and 409 runs only on the real cluster in the tab; start it beforehand."),
  "deep.controllers": bi("Остановку kube-controller-manager показывает только симулятор: переключите среду перед этим шагом.", "Only the simulator stops kube-controller-manager: switch the engine before that step."),
  "deep.apply": bi("Все задания урока идут на настоящем кластере во вкладке. В конце урока покажите карту управляющего слоя из раздела «Подробнее»: она подводит итог модуля.", "All tasks of the lesson run on the real cluster in the tab. At the end, show the control-plane map under “More detail”: it sums up the module."),
};
