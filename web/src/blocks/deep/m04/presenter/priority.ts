// Presenter layer of lesson deep.priority (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const PRIORITY_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('Машины уступают скорой дорогу, но не исчезают. С вытесненным подом так же: его удаляют, а контроллер создаёт замену, которая ждёт места в очереди.', 'Cars make way for an ambulance but do not vanish. A preempted pod is the same: it is deleted, and its controller creates a replacement that waits in the queue.'),
  },
  'try-priority': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `class`: `kubectl create priorityclass critical --value=1000000`; `kubectl delete -f payments.yaml --ignore-not-found`; `kubectl apply -f payments.yaml`; `never`: `kubectl delete priorityclass background`; `kubectl create priorityclass background --value=500000 --preemption-policy=Never`; `kubectl apply -f reports.yaml`', 'The reference solution (any other with the same result counts too): `class`: `kubectl create priorityclass critical --value=1000000`; `kubectl delete -f payments.yaml --ignore-not-found`; `kubectl apply -f payments.yaml`; `never`: `kubectl delete priorityclass background`; `kubectl create priorityclass background --value=500000 --preemption-policy=Never`; `kubectl apply -f reports.yaml`'),
  },
  how: {
    minutes: 2,
    note: bi('Вопрос зала: «Чем вытеснение отличается от выселения?» Вытеснение делает планировщик ради пода с более высоким приоритетом. Выселение делает `kubectl drain` через API выселения или kubelet при нехватке ресурсов узла; о них два следующих урока.', 'A question from the room: “How does preemption differ from eviction?” Preemption is done by the scheduler for a pod with a higher priority. Eviction is done by `kubectl drain` through the eviction API or by the kubelet when the node runs short of resources; the next two lessons cover them.'),
  },
  'q-priority': { minutes: 3 },
  practice: { minutes: 1 },
};
