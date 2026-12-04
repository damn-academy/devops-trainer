// Practice lesson of module 2: «Выкладка без потерянных строк» (module-02/text-2.ru.md,
// «Практика модуля и лабораторные»). The condition states the result, not the
// steps; the check reads the node.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { tag } from '../lab';
import { lab, practiceLesson } from '../practice';
import { API_SETUP, ctrSpec, kubeLab, nodeMachine, podNamed, podsProbe, type DeepGoal } from './node';
import { M, src } from './sources';

const shippedProbe = { id: 'shipped', on: 'node', cmd: 'tail -n 1 /var/log/shipped.log 2>/dev/null | sed "s/^/@last /"; cat /root/.logger-spec.json 2>/dev/null | tr -d "\\n" | sed "s/^/@spec /"; echo; cat /var/log/lab-logger-stop 2>/dev/null | sed "s/^/@stop /"; cat /var/log/lab-logger-codes 2>/dev/null | sed "s/^/@codes /"; echo; true' };

/** The logger pod's spec as last seen in the API (kept by the lab-logger watcher, since the pod is deleted in the end). */
const loggerSpec = (f: Facts): any => {
  const live = podNamed(f, 'logger');
  if (live) return live;
  try {
    return JSON.parse(tag(f, 'shipped', 'spec') || 'null');
  } catch {
    return null;
  }
};
/** The exit codes of the logger's containers after its last stop, as the watcher saw them in crictl: `app=0 shipper=0`. */
const codesOf = (f: Facts): string => tag(f, 'shipped', 'codes').trim();
/** Whether the kubelet had to end a container with KILL (code 137) because the grace period ran out. */
const killed = (f: Facts): boolean => /=137\b/.test(codesOf(f));
const sleepOf = (cmd: string[]): number => Number(/sleep\s+(\d+)/.exec(cmd.join(' '))?.[1] ?? 0);

export const HW_SHUTDOWN_TASKS: DeepGoal[] = [
  {
    id: 'spec',
    prompt: bi(
      'Измените описание пода из `/root/logger.yaml` так, чтобы при удалении отправитель `shipper` останавливался только после приложения, приложение получало TERM не раньше чем через три секунды после начала остановки, а весь под останавливался меньше чем за пятнадцать секунд. Запустите под.',
      'Change the pod spec in `/root/logger.yaml` so that on deletion the `shipper` stops only after the application, the application gets TERM no earlier than three seconds after the stop begins, and the whole pod stops in under fifteen seconds. Start the pod.',
    ),
    reads: ['pods', 'shipped'],
    check: {
      when: (f) => {
        const p = loggerSpec(f);
        const sc = (p?.spec?.initContainers ?? []).find((c: any) => c.name === 'shipper');
        const hook = sleepOf(ctrSpec(p, 'app')?.lifecycle?.preStop?.exec?.command ?? []);
        const grace = Number(p?.spec?.terminationGracePeriodSeconds ?? 30);
        return sc?.restartPolicy === 'Always' && hook >= 3 && grace <= 15 && grace > hook;
      },
      fail: [
        { if: (f) => !loggerSpec(f), say: bi('Пода `logger` пока нет: `kubectl apply -f /root/logger.yaml`.', 'There is no pod `logger` yet: `kubectl apply -f /root/logger.yaml`.') },
        { if: (f) => (loggerSpec(f)?.spec?.initContainers ?? []).every((c: any) => c.name !== 'shipper' || c.restartPolicy !== 'Always'), say: bi('Отправитель всё ещё обычный контейнер, и останавливается вместе с приложением.', 'The shipper is still an ordinary container and stops together with the application.') },
        { if: () => true, say: bi('Порядок спутника верный. Проверьте хук preStop у `app` (пауза не меньше трёх секунд) и срок остановки (не больше пятнадцати секунд и больше паузы).', 'The sidecar order is right. Check the preStop hook of `app` (a pause of at least three seconds) and the grace period (at most fifteen seconds and longer than the pause).') },
      ],
    },
    hints: { H1: bi('Порядок остановки встроенных спутников описан в уроке 4.', 'The stop order of native sidecars is in lesson 4.') },
  },
  {
    id: 'bye',
    prompt: bi('Удалите под и убедитесь, что последняя строка приложения, `bye`, оказалась в `/var/log/shipped.log`.', 'Delete the pod and make sure the application’s last line, `bye`, has reached `/var/log/shipped.log`.'),
    reads: ['pods', 'shipped'],
    after: true,
    check: {
      // The stop must end within the grace period by the kubelet's own clock: no container was ended by KILL.
      // Wall seconds on the emulated CPU run long, so they are not the measure.
      when: (f) => !podNamed(f, 'logger') && tag(f, 'shipped', 'last') === 'bye' && codesOf(f) !== '' && !killed(f),
      fail: [
        { if: (f) => !!podNamed(f, 'logger'), say: bi('Под `logger` ещё не удалён.', 'The pod `logger` is not deleted yet.') },
        { if: (f) => tag(f, 'shipped', 'last') !== 'bye', say: bi('Последняя строка в `/var/log/shipped.log` — не `bye`: отправитель остановился раньше приложения.', 'The last line of `/var/log/shipped.log` is not `bye`: the shipper stopped before the application.') },
        { if: (f) => killed(f), say: bi('Строка дошла, но срока остановки не хватило: kubelet завершил контейнер сигналом KILL, код 137. Проверьте, что отправитель обрабатывает TERM.', 'The line arrived, but the grace period was not enough: the kubelet ended a container with KILL, code 137. Check that the shipper handles TERM.') },
        { if: () => true, say: bi('Строка дошла, но наблюдатель на узле не увидел остановку пода. Создайте под заново командой `kubectl apply -f /root/logger.yaml` и удалите его ещё раз.', 'The line arrived, but the watcher on the node did not see the pod stop. Create the pod again with `kubectl apply -f /root/logger.yaml` and delete it once more.') },
      ],
    },
    hints: { H2: bi('Приложение в этом поде печатает `bye`, когда получает TERM; перед этим ему нужно три секунды, чтобы закончить работу.', 'The application in this pod prints `bye` when it gets TERM; before that it needs three seconds to finish its work.') },
  },
];

export const HW_SHUTDOWN_LAB = kubeLab({
  id: 'm02.lab-shutdown',
  machines: [nodeMachine(bi('узел node-1 с control planeм и файлом /root/logger.yaml', 'node node-1 with the control plane and /root/logger.yaml'), [...API_SETUP, 'lab-pods logger >/dev/null 2>&1; true'])],
  probes: [podsProbe, shippedProbe],
  tasks: HW_SHUTDOWN_TASKS,
});

export const hwShutdown = practiceLesson({
  id: 'deep.m02.lab-shutdown',
  title: bi('Лабораторная: выкладка без потерянных строк', 'Lab: a rollout without lost lines'),
  summary: bi(
    'Под `logger` из файла `/root/logger.yaml` пишет журнал приложения в общий том, а отправитель `shipper` пересылает каждую строку в файл `/var/log/shipped.log` на узле. Когда под удаляют, последняя строка приложения не доходит до файла, потому что отправитель останавливается одновременно с приложением. Исправьте описание пода.',
    'The pod `logger` from `/root/logger.yaml` writes the application’s log to a shared volume, and the `shipper` forwards every line to `/var/log/shipped.log` on the node. When the pod is deleted, the application’s last line never reaches the file, because the shipper stops at the same time as the application. Fix the pod spec.',
  ),
  intro: bi(
    'Под `logger` из файла `/root/logger.yaml` пишет журнал приложения в общий том, а отправитель `shipper` пересылает каждую строку в файл `/var/log/shipped.log` на узле. Когда под удаляют, последняя строка приложения не доходит до файла, потому что отправитель останавливается одновременно с приложением. Исправьте описание пода: само описание пода после создания почти не меняется, поэтому исправленный под удаляют и создают заново. Узел работает в эмуляторе браузера, поэтому команда `crictl` идёт здесь секунду-три, а `kubectl` — от двух до пятнадцати секунд; это не поломка.',
    'The pod `logger` from `/root/logger.yaml` writes the application’s log to a shared volume, and the `shipper` forwards every line to `/var/log/shipped.log` on the node. When the pod is deleted, the application’s last line never reaches the file, because the shipper stops at the same time as the application. Fix the pod spec: a pod’s spec hardly changes after creation, so the corrected pod is deleted and created again. The node runs in the browser’s emulator, so a `crictl` command takes one to three seconds here and `kubectl` two to fifteen; this is not a fault.',
  ),
  minutes: 45,
  theory: { slug: 'pod-order', title: bi('Порядок запуска и остановки пода', 'The start and stop order of a pod') },
  sources: src([M.sidecar, M.hooks, M.k8sTermination], [M.ruLifecycle]),
  sections: [lab('lab', HW_SHUTDOWN_LAB)],
});
