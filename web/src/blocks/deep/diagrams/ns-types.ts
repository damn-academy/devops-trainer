// deep.d.ns-types — the eight namespace types as a table: what each one
// separates, what a process sees inside and from the host, the unshare
// option, the clone flag and what Kubernetes does with it.

import type { DiagramSpec, Item } from './engine/types';
import { COLS, ROWS, text } from './ns-types.text';

const X0 = 10;
const WIDTHS = [130, 232, 184, 184, 120, 150, 180];
const HEAD_H = 50;
const ROW_H = 70;
const Y0 = 10;

const colX = (c: number) => X0 + WIDTHS.slice(0, c).reduce((a, b) => a + b, 0);

const items: Item[] = [];
COLS.forEach((col, c) => items.push({ id: `col.${col}`, kind: 'head', x: colX(c), y: Y0, w: WIDTHS[c], h: HEAD_H, tone: 'neutral' }));
ROWS.forEach((row, r) => {
  const y = Y0 + HEAD_H + r * ROW_H;
  COLS.forEach((col, c) => {
    if (c === 0) items.push({ id: `row.${row}`, kind: 'head', x: colX(0), y, w: WIDTHS[0], h: ROW_H, tone: 'ns' });
    else items.push({ id: `${row}.${col}`, kind: 'cell', x: colX(c), y, w: WIDTHS[c], h: ROW_H, mono: col === 'unshare' || col === 'flag' });
  });
});

export const spec: DiagramSpec = {
  id: 'deep.d.ns-types',
  title: { ru: 'Восемь типов пространств имён', en: 'The eight namespace types' },
  summary: {
    ru: 'Каждая строка — один тип пространства имён: что он отделяет, что видит процесс внутри и что видно о том же процессе с хоста, как создать такое пространство командой unshare и системным вызовом, и что с ним делает Kubernetes. Щелчок по любой ячейке открывает карточку её строки.',
    en: 'Each row is one namespace type: what it separates, what a process sees inside and what the host sees about the same process, how to create it with the unshare command and the system call, and what Kubernetes does with it. Clicking any cell opens the card of its row.',
  },
  width: 1200,
  height: Y0 + HEAD_H + ROWS.length * ROW_H + 10,
  items,
  text,
};
