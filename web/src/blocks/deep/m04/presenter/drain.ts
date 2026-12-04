// Presenter layer of lesson deep.drain (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const DRAIN_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('Спросите зал, что будет, если правило ресепшена требует всех троих дежурных. Ответ: ремонт не начнётся никогда, и это происходит в задании `try-stuck`, где бюджет `minAvailable: 3` не разрешает ни одного выселения.', 'Ask the room what happens if the reception rule demands all three on duty. The answer: the renovation never starts, and that is exactly the task `try-stuck`, where the budget `minAvailable: 3` allows no eviction at all.'),
  },
  'try-drain': {
    minutes: 11,
    note: bi('В этом задании бюджет разрешает выселить единственный под `web` на worker-1, поэтому `drain` проходит сразу. Отказы бюджета группа увидит в следующем задании.', 'In this task the budget allows evicting the only `web` pod on worker-1, so `drain` goes through at once. The group sees the budget’s refusals in the next task.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `pdb`: `kubectl delete pdb web`; `kubectl create pdb web --selector=app=web --max-unavailable=1`; `drain`: `kubectl drain worker-1 --ignore-daemonsets`; `uncordon`: `kubectl uncordon worker-1`', 'The reference solution (any other with the same result counts too): `pdb`: `kubectl delete pdb web`; `kubectl create pdb web --selector=app=web --max-unavailable=1`; `drain`: `kubectl drain worker-1 --ignore-daemonsets`; `uncordon`: `kubectl uncordon worker-1`'),
  },
  eviction: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: { minutes: 6 },
  budget: {
    minutes: 1,
    note: bi('Вопросы зала. «Соблюдает ли выкладка Deployment бюджет?» Нет: контроллер удаляет старые поды напрямую, а выкладку делают безопасной `maxUnavailable` и проверка готовности. «Как это в облаке?» Автомасштабировщик кластера и обновления узлов в управляемых кластерах освобождают узлы через тот же API выселения и соблюдают бюджеты, но обычно с пределом времени, после которого поды удаляются принудительно.', 'Questions from the room. “Does a Deployment rollout respect the budget?” No: the controller deletes old pods directly, and what makes a rollout safe is `maxUnavailable` and the readiness probe. “How is it in the cloud?” The cluster autoscaler and node upgrades in managed clusters clear nodes through the same eviction API and respect budgets, but usually with a time limit after which pods are deleted by force.'),
  },
  'try-stuck': {
    minutes: 8,
    note: bi('Пока идёт `kubectl drain`, обратите внимание группы на строки `error when evicting … will retry after 5s`: это бюджет отвечает отказом 429, и команда повторяет запрос, пока не выйдет время.', 'While `kubectl drain` runs, point the group to the lines `error when evicting … will retry after 5s`: this is the budget refusing with 429, and the command retries until the time runs out.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `stuck`: `kubectl drain worker-1 --ignore-daemonsets --timeout=30s`; `fix`: `kubectl patch pdb web --type=merge -p \'{"spec":{"minAvailable":null,"maxUnavailable":1}}\'`; `kubectl drain worker-1 --ignore-daemonsets`', 'The reference solution (any other with the same result counts too): `stuck`: `kubectl drain worker-1 --ignore-daemonsets --timeout=30s`; `fix`: `kubectl patch pdb web --type=merge -p \'{"spec":{"minAvailable":null,"maxUnavailable":1}}\'`; `kubectl drain worker-1 --ignore-daemonsets`'),
  },
  'q-drain': { minutes: 5 },
  'paths-intro': { minutes: 1 },
  paths: { minutes: 6 },
  practice: { minutes: 1 },
};
