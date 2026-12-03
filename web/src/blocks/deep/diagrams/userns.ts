// deep.d.userns — two rulers of user ids: inside the container's USER
// namespace and on the host, joined by uid_map; what root inside can and
// cannot do. A layer shows the `unshare --map-root-user` case (0 1000 1).

import type { DiagramSpec, Item } from './engine/types';
import { text } from './userns.text';

const items: Item[] = [
  // inside
  { id: 'inside', kind: 'group', x: 40, y: 14, w: 680, h: 150, tone: 'ns' },
  { id: 'rulerIn', x: 60, y: 62, w: 640, h: 40, tone: 'ns', notLayer: 'unshare' },
  { id: 'rulerInU', x: 60, y: 62, w: 640, h: 40, tone: 'ns', layer: 'unshare' },
  { id: 'in0', kind: 'chip', x: 60, y: 116, w: 130, h: 30, mono: true, tone: 'ns' },
  { id: 'nobody', kind: 'chip', x: 210, y: 116, w: 340, h: 30, mono: true, tone: 'neutral' },
  { id: 'inMax', kind: 'chip', x: 570, y: 116, w: 130, h: 30, mono: true, tone: 'ns', notLayer: 'unshare' },
  // map files
  { id: 'uidmap', x: 760, y: 14, w: 400, h: 70, tone: 'user', mono: true, notLayer: 'unshare' },
  { id: 'uidmapU', x: 760, y: 14, w: 400, h: 70, tone: 'user', mono: true, layer: 'unshare' },
  { id: 'gidmap', x: 760, y: 96, w: 400, h: 70, tone: 'user', mono: true, notLayer: 'unshare' },
  { id: 'gidmapU', x: 760, y: 96, w: 400, h: 70, tone: 'user', mono: true, layer: 'unshare' },
  { id: 'hostUsers', kind: 'chip', x: 760, y: 178, w: 400, h: 30, mono: true, tone: 'k8s', notLayer: 'unshare' },
  { id: 'unshareCmd', kind: 'chip', x: 760, y: 178, w: 400, h: 30, mono: true, tone: 'process', layer: 'unshare' },
  // host
  { id: 'host', kind: 'group', x: 40, y: 228, w: 1120, h: 130, tone: 'user' },
  { id: 'root0', kind: 'chip', x: 60, y: 266, w: 150, h: 30, mono: true, tone: 'user' },
  { id: 'eve1000', kind: 'chip', x: 220, y: 266, w: 150, h: 30, mono: true, tone: 'user', layer: 'unshare' },
  { id: 'out100000', kind: 'chip', x: 400, y: 266, w: 130, h: 30, mono: true, tone: 'ns', notLayer: 'unshare' },
  { id: 'out165535', kind: 'chip', x: 640, y: 266, w: 130, h: 30, mono: true, tone: 'ns', notLayer: 'unshare' },
  { id: 'seg0', x: 60, y: 306, w: 330, h: 40, tone: 'user' },
  { id: 'seg1', x: 400, y: 306, w: 370, h: 40, tone: 'ns', notLayer: 'unshare' },
  { id: 'seg2', x: 780, y: 306, w: 360, h: 40, tone: 'user' },
  { id: 'mapLow', kind: 'edge', from: 'in0', to: 'out100000', notLayer: 'unshare', tone: 'ns', labelAt: [300, 212] },
  { id: 'mapHigh', kind: 'edge', from: 'inMax', to: 'out165535', notLayer: 'unshare', tone: 'ns', labelAt: [670, 212] },
  { id: 'mapEve', kind: 'edge', from: 'in0', to: 'eve1000', layer: 'unshare', tone: 'ns', labelAt: [217, 212] },
  // what root inside can and cannot do
  { id: 'can', kind: 'group', x: 40, y: 384, w: 550, h: 296, tone: 'ok' },
  { id: 'cannot', kind: 'group', x: 610, y: 384, w: 550, h: 296, tone: 'err' },
];

['can', 'cannot'].forEach((g, gi) => {
  for (let i = 0; i < 4; i++) items.push({ id: `${g}.${i}`, kind: 'cell', x: 56 + gi * 570, y: 422 + i * 64, w: 518, h: 56, tone: gi ? 'err' : 'ok' });
});

export const spec: DiagramSpec = {
  id: 'deep.d.userns',
  title: { ru: 'Пространство имён USER: номера внутри и снаружи', en: 'The USER namespace: ids inside and outside' },
  summary: {
    ru: 'Вверху номера пользователей внутри контейнера, посередине номера на хосте. Линии показывают, как файл uid_map отображает один диапазон на другой. Внизу то, что root внутри может и чего не может. Переключатель показывает случай unshare --map-root-user, когда отображён один номер.',
    en: 'At the top, user ids inside the container; in the middle, ids on the host. The lines show how the uid_map file maps one range onto the other. At the bottom, what root inside can and cannot do. The switch shows the unshare --map-root-user case, where a single id is mapped.',
  },
  width: 1200,
  height: 700,
  layers: [{ id: 'unshare', label: { ru: 'unshare --map-root-user от eve', en: 'unshare --map-root-user as eve' } }],
  items,
  text,
};
