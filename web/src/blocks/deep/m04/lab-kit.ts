// Helpers shared by the labs of module 4 (deep.m04.lab-*).

import { bi } from '../../../core/i18n';
import type { Facts, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { live, obj, podsOf, ready } from './shared';

export const why = bi(
  'Лабораторная рассчитана на узлы модели с их именами и размерами; на настоящем кластере их число и размеры другие, и условие задачи там не воспроизводится.',
  'The lab is built for the model’s nodes with their names and sizes; a real cluster has other numbers and sizes, and the problem cannot be reproduced there.',
);
export const simOnly = (ts: Task[]): Task[] => ts.map((t) => ({ ...t, real: { simOnly: why, onServer: { simOnly: why } } }));
export const readyCount = (f: Facts, app: string) => podsOf(f, app).filter((p) => live(p) && ready(p)).length;
export const dep = (f: Facts, name: string) => obj(f, 'Deployment', name);
export const tpl = (f: Facts, name: string): Obj | undefined => dep(f, name)?.spec?.template?.spec;
