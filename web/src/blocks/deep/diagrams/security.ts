// deep.d.security — the checks a system call from a container passes on its
// way to a kernel object, Docker's default 14 capabilities, no_new_privs, and
// a layer showing what `privileged: true` takes away.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './security.text';

export const CAPS = ['CHOWN', 'DAC_OVERRIDE', 'FSETID', 'FOWNER', 'MKNOD', 'NET_RAW', 'SETGID', 'SETUID', 'SETFCAP', 'SETPCAP', 'NET_BIND_SERVICE', 'SYS_CHROOT', 'KILL', 'AUDIT_WRITE'] as const;

/** The bands top to bottom: [id, y]. */
const BANDS: [string, number][] = [
  ['seccomp', 100],
  ['caps', 208],
  ['userns', 316],
  ['lsm', 424],
  ['masked', 532],
];
const BH = 74;
const CX = [56, 296, 536];
const CW = 220;

const items: Item[] = [
  { id: 'proc', x: 40, y: 14, w: 730, h: 52, tone: 'process' },
  { id: 'object', x: 40, y: 640, w: 730, h: 56, tone: 'kernel' },
  { id: 'capsGroup', kind: 'group', x: 830, y: 14, w: 356, h: 316, tone: 'sec' },
  { id: 'nnp', x: 830, y: 350, w: 356, h: 62, tone: 'sec' },
  { id: 'privAll', kind: 'chip', x: 838, y: 420, w: 340, h: 30, mono: true, tone: 'err', layer: 'priv' },
  { id: 'eExec', kind: 'edge', from: 'proc', to: 'nnp', fromAt: [770, 40], via: [[800, 40], [800, 381]], toAt: [830, 381], labelAt: [800, 300] },
];

BANDS.forEach(([b, y]) => {
  items.push({ id: `band.${b}`, kind: 'group', x: 40, y, w: 730, h: BH, tone: 'sec' });
  for (let i = 0; i < 3; i++) {
    const id = `${b}.${i}`;
    // the userns band does not change with privileged
    if (b === 'userns') items.push({ id, kind: 'chip', x: CX[i], y: y + 34, w: CW, h: 30, mono: true, tone: 'sec' });
    else {
      items.push({ id, kind: 'chip', x: CX[i], y: y + 34, w: CW, h: 30, mono: true, tone: 'sec', notLayer: 'priv' });
      items.push({ id: `${id}.priv`, kind: 'chip', x: CX[i], y: y + 34, w: CW, h: 30, mono: true, tone: 'err', layer: 'priv', dashed: true });
    }
  }
});

const chain = ['proc', ...BANDS.map(([b]) => `band.${b}`), 'object'];
for (let i = 0; i < chain.length - 1; i++) {
  items.push({ id: `step${i}`, kind: 'edge', from: chain[i], to: chain[i + 1], fromAt: [405, i === 0 ? 66 : BANDS[i - 1][1] + BH], toAt: [405, i < BANDS.length ? BANDS[i][1] : 640] });
}

CAPS.forEach((c, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  items.push({ id: `cap.${c}`, kind: 'chip', x: 838 + col * 172, y: 62 + row * 37, w: 168, h: 30, mono: true, tone: 'sec' });
});

export const spec: DiagramSpec = {
  id: 'deep.d.security',
  title: { ru: 'Какие проверки проходит системный вызов из контейнера', en: 'The checks a system call from a container passes' },
  summary: {
    ru: 'Сверху процесс контейнера, который делает системный вызов, снизу объект ядра, к которому он обращается. Полосы между ними — проверки по порядку: фильтр seccomp, полномочия, пространство имён USER, модуль безопасности и скрытые пути. Справа четырнадцать полномочий, которые Docker оставляет по умолчанию. Переключатель «privileged» показывает, что снимает привилегированный режим.',
    en: 'At the top, the container process making a system call; at the bottom, the kernel object it reaches for. The bands between them are the checks in order: the seccomp filter, capabilities, the USER namespace, the security module and the masked paths. On the right, the fourteen capabilities Docker keeps by default. The “privileged” switch shows what privileged mode removes.',
  },
  width: 1200,
  height: 710,
  layers: [{ id: 'priv', label: { ru: 'privileged: true', en: 'privileged: true' } }],
  items,
  text,
};
