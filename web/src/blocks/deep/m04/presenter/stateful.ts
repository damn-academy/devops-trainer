// Presenter layer of lesson deep.stateful (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const STATEFUL_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 1,
    note: bi('Кресла с номерами хорошо объясняют имена и порядок, но не тома. Подчеркните, что том привязан к номеру пода, а не к узлу, поэтому `db-1` после пересоздания получает тот же том, на каком бы узле он ни оказался.', 'Numbered seats explain names and order well, but not volumes. Stress that a volume is tied to the pod’s ordinal, not to the node, so `db-1` gets the same volume after it is recreated, whichever node it lands on.'),
  },
  'try-sts': {
    minutes: 11,
    note: bi('Обратите внимание группы на порядок: `db-1` не появляется, пока `db-0` не готов.', 'Point out the order to the group: `db-1` does not appear until `db-0` is ready.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `ordered`: `kubectl apply -f db.yaml`; `same-name`: `kubectl delete pod db-1`; `scale-down`: `kubectl scale statefulset db --replicas=1`', 'The reference solution (any other with the same result counts too): `ordered`: `kubectl apply -f db.yaml`; `same-name`: `kubectl delete pod db-1`; `scale-down`: `kubectl scale statefulset db --replicas=1`'),
  },
  identity: { minutes: 2 },
  update: { minutes: 2 },
  'try-partition': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `partition`: `kubectl patch statefulset db -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":2}}}}\'`; `kubectl set image statefulset/db db=trainer/web:1.1`; `finish`: `kubectl patch statefulset db -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":0}}}}\'`', 'The reference solution (any other with the same result counts too): `partition`: `kubectl patch statefulset db -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":2}}}}\'`; `kubectl set image statefulset/db db=trainer/web:1.1`; `finish`: `kubectl patch statefulset db -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":0}}}}\'`'),
  },
  'q-sts': { minutes: 3 },
  'ds-idea': { minutes: 1 },
  'try-ds': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `every-node`: `kubectl apply -f agent.yaml`; `selector`: `kubectl label node worker-2 logs=on`', 'The reference solution (any other with the same result counts too): `every-node`: `kubectl apply -f agent.yaml`; `selector`: `kubectl label node worker-2 logs=on`'),
    skip: bi('Задание можно перенести в практику модуля.', 'The task can be moved to the module’s practice.'),
  },
  'ds-how': { minutes: 2 },
  'workloads-intro': { minutes: 1 },
  workloads: { minutes: 6 },
  'q-ds': { minutes: 2 },
  practice: { minutes: 1 },
};
