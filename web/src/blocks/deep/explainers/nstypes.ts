// deep.ns-types — eight lenses. One machine; the process you pick looks at
// eight panels, one per namespace type. A type switched on for the container
// puts a lens over its panel: the lens clips the view down to the container's
// own copy (its host name, its process list with two numbers, its mounts, its
// interfaces, its users, its IPC objects, its cgroup root, its boot clock).
// The host shell is in none of these namespaces, so for it every lens is
// transparent. Cards say what each type isolates, which unshare flag creates
// it and how Kubernetes uses it (the pod shares NET, IPC and UTS through pause).

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { ENT } from './entities';
import { el, rect, text, type Frame, type Params, type Scene } from './kit';

export type NsType = 'pid' | 'net' | 'mnt' | 'uts' | 'ipc' | 'user' | 'cgroup' | 'time';
export const TYPES: NsType[] = ['pid', 'net', 'mnt', 'uts', 'ipc', 'user', 'cgroup', 'time'];

interface Info { name: string; flag: string; cmd: string; host: string[]; ct: string[]; k8s: Bi; what: Bi }
export const INFO: Record<NsType, Info> = {
  pid: { name: 'PID', flag: '--pid --fork', cmd: 'ps -e -o pid,comm', host: ['    1 systemd', '  640 containerd', '10872 app', '10899 sh'], ct: ['    1 app', '    7 sh'], k8s: bi('в Kubernetes своё у каждого контейнера', 'in Kubernetes, one per container'), what: ENT.pid },
  net: { name: 'NET', flag: '--net', cmd: 'ip -br addr', host: ['lo    UNKNOWN 127.0.0.1/8', 'eth0  UP      203.0.113.10/24'], ct: ['lo    DOWN'], k8s: bi('в Kubernetes одно на весь под, его держит pause', 'in Kubernetes, one per pod, held by pause'), what: ENT.net },
  mnt: { name: 'MNT', flag: '--mount', cmd: 'findmnt -n -o TARGET,FSTYPE', host: ['/      ext4', '/home  ext4', '/proc  proc'], ct: ['/      overlay', '/proc  proc', '/data  ext4'], k8s: bi('в Kubernetes своё у каждого контейнера', 'in Kubernetes, one per container'), what: ENT.mnt },
  uts: { name: 'UTS', flag: '--uts', cmd: 'hostname', host: ['node1'], ct: ['web-1'], k8s: bi('в Kubernetes одно на весь под, его держит pause', 'in Kubernetes, one per pod, held by pause'), what: ENT.uts },
  ipc: { name: 'IPC', flag: '--ipc', cmd: 'ipcs -m', host: ['key        bytes  owner', '0x5f0012ab 32768  postgres'], ct: ['key        bytes  owner', '(no segments)'], k8s: bi('в Kubernetes одно на весь под, его держит pause', 'in Kubernetes, one per pod, held by pause'), what: ENT.ipc },
  user: { name: 'USER', flag: '--user --map-root-user', cmd: 'id -u; cat /proc/self/uid_map', host: ['0', '         0          0 4294967295'], ct: ['0', '         0       1000          1'], k8s: bi('в Kubernetes включается полем hostUsers: false', 'in Kubernetes, turned on with hostUsers: false'), what: ENT.user },
  cgroup: { name: 'CGROUP', flag: '--cgroup', cmd: 'cat /proc/self/cgroup', host: ['0::/kubepods.slice/kubepods-', 'burstable.slice/…/cri-containerd-ab12.scope'], ct: ['0::/'], k8s: bi('в Kubernetes своё у каждого контейнера', 'in Kubernetes, one per container'), what: ENT.cgroupns },
  time: { name: 'TIME', flag: '--time --boottime 86000', cmd: 'cut -d" " -f1 /proc/uptime; date +%T', host: ['86412.07', '14:05:31'], ct: ['412.07', '14:05:31'], k8s: bi('в Kubernetes не используется', 'not used in Kubernetes'), what: ENT.time },
};

/** What the chosen process sees for one type: its own copy only if the type is on and the process is the container's. */
export function seen(_type: NsType, on: boolean, who: 'ct' | 'host'): 'own' | 'host' {
  return on && who === 'ct' ? 'own' : 'host';
}

interface S { shown: NsType[]; focus?: NsType; k8s: boolean }

const CAPTION: Record<NsType, Bi> = {
  pid: bi('Линза PID: процесс видит только свою нумерацию. Приложение здесь процесс номер 1, хотя на хосте его номер 10872, а процессы хоста сквозь линзу не видны.', 'The PID lens: the process sees only its own numbering. The application is PID 1 here, although its PID on the host is 10872, and the host’s processes do not show through the lens.'),
  net: bi('Линза NET: свой сетевой стек. В новом пространстве есть только выключенный lo, eth0 хоста и его адреса сквозь линзу не видны.', 'The NET lens: its own network stack. The new namespace has only lo, and it is down; the host’s eth0 and its addresses do not show through.'),
  mnt: bi('Линза MNT: своё дерево монтирования. Корень — overlay из слоёв образа, а /home хоста в этом дереве нет.', 'The MNT lens: its own mount tree. The root is an overlay of image layers, and the host’s /home is not in this tree.'),
  uts: bi('Линза UTS: своё имя машины. Контейнер называет себя web-1, хост по-прежнему называется node1.', 'The UTS lens: its own hostname. The container calls itself web-1, while the host is still node1.'),
  ipc: bi('Линза IPC: свои объекты общей памяти и очереди. Сегмент, который postgres создал на хосте, сквозь линзу не виден.', 'The IPC lens: its own shared memory objects and queues. The segment postgres created on the host does not show through.'),
  user: bi('Линза USER: свои номера пользователей. Внутри процесс по-прежнему root, номер 0, но файл uid_map говорит, что снаружи это пользователь 1000, от имени которого запустили unshare.', 'The USER lens: its own user IDs. Inside, the process is still root, ID 0, but the uid_map file says that outside it is user 1000, who ran unshare.'),
  cgroup: bi('Линза CGROUP: процесс видит свою контрольную группу как корень /, а длинный путь на хосте от него скрыт.', 'The CGROUP lens: the process sees its cgroup as the root /, and the long path on the host is hidden from it.'),
  time: bi('Линза TIME: свои часы с момента загрузки. Время с загрузки сдвинуто, а настенные часы, команда date, показывают то же, что на хосте.', 'The TIME lens: its own boot-time clocks. The time since boot is shifted, while the wall clock, the date command, shows the same as on the host.'),
};

/** What a switch does to the container, in the words of the lesson table. */
const SHORT: Record<NsType, Bi> = {
  pid: bi('своя нумерация процессов', 'its own process numbering'),
  net: bi('свои интерфейсы и адреса', 'its own interfaces and addresses'),
  mnt: bi('своё дерево монтирования', 'its own mount tree'),
  uts: bi('своё имя машины', 'its own hostname'),
  ipc: bi('своя общая память и очереди', 'its own shared memory and queues'),
  user: bi('свои номера пользователей', 'its own user IDs'),
  cgroup: bi('своя часть дерева групп', 'its own part of the cgroup tree'),
  time: bi('свои часы с загрузки', 'its own boot-time clocks'),
};

function run(p: Params): Frame<S>[] {
  const on = TYPES.filter((x) => p[x]);
  const frames: Frame<S>[] = [];
  frames.push({ id: 'start', focus: 'proc', caption: p.who === 'host'
    ? bi('Смотрит оболочка хоста. Она не состоит ни в одном пространстве имён контейнера, поэтому линзы для неё прозрачны: во всех восьми окнах она видит машину целиком.', 'The host shell is looking. It is in none of the container’s namespaces, so the lenses are transparent to it: in all eight windows it sees the whole machine.')
    : bi('Смотрит процесс приложения в контейнере. Пока ни одной линзы нет, и во всех восьми окнах он видит то же, что хост: его имя, процессы, интерфейсы и файлы.', 'The application process in the container is looking. There is no lens yet, and in all eight windows it sees what the host sees: its name, processes, interfaces and files.'),
  state: { shown: [], k8s: false } });
  const shown: NsType[] = [];
  for (const x of on) {
    shown.push(x);
    frames.push({ id: `lens-${x}`, focus: `ns-${x}`, caption: p.who === 'host'
      ? fmt(bi('Для контейнера включено пространство имён {n}. Оболочка хоста в нём не состоит, поэтому её окно {n} не меняется.', 'The {n} namespace is on for the container. The host shell is not in it, so its {n} window does not change.'), { n: INFO[x].name })
      : CAPTION[x], state: { shown: [...shown], focus: x, k8s: false } });
  }
  const off = TYPES.filter((x) => !p[x]);
  frames.push({ id: 'k8s', focus: 'pod', caption: off.length
    ? fmt(bi('Линз {n} нет, и эти окна процесс делит с хостом. Под каждым окном написано, как этот тип пространства использует Kubernetes: NET, IPC и UTS в поде общие, их держит контейнер pause.', 'There are no {n} lenses, and the process shares these windows with the host. Under each window is how Kubernetes uses this type of namespace: NET, IPC and UTS are shared in a pod and held by the pause container.'), { n: off.map((x) => INFO[x].name).join(', ') })
    : bi('Все восемь линз на месте. Под каждым окном написано, как этот тип пространства использует Kubernetes: NET, IPC и UTS в поде общие, их держит контейнер pause.', 'All eight lenses are in place. Under each window is how Kubernetes uses this type of namespace: NET, IPC and UTS are shared in a pod and held by the pause container.'),
  state: { shown: [...shown], k8s: true } });
  return frames;
}

const cards: Scene<S>['cards'] = {
  proc: { title: bi('Процесс, который смотрит', 'The process that looks'), what: ENT.process, who: bi('Его выбирает переключатель «Кто смотрит».', 'The “Who is looking” switch picks it.'), see: 'ls -l /proc/<pid>/ns' },
  pod: { title: bi('Под и контейнер pause', 'The pod and the pause container'), what: ENT.pod, who: bi('Под создаёт kubelet через CRI, пространства держит pause.', 'kubelet creates the pod through CRI; pause holds the namespaces.'), see: 'crictl pods' },
};
for (const x of TYPES) {
  cards[`ns-${x}`] = { title: bi(`Пространство имён ${INFO[x].name}`, `The ${INFO[x].name} namespace`), what: INFO[x].what, see: INFO[x].cmd,
    who: { ru: `Создаёт команда unshare ${INFO[x].flag}; ${INFO[x].k8s.ru}.`, en: `unshare ${INFO[x].flag} creates it; ${INFO[x].k8s.en}.` } };
}

export const nsTypesScene: Scene<S> = {
  id: 'deep.ns-types',
  title: bi('Восемь линз: что процесс видит в каждом пространстве имён', 'Eight lenses: what a process sees in each namespace'),
  summary: bi(
    'Процесс смотрит на машину через восемь окон, по одному на каждый тип пространства имён, и в каждом окне вывод настоящей команды. Когда у контейнера своё пространство имён этого типа, окно обведено малиновой рамкой и показывает копию контейнера. Сначала включены те пространства имён, которые Docker даёт контейнеру: все, кроме USER и TIME.',
    'A process looks at the machine through eight windows, one per namespace type, and each window shows the output of a real command. When the container has its own namespace of that type, the window has a crimson frame and shows the container’s copy. At first the namespaces Docker gives a container are on: all but USER and TIME.'),
  legend: [
    { cls: 'sw-ns', text: bi('малиновая рамка: своя копия контейнера', 'crimson frame: the container’s own copy') },
    { cls: 'sw-pale', text: bi('окно без рамки: процесс видит то же, что хост', 'a window without a frame: the process sees what the host sees') },
  ],
  knobs: [
    { id: 'who', label: bi('Кто смотрит', 'Who is looking'), kind: 'choice', default: 'ct', options: [{ id: 'ct', label: bi('процесс в контейнере', 'the process in the container') }, { id: 'host', label: bi('оболочка хоста', 'the host shell') }] },
    ...TYPES.map((x) => ({ id: x, label: bi(`${INFO[x].name}: ${SHORT[x].ru}`, `${INFO[x].name}: ${SHORT[x].en}`), kind: 'toggle' as const, default: x !== 'user' && x !== 'time', group: bi('Своё пространство имён у контейнера', 'The container’s own namespaces') })),
  ],
  cards,
  size: (n) => (n ? { w: 380, h: 1030 } : { w: 860, h: 520 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const who = v.p.who === 'host' ? 'host' : 'ct';
    const px = n ? 190 : 80, py = n ? 40 : 250;
    g.append(el('proc', nsTypesScene, '', rect(px - 64, py - 26, 128, 52, who === 'ct' ? 'box-ns' : 'box', 10),
      text(px, py - 4, who === 'ct' ? 'app' : 'bash', 'dx-big dx-mono', 0, 'middle'),
      text(px, py + 13, who === 'ct' ? t(bi('в контейнере, 10872', 'in the container, 10872')) : t(bi('на хосте, 10870', 'on the host, 10870')), 'dx-small dx-muted', 0, 'middle')));
    const cols = n ? 1 : 2;
    const w = n ? 360 : 330, hgt = n ? 112 : 112;
    const x0 = n ? 10 : 180, y0 = n ? 90 : 14;
    TYPES.forEach((x, i) => {
      const cx = x0 + (i % cols) * (w + 14), cy = y0 + Math.floor(i / cols) * (hgt + 12);
      const yy = n ? y0 + i * (hgt + 4) : cy;
      const lens = st.shown.includes(x) && who === 'ct';
      const info = INFO[x];
      const lines = seen(x, st.shown.includes(x), who) === 'own' ? info.ct : info.host;
      const node = el(`ns-${x}`, nsTypesScene, '', rect(cx, yy, w, hgt - 8, lens ? 'box-ns' : 'box', 8));
      node.append(text(cx + 10, yy + 18, info.name, 'dx-big'));
      node.append(text(cx + w - 10, yy + 18, `$ ${info.cmd.length > 34 ? info.cmd.slice(0, 33) + '…' : info.cmd}`, 'dx-mono dx-small dx-muted', 0, 'end'));
      lines.slice(0, 4).forEach((l, k) => node.append(text(cx + 12, yy + 38 + k * 14, l, 'dx-mono dx-small')));
      node.append(text(cx + 10, yy + hgt - 14, lens ? t(bi('своя копия', 'own copy')) : t(bi('как у хоста', 'same as the host')), lens ? 'dx-small dx-okt' : 'dx-small dx-muted'));
      if (st.k8s) node.append(text(cx + w - 10, yy + hgt - 14, t(info.k8s), 'dx-small', 0, 'end'));
      if (lens && st.focus === x && v.animate) node.classList.add('dx-pop');
      g.append(node);
    });
    if (st.k8s && !n) g.append(el('pod', nsTypesScene, '', rect(px - 64, py + 50, 128, 40, 'box', 8), text(px, py + 74, t(bi('под и pause', 'pod and pause')), 'dx-small', 0, 'middle')));
  },
  delta(_a, _n, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    if (c.id === 'who') return p1.who === 'host'
      ? bi('Теперь смотрит оболочка хоста: она не в пространствах контейнера, и линзы для неё прозрачны.', 'Now the host shell is looking: it is not in the container’s namespaces, and the lenses are transparent to it.')
      : bi('Теперь смотрит процесс в контейнере, и каждая линза обрезает его вид до копии контейнера.', 'Now the process in the container is looking, and every lens clips its view down to the container’s copy.');
    const name = INFO[c.id as NsType]?.name ?? c.id;
    return c.value
      ? bi(`Теперь у контейнера своё пространство имён ${name}, и над окном ${name} появится линза.`, `Now the container has its own ${name} namespace, and a lens appears over the ${name} window.`)
      : bi(`Теперь пространство имён ${name} общее с хостом, и в окне ${name} процесс видит то же, что хост.`, `Now the ${name} namespace is shared with the host, and in the ${name} window the process sees what the host sees.`);
  },
};
