// Homework labs of module 2 (module-02/text-2.ru.md, «Домашние лабораторные»).
// Each states the result, not the steps, and its check reads the machine.

import { bi } from '../../../../core/i18n';
import type { Facts } from '../../../../core/types';
import { out, tag, tags } from '../../../training/lab';
import { API_SETUP, containers, criProbe, ctrSpec, kubeLab, MANIFESTS, nodeMachine, podNamed, podsProbe, phase, readySandbox, ready, restarts, type DeepGoal, type DeepLabProps } from './lab';

// ── ДЗ 1. Статический под с журналом и проверками ─────────────────────────

const shopProbe = {
  id: 'shop',
  on: 'node',
  cmd: [
    `f=$(grep -l 'name: *shop' ${MANIFESTS}/*.y*ml 2>/dev/null | head -1)`,
    '[ -n "$f" ] && echo "@file $f"',
    // The kubelet's own view of its pods (the lab kubelet allows anonymous reads on 10250).
    'curl -sk https://127.0.0.1:10250/pods 2>/dev/null | tr -d "\\n" | sed "s/^/@spec /"; echo',
    'c=$(crictl ps --name tail --state running -q 2>/dev/null | head -1)',
    '[ -n "$c" ] && crictl logs "$c" 2>&1 | tail -200 | sed "s/^/@tail /"',
    'true',
  ].join('\n'),
};

const shopSpec = (f: Facts): any => {
  try {
    const list = JSON.parse(tag(f, 'shop', 'spec') || 'null');
    return (list?.items ?? []).find((p: any) => p?.metadata?.name === 'shop-node-1') ?? null;
  } catch {
    return null;
  }
};

export const HW_STATIC_TASKS: DeepGoal[] = [
  {
    id: 'shop',
    prompt: bi(
      `Без управляющего слоя, только через каталог \`${MANIFESTS}\`, запустите статический под \`shop\` из двух контейнеров на образе \`busybox:1.37\`. Контейнер \`app\` раз в две секунды дописывает строку с текущим временем в файл \`/data/app.log\` и при запуске создаёт файл \`/tmp/alive\`, а контейнер \`tail\` выводит этот же файл командой \`tail -F\`. Файл должен лежать в общем томе, который переживает перезапуск контейнеров, а у контейнера \`app\` должна быть проверка жизнеспособности, которая раз в пять секунд проверяет \`/tmp/alive\`.`,
      `Without the control plane, only through \`${MANIFESTS}\`, run the static pod \`shop\` of two containers from \`busybox:1.37\`. The \`app\` container appends a line with the current time to \`/data/app.log\` every two seconds and creates \`/tmp/alive\` at start, and the \`tail\` container prints the same file with \`tail -F\`. The file must live in a shared volume that survives container restarts, and the \`app\` container must have a liveness probe that checks \`/tmp/alive\` every five seconds.`,
    ),
    reads: ['cri', 'shop'],
    check: {
      when: (f) => {
        const s = shopSpec(f)?.spec;
        const app = (s?.containers ?? []).find((c: any) => c.name === 'app');
        const vol = (s?.volumes ?? []).find((v: any) => 'emptyDir' in v);
        const shared = !!vol && ['app', 'tail'].every((n) => ((s?.containers ?? []).find((c: any) => c.name === n)?.volumeMounts ?? []).some((m: any) => m.name === vol.name));
        const probe = app?.livenessProbe;
        return !!readySandbox(f, 'shop-node-1') && shared && (probe?.exec?.command ?? []).join(' ').includes('/tmp/alive') && probe?.periodSeconds === 5;
      },
      fail: [
        { if: (f) => !tag(f, 'shop', 'file'), say: bi('В каталоге манифестов нет файла с подом `shop`.', 'There is no file with the pod `shop` in the manifest directory.') },
        { if: (f) => !readySandbox(f, 'shop-node-1'), say: bi('Файл есть, но kubelet не запустил под. Причину он пишет в `/var/log/kubelet.log`.', 'The file is there, but the kubelet has not started the pod. It writes the reason to `/var/log/kubelet.log`.') },
        { if: () => true, say: bi('Под работает, но в описании не хватает общего тома emptyDir в обоих контейнерах или проверки жизнеспособности по `/tmp/alive` с `periodSeconds: 5`.', 'The pod runs, but the spec lacks an emptyDir volume shared by both containers or a liveness probe on `/tmp/alive` with `periodSeconds: 5`.') },
      ],
    },
    hints: {
      H1: bi('Возьмите манифест из урока 1 и добавьте к нему том и второй контейнер.', 'Take the manifest from lesson 1 and add a volume and a second container to it.'),
      H2: bi('Пример тома и проверки есть в уроках 2 и 3.', 'Examples of the volume and the probe are in lessons 2 and 3.'),
    },
  },
  {
    id: 'restart',
    prompt: bi(
      'Удалите файл `/tmp/alive` внутри контейнера `app` и убедитесь, что kubelet перезапустил контейнер в той же песочнице, а строки, записанные до перезапуска, остались в журнале контейнера `tail`.',
      'Remove `/tmp/alive` inside the `app` container and make sure the kubelet restarted the container in the same sandbox, while the lines written before the restart stayed in the `tail` container’s log.',
    ),
    reads: ['cri', 'shop'],
    after: true,
    check: {
      when: (f) => {
        const sb = readySandbox(f, 'shop-node-1');
        const app = sb && containers(f).find((c) => c.podId === sb.id && c.name === 'app' && c.state === 'CONTAINER_RUNNING');
        return !!app && app.attempt >= 1 && tags(f, 'shop', 'tail').filter((l) => /\d\d:\d\d:\d\d/.test(l)).length >= 10;
      },
      fail: [{ if: () => true, say: bi('Kubelet ещё не перезапускал `app`. Команда `crictl exec <контейнер> rm /tmp/alive`, а перезапуск видно в колонке ATTEMPT вывода `crictl ps -a` через пятнадцать секунд.', 'The kubelet has not restarted `app` yet. The command is `crictl exec <container> rm /tmp/alive`, and the restart shows in the ATTEMPT column of `crictl ps -a` fifteen seconds later.') }],
    },
    hints: { H2: bi('`kubectl` здесь нет: войти в контейнер можно командой `crictl exec`.', 'There is no `kubectl` here: `crictl exec` gets you into a container.') },
  },
];

export const HW_STATIC_LAB = kubeLab({
  id: 'm02-hw-static',
  machines: [nodeMachine(bi('узел node-1: kubelet без управляющего слоя', 'node node-1: the kubelet without a control plane'))],
  probes: [criProbe, shopProbe],
  tasks: HW_STATIC_TASKS,
});

// ── ДЗ 2. Почему под не работает ──────────────────────────────────────────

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
    check: { when: (f) => phase(podNamed(f, 'worker')) === 'Running' && ready(podNamed(f, 'worker'), 'worker'), fail: [{ if: () => true, say: bi('Под `worker` пока не работает.', 'The pod `worker` is not running yet.') }] },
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
  id: 'm02-hw-broken',
  machines: [nodeMachine(bi('узел node-1 с четырьмя неисправными подами', 'node node-1 with four broken pods'), [...API_SETUP, 'lab-break pods >/dev/null 2>&1; true'])],
  probes: [podsProbe, notesProbe],
  tasks: HW_BROKEN_TASKS,
});

// ── ДЗ 3. Выкладка без потерянных строк ───────────────────────────────────

const shippedProbe = { id: 'shipped', on: 'node', cmd: 'tail -n 1 /var/log/shipped.log 2>/dev/null | sed "s/^/@last /"; cat /root/.logger-spec.json 2>/dev/null | tr -d "\\n" | sed "s/^/@spec /"; echo; cat /var/log/lab-logger-stop 2>/dev/null | sed "s/^/@stop /"; true' };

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
      when: (f) => !podNamed(f, 'logger') && tag(f, 'shipped', 'last') === 'bye' && Number(tag(f, 'shipped', 'stop') || 99) < 15,
      fail: [
        { if: (f) => !!podNamed(f, 'logger'), say: bi('Под `logger` ещё не удалён.', 'The pod `logger` is not deleted yet.') },
        { if: (f) => tag(f, 'shipped', 'last') !== 'bye', say: bi('Последняя строка в `/var/log/shipped.log` — не `bye`: отправитель остановился раньше приложения.', 'The last line of `/var/log/shipped.log` is not `bye`: the shipper stopped before the application.') },
        { if: () => true, say: bi('Строка дошла, но остановка заняла пятнадцать секунд или больше.', 'The line arrived, but the stop took fifteen seconds or more.') },
      ],
    },
    hints: { H2: bi('Приложение в этом поде печатает `bye`, когда получает TERM; перед этим ему нужно три секунды, чтобы закончить работу.', 'The application in this pod prints `bye` when it gets TERM; before that it needs three seconds to finish its work.') },
  },
];

export const HW_SHUTDOWN_LAB = kubeLab({
  id: 'm02-hw-shutdown',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем и файлом /root/logger.yaml', 'node node-1 with the control plane and /root/logger.yaml'), [...API_SETUP, 'lab-pods logger >/dev/null 2>&1; true'])],
  probes: [podsProbe, shippedProbe],
  tasks: HW_SHUTDOWN_TASKS,
});

// ── ДЗ 4. Отладка без оболочки ────────────────────────────────────────────

export const VAULT_UPSTREAM = 'http://10.20.0.13:8201';
export const VAULT_FILE = '/var/run/agent.lock';

const debugNotesProbe = { id: 'debugtxt', on: 'node', cmd: 'cat /root/debug.txt 2>/dev/null; true' };

export const HW_NOSHELL_TASKS: DeepGoal[] = [
  {
    id: 'answer',
    prompt: bi(
      `Под \`vault-agent\` работает из образа, в котором нет ничего, кроме одного исполняемого файла. Не перезапуская под и не меняя его описание, узнайте значение переменной \`UPSTREAM\` в процессе приложения и какой файл приложение держит открытым в каталоге \`/var/run\`. Запишите оба ответа в \`/root/debug.txt\`.`,
      `The pod \`vault-agent\` runs from an image with nothing but one executable. Without restarting the pod or changing its spec, find the value of the \`UPSTREAM\` variable in the application’s process and which file the application holds open under \`/var/run\`. Write both answers into \`/root/debug.txt\`.`,
    ),
    reads: ['pods', 'debugtxt'],
    check: {
      when: (f) => {
        const p = podNamed(f, 'vault-agent');
        const txt = out(f, 'debugtxt');
        return (p?.spec?.ephemeralContainers ?? []).length > 0 && restarts(p, 'agent') === 0 && txt.includes(VAULT_UPSTREAM) && txt.includes(VAULT_FILE);
      },
      fail: [
        { if: (f) => restarts(podNamed(f, 'vault-agent'), 'agent') > 0, say: bi('Приложение перезапускалось, а по условию его трогать нельзя. Пересоздайте под командой `lab-pods vault-agent` и начните заново.', 'The application restarted, and the task says not to touch it. Recreate the pod with `lab-pods vault-agent` and start over.') },
        { if: (f) => (podNamed(f, 'vault-agent')?.spec?.ephemeralContainers ?? []).length === 0, say: bi('В поде пока нет отладочного контейнера.', 'The pod has no debugging container yet.') },
        { if: () => true, say: bi('В `/root/debug.txt` нет верного значения переменной или пути к файлу.', '`/root/debug.txt` does not hold the right variable value or file path.') },
      ],
    },
    hints: {
      H1: bi('Нужен отладочный контейнер, который видит процессы приложения.', 'You need a debugging container that sees the application’s processes.'),
      H2: bi('Переменные процесса лежат в `/proc/<номер>/environ`, открытые файлы — в `/proc/<номер>/fd`.', 'A process’s variables are in `/proc/<number>/environ`, its open files in `/proc/<number>/fd`.'),
    },
  },
];

export const HW_NOSHELL_LAB = kubeLab({
  id: 'm02-hw-noshell',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем и подом vault-agent', 'node node-1 with the control plane and the pod vault-agent'), [...API_SETUP, 'lab-pods vault-agent >/dev/null 2>&1; true'])],
  probes: [podsProbe, debugNotesProbe],
  tasks: HW_NOSHELL_TASKS,
});

export const M02_HOMEWORK: [string, DeepLabProps][] = [
  ['static', HW_STATIC_LAB],
  ['broken', HW_BROKEN_LAB],
  ['shutdown', HW_SHUTDOWN_LAB],
  ['noshell', HW_NOSHELL_LAB],
];
