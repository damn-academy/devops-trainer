// The labs of modules 1–4 and 6 of the course C2 (the lab task «labs a»).

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { backupPolicy } from './backup-policy';
import { offboard } from './offboard';
import { onboardTeam } from './onboard-team';
import { quotaTickets } from './quota-tickets';
import { restoreDeleted } from './restore-deleted';
import { stuckPackage } from './stuck-package';
import { tenantTree } from './tenant-tree';
import { traceApp } from './trace-app';

export const LABS_A: CozyLab[] = [traceApp, stuckPackage, tenantTree, offboard, quotaTickets, onboardTeam, backupPolicy, restoreDeleted];
