// Presenter layer of deep.apply (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const APPLY_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5 },
  "sign-how": { minutes: 1 },
  "sign": { minutes: 15, note: bi("Только настоящий кластер. Выполняйте шаги сами и читайте ответ сервера при конфликте вслух.", "Only the real cluster. Run the steps yourself and read the server’s conflict answer out loud."), answer: bi("В `managedFields` есть запись `operation: Apply` от kubectl и запись kube-controller-manager под `status`; конфликт называет `\"autoscaler\"` и `.spec.replicas`.", "In `managedFields` there is an `operation: Apply` entry from kubectl and a kube-controller-manager entry under `status`; the conflict names `\"autoscaler\"` and `.spec.replicas`.") },
  "why": { minutes: 4 },
  "look-fields-intro": { minutes: 1 },
  "look-fields": { minutes: 6 },
  "check": { minutes: 3, answer: bi("Сервер ответит конфликтом, и объект не изменится. Сведения о владельцах полей хранятся в `metadata.managedFields` самого объекта.", "The server answers with a conflict, and the object does not change. Field owners are kept in the object’s own `metadata.managedFields`.") },
  "summary": { minutes: 2 },
};
