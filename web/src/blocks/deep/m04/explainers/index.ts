// Living models of module 4 «Нагрузки и планирование» of the deep course.
// The block index of `deep` adds `explainersM04` to the module-1 list.
import '../../explainers/explainers.css';
import './m04.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { tetrisScene } from './tetris';
import { drainScene } from './drain';
import { pressureScene } from './pressure';

export const explainersM04: ExplainerReg[] = [
  register(tetrisScene, ['deep.pod-affinity', 'deep.topology-spread', 'deep.priority-class', 'deep.preemption', 'deep.filter-score']),
  register(drainScene, ['deep.pdb', 'deep.drain', 'deep.eviction-api']),
  register(pressureScene, ['deep.node-pressure', 'deep.qos', 'deep.kubelet', 'deep.cgroup']),
];
