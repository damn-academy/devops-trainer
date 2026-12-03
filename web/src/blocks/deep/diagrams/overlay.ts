// deep.d.overlay — the root of a container cut open: the merged view on top,
// the container's upperdir and workdir, the image layers app and base below.
// Columns are files; an arrow from a file in merged goes to the layer it is
// read from. Copy-up, whiteout (char 0:0) and an opaque directory are shown in
// place; /data is a volume bound past overlayfs. A layer adds a second
// container from the same image, sharing the lower layers.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './overlay.text';

const COLX = (i: number) => 232 + i * 137;
const CW = 129;
const Y = { merged: 82, upper: 200, work: 266, app: 404, base: 470, c2: 604 };
const H = 54;

const chip = (id: string, col: number, row: keyof typeof Y, extra: Partial<Item> = {}): Item => ({ id, kind: 'chip', x: COLX(col), y: Y[row], w: CW, h: row === 'work' ? 48 : H, mono: true, tone: row === 'merged' ? 'user' : 'store', ...extra }) as Item;

const items: Item[] = [
  { id: 'gContainer', kind: 'group', x: 4, y: 160, w: 1192, h: 164, tone: 'process' },
  { id: 'gImage', kind: 'group', x: 4, y: 364, w: 1048, h: 170, tone: 'store' },
  { id: 'gSecond', kind: 'group', x: 4, y: 564, w: 470, h: 104, tone: 'process', layer: 'second' },

  { id: 'mountCmd', x: 10, y: 14, w: 1180, h: 42, mono: true, tone: 'kernel' },

  { id: 'lMerged', x: 10, y: Y.merged, w: 205, h: H, mono: true, tone: 'user' },
  { id: 'lUpper', x: 10, y: Y.upper, w: 205, h: H, mono: true, tone: 'store' },
  { id: 'lWork', x: 10, y: Y.work, w: 205, h: 48, mono: true, tone: 'store' },
  { id: 'lApp', x: 10, y: Y.app, w: 205, h: H, mono: true, tone: 'store' },
  { id: 'lBase', x: 10, y: Y.base, w: 205, h: H, mono: true, tone: 'store' },

  // merged view: what the container sees
  chip('m0', 0, 'merged'),
  chip('m1', 1, 'merged'),
  chip('m2', 2, 'merged', { dashed: true }),
  chip('m3', 3, 'merged'),
  chip('m4', 4, 'merged'),
  chip('m5', 5, 'merged'),
  chip('m6', 6, 'merged'),
  // upperdir
  chip('u1', 1, 'upper'),
  chip('u2', 2, 'upper', { tone: 'err' }),
  chip('u4', 4, 'upper'),
  chip('u5', 5, 'upper', { tone: 'warn' }),
  // lowerdir app, base
  chip('a1', 1, 'app'),
  chip('a3', 3, 'app'),
  chip('b0', 0, 'base'),
  chip('b1', 1, 'base'),
  chip('b2', 2, 'base'),
  chip('b5', 5, 'base'),
  // the volume on the host
  { id: 'vol', x: COLX(6) + 6, y: Y.base, w: CW, h: H, mono: true, tone: 'store' },

  // read paths: from the merged view down to the layer the file comes from
  { id: 'r0', kind: 'edge', from: 'm0', to: 'b0', labelAt: [COLX(0) + CW / 2, 344] },
  { id: 'r1', kind: 'edge', from: 'm1', to: 'u1' },
  { id: 'r2', kind: 'edge', from: 'm2', to: 'u2', tone: 'err' },
  { id: 'r3', kind: 'edge', from: 'm3', to: 'a3', labelAt: [COLX(3) + CW / 2, 344] },
  { id: 'r4', kind: 'edge', from: 'm4', to: 'u4' },
  { id: 'r5', kind: 'edge', from: 'm5', to: 'u5', tone: 'warn' },
  { id: 'r6', kind: 'edge', from: 'm6', to: 'vol', labelAt: [COLX(6) + CW / 2, 344] },
  // copy-up of /etc/motd from the app layer
  { id: 'copyUp', kind: 'edge', from: 'a1', to: 'u1', labelAt: [COLX(1) + CW / 2, 344] },

  // the second container from the same image
  { id: 'c2m', x: 14, y: Y.c2 + 4, w: 190, h: 50, mono: true, tone: 'user', layer: 'second' },
  { id: 'c2u', x: 280, y: Y.c2 + 4, w: 180, h: 50, mono: true, tone: 'store', layer: 'second' },
  { id: 'c2toU', kind: 'edge', from: 'c2m', to: 'c2u', layer: 'second' },
  { id: 'c2toBase', kind: 'edge', from: 'c2m', to: 'lBase', fromAt: [80, Y.c2 + 4], toAt: [80, Y.base + H], labelAt: [80, 549], layer: 'second' },
  { id: 'c2toApp', kind: 'edge', from: 'c2m', to: 'lApp', fromAt: [190, Y.c2 + 4], via: [[190, 549], [223, 549], [223, Y.app + H / 2]], toAt: [215, Y.app + H / 2], labelAt: [223, 560], layer: 'second' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.overlay',
  title: { ru: 'Корень контейнера на overlayfs в разрезе', en: 'A container root on overlayfs, cut open' },
  summary: {
    ru: 'Строки — каталоги монтирования overlayfs: сверху merged, который видит контейнер, ниже верхний слой контейнера и слои образа. Столбцы — файлы. Стрелка от файла в merged ведёт в тот слой, из которого overlayfs его отдаёт.',
    en: 'Rows are the directories of the overlayfs mount: merged at the top, which the container sees, then the container’s upper layer and the image layers. Columns are files. An arrow from a file in merged leads to the layer overlayfs serves it from.',
  },
  width: 1200,
  height: 680,
  layers: [{ id: 'second', label: { ru: 'Второй контейнер из того же образа', en: 'A second container from the same image' } }],
  items,
  text,
};
