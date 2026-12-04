// Practice lesson of module 2: «Статический под с журналом и проверками» (module-02/text-2.ru.md,
// «Практика модуля и лабораторные»). The condition states the result, not the
// steps; the check reads the node.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { tag, tags } from '../lab';
import { lab, practiceLesson } from '../practice';
import { containers, criProbe, kubeLab, MANIFESTS, nodeMachine, readySandbox, type DeepGoal } from './node';
import { M, src } from './sources';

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
      `Без control plane, только через каталог \`${MANIFESTS}\`, запустите статический под \`shop\` из двух контейнеров на образе \`busybox:1.37\`. Контейнер \`app\` раз в две секунды дописывает строку с текущим временем в файл \`/data/app.log\` и при запуске создаёт файл \`/tmp/alive\`, а контейнер \`tail\` выводит этот же файл командой \`tail -F\`. Файл должен лежать в общем томе, который переживает перезапуск контейнеров, а у контейнера \`app\` должна быть проверка жизнеспособности, которая раз в пять секунд проверяет \`/tmp/alive\`.`,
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
      fail: [{ if: () => true, say: bi('Kubelet ещё не перезапускал `app`. Команда `crictl exec <контейнер> rm /tmp/alive`, а перезапуск видно в колонке ATTEMPT вывода `crictl ps -a` примерно через сорок пять секунд: пятнадцать на три неудачные проверки и полминуты срока остановки, потому что процесс номер 1 без обработчика не получает TERM.', 'The kubelet has not restarted `app` yet. The command is `crictl exec <container> rm /tmp/alive`, and the restart shows in the ATTEMPT column of `crictl ps -a` about forty-five seconds later: fifteen for three failed probes and half a minute of the grace period, because process 1 without a handler does not hear TERM.') }],
    },
    hints: { H2: bi('`kubectl` здесь нет: войти в контейнер можно командой `crictl exec`.', 'There is no `kubectl` here: `crictl exec` gets you into a container.') },
  },
];

export const HW_STATIC_LAB = kubeLab({
  id: 'm02.lab-static',
  machines: [nodeMachine(bi('узел node-1: kubelet без control plane', 'node node-1: the kubelet without a control plane'))],
  probes: [criProbe, shopProbe],
  tasks: HW_STATIC_TASKS,
});

export const hwStatic = practiceLesson({
  id: 'deep.m02.lab-static',
  title: bi('Лабораторная: статический под с журналом и проверками', 'Lab: a static pod with a log and probes'),
  summary: bi(
    'Без control plane соберите статический под из двух контейнеров: один пишет журнал в общий том, другой его выводит, а проверка жизнеспособности перезапускает первый, когда пропадает его файл. Журнал при этом не должен теряться.',
    'Without the control plane, build a static pod of two containers: one writes a log to a shared volume, the other prints it, and a liveness probe restarts the first when its file disappears. The log must not be lost on the way.',
  ),
  intro: bi(
    'Без control plane соберите статический под из двух контейнеров: один пишет журнал в общий том, другой его выводит, а проверка жизнеспособности перезапускает первый, когда пропадает его файл. Журнал при этом не должен теряться. Узел работает в эмуляторе браузера, поэтому команда `crictl` идёт здесь секунду-три, а `kubectl` — от двух до пятнадцати секунд; это не поломка.',
    'Without the control plane, build a static pod of two containers: one writes a log to a shared volume, the other prints it, and a liveness probe restarts the first when its file disappears. The log must not be lost on the way. The node runs in the browser’s emulator, so a `crictl` command takes one to three seconds here and `kubectl` two to fifteen; this is not a fault.',
  ),
  minutes: 45,
  theory: { slug: 'static-pod', title: bi('Под из файла: kubelet без control plane', 'A pod from a file: the kubelet without a control plane') },
  sources: src([M.staticPod, M.probes, M.volumes], [M.ruStaticPod, M.ruProbes]),
  sections: [lab('lab', HW_STATIC_LAB)],
});
