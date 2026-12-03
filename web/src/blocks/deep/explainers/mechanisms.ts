// deep.mechanisms — the overview of lesson 0: a container is one ordinary
// process around which the kernel sets up four frames. The web server process
// stands in the centre; the run starts with it bare (it sees the whole host,
// takes what it wants, reads the host's files, may do anything as root) and
// the kernel puts up the frames one by one: what it sees (namespaces), how
// much it takes (cgroup), which files it has (root from the image), what it
// may do (capabilities). Each frame shows what the process gets with the frame
// and, when its switch is off, what it gets without it. A click on a frame
// opens one sentence about the mechanism and the lesson that takes it apart.

import { s as s2, h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import { el, rect, text, line, type Frame, type Params, type Scene } from './kit';

export type Mech = 'sees' | 'takes' | 'files' | 'may';
export type MechState = Record<Mech, boolean>;

export const MECHS: Mech[] = ['sees', 'takes', 'files', 'may'];

const BARE: MechState = { sees: false, takes: false, files: false, may: false };

/** What `cat /etc/os-release | head -1` prints in the container, from the frames set up. */
export function osRelease(st: MechState): string {
  return st.files ? 'NAME="Alpine Linux"' : 'NAME="Ubuntu"';
}

const TITLE: Record<Mech, Bi> = {
  sees: bi('Что видит', 'What it sees'),
  takes: bi('Сколько берёт', 'How much it takes'),
  files: bi('Какие файлы', 'Which files'),
  may: bi('Что можно', 'What it may do'),
};

const MECH_NAME: Record<Mech, Bi> = {
  sees: bi('пространства имён', 'namespaces'),
  takes: bi('контрольная группа', 'cgroup'),
  files: bi('корень из слоёв образа', 'a root built from image layers'),
  may: bi('урезанные права root', 'a cut-down set of root’s rights'),
};

/** The lines a frame shows: with the mechanism set up, and without it. */
function frameLines(m: Mech, on: boolean, en: boolean): string[] {
  const L = (ru: string, eng: string) => (en ? eng : ru);
  switch (m) {
    case 'sees':
      return on
        ? [L('ps: 1 nginx, 7 nginx', 'ps: 1 nginx, 7 nginx'), L('hostname: web', 'hostname: web'), L('ip: lo, eth0 10.0.0.5', 'ip: lo, eth0 10.0.0.5')]
        : [L('ps: все 140 процессов хоста', 'ps: all 140 host processes'), L('hostname: node1', 'hostname: node1'), L('ip: интерфейсы хоста', 'ip: the host’s interfaces')];
    case 'takes':
      return on
        ? [L('память: 180 из 256 МиБ', 'memory: 180 of 256 MiB'), L('процессор: до 0,5 ядра', 'CPU: up to 0.5 of a core'), L('процессов: до 100', 'processes: up to 100')]
        : [L('память: вся машина, 16 ГиБ', 'memory: the whole machine, 16 GiB'), L('процессор: все 8 ядер', 'CPU: all 8 cores'), L('процессов: без предела', 'processes: no limit')];
    case 'files':
      return on
        ? ['/etc/os-release:', '  Alpine Linux', L('/ собран из слоёв образа', '/ is built from image layers')]
        : ['/etc/os-release:', '  Ubuntu', L('/ — корень хоста', '/ is the host’s root')];
    case 'may':
      return on
        ? [L('слушать порт 80: да', 'listen on port 80: yes'), L('загрузить модуль ядра: нет', 'load a kernel module: no'), L('менять сеть хоста: нет', 'change the host network: no')]
        : [L('слушать порт 80: да', 'listen on port 80: yes'), L('загрузить модуль ядра: да', 'load a kernel module: yes'), L('менять сеть хоста: да', 'change the host network: yes')];
  }
}

const STEP: Record<Mech, Bi> = {
  sees: bi(
    'Ядро помещает процесс в его собственные пространства имён. Теперь `ps` показывает ему только процессы контейнера, и сам веб-сервер стоит в списке под номером 1, а имя машины и сетевые интерфейсы у него свои.',
    'The kernel puts the process into namespaces of its own. Now `ps` shows it only the container’s processes, with the web server itself as PID 1, and it has its own hostname and network interfaces.',
  ),
  takes: bi(
    'Ядро помещает процесс в контрольную группу с пределами. Память, которую заняли процессы контейнера, складывается в общий счёт, и выше 256 МиБ ядро их не пустит.',
    'The kernel puts the process into a cgroup with limits. The memory the container’s processes take adds up to one account, and the kernel will not let them go above 256 MiB.',
  ),
  files: bi(
    'Вместо корня `/` хоста процессу подставляют каталог, собранный из слоёв образа. Файл `/etc/os-release` теперь говорит Alpine, хотя хост работает на Ubuntu.',
    'Instead of the host’s root `/`, the process is given a directory built from the image layers. The file `/etc/os-release` now says Alpine, although the host runs Ubuntu.',
  ),
  may: bi(
    'Ядро отнимает у процесса часть прав root. Слушать порт 80 он по-прежнему может, а загрузить модуль ядра или перенастроить сеть хоста уже нет.',
    'The kernel takes part of root’s rights away from the process. It can still listen on port 80, but it can no longer load a kernel module or reconfigure the host network.',
  ),
};

function run(p: Params): Frame<MechState>[] {
  const frames: Frame<MechState>[] = [
    {
      id: 'bare',
      caption: bi(
        'В центре веб-сервер nginx, обычный процесс 10872 на хосте. Пока ядро ничего для него не настроило, он видит всю машину, может взять всю её память, читает файлы хоста и как root может всё.',
        'In the centre is the nginx web server, the ordinary process 10872 on the host. While the kernel has set nothing up for it, it sees the whole machine, may take all its memory, reads the host’s files and, as root, may do anything.',
      ),
      focus: 'proc',
      state: { ...BARE },
    },
  ];
  let st: MechState = { ...BARE };
  for (const m of MECHS) {
    if (!p[m]) continue;
    st = { ...st, [m]: true };
    frames.push({ id: m, caption: STEP[m], focus: m, state: st });
  }
  const off = MECHS.filter((m) => !p[m]);
  frames.push({
    id: 'all',
    caption: off.length
      ? bi(
          `Рамок меньше четырёх: у процесса нет ${off.map((m) => MECH_GEN[m].ru).join(', ')}. Там, где рамки нет, он ничем не отделён от обычных процессов хоста.`,
          `Fewer than four frames: the process has no ${off.map((m) => MECH_GEN[m].en).join(', no ')}. Where a frame is missing, nothing separates it from the ordinary host processes.`,
        )
      : bi(
          'Все четыре рамки на месте, и это и есть контейнер: тот же процесс 10872, но в своих рамках. Все четыре механизма работают в одном ядре хоста, второй операционной системы здесь нет.',
          'All four frames are in place, and this is what a container is: the same process 10872, inside its own frames. All four mechanisms work in the one host kernel; there is no second operating system here.',
        ),
    state: st,
  });
  return frames;
}

const MECH_GEN: Record<Mech, Bi> = {
  sees: bi('своих пространств имён', 'namespaces of its own'),
  takes: bi('контрольной группы', 'cgroup'),
  files: bi('своего корня', 'root of its own'),
  may: bi('урезанных прав', 'cut-down rights'),
};

const LESSON: Record<Mech, Bi> = {
  sees: bi('Урок «Пространства имён: что процесс видит», сразу после этого.', 'The lesson “Namespaces: what a process sees”, right after this one.'),
  takes: bi('Урок «Контрольные группы: сколько процесс потребляет».', 'The lesson “Cgroups: how much a process uses”.'),
  files: bi('Урок «Своё дерево монтирования и корень из образа».', 'The lesson “The container’s own mount tree and its root filesystem”.'),
  may: bi('Урок «Что ещё делает runc: полномочия, seccomp и скрытые пути».', 'The lesson “What else runc does: capabilities, seccomp and hidden paths”.'),
};

const WHERE = bi('Где разбираем', 'Where we take it apart');

export const mechanismsScene: Scene<MechState> = {
  id: 'deep.mechanisms',
  title: bi('Четыре рамки вокруг одного процесса', 'Four frames around one process'),
  summary: bi(
    'В центре процесс веб-сервера, вокруг четыре рамки, и каждая отвечает на один вопрос о нём. Внутри рамки написано, что процесс получает, когда рамка на месте. Если снять рамку переключателем над схемой, в ней будет видно, что процесс получает без неё.',
    'The web server process is in the centre, with four frames around it, and each answers one question about it. Inside a frame you read what the process gets with the frame in place. Remove a frame with the switches above the diagram, and it shows what the process gets without it.',
  ),
  legend: [
    { cls: 'sw-ns', text: bi('рамка на месте: механизм ядра настроен', 'frame in place: the kernel mechanism is set up') },
    { cls: 'sw-pale', text: bi('рамки нет: процесс видит и берёт то же, что процессы хоста', 'no frame: the process sees and takes the same as host processes') },
  ],
  knobs: MECHS.map((m) => ({ id: m, label: bi(`Рамка «${TITLE[m].ru}»: ${MECH_NAME[m].ru}`, `Frame “${TITLE[m].en}”: ${MECH_NAME[m].en}`), kind: 'toggle' as const, default: true, group: bi('Что ядро настраивает процессу', 'What the kernel sets up for the process') })),
  asks: [{
    id: 'files',
    prompt: bi('Вы убираете рамку «Какие файлы». Что напечатает `head -1 /etc/os-release` в контейнере с образом Alpine на хосте с Ubuntu?', 'You remove the “Which files” frame. What will `head -1 /etc/os-release` print in a container with an Alpine image on an Ubuntu host?'),
    options: [
      { id: 'ubuntu', text: bi('NAME="Ubuntu": процесс читает файлы хоста', 'NAME="Ubuntu": the process reads the host’s files') },
      { id: 'alpine', text: bi('NAME="Alpine Linux": образ остаётся образом', 'NAME="Alpine Linux": the image is still the image') },
      { id: 'none', text: bi('Ошибку: файла нет', 'An error: there is no such file') },
    ],
    trigger: (c) => c.kind === 'param' && c.id === 'files' && c.value === false,
    resolve: (f) => (osRelease(f[f.length - 1].state).includes('Alpine') ? 'alpine' : 'ubuntu'),
    why: bi('Без своего корня процесс видит корень `/` хоста, а слои образа лежат где-то в каталогах хоста и ему не подставлены.', 'Without its own root the process sees the host’s root `/`, while the image layers lie somewhere in the host’s directories and are not put in its place.'),
  }],
  cards: {
    proc: { title: bi('Процесс веб-сервера', 'The web server process'), what: bi('Контейнер — это обычный процесс Linux. На хосте у него обычный номер, 10872, и его видно в `ps` рядом с остальными процессами машины.', 'A container is an ordinary Linux process. On the host it has an ordinary number, 10872, and `ps` shows it next to the machine’s other processes.'), who: bi('Этот урок: два номера одного процесса.', 'This lesson: the two numbers of one process.'), whoLabel: WHERE, see: 'pgrep -a nginx' },
    kernel: { title: bi('Одно ядро хоста', 'The one host kernel'), what: bi('Все четыре механизма работают в одном ядре, общем для всех контейнеров машины. Поэтому контейнер запускается за доли секунды и не тратит память на вторую операционную систему, и поэтому же он изолирован слабее виртуальной машины.', 'All four mechanisms work in one kernel shared by every container on the machine. That is why a container starts in a fraction of a second and spends no memory on a second operating system, and that is also why it is isolated more weakly than a virtual machine.'), who: bi('Урок о том, чего пространства имён не изолируют.', 'The lesson on what namespaces do not isolate.'), whoLabel: WHERE, see: 'uname -r' },
    sees: { title: TITLE.sees, what: bi('Пространства имён решают, что процесс видит: только свои процессы, только выданные ему сетевые интерфейсы и другое имя машины.', 'Namespaces decide what the process sees: only its own processes, only the network interfaces given to it, and a different hostname.'), who: LESSON.sees, whoLabel: WHERE, see: 'ls -l /proc/10872/ns' },
    takes: { title: TITLE.takes, what: bi('Контрольная группа складывает, сколько памяти и процессорного времени израсходовали процессы контейнера вместе, и не даёт им выйти за назначенный предел.', 'A cgroup adds up how much memory and CPU time the container’s processes used together and does not let them go past the set limit.'), who: LESSON.takes, whoLabel: WHERE, see: 'cat /proc/10872/cgroup' },
    files: { title: TITLE.files, what: bi('Вместо корня `/` хоста процессу подставляют каталог, собранный из слоёв образа, поэтому в контейнере с образом Alpine видны файлы Alpine.', 'Instead of the host’s root `/`, the process is given a directory built from the image layers, so a container with an Alpine image sees Alpine’s files.'), who: LESSON.files, whoLabel: WHERE, see: 'ls /proc/10872/root' },
    may: { title: TITLE.may, what: bi('Даже если процесс работает от имени root, ядро отнимает у него часть прав root: например, он не может загрузить модуль ядра или перенастроить сеть хоста.', 'Even when the process runs as root, the kernel takes away part of root’s rights: for example, it cannot load a kernel module or reconfigure the host network.'), who: LESSON.may, whoLabel: WHERE, see: 'grep Cap /proc/10872/status' },
  },
  size: (n) => (n ? { w: 380, h: 760 } : { w: 780, h: 460 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const n = v.narrow;
    const en = t(bi('ru', 'en')) === 'en';
    const W = n ? 380 : 780;
    // The kernel under everything.
    g.append(el('kernel', mechanismsScene, '', rect(4, 4, W - 8, (n ? 752 : 452), 'box-kernel', 12), text(W / 2, n ? 744 : 444, t(bi('одно ядро Linux хоста', 'the one Linux kernel of the host')), 'dx-small dx-muted', 0, 'middle')));
    const P: [number, number] = n ? [190, 70] : [390, 226];
    const boxes: Record<Mech, [number, number, number, number]> = n
      ? { sees: [14, 140, 352, 140], takes: [14, 290, 352, 140], files: [14, 440, 352, 140], may: [14, 590, 352, 140] }
      : { sees: [16, 16, 300, 180], takes: [464, 16, 300, 180], files: [16, 250, 300, 180], may: [464, 250, 300, 180] };
    for (const m of MECHS) {
      const [x, y, w, hh] = boxes[m];
      const on = f.state[m];
      const anchor: [number, number] = n ? [x + w / 2, y] : [m === 'sees' || m === 'files' ? x + w : x, y + hh / 2];
      g.append(line(P, anchor, on ? 'beam beam-c' : 'beam'));
      const node = el(m, mechanismsScene, on && v.animate && v.focus === m ? 'dx-pop' : '', rect(x, y, w, hh, on ? 'box-ns' : 'box', 10),
        text(x + 12, y + 24, t(TITLE[m]), 'dx-big'),
        text(x + w - 12, y + 24, on ? t(MECH_NAME[m]) : t(bi('рамки нет', 'no frame')), 'dx-small dx-muted', 0, 'end'));
      frameLines(m, on, en).forEach((l, k) => node.append(text(x + 12, y + 52 + k * 20, l, 'dx-mono dx-small')));
      // A memory gauge in the "how much" frame: the limit line appears with the frame.
      if (m === 'takes') {
        const gx = x + 12, gy = y + hh - 28, gw = w - 24;
        node.append(rect(gx, gy, gw, 14, 'fill-idle', 3));
        node.append(rect(gx, gy, on ? gw * 0.7 : gw * 0.12, 14, 'fill-mem', 3));
        if (on) node.append(s2('line', { x1: gx + gw * 0.98, y1: gy - 4, x2: gx + gw * 0.98, y2: gy + 18, class: 'dx-limit', stroke: 'currentColor', 'stroke-width': 2 }));
      }
      g.append(node);
    }
    g.append(el('proc', mechanismsScene, '',
      s2('circle', { cx: P[0], cy: P[1], r: 46, class: 'box-proc' }),
      text(P[0], P[1] - 6, 'nginx', 'dx-big dx-mono', 0, 'middle'),
      text(P[0], P[1] + 14, f.state.sees ? 'PID 1 / 10872' : 'PID 10872', 'dx-small dx-mono', 0, 'middle')));
  },
  below(f) {
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Что видно из контейнера', 'What the container sees'))),
      h('pre.dx-term', { 'aria-live': 'polite' }, `# head -1 /etc/os-release\n${osRelease(f.state)}\n# echo $$\n${f.state.sees ? '1' : '10872'}`));
  },
  delta(_a, _b, c) {
    if (c.kind !== 'param') return null;
    const m = c.id as Mech;
    if (!MECHS.includes(m)) return null;
    return c.value
      ? bi(`Рамка «${TITLE[m].ru}» снова на месте, и в этом отношении процесс опять отделён от хоста.`, `The “${TITLE[m].en}” frame is back, and in this respect the process is separated from the host again.`)
      : bi(`Без рамки «${TITLE[m].ru}» процесс в этом отношении ничем не отличается от обычного процесса хоста.`, `Without the “${TITLE[m].en}” frame the process is no different from an ordinary host process in this respect.`);
  },
};
