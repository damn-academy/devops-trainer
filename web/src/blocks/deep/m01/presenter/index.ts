// The presenter layer of module 1, kept beside the lessons rather than in
// them so that the lesson files stay the lead's text: per lesson, per section
// id, the minutes, what the presenter shows, the expected answer and what to
// drop when short of time; per lesson and for the module, what to prepare.
// The module index puts it onto the lessons; the lesson page shows it in
// presenter mode, and the plan pages gather it.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { INTRO_PRESENTER } from './intro';
import { NS_PRESENTER } from './ns';
import { PID1_PRESENTER } from './pid1';
import { ROOTFS_PRESENTER } from './rootfs';
import { CGROUPS_PRESENTER } from './cgroups';
import { NET_PRESENTER } from './net';
import { BOUNDARIES_PRESENTER } from './boundaries';
import { RUNTIME_PRESENTER } from './runtime';
import { HARDENING_PRESENTER } from './hardening';
import { BY_HAND_PRESENTER } from './by-hand';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.intro': INTRO_PRESENTER,
  'deep.ns': NS_PRESENTER,
  'deep.pid1': PID1_PRESENTER,
  'deep.rootfs': ROOTFS_PRESENTER,
  'deep.cgroups': CGROUPS_PRESENTER,
  'deep.net': NET_PRESENTER,
  'deep.boundaries': BOUNDARIES_PRESENTER,
  'deep.runtime': RUNTIME_PRESENTER,
  'deep.hardening': HARDENING_PRESENTER,
  'deep.by-hand': BY_HAND_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'У каждого урока своя учебная машина Linux в браузере, и её первая загрузка занимает время. Попросите слушателей запустить машину урока, как только начнёте рассказывать урок, а не когда дойдёте до первого задания.',
  'Every lesson has its own Linux machine in the browser, and its first boot takes a while. Ask learners to start the lesson machine as soon as you begin the lesson, not when you reach its first task.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.intro': bi(
    'Docker на учебных машинах нет. Для порции о двух номерах процесса подготовьте свою машину с Docker и заранее запустите контейнер командой `docker run -d --name web nginx:alpine`: в образе на Alpine есть `ps`, поэтому `docker exec web ps aux` сработает. Если машины с Docker нет, покажите рисунок с двумя номерами, он стоит перед этой порцией.',
    'There is no Docker on the lesson machines. For the portion on the two numbers of a process, prepare your own machine with Docker and start a container beforehand with `docker run -d --name web nginx:alpine`: the Alpine-based image has `ps`, so `docker exec web ps aux` works. If you have no machine with Docker, show the figure with the two numbers, which stands right before that portion.',
  ),
  'deep.pid1': bi(
    'Самая наглядная часть урока — модель остановки контейнера: на ней видно, почему контейнер останавливается десять секунд вместо долей секунды. Откройте её заранее и проверьте переключатель, который выбирает первый процесс.',
    'The most vivid part of the lesson is the container-stop model: it shows why a container takes ten seconds to stop instead of a fraction of a second. Open it beforehand and try the switch that picks the first process.',
  ),
  'deep.cgroups': bi(
    'Ядро учебной машины поддерживает квоты процессора (`cpu.max`), поэтому троттлинг слушатели видят на настоящей машине, а не только на модели.',
    'The lesson machine’s kernel supports CPU quotas (`cpu.max`), so learners see throttling on a real machine, not only in the model.',
  ),
  'deep.net': bi(
    'Задания урока идут на одной машине и опираются друг на друга: сеть, собранная в одном задании, нужна в следующем. Попросите слушателей не перезапускать машину до конца урока.',
    'The tasks of the lesson run on one machine and build on each other: the network wired in one task is needed in the next. Ask learners not to restart the machine until the end of the lesson.',
  ),
  'deep.runtime': bi(
    'Цепочку программ от `docker run` до процесса в контейнере удобно показать на своей машине с Docker: запустите контейнер и покажите `ps -ef --forest`, где видны dockerd, containerd и shim.',
    'The chain of programs from `docker run` to the process in the container is easy to show on your own machine with Docker: start a container and show `ps -ef --forest`, where dockerd, containerd and the shim are visible.',
  ),
  'deep.by-hand': bi(
    'Урок идёт несколькими заданиями подряд на одной машине, и каждое опирается на предыдущее. Следите за отстающими и показывайте подсказки заданий, иначе следующие шаги у них не сработают.',
    'The lesson is several tasks in a row on one machine, each building on the one before. Watch for those falling behind and point them to the task hints, or the next steps will not work for them.',
  ),
};
