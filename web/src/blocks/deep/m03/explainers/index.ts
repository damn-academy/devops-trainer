// The living models of module 3 «Управляющий слой изнутри» (theory at
// /deep). Each scene uses the module-1 kit (../../explainers/kit) and the
// texts of ~/projects/damn-academy/deep/module-03/explainer-intros.ru.md.
// The block index of `deep` appends this list to defineModule({ explainers }).
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { requestScene } from './request';
import { revisionsScene } from './revisions';
import { quorumScene } from './quorum';
import { loopsScene } from './loops';
import { ownersScene } from './owners';
import { leaseScene } from './lease';
import { fieldsScene } from './fields';

export const m03Explainers: ExplainerReg[] = [
  register(requestScene, ['deep.apiserver', 'deep.kubectl']),
  register(revisionsScene, ['deep.resource-version', 'deep.watch', 'deep.compaction']),
  register(quorumScene, ['deep.quorum']),
  register(loopsScene, ['deep.k8s-controller', 'deep.reconcile', 'deep.kcm', 'deep.replicaset', 'deep.deployment']),
  register(ownersScene, ['deep.owner-reference', 'deep.gc']),
  register(leaseScene, ['deep.lease', 'deep.leader-election']),
  register(fieldsScene, ['deep.ssa', 'deep.managed-fields']),
];
