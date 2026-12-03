// deep.d.mount-ns — two panels. Left: a new mount namespace starts as a copy
// of the host's tree; the propagation mode of the root (shared, private,
// slave — alternative layers) decides where a new mount appears. Right:
// chroot changes one process's root and leaves a way out; pivot_root swaps
// the root of the whole mount namespace, and after umount -l of put_old no
// host path is left (layer "after umount -l").

import type { DiagramSpec, Item } from './engine/types';
import { text } from './mount-ns.text';

const HX = 35;
const CX = 372;
const OW = 210;
const ROOT = { y: 130, h: 56 };
const NEW = { y: 260, h: 64 };
const MNT = { y: 380, h: 64 };

const items: Item[] = [
  // left panel: propagation
  { id: 'propPanel', kind: 'group', x: 10, y: 10, w: 600, h: 700, tone: 'neutral' },
  { id: 'hostNs', kind: 'group', x: 25, y: 80, w: 230, h: 390, tone: 'ns' },
  { id: 'contNs', kind: 'group', x: 360, y: 80, w: 235, h: 390, tone: 'ns' },
  { id: 'hRoot', x: HX, ...ROOT, w: OW, tone: 'store' },
  { id: 'hNew', x: HX, ...NEW, w: OW, tone: 'store', dashed: true },
  { id: 'hLeak', x: HX, ...MNT, w: OW, tone: 'err', dashed: true, layer: 'shared' },
  { id: 'hNoLeak', x: HX, ...MNT, w: OW, tone: 'neutral', dashed: true, notLayer: 'shared' },
  { id: 'cRootShared', x: CX, ...ROOT, w: OW, tone: 'store', layer: 'shared' },
  { id: 'cRootPrivate', x: CX, ...ROOT, w: OW, tone: 'store', layer: 'private' },
  { id: 'cRootSlave', x: CX, ...ROOT, w: OW, tone: 'store', layer: 'slave' },
  { id: 'cNewShared', x: CX, ...NEW, w: OW, tone: 'warn', dashed: true, layer: 'shared' },
  { id: 'cNewSlave', x: CX, ...NEW, w: OW, tone: 'ok', dashed: true, layer: 'slave' },
  { id: 'cNewPrivate', x: CX, ...NEW, w: OW, tone: 'neutral', dashed: true, layer: 'private' },
  { id: 'cMount', x: CX, ...MNT, w: OW, tone: 'store' },
  { id: 'findmnt', kind: 'chip', x: 25, y: 495, w: 570, h: 56, mono: true, tone: 'user' },
  { id: 'makePrivate', x: 25, y: 570, w: 280, h: 125, tone: 'process' },
  { id: 'k8sProp', x: 315, y: 570, w: 280, h: 125, tone: 'k8s' },

  { id: 'eCopy', kind: 'edge', from: 'hostNs', to: 'contNs', fromAt: [140, 80], via: [[140, 58], [477, 58]], toAt: [477, 80], labelAt: [310, 58], tone: 'ns' },
  { id: 'ePeerShared', kind: 'edge', from: 'hRoot', to: 'cRootShared', arrow: 'both', tone: 'warn', layer: 'shared' },
  { id: 'ePeerSlave', kind: 'edge', from: 'hRoot', to: 'cRootSlave', tone: 'ok', layer: 'slave' },
  { id: 'ePeerPrivate', kind: 'edge', from: 'hRoot', to: 'cRootPrivate', arrow: 'none', dashed: true, tone: 'neutral', layer: 'private' },
  { id: 'eNewShared', kind: 'edge', from: 'hNew', to: 'cNewShared', tone: 'warn', layer: 'shared' },
  { id: 'eNewSlave', kind: 'edge', from: 'hNew', to: 'cNewSlave', tone: 'ok', layer: 'slave' },
  { id: 'eNewPrivate', kind: 'edge', from: 'hNew', to: 'cNewPrivate', dashed: true, arrow: 'none', tone: 'neutral', layer: 'private' },
  { id: 'eLeak', kind: 'edge', from: 'cMount', to: 'hLeak', tone: 'err', layer: 'shared' },
  { id: 'eNoLeak', kind: 'edge', from: 'cMount', to: 'hNoLeak', dashed: true, arrow: 'none', tone: 'neutral', notLayer: 'shared' },

  // right panel: chroot and pivot_root
  { id: 'rootPanel', kind: 'group', x: 630, y: 10, w: 560, h: 700, tone: 'neutral' },
  { id: 'chroot', kind: 'group', x: 645, y: 60, w: 530, h: 260, tone: 'err' },
  { id: 'chHost', x: 660, y: 115, w: 200, h: 56, tone: 'store' },
  { id: 'chNew', x: 660, y: 205, w: 200, h: 56, tone: 'store' },
  { id: 'chProc', x: 950, y: 230, w: 210, h: 64, tone: 'process' },
  { id: 'eChInside', kind: 'edge', from: 'chHost', to: 'chNew', tone: 'store' },
  { id: 'eChRoot', kind: 'edge', from: 'chProc', to: 'chNew', tone: 'process' },
  { id: 'eChEscape', kind: 'edge', from: 'chProc', to: 'chHost', fromAt: [1055, 230], via: [[1055, 143]], toAt: [860, 143], tone: 'err', dashed: true },

  { id: 'pivot', kind: 'group', x: 645, y: 340, w: 530, h: 355, tone: 'ok' },
  { id: 's1', x: 660, y: 405, w: 230, h: 56, mono: true, tone: 'process' },
  { id: 's2', x: 660, y: 485, w: 230, h: 56, mono: true, tone: 'process' },
  { id: 's3', x: 660, y: 565, w: 230, h: 56, mono: true, tone: 'process' },
  { id: 'pvNew', x: 970, y: 400, w: 190, h: 70, tone: 'store' },
  { id: 'pvOld', x: 970, y: 510, w: 190, h: 70, tone: 'warn', dashed: true, notLayer: 'umounted' },
  { id: 'pvGone', x: 970, y: 510, w: 190, h: 70, tone: 'ok', dashed: true, layer: 'umounted' },
  { id: 'eS12', kind: 'edge', from: 's1', to: 's2', tone: 'process' },
  { id: 'eS23', kind: 'edge', from: 's2', to: 's3', tone: 'process' },
  { id: 'eNewRoot', kind: 'edge', from: 's2', to: 'pvNew', tone: 'store' },
  { id: 'ePutOld', kind: 'edge', from: 's2', to: 'pvOld', tone: 'warn', notLayer: 'umounted' },
  { id: 'eInside', kind: 'edge', from: 'pvNew', to: 'pvOld', tone: 'warn', notLayer: 'umounted' },
  { id: 'eUmount', kind: 'edge', from: 's3', to: 'pvGone', tone: 'ok', layer: 'umounted' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.mount-ns',
  title: { ru: 'Пространство имён монтирования и смена корня', en: 'The mount namespace and changing the root' },
  summary: {
    ru: 'Слева дерево монтирования хоста и его копия в новом пространстве. Переключатели shared, private и slave задают режим распространения корня копии и показывают, куда попадёт новое монтирование: с хоста в контейнер и из контейнера на хост. Справа два способа сменить корень: chroot, из которого можно выйти, и pivot_root, после которого старый корень отключают. Слой «После umount -l» показывает итог.',
    en: 'On the left, the host’s mount tree and its copy in a new namespace. The shared, private and slave buttons set the propagation mode of the copy’s root and show where a new mount ends up: from the host into the container and from the container onto the host. On the right, two ways to change the root: chroot, which can be escaped, and pivot_root, after which the old root is detached. The layer “After umount -l” shows the result.',
  },
  width: 1200,
  height: 720,
  layers: [
    { id: 'shared', label: { ru: 'Режим shared', en: 'shared mode' }, group: 'prop' },
    { id: 'private', label: { ru: 'Режим private', en: 'private mode' }, group: 'prop', on: true },
    { id: 'slave', label: { ru: 'Режим slave', en: 'slave mode' }, group: 'prop' },
    { id: 'umounted', label: { ru: 'После umount -l', en: 'After umount -l' } },
  ],
  items,
  text,
};
