// deep.views — two views of one machine. The kernel keeps tables (processes,
// the host name, network interfaces, mount points). Both shells look at them
// through a gaze beam. Turning on a namespace type splits its table: a second
// copy slides out and the container's beam switches to it. Command buttons
// run hostname, ps, ip link, mount and echo $$ as the chosen shell and print
// what that shell's copy says.

import { ENT } from './entities';
import { h, s as s2 } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import { el, rect, text, path, type Frame, type Params, type Scene } from './kit';

export type Table = 'pid' | 'uts' | 'net' | 'mnt';
export interface ViewState { uts: boolean; utsSet: boolean; pid: boolean; mnt: boolean; proc: boolean; net: boolean }

const HOST_PROCS: [number, string][] = [[1, 'systemd'], [640, 'containerd'], [10870, 'bash'], [10871, 'unshare']];
const CT_SHELL = 10872;

/** The output of a command run by a shell, from the copy of the table that shell sees. */
export function commandOutput(cmd: 'hostname' | 'ps' | 'ip link' | 'mount' | 'echo $$', who: 'host' | 'ct', st: ViewState): string {
  const ct = who === 'ct';
  if (cmd === 'hostname') return ct && st.uts && st.utsSet ? 'box' : 'node1';
  if (cmd === 'echo $$') return ct ? (st.pid ? '1' : String(CT_SHELL)) : '10870';
  if (cmd === 'ps') {
    const head = '  PID COMMAND';
    // ps reads /proc: the container sees its own processes only with its own PID namespace AND a /proc mounted for it.
    if (ct && st.pid && st.proc) return [head, '    1 sh', '    2 ps'].join('\n');
    return [head, ...HOST_PROCS.map(([n, c]) => `${String(n).padStart(5)} ${c}`), `${String(CT_SHELL).padStart(5)} sh`, `${String(10873).padStart(5)} ps`].join('\n');
  }
  if (cmd === 'ip link') {
    if (ct && st.net) return '1: lo: <LOOPBACK> mtu 65536 qdisc noop state DOWN mode DEFAULT group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00';
    return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN mode DEFAULT group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc pfifo_fast state UP mode DEFAULT group default qlen 1000\n    link/ether 52:54:00:12:34:56 brd ff:ff:ff:ff:ff:ff';
  }
  const own = ct && st.mnt;
  return [
    '/dev/vda1 on / type ext4 (rw,relatime)',
    own && st.proc ? 'proc on /proc type proc (rw,nosuid,nodev,noexec,relatime)  <- new' : 'proc on /proc type proc (rw,nosuid,nodev,noexec,relatime)',
    'sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)',
  ].join('\n');
}

const S0: ViewState = { uts: false, utsSet: false, pid: false, mnt: false, proc: false, net: false };

function run(p: Params, broken: Set<string>): Frame<ViewState>[] {
  const frames: Frame<ViewState>[] = [];
  const push = (id: string, caption: Bi, focus: string, patch: Partial<ViewState>, stop?: Frame<ViewState>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : S0;
    frames.push({ id, caption, focus, state: { ...prev, ...patch }, stop });
  };
  push('same', bi(
    'Сначала у каждой таблицы ядра одна копия. Оболочка хоста и оболочка будущего контейнера смотрят в одни и те же таблицы, поэтому видят одно имя машины, одни процессы, одни интерфейсы и одни точки монтирования.',
    'At first every kernel table has one copy. The host shell and the shell of the future container look at the same tables, so they see the same hostname, the same processes, the same interfaces and the same mount points.'),
  'kernel', {});
  if (p.uts) {
    push('uts', bi(
      'Команда unshare --uts создаёт новое пространство имён UTS. У таблицы имени машины появляется вторая копия, и луч оболочки контейнера переходит на неё. В копии пока то же имя node1: новое пространство имён начинается с копии старого.',
      'The unshare --uts command creates a new UTS namespace. The hostname table gets a second copy, and the container shell’s beam moves to it. The copy still says node1: a new namespace starts as a copy of the old one.'),
    't-uts-c', { uts: true });
    push('uts-set', bi(
      'Оболочка контейнера выполняет hostname box. Ядро меняет имя только в той копии, которую видит эта оболочка, а хост по-прежнему называется node1.',
      'The container shell runs hostname box. The kernel changes the name only in the copy this shell sees, and the host is still called node1.'),
    't-uts-c', { utsSet: true });
  }
  if (p.pid) {
    push('pid', bi(
      'Команда unshare --pid --fork запускает оболочку первой в новом пространстве имён PID: хост видит её как 10872, а echo $$ в контейнере печатает 1. Но ps пока читает старый /proc, поэтому луч к таблице процессов ещё смотрит на хост.',
      'unshare --pid --fork starts the shell first in a new PID namespace: the host sees it as 10872, while echo $$ in the container prints 1. But ps still reads the old /proc, so the beam to the process table still points at the host.'),
    't-pid-c', { pid: true });
  }
  if (p.mnt) {
    if (broken.has('noproc') && p.pid) {
      push('noproc', bi(
        'Пространство имён монтирования своё, но /proc в нём остался прежним, смонтированным для пространства имён PID хоста. Программа ps читает /proc, поэтому луч её взгляда упирается в таблицу процессов хоста, хотя echo $$ печатает 1.',
        'The mount namespace is new, but /proc in it is still the old one, mounted for the host PID namespace. ps reads /proc, so its gaze lands on the host process table, although echo $$ prints 1.'),
      't-pid', { mnt: true, proc: false }, {
        tool: '# echo $$\n1\n# ps -e -o pid,comm | head -4\n  PID COMMAND\n    1 systemd\n  640 containerd\n10870 bash',
        note: bi('Так это выглядит в жизни: оболочка считает себя процессом номер 1, а ps показывает процессы хоста. Исправляется повторным монтированием: mount -t proc proc /proc, или флагом --mount-proc у unshare.', 'This is how it looks in real life: the shell thinks it is PID 1, while ps shows the host’s processes. Mounting /proc again fixes it: mount -t proc proc /proc, or the --mount-proc flag of unshare.'),
      });
    } else {
      push('mnt', p.pid
        ? bi('Флаг --mount-proc создаёт пространство имён монтирования и монтирует в нём новый /proc для нового пространства имён PID. Теперь ps в контейнере видит только свои процессы: sh с номером 1 и сам ps с номером 2.', 'The --mount-proc flag creates a mount namespace and mounts a new /proc in it for the new PID namespace. Now ps in the container sees only its own processes: sh as 1 and ps itself as 2.')
        : bi('Флаг --mount-proc создаёт пространство имён монтирования и монтирует в нём новый /proc. Своего пространства имён PID нет, поэтому новый /proc показывает те же процессы хоста.', 'The --mount-proc flag creates a mount namespace and mounts a new /proc in it. There is no PID namespace of its own, so the new /proc shows the same host processes.'),
      't-mnt-c', { mnt: true, proc: true });
    }
  }
  if (p.net) {
    push('net', bi(
      'Команда unshare --net создаёт сетевое пространство имён. В его копии таблицы интерфейсов только интерфейс lo, и тот выключен, поэтому контейнер не может отправить ни одного пакета, пока ему не проведут сеть.',
      'unshare --net creates a network namespace. Its copy of the interface table has only lo, and it is down, so the container cannot send a single packet until someone connects it to a network.'),
    't-net-c', { net: true });
  }
  return frames;
}

const ROWS: { id: Table; label: Bi }[] = [
  { id: 'uts', label: bi('Имя машины (UTS)', 'Hostname (UTS)') },
  { id: 'pid', label: bi('Процессы (PID)', 'Processes (PID)') },
  { id: 'mnt', label: bi('Точки монтирования (MNT)', 'Mount points (MNT)') },
  { id: 'net', label: bi('Сетевые интерфейсы (NET)', 'Network interfaces (NET)') },
];

const splitOf = (st: ViewState, r: Table) => (r === 'uts' ? st.uts : r === 'pid' ? st.pid : r === 'mnt' ? st.mnt : st.net);

function copyLines(r: Table, st: ViewState, ct: boolean, en: boolean): string[] {
  if (r === 'uts') return [ct && st.utsSet ? 'box' : 'node1'];
  if (r === 'pid') {
    if (ct) return ['1 sh', '2 ps'];
    return ['1 systemd', '640 containerd', '10870 bash', st.pid ? '10872 → 1 sh' : '10872 sh'];
  }
  if (r === 'mnt') return ct ? ['/ ext4', st.proc ? (en ? '/proc  (new)' : '/proc  (новый)') : '/proc', '/sys'] : ['/ ext4', '/proc', '/sys'];
  return ct ? ['lo  DOWN'] : ['lo  UP', 'eth0  UP'];
}

const tableCard = (r: Table, ct: boolean) => `t-${r}${ct ? '-c' : ''}`;

export const viewsScene: Scene<ViewState> = {
  id: 'deep.views',
  title: bi('Два взгляда на одну машину', 'Two views of one machine'),
  summary: bi(
    'Слева оболочка на хосте, справа оболочка внутри контейнера, посередине таблицы, которые ведёт ядро. Пунктирный луч показывает, из какой копии таблицы оболочка получает ответ: синий у хоста, малиновый у контейнера. Вторая копия таблицы появляется, когда для контейнера создают пространство имён этого типа.',
    'On the left is a shell on the host, on the right a shell inside the container, and in the middle the tables the kernel keeps. A dotted beam shows which copy of a table the shell gets its answer from: blue for the host, crimson for the container. A second copy of a table appears when a namespace of that type is created for the container.'),
  legend: [
    { cls: 'sw-beam', text: bi('взгляд оболочки хоста', 'the host shell’s gaze') },
    { cls: 'sw-beam-c', text: bi('взгляд оболочки контейнера', 'the container shell’s gaze') },
    { cls: 'sw-ns', text: bi('копия таблицы в новом пространстве имён', 'a copy of a table in a new namespace') },
  ],
  knobs: [
    { id: 'uts', label: bi('Своё пространство имён UTS (--uts)', 'Own UTS namespace (--uts)'), kind: 'toggle', default: true },
    { id: 'pid', label: bi('Своё пространство имён PID (--pid --fork)', 'Own PID namespace (--pid --fork)'), kind: 'toggle', default: true },
    { id: 'mnt', label: bi('Своё пространство имён MNT и новый /proc (--mount-proc)', 'Own MNT namespace and a new /proc (--mount-proc)'), kind: 'toggle', default: true },
    { id: 'net', label: bi('Своё сетевое пространство имён (--net)', 'Own network namespace (--net)'), kind: 'toggle', default: true },
  ],
  breaks: [{ id: 'noproc', label: bi('/proc не перемонтирован: пространство имён PID новое, а /proc старый', '/proc is not remounted: the PID namespace is new, /proc is the old one') }],
  asks: [{
    id: 'noproc',
    prompt: bi('Вы включили своё пространство имён PID и забыли перемонтировать /proc. Что покажет `ps` в контейнере?', 'You turned on a PID namespace of your own and forgot to remount /proc. What will `ps` show in the container?'),
    options: [
      { id: 'host', text: bi('Процессы хоста, хотя echo $$ печатает 1', 'The host’s processes, although echo $$ prints 1') },
      { id: 'own', text: bi('Только процессы контейнера, первый с номером 1', 'Only the container’s processes, the first as 1') },
      { id: 'err', text: bi('Ошибку: ps не найдёт ни одного процесса', 'An error: ps finds no processes at all') },
    ],
    trigger: (c, p) => c.kind === 'break' && c.id === 'noproc' && c.on && !!p.pid && !!p.mnt,
    resolve: (f) => (f.some((x) => x.id === 'noproc') ? 'host' : 'own'),
    why: bi('Программа ps не спрашивает ядро о процессах, а читает каталог /proc. Старый /proc привязан к пространству имён PID хоста, поэтому показывает процессы хоста.', 'ps does not ask the kernel about processes; it reads the /proc directory. The old /proc is bound to the host’s PID namespace, so it shows the host’s processes.'),
  }],
  cards: {
    host: { title: bi('Оболочка хоста', 'The host shell'), what: bi('Обычная оболочка bash на машине, процесс 10870. Она состоит в пространствах имён, созданных при загрузке.', 'An ordinary bash shell on the machine, process 10870. It belongs to the namespaces created at boot.'), who: bi('Вы открыли её, войдя на машину.', 'You opened it by logging into the machine.'), see: 'ls -l /proc/$$/ns' },
    ct: { title: bi('Оболочка контейнера', 'The container shell'), what: ENT.namespace, who: bi('Её запускает unshare, в Docker — runc.', 'unshare starts it; in Docker, runc does.'), see: 'lsns -p 10872' },
    kernel: { title: bi('Ядро и его таблицы', 'The kernel and its tables'), what: ENT.sharedKernel, who: bi('Ядро загружается при старте машины.', 'The kernel loads at boot.'), see: 'lsns' },
    beam: { title: bi('Луч взгляда', 'The gaze beam'), what: bi('Показывает, из какой копии таблицы оболочка получает ответ на свои команды.', 'Shows which copy of a table the shell gets the answers to its commands from.'), who: bi('Копию выбирает ядро по пространству имён процесса.', 'The kernel picks the copy by the process’s namespace.'), see: 'readlink /proc/$$/ns/uts' },
    't-uts': { title: bi('Имя машины хоста', 'The host’s hostname'), what: bi('Исходная копия пространства имён UTS, имя node1.', 'The original copy of the UTS namespace, named node1.'), who: bi('Её создаёт ядро при загрузке.', 'The kernel creates it at boot.'), see: 'hostname' },
    't-uts-c': { title: bi('Имя машины контейнера', 'The container’s hostname'), what: ENT.uts, who: bi('unshare --uts, в Kubernetes одно на весь под.', 'unshare --uts; in Kubernetes one per pod.'), see: 'nsenter -t 10872 --uts hostname' },
    't-pid': { title: bi('Процессы хоста', 'The host’s processes'), what: bi('Нумерация процессов хоста. Хост видит и процессы контейнера, под своими номерами.', 'The host’s process numbering. The host sees the container’s processes too, under its own numbers.'), who: bi('Её ведёт ядро с загрузки.', 'The kernel keeps it from boot.'), see: 'ps -e -o pid,comm' },
    't-pid-c': { title: bi('Процессы контейнера', 'The container’s processes'), what: ENT.pid, who: bi('unshare --pid --fork, в Kubernetes своё у каждого контейнера.', 'unshare --pid --fork; in Kubernetes one per container.'), see: 'grep NSpid /proc/10872/status' },
    't-mnt': { title: bi('Точки монтирования хоста', 'The host’s mount points'), what: bi('Список монтирований, в том числе /proc для пространства имён PID хоста.', 'The list of mounts, including /proc for the host PID namespace.'), who: bi('Его заполняют systemd и администратор.', 'systemd and the administrator fill it.'), see: 'findmnt' },
    't-mnt-c': { title: bi('Точки монтирования контейнера', 'The container’s mount points'), what: ENT.mnt, who: bi('unshare --mount-proc.', 'unshare --mount-proc.'), see: 'nsenter -t 10872 -m findmnt' },
    't-net': { title: bi('Интерфейсы хоста', 'The host’s interfaces'), what: bi('lo и eth0 хоста с адресами и маршрутами.', 'The host’s lo and eth0, with addresses and routes.'), who: bi('Ядро и сетевые службы хоста.', 'The kernel and the host’s network services.'), see: 'ip link' },
    't-net-c': { title: bi('Интерфейсы контейнера', 'The container’s interfaces'), what: ENT.net, who: bi('unshare --net, в Kubernetes одно на весь под.', 'unshare --net; in Kubernetes one per pod.'), see: 'nsenter -t 10872 -n ip link' },
  },
  size: (n) => (n ? { w: 380, h: 570 } : { w: 780, h: 420 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const ho: [number, number] = n ? [95, 44] : [70, 210];
    const co: [number, number] = n ? [285, 44] : [710, 210];
    const kx = n ? 8 : 160, ky = n ? 96 : 20, kw = n ? 364 : 460, kh = n ? 466 : 392;
    g.append(el('kernel', viewsScene, '', rect(kx, ky, kw, kh, 'box-kernel', 10), text(kx + kw / 2, ky + 16, t(bi('Ядро Linux: таблицы', 'Linux kernel: tables')), 'dx-small dx-muted', 0, 'middle')));
    const eye = (id: string, pt: [number, number], label: Bi, cls: string) => el(id, viewsScene, '',
      s2('circle', { cx: pt[0], cy: pt[1], r: 22, class: cls }), text(pt[0], pt[1] + 5, '$', 'dx-big dx-mono', 0, 'middle'),
      text(pt[0], pt[1] + (n ? -28 : 40), t(label), 'dx-small', 0, 'middle'));
    g.append(eye('host', ho, bi('оболочка хоста', 'host shell'), 'box'));
    g.append(eye('ct', co, bi('оболочка контейнера', 'container shell'), 'box-ns'));
    const rowH = n ? 108 : 90;
    ROWS.forEach((r, i) => {
      const y = ky + 36 + i * rowH;
      const cw = n ? 170 : 200;
      const hx = kx + 10, cx = kx + kw - 10 - cw;
      const ch = rowH - 22;
      g.append(text(kx + kw / 2, y + 2, t(r.label), 'dx-small dx-muted', 0, 'middle'));
      const draw = (ct: boolean, x: number) => {
        const lines = copyLines(r.id, st, ct, t(bi('ru', 'en')) === 'en');
        const node = el(tableCard(r.id, ct), viewsScene, ct ? 'dx-pop' : '', rect(x, y + 6, cw, ch, ct ? 'box-ns' : 'box', 6));
        lines.slice(0, 4).forEach((l, k) => node.append(text(x + 8, y + 22 + k * 13, l, r.id === 'uts' ? 'dx-mono dx-big' : 'dx-mono dx-small')));
        g.append(node);
      };
      draw(false, hx);
      const split = splitOf(st, r.id);
      if (split) draw(true, cx);
      // beams
      const mid = y + 6 + ch / 2;
      const hostTarget: [number, number] = [hx, mid];
      const seesOwn = split && !(r.id === 'pid' && st.pid && st.mnt && !st.proc) && !(r.id === 'pid' && st.pid && !st.mnt);
      // Without its own /proc the container's ps reads the host table; the beam shows what ps sees.
      const ctTarget: [number, number] = seesOwn ? [cx + cw, mid] : [hx + cw, mid];
      g.append(el('beam', viewsScene, '', path(`M${ho[0] + (n ? 0 : 22)} ${ho[1] + (n ? 22 : 0)} L${hostTarget[0]} ${hostTarget[1]}`, 'beam')));
      g.append(el('beam', viewsScene, '', path(`M${co[0] - (n ? 0 : 22)} ${co[1] + (n ? 22 : 0)} L${ctTarget[0]} ${ctTarget[1]}`, 'beam beam-c')));
    });
  },
  below(f, p, api) {
    const who = (p.__who as 'host' | 'ct') ?? 'ct';
    const cmd = (p.__cmd as Parameters<typeof commandOutput>[0]) ?? 'hostname';
    const prompt = who === 'ct' ? `[root@${f.state.uts && f.state.utsSet ? 'box' : 'node1'} /]# ` : 'root@node1:~# ';
    const set = (k: string, val: string) => { p[k] = val; api.rerender(); };
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Выполнить команду', 'Run a command'))),
      h('div.dx-cmds', {},
        h('div.segmented', { role: 'radiogroup' },
          ...(['host', 'ct'] as const).map((w) => h('label', {}, h('input', { type: 'radio', name: 'dx-views-who', checked: who === w, 'data-dx-key': `who-${w}`, onchange: () => set('__who', w) }),
            h('span', {}, t(w === 'host' ? bi('оболочка хоста', 'host shell') : bi('оболочка контейнера', 'container shell')))))),
        ...(['hostname', 'ps', 'ip link', 'mount', 'echo $$'] as const).map((c) => h('button.btn.small', { type: 'button', 'aria-pressed': String(cmd === c), 'data-dx-key': `cmd-${c}`, onclick: () => set('__cmd', c) }, h('code', {}, c)))),
      h('pre.dx-term', { 'aria-live': 'polite' }, `${prompt}${cmd === 'ps' ? 'ps -e -o pid,comm' : cmd}\n${commandOutput(cmd, who, f.state)}`));
  },
  delta(_a, next, c) {
    if (c.kind !== 'param') return null;
    const name = { uts: 'UTS', pid: 'PID', mnt: 'MNT', net: 'NET' }[c.id] ?? c.id;
    void next;
    return c.value
      ? bi(`Теперь у контейнера своё пространство имён ${name}: у этой таблицы появится вторая копия, и луч контейнера перейдёт на неё.`, `Now the container has its own ${name} namespace: this table gets a second copy, and the container’s beam moves to it.`)
      : bi(`Пространство имён ${name} контейнер теперь делит с хостом, поэтому обе оболочки смотрят в одну копию этой таблицы.`, `The container now shares the ${name} namespace with the host, so both shells look at one copy of this table.`);
  },
};

