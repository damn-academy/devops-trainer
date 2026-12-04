// The living models of the deep course, module 9 (the node and the cluster's
// life: heartbeat, version skew, etcd snapshot, certificates, replacement).
import '../../explainers/explainers.css';
import './m09.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { heartbeatScene } from './heartbeat';
import { skewScene } from './skew';
import { snapshotScene } from './snapshot';
import { certsScene } from './certs';
import { replaceScene } from './replace';

export const M09_SCENES = [heartbeatScene, skewScene, snapshotScene, certsScene, replaceScene];

export const M09_EXPLAINERS: ExplainerReg[] = [
  register(heartbeatScene, ['deep.kubelet']),
  register(skewScene, ['deep.kubelet']),
  register(snapshotScene),
  register(certsScene, ['deep.kubelet']),
  register(replaceScene, ['deep.kubelet']),
];
