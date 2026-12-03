// deep.mounts — two mount trees side by side, the host's and the
// container's copy, joined by a propagation pipe whose valve is the mode
// (shared, slave, private). A mount made on one side flies through the pipe
// or stops at the valve. Then the container's root is changed: pivot_root
// swaps the root and parks the old one at /.oldroot, umount -l cuts it off, and
// the escape through /proc/1/root finds nothing to climb back to; with plain
// chroot the host tree is still there and the escape succeeds.

import { s } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { ENT } from './entities';
import { el, mover, rect, text, path, type Frame, type Params, type Pt, type Scene } from './kit';

export type Mode = 'shared' | 'slave' | 'private';

/** Does a new mount under one copy show up in the other? */
export function propagates(mode: Mode, from: 'host' | 'ct'): boolean {
  if (mode === 'shared') return true;
  if (mode === 'slave') return from === 'host';
  return false;
}

export interface MState {
  host: string[];
  ct: string[];
  fly: { from: 'host' | 'ct'; name: string; passes: boolean } | null;
  rootAt: string;
  escaped: boolean;
}

const HOST0 = ['/  ext4', '/home  ext4', '/proc  proc', '/c/merged  overlay'];

function run(p: Params, broken: Set<string>): Frame<MState>[] {
  const mode = p.mode as Mode;
  const frames: Frame<MState>[] = [];
  const base: MState = { host: [...HOST0], ct: [...HOST0], fly: null, rootAt: '/', escaped: false };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<MState>, stop?: Frame<MState>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, fly: null, ...patch }, stop });
  };
  push('copy', fmt(bi(
    'Системный вызов unshare(CLONE_NEWNS) создаёт новое пространство имён монтирования, и ядро копирует в него дерево хоста. Копии связаны трубой распространения, и режим {m} на ней решает, перетекают ли новые подключения. Команда unshare --mount сама ставит private.',
    'The unshare(CLONE_NEWNS) system call creates a new mount namespace, and the kernel copies the host’s tree into it. The copies are joined by a propagation pipe, and the {m} mode on it decides whether new mounts flow through. The unshare --mount command sets private by itself.'), { m: mode }), 'pipe', {});
  const hostPass = propagates(mode, 'host');
  const prevCt = [...HOST0];
  push('host-mount', hostPass
    ? fmt(bi('Хост подключает новый диск в /mnt/usb. Режим {m} передаёт подключения от хоста, и диск появляется и в дереве контейнера.', 'The host mounts a new disk at /mnt/usb. The {m} mode passes mounts on from the host, and the disk appears in the container’s tree too.'), { m: mode })
    : bi('Хост подключает новый диск в /mnt/usb. Режим private ни с кем не обменивается, и в дереве контейнера диска нет.', 'The host mounts a new disk at /mnt/usb. The private mode exchanges with nobody, and the disk is not in the container’s tree.'),
  'host', { host: [...HOST0, '/mnt/usb  ext4'], ct: hostPass ? [...prevCt, '/mnt/usb  ext4'] : prevCt, fly: { from: 'host', name: '/mnt/usb', passes: hostPass } });
  const ctPass = propagates(mode, 'ct');
  const h1 = frames[frames.length - 1].state;
  push('ct-mount', ctPass
    ? bi('Контейнер подключает tmpfs в /mnt/secret. Режим shared работает в обе стороны, и подключение утекает на хост. Поэтому контейнерные среды первым делом выполняют mount --make-rprivate /.', 'The container mounts a tmpfs at /mnt/secret. The shared mode works both ways, and the mount leaks to the host. That is why container runtimes first run mount --make-rprivate /.')
    : fmt(bi('Контейнер подключает tmpfs в /mnt/secret. Режим {m} своих подключений никуда не отдаёт, и на хосте его нет.', 'The container mounts a tmpfs at /mnt/secret. The {m} mode gives none of its own mounts away, and the host does not get it.'), { m: mode }),
  'ct', { ct: [...h1.ct, '/mnt/secret  tmpfs'], host: ctPass ? [...h1.host, '/mnt/secret  tmpfs'] : h1.host, fly: { from: 'ct', name: '/mnt/secret', passes: ctPass } });
  const ct2 = frames[frames.length - 1].state.ct;
  if (p.method === 'chroot') {
    push('chroot', bi(
      'Корень меняют командой chroot /c/merged. Процесс отсчитывает пути от /c/merged, но дерево монтирования осталось прежним: все точки хоста по-прежнему в нём.',
      'The root is changed with chroot /c/merged. The process counts paths from /c/merged, but the mount tree has not changed: all the host’s mount points are still in it.'),
    'root', { rootAt: '/c/merged' });
    push('escape', bi(
      'Процесс с правами root пробует известный приём: монтирует /proc и заходит в /proc/1/root, где ядро показывает корень процесса номер 1 хоста. Приём удаётся, потому что chroot сменил корень только этому процессу, а дерево хоста осталось на месте.',
      'A process running as root tries the well-known trick: it mounts /proc and goes into /proc/1/root, where the kernel shows the root directory of the host’s PID 1. The trick works, because chroot changed the root only for this process, and the host’s tree stayed in place.'),
    'root', { rootAt: '/', escaped: true }, {
      tool: '# mount -t proc proc /proc\n# cat /proc/1/root/etc/hostname\nnode1\n# ls /proc/1/root/home\nanna  boris',
      note: bi('Поэтому runc меняет корень вызовом pivot_root, а не chroot: после pivot_root и отключения старого корня выбираться некуда.', 'That is why runc changes the root with pivot_root, not chroot: after pivot_root and detaching the old root there is nowhere to climb out to.'),
    });
    return frames;
  }
  push('bind', bi(
    'Новый корень для pivot_root должен быть точкой монтирования. /c/merged уже ею является: это overlay из слоёв образа. Внутри создают каталог .oldroot для старого корня.',
    'For pivot_root the new root must be a mount point. /c/merged already is one: it is the overlay of image layers. Inside it a .oldroot directory is made for the old root.'),
  'root', {});
  push('pivot', bi(
    'Вызов pivot_root . .oldroot меняет корень всего пространства монтирования: корнем становится overlay, а старый корень хоста переезжает в /.oldroot.',
    'The pivot_root . .oldroot call changes the root of the whole mount namespace: the overlay becomes the root, and the host’s old root moves to /.oldroot.'),
  'root', { ct: ['/  overlay', '/.oldroot  ext4', ...ct2.filter((x) => !x.startsWith('/c/merged') && !x.startsWith('/  ')).map((x) => `/.oldroot${x}`)], rootAt: '/' });
  if (broken.has('noumount')) {
    push('left', bi(
      'Старый корень не отключили. В дереве контейнера осталась точка /.oldroot, и через неё видны все файлы хоста.',
      'The old root has not been detached. The /.oldroot point is still in the container’s tree, and all the host’s files are visible through it.'),
    'root', {}, {
      tool: '# ls /.oldroot/home\nanna  boris\n# cat /.oldroot/etc/hostname\nnode1',
      note: bi('Так эту ошибку узнают: findmnt внутри контейнера показывает /.oldroot. Исправляется командой umount -l /.oldroot сразу после pivot_root.', 'This is how the mistake shows: findmnt inside the container lists /.oldroot. umount -l /.oldroot right after pivot_root fixes it.'),
    });
    return frames;
  }
  push('umount', bi(
    'Команда umount -l /.oldroot отключает старый корень вместе со всем, что было под ним. В дереве контейнера не осталось ни одной точки монтирования хоста.',
    'umount -l /.oldroot detaches the old root together with everything under it. Not a single host mount point is left in the container’s tree.'),
  'root', { ct: ['/  overlay'] });
  push('escape', bi(
    'Процесс пробует тот же приём через /proc/1/root, но в дереве контейнера не осталось ни одной точки хоста, а процесс номер 1 в своём пространстве имён PID — сам контейнер. Процесс остаётся в корне контейнера и видит только его файлы.',
    'The process tries the same trick through /proc/1/root, but not a single host mount point is left in the container’s tree, and PID 1 of its own PID namespace is the container itself. The process stays in the container’s root directory and sees only its files.'),
  'root', {});
  return frames;
}

export const mountsScene: Scene<MState> = {
  id: 'deep.mounts',
  title: bi('Распространение монтирований и смена корня', 'Mount propagation and changing the root'),
  summary: bi(
    'Слева дерево монтирования хоста, справа копия в пространстве имён контейнера. Между ними труба распространения с режимом shared, slave или private. Новое подключение изображено фишкой, которая проходит по трубе или останавливается у заслонки. Во второй части меняется корень контейнера, и стрелка «корень» показывает, откуда процесс отсчитывает пути.',
    'On the left is the host’s mount tree, on the right its copy in the container’s mount namespace. Between them is a propagation pipe with the shared, slave or private mode. A new mount is a chip: it goes through the pipe or stops at the valve. In the second part the container’s root changes, and the “root” arrow shows where the process counts paths from.'),
  legend: [
    { cls: 'sw-ns', text: bi('дерево монтирования контейнера', 'the container’s mount tree') },
    { cls: 'sw-err', text: bi('подключение утекло туда, где его не ждали', 'a mount leaked where it was not expected') },
  ],
  knobs: [
    { id: 'mode', label: bi('Режим распространения корня в новом пространстве', 'Propagation mode of the root in the new namespace'), kind: 'choice', default: 'private', options: [{ id: 'shared', label: bi('shared', 'shared') }, { id: 'slave', label: bi('slave', 'slave') }, { id: 'private', label: bi('private', 'private') }] },
    { id: 'method', label: bi('Чем меняют корень', 'How the root is changed'), kind: 'choice', default: 'pivot', options: [{ id: 'pivot', label: bi('pivot_root', 'pivot_root') }, { id: 'chroot', label: bi('chroot', 'chroot') }] },
  ],
  breaks: [{ id: 'noumount', label: bi('После pivot_root старый корень не отключён (нет umount -l /.oldroot)', 'After pivot_root the old root is not detached (no umount -l /.oldroot)') }],
  asks: [{
    id: 'slave',
    prompt: bi('Режим slave. Хост подключил /mnt/usb, а контейнер подключил /mnt/secret. Что из этого увидит другая сторона?', 'Slave mode. The host mounted /mnt/usb, and the container mounted /mnt/secret. Which of them does the other side see?'),
    options: [
      { id: 'host', text: bi('Контейнер увидит /mnt/usb, а хост /mnt/secret не увидит', 'The container sees /mnt/usb, and the host does not see /mnt/secret') },
      { id: 'both', text: bi('Обе стороны увидят оба подключения', 'Both sides see both mounts') },
      { id: 'none', text: bi('Никто ничего не увидит', 'Nobody sees anything') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'mode' && c.value === 'slave' && p.method !== undefined,
    resolve: (f) => {
      const s = (f as Frame<MState>[]).find((x) => x.id === 'ct-mount')!.state;
      const ctSees = s.ct.some((x) => x.startsWith('/mnt/usb')), hostSees = s.host.some((x) => x.startsWith('/mnt/secret'));
      return ctSees && hostSees ? 'both' : ctSees ? 'host' : 'none';
    },
    why: bi('Точка в режиме slave получает новые подключения от группы, но свои никуда не отдаёт. Kubernetes пользуется этим в mountPropagation: HostToContainer.', 'A slave point receives new mounts from the group but gives none back. Kubernetes uses this in mountPropagation: HostToContainer.'),
  }],
  cards: {
    host: { title: bi('Дерево монтирования хоста', 'The host’s mount tree'), what: ENT.mountPoint, who: bi('Его заполняют systemd и администратор.', 'systemd and the administrator fill it.'), see: 'findmnt -o TARGET,PROPAGATION' },
    ct: { title: bi('Дерево монтирования контейнера', 'The container’s mount tree'), what: ENT.mnt, who: bi('Копию создаёт unshare --mount или runc.', 'unshare --mount or runc creates the copy.'), see: 'nsenter -t <pid> -m findmnt' },
    pipe: { title: bi('Распространение монтирований', 'Mount propagation'), what: ENT.propagation, who: bi('Режим задаёт mount --make-shared, --make-slave или --make-rprivate.', 'mount --make-shared, --make-slave or --make-rprivate sets the mode.'), see: 'findmnt -o TARGET,PROPAGATION /' },
    root: { title: bi('Корень процесса', 'The process’s root'), what: ENT.chroot, who: bi('Его меняют chroot или pivot_root.', 'chroot or pivot_root change it.'), see: 'ls -l /proc/<pid>/root' },
    pivot: { title: 'pivot_root', what: ENT.pivotRoot, who: bi('Его вызывает runc при создании контейнера.', 'runc calls it when it creates a container.'), see: 'man 2 pivot_root' },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 860, h: 340 }),
  run,
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const mode = v.p.mode as Mode;
    const hx = n ? 10 : 20, cx = n ? 10 : 480, ty = n ? 40 : 60, tw = n ? 360 : 310;
    const cy = n ? 340 : ty;
    const tree = (id: string, x: number, y: number, rows: string[], cls: string, title: Bi) => {
      const node = el(id, mountsScene, '', rect(x, y, tw, 40 + rows.length * 26, cls, 8), text(x + 10, y + 18, t(title), 'dx-small dx-muted'));
      rows.forEach((r, i) => {
        const [mp, fs] = r.split('  ');
        const depth = mp === '/' ? 0 : mp.startsWith('/.oldroot/') ? 2 : 1;
        const leak = (id === 'host' && mp === '/mnt/secret');
        node.append(rect(x + 12 + depth * 14, y + 28 + i * 26, tw - 24 - depth * 14, 22, leak ? 'box-err' : 'chip', 4));
        node.append(text(x + 20 + depth * 14, y + 43 + i * 26, mp, 'dx-mono dx-small'));
        node.append(text(x + tw - 18, y + 43 + i * 26, fs, 'dx-mono dx-small dx-muted', 0, 'end'));
      });
      return node;
    };
    g.append(tree('host', hx, ty, st.host, 'box', bi('хост', 'host')));
    g.append(tree('ct', cx, cy, st.ct, 'box-ns', bi('пространство монтирования контейнера', 'the container’s mount namespace')));
    // the pipe with its valve
    const a: Pt = n ? [190, 40 + 40 + st.host.length * 26] : [hx + tw, ty + 60];
    const b: Pt = n ? [190, cy] : [cx, ty + 60];
    const valve = mode === 'shared' ? '⇄' : mode === 'slave' ? '→' : '✕';
    g.append(el('pipe', mountsScene, '', path(`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`, mode === 'private' ? 'tube tube-off' : 'tube'),
      s('circle', { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, r: 14, class: 'box' }),
      text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 5, valve, 'dx-big', 0, 'middle'),
      text((a[0] + b[0]) / 2 + (n ? 26 : 0), (a[1] + b[1]) / 2 - (n ? -5 : 22), mode, 'dx-mono dx-small', 0, n ? 'start' : 'middle')));
    if (st.fly) {
      const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const from = st.fly.from === 'host' ? a : b;
      const to = st.fly.passes ? (st.fly.from === 'host' ? b : a) : mid;
      g.append(mover([from[0] - 50, from[1] - 30], [to[0] - 50, to[1] - 30], v, rect(0, 0, 100, 22, st.fly.passes ? 'chip-hit' : 'box-err', 4), text(50, 15, st.fly.name, 'dx-mono dx-small', 0, 'middle')));
    }
    // root arrow
    const rootRow = st.rootAt === '/c/merged' ? st.ct.findIndex((r) => r.startsWith('/c/merged')) : 0;
    const ry = cy + 39 + Math.max(0, rootRow) * 26;
    const rx = n ? cx + tw - 4 : cx + tw + 4;
    g.append(el('root', mountsScene, '', path(`M${rx + 30} ${ry} L${rx + 4} ${ry} M${rx + 10} ${ry - 5} L${rx + 4} ${ry} L${rx + 10} ${ry + 5}`, st.escaped ? 'wire-err' : 'wire'),
      text(rx + 6, ry - 9, t(bi('корень', 'root')), st.escaped ? 'dx-small dx-errt' : 'dx-small')));
    if (['pivot', 'umount', 'escape', 'left', 'bind'].includes(f.id) && v.p.method !== 'chroot') g.append(el('pivot', mountsScene, '', text(n ? 10 : cx, n ? 630 : 330, f.id === 'bind' ? 'cd /c/merged && mkdir .oldroot' : f.id === 'pivot' || f.id === 'left' ? 'pivot_root . .oldroot' : 'umount -l /.oldroot', 'dx-mono dx-small dx-muted')));
  },
  delta(_a, next, c) {
    if (c.kind === 'param' && c.id === 'mode') {
      const s = next.find((x) => x.id === 'ct-mount')!.state;
      const a = s.ct.some((x) => x.startsWith('/mnt/usb')), b = s.host.some((x) => x.startsWith('/mnt/secret'));
      const m = String(c.value);
      return {
        ru: `В режиме ${m} контейнер ${a ? 'видит' : 'не видит'} диск хоста, а хост ${b ? 'видит' : 'не видит'} подключение контейнера.`,
        en: `In ${m} mode the container ${a ? 'sees' : 'does not see'} the host’s disk, and the host ${b ? 'sees' : 'does not see'} the container’s mount.`,
      };
    }
    if (c.kind === 'param' && c.id === 'method') return c.value === 'chroot'
      ? bi('Теперь корень меняет chroot, и дерево хоста остаётся на месте: в конце побег удаётся.', 'Now chroot changes the root, and the host’s tree stays in place: in the end the escape succeeds.')
      : bi('Теперь корень меняет pivot_root, а старый корень отключают: побег не удаётся.', 'Now pivot_root changes the root, and the old root is detached: the escape fails.');
    return null;
  },
};

