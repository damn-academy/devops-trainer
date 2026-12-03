// Presenter layer of deep.leases (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const LEASES_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5 },
  "nodes": { minutes: 6, answer: bi("`renewTime` аренды узла растёт примерно каждые десять секунд.", "The node lease’s `renewTime` grows about every ten seconds.") },
  "race": { minutes: 4, note: bi("Скажите прямо: во вкладке выбор лидера выключен, аренд kube-controller-manager нет, поэтому гонку проводим на своей аренде `door`.", "Say it plainly: leader election is off in the tab, there are no kube-controller-manager leases, so the race runs on our own lease `door`.") },
  "race-how": { minutes: 1 },
  "race-try": { minutes: 8, note: bi("Только настоящий кластер.", "Only the real cluster."), answer: bi("Первая замена проходит, вторая с тем же номером версии получает `Conflict`.", "The first replacement goes through; the second with the same version number gets `Conflict`.") },
  "look-race-intro": { minutes: 1 },
  "look-race": { minutes: 5 },
  "check": { minutes: 3, answer: bi("Одна копия пройдёт, вторая получит 409 Conflict. Аренда узла показывает управляющему слою, что узел жив.", "One copy goes through, the other gets 409 Conflict. The node lease shows the control plane that the node is alive.") },
  "summary": { minutes: 2 },
};
