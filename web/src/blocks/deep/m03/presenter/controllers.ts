// Presenter layer of deep.controllers (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const CONTROLLERS_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5, note: bi("Подчеркните: термостату всё равно, почему остыло. Он сравнивает два числа.", "Stress it: the thermostat does not care why it got cold. It compares two numbers.") },
  "loop": { minutes: 1 },
  "thermostat": { minutes: 10, answer: bi("Событие `SuccessfulCreate` пишет replicaset-controller; удалённый под заменяется новым за секунды.", "The `SuccessfulCreate` event is written by replicaset-controller; a deleted pod is replaced within seconds.") },
  "chain": { minutes: 5 },
  "look-loops-intro": { minutes: 1 },
  "look-loops": { minutes: 9, note: bi("В конце включите «Остановить kube-controller-manager» и удалите под.", "At the end turn on “Stop kube-controller-manager” and delete a pod."), skip: bi("Смену шаблона в модели пропустите: её подробно разбирает четвёртый модуль.", "Skip the template change in the model: module 4 covers it in detail.") },
  "stopped": { minutes: 8, note: bi("Только симулятор: во вкладке kube-controller-manager нельзя остановить отдельно. Если спросят, как это сделать у себя: в кластере, установленном kubeadm, kube-controller-manager — статический под, и его останавливают, убрав файл из `/etc/kubernetes/manifests` на узле control plane.", "Only the simulator: kube-controller-manager cannot be stopped on its own in the tab. If someone asks how to do it at home: in a cluster installed with kubeadm, kube-controller-manager is a static pod, and it is stopped by removing its file from `/etc/kubernetes/manifests` on the control-plane node."), answer: bi("С остановленным kube-controller-manager `spec.replicas` равно 5, а подов три; после запуска за один проход становится пять.", "With kube-controller-manager stopped, `spec.replicas` is 5 and there are three pods; after the start there are five after one pass.") },
  "check": { minutes: 3, answer: bi("Контроллер увидит один под вместо трёх и создаст два. Поды создаёт контроллер наборов реплик.", "The controller sees one pod instead of three and creates two. The ReplicaSet controller creates the pods.") },
  "summary": { minutes: 2 },
};
