// Presenter layer of lesson deep.drain (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const DRAIN_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 2 },
  'try-drain': {
    minutes: 11,
    note: bi('Пока идёт `kubectl drain`, обратите внимание группы на строки `error when evicting … will retry after 5s`: это бюджет отвечает отказом 429.', 'While `kubectl drain` runs, point the group to the lines `error when evicting … will retry after 5s`: this is the budget refusing with 429.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `pdb`: `kubectl delete pdb web`; `kubectl create pdb web --selector=app=web --max-unavailable=1`; `drain`: `kubectl drain worker-1 --ignore-daemonsets`; `uncordon`: `kubectl uncordon worker-1`', 'The reference solution (any other with the same result counts too): `pdb`: `kubectl delete pdb web`; `kubectl create pdb web --selector=app=web --max-unavailable=1`; `drain`: `kubectl drain worker-1 --ignore-daemonsets`; `uncordon`: `kubectl uncordon worker-1`'),
  },
  eviction: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: { minutes: 6 },
  budget: { minutes: 1 },
  'try-stuck': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `stuck`: `kubectl drain worker-1 --ignore-daemonsets --timeout=30s`; `fix`: `kubectl patch pdb web --type=merge -p \'{"spec":{"minAvailable":null,"maxUnavailable":1}}\'`; `kubectl drain worker-1 --ignore-daemonsets`', 'The reference solution (any other with the same result counts too): `stuck`: `kubectl drain worker-1 --ignore-daemonsets --timeout=30s`; `fix`: `kubectl patch pdb web --type=merge -p \'{"spec":{"minAvailable":null,"maxUnavailable":1}}\'`; `kubectl drain worker-1 --ignore-daemonsets`'),
  },
  'q-drain': { minutes: 5 },
  'paths-intro': { minutes: 1 },
  paths: { minutes: 6 },
  practice: { minutes: 1 },
};
