// Presenter layer of lesson deep.boundaries (session 5, with deep.runtime):
// minutes per portion, what the presenter does, expected answers, what to
// skip when short of time.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const BOUNDARIES_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 3,
    note: bi(
      'Запустите машину урока в начале занятия, пока рассказываете вступление: первое задание идёт после нескольких порций теории, и к нему машина успеет загрузиться. Если спросят подробности, Dirty Pipe — это CVE-2022-0847, её исправили в ядрах 5.16.11, 5.15.25 и 5.10.102.',
      'Start the lesson machine at the beginning of the session while you tell the opening story: the first task comes after several portions of theory, and the machine will have booted by then. If asked for details, Dirty Pipe is CVE-2022-0847, fixed in kernels 5.16.11, 5.15.25 and 5.10.102.',
    ),
  },
  shared: {
    minutes: 4,
    note: bi(
      'Не пугайте зал: мысль порции в том, что контейнер не граница безопасности сам по себе. Спросите, кто запускает на одном узле код разных заказчиков.',
      'Do not frighten the room: the point of the portion is that a container is not a security boundary by itself. Ask who runs code of different customers on one node.',
    ),
  },
  'd-shared-kernel-intro': { minutes: 1 },
  'd-shared-kernel': {
    minutes: 3,
    note: bi(
      'Пройдитесь по клеткам внутри ядра слева направо и для каждой спросите зал, что случится, если в ней найдут ошибку. Кнопку сравнения оставьте до следующей порции о gVisor и Kata.',
      'Go through the cells inside the kernel from left to right and for each one ask the room what happens if a bug is found in it. Keep the comparison button for the next portion, about gVisor and Kata.',
    ),
  },
  sandboxes: {
    minutes: 2,
    skip: bi(
      'Скажите одной фразой, что для чужого кода есть среды со своим ядром, gVisor и Kata Containers, и что под выбирает их настройкой `runtimeClassName`.',
      'Say in one sentence that for untrusted code there are runtimes with their own kernel, gVisor and Kata Containers, and that a pod picks one with `runtimeClassName`.',
    ),
  },
  'quiz-shared': {
    minutes: 2,
    answer: bi(
      'Общими остаются ядро с его уязвимостями, часы с текущей датой и временем и сведения о памяти в `/proc/meminfo`. Список процессов отделяет пространство имён PID, имя машины — пространство имён UTS.',
      'The kernel with its vulnerabilities, the wall clock and the memory information in `/proc/meminfo` stay shared. The PID namespace separates the list of processes, and the UTS namespace separates the hostname.',
    ),
  },
  userns: {
    minutes: 4,
    note: bi(
      'Пространство имён USER меняет смысл root, и это стоит сказать прямо: root внутри может оказаться обычным пользователем снаружи.',
      'The USER namespace changes what root means, and it is worth saying plainly: root inside can be an ordinary user outside.',
    ),
  },
  'd-userns-intro': { minutes: 1 },
  'd-userns': {
    minutes: 3,
    note: bi(
      'Сначала покажите обычный случай `hostUsers: false` с диапазоном из 65 536 номеров, потом нажмите кнопку `unshare --map-root-user`: в задании ученики получат этот случай, где отображён один номер.',
      'First show the usual `hostUsers: false` case with a range of 65,536 IDs, then press the `unshare --map-root-user` button: in the task the learners get exactly this case, where a single ID is mapped.',
    ),
  },
  'try-userns': {
    minutes: 8,
    answer: bi(
      'Внутри команда `id` показывает `uid=0(root)`, а `/proc/self/uid_map` — строку `0 1000 1`: номер 0 внутри отображён на номер 1000 пользователя `eve` снаружи. Запись в `/etc/hostname` хоста заканчивается ошибкой Permission denied, потому что снаружи процесс остаётся пользователем `eve`.',
      'Inside, `id` shows `uid=0(root)`, and `/proc/self/uid_map` shows the line `0 1000 1`: ID 0 inside is mapped to ID 1000 of the user `eve` outside. Writing into the host’s `/etc/hostname` fails with Permission denied, because outside the process is still the user `eve`.',
    ),
    note: bi(
      'Ученики часто запускают `unshare` от root, не переключившись на `eve`. Тогда запись в `/etc/hostname` проходит, и задание не засчитывается; попросите сначала выполнить `su eve`.',
      'Learners often run `unshare` as root without switching to `eve`. Then the write into `/etc/hostname` succeeds and the task is not counted; ask them to run `su eve` first.',
    ),
  },
  'quiz-hostusers': {
    minutes: 2,
    answer: bi(
      'Права непривилегированного пользователя, на которого отображён root контейнера, например номера 100000.',
      'The rights of the unprivileged user the container’s root is mapped to, for example ID 100000.',
    ),
  },
  'try-host-info': {
    minutes: 4,
    answer: bi(
      'Не отличаются: модель процессора в `/proc/cpuinfo` и строка `MemTotal` в `/proc/meminfo` изнутри те же, что на хосте. Пространства имён эти файлы не меняют.',
      'They do not differ: the CPU model in `/proc/cpuinfo` and the `MemTotal` line in `/proc/meminfo` are the same inside as on the host. Namespaces do not change these files.',
    ),
  },
  summary: { minutes: 1 },
};
