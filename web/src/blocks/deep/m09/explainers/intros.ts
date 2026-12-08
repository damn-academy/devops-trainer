// The words before each module-9 model and diagram: `intro` is theory in the
// lesson font (what live situation the model shows and what to watch), `howto`
// goes into the panel «Как пользоваться схемой» in the interface font.
import { bi, type Bi } from '../../../../core/i18n';

export const M09_INTROS: Record<string, { intro: Bi; howto: Bi }> = {
  'deep.x.m09-heartbeat': {
    intro: bi(
      'Узел может пропасть по многим причинам: отключили питание, порвался кабель или завершился kubelet на самой машине. Кластер узнаёт об этом не сразу и не от самого узла, ведь пропавший узел ничего сообщить не может. Схема показывает, какой компонент замечает, что узел замолчал, сколько секунд этот компонент ждёт и что происходит с подами, которые на узле работали.',
      'A node can vanish for many reasons: the power goes off, a cable breaks, the kubelet exits. The cluster learns about it neither at once nor from the node itself, since a vanished node can report nothing. The model shows who notices the node’s silence, how many seconds it waits and what happens to the pods that ran on the node.'),
    howto: bi(
      // RU-DRAFT: the last sentence (dragging the plug).
      'Нажмите «Остановить kubelet» и шагайте вперёд, следя за полем renewTime на карточке аренды и за меткой Ready на узле. Затем нажмите «Подождать» и посмотрите, куда уходит под. В разделе «Сломать» остановите kube-controller-manager и сравните. Вилку kubelet можно и вытащить из узла мышью или пальцем.',
      'Press “Stop the kubelet” and step forward, watching the renewTime field on the lease card and the Ready badge on the node. Then press “Wait” and see where the pod goes. Under “Break it”, stop kube-controller-manager and compare. You can also pull the kubelet’s plug out of the node with the mouse or a finger.'),
  },
  'deep.x.m09-skew': {
    intro: bi(
      'Кластер нельзя обновить за одну секунду: компоненты переходят на новую версию по очереди, и какое-то время разные версии работают вместе. Политика перекоса версий говорит, какие сочетания поддерживаются. Схема превращает её правила в лестницу, где компоненты стоят на ступенях, а правила натянуты между ними верёвками.',
      'A cluster cannot be upgraded in one second: the components move to the new version in turn, and for a while different versions run together. The version skew policy says which combinations are supported. The model turns its rules into a ladder where the components stand on rungs and the rules are ropes stretched between them.'),
    howto: bi(
      // RU-DRAFT: the last sentence (dragging a component).
      'Двигайте ползунками версии компонентов и смотрите, какая верёвка краснеет; под схемой написано, какое правило нарушено. Действие «Показать правильный порядок» проводит обновление с 1.36 на 1.37 шаг за шагом. В разделе «Сломать» попробуйте начать с узлов или перепрыгнуть через версию. Компонент можно и перетащить на другую ступень мышью или пальцем.',
      'Move the component versions with the sliders and watch which rope turns red; the broken rule is written under the diagram. The “Show the right order” action walks the upgrade from 1.36 to 1.37 step by step. Under “Break it”, try starting with the nodes or skipping a version. You can also drag a component to another rung with the mouse or a finger.'),
  },
  'deep.x.m09-snapshot': {
    intro: bi(
      'Всё, что знает кластер о своих объектах, лежит в etcd. Если удалить пространство имён по ошибке или потерять узлы control plane, вернуть объекты можно только из снимка etcd. Схема показывает, что попадает в снимок, что остаётся за его пределами и что теряется при восстановлении.',
      'Everything the cluster knows about its objects is kept in etcd. If a namespace is deleted by mistake or the control-plane nodes are lost, the objects can come back only from an etcd snapshot. The model shows what goes into a snapshot, what stays outside it and what a restore loses.'),
    howto: bi(
      'Нажмите «Прожить утро»: схема снимет снимок, а потом покажет аварию, после которой объекты пропали. Затем нажмите «Восстановить из снимка» и сравните карточки etcd с фотографией. Переключатель «А данные тома?» добавляет базе том. Ручка «Когда снят снимок» переносит снимок на время после аварии.',
      'Press “Live through the morning” to take a snapshot and suffer the accident, then “Restore from the snapshot” and compare the etcd cards with the photo. The “What about volume data?” switch gives the database a volume. The “When the snapshot was taken” knob moves the snapshot after the accident.'),
  },
  'deep.x.m09-certs': {
    intro: bi(
      'Все компоненты кластера доказывают друг другу, кто они, сертификатами, а у каждого сертификата есть срок. Кластер, который год работал без внимания, однажды утром перестаёт отвечать, хотя никто ничего не менял. Схема раскладывает сертификаты кластера kubeadm по календарю и показывает, какие продлеваются сами, а какие нет.',
      'Every component of the cluster proves who it is to the others with certificates, and every certificate has a term. A cluster that ran untended for a year one morning stops answering, although nobody changed anything. The model lays out the certificates of a kubeadm cluster on a calendar and shows which renew themselves and which do not.'),
    howto: bi(
      // RU-DRAFT: the last sentence (dragging the line of today).
      'Нажимайте «Перемотать на три месяца» и следите, как вертикальная линия сегодняшнего дня подходит к концам полос. По дороге попробуйте kubeadm upgrade apply или kubeadm certs renew all. Под схемой показан вывод kubeadm certs check-expiration на текущую дату. Линию сегодняшнего дня можно и перетащить на следующий квартал, это то же, что «Перемотать на три месяца».',
      'Press “Fast-forward three months” and watch the vertical line of today approach the ends of the bars. On the way, try kubeadm upgrade apply or kubeadm certs renew all. Under the diagram is the output of kubeadm certs check-expiration for the current date. You can also drag the line of today to the next quarter, which does the same as “Fast-forward three months”.'),
  },
  'deep.x.m09-replace': {
    intro: bi(
      'Узел, который годами чинили вручную, становится единственным в своём роде: повторить его никто не может, и обновлять его страшно. Cluster API предлагает обращаться с машинами так же, как Deployment обращается с подами: не править их на месте, а заменять новыми из одного образа. Схема показывает оба подхода рядом.',
      'A node repaired by hand for years becomes one of a kind: nobody can reproduce it, and upgrading it is frightening. Cluster API treats machines the way a Deployment treats pods: never changing them in place but replacing them with new ones from one image. The model puts both approaches side by side.'),
    howto: bi(
      'Нажмите «Поменять образ» и шагайте вперёд, считая машины справа. Ручка стратегии меняет порядок замены, и контроллер либо сначала создаёт новую машину, либо сначала удаляет старую. Действие «Сломать диск» показывает работу MachineHealthCheck, а в разделе «Сломать» можно выбрать образ, с которого машина не загружается.',
      'Press “Change the image” and step forward, counting the machines on the right. The strategy knob changes the order: a new machine first, or an old one deleted first. The “Break the disk” action shows MachineHealthCheck at work, and “Break it” supplies an image that does not boot.'),
  },
  'deep.d.m09-node': {
    intro: bi(
      'До сих пор мы смотрели на узел снаружи: он Ready или NotReady, на нём работают поды. Схема открывает узел и показывает программы и файлы, из которых он состоит, и соединения, по которым он обменивается данными с API-сервером. К этой схеме стоит возвращаться, когда вы ищете неисправность на узле.',
      'So far we have looked at a node from outside: it is Ready or NotReady, pods run on it. The diagram opens the node and shows the programs and files it is made of and the links over which it talks to the API server. Keep it in front of you when you investigate a broken node.'),
    howto: bi(
      'Читайте сверху вниз: API-сервер, kubelet, containerd, shim и runc, затем под. Слева файлы, которые kubelet читает при запуске. Нажмите на любой элемент или подпись линии, чтобы открыть карточку с командой, которая покажет его на настоящем узле.',
      'Read top to bottom: the API server, the kubelet, containerd, the shim and runc, then the pod. On the left are the files the kubelet reads at start. Click any element or line label to open a card with the command that shows it on a real node.'),
  },
};
