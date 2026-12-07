// Presenter layer of deep.scheduler-bind (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SCHEDULER_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 4, note: bi("Расскажите про распорядителя зала без экрана. Подчеркните, что распорядитель только записывает номер стола, а за стол гостя ведёт официант; спросите, кто в кластере официант.", "Tell the maître d’ picture without the screen. Stress that the maître d’ only writes down the table number, and a waiter takes the guest to it; ask who the waiter is in a cluster."), answer: bi("Официант — kubelet выбранного узла: он видит под со своим именем узла и запускает контейнеры.", "The waiter is the kubelet of the chosen node: it sees a pod with its node name and starts the containers.") },
  "seat-how": { minutes: 1 },
  "seat": { minutes: 11, note: bi("Привязку через Binding покажите на настоящем кластере во вкладке.", "Show the Binding on the real cluster in the tab."), answer: bi("`lonely` висит в Pending с пустым узлом; `pinned` получил узел без планировщика; после `kubectl create -f binding.yaml` у `lonely` появился узел.", "`lonely` hangs in Pending with an empty node; `pinned` got a node without the scheduler; after `kubectl create -f binding.yaml` `lonely` has a node.") },
  "after": { minutes: 4 },
  "check": { minutes: 2, answer: bi("Первым проверьте, работает ли планировщик и совпадает ли `spec.schedulerName` пода с его именем.", "First check whether the scheduler runs and whether the pod’s `spec.schedulerName` matches its name.") },
  "summary": { minutes: 2 },
};
