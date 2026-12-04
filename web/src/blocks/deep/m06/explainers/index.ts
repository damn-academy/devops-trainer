// Living models of module 6 «Хранение данных и резервные копии» of the deep
// course. The block index of `deep` adds `explainersM06` to the module-1 list.
import '../../explainers/explainers.css';
import './m06.css';
import type { ExplainerReg } from '../../../../core/types';
import { register } from '../../explainers/kit';
import { topologyScene } from './topology';
import { flashScene } from './flash';
import { backupScene } from './backup';

export const explainersM06: ExplainerReg[] = [
  register(topologyScene, ['deep.volume-topology', 'deep.wffc', 'deep.pv', 'deep.pvc', 'deep.storageclass', 'deep.provisioner']),
  register(flashScene, ['deep.volume-snapshot', 'deep.group-snapshot', 'deep.crash-consistent']),
  register(backupScene, ['deep.velero', 'deep.backup-location', 'deep.fs-backup', 'deep.reclaim-policy']),
];
