// Presenter layer of deep.intro: minutes per portion, what the presenter
// shows, expected answers, what to drop when short of time (session 1).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const INTRO_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  parts: {
    minutes: 5,
    note: bi(
      'Это главная мысль занятия, её лучше сказать своими словами, глядя в зал, а не читать с экрана. Если спросят про seccomp, AppArmor и SELinux, ответьте, что это тоже часть четвёртой рамки и о них пойдёт речь в уроке о защите контейнера.',
      'This is the main idea of the session; say it in your own words, looking at the room, rather than reading it off the screen. If someone asks about seccomp, AppArmor and SELinux, answer that they are part of the fourth frame too and that the lesson on container hardening covers them.',
    ),
  },
  'look-mechanisms-intro': { minutes: 1 },
  'look-mechanisms': {
    minutes: 3,
    note: bi(
      'Пройдите шаги до конца, чтобы все четыре рамки встали на место. Потом снимите рамку «Какие файлы» и спросите зал, что напечатает `/etc/os-release`: схема сама задаст этот вопрос и покажет ответ.',
      'Step through to the end so that all four frames are in place. Then remove the “Which files” frame and ask the room what `/etc/os-release` will print: the diagram asks this question itself and shows the answer.',
    ),
    answer: bi('Без своего корня процесс читает файлы хоста, поэтому `/etc/os-release` говорит Ubuntu.', 'Without its own root the process reads the host’s files, so `/etc/os-release` says Ubuntu.'),
  },
  'host-view': {
    minutes: 1,
    note: bi(
      'Это главная привычка модуля: разбирать контейнер с хоста. Спросите, кто уже искал процесс контейнера на узле Kubernetes и чем пользовался.',
      'This is the main habit of the module: taking a container apart from the host. Ask who has already looked for a container’s process on a Kubernetes node and what they used.',
    ),
  },
  'fig-nspid': {
    minutes: 1,
    note: bi(
      'Если машины с Docker под рукой нет, покажите этот рисунок вместо демонстрации: на нём тот же вывод, что дадут `docker top` и `docker exec`.',
      'If you have no machine with Docker at hand, show this figure instead of the demo: it holds the same output that `docker top` and `docker exec` would give.',
    ),
  },
  'two-numbers': {
    minutes: 4,
    note: bi(
      'Это показывает ведущий на своей машине с Docker. На учебной машине Docker нет, ученики повторят то же самое в задании ниже командой `unshare`.',
      'The presenter shows this on their own machine with Docker. There is no Docker on the lesson machine; learners repeat the same thing in the task below with `unshare`.',
    ),
  },
  'try-spawn': {
    minutes: 6,
    note: bi(
      'Попросите слушателей запустить машину урока ещё во время рассказа о двух номерах: первая загрузка занимает время. Все три флага объяснены в тексте цели, подробный разбор будет в следующем уроке.',
      'Ask learners to start the lesson machine while you are still talking about the two numbers: the first boot takes a while. All three flags are explained in the goal text; the next lesson takes them apart in detail.',
    ),
    answer: bi(
      '`pgrep -a sleep` показывает `sleep 1000` под обычным номером хоста. В строке `NSpid` его файла `/proc/<номер>/status` два числа: этот же номер хоста и 1, номер в новом пространстве имён PID.',
      '`pgrep -a sleep` shows `sleep 1000` under an ordinary host PID. The `NSpid` line of its `/proc/<pid>/status` holds two numbers: the same host PID and 1, its PID in the new PID namespace.',
    ),
  },
  'quiz-nspid': {
    minutes: 1,
    answer: bi('В пространстве имён хоста у процесса номер 10872, а в пространстве контейнера номер 1: это один процесс в двух нумерациях.', 'In the host’s namespace the process is 10872, and in the container’s namespace it is 1: one process in two numberings.'),
  },
  'try-tree': {
    minutes: 3,
    answer: bi('Родитель процесса `sleep` — программа `unshare`, а над ней оболочка, из которой её запустили. У контейнера Docker на месте `unshare` стоит `containerd-shim`.', 'The parent of `sleep` is the `unshare` program, with the shell it was started from above it. In a Docker container, `containerd-shim` stands where `unshare` is.'),
    skip: bi('Скажите одной фразой, что у контейнера Docker родителем будет `containerd-shim`, и переходите к вопросу.', 'Say in one sentence that a Docker container’s parent is `containerd-shim`, and go on to the question.'),
  },
  'quiz-vm': {
    minutes: 1,
    answer: bi('Процессы контейнера работают на ядре хоста, второго ядра нет. Поэтому контейнер запускается быстро и изолирован слабее виртуальной машины.', 'The container’s processes run on the host’s kernel; there is no second kernel. That is why a container starts fast and is isolated more weakly than a virtual machine.'),
  },
  summary: { minutes: 1 },
};
