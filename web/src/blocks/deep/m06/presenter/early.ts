// Presenter layer of lessons deep.pod-volumes, deep.pv-pvc and deep.storage-class.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_VOLUMES_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 4, note: bi('Аналогия с гостиницей: доска в номере, сейф, кладовая этажа и чемодан гостя. Спросите группу, что из этого переживёт переезд в другой номер.', 'The hotel analogy: the whiteboard in the room, the safe, the floor’s storeroom and the guest’s suitcase. Ask the group which of them survives a move to another room.') },
  'fig-lifetimes': { minutes: 2 },
  emptydir: { minutes: 3 },
  'try-emptydir': {
    minutes: 6,
    answer: bi('После удаления и создания пода заново файл `visits` пропал: каталог `emptyDir` удалён вместе с каталогом пода.', 'After the pod is deleted and created again the file `visits` is gone: the `emptyDir` directory was deleted together with the pod directory.'),
  },
  hostpath: { minutes: 3 },
  'try-hostpath': {
    minutes: 6,
    answer: bi('Под на worker-2 файла не видит, под на worker-1 читает `order-1`: каталог `hostPath` у каждого узла свой.', 'The pod on worker-2 does not see the file, the pod on worker-1 reads `order-1`: each node has its own `hostPath` directory.'),
  },
  'quiz-lifetimes': {
    minutes: 3,
    answer: bi('Перезапуск контейнера файл в `emptyDir` переживает, потому что под и его каталог остались. `hostPath` подходит системным агентам, а не данным приложения.', 'A container restart keeps the file in `emptyDir`, because the pod and its directory remain. `hostPath` suits system agents, not application data.'),
  },
  claim: { minutes: 2 },
  summary: { minutes: 1 },
  'try-emptydir-after': { minutes: 1 },
  practice: { minutes: 1 },
};

export const PV_PVC_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 4, note: bi('Склад с ячейками: заказ клиента на ячейку и сама ячейка с номером. Нарисуйте на доске пару «заявка — диск» и стрелки ссылок в обе стороны.', 'A warehouse with units: the customer’s order for a unit and the numbered unit itself. Draw the “claim — disk” pair on the board with references both ways.') },
  'fig-bind': { minutes: 2 },
  binding: { minutes: 3 },
  'try-bind': {
    minutes: 6,
    answer: bi('Заявка на 500 МиБ получила `pv-manual` на 1 ГиБ: из подходящих дисков контроллер выбирает самый маленький.', 'The 500 MiB claim got `pv-manual` of 1 GiB: of the fitting disks the controller picks the smallest.'),
  },
  access: { minutes: 3 },
  'try-access': {
    minutes: 5,
    answer: bi('Заявка с `ReadWriteMany` висит в Pending, потому что диск предлагает только `ReadWriteOnce`; пересозданная с `ReadWriteOnce`, она привязывается.', 'The claim with `ReadWriteMany` hangs in Pending, because the disk offers only `ReadWriteOnce`; recreated with `ReadWriteOnce`, it binds.'),
  },
  'quiz-rwo': { minutes: 2, answer: bi('Режим `ReadWriteOnce` ограничивает узлы, а не поды: два пода на одном узле запустятся и смогут писать, а под на другом узле не запустится.', 'The `ReadWriteOnce` mode limits nodes, not pods: two pods on one node start and can write, while a pod on another node does not start.') },
  reclaim: { minutes: 3 },
  'try-release': {
    minutes: 7,
    note: bi('Покажите на своём экране `kubectl get pv pv-manual -o yaml` до и после удаления ссылки `claimRef`.', 'Show `kubectl get pv pv-manual -o yaml` on your screen before and after removing the `claimRef` reference.'),
    answer: bi('После удаления заявки диск в состоянии Released, а после удаления `claimRef` — Available.', 'After the claim is deleted the disk is Released, and after `claimRef` is removed it is Available.'),
  },
  'quiz-retain': { minutes: 2, answer: bi('Данные на месте, диск в состоянии Released ждёт администратора, пока тот не уберёт ссылку `claimRef`.', 'The data is in place, and the disk waits in Released for the administrator to remove the `claimRef` reference.') },
  summary: { minutes: 1 },
  'try-bind-after': { minutes: 1 },
  practice: { minutes: 1 },
};

export const STORAGE_CLASS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 3, note: bi('Прайс-лист: клиент выбирает строку, а склад сам заказывает ячейку нужного вида.', 'A price list: the customer picks a line, and the warehouse orders a unit of that kind by itself.') },
  'fig-class': { minutes: 3 },
  flow: { minutes: 3 },
  'try-dynamic': {
    minutes: 6,
    answer: bi('Заявка без класса получила класс по умолчанию `csi-hostpath-sc`, а у её PV аннотация `pv.kubernetes.io/provisioned-by: hostpath.csi.k8s.io`.', 'The claim without a class got the default class `csi-hostpath-sc`, and its PV has the annotation `pv.kubernetes.io/provisioned-by: hostpath.csi.k8s.io`.'),
  },
  expand: { minutes: 3 },
  'try-grow': { minutes: 5, answer: bi('Размер 2 ГиБ появляется и в заявке, и в PV.', 'The 2 GiB size shows both in the claim and in the PV.') },
  'quiz-class': { minutes: 2, answer: bi('Заявка останется в Pending, а когда появится класс по умолчанию, контроллер впишет его в заявку, и диск создастся.', 'The claim stays Pending, and once a default class appears the controller writes it into the claim and the disk is created.') },
  sts: { minutes: 3 },
  'try-sts': {
    minutes: 6,
    answer: bi('У каждого пода своя заявка, `data-db-0` и `data-db-1`, и под `db-1` после пересоздания читает свой файл `replica-1`.', 'Each pod has its own claim, `data-db-0` and `data-db-1`, and pod `db-1` reads its own file `replica-1` after being recreated.'),
  },
  'quiz-sts': { minutes: 2, answer: bi('Все три заявки остаются: по умолчанию StatefulSet при уменьшении числа реплик заявки не удаляет.', 'All three claims remain: by default a StatefulSet does not delete claims on scale-down.') },
  summary: { minutes: 1 },
  'try-dynamic-after': { minutes: 1 },
  practice: { minutes: 1 },
};
