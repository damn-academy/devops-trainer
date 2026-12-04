// Presenter layer of lesson deep.pid1 (session 2, with deep.rootfs).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const PID1_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'Спросите зал, у кого `docker stop` или выкладка в Kubernetes останавливала контейнер ровно десять или тридцать секунд. Ответ на вопрос «почему» дадут следующие две порции.',
      'Ask the room who has seen `docker stop` or a Kubernetes rollout take exactly ten or thirty seconds to stop a container. The next two portions answer why.',
    ),
  },
  signals: {
    minutes: 4,
    note: bi(
      'Перед заданием спросите зал, что сделает процесс номер 1 без обработчика, если послать ему TERM. Ответ слушатели проверят на машине в следующем задании.',
      'Before the task, ask the room what PID 1 without a handler does when it gets TERM. The learners check the answer on the machine in the next task.',
    ),
  },
  'signals-parent': { minutes: 1 },
  'try-ignore': {
    minutes: 6,
    note: bi(
      'Сюда входит загрузка машины урока, около минуты. Напомните, что номер для `kill` нужен хостовый, его показывает `pgrep sleep`: номер 1 на хосте принадлежит init всей машины.',
      'This includes booting the lesson machine, about a minute. Remind the room that `kill` needs the host PID, which `pgrep sleep` shows: PID 1 on the host belongs to the init of the whole machine.',
    ),
    answer: bi(
      'Нет, процесс не завершился: у `sleep` нет обработчика TERM, а процессу номер 1 ядро доставляет только сигналы, для которых он сам назначил обработчик. `pgrep sleep` после этого по-прежнему находит процесс.',
      'No, the process did not exit: `sleep` has no TERM handler, and the kernel delivers to PID 1 only the signals it has set a handler for. `pgrep sleep` still finds the process afterwards.',
    ),
  },
  'exit-codes': {
    minutes: 2,
    note: bi(
      'Спросите зал, какие коды выхода подов они видели в Kubernetes. Обычно называют 137 и 143, и обе цифры здесь объясняются.',
      'Ask the room which pod exit codes they have seen in Kubernetes. Usually people name 137 and 143, and both are explained here.',
    ),
  },
  'try-kill': {
    minutes: 4,
    answer: bi(
      'После `kill -KILL` команда `wait` сообщает код 137, то есть 128 плюс 9. Обычный `sleep` без своего пространства имён завершается по TERM с кодом 143, то есть 128 плюс 15.',
      'After `kill -KILL`, `wait` reports code 137, that is 128 plus 9. An ordinary `sleep` without its own namespace exits on TERM with code 143, that is 128 plus 15.',
    ),
  },
  'quiz-137': {
    minutes: 1,
    answer: bi(
      'Процесс завершили сигналом KILL: 137 — это 128 плюс номер сигнала 9.',
      'The process was ended by the KILL signal: 137 is 128 plus signal number 9.',
    ),
  },
  fix: {
    minutes: 3,
    note: bi(
      'Если кто-то скажет, что у него `CMD node server.js` останавливается мгновенно, это верно: bash и dash выполняют одну простую команду после `-c`, заменив себя ею. Ловушка надёжно срабатывает только для составной команды, например с `cd /app &&` в начале.',
      'If someone says their `CMD node server.js` stops at once, they are right: bash and dash run a single simple command after `-c` by replacing themselves with it. The trap fires reliably only for a compound command, for example one that starts with `cd /app &&`.',
    ),
  },
  'try-trap': {
    minutes: 3,
    answer: bi(
      'Оболочка печатает `got TERM` и завершается: обработчик назначен, поэтому ядро доставило ей сигнал.',
      'The shell prints `got TERM` and exits: the handler is set, so the kernel delivered the signal to it.',
    ),
  },
  'quiz-fix': {
    minutes: 2,
    answer: bi(
      'В первом вопросе строковая запись запускает составную команду через `/bin/sh -c`, и процессом номер 1 остаётся оболочка, до приложения TERM не доходит. Во втором верны `docker run --init`, tini в образе и обработчик TERM в приложении, а увеличение `terminationGracePeriodSeconds` только удлиняет ожидание.',
      'In the first question the string form runs the compound command through `/bin/sh -c`, the shell stays PID 1, and TERM never reaches the application. In the second, `docker run --init`, tini in the image and a TERM handler in the application are right, while raising `terminationGracePeriodSeconds` only makes the wait longer.',
    ),
  },
  zombies: {
    minutes: 2,
    note: bi(
      'Слово «зомби» часто понимают как зависший процесс. Подчеркните, что зомби ничего не делает и не занимает памяти, а занимает только номер процесса.',
      'The word “zombie” is often taken to mean a hung process. Stress that a zombie does nothing and takes no memory, only a process number.',
    ),
  },
  'zombies-limit': {
    minutes: 1,
    skip: bi(
      'Скажите одной фразой, что зомби занимают номера процессов и контейнер может упереться в предел числа процессов, о котором будет урок о контрольных группах.',
      'Say in one sentence that zombies take up PIDs and the container can hit the process limit, which the cgroups lesson covers.',
    ),
  },
  'try-zombie': {
    minutes: 3,
    note: bi(
      'Зомби виден в выводе `ps` буквой Z в столбце STAT. Покажите, что его родитель — `sleep 1000`, процесс номер 1 своего пространства имён, который не умеет вызывать wait.',
      'The zombie shows up in the `ps` output as Z in the STAT column. Point out that its parent is `sleep 1000`, PID 1 of its own namespace, which cannot call wait.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 3,
    note: bi(
      'Покажите три варианта первого процесса подряд: приложение без обработчика (десять секунд и код 137), `sh -c` с составной командой (тоже десять секунд) и tini (доли секунды и код 143). Переключатель «Сироты» покажите, если осталось время.',
      'Show three variants of the first process in a row: the application without a handler (ten seconds and code 137), `sh -c` with a compound command (ten seconds too) and tini (a fraction of a second and code 143). Show the “Orphans” switch if time allows.',
    ),
    skip: bi(
      'Модель повторяет задания урока, поэтому назовите три варианта первого процесса и их коды выхода словами.',
      'The model repeats the lesson’s tasks. If short of time, name the three variants of the first process and their exit codes in words.',
    ),
  },
  summary: { minutes: 1 },
  'pid-ns-end': { minutes: 1 },
  'd-pid1-intro': { minutes: 1 },
  'd-pid1': { minutes: 3 },
};
