// Presenter layer of lessons deep.pod-volumes, deep.pv-pvc and deep.storage-class:
// the first session of the module. Its full main line is 117 minutes; the
// portions marked `skip` add up to 28, so the session fits 90 minutes without them.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

/** The closing callout that points to the module's labs. */
export const PRACTICE_NOTE: PresenterNote = {
  minutes: 1,
  skip: bi('Достаточно сказать, что лабораторные ко всем урокам собраны в конце модуля.', 'It is enough to say that the labs for all lessons are gathered at the end of the module.'),
};

/** The `<step>-after` paragraph that repeats the explanation of a step just done. */
export const AFTER_NOTE: PresenterNote = {
  minutes: 1,
  skip: bi('Пояснение повторяет ответ к шагу, и вслух его можно не читать.', 'The explanation repeats the answer to the step, so it need not be read aloud.'),
};

export const POD_VOLUMES_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 4,
    note: bi(
      'Образ урока — гостиница с доской в номере, сейфом, кладовой здания и чемоданом гостя. Спросите группу, что из этого переживёт переезд в другое здание гостиницы. Переживёт только чемодан, потому что кладовая осталась в старом здании, то есть на старом узле.\n\n**Где ломается аналогия.** Уборки в гостинице идут по расписанию, а слой контейнера пропадает, только когда контейнер создают заново: после сбоя процесса, после превышения лимита памяти или при выкладке нового образа. Пока контейнер работает, его файлы остаются на месте сколько угодно долго. И чемодан едет не в любую гостиницу: диск сетевой системы хранения подключается к любому узлу, а локальный или зональный диск — только к узлам своего места, об этом расскажет урок о топологии.',
      'The lesson’s picture is a hotel with a whiteboard in the room, a safe, the building’s storeroom and the guest’s suitcase. Ask the group which of them survives a move to another building of the hotel. Only the suitcase does, because the storeroom stayed in the old building, that is, on the old node.\n\n**Where the analogy breaks.** Hotel cleaning follows a schedule, while the container’s layer disappears only when the container is created anew: after the process crashes, after it exceeds its memory limit, or when a new image is rolled out. While the container runs, its files stay in place for as long as it runs. And the suitcase does not go to just any hotel: a disk of a network storage system attaches to any node, while a local or zonal disk attaches only to the nodes of its own place, which the topology lesson covers.',
    ),
  },
  'fig-lifetimes': {
    minutes: 2,
    skip: bi('Таблица повторяет образ гостиницы, и при нехватке времени её достаточно показать на экране без разбора.', 'The table repeats the hotel picture, and when short of time it is enough to show it on screen without going through it.'),
  },
  emptydir: {
    minutes: 3,
    note: bi(
      'Если у вас есть свой кластер, покажите каталог тома на узле: `ls /var/lib/kubelet/pods/<uid пода>/volumes/kubernetes.io~empty-dir/`, а идентификатор пода выдаст команда `kubectl get pod cache -o jsonpath=\'{.metadata.uid}\'`. Слушатели увидят такие каталоги сами на машине урока о CSI. Если спросят, зачем нужен `medium: Memory`, ответ такой: он нужен временным файлам, которым важна скорость памяти, например сокетам и кэшу, и всё записанное туда засчитывается в лимит памяти контейнера.',
      'If you have a cluster of your own, show the volume directory on the node: `ls /var/lib/kubelet/pods/<pod uid>/volumes/kubernetes.io~empty-dir/`, and get the pod’s identifier with `kubectl get pod cache -o jsonpath=\'{.metadata.uid}\'`. Learners will see such directories themselves on the machine of the CSI lesson. If asked what `medium: Memory` is for: it serves temporary files that need memory speed, sockets and caches for example, and everything written there counts against the container’s memory limit.',
    ),
  },
  'try-emptydir': {
    minutes: 6,
    answer: bi('После удаления и создания пода заново файл `visits` пропал, и `cat` отвечает `No such file or directory`: каталог `emptyDir` удалён вместе с каталогом пода, а новый под получил новый пустой каталог.', 'After the pod is deleted and created again the file `visits` is gone, and `cat` answers `No such file or directory`: the `emptyDir` directory was deleted together with the pod directory, and the new pod got a new empty one.'),
  },
  'try-emptydir-after': AFTER_NOTE,
  hostpath: {
    minutes: 3,
    note: bi(
      'Объясните двумя доводами, почему `hostPath` опасен для данных приложения. Первый довод: данные привязаны к узлу, а планировщик об этом не знает, поэтому новый под может встать на другой узел и увидеть пустой каталог, а в кластере накопятся разные наборы файлов. Второй довод касается безопасности: контейнер с доступом к каталогу узла может прочитать или испортить файлы самого узла, а смонтированный каталог `/` отдаёт ему весь узел. Поэтому стандарт безопасности подов уже на уровне `baseline` запрещает тома `hostPath`, и обычным приложениям их не разрешают.',
      'Explain with two arguments why `hostPath` is dangerous for application data. The first: the data is tied to a node and the scheduler does not know it, so a new pod may land on another node and see an empty directory, and the cluster piles up different sets of files. The second is about security: a container with access to a node’s directory can read or damage the node’s own files, and a mounted `/` hands it the whole node. That is why the Pod Security Standards forbid `hostPath` volumes already at the `baseline` level, and ordinary applications are not allowed them.',
    ),
  },
  'try-hostpath': {
    minutes: 6,
    note: bi('Обратите внимание группы на поле `nodeName`: оно ставит под на узел мимо планировщика, и в обычной работе его не пишут.', 'Point the group to the `nodeName` field: it places a pod on a node past the scheduler, and in everyday work nobody writes it.'),
    answer: bi('Под `reader` на worker-2 файла не видит, а после переноса на worker-1 читает `order-1`: каталог `hostPath` у каждого узла свой.', 'Pod `reader` on worker-2 does not see the file, and after the move to worker-1 it reads `order-1`: each node has its own `hostPath` directory.'),
  },
  'quiz-lifetimes': {
    minutes: 3,
    answer: bi(
      'В первом вопросе файлы в `emptyDir` на месте, а в `/tmp` пропали: каталог тома принадлежит поду, а верхний слой overlayfs принадлежит одному запуску контейнера. Во втором вопросе новый под может встать на другой узел и не увидеть картинок, потому что каталог `hostPath` принадлежит узлу, а планировщик о нём ничего не знает.',
      'In the first question the files in `emptyDir` are there and those in `/tmp` are gone: the volume directory belongs to the pod, while the overlayfs upper layer belongs to one run of the container. In the second question the new pod may land on another node and not see the pictures, because the `hostPath` directory belongs to the node and the scheduler knows nothing about it.',
    ),
  },
  claim: {
    minutes: 2,
    note: bi(
      'Этот абзац ведёт к следующему уроку: под ссылается на заявку по имени, а какой диск стоит за заявкой, решает кластер. Если спросят, чем временный том `ephemeral` лучше `emptyDir`, ответ такой: это настоящий диск драйвера нужного размера и скорости, который не занимает место на диске узла, но удаляется вместе с подом.',
      'This paragraph leads to the next lesson: a pod refers to a claim by name, and the cluster decides which disk stands behind the claim. If asked how an `ephemeral` volume beats an `emptyDir`: it is a real disk from a driver, of the size and speed needed, which takes no room on the node’s disk but is deleted together with the pod.',
    ),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};

export const PV_PVC_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 4,
    note: bi(
      'Образ урока — склад, где клиент пишет заявку на ячейку, а ячейки с номерами уже стоят на складе. Нарисуйте на доске пару «заявка — диск» и стрелки ссылок в обе стороны: `volumeName` в заявке и `claimRef` в диске.\n\n**Где ломается аналогия.** Ключ от ячейки выдают на адрес, а не на человека: режим `ReadWriteOnce` ограничивает узлы, а не поды, поэтому диском могут пользоваться все поды одного узла. Кроме того, склад не делит ячейку между клиентами: заявка на 500 МиБ забирает диск на 1 ГиБ целиком, и остаток никому не достанется.',
      'The lesson’s picture is a warehouse where a customer files a claim for a unit, while numbered units already stand in the warehouse. Draw the “claim — disk” pair on the board with the references both ways: `volumeName` in the claim and `claimRef` in the disk.\n\n**Where the analogy breaks.** The key to the unit is issued to an address, not to a person: `ReadWriteOnce` limits nodes, not pods, so every pod of one node can use the disk. Besides, the warehouse does not split a unit between customers: a claim for 500 MiB takes a 1 GiB disk whole, and nobody gets the rest.',
    ),
  },
  'fig-bind': {
    minutes: 2,
    note: bi('Пройдите рисунок слева направо: заявка лежит в пространстве имён `shop`, диск принадлежит всему кластеру, а связь записана с двух сторон. Под ссылается только на заявку, через поле `claimName`.', 'Walk the figure from left to right: the claim lies in the namespace `shop`, the disk belongs to the whole cluster, and the link is written on both sides. The pod refers only to the claim, through the field `claimName`.'),
    skip: bi('Если пара «заявка — диск» уже нарисована на доске, рисунок можно пропустить.', 'If the “claim — disk” pair is already drawn on the board, the figure can be skipped.'),
  },
  binding: {
    minutes: 3,
    note: bi(
      'Покажите, как читать `kubectl get pv`. Колонка `STATUS` говорит, свободен диск (Available), занят (Bound) или ждёт администратора (Released), колонка `CLAIM` называет заявку в виде `пространство/имя`, а `RECLAIM POLICY` — что станет с диском после удаления заявки. У `kubectl get pvc` колонка `VOLUME` называет диск, и если при состоянии Pending она пуста, пары у заявки нет. Урок называет четыре условия подбора; если спросят о пятом, это `volumeMode`, то есть файловая система или блочное устройство, и он тоже должен совпадать.',
      'Show how to read `kubectl get pv`. The `STATUS` column says whether a disk is free (Available), taken (Bound) or waiting for the administrator (Released), the `CLAIM` column names the claim as `namespace/name`, and `RECLAIM POLICY` says what becomes of the disk once the claim is deleted. In `kubectl get pvc` the `VOLUME` column names the disk, and if it is empty while the claim is Pending, the claim has no pair. The lesson names four matching conditions; if asked about a fifth, it is `volumeMode`, a filesystem or a block device, and it has to match too.',
    ),
  },
  'try-bind': {
    minutes: 6,
    answer: bi('Заявка на 500 МиБ получила `pv-manual` на 1 ГиБ: из подходящих дисков контроллер выбирает самый маленький.', 'The 500 MiB claim got `pv-manual` of 1 GiB: of the fitting disks the controller picks the smallest.'),
  },
  'try-bind-after': AFTER_NOTE,
  access: {
    minutes: 3,
    note: bi(
      'Задайте группе вопрос: если два пода стоят на одном узле, могут ли оба писать в заявку `ReadWriteOnce`? Могут, потому что режим ограничивает узлы, а не поды, и диск подключается к узлу один раз. Если писать должен только один под во всём кластере, для этого есть режим `ReadWriteOncePod`. Блочные диски облаков обычно не умеют `ReadWriteMany`, а запись с многих узлов дают сетевые файловые системы.',
      'Ask the group: if two pods are on one node, can both write to a `ReadWriteOnce` claim? They can, because the mode limits nodes, not pods, and the disk is attached to the node once. If only one pod in the whole cluster may write, there is the mode `ReadWriteOncePod`. Cloud block disks usually cannot do `ReadWriteMany`, and writing from many nodes is what network filesystems offer.',
    ),
  },
  'try-access': {
    minutes: 5,
    note: bi(
      'В событиях заявки слушатели увидят `ProvisioningFailed: storageclass.storage.k8s.io "manual" not found`, и кто-нибудь пойдёт создавать класс `manual`. Остановите его: контроллер не нашёл подходящего диска и попробовал создать новый по классу, а объекта StorageClass с именем `manual` нет, потому что здесь `manual` — только метка, которой администратор связывает свои диски с заявками. Причину находят, сравнив заявку с диском в выводе `kubectl get pvc` и `kubectl get pv`. Если кто-то поправит режим доступа в файле и выполнит `kubectl apply` для существующей заявки, API-сервер откажет с сообщением `spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims`: заявку нужно удалить и создать заново.',
      'In the claim’s events learners see `ProvisioningFailed: storageclass.storage.k8s.io "manual" not found`, and someone will go and create a class `manual`. Stop them: the controller found no fitting disk and tried to create a new one from the class, and there is no StorageClass object named `manual`, because here `manual` is only a label by which the administrator ties their disks to claims. The cause is found by comparing the claim with the disk in the output of `kubectl get pvc` and `kubectl get pv`. If someone fixes the access mode in the file and runs `kubectl apply` on the existing claim, the API server refuses with `spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims`: the claim has to be deleted and created again.',
    ),
    answer: bi('Заявка просит `ReadWriteMany`, а диск `pv-reports` объявил только `ReadWriteOnce`. Режим доступа у заявки менять нельзя, поэтому заявку удаляют и создают заново с `ReadWriteOnce`, и тогда она привязывается к `pv-reports`.', 'The claim asks for `ReadWriteMany`, while the disk `pv-reports` declared only `ReadWriteOnce`. A claim’s access mode cannot be changed, so the claim is deleted and created again with `ReadWriteOnce`, and then it binds to `pv-reports`.'),
  },
  'try-access-after': { minutes: 1, skip: AFTER_NOTE.skip, note: bi('Если на шаге кто-то создал класс `manual`, разберите здесь, почему это не помогло: событие называло следующий шаг контроллера, а не причину.', 'If someone created a class `manual` during the step, explain here why it did not help: the event named the controller’s next move, not the cause.') },
  'quiz-rwo': { minutes: 2, answer: bi('Режим `ReadWriteOnce` ограничивает узлы, а не поды: два пода на одном узле запустятся и смогут писать, а под на другом узле не запустится.', 'The `ReadWriteOnce` mode limits nodes, not pods: two pods on one node start and can write, while a pod on another node does not start.') },
  reclaim: {
    minutes: 3,
    note: bi(
      'Подчеркните, что при `Retain` данные прежней заявки остаются на диске, и администратор решает, стереть их, сохранить или отдать диск той же команде. О finalizer достаточно одной фразы: это пометки в `metadata.finalizers`, которые держат объект в API, пока контроллер не закончит свою работу, а подробно их разбирает модуль об операторах.',
      'Stress that with `Retain` the previous claim’s data stays on the disk, and the administrator decides whether to wipe it, keep it or give the disk back to the same team. One sentence on finalizers is enough: they are marks that hold an object in the API until a controller finishes its work, and the module on operators covers them in depth.',
    ),
  },
  'try-release': {
    minutes: 7,
    note: bi(
      'Покажите на своём экране `kubectl get pv pv-manual -o yaml` до и после удаления ссылки `claimRef`. После удаления заявки в поле `claimRef` остаются имя и `uid` прежней заявки, поэтому даже новую заявку с тем же именем к диску не привяжут: у неё другой `uid`. После патча поле исчезает, и диск становится Available.',
      'Show `kubectl get pv pv-manual -o yaml` on your screen before and after removing the `claimRef` reference. After the claim is deleted, `claimRef` still holds the old claim’s name and `uid`, so even a new claim with the same name is not bound to the disk: it has another `uid`. After the patch the field is gone and the disk becomes Available.',
    ),
    answer: bi('После удаления заявки диск в состоянии Released, а после удаления `claimRef` — Available.', 'After the claim is deleted the disk is Released, and after `claimRef` is removed it is Available.'),
  },
  'quiz-retain': {
    minutes: 2,
    answer: bi('Данные на месте, и диск в состоянии Released ждёт администратора, пока тот не уберёт ссылку `claimRef`.', 'The data is in place, and the disk waits in Released for the administrator to remove the `claimRef` reference.'),
    skip: bi('Вопрос повторяет вывод шага `try-release`, и при нехватке времени его оставляют слушателям на дом.', 'The question repeats the conclusion of the step `try-release`, and when short of time it is left to learners as homework.'),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};

export const STORAGE_CLASS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 3,
    note: bi(
      'Образ урока — прайс-лист склада: клиент выбирает строку, а склад сам строит ячейку нужного вида. Свяжите с прошлым уроком: строка прайс-листа — StorageClass, строитель — провизионер, а диспетчер, который связывает заявку с готовой ячейкой, остался прежним.\n\n**Где ломается аналогия.** Строку прайс-листа выбирают один раз: класс у заявки сменить нельзя, и чтобы перейти на другой класс, данные переносят на новую заявку. А построенную под заказ ячейку по умолчанию сносят вместе с отменой заказа: у дисков класса политика возврата `Delete`, и данные пропадают вместе с заявкой.',
      'The lesson’s picture is the warehouse’s price list: the customer picks a line, and the warehouse builds a unit of that kind by itself. Tie it to the previous lesson: the price-list line is a StorageClass, the builder is the provisioner, and the dispatcher that binds a claim to a ready unit is the same as before.\n\n**Where the analogy breaks.** The price-list line is chosen once: a claim’s class cannot be changed, and moving to another class means moving the data to a new claim. And a unit built to order is demolished by default when the order is cancelled: the class’s disks have the reclaim policy `Delete`, and the data goes together with the claim.',
    ),
  },
  'fig-class': {
    minutes: 3,
    note: bi('Пройдите манифест по комментариям: кто создаёт диски, что с ними станет после удаления заявки, когда их создавать и можно ли их увеличивать. Поле `volumeBindingMode` подробно разбирает урок о топологии.', 'Walk the manifest by its comments: who creates the disks, what becomes of them once the claim is deleted, when to create them and whether they may grow. The field `volumeBindingMode` is covered in depth by the topology lesson.'),
    skip: bi('Если времени мало, покажите тот же манифест в шаге `try-dynamic` командой `kubectl get storageclass csi-hostpath-sc -o yaml` и разберите поля там.', 'When short of time, show the same manifest in the step `try-dynamic` with `kubectl get storageclass csi-hostpath-sc -o yaml` and go through the fields there.'),
  },
  flow: {
    minutes: 3,
    note: bi('Провизионер устроен как любой контроллер Kubernetes: он следит за объектами своего вида и приводит систему хранения к тому, что в них описано. В событиях заявки покажите цепочку `ExternalProvisioning`, `Provisioning` и `ProvisioningSucceeded`: первое событие пишет контроллер томов, остальные два — провизионер драйвера.', 'The provisioner works like any Kubernetes controller: it watches objects of its kind and brings the storage system to what they describe. In the claim’s events show the chain `ExternalProvisioning`, `Provisioning` and `ProvisioningSucceeded`: the volume controller writes the first event, the driver’s provisioner the other two.'),
  },
  'try-dynamic': {
    minutes: 6,
    answer: bi('Заявка без класса получила класс по умолчанию `csi-hostpath-sc`, а у её PV аннотация `pv.kubernetes.io/provisioned-by: hostpath.csi.k8s.io`.', 'The claim without a class got the default class `csi-hostpath-sc`, and its PV has the annotation `pv.kubernetes.io/provisioned-by: hostpath.csi.k8s.io`.'),
  },
  'try-dynamic-after': AFTER_NOTE,
  expand: {
    minutes: 3,
    note: bi(
      'На вопрос «почему мой том не вырос» есть три частых ответа. Если у класса нет `allowVolumeExpansion: true`, API-сервер сразу отклонит правку заявки. Если диск в системе хранения вырос, а у заявки стоит условие `FileSystemResizePending`, осталось увеличить файловую систему на узле: это делает kubelet, а некоторые драйверы умеют это только при следующем монтировании, то есть после перезапуска пода. Если же в событиях заявки нет `Resizing`, у драйвера нет контроллера расширения или драйвер не умеет увеличивать диски. Для ext4 файловую систему увеличивает команда `resize2fs`, и слушатели выполнят её руками в лабораторной о росте тома.',
      'The question “why has my volume not grown” has three common answers. If the class lacks `allowVolumeExpansion: true`, the API server rejects the claim’s edit at once. If the disk has grown in the storage system and the claim has the condition `FileSystemResizePending`, what remains is growing the filesystem on the node: the kubelet does it, and some drivers can do it only at the next mount, that is, after the pod is restarted. And if the claim’s events have no `Resizing`, the driver has no resizer or cannot grow disks. For ext4 the filesystem is grown by `resize2fs`, which learners will run by hand in the lab on growing a volume.',
    ),
  },
  'try-grow': {
    minutes: 5,
    answer: bi('В событиях заявки видны `ExternalExpanding`, `Resizing`, `FileSystemResizeRequired` и `FileSystemResizeSuccessful`, а размер 2 ГиБ появляется и в `status.capacity` заявки, и в PV.', 'The claim’s events show `ExternalExpanding`, `Resizing`, `FileSystemResizeRequired` and `FileSystemResizeSuccessful`, and the 2 GiB size shows both in the claim’s `status.capacity` and in the PV.'),
  },
  'quiz-class': {
    minutes: 2,
    answer: bi('Заявка останется в Pending, а когда появится класс по умолчанию, контроллер впишет его в заявку, и диск создастся.', 'The claim stays Pending, and once a default class appears the controller writes it into the claim and the disk is created.'),
    skip: bi('Вопрос о заявке без класса при нехватке времени оставляют на дом: главное о классе по умолчанию слушатели увидели в шаге `try-dynamic`.', 'When short of time, the question about a claim without a class is left as homework: learners saw the main point about the default class in the step `try-dynamic`.'),
  },
  sts: {
    minutes: 3,
    note: bi('Абзац закрывает обещание модуля 4 о том, что под StatefulSet получает свой том по номеру. Если группа модуль 4 не проходила, напомните, что поды StatefulSet пронумерованы и пересоздаются под тем же именем.', 'The paragraph keeps the promise of module 4 that a StatefulSet pod gets its own volume by its ordinal. If the group has not taken module 4, remind them that StatefulSet pods are numbered and are recreated under the same name.'),
    skip: bi('При нехватке времени весь блок о StatefulSet, то есть этот абзац, шаг и вопрос (11 минут), задайте на дом: он завершает тему модуля 4, и шаги следующих уроков от него не зависят.', 'When short of time, give the whole StatefulSet block, this paragraph, the step and the question (11 minutes), as homework: it finishes the topic of module 4, and the steps of the following lessons do not depend on it.'),
  },
  'try-sts': {
    minutes: 6,
    answer: bi('У каждого пода своя заявка, `data-db-0` и `data-db-1`, и под `db-1` после пересоздания читает свой файл `replica-1`.', 'Each pod has its own claim, `data-db-0` and `data-db-1`, and pod `db-1` reads its own file `replica-1` after being recreated.'),
    skip: bi('Шаг входит в блок о StatefulSet, который при нехватке времени задают на дом.', 'The step belongs to the StatefulSet block, which is given as homework when short of time.'),
  },
  'quiz-sts': {
    minutes: 2,
    answer: bi('Все три заявки остаются: по умолчанию StatefulSet при уменьшении числа реплик заявки не удаляет.', 'All three claims remain: by default a StatefulSet does not delete claims on scale-down.'),
    skip: bi('Вопрос входит в блок о StatefulSet, который при нехватке времени задают на дом.', 'The question belongs to the StatefulSet block, which is given as homework when short of time.'),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};
