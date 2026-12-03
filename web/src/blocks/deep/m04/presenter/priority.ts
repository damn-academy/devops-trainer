// Presenter layer of lesson deep.priority (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const PRIORITY_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 2 },
  'try-priority': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `class`: `kubectl create priorityclass critical --value=1000000`; `kubectl delete -f payments.yaml --ignore-not-found`; `kubectl apply -f payments.yaml`; `never`: `kubectl delete priorityclass background`; `kubectl create priorityclass background --value=500000 --preemption-policy=Never`; `kubectl apply -f reports.yaml`', 'The reference solution (any other with the same result counts too): `class`: `kubectl create priorityclass critical --value=1000000`; `kubectl delete -f payments.yaml --ignore-not-found`; `kubectl apply -f payments.yaml`; `never`: `kubectl delete priorityclass background`; `kubectl create priorityclass background --value=500000 --preemption-policy=Never`; `kubectl apply -f reports.yaml`'),
  },
  how: { minutes: 2 },
  'q-priority': { minutes: 3 },
  practice: { minutes: 1 },
};
