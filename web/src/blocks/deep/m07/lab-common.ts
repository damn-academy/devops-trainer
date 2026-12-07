// The frame of a practice lesson of module 7: the situation, the link back to
// its theory lesson, the cluster, the review.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { theory } from '../practice';
import { M, src } from './sources';

/** A practice lesson of module 7; `back` is the theory lesson it practises, linked right after the situation. */
export const lab = (id: string, title: [string, string], minutes: number, uses: string[], back: [string, string, string], sections: Lesson['sections']): Lesson => ({
  id,
  block: 'deep',
  title: bi(title[0], title[1]),
  introduces: [],
  uses,
  tier: 'core',
  minutes,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.rbac, M.vap, M.webhooks, M.pss, M.psa]),
  sections: [sections[0], theory(back[0], bi(back[1], back[2])), ...sections.slice(1)],
});
