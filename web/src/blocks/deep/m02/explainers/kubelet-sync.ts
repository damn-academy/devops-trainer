// deep.kubelet-sync — the node through the kubelet's eyes. On the left the
// manifest directory with its files, in the middle the kubelet with the two
// columns it compares ("described" and "running"), on the right containerd
// with the sandboxes and containers it has started. Every CRI call is an
// envelope from the kubelet to containerd. A stopped sandbox stays below as
// NotReady until the kubelet's garbage collector removes it. The learner's actions (put the
// file, change it, end the process, remove the file) are appended to a hidden
// list `ops`, and `syncRun()` replays the whole history, so the tests read the
// same calls as the drawing.

import { bi, fmt, t as tr, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Scene } from '../../explainers/kit';

export type Op = 'put' | 'edit' | 'kill' | 'remove';
export type Call = 'RunPodSandbox' | 'PullImage' | 'CreateContainer' | 'StartContainer' | 'StopContainer' | 'StopPodSandbox' | 'RemovePodSandbox';

interface Box { id: string; ip: string; ctr: 'running' | 'exited' | 'none'; attempt: number }
interface S {
  file: null | { cmd: 'v1' | 'v2' };
  sandbox: Box | null;
  /** A stopped sandbox that `crictl pods` still lists as NotReady until garbage collection. */
  stale: string | null;
  call: Call | null;
  described: string;
  running: string;
}

const CMD = { v1: 'echo tick; sleep 5', v2: 'echo tock; sleep 5' } as const;
const IDS = ['7f3a91', 'c20e5d', '4b8e02', 'e91c47', '05d6aa'];

/** Replays the actions and returns the frames; `calls` lists the CRI calls in order. */
export function syncRun(ops: Op[], typo = false): { frames: Frame<S>[]; calls: Call[] } {
  const frames: Frame<S>[] = [];
  const calls: Call[] = [];
  let st: S = { file: null, sandbox: null, stale: null, call: null, described: '—', running: '—' };
  let n = 0;
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    st = { ...st, call: null, ...patch };
    if (st.call) calls.push(st.call);
    frames.push({ id: `${id}-${frames.length}`, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const run = (sb: Box) => `web-node-1 (${sb.ctr === 'running' ? tr(bi('работает', 'running')) : tr(bi('контейнер завершился', 'container exited'))})`;
  push('empty', bi('Каталог /etc/kubernetes/manifests пуст. Kubelet сравнивает описанные поды с работающими, и сейчас разницы нет: не описано ничего и не работает ничего.', 'The /etc/kubernetes/manifests directory is empty. The kubelet compares the described pods with the running ones, and right now there is no difference: nothing is described and nothing runs.'), 'kubelet', {});
  push('watch', bi('Kubelet следит за каталогом через inotify, поэтому новый, изменённый или удалённый файл он замечает сразу. Кроме того, раз в двадцать секунд он перечитывает каталог целиком, как велит настройка fileCheckFrequency.', 'The kubelet watches the directory with inotify, so it notices a new, changed or removed file at once. On top of that, every twenty seconds it rereads the whole directory, as the fileCheckFrequency setting says.'), 'dir', {});
  const start = (fresh: boolean) => {
    const sb: Box = { id: IDS[n++ % IDS.length], ip: `10.88.0.${n + 1}`, ctr: 'none', attempt: 0 };
    push('run-sandbox', fresh
      ? bi('Kubelet видит под web-node-1, который описан, но не работает. Первым вызовом CRI RunPodSandbox он просит containerd создать песочницу: контейнер pause и сеть пода, в которую модуль CNI выдаёт адрес.', 'The kubelet sees the pod web-node-1, which is described but not running. With the first CRI call, RunPodSandbox, it asks containerd to create the sandbox: the pause container and the pod network, where the CNI plugin hands out an address.')
      : bi('Затем kubelet запускает новый под по новому описанию: новая песочница, новый идентификатор и, скорее всего, новый адрес.', 'Then the kubelet starts a new pod from the new description: a new sandbox, a new ID and most likely a new address.'),
    'containerd', { call: 'RunPodSandbox', sandbox: sb });
    if (typo) {
      push('pull-fail', bi('Kubelet просит containerd скачать образ busybox:1.73 вызовом PullImage. Containerd не может скачать образ: на этом узле его нет, а реестр недоступен или такого тега там нет. Контейнер не создаётся, и kubelet будет пробовать снова с растущей задержкой.', 'The kubelet asks containerd to pull the image busybox:1.73 with PullImage. containerd cannot pull the image: it is not on this node, and the registry is unreachable or has no such tag. The container is not created, and the kubelet will try again with a growing delay.'),
        'containerd', { call: 'PullImage' }, { tool: 'Failed to pull image "busybox:1.73": failed to resolve reference "docker.io/library/busybox:1.73"\nError: ErrImagePull', note: bi('Так опечатку в имени образа видно в журнале kubelet и в crictl: песочница есть, а контейнера в ней нет.', 'This is how a typo in an image name shows in the kubelet’s log and in crictl: the sandbox exists, but there is no container in it.') });
      return false;
    }
    push('create', bi('Образ busybox:1.37 уже лежит на узле, поэтому скачивать нечего. Вызов CreateContainer создаёт контейнер web внутри песочницы, и он входит в её сетевое пространство.', 'The busybox:1.37 image is already on the node, so there is nothing to pull. The CreateContainer call creates the web container inside the sandbox, and it joins the sandbox’s network namespace.'), 'containerd', { call: 'CreateContainer' });
    push('start', bi('Вызов StartContainer запускает процесс контейнера. Теперь описанное совпадает с работающим, и до следующей сверки kubelet ничего не делает.', 'The StartContainer call starts the container’s process. Now what is described matches what is running, and until the next check the kubelet does nothing.'),
      'containerd', { call: 'StartContainer', sandbox: { ...sb, ctr: 'running' }, running: run({ ...sb, ctr: 'running' }) });
    return true;
  };
  // The kubelet stops the containers first, then the sandbox; the stopped sandbox stays NotReady.
  const stop = (sb: Box, ctrCaption: Bi) => {
    if (sb.ctr === 'running') push('stop-ctr', ctrCaption, 'containerd', { call: 'StopContainer', sandbox: { ...sb, ctr: 'exited' }, running: run({ ...sb, ctr: 'exited' }) });
    push('stop-sandbox', bi('Контейнеры остановлены, и kubelet останавливает песочницу вызовом StopPodSandbox: завершается pause, модуль CNI освобождает адрес. Сама песочница остаётся в списке crictl pods в состоянии NotReady.', 'The containers are stopped, and the kubelet stops the sandbox with StopPodSandbox: pause exits and the CNI plugin releases the address. The sandbox itself stays in the crictl pods list as NotReady.'),
      'containerd', { call: 'StopPodSandbox', sandbox: null, stale: sb.id, running: '—' });
  };
  const gc = () => {
    if (st.stale) push('gc', bi('Примерно раз в минуту kubelet собирает мусор. Остановленную песочницу он удаляет вызовом RemovePodSandbox вместе с журналами её контейнеров, и из crictl pods она пропадает.', 'About once a minute the kubelet collects garbage. It removes the stopped sandbox with RemovePodSandbox, together with its containers’ logs, and it disappears from crictl pods.'),
      'containerd', { call: 'RemovePodSandbox', stale: null });
  };
  for (const op of ops) {
    if (op === 'put' && !st.file) {
      push('put', bi('Вы положили в каталог файл web.yaml. Kubelet сразу замечает новый файл, читает его и видит описание пода web, которому даёт имя web-node-1.', 'You have put web.yaml into the directory. The kubelet notices the new file at once, reads it and sees the description of the pod web, which it names web-node-1.'), 'dir', { file: { cmd: 'v1' }, described: 'web-node-1' });
      if (!start(true)) return { frames, calls };
    } else if (op === 'edit' && st.file && st.sandbox) {
      const next = st.file.cmd === 'v1' ? 'v2' : 'v1';
      push('edit', bi('Вы поменяли команду в web.yaml. Для kubelet это описание другого пода: у статического пода идентификатор считается по содержимому файла.', 'You changed the command in web.yaml. To the kubelet this is the description of a different pod: a static pod’s ID is computed from the contents of the file.'), 'dir', { file: { cmd: next } });
      stop(st.sandbox, bi('Старый под больше не описан. Сначала kubelet останавливает его контейнеры вызовом StopContainer: процесс web получает TERM, а если не завершится за срок остановки, то KILL.', 'The old pod is no longer described. First the kubelet stops its containers with StopContainer: the web process gets TERM, and KILL if it has not exited within the grace period.'));
      const ok = start(false);
      gc();
      if (!ok) return { frames, calls };
    } else if (op === 'kill' && st.sandbox?.ctr === 'running') {
      push('kill', bi('Процесс контейнера web завершился. Песочница и pause работают дальше, адрес пода прежний.', 'The web container’s process has exited. The sandbox and pause keep running, and the pod address stays the same.'), 'containerd', { sandbox: { ...st.sandbox, ctr: 'exited' }, running: run({ ...st.sandbox, ctr: 'exited' }) });
      const sb = { ...st.sandbox!, attempt: st.sandbox!.attempt + 1 };
      push('recreate', bi('При следующей сверке kubelet видит, что описанный контейнер не работает. Песочницу он не трогает, а заново вызывает CreateContainer в той же песочнице, и счётчик ATTEMPT растёт.', 'On the next check the kubelet sees that the described container is not running. It leaves the sandbox alone and calls CreateContainer again in the same sandbox, and the ATTEMPT counter grows.'), 'kubelet', { call: 'CreateContainer', sandbox: sb });
      push('restart', bi('Вызов StartContainer запускает контейнер снова. Адрес пода тот же, что и до падения, потому что песочница прежняя.', 'StartContainer starts the container again. The pod address is the same as before the crash because the sandbox is the same.'), 'containerd', { call: 'StartContainer', sandbox: { ...sb, ctr: 'running' }, running: run({ ...sb, ctr: 'running' }) });
    } else if (op === 'remove' && st.file) {
      push('remove', bi('Вы удалили web.yaml. Kubelet сразу замечает, что файла нет: под web-node-1 работает, но больше не описан.', 'You have removed web.yaml. The kubelet notices at once that the file is gone: the pod web-node-1 is running but no longer described.'), 'dir', { file: null, described: '—' });
      if (st.sandbox) {
        stop(st.sandbox, bi('Kubelet останавливает контейнеры пода вызовом StopContainer: процесс web получает TERM, а если не завершится за срок остановки, то KILL.', 'The kubelet stops the pod’s containers with StopContainer: the web process gets TERM, and KILL if it has not exited within the grace period.'));
        gc();
      }
    }
  }
  return { frames, calls };
}

const opsOf = (p: Params): Op[] => String(p.ops || '').split(',').filter(Boolean) as Op[];
const add = (op: Op) => (p: Params): Params => ({ ...p, ops: [...opsOf(p), op].join(',') });
const last = (p: Params) => syncRun(opsOf(p)).frames.slice(-1)[0].state;

export const kubeletSyncScene: Scene<S> = {
  id: 'deep.kubelet-sync',
  title: bi('Сверка kubelet: каталог манифестов и вызовы CRI', 'The kubelet’s check: the manifest directory and CRI calls'),
  summary: bi(
    'Слева каталог манифестов, посередине kubelet с двумя колонками: что описано и что работает. Справа containerd: рамка — песочница пода с контейнером pause и адресом, внутри неё контейнер web. Конверт, который летит от kubelet к containerd, — вызов CRI, на нём написано его имя.',
    'On the left is the manifest directory, in the middle the kubelet with two columns: what is described and what is running. On the right is containerd: the frame is the pod sandbox with the pause container and the address, and inside it is the web container. The envelope flying from the kubelet to containerd is a CRI call, with its name on it.'),
  legend: [
    { cls: 'sw-env', text: bi('вызов CRI', 'a CRI call') },
    { cls: 'sw-run', text: bi('работающий контейнер', 'a running container') },
    { cls: 'sw-ns', text: bi('песочница пода', 'the pod sandbox') },
  ],
  knobs: [{ id: 'ops', label: bi('Действия', 'Actions'), kind: 'choice', default: '', hidden: true }],
  actions: [
    { id: 'put', label: bi('Положить web.yaml', 'Put web.yaml'), apply: add('put'), when: (p) => !last(p).file },
    { id: 'edit', label: bi('Изменить команду в web.yaml', 'Change the command in web.yaml'), apply: add('edit'), when: (p) => !!last(p).sandbox && !!last(p).file },
    { id: 'kill', label: bi('Завершить процесс контейнера', 'End the container’s process'), apply: add('kill'), when: (p) => last(p).sandbox?.ctr === 'running' },
    { id: 'remove', label: bi('Удалить web.yaml', 'Remove web.yaml'), apply: add('remove'), when: (p) => !!last(p).file },
  ],
  breaks: [{ id: 'typo', label: bi('В web.yaml опечатка в имени образа: busybox:1.73', 'web.yaml has a typo in the image name: busybox:1.73') }],
  asks: [{
    id: 'same-ip',
    prompt: bi('Процесс контейнера web завершился. Изменится ли адрес пода, когда kubelet запустит контейнер снова?', 'The web container’s process has exited. Will the pod address change when the kubelet starts the container again?'),
    options: [{ id: 'same', text: bi('Нет, адрес останется прежним', 'No, the address stays the same') }, { id: 'new', text: bi('Да, под получит новый адрес', 'Yes, the pod gets a new address') }],
    trigger: (c) => c.kind === 'action' && c.id === 'kill',
    resolve: () => 'same',
    why: bi('Адрес принадлежит песочнице, а kubelet перезапускает только контейнер в прежней песочнице.', 'The address belongs to the sandbox, and the kubelet restarts only the container in the same sandbox.'),
  }],
  cards: {
    dir: { title: '/etc/kubernetes/manifests', what: bi('Каталог статических подов. Каждый файл в нём описывает под, который kubelet запускает сам, без API-сервера.', 'The static pod directory. Each file in it describes a pod that the kubelet runs on its own, without the API server.'), who: bi('Путь задан в настройке kubelet полем staticPodPath; файлы кладёт человек или kubeadm.', 'The path is set in the kubelet configuration by staticPodPath; a person or kubeadm puts the files there.'), see: 'ls /etc/kubernetes/manifests' },
    kubelet: { title: 'kubelet', what: bi('Агент узла. Он сравнивает описанные поды с работающими и вызовами CRI исправляет разницу.', 'The node agent. It compares the described pods with the running ones and fixes the difference with CRI calls.'), who: bi('Служба узла.', 'A node service.'), see: 'tail /var/log/kubelet.log' },
    containerd: { title: 'containerd', what: bi('Контейнерная среда. По вызовам CRI создаёт песочницы и контейнеры и через shim и crun запускает процессы.', 'The container runtime. On CRI calls it creates sandboxes and containers and starts the processes through the shim and crun.'), who: bi('Служба узла.', 'A node service.'), see: 'crictl pods; crictl ps -a' },
    sandbox: { title: bi('Песочница пода', 'Pod sandbox'), what: bi('Контейнер pause с сетевым пространством пода и адресом. Песочница существует, пока существует под, поэтому перезапуск контейнера адрес не меняет.', 'The pause container with the pod’s network namespace and address. It exists for as long as the pod does, so a container restart does not change the address.'), who: bi('Containerd по вызову RunPodSandbox.', 'containerd, on the RunPodSandbox call.'), see: 'crictl inspectp <id>' },
    stale: { title: bi('Остановленная песочница', 'Stopped sandbox'), what: bi('Песочница, которую kubelet уже остановил вызовом StopPodSandbox. Процессов и адреса в ней нет, но crictl pods показывает её в состоянии NotReady, пока сборщик мусора kubelet не удалит её вызовом RemovePodSandbox.', 'A sandbox the kubelet has already stopped with StopPodSandbox. It has no processes and no address, but crictl pods lists it as NotReady until the kubelet’s garbage collector removes it with RemovePodSandbox.'), who: bi('Сборщик мусора kubelet, примерно раз в минуту.', 'The kubelet’s garbage collector, about once a minute.'), see: 'crictl pods --state NotReady' },
    web: { title: bi('Контейнер web', 'The web container'), what: bi('Контейнер из описания пода. Колонка ATTEMPT в crictl ps -a показывает, какой это по счёту запуск, начиная с нуля.', 'The container from the pod spec. The ATTEMPT column of crictl ps -a shows its attempt number, counting from zero.'), who: bi('Containerd по вызовам CreateContainer и StartContainer.', 'containerd, on the CreateContainer and StartContainer calls.'), see: 'crictl ps -a --name web' },
  },
  size: () => ({ w: 780, h: 400 }),
  run: (p, broken) => syncRun(opsOf(p), broken.has('typo')).frames,
  draw(g, f, v) {
    const st = f.state;
    g.append(el('dir', kubeletSyncScene, '', rect(20, 40, 200, 340, 'box', 6), text(30, 62, '/etc/kubernetes/manifests', 'dx-mono dx-small')));
    if (st.file) g.append(el('dir', kubeletSyncScene, 'dx-pop', rect(40, 90, 160, 90, 'sheet', 4), text(50, 110, 'web.yaml', 'dx-mono'), text(50, 132, 'command:', 'dx-mono dx-small'), text(50, 150, CMD[st.file.cmd], 'dx-mono dx-small')));
    g.append(el('kubelet', kubeletSyncScene, '', rect(250, 40, 220, 340, 'box-kernel', 6), text(360, 62, 'kubelet', 'dx-big', 0, 'middle'),
      text(265, 100, tr(bi('описано', 'described')), 'dx-small dx-muted'), text(265, 120, st.described, 'dx-mono dx-small'),
      text(265, 170, tr(bi('работает', 'running')), 'dx-small dx-muted'), text(265, 190, st.running, 'dx-mono dx-small', 30)));
    g.append(el('containerd', kubeletSyncScene, '', rect(500, 40, 260, 340, 'box', 6), text(630, 62, 'containerd', 'dx-big', 0, 'middle')));
    if (st.sandbox) {
      const sb = st.sandbox;
      g.append(el('sandbox', kubeletSyncScene, 'dx-fade', rect(515, 80, 230, 220, 'box-ns', 8), text(525, 100, tr(fmt(bi('песочница {id}', 'sandbox {id}'), { id: sb.id })), 'dx-small dx-mono'),
        text(525, 118, `IP ${sb.ip}`, 'dx-small dx-mono'), rect(530, 130, 90, 40, 'box-proc', 4), text(575, 155, 'pause', 'dx-mono dx-small', 0, 'middle')));
      if (sb.ctr !== 'none') g.append(el('web', kubeletSyncScene, sb.ctr === 'exited' ? 'pale' : '', rect(530, 190, 200, 56, sb.ctr === 'running' ? 'box-proc' : 'box-err', 4),
        text(540, 212, `web · ATTEMPT ${sb.attempt}`, 'dx-mono dx-small'), text(540, 232, sb.ctr === 'running' ? tr(bi('работает', 'running')) : tr(bi('завершился', 'exited')), 'dx-small dx-muted')));
    }
    if (st.stale) g.append(el('stale', kubeletSyncScene, 'pale', rect(515, 312, 230, 52, 'box-ns', 8), text(525, 332, tr(fmt(bi('песочница {id}', 'sandbox {id}'), { id: st.stale })), 'dx-small dx-mono'), text(525, 350, 'NotReady', 'dx-small dx-mono')));
    g.append(line([470, 180], [500, 180], 'wire'));
    if (st.call) g.append(mover([400, 260], [600, 280], v, envelope([st.call], '', 150)));
  },
};
