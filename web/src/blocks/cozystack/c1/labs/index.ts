// The labs of the course «Cozystack для команд приложений», keyed by id
// (c1.<slug>); the widget cozystack.lab looks them up together with C0's.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { changeApp } from './change-app';
import { clickhouseAnalytics } from './clickhouse-analytics';
import { failoverService } from './failover-service';
import { mariadbBilling } from './mariadb-billing';
import { ownTenant } from './own-tenant';
import { teamPasswords } from './team-passwords';
import { upgradeQuota } from './upgrade-quota';

export const C1_LABS: Record<string, CozyLab> = Object.fromEntries(
  [
    // labs-a: modules 1-4
    ownTenant, changeApp, upgradeQuota, teamPasswords, failoverService, mariadbBilling, clickhouseAnalytics,
  ].map((l) => [l.id, l]),
);
