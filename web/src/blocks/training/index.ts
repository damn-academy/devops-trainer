// Hidden course «Тренажёр Kubernetes Deep Dive»: the tasks of module 1 of
// the course `deep` again, each lesson's goals from scratch on a fresh real
// machine (widget linux.lab, profile lab-deep), the hand-made container and
// the six homework labs. Reachable by #/course/training until release.

import { defineModule } from '../../core/define';
import { bi } from '../../core/i18n';
import type { Block, CourseModule, Lesson } from '../../core/types';
import { S } from '../deep/sources';
import { tIntro } from './t-intro';
import { tNs } from './t-ns';
import { tPid1 } from './t-pid1';
import { tRootfs } from './t-rootfs';
import { tBoundaries } from './t-boundaries';
import { tCgroups } from './t-cgroups';
import { tNet } from './t-net';
import { tRuntime } from './t-runtime';
import { tHardening } from './t-hardening';
import { tByHand } from './t-by-hand';
import { hwScript } from './hw-script';
import { hwPod } from './hw-pod';
import { hwNetdebug } from './hw-netdebug';
import { hwOom } from './hw-oom';
import { hwInit } from './hw-init';
import { hwLayers } from './hw-layers';
import { M05_HOMEWORK, M05_TRAINING } from './m05';

export const TRAINING_TASKS: Lesson[] = [tIntro, tNs, tPid1, tRootfs, tCgroups, tNet, tBoundaries, tRuntime, tHardening, tByHand];
export const TRAINING_HOMEWORK: Lesson[] = [hwScript, hwPod, hwNetdebug, hwOom, hwInit, hwLayers];

export const TRAINING_MODULES: CourseModule[] = [
  { title: bi('Задания к модулю 1', 'Tasks for module 1'), lessons: TRAINING_TASKS.map((l) => l.id) },
  { title: bi('Домашние лабораторные', 'Homework labs'), lessons: TRAINING_HOMEWORK.map((l) => l.id) },
  { title: bi('Задания к модулю 5', 'Tasks for module 5'), lessons: M05_TRAINING.map((l) => l.id) },
  { title: bi('Домашние лабораторные модуля 5', 'Homework labs of module 5'), lessons: M05_HOMEWORK.map((l) => l.id) },
];

const LESSONS = [...TRAINING_TASKS, ...TRAINING_HOMEWORK, ...M05_TRAINING, ...M05_HOMEWORK];

const block: Block = {
  id: 'training',
  order: 1011,
  hidden: true,
  title: bi('Тренажёр Kubernetes Deep Dive', 'Kubernetes Deep Dive trainer'),
  summary: bi(
    'Самостоятельные практические задания. У каждой лабораторной есть условие, которое описывает результат, но не шаги, и проверка, которая читает состояние машины, как скрипт `check.sh`.',
    'Practical tasks to do on your own. Every lab has a statement that describes the result but not the steps, and a check that reads the state of the machine, like a `check.sh` script.',
  ),
  checklistStep: null,
  levels: {
    beginner: bi('Работаете с Linux и запускали контейнеры в Docker', 'You work with Linux and have run containers in Docker'),
    intermediate: bi('Пользуетесь Docker и Kubernetes каждый день', 'You use Docker and Kubernetes every day'),
    experienced: bi('Разбираете неисправности контейнеров на узлах кластера', 'You debug container faults on cluster nodes'),
  },
  modules: TRAINING_MODULES,
  lessons: LESSONS.map((l) => l.id),
  requires: ['deep'],
  sources: { en: [S.namespaces, S.cgroupV2, S.ociRuntime, S.runc], ru: [S.ruNamespacesWiki, S.ruCgroupsWiki, S.namespaces, S.cgroupV2] },
  placement: [],
};

export default defineModule({ blocks: [block], lessons: LESSONS });
