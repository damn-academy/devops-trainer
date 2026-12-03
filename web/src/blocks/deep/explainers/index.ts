// The explainers of the deep course, module 1 (theory at /deep). The block
// index of `deep` passes this list to defineModule({ explainers }).
import './explainers.css';
import type { ExplainerReg } from '../../../core/types';
import { register } from './kit';
import { mechanismsScene } from './mechanisms';
import { viewsScene } from './views';
import { nsTypesScene } from './nstypes';
import { stopScene } from './stop';
import { mountsScene } from './mounts';
import { overlayScene } from './overlay';
import { budgetScene, budgetMemScene, budgetCpuScene } from './budget';
import { cgTreeScene } from './cgtree';
import { packetScene } from './packet';
import { chainScene } from './chain';
import { gatewayScene } from './m05-gateway';

export const explainers: ExplainerReg[] = [
  register(mechanismsScene, ['deep.namespace', 'deep.cgroup', 'deep.capability']),
  register(viewsScene, ['deep.namespace']),
  register(nsTypesScene, ['deep.namespace', 'deep.pod']),
  register(stopScene, ['deep.zombie']),
  register(mountsScene, ['deep.pivot-root']),
  register(overlayScene, ['deep.overlayfs']),
  register(budgetScene, ['deep.cgroup']),
  register(budgetMemScene, ['deep.cgroup']),
  register(budgetCpuScene, ['deep.cgroup']),
  register(cgTreeScene, ['deep.cgroup', 'deep.kubelet']),
  register(packetScene, ['deep.veth', 'deep.bridge', 'deep.nat', 'deep.conntrack']),
  register(chainScene, ['deep.containerd', 'deep.runc', 'deep.cri']),
  register(gatewayScene, ['deep.gateway-api', 'deep.httproute']),
];
