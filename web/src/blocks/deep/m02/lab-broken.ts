// Practice lesson of module 2: «Почему под не работает» (module-02/text-2.ru.md,
// «Практика модуля и лабораторные»). The condition states the result, not the
// steps; the check reads the node.

import { bi } from '../../../core/i18n';
import { out } from '../lab';
import { lab, practiceLesson } from '../practice';
import { API_SETUP, kubeLab, nodeMachine, podNamed, podsProbe, phase, ready, restarts, type DeepGoal } from './node';
import { M, src } from './sources';

const notesProbe = { id: 'notes', on: 'node', cmd: 'grep -c . /root/pods.txt 2>/dev/null; true' };

export const HW_BROKEN_TASKS: DeepGoal[] = [
  {
    id: 'api',
    prompt: bi('Под `api` должен работать.', 'The pod `api` must be running.'),
    reads: ['pods'],
    check: { when: (f) => phase(podNamed(f, 'api')) === 'Running' && ready(podNamed(f, 'api'), 'api'), fail: [{ if: () => true, say: bi('Под `api` пока не работает. Начните с колонки STATUS.', 'The pod `api` is not running yet. Start with the STATUS column.') }] },
    hints: { H1: bi('Начните с колонки STATUS, потом раздел Events в `kubectl describe pod`.', 'Start with the STATUS column, then the Events section of `kubectl describe pod`.') },
  },
  {
    id: 'worker',
    prompt: bi('Под `worker` должен работать.', 'The pod `worker` must be running.'),
    reads: ['pods'],
    check: { when: (f) => phase(podNamed(f, 'worker')) === 'Running' && ready(podNamed(f, 'worker'), 'worker'), fail: [{ if: () => true, say: bi('Под `worker` пока не работает. Что ему мешает, kubelet записал в события пода: `kubectl describe pod worker`.', 'The pod `worker` is not running yet. The kubelet wrote what stops it into the pod’s events: `kubectl describe pod worker`.') }] },
  },
  {
    id: 'report',
    prompt: bi('Под `report` должен работать без перезапусков.', 'The pod `report` must run without restarts.'),
    reads: ['pods'],
    check: {
      when: (f) => phase(podNamed(f, 'report')) === 'Running' && ready(podNamed(f, 'report'), 'report') && restarts(podNamed(f, 'report'), 'report') === 0,
      fail: [{ if: () => true, say: bi('Под `report` не работает или перезапускается. Контейнер, который падает сразу, рассказывает о причине только в журнале прошлого запуска.', 'The pod `report` is not running or keeps restarting. A container that crashes at once tells the cause only in the previous run’s log.') }],
    },
    hints: { H2: bi('Контейнер, который падает сразу, рассказывает о причине только в журнале прошлого запуска.', 'A container that crashes at once tells the cause only in the previous run’s log.') },
  },
  {
    id: 'front',
    prompt: bi('Под `front` должен быть готов принимать запросы.', 'The pod `front` must be ready to take requests.'),
    reads: ['pods'],
    check: { when: (f) => ready(podNamed(f, 'front'), 'front'), fail: [{ if: () => true, say: bi('Под `front` работает, но не готов.', 'The pod `front` runs but is not ready.') }] },
  },
  {
    id: 'notes',
    prompt: bi('В файле `/root/pods.txt` по строке на каждый под: что было не так и по какому признаку вы это нашли.', 'In `/root/pods.txt`, one line per pod: what was wrong and by which sign you found it.'),
    reads: ['notes'],
    after: true,
    check: { when: (f) => Number(out(f, 'notes').trim() || 0) >= 4, fail: [{ if: () => true, say: bi('В файле `/root/pods.txt` меньше четырёх строк.', 'The file `/root/pods.txt` has fewer than four lines.') }] },
  },
];

export const HW_BROKEN_LAB = kubeLab({
  id: 'm02.lab-broken',
  machines: [nodeMachine(bi('узел node-1 с четырьмя неисправными подами', 'node node-1 with four broken pods'), [...API_SETUP, 'lab-break pods >/dev/null 2>&1; true'])],
  probes: [podsProbe, notesProbe],
  tasks: HW_BROKEN_TASKS,
});

export const hwBroken = practiceLesson({
  id: 'deep.m02.lab-broken',
  title: bi('Лабораторная: почему под не работает', 'Lab: why the pod does not work'),
  summary: bi(
    'Команда `lab-break pods` уже создала в API четыре пода: `api`, `worker`, `report` и `front`, и ни один не работает как нужно. Для каждого найдите причину по тому, что записал kubelet, исправьте её и запишите в файл `/root/pods.txt` по строке на под: что было не так и по какому признаку вы это нашли.',
    'The command `lab-break pods` has already created four pods in the API: `api`, `worker`, `report` and `front`, and none of them works as it should. For each, find the cause from what the kubelet recorded, fix it, and write one line per pod into `/root/pods.txt`: what was wrong and by which sign you found it.',
  ),
  intro: bi(
    'Команда `lab-break pods` уже создала в API четыре пода: `api`, `worker`, `report` и `front`, и ни один не работает как нужно. Для каждого найдите причину по тому, что записал kubelet, исправьте её и запишите в файл `/root/pods.txt` по строке на под: что было не так и по какому признаку вы это нашли. На узле нет доступа в интернет: все образы уже лежат на нём, и `crictl images` их покажет. Узел работает в эмуляторе браузера, поэтому команда `crictl` идёт здесь секунду-три, а `kubectl` — от двух до пятнадцати секунд; это не поломка.',
    'The command `lab-break pods` has already created four pods in the API: `api`, `worker`, `report` and `front`, and none of them works as it should. For each, find the cause from what the kubelet recorded, fix it, and write one line per pod into `/root/pods.txt`: what was wrong and by which sign you found it. The node has no internet access: all images are already on it, and `crictl images` shows them. The node runs in the browser’s emulator, so a `crictl` command takes one to three seconds here and `kubectl` two to fifteen; this is not a fault.',
  ),
  minutes: 50,
  theory: { slug: 'pod-debug', title: bi('Отладка пода: события, журналы и ephemeral-контейнер', 'Debugging a pod: events, logs and an ephemeral container') },
  sources: src([M.lifecycle, M.debugPod, M.configMap, M.probes], [M.ruLifecycle, M.ruConfigMap, M.ruProbes]),
  sections: [lab('lab', HW_BROKEN_LAB)],
});
