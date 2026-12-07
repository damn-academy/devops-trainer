// Presenter layer of deep.apply (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const APPLY_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5, note: bi("Расскажите про подписи на полях без экрана. Подчеркните, что спор о поле решает не время записи, а подпись владельца, и спросите, кто в их кластере ещё меняет число реплик.", "Tell the signatures-in-the-margin picture without the screen. Stress that a dispute over a field is settled not by the time of the write but by the owner’s signature, and ask who else changes the replica count in their cluster."), answer: bi("Чаще всего это автоматика вроде автомасштабирования (о нём двенадцатый модуль) и операторы.", "Most often it is automation such as autoscaling (module 12 covers it) and operators.") },
  "sign-how": { minutes: 1 },
  "sign": { minutes: 15, note: bi("Только настоящий кластер. Выполняйте шаги сами и читайте ответ сервера при конфликте вслух.", "Only the real cluster. Run the steps yourself and read the server’s conflict answer out loud."), answer: bi("В `managedFields` есть запись `operation: Apply` от kubectl и запись kube-controller-manager под `status`; конфликт называет `\"autoscaler\"` и `.spec.replicas`.", "In `managedFields` there is an `operation: Apply` entry from kubectl and a kube-controller-manager entry under `status`; the conflict names `\"autoscaler\"` and `.spec.replicas`.") },
  "why": { minutes: 4, answer: bi("Если спросят, переходить ли в CI на `--server-side`: да, если поле может менять кто-то ещё, и с собственным `--field-manager` у пайплайна.", "If someone asks whether CI should move to `--server-side`: yes, if anyone else may change the field, and with the pipeline’s own `--field-manager`.") },
  "look-fields-intro": { minutes: 1 },
  "look-fields": { minutes: 6 },
  "check": { minutes: 3, answer: bi("Сервер ответит конфликтом, и объект не изменится. Сведения о владельцах полей хранятся в `metadata.managedFields` самого объекта.", "The server answers with a conflict, and the object does not change. Field owners are kept in the object’s own `metadata.managedFields`.") },
  "summary": { minutes: 2 },
};
