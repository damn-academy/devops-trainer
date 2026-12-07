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
export const MODULE_NOTE = bi("Модуль опирается на второй: слушатели уже должны знать манифест YAML, ConfigMap, события и фазы пода. Его удобно вести за пять встреч не длиннее 90 минут: уроки 1–2, урок 3, уроки 4–5, уроки 6–7 и уроки 8–9. Лабораторные, проверку и экзамен модуля слушатели проходят сами. Первую порцию каждого урока с образом ведущий рассказывает без экрана и только потом открывает терминал. Задания с пометкой «только настоящий кластер» в симуляторе не проверяются, а с пометкой «только симулятор» — наоборот. Если у части группы настоящий кластер во вкладке не запустился, ведущий выполняет такие задания со своего экрана, а группа повторяет их в симуляторе или на модели урока.", "The module builds on module 2: learners should already know YAML manifests, ConfigMaps, events and pod phases. It is easy to teach in five meetings of at most 90 minutes: lessons 1–2, lesson 3, lessons 4–5, lessons 6–7 and lessons 8–9. Learners do the labs, the module check and the module exam on their own. The presenter tells the first portion of each lesson, with its picture, without the screen and only then opens the terminal. Tasks marked “only the real cluster” are not checked in the simulator, and tasks marked “only the simulator” the other way round. If the real cluster in the tab does not start for part of the group, the presenter runs those tasks on their own screen, and the group repeats them in the simulator or on the lesson’s model.");

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  "deep.api-objects": bi("В этом модуле практика идёт в терминале Kubernetes. Для показа с проектора удобнее настоящий кластер во вкладке: он запускается секунд за пятнадцать. Попросите слушателей запустить его в начале урока.", "In this module practice runs in a Kubernetes terminal. For the projector the real cluster in the tab is handier: it starts in about fifteen seconds. Ask learners to start it at the beginning of the lesson."),
  "deep.request-path": bi("Ручной запрос `--raw` работает только на настоящем кластере во вкладке, поэтому попросите слушателей запустить кластер в начале урока: он запускается секунд за пятнадцать.", "The manual `--raw` request works only on the real cluster in the tab, so ask learners to start the cluster at the beginning of the lesson: it starts in about fifteen seconds."),
  "deep.etcd-revisions": bi("Шаг с 410 и 409 работает только на настоящем кластере во вкладке; запустите его заранее.", "The step with 410 and 409 runs only on the real cluster in the tab; start it beforehand."),
  "deep.controllers": bi("Остановку kube-controller-manager показывает только симулятор: переключите среду перед этим шагом. На настоящем кластере, установленном kubeadm, ту же остановку делают, убрав файл статического пода из `/etc/kubernetes/manifests` на узле control plane.", "Only the simulator stops kube-controller-manager: switch the engine before that step. On a real cluster installed with kubeadm the same stop is done by removing the static pod’s file from `/etc/kubernetes/manifests` on the control-plane node."),
  "deep.leases": bi("Выбор лидера во вкладке выключен. Чтобы показать настоящую аренду лидера, выполните на своём рабочем кластере `kubectl -n kube-system get lease` и найдите `kube-controller-manager` и `kube-scheduler`: в колонке HOLDER стоит имя копии, которая сейчас работает.", "Leader election is off in the tab. To show a real leader lease, run `kubectl -n kube-system get lease` on your own production cluster and find `kube-controller-manager` and `kube-scheduler`: the HOLDER column shows the copy that works now."),
  "deep.apply": bi("Все задания урока идут на настоящем кластере во вкладке. Если у части группы он не запустился, ведите задания со своего экрана, а группа повторяет исходы на модели «Бирки на полях». В конце урока покажите карту control plane из раздела «Подробнее»: она подводит итог модуля.", "All tasks of the lesson run on the real cluster in the tab. If it does not start for part of the group, run the tasks on your own screen, and the group repeats the outcomes on the “Owner tags on the fields” model. At the end, show the control-plane map under “More detail”: it sums up the module."),
};
