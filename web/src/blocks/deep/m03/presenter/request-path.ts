// Presenter layer of deep.request-path (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const REQUEST_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5 },
  "window": { minutes: 2, note: bi("Пройдите шесть станций пальцем по рисунку.", "Trace the six stations on the drawing with a finger.") },
  "courier": { minutes: 2 },
  "courier-try": { minutes: 10, note: bi("`-v=6` работает только в симуляторе: в kubectl вкладки нет журнала запросов. `--raw` работает только на настоящем кластере. Покажите оба, переключив среду.", "`-v=6` works only in the simulator: the tab’s kubectl has no request log. `--raw` works only on the real cluster. Show both by switching the engine."), answer: bi("Чтение — `GET /api/v1/namespaces/default/pods`, создание — `POST /apis/apps/v1/namespaces/default/deployments`: другой метод и другая группа API.", "Reading is `GET /api/v1/namespaces/default/pods`, creating is `POST /apis/apps/v1/namespaces/default/deployments`: another method and another API group.") },
  "look-desk-intro": { minutes: 1 },
  "look-desk": { minutes: 7, note: bi("Пройдите создание, потом `--dry-run=server`, потом в группе «Сломать» отправьте `replicas: -1`.", "Go through a create, then `--dry-run=server`, then under “Break it” send `replicas: -1`.") },
  "stations": { minutes: 3 },
  "stations-try": { minutes: 7, answer: bi("Поле `imagePullPolicy: IfNotPresent` дописал сервер. Ошибку `spec.replicas: Invalid value: -1` вернула проверка схемы.", "The server added `imagePullPolicy: IfNotPresent`. The `spec.replicas: Invalid value: -1` error came from schema validation.") },
  "check": { minutes: 3, answer: bi("Порядок: личность и права, значения по умолчанию, проверка схемы и правил, запись в etcd, ответ. `--dry-run=server` гарантирует, что сервер примет объект, но в etcd он не записан.", "The order: identity and permissions, defaults, schema and rule checks, the write to etcd, the answer. `--dry-run=server` guarantees the server accepts the object, but it is not written to etcd.") },
  "summary": { minutes: 2 },
};
