// deep.d.process-ns — a process from the kernel's side: task_struct → nsproxy
// (and cred → user_ns) → namespace objects, with the /proc/<pid>/ns links.
// Two processes: a host shell and a container's nginx; they share the time
// and user namespaces and have their own of the other six.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './process-ns.text';

/** Rows top to bottom; the last one goes through cred, the rest through nsproxy. */
export const ROWS = ['uts', 'ipc', 'mnt', 'pid', 'net', 'cgroup', 'time', 'user'] as const;
/** Namespaces the container shares with the host (Docker creates no time or user namespace by default). */
const SHARED = new Set(['time', 'user']);

const Y0 = 175;
const PITCH = 63;
const RH = 58;
const rowY = (i: number) => Y0 + i * PITCH;
const rowMid = (i: number) => rowY(i) + RH / 2;

const items: Item[] = [
  // frames
  { id: 'grpA', kind: 'group', x: 4, y: 10, w: 282, h: 676, tone: 'process' },
  { id: 'grpB', kind: 'group', x: 914, y: 10, w: 282, h: 676, tone: 'process' },
  { id: 'grpHostNs', kind: 'group', x: 438, y: 98, w: 160, h: 588, tone: 'ns' },
  { id: 'grpContNs', kind: 'group', x: 602, y: 98, w: 160, h: 588, tone: 'ns' },
  // process A (host shell)
  { id: 'taskA', x: 113, y: 66, w: 167, h: 46, tone: 'kernel', mono: true },
  { id: 'procA', kind: 'note', x: 8, y: 124, w: 150, h: 30, mono: true, tone: 'user' },
  { id: 'nsproxyA', x: 180, y: rowY(0), w: 100, h: rowY(6) + RH - rowY(0), tone: 'kernel', mono: true },
  { id: 'credA', x: 180, y: rowY(7), w: 100, h: RH, tone: 'kernel', mono: true },
  // process B (container nginx)
  { id: 'taskB', x: 920, y: 66, w: 167, h: 46, tone: 'kernel', mono: true },
  { id: 'procB', kind: 'note', x: 1042, y: 124, w: 150, h: 30, mono: true, tone: 'user' },
  { id: 'nsproxyB', x: 920, y: rowY(0), w: 100, h: rowY(6) + RH - rowY(0), tone: 'kernel', mono: true },
  { id: 'credB', x: 920, y: rowY(7), w: 100, h: RH, tone: 'kernel', mono: true },
  // the pointers task_struct → nsproxy and task_struct → cred
  { id: 'eNsproxyA', kind: 'edge', from: 'taskA', to: 'nsproxyA', tone: 'kernel', mono: true },
  { id: 'eCredA', kind: 'edge', from: 'taskA', to: 'credA', fromAt: [173, 112], via: [[173, rowMid(7)]], toAt: [180, rowMid(7)], labelAt: [173, 164], tone: 'kernel', mono: true },
  { id: 'eNsproxyB', kind: 'edge', from: 'taskB', to: 'nsproxyB', tone: 'kernel', mono: true },
  { id: 'eCredB', kind: 'edge', from: 'taskB', to: 'credB', fromAt: [1026, 112], via: [[1026, rowMid(7)]], toAt: [1020, rowMid(7)], labelAt: [1026, 164], tone: 'kernel', mono: true },
  // bottom: the tools that read and use these links
  { id: 'nsfs', x: 8, y: 702, w: 370, h: 64, tone: 'kernel' },
  { id: 'setns', x: 415, y: 702, w: 370, h: 64, tone: 'process' },
  { id: 'lsns', x: 822, y: 702, w: 370, h: 64, tone: 'process' },
];

ROWS.forEach((ns, i) => {
  const y = rowY(i);
  const holderA = ns === 'user' ? 'credA' : 'nsproxyA';
  const holderB = ns === 'user' ? 'credB' : 'nsproxyB';
  items.push(
    { id: `linkA.${ns}`, kind: 'chip', x: 8, y, w: 160, h: RH, mono: true, tone: 'user' },
    { id: `linkB.${ns}`, kind: 'chip', x: 1032, y, w: 160, h: RH, mono: true, tone: 'user' },
    { id: `host.${ns}`, x: 444, y, w: 150, h: RH, mono: true, tone: 'ns' },
    { id: `ptrA.${ns}`, kind: 'edge', from: holderA, to: `host.${ns}`, fromAt: [280, rowMid(i)], toAt: [444, rowMid(i)], tone: 'kernel' },
  );
  if (SHARED.has(ns)) {
    items.push({ id: `ptrB.${ns}`, kind: 'edge', from: holderB, to: `host.${ns}`, fromAt: [920, rowMid(i)], toAt: [594, rowMid(i)], labelAt: [838, rowMid(i)], tone: 'kernel' });
  } else {
    items.push(
      { id: `cont.${ns}`, x: 607, y, w: 150, h: RH, mono: true, tone: 'ns' },
      { id: `ptrB.${ns}`, kind: 'edge', from: holderB, to: `cont.${ns}`, fromAt: [920, rowMid(i)], toAt: [757, rowMid(i)], tone: 'kernel' },
    );
  }
});

export const spec: DiagramSpec = {
  id: 'deep.d.process-ns',
  title: { ru: 'Процесс и его пространства имён в ядре', en: 'A process and its namespaces inside the kernel' },
  summary: {
    ru: 'Слева процесс оболочки на хосте, справа процесс nginx в контейнере. От структуры task_struct каждого процесса идут ссылки через nsproxy и cred к объектам пространств имён посередине. Номер в скобках у ссылок /proc/<pid>/ns совпадает с номером объекта, и по нему видно, какие пространства у процессов общие.',
    en: 'On the left, a shell on the host; on the right, nginx in a container. From each process’s task_struct, pointers go through nsproxy and cred to the namespace objects in the middle. The number in brackets on each /proc/<pid>/ns link is the number of the object, and it shows which namespaces the two processes share.',
  },
  width: 1200,
  height: 780,
  items,
  text,
};
