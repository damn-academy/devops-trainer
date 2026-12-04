// The living models of module 8: the work queue that merges keys, one
// record in two versions of a kind, and the finalizer as a latch on
// deletion. The block index of `deep` adds them to its explainers.
import '../../explainers/explainers.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { queueScene } from './queue';
import { versionsScene } from './versions';
import { finalizerScene } from './finalizer';

export const M08_SCENES = [queueScene, versionsScene, finalizerScene];

export const m08Explainers: ExplainerReg[] = [
  register(queueScene, ['deep.work-queue', 'deep.informer']),
  register(versionsScene, ['deep.crd-version', 'deep.conversion-webhook', 'deep.pruning']),
  register(finalizerScene, ['deep.finalizer']),
];
