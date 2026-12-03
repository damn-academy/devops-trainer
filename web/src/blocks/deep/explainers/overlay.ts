// deep.overlay — the sheets of overlayfs. Translucent sheets lie in a stack:
// base and app (image layers, read-only), the container's upper layer, and on
// top the merged view the container sees as /. Files sit in columns by path,
// so looking down a column through the sheets finds the first layer that has
// the file. Reading draws the beam; changing a lower file first copies it up
// (copy-on-write) and then changes the copy; deleting a lower file puts a
// black whiteout into the upper layer; recreating the container wipes the
// upper layer while a volume mounted over /data survives. A second container
// from the same image shares the lower sheets.

import { ENT } from './entities';
import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { el, mover, nf, rect, text, line, type Frame, type Params, type Scene, type Pt } from './kit';

export type Layer = 'base' | 'app' | 'upper' | 'volume';
export interface Entry { size: number; text: string; whiteout?: boolean }
export interface Fs {
  base: Record<string, Entry>;
  app: Record<string, Entry>;
  upper: Record<string, Entry>;
  volume: Record<string, Entry>;
}
export type Op = 'read' | 'modify' | 'delete' | 'create' | 'recreate';
export interface Action { op: Op; path?: string }

export const PATHS = ['/bin/sh', '/etc/os-release', '/etc/motd', '/app/server', '/tmp/note'];
const VOL_FILE = '/data/app.db';

export function image(): Fs {
  return {
    base: {
      '/bin/sh': { size: 800, text: 'busybox' },
      '/etc/os-release': { size: 1, text: 'NAME="Alpine Linux"' },
      '/etc/motd': { size: 1, text: 'Welcome to Alpine!' },
    },
    app: {
      '/app/server': { size: 12400, text: 'server v1' },
      '/etc/motd': { size: 1, text: 'Welcome to the app' },
    },
    upper: {},
    volume: { [VOL_FILE]: { size: 64, text: 'orders: 3' } },
  };
}

/** Where overlayfs finds a path when the container reads it; whiteouts hide lower files. */
export function lookup(fs: Fs, path: string): Layer | null {
  if (path.startsWith('/data/')) return fs.volume[path] ? 'volume' : null;
  const u = fs.upper[path];
  if (u) return u.whiteout ? null : 'upper';
  if (fs.app[path]) return 'app';
  if (fs.base[path]) return 'base';
  return null;
}

export function merged(fs: Fs): string[] {
  return [...PATHS, VOL_FILE].filter((p) => lookup(fs, p) !== null);
}

const clone = (fs: Fs): Fs => ({ base: fs.base, app: fs.app, upper: { ...fs.upper }, volume: { ...fs.volume } });

export interface Step { id: string; caption: Bi; focus: string; fs: Fs; beam?: { path: string; layer: Layer | null }; copy?: { path: string; from: Layer; kb: number } }

/** Apply one action; returns the frames it produces (one thought each). */
export function apply(fs0: Fs, a: Action, n: number): Step[] {
  const p = a.path ?? '';
  const where = p ? lookup(fs0, p) : null;
  const id = `${n}-${a.op}${p}`;
  if (a.op === 'read') {
    return [{ id, focus: `f:${p}`, fs: fs0, beam: { path: p, layer: where }, caption: where === 'volume'
      ? fmt(bi('Контейнер читает {p}. Этот путь лежит в томе, примонтированном поверх корня, и overlayfs в нём не участвует.', 'The container reads {p}. This path lies in a volume mounted over the root, and overlayfs has no part in it.'), { p })
      : where === 'upper'
        ? fmt(bi('Контейнер читает {p}. Луч останавливается уже в верхнем слое: там лежит изменённая копия, и нижние слои overlayfs даже не смотрит.', 'The container reads {p}. The beam stops at the upper layer already: the changed copy lies there, and overlayfs does not even look at the lower layers.'), { p })
        : where === 'app' && fs0.base[p]
          ? fmt(bi('Контейнер читает {p}. Файл есть и в слое app, и в слое base, и overlayfs отдаёт верхний из них, из app. Версия из base скрыта под ним.', 'The container reads {p}. The file is in both the app layer and the base layer, and overlayfs returns the higher one, from app. The base version is hidden under it.'), { p })
          : fmt(bi('Контейнер читает {p}. Overlayfs смотрит сквозь листы сверху вниз и находит файл в слое {l}: выше его нет ни в одном слое.', 'The container reads {p}. overlayfs looks through the sheets from the top down and finds the file in the {l} layer: no higher layer has it.'), { p, l: where ?? '' }) }];
  }
  if (a.op === 'modify') {
    if (where === 'upper' || where === 'volume') {
      const fs = clone(fs0);
      if (where === 'upper') fs.upper[p] = { ...fs.upper[p], text: fs.upper[p].text + '*' };
      else fs.volume[p] = { ...fs.volume[p], text: 'orders: 4' };
      return [{ id, focus: `f:${p}`, fs, beam: { path: p, layer: where }, caption: fmt(bi('Контейнер меняет {p}. Файл уже лежит в записываемом слое, поэтому копировать нечего, и запись идёт сразу.', 'The container changes {p}. The file already lies in a writable layer, so there is nothing to copy, and the write goes straight in.'), { p }) }];
    }
    if (!where) return [];
    const src = (where === 'app' ? fs0.app : fs0.base)[p];
    const copied = clone(fs0);
    copied.upper[p] = { ...src };
    const changed = clone(copied);
    changed.upper[p] = { size: src.size, text: src.text + ' (changed)' };
    return [
      { id: `${id}-up`, focus: 'upper', fs: copied, copy: { path: p, from: where, kb: src.size }, beam: { path: p, layer: 'upper' }, caption: fmt(bi(
        'Контейнер хочет изменить {p}, но слой {l} только для чтения. Overlayfs сначала копирует файл целиком в верхний слой, это {kb} КБ. Так работает копирование при записи, и поэтому первая запись в большой файл образа медленная.',
        'The container wants to change {p}, but the {l} layer is read-only. overlayfs first copies the whole file into the upper layer, {kb} KB. This is copy-on-write, and it is why the first write to a large image file is slow.'), { p, l: where, kb: nf(src.size) }) },
      { id: `${id}-ch`, focus: `f:${p}`, fs: changed, beam: { path: p, layer: 'upper' }, caption: fmt(bi(
        'Теперь запись идёт в копию в верхнем слое. Файл в слое {l} остался прежним, а контейнер видит изменённую копию, потому что она лежит выше.',
        'Now the write goes into the copy in the upper layer. The file in the {l} layer stays as it was, and the container sees the changed copy because it lies higher.'), { l: where }) },
    ];
  }
  if (a.op === 'delete') {
    if (!where) return [];
    const fs = clone(fs0);
    if (where === 'volume') {
      delete fs.volume[p];
      return [{ id, focus: 'volume', fs, caption: fmt(bi('Контейнер удаляет {p} из тома. Том — обычный каталог, и файл удаляется по-настоящему.', 'The container deletes {p} from the volume. The volume is an ordinary directory, and the file is really deleted.'), { p }) }];
    }
    const lower = !!(fs0.app[p] || fs0.base[p]);
    if (lower) {
      fs.upper[p] = { size: 0, text: 'c 0 0', whiteout: true };
      return [{ id, focus: `wo:${p}`, fs, caption: fmt(bi(
        'Контейнер удаляет {p}. Нижние слои только для чтения, и удалить файл из них overlayfs не может. Вместо этого она кладёт в верхний слой заглушку (whiteout), символьное устройство с номерами 0, 0. Заглушка скрывает файл в merged, а в нижних слоях он лежит по-прежнему.',
        'The container deletes {p}. The lower layers are read-only, and overlayfs cannot remove the file from them. Instead it puts a whiteout into the upper layer, a character device with numbers 0, 0. The whiteout hides the file in merged, while in the lower layers it is still there.'), { p }) }];
    }
    delete fs.upper[p];
    return [{ id, focus: 'upper', fs, caption: fmt(bi('Контейнер удаляет {p}. Файл лежал только в верхнем слое, поэтому overlayfs просто удаляет его оттуда, и заглушка не нужна.', 'The container deletes {p}. The file lay only in the upper layer, so overlayfs just removes it from there, and no whiteout is needed.'), { p }) }];
  }
  if (a.op === 'create') {
    const fs = clone(fs0);
    if (p.startsWith('/data/')) {
      fs.volume[p] = { size: 64, text: 'orders: 3' };
      return [{ id, focus: 'volume', fs, caption: fmt(bi('Контейнер создаёт {p}. Этот путь в томе, и файл ложится в каталог тома, мимо верхнего слоя.', 'The container creates {p}. This path is in the volume, and the file goes into the volume’s directory, past the upper layer.'), { p }) }];
    }
    fs.upper[p] = { size: 1, text: 'hello' };
    return [{ id, focus: `f:${p}`, fs, caption: fmt(bi('Контейнер создаёт новый файл {p}. В нижних слоях такого файла нет, копировать нечего, и overlayfs сразу создаёт его в верхнем слое.', 'The container creates a new file {p}. No lower layer has it, there is nothing to copy, and overlayfs creates it straight in the upper layer.'), { p }) }];
  }
  // recreate
  const wiped: Fs = { base: fs0.base, app: fs0.app, upper: {}, volume: fs0.volume };
  return [
    { id: `${id}-rm`, focus: 'upper', fs: wiped, caption: bi(
      'Контейнер пересоздают: docker rm и docker run, или новый под в Kubernetes. Старый верхний слой удаляется вместе со всем, что в нём было, а новый контейнер получает пустой верхний слой над теми же слоями образа.',
      'The container is recreated: docker rm and docker run, or a new pod in Kubernetes. The old upper layer is deleted together with everything in it, and the new container gets an empty upper layer over the same image layers.') },
    { id: `${id}-vol`, focus: 'volume', fs: wiped, caption: bi(
      'Том /data пережил пересоздание: это отдельный каталог, который монтируют в новый контейнер заново. Поэтому данные, которые должны остаться, хранят в томах, а не в корне контейнера.',
      'The /data volume survived the recreation: it is a separate directory that is mounted into the new container again. That is why data that must stay is kept in volumes, not in the container’s root.') },
  ];
}

export const TOUR = 'read:/etc/os-release;read:/etc/motd;modify:/app/server;delete:/etc/motd;create:/tmp/note;recreate';

export function parseActions(s: string): Action[] {
  return s.split(';').filter(Boolean).map((x) => {
    const [op, path] = x.split(':');
    return { op: op as Op, path };
  });
}

interface S extends Step { second: boolean }

function run(p: Params): Frame<S>[] {
  let fs = image();
  const out: Frame<S>[] = [{ id: 'start', focus: 'merged', state: { id: 'start', caption: bi('', ''), focus: 'merged', fs, second: false }, caption: bi(
    'Корень контейнера в разрезе. Внизу два слоя образа, base и app, над ними пустой верхний слой контейнера, а сверху merged: то, что контейнер видит в каталоге /. Справа том, примонтированный в /data.',
    'The container’s root in section. At the bottom are two image layers, base and app; above them the container’s empty upper layer; on top is merged, what the container sees in /. On the right is a volume mounted at /data.') }];
  parseActions(String(p.actions)).forEach((a, i) => {
    for (const st of apply(fs, a, i)) {
      out.push({ id: st.id, caption: st.caption, focus: st.focus, state: { ...st, second: false } });
      fs = st.fs;
    }
  });
  if (p.second) {
    out.push({ id: 'second', focus: 'upper2', caption: bi(
      'Рядом запущен второй контейнер из того же образа. Он пользуется теми же листами base и app, на диске они лежат в одном экземпляре, а верхний слой у него свой и пустой. Поэтому он видит исходный /etc/motd из слоя app, что бы ни сделал первый контейнер.',
      'A second container from the same image runs next to it. It uses the same base and app sheets, which lie on disk only once, while its upper layer is its own and empty. So it sees the original /etc/motd from the app layer, whatever the first container did.'),
    state: { id: 'second', caption: bi('', ''), focus: 'upper2', fs, second: true } });
  }
  return out;
}

const SHORT = (p: string) => p.split('/').pop()!;

function fileCard(p: string) {
  const what: Record<string, Bi> = {
    '/bin/sh': bi('Оболочка из базового слоя base.', 'The shell from the base layer.'),
    '/etc/os-release': bi('Описание дистрибутива из слоя base, поэтому cat /etc/os-release в контейнере говорит Alpine.', 'The distribution description from the base layer, which is why cat /etc/os-release in the container says Alpine.'),
    '/etc/motd': bi('Файл есть в двух слоях: в base и в app. Версия из app лежит выше и скрывает версию из base.', 'The file is in two layers, base and app. The app version lies higher and hides the base version.'),
    '/app/server': bi('Программа приложения из слоя app, большой файл в 12 400 КБ.', 'The application program from the app layer, a large file of 12,400 KB.'),
    '/tmp/note': bi('Новый файл, которого нет в образе. Он появляется только в верхнем слое.', 'A new file that the image does not have. It appears only in the upper layer.'),
    [VOL_FILE]: bi('Файл данных в томе. Он не входит ни в один слой overlayfs.', 'A data file in the volume. It belongs to no overlayfs layer.'),
  };
  return { title: p, what: what[p] ?? bi('Файл.', 'A file.'), who: bi('Слои образа собирает docker build, верхний слой пишет контейнер.', 'docker build makes the image layers; the container writes the upper layer.'), see: `ls -l /c/merged${p}` };
}

const cards: Scene<S>['cards'] = {
  merged: { title: 'merged', what: ENT.overlayfs, who: bi('Её монтирует контейнерная среда командой вида mount -t overlay.', 'The container runtime mounts it with a command like mount -t overlay.'), see: 'findmnt -t overlay' },
  upper: { title: bi('Верхний слой (upperdir)', 'Upper layer (upperdir)'), what: bi('Записываемый слой контейнера. Сюда попадают изменённые копии, новые файлы и заглушки. У каждого контейнера свой.', 'The writable layer of the container. Changed copies, new files and whiteouts land here. Every container has its own.'), who: bi('Его создаёт контейнерная среда при создании контейнера.', 'The container runtime creates it with the container.'), see: 'ls -la /c/upper' },
  upper2: { title: bi('Верхний слой второго контейнера', 'The second container’s upper layer'), what: bi('Свой пустой записываемый слой второго контейнера над теми же слоями образа.', 'The second container’s own empty writable layer over the same image layers.'), who: bi('Его создаёт контейнерная среда при запуске второго контейнера.', 'The container runtime, when the second container starts.'), see: 'docker inspect -f {{.GraphDriver.Data.UpperDir}} web2' },
  app: { title: bi('Слой app (lowerdir)', 'The app layer (lowerdir)'), what: ENT.layer, who: bi('Его создаёт docker build из инструкций COPY и RUN.', 'docker build creates it from COPY and RUN instructions.'), see: 'docker history app' },
  base: { title: bi('Слой base (lowerdir)', 'The base layer (lowerdir)'), what: bi('Базовый слой образа с дистрибутивом. Только для чтения.', 'The base layer of the image with the distribution. Read-only.'), who: bi('Его приносит FROM alpine в Dockerfile.', 'FROM alpine in the Dockerfile brings it in.'), see: 'docker image inspect alpine' },
  volume: { title: bi('Том /data', 'The /data volume'), what: ENT.volume, who: bi('docker run -v или том пода в Kubernetes.', 'docker run -v, or a pod volume in Kubernetes.'), see: 'findmnt /data' },
  beam: { title: bi('Луч взгляда overlayfs', 'The overlayfs gaze'), what: bi('Показывает, в каком слое overlayfs нашла файл: она смотрит сверху вниз и берёт первое совпадение.', 'Shows in which layer overlayfs found the file: it looks from the top down and takes the first match.'), who: bi('Поиск делает ядро при каждом обращении к файлу.', 'The kernel does the lookup on every file access.'), see: 'stat /c/merged/etc/motd' },
  copy: { title: bi('Копирование при записи', 'Copy-on-write'), what: bi('Перед первой записью в файл нижнего слоя overlayfs копирует его целиком в верхний слой.', 'Before the first write to a lower-layer file, overlayfs copies the whole file into the upper layer.'), who: bi('Копирует ядро: эту работу выполняет сама overlayfs.', 'The kernel, overlayfs itself.'), see: 'ls -l /c/upper/app' },
};
for (const p of [...PATHS, VOL_FILE]) {
  cards[`f:${p}`] = fileCard(p);
  cards[`wo:${p}`] = { title: bi(`Заглушка ${p}`, `Whiteout ${p}`), what: ENT.whiteout, who: bi('overlayfs создаёт её при удалении файла нижнего слоя.', 'overlayfs creates it when a lower-layer file is deleted.'), see: `ls -l /c/upper${p}` };
}

export const overlayScene: Scene<S> = {
  id: 'deep.overlay',
  title: bi('Листы слоёв: как overlayfs собирает корень контейнера', 'Layer sheets: how overlayfs builds the container’s root'),
  summary: bi(
    'Листы лежат стопкой: внизу слои образа base и app, над ними верхний слой контейнера, сверху merged. Файлы с одним путём стоят друг над другом, и пунктирный луч показывает, на каком листе overlayfs нашла файл. Чёрный прямоугольник в верхнем слое обозначает заглушку удалённого файла.',
    'The sheets lie in a stack: the image layers base and app at the bottom, the container’s upper layer above them, merged on top. Files with the same path stand above each other, and a dotted beam shows on which sheet overlayfs found the file. A black box in the upper layer is the whiteout of a deleted file.'),
  legend: [
    { cls: 'sw-lower', text: bi('слой образа, только для чтения', 'an image layer, read-only') },
    { cls: 'sw-upper', text: bi('верхний слой контейнера, сюда идёт запись', 'the container’s upper layer, where writes go') },
    { cls: 'sw-wo', text: bi('заглушка удалённого файла (whiteout)', 'the whiteout of a deleted file') },
    { cls: 'sw-vol', text: bi('том, примонтированный поверх корня', 'a volume mounted over the root') },
    { cls: 'sw-beam', text: bi('где overlayfs нашла файл', 'where overlayfs found the file') },
  ],
  knobs: [
    { id: 'second', label: bi('Второй контейнер из того же образа', 'A second container from the same image'), kind: 'toggle', default: false },
    { id: 'actions', label: bi('Действия', 'Actions'), kind: 'choice', default: TOUR, hidden: true },
  ],
  actions: [
    { id: 'create', label: bi('Создать новый файл /tmp/note', 'Create a new file /tmp/note'), apply: (p) => ({ ...p, actions: `${p.actions};create:/tmp/note` }), when: (p) => !String(p.actions).endsWith('create:/tmp/note') },
    { id: 'recreate', label: bi('Пересоздать контейнер', 'Recreate the container'), apply: (p) => ({ ...p, actions: `${p.actions};recreate` }) },
    { id: 'reset', label: bi('Вернуть исходный показ', 'Back to the original walkthrough'), apply: (p) => ({ ...p, actions: TOUR }), when: (p) => p.actions !== TOUR },
  ],
  asks: [{
    id: 'motd-lower',
    prompt: bi('Контейнер удалил `/etc/motd`. Что лежит в нижнем слое app после этого?', 'The container deleted `/etc/motd`. What is in the lower app layer after that?'),
    options: [
      { id: 'there', text: bi('Файл на месте, слой не изменился', 'The file is still there; the layer has not changed') },
      { id: 'gone', text: bi('Файла нет: overlayfs удалила его из слоя', 'The file is gone: overlayfs removed it from the layer') },
      { id: 'empty', text: bi('Файл на месте, но пустой', 'The file is there, but empty') },
    ],
    trigger: (c) => c.kind === 'frame' && /^\d+-delete\/etc\/motd$/.test(c.id),
    resolve: (f) => (f.some((x) => x.state.fs.app['/etc/motd']) ? 'there' : 'gone'),
    why: bi('Слои образа только для чтения, и их делят все контейнеры из этого образа. Удаление записывает в верхний слой заглушку, а сам файл в слое app не трогает.', 'Image layers are read-only, and all containers of the image share them. A deletion writes a whiteout into the upper layer and leaves the file in the app layer alone.'),
  }],
  cards,
  size: (n) => (n ? { w: 380, h: 560 } : { w: 820, h: 470 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const colW = n ? 70 : 106, x0 = n ? 12 : 110;
    const sheetW = colW * PATHS.length + 10;
    const rows: Record<string, number> = n ? { merged: 40, upper: 150, app: 240, base: 330 } : { merged: 40, upper: 160, app: 270, base: 380 };
    const sh = n ? 64 : 70;
    const colX = (i: number) => x0 + 5 + i * colW;
    const label = (y: number, s: string) => (n ? text(x0, y - 6, s, 'dx-small dx-muted') : text(x0 - 10, y + sh / 2 + 4, s, 'dx-small', 0, 'end'));
    const fs = st.fs;
    const chip = (i: number, y: number, txt: string, cls: string, id: string, extra?: string) => {
      const x = colX(i);
      return el(id, overlayScene, '', rect(x + 3, y + 12, colW - 6, sh - 24, cls, 4),
        text(x + colW / 2, y + sh / 2 - 1, n ? SHORT(txt) : txt, `dx-mono dx-small${cls === 'chip-wo' ? ' dx-white' : ''}`, 0, 'middle'),
        extra ? text(x + colW / 2, y + sh / 2 + 12, extra, 'dx-small dx-muted', 0, 'middle') : null as any);
    };
    // Sheets
    const sheet = (id: string, y: number, cls: string, name: string) => {
      g.append(el(id, overlayScene, '', rect(x0, y, sheetW, sh, `sheet ${cls}`, 4)));
      g.append(label(y, name));
    };
    sheet('base', rows.base, '', 'base');
    sheet('app', rows.app, '', 'app');
    sheet('upper', rows.upper, 'sheet-upper', 'upper');
    sheet('merged', rows.merged, 'sheet-merged', 'merged  /');
    PATHS.forEach((p, i) => {
      const top = lookup(fs, p);
      if (fs.base[p]) g.append(chip(i, rows.base, p, top === 'base' ? 'chip' : 'chip-hidden', `f:${p}`));
      if (fs.app[p]) g.append(chip(i, rows.app, p, top === 'app' ? 'chip' : 'chip-hidden', `f:${p}`));
      const u = fs.upper[p];
      if (u) g.append(u.whiteout ? chip(i, rows.upper, 'c 0 0', 'chip-wo', `wo:${p}`) : chip(i, rows.upper, p, 'chip', `f:${p}`, u.text.includes('changed') ? t(bi('изменён', 'changed')) : undefined));
      if (top) g.append(chip(i, rows.merged, p, st.beam?.path === p ? 'chip-hit' : 'chip', `f:${p}`));
      else if (u?.whiteout) g.append(text(colX(i) + colW / 2, rows.merged + sh / 2 + 4, t(bi('скрыт', 'hidden')), 'dx-small dx-muted', 0, 'middle'));
    });
    // Beam
    if (st.beam && st.beam.layer && st.beam.layer !== 'volume') {
      const i = PATHS.indexOf(st.beam.path);
      const bx = colX(i) + colW / 2;
      g.append(el('beam', overlayScene, '', line([bx, rows.merged + sh - 12], [bx, rows[st.beam.layer] + 12], 'beam')));
    }
    // Copy-up: the file flies from its layer into the upper layer.
    if (st.copy) {
      const i = PATHS.indexOf(st.copy.path);
      const from: Pt = [colX(i), rows[st.copy.from]];
      const to: Pt = [colX(i), rows.upper];
      g.append(mover(from, to, v, rect(3, 12, colW - 6, sh - 24, 'chip-hit', 4), text(colW / 2, sh / 2 + 3, n ? SHORT(st.copy.path) : st.copy.path, 'dx-mono dx-small', 0, 'middle')));
      g.append(el('copy', overlayScene, '', text(n ? x0 + sheetW : x0 + sheetW + 10, rows.upper + (n ? -6 : 20), t(fmt(bi('скопировано {kb} КБ', 'copied {kb} KB'), { kb: nf(st.copy.kb) })), 'dx-small dx-errt', 0, n ? 'end' : 'start')));
    }
    // Volume
    const vx = n ? 12 : x0 + sheetW + 20, vy = n ? 430 : rows.merged, vw = n ? 170 : 150;
    const vol = el('volume', overlayScene, '', rect(vx, vy, vw, sh, 'sheet-vol', 4), text(vx + 8, vy - 6, t(bi('том /data', 'volume /data')), 'dx-small dx-muted'));
    if (fs.volume[VOL_FILE]) vol.append(rect(vx + 10, vy + 12, vw - 20, sh - 24, f.focus === 'volume' ? 'chip-hit' : 'chip', 4), text(vx + vw / 2, vy + sh / 2 + 4, VOL_FILE, 'dx-mono dx-small', 0, 'middle'));
    g.append(vol);
    // Second container
    if (st.second) {
      const sx = n ? 200 : x0 + sheetW + 20, sy = n ? 430 : rows.upper, sw = n ? 168 : 150;
      g.append(el('upper2', overlayScene, 'dx-pop', rect(sx, sy, sw, sh, 'sheet sheet-upper', 4),
        text(sx + 8, sy - 6, t(bi('контейнер 2: свой upper', 'container 2: own upper')), 'dx-small dx-muted'),
        text(sx + sw / 2, sy + sh / 2 + 4, t(bi('пусто', 'empty')), 'dx-small dx-muted', 0, 'middle')));
      if (!n) {
        for (const r of ['app', 'base'] as const) g.append(el(r, overlayScene, '', line([sx + sw / 2, sy + sh], [sx + sw / 2, rows[r] + sh / 2], 'wire-dash'), line([sx + sw / 2, rows[r] + sh / 2], [x0 + sheetW, rows[r] + sh / 2], 'wire-dash'),
          text(sx + sw / 2 + 6, rows[r] + sh / 2 - 4, t(bi('общий слой', 'shared layer')), 'dx-small dx-muted')));
      } else g.append(text(sx, sy + sh + 16, t(bi('те же слои app и base', 'the same app and base layers')), 'dx-small dx-muted'));
    }
  },
  below(f) {
    const fs = f.state.fs;
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Что лежит в каталогах на диске', 'What lies in the directories on disk'))),
      h('pre.dx-term', {}, [
        `# ls -l /c/upper    ${t(bi('(верхний слой)', '(upperdir)'))}`,
        ...(Object.keys(fs.upper).length ? Object.entries(fs.upper).map(([p, e]) => e.whiteout ? `c--------- 1 root root 0, 0 ${p}` : `-rw-r--r-- 1 root root ${e.size * 1024} ${p}`) : ['(empty)']),
        `# ls /c/merged    ${t(bi('(что видит контейнер)', '(what the container sees)'))}`,
        merged(fs).join('  '),
      ].join('\n')));
  },
  cardExtra(id, f, p, api) {
    if (!id.startsWith('f:')) return null;
    const path = id.slice(2);
    const there = lookup(f.state.fs, path) !== null;
    const add = (op: Op) => api.change({ kind: 'action', id: `${op}:${path}` }, { actions: `${p.actions};${op}:${path}` });
    return h('div.dx-card-acts', {},
      ...(there
        ? [h('button.btn.small', { type: 'button', onclick: () => add('read') }, t(bi('Прочитать', 'Read'))),
          h('button.btn.small', { type: 'button', onclick: () => add('modify') }, t(bi('Изменить', 'Change'))),
          h('button.btn.small', { type: 'button', onclick: () => add('delete') }, t(bi('Удалить', 'Delete')))]
        : [h('button.btn.small', { type: 'button', onclick: () => add('create') }, t(bi('Создать', 'Create')))]));
  },
};
