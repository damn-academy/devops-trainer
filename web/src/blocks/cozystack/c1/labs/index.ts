// The labs of the course «Cozystack для команд приложений», keyed by id
// (c1.<slug>); the widget cozystack.lab looks them up together with C0's.

import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { FINAL_LABS } from './final';
import { dbExternal } from './db-external';
import { dbGit } from './db-git';
import { frontCluster } from './front-cluster';
import { frontGit } from './front-git';
import { frontHttps } from './front-https';
import { loadAlert } from './load-alert';
import { threeBroken } from './three-broken';
import { orderCluster } from './order-cluster';

export const C1_LABS: Record<string, CozyLab> = {
  ...Object.fromEntries(
  [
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
  ),
  // The capstone and the exam platform (final.ts).
  ...FINAL_LABS,
};
