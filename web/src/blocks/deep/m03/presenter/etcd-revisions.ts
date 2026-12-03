// Presenter layer of deep.etcd-revisions (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const ETCD_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5 },
  "ledger": { minutes: 8, note: bi("Ключи etcd показывает только симулятор (`cluster etcd`).", "Only the simulator shows the etcd keys (`cluster etcd`)."), answer: bi("Номер у `settings` после правки `other` не меняется: счётчик общий, но номер объекта меняется только при его собственной записи.", "The number of `settings` does not change after `other` is edited: the counter is shared, but an object’s number changes only when it is written itself.") },
  "subscribe": { minutes: 5 },
  "look-tape-intro": { minutes: 1 },
  "look-tape": { minutes: 7, note: bi("Остановитесь на вопросе модели перед правкой Бориса и дайте группе ответить.", "Stop at the model’s question before Bob’s edit and let the group answer.") },
  "real-how": { minutes: 1 },
  "real": { minutes: 10, note: bi("Только настоящий кластер во вкладке.", "Only the real cluster in the tab."), answer: bi("Подписка с запомненного номера пересказывает правку `color`. Подписка с номера 1 получает `too old resource version`, код 410. `kubectl replace -f old.yaml` получает `Conflict ... the object has been modified`.", "The watch from the saved number replays the `color` edit. A watch from number 1 gets `too old resource version`, code 410. `kubectl replace -f old.yaml` gets `Conflict ... the object has been modified`."), skip: bi("Покажите 410 со своего экрана, а конфликт 409 оставьте на самостоятельную работу.", "Show the 410 on your screen and leave the 409 conflict for self-study.") },
  "quorum": { minutes: 4, note: bi("До показа модели спросите: «Почему не два участника?»", "Before the model ask: “Why not two members?”") },
  "look-quorum-intro": { minutes: 1 },
  "look-quorum": { minutes: 5, skip: bi("Покажите один сценарий: три участника, отказ двух.", "Show one scenario: three members, two fail.") },
  "check": { minutes: 3, answer: bi("Сервер ответит 410 Gone, и список нужно прочитать заново. Пять участников переживают отказ двух.", "The server answers 410 Gone, and the list must be read again. Five members survive the failure of two.") },
  "summary": { minutes: 2 },
};
