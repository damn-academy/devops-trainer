// The living models of module 10: the hash avalanche along an image's digest
// chain and the registry as a warehouse where labels move and fingerprints do
// not. The block index of `deep` adds them to its explainers.
import '../../explainers/explainers.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { chainScene } from './chain';
import { storeScene } from './store';

export const M10_SCENES = [chainScene, storeScene];

export const m10Explainers: ExplainerReg[] = [
  register(chainScene, ['deep.digest', 'deep.oci-manifest']),
  register(storeScene, ['deep.registry', 'deep.digest']),
];
