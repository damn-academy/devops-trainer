// The labs of the course «Cozystack для команд приложений», keyed by id
// (c1.<slug>); the widget cozystack.lab looks them up together with C0's.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { changeApp } from './change-app';
import { clickhouseAnalytics } from './clickhouse-analytics';
import { dbExternal } from './db-external';
import { dbGit } from './db-git';
import { failoverService } from './failover-service';
import { frontCluster } from './front-cluster';
import { frontGit } from './front-git';
import { frontHttps } from './front-https';
import { loadAlert } from './load-alert';
import { mariadbBilling } from './mariadb-billing';
import { orderCluster } from './order-cluster';
import { ownTenant } from './own-tenant';
import { teamPasswords } from './team-passwords';
import { threeBroken } from './three-broken';
import { upgradeQuota } from './upgrade-quota';

export const C1_LABS: Record<string, CozyLab> = Object.fromEntries(
  [
    // Group a (modules 1–4).
    ownTenant, changeApp, upgradeQuota, teamPasswords, failoverService, mariadbBilling, clickhouseAnalytics,
    // Group c (modules 9–12).
    orderCluster,
    frontCluster,
    frontHttps,
    dbExternal,
    frontGit,
    dbGit,
    loadAlert,
    threeBroken,
  ].map((l) => [l.id, l]),
);
