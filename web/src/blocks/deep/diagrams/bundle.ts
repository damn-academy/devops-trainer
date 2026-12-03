// deep.d.bundle — an OCI bundle: the sections of config.json (values from
// `runc spec`), each joined to the kernel mechanism runc configures with it.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './bundle.text';

export const ROWS = ['args', 'user', 'terminal', 'caps', 'nnp', 'rlimits', 'root', 'hostname', 'mounts', 'ns', 'uidmap', 'resources', 'seccomp', 'masked'] as const;

const Y0 = 104;
const PITCH = 46;
const RH = 38;
const rowY = (i: number) => Y0 + i * PITCH;

const items: Item[] = [
  { id: 'bundleDir', kind: 'group', x: 10, y: 10, w: 470, h: 746, tone: 'store' },
  { id: 'rootfs', kind: 'chip', x: 300, y: 18, w: 170, h: 30, mono: true, tone: 'store' },
  { id: 'config', kind: 'group', x: 22, y: 58, w: 446, h: 690, tone: 'user' },
  { id: 'kernel', kind: 'group', x: 760, y: 58, w: 430, h: 690, tone: 'kernel' },
];

ROWS.forEach((r, i) => {
  const y = rowY(i);
  items.push(
    { id: `f.${r}`, x: 34, y, w: 422, h: RH, mono: true, tone: 'user', align: 'left' },
    { id: `k.${r}`, x: 772, y, w: 406, h: RH, tone: 'kernel', align: 'left' },
    { id: `e.${r}`, kind: 'edge', from: `f.${r}`, to: `k.${r}`, tone: 'kernel' },
  );
});

export const spec: DiagramSpec = {
  id: 'deep.d.bundle',
  title: { ru: 'Бандл OCI: что runc делает по config.json', en: 'An OCI bundle: what runc does from config.json' },
  summary: {
    ru: 'Слева каталог бандла: файл config.json по разделам и корень rootfs. Справа механизмы ядра, которые runc настраивает по каждому разделу. На линии написано значение, которое создаёт команда runc spec.',
    en: 'On the left, the bundle directory: config.json section by section, and the rootfs root. On the right, the kernel mechanisms runc sets up from each section. Each line carries the value that runc spec writes.',
  },
  width: 1200,
  height: 760,
  items,
  text,
};
