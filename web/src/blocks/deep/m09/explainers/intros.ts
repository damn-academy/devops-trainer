// The words before each module-9 model and diagram: `intro` is theory in the
// lesson font (what live situation the model shows and what to watch), `howto`
// goes into the panel «Как пользоваться схемой» in the interface font.
import { bi, type Bi } from '../../../../core/i18n';

export const M09_INTROS: Record<string, { intro: Bi; howto: Bi }> = {
  'deep.x.m09-heartbeat': {
    intro: bi(
      'Узел может пропасть по многим причинам: отключили питание, порвался кабель или завершился kubelet на самой машине. Кластер узнаёт об этом не сразу и не от самого узла, ведь пропавший узел ничего сообщить не может. Схема показывает, какой компонент замечает, что узел перестал выходить на связь, сколько секунд этот компонент ждёт и что происходит с подами, которые на узле работали.',
      'A node can vanish for many reasons: the power goes off, a cable breaks, the kubelet exits. The cluster learns about it neither at once nor from the node itself, since a vanished node can report nothing. The model shows who notices that the node stopped reporting, how many seconds it waits and what happens to the pods that ran on the node.'),
    howto: bi(
      'Нажмите «Проиграть», и схема пройдёт историю от работающих узлов до возвращения kubelet. Следите за песочными часами аренды, меткой Ready на узле и подами: выселенный под остаётся на своём узле с пометкой Terminating, а новый появляется из ReplicaSet на другом узле. Кнопки в разделе «Действия» переносят к ключевым моментам истории. Потом поменяйте узел и срок терпимости подов, а в разделе «Сломать» остановите kube-controller-manager.',
      'Press “Play”: the diagram walks the story from working nodes to the kubelet’s return. Watch the lease hourglasses, the Ready badge on the node and the pods: an evicted pod stays on its node marked Terminating, and the new one comes out of the ReplicaSet onto another node. The buttons under “Actions” jump to the key moments of the story. Then change the node and the pods’ toleration, and under “Break it”, stop kube-controller-manager.'),
  },
  'deep.x.m09-skew': {
    intro: bi(
      'Кластер нельзя обновить за одну секунду: компоненты переходят на новую версию по очереди, и какое-то время разные версии работают вместе. Политика перекоса версий говорит, какие сочетания поддерживаются. Схема превращает её правила в лестницу, где компоненты стоят на ступенях, а правила натянуты между ними верёвками. Управляющих узлов в схеме два, как в отказоустойчивом кластере, поэтому kube-apiserver на ней тоже два: A и B.',
      'A cluster cannot be upgraded in one second: the components move to the new version in turn, and for a while different versions run together. The version skew policy says which combinations are supported. The model turns its rules into a ladder where the components stand on rungs and the rules are ropes stretched between them. The model has two control-plane nodes, as a highly available cluster does, so it has two kube-apiservers, A and B.'),
    howto: bi(
      'Нажмите «Проиграть», и схема пройдёт обновление с 1.36 на 1.37 в правильном порядке. Следите за верёвками: провисшая верёвка значит, что у правила есть запас, натянутая — что правило на пределе, а порванная — что правило нарушено. Компонент, который пытаются обновить до версии новее kube-apiserver, упирается в пунктирный потолок над ним и краснеет. Потом двигайте компоненты ползунками или перетаскивайте их по ступеням, а в разделе «Сломать» начните обновление с узлов или перепрыгните через версию.',
      'Press “Play”: the diagram walks the upgrade from 1.36 to 1.37 in the right order. Watch the ropes: a slack rope means the rule has room, a taut one that it is at its limit, a torn one that it is broken. A component pushed above kube-apiserver presses against the dashed ceiling over it and turns red. Then move the components with the sliders or drag them along the rungs, and under “Break it”, start with the nodes or skip a version.'),
  },
  'deep.x.m09-snapshot': {
    intro: bi(
      'Всё, что знает кластер о своих объектах, лежит в etcd. Если удалить пространство имён по ошибке или потерять управляющие узлы, вернуть объекты можно только из снимка etcd. Схема показывает, что попадает в снимок, что остаётся за его пределами и что теряется при восстановлении.',
      'Everything the cluster knows about its objects is kept in etcd. If a namespace is deleted by mistake or the control-plane nodes are lost, the objects can come back only from an etcd snapshot. The model shows what goes into a snapshot, what stays outside it and what a restore loses.'),
    howto: bi(
      'Нажмите «Проиграть», и схема пройдёт утро от снимка через аварию до восстановления. Схема показывает первые четыре шага восстановления из урока: API-сервер останавливают, снимок разворачивают в новый каталог, etcd переключают на этот каталог и возвращают API-сервер. Сравните карточки etcd с фотографией после восстановления. Кнопки в разделе «Действия» переносят к снимку и к восстановлению. Потом включите «А данные тома?» и перенесите снимок на время после аварии, а в разделе «Сломать» пропустите переключение каталога.',
      'Press “Play”: the diagram walks the morning from the snapshot through the accident to the restore. The model shows the first four restore steps of the lesson: the API server is stopped, the snapshot is unpacked into a new directory, etcd is switched to that directory and the API server comes back. Compare the etcd cards with the photo after the restore. The buttons under “Actions” jump to the snapshot and to the restore. Then switch on “What about volume data?” and move the snapshot to after the accident, and under “Break it”, skip the directory switch.'),
  },
  'deep.x.m09-certs': {
    intro: bi(
      'Все компоненты кластера доказывают друг другу, кто они, сертификатами, а у каждого сертификата есть срок. Кластер, который год работал без внимания, однажды утром перестаёт отвечать, хотя никто ничего не менял. Схема раскладывает сертификаты кластера kubeadm по календарю и показывает, какие продлеваются сами, а какие нет.',
      'Every component of the cluster proves who it is to the others with certificates, and every certificate has a term. A cluster that ran untended for a year one morning stops answering, although nobody changed anything. The model lays out the certificates of a kubeadm cluster on a calendar and shows which renew themselves and which do not.'),
    howto: bi(
      'Нажмите «Проиграть», и схема пройдёт пятнадцать месяцев от установки кластера через истечение сертификатов до их продления в три шага: продлить, перезапустить статические поды и скопировать admin.conf. Следите, как линия сегодняшнего дня подходит к концам полос и какие конверты API-сервер принимает. Потом выключите переключатель rotateCertificates и посмотрите, что станет с сертификатом kubelet, а затем нажмите kubeadm upgrade apply или kubeadm certs renew all и проиграйте снова. Под схемой показан вывод kubeadm certs check-expiration на текущую дату.',
      'Press “Play”: the diagram walks fifteen months from the install through the expiry of the certificates to their renewal in three steps: renew, restart the static pods and copy admin.conf. Watch the line of today approach the ends of the bars and which envelopes the API server accepts. Then switch rotateCertificates off and see what happens to the kubelet certificate, and press kubeadm upgrade apply or kubeadm certs renew all and play again. Under the diagram is the output of kubeadm certs check-expiration for the current date.'),
  },
  'deep.x.m09-replace': {
    intro: bi(
      'Узел, который годами чинили вручную, становится единственным в своём роде: повторить его никто не может, и обновлять его страшно. Cluster API предлагает обращаться с машинами так же, как Deployment обращается с подами: не править их на месте, а заменять новыми из одного образа. Схема показывает оба подхода рядом.',
      'A node repaired by hand for years becomes one of a kind: nobody can reproduce it, and upgrading it is frightening. Cluster API treats machines the way a Deployment treats pods: never changing them in place but replacing them with new ones from one image. The model puts both approaches side by side.'),
    howto: bi(
      'Нажмите «Проиграть», и схема пройдёт замену образа: сначала control plane, потом рабочие машины одна за другой, а в конце замену сломанного узла. Считайте машины внизу. Кнопки в разделе «Действия» переносят к смене образа и к поломке диска. Потом переключите стратегию замены, а в разделе «Сломать» выберите образ, с которого машина не загружается.',
      'Press “Play”: the diagram walks the image change, the control plane first and then the worker machines one by one, and finally the replacement of a broken node. Count the machines at the bottom. The buttons under “Actions” jump to the image change and to the disk failure. Then switch the replacement strategy, and under “Break it”, pick an image the machine cannot boot from.'),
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
