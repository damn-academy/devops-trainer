// deep.chain — a relay of programs from `docker run` (or kubelet) to the
// process. Each program is a figure; what it hands on is a thing in its
// hands: the request envelope, layers taken off the registry shelf and
// stacked into a root, the config.json sheet, the bundle. The shim (the
// guardian) calls runc (the assembler with its tools); runc builds the
// process, hands it to the shim and leaves. Restarting containerd leaves the
// shim and the process running.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { ENT } from './entities';
import { el, envelope, mover, rect, text, line, path, type Frame, type Params, type Pt, type Scene } from './kit';

export type Runtime = 'runc' | 'crun' | 'gvisor' | 'kata';
type Who = 'cli' | 'dockerd' | 'kubelet' | 'containerd' | 'shim' | 'runc' | 'proc' | 'shelf' | 'bundle';

export interface CS {
  lit: Who[];
  pale: Who[];
  env: { from?: Who; to: Who; label: string[] } | null;
  layers: number;
  config: boolean;
  shim: boolean;
  runc: 'none' | 'working' | 'gone';
  tools: boolean;
  proc: boolean;
  containerd: 'up' | 'down';
}

const SHIM: Record<Runtime, string> = { runc: 'containerd-shim-runc-v2', crun: 'containerd-shim-runc-v2', gvisor: 'containerd-shim-runsc-v1', kata: 'containerd-shim-kata-v2' };
const LOW: Record<Runtime, string> = { runc: 'runc', crun: 'crun', gvisor: 'runsc', kata: 'kata-agent' };

/** Is the container process still alive after the sequence of events? */
export function aliveAfter(frames: Frame<CS>[]): boolean {
  return frames[frames.length - 1].state.proc;
}

export function chainRun(p: Params): Frame<CS>[] {
  const k8s = p.starter === 'kubelet';
  const rt = p.runtime as Runtime;
  const restarts = Number(p.restarts ?? 0);
  const frames: Frame<CS>[] = [];
  const base: CS = { lit: [], pale: k8s ? ['cli', 'dockerd'] : ['kubelet'], env: null, layers: 0, config: false, shim: false, runc: 'none', tools: false, proc: false, containerd: 'up' };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<CS>) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, env: null, ...patch } });
  };
  if (k8s) {
    push('kubelet', bi(
      'Kubelet получил описание пода и обращается к containerd напрямую по CRI, протоколу gRPC: сначала просит создать песочницу пода, затем контейнер в ней. Клиент docker и dockerd в этой цепочке не участвуют.',
      'kubelet has got the pod description and talks to containerd directly over CRI, a gRPC protocol: first it asks for a pod sandbox, then for a container in it. The docker client and dockerd take no part in this chain.'),
    'kubelet', { lit: ['kubelet'], env: { from: 'kubelet', to: 'containerd', label: ['CreateContainer'] } });
  } else {
    push('cli', bi(
      'Вы набрали docker run nginx. Клиент docker сам ничего не запускает: он превращает команду в запрос к API и отправляет его dockerd через сокет /var/run/docker.sock.',
      'You typed docker run nginx. The docker client starts nothing itself: it turns the command into an API request and sends it to dockerd through the /var/run/docker.sock socket.'),
    'cli', { lit: ['cli'], env: { from: 'cli', to: 'dockerd', label: ['POST /containers', 'create'] } });
    push('dockerd', bi(
      'Dockerd отвечает за то, что относится к Docker как к продукту: сети, тома, API. Запуск самого контейнера он передаёт containerd по gRPC.',
      'dockerd takes care of what belongs to Docker as a product: networks, volumes, the API. It passes the start of the container itself on to containerd over gRPC.'),
    'dockerd', { lit: ['cli', 'dockerd'], env: { from: 'dockerd', to: 'containerd', label: ['gRPC', 'create task'] } });
  }
  push('pull', bi(
    'Containerd берёт слои образа с полки, то есть из своего хранилища, а если их там нет, сначала скачивает из реестра.',
    'containerd takes the image layers off its shelf, its own store, and if they are not there, it first downloads them from a registry.'),
  'shelf', { lit: [...(k8s ? ['kubelet'] : ['cli', 'dockerd']) as Who[], 'containerd'], layers: 3 });
  push('bundle', bi(
    'Containerd складывает слои стопкой и монтирует их через overlayfs: получается корень контейнера. Рядом он кладёт листок config.json с описанием контейнера. Каталог с корнем и config.json называется бандлом.',
    'containerd stacks the layers and mounts them with overlayfs: this is the container’s root. Next to it, it puts a config.json sheet describing the container. The directory with the root and config.json is called a bundle.'),
  'bundle', { config: true });
  push('shim', fmt(bi(
    'Containerd запускает для контейнера отдельный маленький процесс {shim}. Это опекун: он останется рядом с контейнером на всё время его жизни.',
    'containerd starts a separate small process for the container, {shim}. It is the guardian: it will stay with the container for its whole life.'), { shim: SHIM[rt] }),
  'shim', { shim: true, env: { from: 'containerd', to: 'shim', label: ['task'] } });
  if (rt === 'kata') {
    push('runc', bi(
      'Kata-shim не зовёт runc. Он запускает лёгкую виртуальную машину со своим ядром и передаёт бандл агенту kata-agent внутри неё.',
      'The Kata shim does not call runc. It starts a light virtual machine with its own kernel and hands the bundle to kata-agent inside it.'),
    'runc', { runc: 'working', env: { from: 'bundle', to: 'runc', label: ['bundle'] } });
    push('build', bi(
      'Внутри виртуальной машины kata-agent читает config.json и делает то же, что runc: пространства имён, контрольную группу, монтирования, pivot_root и полномочия, но уже в ядре этой машины, а не хоста.',
      'Inside the virtual machine kata-agent reads config.json and does what runc does: namespaces, control group, mounts, pivot_root and capabilities, but in that machine’s kernel, not the host’s.'),
    'runc', { tools: true });
  } else {
    push('runc', fmt(bi(
      'Shim вызывает {low} create и передаёт бандл. {low} читает config.json: в нём записано всё, что вы делали в предыдущих уроках руками.',
      'The shim calls {low} create and hands over the bundle. {low} reads config.json: everything you did by hand in the previous lessons is written there.'), { low: LOW[rt] }),
    'runc', { runc: 'working', env: { from: 'bundle', to: 'runc', label: ['bundle'] } });
    push('build', rt === 'gvisor'
      ? bi('Runsc создаёт пространства имён и контрольную группу, а между процессом и ядром хоста ставит Sentry, своё ядро на Go. Системные вызовы контейнера будет выполнять Sentry, и до ядра хоста дойдут лишь немногие.', 'runsc creates namespaces and a control group, and puts Sentry, its own kernel in Go, between the process and the host kernel. Sentry will handle the container’s system calls, and only a few reach the host kernel.')
      : fmt(bi('{low} работает инструментами: создаёт пространства имён, контрольную группу, монтирует /proc и /dev, меняет корень вызовом pivot_root и урезает полномочия. Всё это делает ядро хоста по его просьбе.', '{low} works with its tools: it creates namespaces and a control group, mounts /proc and /dev, changes the root with pivot_root and drops capabilities. The host kernel does all this at its request.'), { low: LOW[rt] }),
    'runc', { tools: true });
  }
  push('start', rt === 'kata'
    ? bi('Процесс nginx запущен внутри виртуальной машины. Shim на хосте остаётся его представителем: держит ввод и вывод и узнаёт код выхода через агента.', 'The nginx process is running inside the virtual machine. The shim on the host stays its representative: it holds input and output and learns the exit code through the agent.')
    : fmt(bi('{low} запускает в подготовленной среде nginx, передаёт процесс shim и завершается. Родителем процесса контейнера остаётся shim: он держит его ввод и вывод и заберёт код выхода.', '{low} starts nginx in the prepared environment, hands the process to the shim and exits. The shim stays the parent of the container process: it holds its input and output and will collect the exit code.'), { low: LOW[rt] }),
  'proc', { proc: true, runc: rt === 'kata' ? 'working' : 'gone', tools: false });
  push('running', k8s
    ? bi('Контейнер работает. Живут kubelet, containerd, shim и сам процесс; runc уже нет.', 'The container runs. kubelet, containerd, the shim and the process itself are alive; runc is gone.')
    : bi('Контейнер работает, а клиент docker уже вернул вам приглашение и завершился. Живут dockerd, containerd, shim и сам процесс; runc уже нет.', 'The container runs, and the docker client has already given you the prompt back and exited. dockerd, containerd, the shim and the process itself are alive; runc is gone.'),
  'shim', { lit: k8s ? ['kubelet', 'containerd', 'shim', 'proc'] : ['dockerd', 'containerd', 'shim', 'proc'], pale: k8s ? ['cli', 'dockerd'] : ['cli', 'kubelet'] });
  for (let r = 0; r < restarts; r++) {
    push(`restart-${r}-down`, bi(
      'Службу containerd перезапускают, и на секунду её нет совсем. Shim и процесс nginx от этого не зависят: родитель процесса — shim, а не containerd, поэтому контейнер продолжает работать.',
      'The containerd service is restarted, and for a moment it is gone entirely. The shim and the nginx process do not depend on it: the parent of the process is the shim, not containerd, so the container keeps running.'),
    'shim', { containerd: 'down' });
    push(`restart-${r}-up`, bi(
      'Containerd запустился снова, нашёл работающие shim по их сокетам и восстановил связь с ними. Контейнер за это время не останавливался.',
      'containerd has started again, found the running shims by their sockets and reconnected to them. The container did not stop during this time.'),
    'containerd', { containerd: 'up' });
  }
  return frames;
}

const POS = (n: boolean): Record<Who, Pt> => n
  ? { cli: [70, 50], dockerd: [190, 50], kubelet: [310, 50], containerd: [190, 150], shelf: [70, 250], bundle: [300, 250], shim: [190, 360], runc: [300, 450], proc: [120, 470] }
  : { cli: [65, 70], dockerd: [235, 70], kubelet: [235, 200], containerd: [420, 70], shelf: [380, 210], bundle: [520, 210], shim: [625, 70], runc: [790, 70], proc: [625, 270] };

export const chainScene: Scene<CS> = {
  id: 'deep.chain',
  title: bi('Эстафета: от docker run до процесса', 'The relay: from docker run to the process'),
  summary: bi(
    'Каждая программа цепочки изображена отдельной фигурой, а то, что она передаёт следующей, — предметом: конверт запроса, слои с полки, листок config.json, бандл. Бледная фигура уже завершилась или в этой цепочке не участвует. Внизу ядро Linux, которое в итоге и делает контейнер контейнером.',
    'Each program of the chain is a figure, and what it hands to the next is a thing: the request envelope, layers off the shelf, the config.json sheet, the bundle. A pale figure has already exited or takes no part in this chain. At the bottom is the Linux kernel, which in the end makes a container a container.'),
  legend: [
    { cls: 'sw-env', text: bi('что программа передаёт следующей', 'what a program hands to the next') },
    { cls: 'sw-pale', text: bi('программа завершилась или не участвует', 'the program has exited or takes no part') },
    { cls: 'sw-ns', text: bi('граница контейнера', 'the container’s boundary') },
  ],
  knobs: [
    { id: 'starter', label: bi('Кто начинает', 'Who starts it'), kind: 'choice', default: 'docker', options: [{ id: 'docker', label: bi('docker run', 'docker run') }, { id: 'kubelet', label: bi('kubelet', 'kubelet') }] },
    { id: 'runtime', label: bi('Среда нижнего уровня', 'Low-level runtime'), kind: 'choice', default: 'runc', options: [{ id: 'runc', label: bi('runc', 'runc') }, { id: 'crun', label: bi('crun', 'crun') }, { id: 'gvisor', label: bi('gVisor', 'gVisor') }, { id: 'kata', label: bi('Kata', 'Kata') }] },
    { id: 'restarts', label: bi('Перезапуски', 'Restarts'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [{ id: 'restart', label: bi('Перезапустить containerd', 'Restart containerd'), apply: (p) => ({ ...p, restarts: Number(p.restarts ?? 0) + 1 }) }],
  asks: [{
    id: 'restart',
    prompt: bi('Containerd перезапустили. Что будет с работающим контейнером?', 'containerd has been restarted. What happens to the running container?'),
    options: [
      { id: 'alive', text: bi('Продолжит работать: его держит shim', 'It keeps running: the shim holds it') },
      { id: 'dies', text: bi('Остановится вместе с containerd', 'It stops together with containerd') },
      { id: 'restart', text: bi('Перезапустится заново', 'It starts over again') },
    ],
    trigger: (c) => c.kind === 'action' && c.id === 'restart',
    resolve: (f) => (aliveAfter(f) ? 'alive' : 'dies'),
    why: bi('Родитель процесса контейнера — shim, а не containerd. Containerd после перезапуска находит работающие shim и снова подключается к ним.', 'The parent of the container process is the shim, not containerd. After the restart containerd finds the running shims and connects to them again.'),
  }],
  cards: {
    cli: { title: 'docker', what: ENT.docker, who: bi('Клиент запускаете вы в терминале.', 'You start the client in the terminal.'), see: 'docker version' },
    dockerd: { title: 'dockerd', what: ENT.docker, who: bi('Службу запускает systemd, docker.service.', 'systemd starts the service, docker.service.'), see: 'systemctl status docker' },
    kubelet: { title: 'kubelet', what: ENT.kubelet, who: bi('Службу запускает systemd на каждом узле кластера.', 'systemd starts it on every cluster node.'), see: 'crictl ps' },
    containerd: { title: 'containerd', what: ENT.containerd, who: bi('Службу запускает systemd, containerd.service.', 'systemd starts it, containerd.service.'), see: 'ctr -n moby tasks ls' },
    shelf: { title: bi('Полка слоёв образа', 'The shelf of image layers'), what: ENT.layer, who: bi('Слои кладёт containerd при скачивании образа.', 'containerd puts the layers there when it pulls the image.'), see: 'ctr images ls' },
    bundle: { title: bi('Бандл: корень и config.json', 'The bundle: root and config.json'), what: ENT.bundle, who: bi('Его готовит containerd для каждого контейнера.', 'containerd prepares it for every container.'), see: 'ls /run/containerd/io.containerd.runtime.v2.task/moby/<id>/' },
    shim: { title: 'shim', what: ENT.shim, who: bi('Его запускает containerd, по одному на контейнер или под.', 'containerd starts it, one per container or pod.'), see: 'pstree -p $(pgrep -f containerd-shim | head -1)' },
    runc: { title: bi('Среда нижнего уровня', 'Low-level runtime'), what: ENT.runc, who: bi('Её вызывает shim командами create и start.', 'The shim calls it with create and start.'), see: 'runc --root /run/docker/runtime-runc/moby list' },
    proc: { title: bi('Процесс контейнера', 'The container process'), what: ENT.process, who: bi('Его запускает runc, а родителем остаётся shim.', 'runc starts it, and the shim stays its parent.'), see: 'pstree -p' },
    kernel: { title: bi('Ядро Linux', 'The Linux kernel'), what: ENT.sharedKernel, who: bi('Ядро одно на всю машину.', 'There is one kernel per machine.'), see: 'uname -r' },
    tools: { title: bi('Инструменты сборщика', 'The assembler’s tools'), what: bi('Пространства имён, контрольная группа, монтирования, pivot_root и полномочия: каждое поле config.json превращается в системный вызов.', 'Namespaces, the control group, mounts, pivot_root and capabilities: every field of config.json turns into a system call.'), who: bi('Ими пользуется runc, а выполняет вызовы ядро.', 'runc uses them, and the kernel runs the calls.'), see: 'runc spec && cat config.json' },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 860, h: 420 }),
  run: (p) => chainRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const pos = POS(n);
    const rt = v.p.runtime as Runtime;
    const k8s = v.p.starter === 'kubelet';
    const fig = (id: Who, title: string, sub: string, cls = 'box-proc', w = 120) => {
      const [x, y] = pos[id];
      const pale = st.pale.includes(id) ? 'pale' : '';
      const node = el(id, chainScene, pale, rect(x - w / 2, y - 26, w, 52, cls, 10), text(x, y - 4, title, 'dx-big', 0, 'middle'), text(x, y + 13, sub, 'dx-mono dx-small dx-muted', 0, 'middle'));
      return node;
    };
    // kernel strip
    const ky = n ? 560 : 380;
    g.append(el('kernel', chainScene, '', rect(10, ky - 16, n ? 360 : 840, 32, 'box-kernel', 6), text(n ? 190 : 430, ky + 4, t(bi('ядро Linux хоста', 'host Linux kernel')), 'dx-small', 0, 'middle')));
    // links
    const link = (a: Who, b: Who, label: string, cls = 'wire-thin') => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      g.append(line([x1, y1], [x2, y2], cls));
      g.append(text((x1 + x2) / 2 + 4, (y1 + y2) / 2 - 6, label, 'dx-small dx-muted dx-mono', 0, 'middle'));
    };
    if (!k8s) { link('cli', 'dockerd', 'REST'); link('dockerd', 'containerd', 'gRPC'); }
    else link('kubelet', 'containerd', 'CRI, gRPC');
    if (st.shim) link('containerd', 'shim', 'ttrpc', st.containerd === 'down' ? 'wire-dash' : 'wire-thin');
    if (st.proc) {
      const [x1, y1] = pos.shim, [x2, y2] = pos.proc;
      g.append(path(`M${x1} ${y1 + 26} L${x1} ${(y1 + y2) / 2} L${x2} ${(y1 + y2) / 2} L${x2} ${y2 - 30}`, 'wire'));
      g.append(text(x1 + 6, (y1 + y2) / 2 - 6, t(bi('родитель', 'parent')), 'dx-small'));
    }
    g.append(fig('cli', 'docker', 'CLI', 'box'));
    g.append(fig('dockerd', 'dockerd', 'docker.service'));
    g.append(fig('kubelet', 'kubelet', 'CRI client'));
    g.append(fig('containerd', 'containerd', st.containerd === 'down' ? t(bi('перезапуск…', 'restarting…')) : 'containerd.sock', st.containerd === 'down' ? 'box-zombie' : 'box-proc', 130));
    // shelf with layers
    const [sx, sy] = pos.shelf;
    const shelf = el('shelf', chainScene, '', line([sx - 50, sy + 22], [sx + 50, sy + 22], 'wire'), text(sx, sy + 38, t(bi('полка слоёв', 'layer shelf')), 'dx-small dx-muted', 0, 'middle'));
    if (!st.layers) for (let i = 0; i < 3; i++) shelf.append(rect(sx - 45 + i * 32, sy + 4, 28, 18, 'sheet', 2));
    g.append(shelf);
    // bundle: stacked layers + config.json sheet
    const [bx, by] = pos.bundle;
    if (st.layers) {
      const bundle = el('bundle', chainScene, '');
      for (let i = 0; i < 3; i++) bundle.append(mover(v.animate && f.id === 'pull' ? [sx - 45 + i * 32 - bx, sy + 4 - by] : undefined, [0, 0], v, rect(bx - 45, by + 10 - i * 12, 60, 10, 'sheet', 2)));
      bundle.append(text(bx - 15, by + 38, 'rootfs', 'dx-mono dx-small', 0, 'middle'));
      if (st.config) bundle.append(rect(bx + 22, by - 18, 34, 44, 'box dx-pop', 2), text(bx + 39, by + 4, '{ }', 'dx-mono dx-small', 0, 'middle'), text(bx + 39, by - 24, 'config.json', 'dx-mono dx-small', 0, 'middle'));
      g.append(bundle);
    }
    if (st.shim) g.append(fig('shim', 'shim', SHIM[rt].replace('containerd-', ''), 'box-proc', 150));
    if (st.runc !== 'none') {
      const r = fig('runc', LOW[rt], rt === 'kata' ? 'in VM' : 'OCI runtime', 'box-proc', 120);
      if (st.runc === 'gone') r.classList.add('gone');
      g.append(r);
      if (st.runc === 'gone') g.append(text(pos.runc[0], pos.runc[1] + 44, t(bi('завершился', 'exited')), 'dx-small dx-errt', 0, 'middle'));
      if (st.tools) {
        const names = ['namespaces', 'cgroup', 'mounts', 'pivot_root', 'caps'];
        const tg = el('tools', chainScene, 'dx-fade');
        names.forEach((nm, i) => {
          const x = n ? 40 + (i % 3) * 110 : pos.runc[0] - 60, y = n ? 500 + Math.floor(i / 3) * 24 : pos.runc[1] + 40 + i * 24;
          tg.append(rect(x, y, n ? 100 : 120, 20, 'chip-hit', 4), text(x + (n ? 50 : 60), y + 14, nm, 'dx-mono dx-small', 0, 'middle'));
          if (!n) tg.append(line([x + 60, y + 20], [x + 60, ky - 16], 'wire-dash'));
        });
        g.append(tg);
      }
    }
    // the process and its boundary
    if (st.proc) {
      const [px, py] = pos.proc;
      if (rt === 'kata') g.append(el('proc', chainScene, '', rect(px - 110, py - 70, 220, 130, 'box-kernel', 12), text(px, py - 52, t(bi('ВМ со своим ядром', 'VM with its own kernel')), 'dx-small', 0, 'middle')));
      g.append(el('proc', chainScene, '', rect(px - 80, py - 34, 160, 68, 'box-ns', 10), text(px, py - 4, 'nginx', 'dx-big dx-mono', 0, 'middle'), text(px, py + 14, 'PID 1', 'dx-small dx-muted', 0, 'middle')));
      if (rt === 'gvisor') g.append(el('proc', chainScene, '', path(`M${px - 70} ${py + 44} L${px + 70} ${py + 44} L${px} ${py + 72} Z`, 'box-warn'), text(px, py + 58, 'Sentry', 'dx-small', 0, 'middle')));
    }
    // the envelope
    if (st.env) {
      const from = st.env.from ? pos[st.env.from] : undefined;
      const to = pos[st.env.to];
      const off: Pt = [0, -48];
      g.append(mover(from && [from[0] + off[0], from[1] + off[1]], [to[0] + off[0], to[1] + off[1]], v, envelope(st.env.label, '', 132)));
    }
  },
  delta(_a, next, c) {
    if (c.kind === 'action') return aliveAfter(next) ? bi('Containerd перезапустился, а контейнер работает, как работал.', 'containerd restarted, and the container runs as before.') : null;
    if (c.kind !== 'param') return null;
    if (c.id === 'starter') return c.value === 'kubelet'
      ? bi('Теперь цепочку начинает kubelet: он говорит с containerd по CRI, а docker и dockerd не нужны.', 'Now kubelet starts the chain: it talks to containerd over CRI, and docker and dockerd are not needed.')
      : bi('Теперь цепочку начинает клиент docker, и запрос идёт через dockerd.', 'Now the docker client starts the chain, and the request goes through dockerd.');
    if (c.id === 'runtime') return fmt(bi('Теперь контейнер собирает {r}, и меняется граница вокруг процесса.', 'Now {r} builds the container, and the boundary around the process changes.'), { r: LOW[c.value as Runtime] });
    return null;
  },
};
