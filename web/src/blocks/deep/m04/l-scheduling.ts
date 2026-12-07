// Lesson 4 of module 4 «Планировщик: как под выбирает узел». Order: the
// idea (seating guests at a banquet: the host looks at the size of the
// party, not at how much they eat; reserved tables; invitations), the first
// step with a Pending pod and its reason, then filtering and scoring with
// the model k8s.scheduler, labels and affinity, taints and tolerations, the
// scheduling cycle as detail material for the experienced.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import { bytes, type Obj } from '../../../engine/kube-lite/util';
import { mcq, more, options } from '../shared';
import { SCHED_LABELS, SCHED_REQUESTS, SCHED_TAINTS } from './setups';
import { figure, model, nodeName, nodeObj, obj, podsOf, practice, quiz, ready, live, term, text } from './shared';
import { M, srcs } from './sources';

const pod = (f: Facts, name: string) => obj(f, 'Pod', name);
const memRequest = (p?: Obj) => p?.spec?.containers?.[0]?.resources?.requests?.memory;
const onNode = (f: Facts, sim: string) => (p: Obj) => p.spec?.nodeName === nodeName(f, sim);
const taintsOf = (n?: Obj): Obj[] => n?.spec?.taints ?? [];
const tolerates = (tpl: Obj | undefined, key: string) => (tpl?.spec?.tolerations ?? []).some((t: Obj) => t.key === key || (t.operator === 'Exists' && !t.key));
const trainTpl = (f: Facts) => obj(f, 'Deployment', 'train')?.spec?.template;
const pinned = (tpl: Obj | undefined, key: string) => tpl?.spec?.nodeSelector?.[key] !== undefined
  || (tpl?.spec?.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution?.nodeSelectorTerms ?? []).some((t: Obj) => (t.matchExpressions ?? []).some((e: Obj) => e.key === key));

export const REQUEST_TASKS: Task[] = [
  {
    id: 'why',
    prompt: bi('Под `big` уже создан, но остаётся в статусе `Pending`. Найдите причину в событиях пода: `kubectl describe pod big`.', 'The pod `big` has been created but stays `Pending`. Find the reason in the pod’s events: `kubectl describe pod big`.'),
    check: { stdout: /Insufficient memory/ },
    chips: 'kubectl get pods && kubectl describe pod big',
  },
  {
    id: 'fix',
    prompt: bi('Под просит 6 ГиБ памяти, а столько свободной памяти нет ни на одном узле. Пересоздайте под с запросом `64Mi`, который поместится даже на маленьком узле: поменяйте число в файле `big.yaml`, удалите под и создайте его заново из файла.', 'The pod requests 6 GiB of memory, and no node has that much free memory. Recreate the pod with a request of `64Mi`, which fits even on a small node: change the number in `big.yaml`, delete the pod and create it again from the file.'),
    check: {
      when: (f) => !!pod(f, 'big') && ready(pod(f, 'big')!) && bytes(memRequest(pod(f, 'big')) ?? '0') <= 2 * 1024 ** 3,
      fail: [{ if: (f) => memRequest(pod(f, 'big')) === '6Gi', say: bi('У пода всё ещё запрос `6Gi`. Ресурсы работающего пода менять нельзя, поэтому под нужно пересоздать из исправленного файла.', 'The pod still requests `6Gi`. A pod’s resources cannot be changed in place, so the pod must be recreated from the fixed file.') }],
    },
    chips: `sed -i 's/6Gi/64Mi/' big.yaml && kubectl delete pod big && kubectl apply -f big.yaml`,
  },
];

export const LABEL_TASKS: Task[] = [
  {
    id: 'label',
    prompt: bi('Под `fast` требует узел с меткой `disk=ssd` и ждёт в `Pending`. Поставьте эту метку узлу worker-2 и посмотрите, куда встанет под.', 'The pod `fast` requires a node with the label `disk=ssd` and waits in `Pending`. Put that label on worker-2 and see where the pod lands.'),
    check: {
      when: (f) => !!pod(f, 'fast') && ready(pod(f, 'fast')!) && onNode(f, 'worker-2')(pod(f, 'fast')!) && pod(f, 'fast')?.spec?.nodeSelector?.disk === 'ssd',
      fail: [{ if: (f) => !pod(f, 'fast')?.spec?.nodeSelector, say: bi('Из пода убрали `nodeSelector`, и он встал на любой узел. Задание требует обратного: оставьте требование пода и поставьте метку узлу.', 'The `nodeSelector` was removed from the pod, so it landed on any node. The task is the other way round: keep the pod’s requirement and label the node.') }],
    },
    chips: 'kubectl get nodes --show-labels && kubectl label node worker-2 disk=ssd && kubectl get pods -o wide',
  },
];

export const TAINT_TASKS: Task[] = [
  {
    id: 'dedicate',
    prompt: bi('Отдайте узел worker-2 под обучение моделей: поставьте ему запрет `gpu=true:NoSchedule` и метку `gpu=true`, а в шаблон Deployment `train` из файла `train.yaml` добавьте исключение для этого запрета и `nodeSelector` с этой меткой. Создайте Deployment и проверьте, что оба его пода работают на worker-2.', 'Give worker-2 over to model training: taint it `gpu=true:NoSchedule` and label it `gpu=true`, and add a toleration for the taint and a `nodeSelector` with the label to the template of the Deployment `train` in `train.yaml`. Create the Deployment and check that both its pods run on worker-2.'),
    check: {
      when: (f) => {
        const n = nodeObj(f, 'worker-2');
        const tpl = trainTpl(f);
        const train = podsOf(f, 'train').filter(live);
        return taintsOf(n).some((t) => t.key === 'gpu' && t.effect === 'NoSchedule') && tolerates(tpl, 'gpu') && pinned(tpl, 'gpu') && train.length === 2 && train.every((p) => ready(p) && onNode(f, 'worker-2')(p));
      },
      fail: [
        { if: (f) => tolerates(trainTpl(f), 'gpu') && !pinned(trainTpl(f), 'gpu') && podsOf(f, 'train').some((p) => live(p) && !onNode(f, 'worker-2')(p)), say: bi('Исключение только разрешает встать на узел с запретом и никуда не притягивает, поэтому часть подов `train` встала на worker-1. Добавьте в шаблон `nodeSelector` с меткой `gpu: "true"`.', 'A toleration only allows a pod onto a tainted node and attracts it nowhere, so some `train` pods landed on worker-1. Add a `nodeSelector` with the label `gpu: "true"` to the template.') },
        { if: (f) => !tolerates(trainTpl(f), 'gpu') && podsOf(f, 'train').some((p) => live(p) && !p.spec?.nodeName), say: bi('Поды `train` ждут в `Pending`: узел с меткой `gpu=true` один, и он закрыт запретом, для которого у подов нет исключения. Добавьте в шаблон исключение `tolerations` с ключом `gpu`.', 'The `train` pods wait in `Pending`: only one node has the label `gpu=true`, and it is closed by a taint the pods do not tolerate. Add a `tolerations` entry with the key `gpu` to the template.') },
      ],
    },
    chips: 'kubectl taint node worker-2 gpu=true:NoSchedule && kubectl label node worker-2 gpu=true && kubectl apply -f train.yaml',
    hints: {
      H1: bi('В шаблоне пода, на одном уровне с `containers`, нужны два поля: `nodeSelector:` с парой `gpu: "true"` и `tolerations:` с записью `- key: gpu`, `operator: Equal`, `value: "true"`. Поле `effect` можно не писать: исключение без него подходит к запрету с любым эффектом, и это пригодится в следующем задании.', 'In the pod template, at the same level as `containers`, two fields are needed: `nodeSelector:` with the pair `gpu: "true"` and `tolerations:` with an entry `- key: gpu`, `operator: Equal`, `value: "true"`. The `effect` field can be left out: a toleration without it matches a taint with any effect, which the next task will need.'),
    },
  },
  {
    id: 'noexecute',
    prompt: bi('Поды `web`, которые работали на worker-2 до запрета, там и остались. Уберите их с узла: замените эффект запрета на `NoExecute`. Поды `train` должны остаться на worker-2.', 'The `web` pods that ran on worker-2 before the taint are still there. Clear them off the node: replace the taint’s effect with `NoExecute`. The `train` pods must stay on worker-2.'),
    check: {
      when: (f) => {
        const web = podsOf(f, 'web').filter(live);
        const train = podsOf(f, 'train').filter(live);
        return taintsOf(nodeObj(f, 'worker-2')).some((t) => t.key === 'gpu' && t.effect === 'NoExecute') && web.length === 4 && web.every((p) => ready(p) && !onNode(f, 'worker-2')(p)) && train.length === 2 && train.every((p) => ready(p) && onNode(f, 'worker-2')(p));
      },
      fail: [{ if: (f) => taintsOf(nodeObj(f, 'worker-2')).some((t) => t.effect === 'NoExecute') && podsOf(f, 'train').some((p) => live(p) && !p.spec?.nodeName), say: bi('Поды `train` тоже выгнали с узла: их исключение написано только для эффекта `NoSchedule`. Уберите из исключения поле `effect`, тогда оно подойдёт к любому эффекту.', 'The `train` pods were driven off the node too: their toleration is written for the `NoSchedule` effect only. Remove the `effect` field from the toleration, and it matches any effect.') }],
    },
    chips: 'kubectl taint node worker-2 gpu=true:NoSchedule- && kubectl taint node worker-2 gpu=true:NoExecute && kubectl get pods -o wide',
  },
];

export const SCHEDULING_QUIZ: QuizItem[] = [
  mcq('deep.q.sched-usage', bi('На узле worker-1 работают поды, которые вместе просят 3,5 ГиБ памяти, но используют только 1 ГиБ. У узла 4 ГиБ. Встанет ли на него новый под с запросом 1 ГиБ?', 'The pods on worker-1 request 3.5 GiB of memory together but use only 1 GiB. The node has 4 GiB. Does a new pod requesting 1 GiB land there?'),
    options(
      [bi('Нет, потому что планировщик складывает запросы, и свободно по его счёту только полгигабайта.', 'No: the scheduler adds up requests, and by its count only half a gigabyte is free.'), bi('Настоящую загрузку планировщик не смотрит и считает только запросы.', 'The scheduler does not look at actual usage; its input is requests.')],
      [bi('Да, ведь на узле свободно 3 ГиБ.', 'Yes: 3 GiB are free on the node.'), bi('Это свободно по факту, а планировщик считает только запросы.', 'That is what is free in fact, and the scheduler counts only requests.')],
      [bi('Да, но kubelet сразу выселит его из-за нехватки памяти.', 'Yes, but the kubelet evicts it at once for lack of memory.'), bi('Под не попадёт на узел ещё на этапе фильтрации.', 'The pod does not reach the node; filtering drops it.')],
    ), ['deep.filter-score']),
  mcq('deep.q.sched-toleration', bi('У пода есть исключение для запрета `gpu=true:NoSchedule`, а `nodeSelector` нет. Куда он может встать?', 'A pod has a toleration for the taint `gpu=true:NoSchedule` and no `nodeSelector`. Where can it land?'),
    options(
      [bi('На любой подходящий узел, в том числе на узел с этим запретом.', 'On any suitable node, including the node with that taint.'), bi('Исключение только снимает запрет и никуда не притягивает.', 'A toleration only lets the pod past the taint; it does not pull the pod to that node.')],
      [bi('Только на узел с этим запретом.', 'Only on the node with that taint.'), bi('Чтобы привязать под к узлу, нужно правило размещения, например `nodeSelector`.', 'Tying a pod to a node takes a placement rule, for example a `nodeSelector`.')],
      [bi('Только на узлы без меток-запретов.', 'Only on nodes without taints.'), bi('Исключение как раз разрешает встать на узел с этим запретом.', 'The toleration allows the pod onto the node with that taint.')],
    ), ['deep.toleration']),
  mcq('deep.q.sched-noexecute', bi('Узлу поставили запрет с эффектом `NoSchedule`. Что станет с подами, которые уже работают на нём и не имеют исключения для этого запрета?', 'A node got a taint with the `NoSchedule` effect. What happens to the pods already running there without a toleration?'),
    options(
      [bi('С ними ничего не случится: они продолжат работать, а новые поды на узел не попадут.', 'Nothing: they keep running, and new pods do not land on the node.'), bi('Выгоняет уже работающие поды только эффект `NoExecute`.', 'Only the `NoExecute` effect drives out pods already running.')],
      [bi('Их выселят с узла, и контроллеры создадут замену.', 'They are evicted, and their controllers create replacements.'), bi('Так действует `NoExecute`, а `NoSchedule` относится только к размещению новых подов.', 'That is what `NoExecute` does; `NoSchedule` concerns placing new pods only.')],
      [bi('Они перейдут в `Pending`, пока метку не снимут.', 'They go `Pending` until the taint is removed.'), bi('Размещённый под в `Pending` не возвращается: решение планировщика уже записано в `nodeName`.', 'A placed pod does not go back to `Pending`: the scheduler’s decision is already in `nodeName`.')],
    ), ['deep.taint']),
];

export const scheduling: Lesson = {
  id: 'deep.scheduling',
  block: 'deep',
  title: bi('Планировщик: как под выбирает узел', 'The scheduler: how a pod gets a node'),
  summary: bi(
    'Планировщик сначала отбрасывает узлы, которые поду не подходят, а из оставшихся выбирает лучший. Ресурсы он считает по запросам подов, а не по настоящей загрузке. Метки узлов притягивают поды через nodeSelector и node affinity, а запреты отталкивают всех, у кого нет исключения.',
    'The scheduler first drops the nodes that do not suit a pod and then picks the best of the rest. It counts resources by the pods’ requests, not by actual usage. Node labels attract pods through nodeSelector and node affinity, and taints repel every pod without a toleration.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.scheduler', 'deep.qos', 'deep.kubelet', 'deep.deployment', 'deep.daemonset', 'deep.events'],
  tier: 'core',
  minutes: 70,
  sources: srcs([M.scheduler, M.assign, M.taints, M.framework], [M.ruScheduler]),
  sections: [
    text('hook',
      'Под создан, а в списке подов у него статус `Pending`, и он не меняется ни через минуту, ни через десять. Контейнер не запускается, журналов нет, а `kubectl logs` отвечает, что у пода нет узла: `pod … does not have a host assigned`. В третьем модуле вы видели, что планировщик записывает в под имя узла. В этом уроке вы разберёте, как он выбирает этот узел и почему иногда не выбирает никакого.',
      'A pod has been created, and the pod list shows it `Pending`, unchanged after a minute and after ten. The container does not start, there are no logs, and `kubectl logs` replies that the pod has no node: `pod … does not have a host assigned`. In module 3 you saw that the scheduler writes a node’s name into the pod. In this lesson you will see how it picks that node and why sometimes it picks none.',
      'hook'),
    text('idea',
      'Представьте распорядителя на банкете, который рассаживает гостей по столам. Каждая компания, войдя, говорит, сколько мест ей нужно, и распорядитель сначала вычёркивает столы, где столько мест уже нет. Сколько гости на самом деле съедят, он не знает и не спрашивает: он верит заявке. Потом он вычёркивает столы, которые компании не подходят по её просьбам, например «только у окна», и столы с табличкой «занято», если у компании нет приглашения за такой стол. Из оставшихся столов он выбирает лучший, например самый свободный, и ведёт компанию туда. Если не осталось ни одного стола, компания ждёт у входа.\n\nПланировщик Kubernetes работает так же. Узлы — это столы, их места — ресурсы узла, а заявка пода — его запросы `requests` из первого модуля. Просьба «только у окна» — метки узла и правила пода, табличка «занято» — [[deep.taint|запрет (taint)]] на узле, приглашение — [[deep.toleration|исключение из запрета (toleration)]] в поде. Первый проход, где столы вычёркиваются, называется фильтрацией, второй, где из оставшихся выбирается лучший, — оценкой, а ожидание у входа — статус `Pending`.',
      'Picture the host of a banquet seating guests at tables. Every party says on arrival how many seats it needs, and the host first crosses out the tables that no longer have that many. How much the guests will actually eat he does not know and does not ask: he trusts the claim. Then he crosses out the tables that do not suit the party’s wishes, say “by the window only”, and the tables marked “reserved” if the party has no invitation for them. Of the remaining tables he picks the best, for example the emptiest, and leads the party there. If no table is left, the party waits at the door.\n\nThe Kubernetes scheduler works the same way. Nodes are the tables, their seats are the node’s resources, and the pod’s claim is its `requests` from module 1. The wish “by the window only” is node labels and the pod’s rules, the “reserved” sign is a [[deep.taint|taint]] on the node, and the invitation is a [[deep.toleration|toleration]] in the pod. The first pass, where tables are crossed out, is called filtering; the second, where the best of the rest is picked, is scoring; and waiting at the door is the `Pending` status.'),
    term('try-requests', SCHED_REQUESTS, REQUEST_TASKS, bi(
      'В кластере три узла. Управляющий узел cp-1, как обычно бывает в настоящих кластерах, закрыт запретом, а у двух рабочих узлов по два ядра и около четырёх гибибайт памяти. Под `big` из файла `big.yaml` уже создан.',
      'A cluster of three nodes: cp-1 carries the control-plane taint, as usual in real clusters, and the two workers have two cores and about four gibibytes of memory each. The pod `big` from `big.yaml` has already been created.',
    )),
    text('filter-score',
      'Строка, которую вы нашли в событиях, — отчёт фильтрации: `0/3 nodes are available: 1 node(s) had untolerated taint {node-role.kubernetes.io/control-plane: }, 2 Insufficient memory.` Она говорит, что из трёх узлов не подошёл ни один: управляющий закрыт запретом, а на двух рабочих не хватает памяти. По такой строке почти всегда можно понять, что поменять, поэтому при `Pending` её читают первой.\n\nКаждое правило фильтрации реализует отдельный плагин планировщика. `NodeResourcesFit` складывает запросы подов, уже назначенных на узел, добавляет запрос нового и сравнивает с `allocatable` узла, то есть с ресурсами, которые узел отдаёт подам за вычетом системных. `NodeAffinity` сверяет метки узла с правилами пода, `TaintToleration` сверяет запреты с исключениями, `NodeUnschedulable` отбрасывает узлы, закрытые командой cordon. Узел, не прошедший хотя бы одно правило, отпадает.\n\nОставшиеся узлы получают баллы, и здесь правила уже не запрещают, а взвешивают. По умолчанию выше ценится узел, где после размещения останется больше свободных ресурсов (`LeastAllocated`), где уже скачан образ пода (`ImageLocality`) и который лучше подходит под пожелания пода. Под достаётся узлу с наибольшей суммой, а при равенстве узел выбирается случайно.',
      'The line you found in the events is the filtering report: `0/3 nodes are available: 1 node(s) had untolerated taint {node-role.kubernetes.io/control-plane: }, 2 Insufficient memory.` It says that none of the three nodes fit: the control-plane node is closed by a taint, and the two workers lack memory. Such a line almost always tells you what to change, which is why it is read first when a pod is `Pending`.\n\nEvery filtering rule is a separate plugin of the scheduler. `NodeResourcesFit` adds up the requests of the pods already assigned to the node, adds the new pod’s request and compares the sum with the node’s `allocatable`, the resources the node gives to pods after the system’s share. `NodeAffinity` checks node labels against the pod’s rules, `TaintToleration` checks taints against tolerations, and `NodeUnschedulable` drops cordoned nodes. A node that fails any rule is dropped.\n\nThe remaining nodes get points, and here the rules no longer forbid but weigh. By default a node scores higher if more resources stay free after the placement (`LeastAllocated`), if the pod’s image is already there (`ImageLocality`) and if it better suits the pod’s preferences. The pod goes to the node with the highest total, and a tie is broken at random.'),
    text('requests',
      'Главное следствие для того, кто пишет манифесты: планировщик не смотрит на настоящую загрузку узла. Узел, на котором поды просят 3,5 ГиБ, а используют один, для него почти полон, а узел, где поды ничего не просят и съели всю память, для него пуст. Поды без запросов, то есть класса BestEffort из первого модуля, планировщик может сложить на узел, который по запросам выглядит пустым, и там они будут мешать друг другу. При оценке он считает такой под как 100m процессора и 200 МиБ памяти, но при фильтрации места под ним не требует. Поэтому запросы задают по настоящему потреблению под обычной нагрузкой: заниженные запросы ведут к перегруженным узлам, завышенные — к подам в `Pending` при полупустом кластере.',
      'The main consequence for whoever writes manifests: the scheduler does not look at a node’s actual usage. A node whose pods request 3.5 GiB and use one is almost full for it, and a node whose pods request nothing and have eaten all the memory is empty for it. Pods without requests, the BestEffort class from module 1, can be piled onto one node without limit, and there they get in each other’s way. So requests are set from real consumption under normal load: requests set too low lead to overloaded nodes, set too high to `Pending` pods in a half-empty cluster.'),
    ...model('look', 'k8s.scheduler', bi(
      'Схема показывает один проход планировщика для пода `web` на трёх рабочих узлах. Под каждым узлом две полосы, процессор и память, и заполнены они запросами подов, которые там уже работают. Сначала узлы проходят фильтры, и отпавший узел бледнеет с причиной на нём, потом оставшиеся получают баллы, и под уходит на победителя. Это та же фильтрация и оценка, что в событии `FailedScheduling`, только по шагам.',
      'The diagram shows one scheduler pass for the pod `web` on three workers. Under every node there are two bars, CPU and memory, filled with the requests of the pods already running there. First the nodes go through the filters, and a dropped node fades with the reason on it; then the rest get points, and the pod goes to the winner. It is the same filtering and scoring as in the `FailedScheduling` event, only step by step.',
    ), bi(
      'Пройдите шаги кнопкой «Шаг вперёд». Потом увеличьте запрос памяти пода, пока все узлы не отпадут, и прочитайте сообщение. Включите требование SSD и запрет на worker-1 и посмотрите, на каком шаге и с какой причиной отпадает каждый узел.',
      'Go through the steps with “Step forward”. Then raise the pod’s memory request until every node drops out, and read the message. Switch on the SSD requirement and the taint on worker-1 and see at which step and with which reason each node drops out.',
    )),
    quiz('q-requests', 'deep.q.sched-usage'),
    text('labels',
      'Самый простой способ привязать под к узлам — метки. Узлы, как и любые объекты Kubernetes, несут метки: часть ставит сам кластер (`kubernetes.io/hostname`, `kubernetes.io/arch`, `topology.kubernetes.io/zone` в облаке), часть ставит администратор, например `disk=ssd`. Поле `nodeSelector` в поде перечисляет метки, которые обязательно должны быть у узла, а узлы без них отпадают при фильтрации.\n\nКогда одного равенства мало, используют [[deep.node-affinity|node affinity]] в поле `spec.affinity.nodeAffinity`. Оно поддерживает операторы `In`, `NotIn`, `Exists`, `DoesNotExist`, `Gt` и `Lt` и бывает двух видов. Обязательное правило `requiredDuringSchedulingIgnoredDuringExecution` работает как фильтр, а пожелание `preferredDuringSchedulingIgnoredDuringExecution` с весом от 1 до 100 добавляет баллы подходящим узлам на этапе оценки, и если таких узлов нет, под встанет на другой. Окончание `IgnoredDuringExecution` в обоих названиях означает, что правило проверяется только при размещении: если метку с узла сняли потом, работающий под останется на месте.',
      'The simplest way to tie a pod to nodes is labels. Nodes, like any Kubernetes object, carry labels: some are set by the cluster itself (`kubernetes.io/hostname`, `kubernetes.io/arch`, `topology.kubernetes.io/zone` in a cloud), some by an administrator, for example `disk=ssd`. A pod’s `nodeSelector` lists the labels a node must have, and nodes without them drop out at filtering.\n\nWhen a plain equality is not enough, [[deep.node-affinity|node affinity]] is used, in `spec.affinity.nodeAffinity`. It supports the operators `In`, `NotIn`, `Exists`, `DoesNotExist`, `Gt` and `Lt` and comes in two kinds. The required rule `requiredDuringSchedulingIgnoredDuringExecution` works as a filter, and the preference `preferredDuringSchedulingIgnoredDuringExecution` with a weight from 1 to 100 adds points to matching nodes at scoring, so that if no node matches, the pod lands on another one. The ending `IgnoredDuringExecution` in both names means the rule is checked only at placement: if the label is removed from the node later, the running pod stays.'),
    figure('fig-affinity',
      `spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:   # фильтр: без этого никуда
        nodeSelectorTerms:
        - matchExpressions:
          - key: disk
            operator: In
            values: [ssd, nvme]
      preferredDuringSchedulingIgnoredDuringExecution:  # баллы при оценке
      - weight: 50
        preference:
          matchExpressions:
          - key: topology.kubernetes.io/zone
            operator: In
            values: [zone-a]`,
      `spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:   # a filter: nowhere without it
        nodeSelectorTerms:
        - matchExpressions:
          - key: disk
            operator: In
            values: [ssd, nvme]
      preferredDuringSchedulingIgnoredDuringExecution:  # points at scoring
      - weight: 50
        preference:
          matchExpressions:
          - key: topology.kubernetes.io/zone
            operator: In
            values: [zone-a]`),
    term('try-labels', SCHED_LABELS, LABEL_TASKS, bi(
      'Под `fast` из файла `fast.yaml` требует `nodeSelector` с меткой `disk: ssd`, а ни у одного узла такой метки пока нет.',
      'The pod `fast` from `fast.yaml` has a `nodeSelector` with the label `disk: ssd`, and no node has that label yet.',
    )),
    text('taints',
      'Метки и правила притягивают под к узлам, а запреты работают в обратную сторону: узел отталкивает все поды, у которых нет исключения. Запрет имеет вид `ключ=значение:эффект` и ставится командой `kubectl taint node worker-2 gpu=true:NoSchedule`, а снимается той же командой с минусом в конце. Эффект `NoSchedule` не пускает на узел новые поды, `PreferNoSchedule` только просит планировщик обходить узел, а `NoExecute` вдобавок выгоняет с узла уже работающие поды без исключения.\n\nИсключение в поле `spec.tolerations` пода разрешает ему встать на узел с подходящим запретом, но никуда его не притягивает. На этом часто ошибаются: под с исключением для запрета на узлах с GPU может встать и на обычный узел. Чтобы отдать узлы одной нагрузке, нужны обе половины: запрет на узлах не пускает посторонних, а `nodeSelector` или node affinity в подах не пускает свои поды на чужие узлы.\n\nЗапреты ставит и сам Kubernetes. Управляющий узел несёт `node-role.kubernetes.io/control-plane:NoSchedule`, чтобы на нём не работали обычные поды. Узел, который перестал отвечать, получает `node.kubernetes.io/unreachable:NoExecute`, и каждый под по умолчанию получает для него исключение с `tolerationSeconds: 300`, поэтому поды уходят с пропавшего узла через пять минут после того, как узел признан недоступным, а их контроллеры создают замену на других узлах.',
      'Labels and rules attract a pod to nodes, and taints work the other way: the node repels every pod without a toleration. A taint has the form `key=value:effect` and is set with `kubectl taint node worker-2 gpu=true:NoSchedule`, and removed with the same command and a minus at the end. The `NoSchedule` effect keeps new pods off the node, `PreferNoSchedule` only asks the scheduler to avoid it, and `NoExecute` also drives out pods already running there without a toleration.\n\nA toleration in the pod’s `spec.tolerations` allows it onto a node with a matching taint, but attracts it nowhere. This is a common mistake: a pod tolerating the GPU nodes may well land on an ordinary node. To give nodes over to one workload both halves are needed: the taint on the nodes keeps strangers out, and a `nodeSelector` or node affinity in the pods keeps your pods off other nodes.\n\nKubernetes sets taints too. The control-plane node carries `node-role.kubernetes.io/control-plane:NoSchedule` so that ordinary pods do not run there. A node that stopped answering gets `node.kubernetes.io/unreachable:NoExecute`, and every pod gets a default toleration for it with `tolerationSeconds: 300`, which is why pods leave a lost node five minutes after it is declared unreachable, and their controllers create replacements on other nodes.'),
    term('try-taints', SCHED_TAINTS, TAINT_TASKS, bi(
      'На двух рабочих узлах работает Deployment `web` из четырёх реплик. В файле `train.yaml` описан Deployment `train`, которому нужен узел с видеокартой; на учебном кластере видеокарты нет, поэтому её заменяет метка `gpu=true`.',
      'The Deployment `web` with four replicas runs on the two workers. The file `train.yaml` describes the Deployment `train`, which needs a node with a GPU; the model has no GPU, so the label `gpu=true` stands in for it.',
    )),
    quiz('q-taints', 'deep.q.sched-toleration', 'deep.q.sched-noexecute'),
    ...more(...model('cycle', 'deep.d.sched-cycle', bi(
      'Это справочная схема: полный цикл планирования kube-scheduler по точкам расширения, от очереди до записи узла в под, со списком плагинов профиля по умолчанию. На занятии её можно пропустить, для заданий она не нужна.',
      'This is a reference diagram: the full scheduling cycle of kube-scheduler by extension points, from the queue to writing the node into the pod, with the plugins of the default profile. It can be skipped in a live session; the tasks do not need it.',
    ), bi('Щёлкните по точке расширения или плагину, чтобы открыть карточку. Слой «вытеснение» включается переключателем над схемой и показывает путь пода, который никуда не поместился; о нём следующий урок.', 'Click an extension point or a plugin to open its card. The “preemption” layer is switched on above the diagram and shows the path of a pod that fit nowhere; the next lesson covers it.'))),
    practice(),
  ],
};
