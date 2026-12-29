// The last lesson of module 1: the module quiz (design/10 §4.1: 4–6 items,
// 5–10 minutes, at least two types, an application item) and the way to the
// module exam deep.exam.m01. The items mix the lessons, so that the quiz asks
// how the mechanisms fit together rather than repeating one lesson's quiz.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { S, src } from '../sources';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m01-frames',
    kind: 'match',
    prompt: bi('Сопоставьте механизм ядра с вопросом о процессе, на который он отвечает', 'Match each kernel mechanism with the question about a process that it answers'),
    pairs: [
      { id: 'ns', left: bi('пространства имён', 'namespaces'), right: bi('что процесс видит', 'what the process sees') },
      { id: 'cg', left: bi('контрольная группа', 'a cgroup'), right: bi('сколько ресурсов он берёт', 'how much it takes') },
      { id: 'root', left: bi('корень из слоёв образа', 'a root from image layers'), right: bi('какие файлы ему видны', 'which files it gets') },
      { id: 'caps', left: bi('урезанные права root', 'trimmed root privileges'), right: bi('что ему можно делать', 'what it may do') },
    ],
    concepts: ['deep.namespace', 'deep.cgroup', 'deep.overlayfs', 'deep.capability'],
  },
  {
    id: 'deep.q.m01-nsenter',
    kind: 'fill-command',
    prompt: bi(
      'Процесс контейнера виден на хосте под номером 4242. Одной командой с хоста покажите адреса его сетевых интерфейсов, не входя в остальные его пространства имён.',
      'A container’s process is seen on the host as number 4242. With one command on the host, show the addresses of its network interfaces without entering its other namespaces.',
    ),
    answers: [
      'nsenter -t 4242 -n ip addr',
      'nsenter -t 4242 -n ip a',
      'nsenter -t 4242 -n ip address',
      'nsenter --target 4242 --net ip addr',
      'nsenter --target 4242 --net ip a',
      'nsenter --target 4242 --net ip address',
      'nsenter -n -t 4242 ip addr',
      'nsenter -n -t 4242 ip a',
      'nsenter -t 4242 -n ip addr show',
      'nsenter -t 4242 -n ip -br a',
      'nsenter -t 4242 -n ip -br addr',
    ],
    misconceptions: [
      { match: '^nsenter .*(-a|--all)\\b', why: bi('Флаг `-a` входит во все пространства имён процесса, а нужно только сетевое.', 'The `-a` flag enters every namespace of the process, while only the network one is needed.') },
      // «nsenter -t 4242 -n» alone was sent as a correct answer that was not accepted (report of 29.12.2026).
      { match: '^\\s*nsenter((\\s+(-t|--target)[\\s=]*4242)|(\\s+(-n|--net)))+\\s*$', why: bi('Без команды в конце `nsenter` запускает в сетевом пространстве контейнера оболочку и ничего не показывает: адреса пришлось бы смотреть второй командой уже в ней. Чтобы сделать это одной командой, допишите после флагов саму команду, которая покажет адреса интерфейсов.', 'Without a command at the end, `nsenter` starts a shell in the container’s network namespace and shows nothing: the addresses would take a second command inside it. To do it with one command, add after the flags the command that shows the interface addresses.') },
      { match: '^ip netns exec', why: bi('`ip netns exec` работает с именованными пространствами из `/run/netns`, а у этого контейнера пространство безымянное: до него добираются по номеру процесса.', '`ip netns exec` works with named namespaces from `/run/netns`, while this container’s namespace has no name: you reach it by the process number.') },
    ],
    explain: bi(
      '`nsenter -t 4242 -n` открывает файл `/proc/4242/ns/net` и переводит в это пространство имён только запускаемую команду. Программа `ip` при этом берётся из файлов хоста, потому что пространство монтирования осталось хостовым.',
      '`nsenter -t 4242 -n` opens `/proc/4242/ns/net` and moves only the command it starts into that namespace. The `ip` program comes from the host’s files, because the mount namespace stays the host’s.',
    ),
    concepts: ['deep.namespace', 'deep.nspid'],
  },
  {
    id: 'deep.q.m01-attach',
    kind: 'bugfind',
    prompt: bi(
      'Скрипт запускает контейнер с лимитом памяти 64 мебибайта, но контейнер работает без лимита. В какой строке ошибка?',
      'The script starts a container with a 64 MiB memory limit, but the container runs without a limit. Which line has the bug?',
    ),
    code: 'mkdir /sys/fs/cgroup/box\necho 64M > /sys/fs/cgroup/box/memory.max\nunshare --pid --fork --mount --uts --net sh /c/box/init.sh &\necho $$ > /sys/fs/cgroup/box/cgroup.procs',
    lang: 'sh',
    bug: [4],
    why: {
      1: bi('Новая группа создаётся обычным `mkdir` в файловой системе cgroup, и строка верна.', 'A new group is created with a plain `mkdir` in the cgroup filesystem, and the line is right.'),
      2: bi('Лимит записывается в файл `memory.max` группы, и ядро понимает суффикс `M`.', 'The limit goes into the group’s `memory.max`, and the kernel understands the `M` suffix.'),
      3: bi('Контейнер запускается в фоне в новых пространствах имён, и строка верна.', 'The container starts in the background in new namespaces, and the line is right.'),
      4: bi('`$$` — номер самого скрипта, а не контейнера. Дочерний процесс, запущенный строкой выше, остался в прежней группе, потому что процесс попадает в группу родителя только в момент создания. Нужен номер процесса контейнера, например `$!`.', '`$$` is the number of the script itself, not of the container. The child started by the line above stayed in its old group, because a process gets its parent’s group only at the moment it is created. The container’s process number is needed, for example `$!`.'),
    },
    concepts: ['deep.cgroup'],
  },
  mcq(
    'deep.q.m01-oom',
    bi(
      'Контейнер завершён со статусом OOMKilled, хотя на машине свободно 10 гибибайт памяти. Почему так вышло?',
      'A container ended with the status OOMKilled, although the machine has 10 GiB of free memory. Why did that happen?',
    ),
    options(
      [bi('Процессы контейнера упёрлись в `memory.max` своей контрольной группы.', 'The container’s processes hit the `memory.max` of their cgroup.'), bi('OOM killer срабатывает и внутри группы, когда она доходит до своего лимита, сколько бы памяти ни оставалось на машине.', 'The OOM killer also acts inside a group when it reaches its limit, however much memory the machine has left.')],
      [bi('У контейнера своё ядро, которое не видит память хоста.', 'The container has its own kernel, which does not see the host’s memory.'), bi('Ядро у контейнера и хоста одно, второй операционной системы в контейнере нет.', 'The container and the host share one kernel; there is no second operating system in the container.')],
      [bi('Хосту не хватило памяти, и он завершил самый большой процесс.', 'The host ran out of memory and ended the largest process.'), bi('Памяти на хосте было в избытке, поэтому общий OOM killer не срабатывал.', 'The host had plenty of memory, so the machine-wide OOM killer did not act.')],
    ),
    ['deep.cgroup'],
  ),
  mcq(
    'deep.q.m01-stop',
    bi(
      'Контейнер, в котором первым процессом запущен скрипт оболочки, останавливается командой `docker stop` десять секунд вместо долей секунды. Почему?',
      'A container whose first process is a shell script takes ten seconds to stop with `docker stop` instead of a fraction of a second. Why?',
    ),
    options(
      [bi('Ядро не доставляет процессу номер 1 сигнал SIGTERM, если тот не поставил на него обработчик, и Docker дожидается SIGKILL.', 'The kernel does not deliver SIGTERM to PID 1 unless it has set a handler for it, and Docker waits until SIGKILL.'), bi('Через десять секунд Docker посылает SIGKILL, который ядро доставляет всегда.', 'After ten seconds Docker sends SIGKILL, which the kernel always delivers.')],
      [bi('Docker ждёт, пока освободится память контрольной группы.', 'Docker waits for the cgroup’s memory to be freed.'), bi('Память освобождается сразу после завершения процессов, а задержка возникает раньше, на сигнале.', 'Memory is freed as soon as the processes end, while the delay comes earlier, at the signal.')],
      [bi('Оболочка сначала дописывает историю команд на диск.', 'The shell first writes its command history to disk.'), bi('Неинтерактивная оболочка историю не ведёт, а задержка совпадает со временем ожидания `docker stop`.', 'A non-interactive shell keeps no history, and the delay matches the `docker stop` timeout.')],
    ),
    ['deep.pid1', 'deep.signal'],
  ),
];

export const final: Lesson = {
  id: 'deep.m01.final',
  block: 'deep',
  title: bi('Итоги модуля 1: проверка и экзамен', 'Module 1 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю показывает, понимаете ли вы, как связаны механизмы, из которых ядро собирает контейнер, а экзамен — умеете ли вы обращаться с контейнером с хоста на настоящей машине.',
    'The module quiz checks how the mechanisms the kernel builds a container from fit together, and the exam checks that you can handle a container from the host on a real machine.',
  ),
  introduces: [],
  uses: ['deep.namespace', 'deep.cgroup', 'deep.overlayfs', 'deep.capability', 'deep.nspid', 'deep.pid1', 'deep.signal'],
  tier: 'core',
  minutes: 10,
  sources: src([S.namespaces, S.cgroupV2], [S.ruNamespacesWiki, S.ruCgroupsWiki]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Первый модуль пройден. Проверка ниже состоит из пяти заданий и занимает около десяти минут. Она спрашивает не о каком-то одном уроке, а о том, как механизмы ядра складываются в контейнер: какой механизм за что отвечает, как попасть в пространство имён процесса с хоста, почему лимит памяти не сработал и почему контейнер долго останавливается.',
        'The module is done. The quiz below has five items and takes about ten minutes. It checks not a single lesson but how the kernel’s mechanisms add up to a container: which mechanism is responsible for what, how to get into a process’s namespace from the host, why a memory limit did not work and why a container takes long to stop.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/deep.exam.m01) вы разбираетесь с контейнером, который коллега запустил на сервере своим скриптом и оставил без присмотра. В нём пять задач, и все они решаются с хоста на настоящей машине Linux в браузере: нужно найти процесс контейнера и его пространства имён, ограничить его память, не перезапуская контейнер, и вернуть ему выход в сеть. На экзамен отведено 40 минут; если вы не уложитесь, экзамен не прервётся, а время только запишется в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Подсказок нет, справка машины открыта. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом задач.',
        'In [the module exam](#/exam/deep.exam.m01) you deal with a container that a colleague started on a server with their own script and left unattended. It has five tasks, all solved from the host on a real Linux machine in the browser: find the container’s process and its namespaces, limit its memory without restarting it, and give it its way out to the network back. The exam takes 40 minutes; if you run over, it is not cut off, and the time only goes into the record. It passes with 70 points of 100 and both required tasks solved. There are no hints, the machine’s documentation is open, and a retake with another variant opens after a day.',
      ),
    },
  ],
};
