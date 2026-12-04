// Module 3, lesson 4 «Амбарная книга: etcd, ревизии, watch и кворум»
// (text-1.ru.md, Урок 4). Core idea: etcd is a ledger whose lines are
// numbered by one counter; resourceVersion is the number of an object's last
// line; a watch is a subscription to the lines after a number; compaction
// tears out old pages; a write from a stale copy is refused. The quorum is
// shown on a living model only: the tab runs a single etcd member.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { cluster, howto, look, quiz, realOnly, simOnly, step, summary, text } from './shared';
import { RECORDED } from './recorded';

export const ETCD_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m03-410',
    bi('Контроллер следил за подами с ревизии 120 и потерял связь на десять минут. За это время API-сервер уплотнил историю до ревизии 150. Что ответит сервер, когда контроллер попросит продолжить watch с ревизии 120?', 'A controller watched pods from revision 120 and lost the connection for ten minutes. Meanwhile the API server compacted the history up to revision 150. What does the server answer when the controller asks to continue the watch from revision 120?'),
    options(
      [bi('Событие `ERROR` с кодом 410: нужно прочитать список заново.', 'An `ERROR` event with code 410: the list must be read again.'), bi('Страницы с ревизиями до 150 вырваны, пересказать изменения с 120 сервер не может. Клиент читает список целиком, получает свежий номер и открывает watch с него; client-go делает это сам.', 'The pages with revisions below 150 are torn out, so the server cannot replay the changes since 120. The client reads the whole list, gets a fresh number and opens the watch from it; client-go does this by itself.')],
      [bi('События с 150 и дальше, а о пропавшем промежутке сервер ничего не сообщит.', 'The events from 150 on, and the gap is silently lost.'), bi('Терять изменения, ничего не сообщая, сервер не станет: контроллер принял бы неверное решение. Поэтому он отвечает, что номер устарел.', 'The server does not lose changes silently, or the controller would make a wrong decision. So it answers plainly that the number is stale.')],
      [bi('Все события начиная с ревизии 120, потому что etcd хранит полную историю изменений каждого объекта без ограничений.', 'All the events from revision 120 on, because etcd keeps the full history of changes of every object without limit.'), bi('Вечно история не хранится: уплотнение раз в пять минут удаляет старые версии, иначе база росла бы без конца.', 'The history is not kept forever: compaction every five minutes removes old versions, or the database would grow without end.')],
    ),
    ['deep.compaction', 'deep.watch'],
  ),
  mcq(
    'deep.q.m03-quorum',
    bi('В кластере etcd пять участников. Сколько из них могут отказать одновременно, чтобы кластер продолжал принимать записи?', 'An etcd cluster has five members. How many of them can fail at the same time with the cluster still accepting writes?'),
    options(
      [bi('Два.', 'Two.'), bi('Запись принимается, когда её сохранило большинство, а большинство из пяти — три. Пока работают три участника, кворум есть.', 'A write is accepted once a majority has stored it, and a majority of five is three. While three members work, there is a quorum.')],
      [bi('Четыре.', 'Four.'), bi('Один оставшийся участник не составляет большинства из пяти, и записи он принимать не будет, чтобы не разойтись с остальными.', 'One remaining member is not a majority of five, and it does not accept writes, so as not to diverge from the others.')],
      [bi('Три.', 'Three.'), bi('Если отказали три, работают двое, а двое из пяти — не большинство.', 'If three have failed, two are working, and two of five is not a majority.')],
    ),
    ['deep.quorum'],
  ),
];

const SETTINGS = `apiVersion: v1
kind: ConfigMap
metadata:
  name: settings
data:
  color: blue
`;
const OTHER = `apiVersion: v1
kind: ConfigMap
metadata:
  name: other
data:
  size: small
`;

const NO_ETCDCTL = simOnly(
  'Во вкладке вместо etcd работает его модель в памяти без утилиты etcdctl, поэтому ключи показывает симулятор; на рабочем кластере то же покажет `etcdctl get --prefix --keys-only /registry/configmaps` на узле control plane.',
  'In the tab etcd is replaced by an in-memory model without the etcdctl tool, so the simulator shows the keys; on a production cluster `etcdctl get --prefix --keys-only /registry/configmaps` on a control-plane node shows the same.',
  ['Ключи etcd на кластере компании читает только администратор узла control plane, поэтому это задание идёт в симуляторе.', 'Only the administrator of a control-plane node reads the etcd keys of the company’s cluster, so this task runs in the simulator.'],
);
const CONFLICT = realOnly(
  'Симулятор не отвергает запись с устаревшим номером версии, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'The simulator does not reject a write with a stale version number, so the task is checked only on the real cluster in the tab.',
);
const RAW_WATCH = realOnly(
  'Поток событий watch в исходном виде отдаёт только настоящий API-сервер, поэтому задание проверяется только на настоящем кластере во вкладке.',
  'Only the real API server gives the raw stream of watch events, so the task is checked only on the real cluster in the tab.',
);

export const etcdRevisions: Lesson = {
  id: 'deep.etcd-revisions',
  block: 'deep',
  title: bi('Амбарная книга: etcd, ревизии, watch и кворум', 'The ledger: etcd, revisions, watch and quorum'),
  summary: bi(
    'etcd хранит объекты как амбарная книга: каждое изменение — новая строка с номером из одного общего счётчика, а resourceVersion объекта — номер его последней строки. Watch — подписка на строки после заданного номера, на ней держится весь control plane. Уплотнение вырывает старые страницы, и подписка со старого номера получает 410 Gone. Запись с устаревшим номером сервер отвергает с 409 Conflict. Несколько участников etcd договариваются по Raft, и запись принимается, когда её сохранило большинство.',
    'etcd keeps objects like a ledger: every change is a new line numbered from one shared counter, and an object’s resourceVersion is the number of its last line. A watch is a subscription to the lines after a given number, and the whole control plane rests on it. Compaction tears out old pages, and a subscription from an old number gets 410 Gone. The server rejects a write with a stale number with 409 Conflict. Several etcd members agree through Raft, and a write is accepted once a majority has stored it.',
  ),
  introduces: ['deep.etcd', 'deep.resource-version', 'deep.watch', 'deep.compaction', 'deep.quorum'],
  uses: ['deep.apiserver', 'deep.kubectl', 'deep.api-object', 'deep.configmap'],
  tier: 'core',
  minutes: 46,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.etcd, M.etcdApi, M.apiConcepts, M.etcdFaq, M.raft]),
  sections: [
    text(
      'idea',
      'Заглянем в шкаф за окном приёма. [[deep.etcd|etcd]] устроен как амбарная книга кладовщика. Каждая запись в ней — новая строка с порядковым номером, и номера идут подряд для всего склада, а не для каждого товара отдельно. Если кладовщик меняет запись о товаре, он не стирает старую строку, а пишет новую внизу. Чтобы узнать, сколько сейчас гвоздей, ищут последнюю строку про гвозди, и её номер говорит, когда гвозди менялись в последний раз.\n\nЭтот номер в Kubernetes называется [[deep.resource-version|resourceVersion]]. Он стоит в `metadata` каждого объекта и равен номеру строки, на которой объект изменился последним. Счётчик общий: запись про любой объект двигает его для всех, поэтому номер у объекта, который никто не трогал, остаётся прежним, а у изменённого сразу становится самым свежим.',
      'Let’s look into the cabinet behind the reception window. [[deep.etcd|etcd]] works like a storekeeper’s ledger. Every entry in it is a new line with a sequence number, and the numbers run through the whole warehouse, not separately for each item. When the storekeeper changes an item’s entry, he does not erase the old line but writes a new one at the bottom. To learn how many nails there are now, you find the last line about nails, and its number tells you when the nails last changed.\n\nIn Kubernetes this number is called [[deep.resource-version|resourceVersion]]. It sits in the `metadata` of every object and equals the number of the line on which the object last changed. The counter is shared: a line about any object moves it for everyone, so an object nobody touched keeps its number, and a changed one at once gets the freshest.',
      'hook',
    ),
    step('ledger', cluster({ manifests: [SETTINGS] }), [
      {
        id: 'rv',
        prompt: bi('В кластере лежит ConfigMap `settings`. Выведите его в YAML и найдите в `metadata` номер `resourceVersion`. Запомните его.', 'The cluster holds the ConfigMap `settings`. Print it as YAML and find the `resourceVersion` number in its `metadata`. Remember it.'),
        check: { stdout: /resourceVersion: "\d+"/ },
        chips: 'kubectl get configmap settings -o yaml',
        concepts: ['deep.resource-version'],
      },
      {
        id: 'other',
        prompt: bi('Создайте рядом ConfigMap `other` командой `kubectl create configmap other --from-literal=size=small`, а затем поменяйте в нём значение `size` на `large`. После этого снова посмотрите номер у `settings`: изменился ли он?', 'Create the ConfigMap `other` next to it with `kubectl create configmap other --from-literal=size=small`, then change its `size` value to `large`. After that look at the number of `settings` again: has it changed?'),
        check: {
          when: "k8s.objects[kind=ConfigMap][metadata.name=other].data.size=large",
          fail: [{ if: 'k8s.objects[kind=ConfigMap][metadata.name=other]#=1', say: bi('ConfigMap `other` создан, а значение `size` ещё прежнее. Поменять его можно командой `kubectl patch configmap other -p \'{"data":{"size":"large"}}\'`.', 'The ConfigMap `other` exists, and `size` still has the old value. Change it with `kubectl patch configmap other -p \'{"data":{"size":"large"}}\'`.') }],
        },
        chips: 'kubectl patch configmap other -p \'{"data":{"size":"large"}}\'',
        concepts: ['deep.resource-version'],
      },
      {
        id: 'keys',
        prompt: bi('Посмотрите на сами строки книги: ключи ConfigMap в etcd и номер ревизии, на которой каждый из них менялся в последний раз.', 'Look at the ledger’s lines themselves: the ConfigMap keys in etcd and the revision at which each of them last changed.'),
        check: { stdout: /\/registry\/configmaps\/default\/settings\s+\d+/ },
        chips: 'cluster etcd /registry/configmaps',
        concepts: ['deep.etcd'],
        real: NO_ETCDCTL,
      },
    ]),
    text(
      'subscribe',
      'Номер строки нужен не только для истории. Программам control plane (в пятом уроке мы назовём их контроллерами) надо узнавать об изменениях сразу, а спрашивать «что нового» каждую секунду дорого. Поэтому они подписываются у API-сервера: «присылайте мне все строки про поды после номера 4120». Такая подписка называется [[deep.watch|watch]]. Сервер держит соединение открытым и присылает событие `ADDED`, `MODIFIED` или `DELETED` на каждую новую строку. Если связь оборвалась, программа переподписывается с последнего номера, который успела увидеть, и ничего не пропускает.\n\nПересказать историю с любого номера сервер не может. Книга не может расти бесконечно, поэтому раз в пять минут API-сервер просит etcd вырвать страницы старше некоторого номера. Это [[deep.compaction|уплотнение]] (compaction): последняя строка каждого объекта остаётся, а старые версии исчезают. Кроме того, подписки API-сервер раздаёт из недавних строк, которые держит в памяти, и этот запас тоже ограничен. Подписка с номера старше того, что сервер помнит, получает в потоке событие `ERROR` с причиной `Expired` и кодом 410: эту часть истории пересказать уже нельзя, прочитайте список заново и подпишитесь с его номера.\n\nНа той же книге держится защита от потерянных правок. Если вы прочитали объект, а кто-то успел его изменить, ваша запись со старым номером получает отказ 409 Conflict: вы правите устаревшую копию. Номер версии сервер проверяет, только если вы его прислали. `kubectl replace` отправляет объект целиком вместе с номером из файла, и устаревший номер получит отказ. `kubectl patch` и обычный `kubectl apply` номер не отправляют: они меняют отдельные поля поверх того, что лежит сейчас, и поэтому проходят. Чем это опасно для чужих правок, покажет последний урок модуля. Модель ниже показывает книгу, подписчиков и обе ошибки.',
      'The line number is not only for history. The control-plane programs (lesson five will call them controllers) need to learn about changes at once, and asking “anything new?” every second is expensive. So they subscribe with the API server: “send me all lines about pods after number 4120”. Such a subscription is called a [[deep.watch|watch]]. The server keeps the connection open and sends an `ADDED`, `MODIFIED` or `DELETED` event for every new line. If the connection breaks, the program subscribes again from the last number it saw and loses nothing.\n\nThe server cannot replay the history from any number at all. The ledger cannot grow forever, so every five minutes the API server asks etcd to tear out the pages older than some number. This is [[deep.compaction|compaction]]: the last line of every object stays, and old versions disappear. Besides, the API server serves watches from the recent lines it keeps in memory, and that supply is limited too. A subscription from a number older than what the server remembers gets an `ERROR` event in the stream with reason `Expired` and code 410: that part of the history can no longer be replayed; read the list again and subscribe from its number.\n\nThe same ledger protects against lost edits. If you read an object and someone changed it in the meantime, your write with the old number gets the refusal 409 Conflict: you are editing a stale copy. The server checks the version number only if you sent it. `kubectl replace` sends the whole object together with the number from the file, and a stale number is refused. `kubectl patch` and a plain `kubectl apply` do not send the number: they change separate fields on top of what is stored now, and so they go through. The last lesson of the module shows why that is dangerous for other people’s edits. The model below shows the ledger, the subscribers and both errors.',
    ),
    ...look(
      'look-tape',
      'deep.revisions',
      bi(
        'Модель показывает книгу etcd: строки с номерами из одного счётчика, справа ConfigMap `a` со своим resourceVersion и контроллер с закладкой в книге, слева двое людей, Алиса и Борис, которые правят этот ConfigMap. Сначала следите за двумя числами: номером в карточке `a` и номером последней строки книги, и посмотрите, почему они расходятся. Потом дойдите до шага, где Борис отправляет правку, и ответьте на вопрос модели, что скажет сервер. Затем отключите контроллеру связь (книгу ему пересказывает API-сервер, сам контроллер в etcd не ходит) и посмотрите, как он дочитывает пропущенное по закладке. Напоследок уплотните историю, пока контроллера нет.',
        'The model shows etcd’s ledger: lines numbered from one counter, on the right the ConfigMap `a` with its resourceVersion and a controller with a place marker in the ledger, on the left two people, Alice and Bob, who edit this ConfigMap. First watch two numbers: the number on the card of `a` and the number of the ledger’s last line, and see why they differ. Then go to the step where Bob sends his edit and answer the model’s question about what the server will say. Next cut the controller’s connection (the API server relays the ledger to it; the controller never reads etcd itself) and see how it reads what it missed from its place marker. Finally compact the history while the controller is away.',
      ),
      bi('Шаги переключаются кнопками над схемой. Флажок «У контроллера обрывается связь на время правок» решает, получает ли контроллер события сразу или дочитывает их по закладке. В группе «Сломать» можно убрать resourceVersion из бланка Бориса и увидеть потерянное обновление или уплотнить историю и получить код 410 (`Expired`). Щелчок по строке книги, по объекту или по контроллеру открывает карточку.', 'The buttons above the diagram switch the steps. The “The controller loses its connection during the edits” checkbox decides whether the controller gets events at once or reads them later from its place marker. Under “Break it” you can remove resourceVersion from Bob’s form and see a lost update, or compact the history and get code 410 (`Expired`). Click a ledger line, the object or the controller to open its card.'),
    ),
    howto(
      'real-how',
      'Следующий шаг работает только на настоящем кластере во вкладке: переключите среду над терминалом на настоящий кластер. Номер версии из вывода одной команды можно передать в другую через переменную, например `RV=$(kubectl get configmap settings -o jsonpath=\'{.metadata.resourceVersion}\')`, или переписать его вручную.',
      'The next step works only on the real cluster in the tab: switch the environment above the terminal to the real cluster. A version number from one command’s output can be passed to another through a variable, for example `RV=$(kubectl get configmap settings -o jsonpath=\'{.metadata.resourceVersion}\')`, or simply copied by hand.',
    ),
    step('real', cluster({ manifests: [SETTINGS, OTHER] }), [
      {
        id: 'replay',
        prompt: bi('Запомните номер версии `settings`, поменяйте в нём `color` на `red` и подпишитесь на ConfigMap с запомненного номера: `kubectl get --raw "/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=$RV&timeoutSeconds=3"`. Сервер перескажет изменение, которое случилось после этого номера.', 'Remember the version number of `settings`, change its `color` to `red` and subscribe to ConfigMaps from the remembered number: `kubectl get --raw "/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=$RV&timeoutSeconds=3"`. The server replays the change that happened after that number.'),
        check: { stdout: /"type":\s*"MODIFIED"[\s\S]*"name":\s*"settings"/ },
        chips: 'kubectl get --raw "/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=$RV&timeoutSeconds=3"',
        concepts: ['deep.watch'],
        real: { ...RAW_WATCH, sample: RECORDED.replay },
      },
      {
        id: 'gone',
        prompt: bi('Подпишитесь на ConfigMap с номера 1 и прочитайте ответ сервера: код и причину. Уплотнения в кластере во вкладке ещё не было, но номер 1 старше всего, что API-сервер держит в памяти, поэтому ответ будет тем же.', 'Subscribe to ConfigMaps from number 1 and read the server’s answer: the code and the reason. The cluster in the tab has not been compacted yet, but number 1 is older than anything the API server keeps in memory, so the answer is the same.'),
        check: { stdout: /too old resource version|"code":\s*410/ },
        chips: 'kubectl get --raw "/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=1&timeoutSeconds=3"',
        concepts: ['deep.compaction'],
        real: { ...RAW_WATCH, sample: RECORDED.gone },
      },
      {
        id: 'conflict',
        prompt: bi('Сохраните копию `other` в файл командой `kubectl get configmap other -o yaml > old.yaml`, поменяйте `other` командой `kubectl patch`, а потом попробуйте заменить объект устаревшей копией: `kubectl replace -f old.yaml`. Прочитайте, почему сервер отказал.', 'Save a copy of `other` to a file with `kubectl get configmap other -o yaml > old.yaml`, change `other` with `kubectl patch`, then try to replace the object with the stale copy: `kubectl replace -f old.yaml`. Read why the server refused.'),
        check: { stdout: /Conflict|the object has been modified/ },
        chips: 'kubectl replace -f old.yaml',
        concepts: ['deep.resource-version'],
        real: { ...CONFLICT, sample: RECORDED.conflict },
      },
    ]),
    text(
      'quorum',
      'Осталось ответить на вопрос, почему в промышленном кластере etcd запускают на трёх или пяти машинах, а не на одной и не на двух. Одна книга пропадает вместе со своей машиной. Несколько копий книги должны совпадать строка в строку, и для этого участники договариваются по протоколу Raft. Один из них — лидер — принимает записи и рассылает их остальным, и строка считается записанной, когда её сохранило большинство, то есть [[deep.quorum|кворум]].\n\nБольшинство выбрано не случайно. Если сеть разрежет участников на две части, большинство может оказаться только в одной из них, и только она продолжит принимать записи, поэтому две разные версии книги не появятся. Из этого следует простое правило: три участника переживают отказ одного, пять — двух, а два участника не переживают отказа ни одного, потому что один из двух не большинство. Во вкладке etcd работает одним участником, поэтому кворум показан только на модели.',
      'One question is left: why etcd runs on three or five machines in a production cluster, not on one or two. A single ledger is lost together with its machine. Several copies of the ledger have to match line for line, and for that the members agree through the Raft protocol. One of them, the leader, accepts writes and sends them to the others, and a line counts as written once a majority has stored it, that is, a [[deep.quorum|quorum]].\n\nThe majority is not chosen by chance. If the network cuts the members into two parts, a majority can be in only one of them, and only that part keeps accepting writes, so two different versions of the ledger never appear. A simple rule follows: three members survive the failure of one, five the failure of two, and two members survive no failure at all, because one of two is not a majority. In the tab etcd runs as a single member, so the quorum is shown only on the model.',
    ),
    ...look(
      'look-quorum',
      'deep.quorum',
      bi(
        'Модель показывает кластер etcd из нескольких участников. Лидер принимает запись, рассылает копии остальным и закрепляет её, когда пришло большинство подтверждений; счётчик внизу показывает, сколько подтверждений есть и сколько нужно. Начните с трёх участников и одной записи. Потом остановите одного ведомого и запишите снова, затем второго. После этого остановите лидера и посмотрите на выборы нового. Под конец сравните три участника с четырьмя и разрежьте сеть так, чтобы лидер остался в меньшинстве.',
        'The model shows an etcd cluster of several members. The leader takes a write, sends copies to the others and commits it once a majority has confirmed; the counter at the bottom shows how many confirmations there are and how many are needed. Start with three members and one write. Then stop one follower and write again, then a second. After that stop the leader and watch the election of a new one. At the end compare three members with four, and split the network so that the leader is left in the minority.',
      ),
      bi('Переключатель «Сколько участников в кластере etcd» меняет размер кластера, ползунок «Сколько ведомых остановлено» выключает участников по одному, а кнопка «Остановить лидера» запускает выборы. Флажок «Разрезать сеть» в группе «Сломать» оставляет лидера в меньшинстве. Когда записать не удаётся, схема останавливается с ошибкой, которую в таком случае печатает kubectl.', 'The “How many members in the etcd cluster” switch changes the cluster size, the “How many followers are stopped” slider turns members off one by one, and the “Stop the leader” button starts an election. The “Split the network” checkbox under “Break it” leaves the leader in the minority. When a write cannot be made, the diagram stops with the error kubectl prints in that case.'),
    ),
    quiz('check', 'deep.q.m03-410', 'deep.q.m03-quorum'),
    summary(
      'etcd — амбарная книга с общим счётчиком строк, resourceVersion — номер последней строки объекта. Watch пересказывает строки после номера, уплотнение вырывает старые страницы и даёт 410 Gone, запись с устаревшим номером получает 409 Conflict. Участники etcd принимают запись, когда её сохранило большинство, поэтому их три или пять. В следующем уроке посмотрим на тех, кто подписан на эту книгу и исполняет бланки: на контроллеры.',
      'etcd is a ledger with a shared line counter, resourceVersion is the number of an object’s last line. A watch replays the lines after a number, compaction tears out old pages and gives 410 Gone, and a write with a stale number gets 409 Conflict. etcd members accept a write once a majority has stored it, which is why there are three or five of them. In the next lesson we look at those who subscribe to this ledger and carry out the forms: the controllers.',
    ),
  ],
};
