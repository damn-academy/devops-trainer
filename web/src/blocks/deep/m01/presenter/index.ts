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
  'Модуль удобно провести за шесть занятий, большей частью по полтора часа, а второе и шестое занятия длятся около двух часов: вводный урок и урок о пространствах имён; уроки о процессе номер 1 и о корне файловой системы; урок о контрольных группах; урок о сети; уроки о границах изоляции и о Docker, containerd и runc; урок о защите контейнера и сборка контейнера руками вместе с проверкой по модулю. Шесть лабораторных и экзамен остаются на самостоятельную работу, а их разбор удобно начинать следующее занятие.\n\nКаждый урок идёт на своей учебной машине: это Alpine Linux для x86, который работает в браузере на эмулированном процессоре и получает 256 МБ памяти. В ядре включены контрольные группы второй версии с контроллерами cpu, memory, pids и io и квоты процессора, а из программ установлены runc, tini, capsh, conntrack, iproute2 и iptables. Docker на машине нет: контейнеры в заданиях собирают командами `unshare`, `nsenter`, `ip` и `runc`, а то, что требует Docker, ведущий показывает на своей машине. Если для машины есть готовый снимок, терминал открывается за несколько секунд, а без снимка первая загрузка занимает до нескольких минут. Попросите слушателей запустить машину урока, как только начнёте его рассказывать, а не когда дойдёте до первого задания.\n\nПредупредите группу, что машина в браузере работает медленнее настоящего сервера и что это не поломка: эмулированный процессор отвечает на команды с задержкой, а задания, которые ждут перезапуска процесса или нехватки памяти, идут десятки секунд. Задания внутри урока часто опираются друг на друга, поэтому машину до конца урока не перезапускают. Если что-то сломалось, кнопка сброса возвращает машину в начальное состояние урока, и задания проходят заново.',
  'The module fits six sessions, most of them about an hour and a half, while the second and the sixth take about two hours: the introduction and the namespaces lesson; the lessons on process 1 and on the root filesystem; the cgroups lesson; the network lesson; the lessons on the limits of isolation and on Docker, containerd and runc; the hardening lesson and the container built by hand, together with the module quiz. The six labs and the exam are left for self-study, and their review is a good way to open the next session.\n\nEvery lesson runs on its own lesson machine: Alpine Linux for x86, running in the browser on an emulated processor with 256 MB of memory. Its kernel has cgroup v2 with the cpu, memory, pids and io controllers and CPU quotas, and runc, tini, capsh, conntrack, iproute2 and iptables are installed. There is no Docker on the machine: the tasks build containers with `unshare`, `nsenter`, `ip` and `runc`, and whatever needs Docker the presenter shows on their own machine. With a ready snapshot the terminal opens in a few seconds; without one the first boot takes up to several minutes. Ask learners to start the lesson machine as soon as you begin the lesson, not when you reach its first task.\n\nWarn the group that the machine in the browser is slower than a real server and that this is not a fault: the emulated processor answers commands with a delay, and tasks that wait for a process restart or for memory to run out take tens of seconds. Tasks within a lesson often build on each other, so the machine is not restarted until the end of the lesson. If something breaks, the reset button returns the machine to the lesson’s starting state, and the tasks are done again.',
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
