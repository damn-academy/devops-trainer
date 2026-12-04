// Module 3, lesson 8 «Табличка на переговорной: аренды и выбор лидера»
// (text-1.ru.md, Урок 8). Core idea: a Lease is the "taken until" sign on a
// meeting-room door; the holder keeps renewing it, a sign nobody renews can
// be taken, and only one of two people grabbing it at once succeeds, because
// the API server refuses a write with a stale resourceVersion. The tab runs
// one copy of each component with leader election off; node leases are real.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, howto, look, quiz, realOnly, step, summary, text } from './shared';
import { RECORDED } from './recorded';

export const LEASES_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-lease-race',
    bi('Аренда kube-scheduler истекла. Две ожидающие копии одновременно прочитали её с `resourceVersion: 812` и отправили замену со своим именем. Чем это кончится?', 'The kube-scheduler lease has expired. Two waiting copies read it at the same moment with `resourceVersion: 812` and sent a replacement with their own names. How does it end?'),
    options(
      [bi('Одна пройдёт, вторая получит 409 Conflict.', 'One goes through, the other gets 409 Conflict.'), bi('Первая замена меняет номер версии аренды, поэтому вторая приходит с устаревшим номером 812, и сервер её отвергает. Два лидера появиться не могут.', 'The first replacement changes the lease’s version number, so the second arrives with the stale number 812, and the server rejects it. Two leaders cannot appear.')],
      [bi('Пройдут обе записи, и лидером станет копия, которая записала своё имя последней и тем самым перезаписала первую.', 'Both writes go through, and the leader is the copy that wrote its name last and so overwrote the first one.'), bi('Сервер принимает замену только с текущим номером версии. После первой записи номер 812 устарел.', 'The server accepts a replacement only with the current version number. After the first write, number 812 is stale.')],
      [bi('Обе получат отказ, и выбор начнётся заново через срок аренды.', 'Both are refused, and the election starts again after the lease duration.'), bi('Отказ получает только вторая: первая пришла с номером, который ещё был текущим.', 'Only the second one is refused: the first came with a number that was still current.')],
    ),
    ['deep.leader-election'],
  ),
  mcq(
    'deep.q.m03-node-lease',
    bi('Зачем kubelet раз в десять секунд обновляет аренду своего узла в `kube-node-lease`?', 'Why does the kubelet renew its node’s lease in `kube-node-lease` every ten seconds?'),
    options(
      [bi('Чтобы управляющий слой видел, что узел жив.', 'So that the control plane sees the node is alive.'), bi('Маленькая аренда дешевле, чем полный отчёт о состоянии узла, поэтому сигнал «я жив» отделён от `status` узла.', 'A small lease is cheaper than a full report of the node’s state, so the “I am alive” signal is separate from the node’s `status`.')],
      [bi('Чтобы kubelet разных узлов выбрали среди себя лидера, который отвечает управляющему слою за все узлы кластера.', 'So that the kubelets of different nodes elect a leader among themselves who answers to the control plane for all nodes.'), bi('У каждого узла своя аренда с одним держателем, никакого выбора среди узлов нет.', 'Each node has its own lease with a single holder; there is no election among nodes.')],
      [bi('Чтобы получить от планировщика новые поды.', 'To get new pods from the scheduler.'), bi('Новые поды kubelet узнаёт через watch за подами со своим `nodeName`, аренда для этого не нужна.', 'The kubelet learns of new pods through a watch on pods with its `nodeName`; the lease is not needed for that.')],
    ),
    ['deep.lease'],
  ),
];

const DOOR = `apiVersion: coordination.k8s.io/v1
kind: Lease
metadata:
  name: door
spec:
  holderIdentity: copy-1
  leaseDurationSeconds: 15
`;

const CAS = realOnly(
  'Симулятор не создаёт свои аренды и не отвергает запись с устаревшим номером версии, поэтому гонку за аренду проверяет только настоящий кластер во вкладке.',
  'The simulator does not create custom leases and does not reject a write with a stale version number, so the race for a lease is checked only on the real cluster in the tab.',
);

export const leases: Lesson = {
  id: 'deep.leases',
  block: 'deep',
  title: bi('Табличка на переговорной: аренды и выбор лидера', 'The sign on the meeting-room door: leases and leader election'),
  summary: bi(
    'Аренда (Lease) — маленький объект, в котором записано, кто держит роль и когда он последний раз её продлил. kubelet каждого узла продлевает аренду узла, и по ней управляющий слой видит, что узел жив. Копии kube-controller-manager и kube-scheduler выбирают через аренду лидера: замену аренды с устаревшим resourceVersion сервер отвергает, поэтому из двух одновременных претендентов побеждает один.',
    'A Lease is a small object that records who holds a role and when they last renewed it. The kubelet of every node renews the node’s lease, and through it the control plane sees that the node is alive. Copies of kube-controller-manager and kube-scheduler elect a leader through a lease: the server rejects a replacement with a stale resourceVersion, so of two simultaneous contenders only one wins.',
  ),
  introduces: ['deep.lease', 'deep.leader-election'],
  uses: ['deep.resource-version', 'deep.static-pod', 'deep.kcm', 'deep.scheduler', 'deep.api-group', 'deep.k8s-namespace'],
  tier: 'core',
  minutes: 35,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.leases, M.components]),
  sections: [
    text(
      'idea',
      'В рабочем кластере kube-controller-manager и kube-scheduler запущены в нескольких копиях, чтобы отказ одной машины не останавливал кластер. Но если все копии начнут работать сразу, каждый под будет создан трижды. Нужно, чтобы работала одна копия, а остальные ждали и подхватили работу, если она пропадёт.\n\nТак устроена переговорная с табличкой на двери: «Занято. Анна, до 10:15». Пока Анна внутри, она время от времени продлевает запись на табличке. Остальные подходят, читают табличку и ждут. Если время на табличке прошло, а продления не было, комнату может занять следующий: он стирает чужое имя и пишет своё.\n\nВ Kubernetes табличка — объект [[deep.lease|аренды]] (Lease) из группы `coordination.k8s.io`. В нём записаны держатель `holderIdentity`, срок `leaseDurationSeconds` и время последнего продления `renewTime`. Тот же объект служит и проще: каждый kubelet продлевает аренду своего узла, и по ней управляющий слой видит, что узел жив.',
      'In a production cluster kube-controller-manager and kube-scheduler run in several copies, so that the failure of one machine does not stop the cluster. But if all copies start working at once, every pod gets created three times. One copy must work while the others wait and take over if it disappears.\n\nA meeting room with a sign on the door works this way: “Taken. Anna, until 10:15”. While Anna is inside, she renews the note on the sign from time to time. Others come, read the sign and wait. If the time on the sign has passed and there was no renewal, the next person may take the room: they wipe off the other name and write their own.\n\nIn Kubernetes the sign is a [[deep.lease|Lease]] object from the `coordination.k8s.io` group. It records the holder `holderIdentity`, the duration `leaseDurationSeconds` and the time of the last renewal `renewTime`. The same object also serves a simpler purpose: every kubelet renews its node’s lease, and through it the control plane sees that the node is alive.',
      'hook',
    ),
    step('nodes', cluster(), [
      {
        id: 'list',
        prompt: bi('Выведите все аренды кластера и найдите таблички узлов в пространстве имён `kube-node-lease`: у каждого узла своя, и держатель у неё — сам узел.', 'List all the cluster’s leases and find the nodes’ signs in the namespace `kube-node-lease`: each node has its own, and its holder is the node itself.'),
        check: { stdout: /kube-node-lease\s+\S+\s+\S+/ },
        chips: 'kubectl get leases -A',
        concepts: ['deep.lease'],
      },
      {
        id: 'renew',
        prompt: bi('Выведите аренду любого узла в YAML, подождите десять секунд и выведите снова. Сравните поле `renewTime`: kubelet продлил табличку.', 'Print any node’s lease as YAML, wait ten seconds and print it again. Compare the `renewTime` field: the kubelet has renewed the sign.'),
        check: { stdout: /renewTime:/ },
        chips: 'kubectl -n kube-node-lease get lease <node> -o yaml',
        concepts: ['deep.lease'],
      },
    ]),
    text(
      'race',
      'Самое тонкое место выбора лидера — момент, когда табличка освободилась и к двери одновременно подошли двое. Оба прочитали аренду, оба видят, что срок истёк, оба пишут своё имя. Если сервер примет обе записи, лидеров станет два. Этого не происходит благодаря номеру версии из урока про etcd: каждая копия отправляет замену с тем `resourceVersion`, который прочитала. Первая замена проходит и двигает номер, а вторая приходит с устаревшим номером и получает 409 Conflict. Проигравшая копия перечитывает аренду, видит нового держателя и снова ждёт. Это и есть [[deep.leader-election|выбор лидера]].\n\nВо вкладке тренажёра каждая программа управляющего слоя запущена в одной копии, и выбор лидера в ней выключен, поэтому аренд `kube-controller-manager` и `kube-scheduler` там нет. На рабочем кластере их показывает `kubectl -n kube-system get lease`. Гонку двух копий можно разыграть руками на своей аренде `door`, а затем посмотреть на модели, как она выглядит со временем.',
      'The subtlest point of leader election is the moment the sign becomes free and two people reach the door at once. Both read the lease, both see the time has expired, both write their names. If the server accepted both writes, there would be two leaders. This does not happen thanks to the version number from the etcd lesson: each copy sends its replacement with the `resourceVersion` it read. The first replacement goes through and moves the number, and the second arrives with a stale number and gets 409 Conflict. The losing copy reads the lease again, sees the new holder and waits again. This is [[deep.leader-election|leader election]].\n\nIn the trainer tab every control-plane program runs as a single copy with leader election turned off, so there are no `kube-controller-manager` and `kube-scheduler` leases there. On a production cluster `kubectl -n kube-system get lease` shows them. You can play out the race of two copies by hand on your own lease `door`, and then see on the model how it looks over time.',
    ),
    howto(
      'race-how',
      'Следующий шаг работает только на настоящем кластере во вкладке. В домашнем каталоге лежит `door.yaml`: аренда `door`, которую держит `copy-1`. Две копии, которые хотят её забрать, — это два файла, сохранённые из одного и того же чтения аренды, например `kubectl get lease door -o yaml > copy2.yaml` и `cp copy2.yaml copy3.yaml`. Имя держателя в файле меняется командой `sed -i "s/copy-1/copy-2/" copy2.yaml`.',
      'The next step works only on the real cluster in the tab. The home directory holds `door.yaml`: the lease `door` held by `copy-1`. The two copies that want to take it are two files saved from the same read of the lease, for example `kubectl get lease door -o yaml > copy2.yaml` and `cp copy2.yaml copy3.yaml`. The holder’s name in a file is changed with `sed -i "s/copy-1/copy-2/" copy2.yaml`.',
    ),
    step('race-try', cluster({ files: { 'door.yaml': DOOR } }), [
      {
        id: 'take',
        prompt: bi('Создайте аренду из `door.yaml`, сохраните из одного чтения два файла, впишите в них держателей `copy-2` и `copy-3` и замените аренду первым файлом командой `kubectl replace -f copy2.yaml`. Табличка теперь у `copy-2`.', 'Create the lease from `door.yaml`, save two files from one read, write the holders `copy-2` and `copy-3` into them, and replace the lease with the first file using `kubectl replace -f copy2.yaml`. The sign now belongs to `copy-2`.'),
        check: { stdout: /lease\.coordination\.k8s\.io\/door replaced/ },
        chips: 'kubectl replace -f copy2.yaml',
        concepts: ['deep.leader-election'],
        real: { ...CAS, sample: RECORDED.take },
      },
      {
        id: 'lose',
        prompt: bi('Теперь вторая копия пытается забрать ту же табличку: `kubectl replace -f copy3.yaml`. Прочитайте отказ сервера и объясните, почему он отказал.', 'Now the second copy tries to take the same sign: `kubectl replace -f copy3.yaml`. Read the server’s refusal and explain why it refused.'),
        check: { stdout: /Conflict|the object has been modified/ },
        chips: 'kubectl replace -f copy3.yaml',
        concepts: ['deep.leader-election', 'deep.resource-version'],
        real: { ...CAS, sample: RECORDED.lose },
      },
    ]),
    ...look(
      'look-race',
      'deep.lease-race',
      bi(
        'Модель показывает аренду `kube-system/kube-controller-manager` и три копии kube-controller-manager вокруг неё, а под схемой — часы. Сначала посмотрите первую гонку, когда все три копии пишут в аренду одновременно, и найдите, кто получил отказ. Потом проследите, как лидер продлевает аренду и как меняются `renewTime` и номер версии. Затем включите поломку «Лидер завис» и посчитайте, сколько секунд кластер работает без контроллеров. После этого поменяйте срок аренды и сравните.',
        'The model shows the lease `kube-system/kube-controller-manager` with three copies of kube-controller-manager around it, and a clock below. First watch the first race, when all three copies write to the lease at once, and find who got refused. Then follow how the leader renews the lease and how `renewTime` and the version number change. Next switch on the “The leader hangs” fault and count how many seconds the cluster runs without working controllers. After that change the lease duration and compare.',
      ),
      bi('Параметр «Срок аренды» задаёт поле `leaseDurationSeconds`. Переключатель «Лидер завис» останавливает продления у текущего лидера. Под схемой выводится ответ API-сервера на последнюю запись в аренду. Щелчок по аренде или по копии открывает карточку.', 'The “Lease duration” parameter sets the `leaseDurationSeconds` field. The “The leader hangs” switch stops the current leader’s renewals. Under the drawing is the API server’s answer to the last write to the lease. Click the lease or a copy to open its card.'),
    ),
    quiz('check', 'deep.q.m03-lease-race', 'deep.q.m03-node-lease'),
    summary(
      'Аренда — табличка на двери: держатель, срок и время последнего продления. kubelet продлевает аренду узла, и по ней видно, что узел жив. Копии программ управляющего слоя выбирают лидера, записывая своё имя в общую аренду, и номер версии гарантирует, что из одновременных претендентов победит один. В следующем уроке тот же номер версии и тот же сервер помогут нескольким клиентам править один объект, не затирая друг друга.',
      'A lease is a sign on the door: the holder, the duration and the time of the last renewal. The kubelet renews the node’s lease, and through it you see that the node is alive. Copies of control-plane programs elect a leader by writing their names into a shared lease, and the version number guarantees that of simultaneous contenders only one wins. In the next lesson the same server helps several clients edit one object without overwriting each other.',
    ),
  ],
};
