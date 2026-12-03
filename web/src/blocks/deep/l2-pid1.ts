// Lesson 2 «Процесс номер 1: сигналы и зомби» (text-1.ru.md, Урок 2).
// Portions: how signals reach PID 1 with the ignore step; exit codes with the
// kill and ordinary steps; the fixes with the trap step; zombies with the
// zombie step.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { PID1_LAB } from '../training/tasks-pid1';
import { S, src } from './sources';
import { figure, look, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const PID1_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.pid1-137',
    bi('Под в Kubernetes завершился с кодом 137. Что это значит?', 'A pod in Kubernetes exited with code 137. What does it mean?'),
    options(
      [bi('Процесс завершили сигналом KILL.', 'The process was ended by the KILL signal.'), bi('137 — это 128 плюс номер сигнала 9. Так бывает, если процесс не завершился за отведённое время или если его остановил OOM killer.', '137 is 128 plus signal number 9. This happens when the process did not exit within the allotted time or when the OOM killer stopped it.')],
      [
        bi('Приложение вызвало exit(137).', 'The application called exit(137).'),
        bi('Так тоже бывает, но код 137 по соглашению означает завершение сигналом KILL, и сначала проверяют его.', 'That happens too, but by convention code 137 means termination by the KILL signal, and that is what you check first.'),
      ],
      [
        bi('Контейнер не нашёл исполняемый файл.', 'The container did not find the executable.'),
        bi('Когда исполняемый файл не найден, оболочка сообщает код 127, а контейнерная среда сообщает об ошибке запуска.', 'When the executable is not found, the shell reports code 127, and the container runtime reports a start error.'),
      ],
    ),
    ['deep.namespace'],
  ),
  mcq(
    'deep.q.pid1-cmd',
    bi('В Dockerfile написано `CMD python app.py`. Почему контейнер останавливается десять секунд?', 'The Dockerfile says `CMD python app.py`. Why does the container take ten seconds to stop?'),
    options(
      bi('Строковая запись запускает приложение через `/bin/sh -c`, процессом номер 1 становится оболочка, и TERM до приложения не доходит.', 'The string form starts the application through `/bin/sh -c`, the shell becomes process number 1, and TERM never reaches the application.'),
      [bi('Python медленно завершается.', 'Python is slow to exit.'), bi('Python завершается за доли секунды, если сигнал до него дошёл.', 'Python exits in a fraction of a second if the signal has reached it.')],
      [bi('Docker всегда ждёт десять секунд.', 'Docker always waits ten seconds.'), bi('Docker ждёт до десяти секунд, а процесс, который обработал TERM, завершается сразу.', 'Docker waits up to ten seconds, and a process that has handled TERM exits at once.')],
    ),
    ['deep.namespace'],
  ),
  {
    id: 'deep.q.pid1-fix',
    kind: 'multi',
    prompt: bi('Какие способы ускорят остановку контейнера с приложением, которое не обрабатывает TERM?', 'Which ways will speed up stopping a container whose application does not handle TERM?'),
    options: [
      { id: 'a', text: bi('Запустить контейнер с `docker run --init`', 'Start the container with `docker run --init`'), correct: true },
      { id: 'b', text: bi('Добавить в образ tini и запускать приложение через него', 'Add tini to the image and start the application through it'), correct: true },
      { id: 'c', text: bi('Добавить в приложение обработчик TERM', 'Add a TERM handler to the application'), correct: true },
      { id: 'd', text: bi('Увеличить `terminationGracePeriodSeconds`', 'Increase `terminationGracePeriodSeconds`'), why: bi('Так ожидание станет только дольше.', 'That only makes the wait longer.') },
    ],
    concepts: ['deep.zombie'],
  },
];

export const pid1: Lesson = {
  id: 'deep.pid1',
  block: 'deep',
  title: bi('Процесс номер 1: сигналы и зомби', 'Process number 1: signals and zombies'),
  summary: bi(
    'Процесс номер 1 в контейнере не получает сигналов, для которых сам не назначил обработчик, поэтому приложение, ставшее init, игнорирует TERM, и контейнерная среда завершает его сигналом KILL через десять или тридцать секунд с кодом 137. Ещё процесс номер 1 усыновляет сирот и обязан забирать их коды выхода, иначе копятся зомби. Обе проблемы решает маленький init вроде tini или обработка сигналов в самом приложении.',
    'Process number 1 in a container gets no signals it has not set a handler for itself, so an application that has become init ignores TERM, and the container runtime ends it with the KILL signal after ten or thirty seconds, with code 137. Process number 1 also adopts orphans and has to collect their exit codes, otherwise zombies pile up. A small init such as tini, or signal handling in the application itself, solves both problems.',
  ),
  introduces: ['deep.zombie'],
  uses: ['deep.namespace'],
  tier: 'core',
  minutes: 45,
  sources: src([S.pidNs, S.signal, S.wait, S.tini, S.dockerRunInit], [S.pidNs, S.signal, S.wait, S.tini, S.ruDockerWiki]),
  sections: [
    text(
      'hook',
      'Вы останавливаете контейнер командой `docker stop`, и она думает ровно десять секунд, а потом сообщает, что контейнер завершился с кодом 137. В Kubernetes то же самое занимает тридцать секунд, и каждая выкладка новой версии растягивается на полминуты на каждый под. Приложение при этом не зависло и ничего не обрабатывало. Причина в том, что приложение в контейнере стало процессом номер 1, а этот номер в Linux особенный.',
      'You stop a container with `docker stop`, and it thinks for exactly ten seconds, then reports that the container exited with code 137. In Kubernetes the same takes thirty seconds, and every rollout of a new version stretches by half a minute per pod. The application had not hung and was not processing anything. The reason is that the application in the container became process number 1, and in Linux this number is special.',
      'hook',
    ),
    text(
      'signals',
      'Когда вы останавливаете контейнер, контейнерная среда посылает его первому процессу сигнал TERM. Это вежливая просьба завершиться: программа, которая умеет его обрабатывать, закрывает соединения, сохраняет данные и выходит. Если за отведённое время процесс не завершился, среда посылает сигнал KILL, который нельзя ни перехватить, ни проигнорировать, и ядро завершает процесс принудительно. Docker ждёт десять секунд, а Kubernetes по умолчанию тридцать: это настройка пода `terminationGracePeriodSeconds`.\n\nОбычный процесс, получив TERM и не имея своего обработчика, завершается: так поступает обработчик, который ядро назначает этому сигналу по умолчанию. Но у процесса номер 1 в пространстве имён PID обработчиков по умолчанию нет. Ядро защищает init, без которого система не работает, и доставляет ему из его пространства имён только те сигналы, для которых он сам назначил обработчик. Сигналы из родительского пространства имён ядро доставляет так же, кроме KILL и STOP, которые доходят всегда. Поэтому программа `sleep`, или скрипт на bash, или приложение, которое не думало о сигналах, ставшие процессом номер 1, не замечают TERM. Контейнерная среда ждёт свои десять или тридцать секунд и посылает KILL.',
      'When you stop a container, the container runtime sends its first process the TERM signal. It is a polite request to exit: a program that knows how to handle it closes its connections, saves its data and leaves. If the process has not exited within the allotted time, the runtime sends the KILL signal, which can be neither caught nor ignored, and the kernel ends the process by force. Docker waits ten seconds, and Kubernetes thirty by default: that is the pod setting `terminationGracePeriodSeconds`.\n\nAn ordinary process that receives TERM and has no handler of its own exits: that is what the handler the kernel assigns to this signal by default does. But process number 1 in a PID namespace has no default handlers. The kernel protects init, without which the system does not work, and from init’s own namespace delivers to it only the signals for which it has set a handler itself. Signals from the parent namespace are delivered the same way, except KILL and STOP, which always get through. That is why `sleep`, a bash script, or an application that never thought about signals, once it has become process number 1, does not notice TERM. The container runtime waits its ten or thirty seconds and sends KILL.',
    ),
    ...diagram('deep.d.pid1'),
    figure(
      'fig-signal-delivery',
      `
                         sender is in…          PID 1 has a       result
 signal                  (PID 1's namespace)    TERM handler?
 ─────────────────────────────────────────────────────────────────────────
 TERM  ─────────────▶    same or parent ns      no            dropped by the kernel
 TERM  ─────────────▶    same or parent ns      yes           handler runs
 KILL / STOP ───────▶    parent ns              —             always delivered
 KILL / STOP ───────▶    same ns                —             dropped

 ordinary process (not PID 1), no handler:  TERM → default action → exits
`,
    ),
    step('try-ignore', PID1_LAB, ['ignore']),
    text(
      'exit-codes',
      'Код 137 объясняется так же. Когда процесс завершается сигналом, оболочка и контейнерные среды сообщают код выхода 128 плюс номер сигнала. Номер сигнала KILL равен 9, поэтому 137 значит «процесс завершили сигналом KILL». Код 143, то есть 128 плюс 15, значит «процесс завершился по сигналу TERM», и это нормальная остановка.',
      'Code 137 is explained the same way. When a process is ended by a signal, the shell and container runtimes report the exit code as 128 plus the signal number. The KILL signal is number 9, so 137 means “the process was ended by the KILL signal”. Code 143, that is 128 plus 15, means “the process exited on the TERM signal”, and that is a normal stop.',
    ),
    figure(
      'fig-exit-codes',
      `
 docker stop web
   t=0s    TERM ──▶ PID 1 (no handler)      dropped
   t=10s   KILL ──▶ PID 1                   killed
           exit code = 128 + 9  (KILL) = 137

 docker stop web     (PID 1 handles TERM, or tini forwards it)
   t=0s    TERM ──▶ app                     exits on TERM
           exit code = 128 + 15 (TERM) = 143      ← a normal stop
`,
    ),
    step('try-kill', PID1_LAB, ['kill', 'ordinary']),
    quiz('quiz-137', 'deep.q.pid1-137'),
    text(
      'fix',
      'Исправить это можно двумя путями. Первый путь — научить приложение обрабатывать TERM: в любом языке есть способ назначить обработчик сигнала, и хорошо написанный сервер делает это сам. Второй путь — не делать приложение процессом номер 1. Для этого первым в контейнере запускают маленькую программу-init, например tini или dumb-init, а она уже запускает приложение. Такая программа пересылает приложению сигналы, а приложение, будучи обычным процессом, получает обработку TERM по умолчанию. Docker умеет подставлять tini сам по флагу `docker run --init`.\n\nЕсть и частая ловушка в самом образе. Если команда запуска в Dockerfile записана строкой, `CMD node server.js`, Docker запускает её через `/bin/sh -c`, и процессом номер 1 становится оболочка, которая сигнал приложению не передаёт. Запись в виде списка, `CMD ["node", "server.js"]`, запускает приложение напрямую.',
      'There are two ways to fix this. The first is to teach the application to handle TERM: every language has a way to set a signal handler, and a well-written server does it by itself. The second is not to make the application process number 1. For that, a small init program such as tini or dumb-init is started first in the container, and it starts the application. Such a program forwards signals to the application, and the application, being an ordinary process, gets the default handling of TERM. Docker can put tini in place by itself with the flag `docker run --init`.\n\nThere is also a common trap in the image itself. If the start command in the Dockerfile is written as a string, `CMD node server.js`, Docker runs it through `/bin/sh -c`, and the shell becomes process number 1, and it does not pass the signal on to the application. The list form, `CMD ["node", "server.js"]`, starts the application directly.',
    ),
    step('try-trap', PID1_LAB, ['trap']),
    quiz('quiz-fix', 'deep.q.pid1-cmd', 'deep.q.pid1-fix'),
    text(
      'zombies',
      'У процесса номер 1 есть и вторая обязанность. Когда процесс завершается, ядро не стирает его сразу, а оставляет запись с кодом выхода, чтобы родитель мог её забрать вызовом `wait`. Пока родитель не забрал код, процесс числится в системе как [[deep.zombie|зомби]]: он ничего не делает, но занимает номер процесса. Если родитель завершился раньше ребёнка, ребёнка усыновляет процесс номер 1 своего пространства имён PID, и забирать коды выхода сирот приходится ему. Настоящий init делает это всегда, а приложение, которое не знает об этой обязанности, сирот не забирает.',
      'Process number 1 has a second duty too. When a process exits, the kernel does not erase it at once but keeps a record with its exit code, so that the parent can collect it with the `wait` call. Until the parent has collected the code, the process is listed in the system as a [[deep.zombie|zombie]]: it does nothing, but it takes up a process number. If the parent exited before the child, the child is adopted by process number 1 of its PID namespace, and collecting the exit codes of orphans falls to it. A real init always does this, while an application that does not know about this duty does not collect orphans.',
    ),
    figure(
      'fig-orphans',
      `
 before                     sh exits first                worker exits
 ─────────────────          ─────────────────────────     ─────────────────────────
 1 app                      1 app                         1 app
 └─ 7 sh                    ├─ 7 sh      Z  <defunct>     ├─ 7 sh      Z  <defunct>
    └─ 9 worker             └─ 9 worker  adopted by 1     └─ 9 worker  Z  <defunct>

 a zombie keeps its pid until its parent calls wait()
 PID 1 = tini:  wait() → records removed, pids 7 and 9 are free again
 PID 1 = app:   never calls wait() → zombies pile up toward pids.max
`,
    ),
    text(
      'zombies-limit',
      'Обычно это незаметно, но приложение, которое часто запускает дочерние процессы, например через оболочку, может накопить тысячи зомби. Тогда контейнер упирается в ограничение числа процессов, о котором пойдёт речь в уроке о контрольных группах, и перестаёт запускать новые процессы с ошибкой «Resource temporarily unavailable». Программы tini и dumb-init забирают коды сирот, поэтому они лечат и эту болезнь. Когда пространство имён PID исчезает вместе с завершением его процесса номер 1, ядро завершает сигналом KILL все остальные процессы этого пространства, и зомби исчезают вместе с ними.',
      'Usually this goes unnoticed, but an application that often starts child processes, for example through a shell, can pile up thousands of zombies. The container then hits the limit on the number of processes, which the lesson on cgroups covers, and stops starting new processes with the error “Resource temporarily unavailable”. The tini and dumb-init programs collect the codes of orphans, so they cure this disease as well. When a PID namespace disappears because its process number 1 has exited, the kernel ends all other processes of that namespace with the KILL signal, and the zombies disappear along with them.',
    ),
    step('try-zombie', PID1_LAB, ['zombie']),
    ...look(
      'deep.stop',
      bi(
        'Схема ниже показывает, что происходит при остановке контейнера. Слева контейнерная среда с часами, которые отсчитывают время ожидания, справа процесс номер 1 контейнера и его дочерние процессы. Сигнал изображён конвертом, который летит от среды к процессу. Посмотрите, что происходит с конвертом TERM, когда у процесса номер 1 нет обработчика, и чем всё кончается, когда первым процессом стоит tini.',
        'The diagram below shows what happens when a container is stopped. On the left is the container runtime with a clock counting down the waiting time, on the right the container’s process number 1 and its child processes. A signal is drawn as an envelope flying from the runtime to the process. Watch what happens to the TERM envelope when process number 1 has no handler, and how it all ends when tini is the first process.',
      ),
      bi(
        'Выберите, кто стоит первым процессом, и нажмите «Проиграть». Конверт — это сигнал, часы слева — время, которое среда даёт процессу. Переключатель «Сироты» показывает вторую обязанность процесса номер 1.',
        'Choose what runs as the first process and press “Play”. The envelope is the signal, and the clock on the left is the time the runtime gives the process. The “Orphans” switch shows the second duty of process number 1.',
      ),
    ),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Процесс номер 1 в контейнере не получает сигналов, для которых сам не назначил обработчик, поэтому приложение, ставшее init, игнорирует TERM, и контейнерная среда завершает его сигналом KILL через десять или тридцать секунд с кодом 137. Ещё процесс номер 1 усыновляет сирот и обязан забирать их коды выхода, иначе копятся зомби. Обе проблемы решает маленький init вроде tini или обработка сигналов в самом приложении.',
        'Process number 1 in a container gets no signals it has not set a handler for itself, so an application that has become init ignores TERM, and the container runtime ends it with the KILL signal after ten or thirty seconds, with code 137. Process number 1 also adopts orphans and has to collect their exit codes, otherwise zombies pile up. A small init such as tini, or signal handling in the application itself, solves both problems.',
      ),
    },
    practice('pid1'),
  ],
};
