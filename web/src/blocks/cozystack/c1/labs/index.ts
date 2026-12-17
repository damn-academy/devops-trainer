// The labs of the course «Cozystack для команд приложений», keyed by id
// (c1.<slug>); the widget cozystack.lab looks them up together with C0's.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { backupOrders } from './backup-orders';
import { billingExternal, billingVm } from './billing-vm';
import { bucketExports } from './bucket-exports';
import { kafkaEvents } from './kafka-events';
import { rabbitmqJobs } from './rabbitmq-jobs';
import { redisCache } from './redis-cache';
import { restoreOrders } from './restore-orders';

export const C1_LABS: Record<string, CozyLab> = Object.fromEntries(
  [
    // Labs of modules 5-8 (group b).
    redisCache, kafkaEvents, rabbitmqJobs, bucketExports, backupOrders, restoreOrders, billingVm, billingExternal,
  ].map((l) => [l.id, l]),
);
