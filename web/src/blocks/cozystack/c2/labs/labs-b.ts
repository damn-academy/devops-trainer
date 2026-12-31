// The labs of modules 5, 9 and 10 of the course C2 (the lab task «labs b»).

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { catalogLab } from './catalog';
import { clusterUpgradeLab } from './cluster-upgrade';
import { drainVmsLab } from './drain-vms';

export const LABS_B: CozyLab[] = [catalogLab, clusterUpgradeLab, drainVmsLab];
