// Lesson 2 of module 4 «StatefulSet и DaemonSet: поды с именами и поды на
// каждом узле». Order: the idea (numbered seats versus a crowd; one guard
// per floor), the first step with db-0..db-2, the same name after a delete,
// order and partition, then the DaemonSet with its own idea and step.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, more, options } from '../shared';
import { DS_LAB, STS_FRESH, STS_UP } from './setups';
import { imageOf, live, model, nodeName, obj, objs, podsOf, practice, quiz, ready, term, text } from './shared';
import { M, srcs } from './sources';

const db = (f: Facts) => podsOf(f, 'db').filter(live);
const dbPod = (f: Facts, i: number) => db(f).find((p) => p.metadata.name === `db-${i}`);
const created = (p?: Obj) => (p ? Date.parse(p.metadata.creationTimestamp ?? '') || 0 : 0);
const sts = (f: Facts) => obj(f, 'StatefulSet', 'db');
const agents = (f: Facts) => podsOf(f, 'agent').filter(live);

/** Nodes a DaemonSet without tolerations of its own runs on: no taints but those Kubernetes sets itself. */
const plainNodes = (f: Facts) => objs(f, 'Node', '').filter((n) => !(n.spec?.taints ?? []).some((t: Obj) => !String(t.key).startsWith('node.kubernetes.io/') && t.effect !== 'PreferNoSchedule'));

export const STS_TASKS: Task[] = [
  {
    id: 'ordered',
    prompt: bi('Создайте StatefulSet `db` из файла `db.yaml` и посмотрите, в каком порядке появляются поды: `kubectl get pods -w`. Дождитесь, пока все три станут готовыми.', 'Create the StatefulSet `db` from `db.yaml` and watch the order in which the pods appear: `kubectl get pods -w`. Wait until all three are ready.'),
    check: { when: (f) => [0, 1, 2].every((i) => dbPod(f, i) && ready(dbPod(f, i)!)) },
    chips: 'kubectl apply -f db.yaml && kubectl get pods -w',
  },
  {
    id: 'same-name',
    prompt: bi('Удалите под `db-1` и посмотрите, под каким именем StatefulSet создаст замену.', 'Delete the pod `db-1` and see under which name the StatefulSet creates its replacement.'),
    check: {
      when: (f) => !!dbPod(f, 1) && ready(dbPod(f, 1)!) && created(dbPod(f, 1)) > created(dbPod(f, 2)),
      fail: [{ if: (f) => created(dbPod(f, 1)) <= created(dbPod(f, 2)), say: bi('Под `db-1` ещё старый: он создан раньше `db-2`. Удалите его командой `kubectl delete pod db-1`.', 'The pod `db-1` is still the old one: it was created before `db-2`. Delete it with `kubectl delete pod db-1`.') }],
    },
    chips: 'kubectl delete pod db-1 && kubectl get pods -w',
  },
  {
    id: 'scale-down',
    prompt: bi('Уменьшите StatefulSet до одной реплики и посмотрите, какие поды он удалит и в каком порядке.', 'Scale the StatefulSet down to one replica and see which pods it deletes and in which order.'),
    check: { when: (f) => sts(f)?.spec?.replicas === 1 && db(f).length === 1 && !!dbPod(f, 0) },
    chips: 'kubectl scale statefulset db --replicas=1 && kubectl get pods -w',
  },
];

export const PARTITION_TASKS: Task[] = [
  {
    id: 'partition',
    prompt: bi('Выложите образ `trainer/web:1.1` только на под `db-2`: сначала задайте в стратегии обновления `partition: 2`, потом смените образ.', 'Roll out the image `trainer/web:1.1` to the pod `db-2` only: first set `partition: 2` in the update strategy, then change the image.'),
    check: {
      when: (f) => sts(f)?.spec?.updateStrategy?.rollingUpdate?.partition === 2 && imageOf(dbPod(f, 2)) === 'trainer/web:1.1' && ready(dbPod(f, 2)!) && imageOf(dbPod(f, 0)) === 'trainer/web:1.0' && imageOf(dbPod(f, 1)) === 'trainer/web:1.0',
      fail: [{ if: (f) => imageOf(dbPod(f, 1)) === 'trainer/web:1.1', say: bi('Новый образ дошёл до `db-1`: значит, образ сменили раньше, чем задали границу. Верните образ 1.0, задайте `partition: 2` и смените образ снова.', 'The new image reached `db-1`, so the image changed before the boundary was set. Put image 1.0 back, set `partition: 2` and change the image again.') }],
    },
    chips: `kubectl patch statefulset db -p '{"spec":{"updateStrategy":{"rollingUpdate":{"partition":2}}}}' && kubectl set image statefulset/db db=trainer/web:1.1`,
    hints: { H1: bi('Граница `partition` говорит, что обновляются только поды с номером не меньше её значения.', 'The `partition` boundary says that only pods with an ordinal not less than its value are updated.') },
  },
  {
    id: 'finish',
    prompt: bi('Новая версия на `db-2` работает. Доведите выкладку до конца: опустите границу до нуля и посмотрите порядок обновления.', 'The new version works on `db-2`. Finish the rollout: lower the boundary to zero and watch the update order.'),
    check: { when: (f) => [0, 1, 2].every((i) => imageOf(dbPod(f, i)) === 'trainer/web:1.1' && ready(dbPod(f, i)!)) },
    chips: `kubectl patch statefulset db -p '{"spec":{"updateStrategy":{"rollingUpdate":{"partition":0}}}}' && kubectl get pods -w`,
  },
];

export const DS_TASKS: Task[] = [
  {
    id: 'every-node',
    prompt: bi('Создайте DaemonSet `agent` из файла `agent.yaml` и проверьте командой `kubectl get pods -o wide`, что на каждом узле работает ровно один его под.', 'Create the DaemonSet `agent` from `agent.yaml` and check with `kubectl get pods -o wide` that exactly one of its pods runs on every node.'),
    check: {
      when: (f) => {
        const nodes = plainNodes(f);
        return nodes.length > 0 && nodes.every((n) => agents(f).filter((p) => p.spec?.nodeName === n.metadata.name && ready(p)).length === 1);
      },
    },
    chips: 'kubectl apply -f agent.yaml && kubectl get pods -o wide',
  },
  {
    id: 'selector',
    prompt: bi('Оставьте агента только на узле worker-2: поставьте узлу метку `logs=on` и добавьте в шаблон DaemonSet `nodeSelector` с этой меткой.', 'Keep the agent on worker-2 only: label the node `logs=on` and add a `nodeSelector` with that label to the DaemonSet’s template.'),
    check: {
      when: (f) => {
        const ds = obj(f, 'DaemonSet', 'agent');
        const left = agents(f);
        return ds?.spec?.template?.spec?.nodeSelector?.logs === 'on' && left.length === 1 && left[0].spec?.nodeName === nodeName(f, 'worker-2') && ready(left[0]);
      },
      fail: [{ if: (f) => obj(f, 'DaemonSet', 'agent')?.spec?.template?.spec?.nodeSelector?.logs === 'on' && agents(f).length === 0, say: bi('Шаблон уже требует метку `logs=on`, а узла с такой меткой нет. Поставьте её: `kubectl label node worker-2 logs=on`.', 'The template already requires the label `logs=on`, and no node has it. Set it: `kubectl label node worker-2 logs=on`.') }],
    },
    chips: `kubectl label node worker-2 logs=on && kubectl patch daemonset agent -p '{"spec":{"template":{"spec":{"nodeSelector":{"logs":"on"}}}}}'`,
  },
];

export const STATEFUL_QUIZ: QuizItem[] = [
  mcq('deep.q.sts-delete', bi('В StatefulSet `db` три реплики. Вы удалили под `db-1`. Что сделает контроллер?', 'The StatefulSet `db` has three replicas. You deleted the pod `db-1`. What does the controller do?'),
    options(
      [bi('Создаст новый под с тем же именем `db-1`.', 'It creates a new pod with the same name `db-1`.'), bi('Номер — часть идентичности пода StatefulSet, поэтому замена получает то же имя и тот же том.', 'The ordinal is part of a StatefulSet pod’s identity, so the replacement gets the same name and the same volume.')],
      [bi('Создаст под `db-3`, как ReplicaSet создал бы под со случайным суффиксом.', 'It creates a pod `db-3`, as a ReplicaSet would create a pod with a random suffix.'), bi('Номера у StatefulSet не растут: недостающий номер заполняется заново.', 'A StatefulSet’s ordinals do not grow: the missing ordinal is filled again.')],
      [bi('Сначала удалит `db-2`, потому что поды удаляются от старшего номера.', 'It first deletes `db-2`, because pods are deleted from the highest ordinal.'), bi('Обратный порядок относится к уменьшению числа реплик, а здесь число реплик не менялось.', 'The reverse order applies to scaling down, and here the replica count did not change.')],
    ), ['deep.statefulset']),
  mcq('deep.q.sts-partition', bi('В StatefulSet пять реплик, `partition: 3`. Вы сменили образ. Какие поды получат новую версию?', 'A StatefulSet has five replicas and `partition: 3`. You changed the image. Which pods get the new version?'),
    options(
      [bi('`db-3` и `db-4`.', '`db-3` and `db-4`.'), bi('Обновляются поды с номером не меньше значения границы.', 'Pods with an ordinal not less than the boundary are updated.')],
      [bi('`db-0`, `db-1` и `db-2`.', '`db-0`, `db-1` and `db-2`.'), bi('Граница отсекает младшие номера, а не старшие: младшие остаются на прежней версии.', 'The boundary cuts off the low ordinals, not the high ones: the low ones stay on the previous version.')],
      [bi('Только `db-3`.', 'Only `db-3`.'), bi('Граница задаёт наименьший обновляемый номер, а обновляются все номера от неё и выше.', 'The boundary sets the lowest ordinal to update, and every ordinal from it upwards is updated.')],
    ), ['deep.statefulset']),
  mcq('deep.q.ds-cordon', bi('Узел закрыт для новых подов командой `kubectl cordon`, и на него добавили запрет (taint) `node.kubernetes.io/unschedulable:NoSchedule`. Появится ли на нём под нового DaemonSet?', 'A node was cordoned with `kubectl cordon`, which added the taint `node.kubernetes.io/unschedulable:NoSchedule`. Does a pod of a new DaemonSet appear on it?'),
    options(
      [bi('Да, потому что контроллер DaemonSet добавляет своим подам исключение для этого запрета.', 'Yes: the DaemonSet controller gives its pods a toleration for that taint.'), bi('Агенты журналов и сети нужны и на узле, который готовят к обслуживанию.', 'Log and network agents are needed on a node that is being prepared for maintenance too.')],
      [bi('Нет, на такой узел новые поды не попадают.', 'No: new pods do not land on such a node.'), bi('Это верно для обычных подов, а поды DaemonSet получают исключения для служебных запретов.', 'That holds for ordinary pods, while DaemonSet pods get tolerations for the system taints.')],
      [bi('Только если в шаблоне DaemonSet есть `nodeSelector` с именем узла.', 'Only if the DaemonSet’s template has a `nodeSelector` with the node’s name.'), bi('Правило размещения на свой узел контроллер прописывает каждому поду сам.', 'The controller writes the rule for its own node into every pod by itself.')],
    ), ['deep.daemonset']),
];

export const stateful: Lesson = {
  id: 'deep.stateful',
  block: 'deep',
  title: bi('StatefulSet и DaemonSet: поды с именами и поды на каждом узле', 'StatefulSets and DaemonSets: pods with names and pods on every node'),
  summary: bi(
    'StatefulSet даёт каждому поду постоянный номер и запускает поды по порядку, поэтому на нём держат базы данных и очереди. DaemonSet ставит по одному поду на каждый подходящий узел и сам следит за появлением новых узлов, поэтому на нём держат агенты журналов, мониторинга и сети.',
    'A StatefulSet gives every pod a stable ordinal and starts pods in order, which is why databases and queues run on it. A DaemonSet puts one pod on every suitable node and follows new nodes by itself, which is why log, monitoring and network agents run on it.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.deployment', 'deep.replicaset', 'deep.readiness', 'deep.rolling-update'],
  tier: 'core',
  minutes: 50,
  sources: srcs([M.statefulset, M.daemonset]),
  sections: [
    text('hook',
      'Deployment считает поды взаимозаменяемыми: у них случайные имена, и любой можно удалить, потому что контроллер создаст такой же. Для веб-сервера это удобно, а для кластера базы данных нет: у трёх копий PostgreSQL одна ведущая, у каждой свой каталог с данными, и другим копиям нужно знать, по какому имени к ней обратиться. Другая крайность — агент, который собирает журналы: ему не нужна ни идентичность, ни число реплик, ему нужно быть на каждом узле. Для этих двух случаев в Kubernetes есть ещё два контроллера.',
      'A Deployment treats pods as interchangeable: they have random names, and any of them may be deleted because the controller will create one just like it. For a web server that is convenient, and for a database cluster it is not: of three PostgreSQL copies one leads, each has its own data directory, and the others need to know the name by which to reach it. The other extreme is an agent that collects logs: it needs neither an identity nor a replica count, it needs to be on every node. Kubernetes has two more controllers for these two cases.',
      'hook'),
    text('idea',
      'Поды Deployment похожи на очередь в кассу: неважно, кто в ней стоит, важно, сколько людей. Поды [[deep.statefulset|StatefulSet]] похожи на кресла в театре с номерами: у каждого кресла свой номер, зрители рассаживаются по порядку, и если зритель с места 1 вышел, вернётся он на место 1, а не на свободное с краю. StatefulSet называет поды по своему имени и порядковому номеру, `db-0`, `db-1`, `db-2`, создаёт их по одному, начиная с нуля, и следующий создаёт, только когда предыдущий прошёл проверку готовности. Удалённый под возвращается с тем же именем.',
      'The pods of a Deployment are like a queue at a till: it does not matter who stands in it, only how many people do. The pods of a [[deep.statefulset|StatefulSet]] are like numbered theatre seats: every seat has its number, the audience sits down in order, and a person who left seat 1 comes back to seat 1, not to a free seat at the edge. A StatefulSet names pods by its own name and an ordinal, `db-0`, `db-1`, `db-2`, creates them one at a time starting from zero, and creates the next only when the previous one has passed its readiness probe. A deleted pod comes back with the same name.'),
    term('try-sts', STS_FRESH, STS_TASKS, bi(
      'В файле `db.yaml` описаны StatefulSet `db` на три реплики и служебный объект Service без адреса с тем же именем; зачем он нужен, вы узнаете в модуле о сети. Пока нужен только StatefulSet и его поды.',
      'The file `db.yaml` describes the StatefulSet `db` with three replicas and a Service object without an address with the same name; the networking module explains why it is needed. For now only the StatefulSet and its pods matter.',
    )),
    text('identity',
      'В этом задании вы видели три правила StatefulSet. Поды создаются по одному в порядке номеров, и `db-1` не появляется, пока `db-0` не готов. Удалённый под возвращается с тем же номером, потому что номер — часть его идентичности: по нему другие копии находят под по сети, а свой том под получает по тому же номеру. При уменьшении числа реплик поды удаляются в обратном порядке, от старшего номера, и `db-0` остаётся последним. Номер пода контроллер записывает в метку `apps.kubernetes.io/pod-index`, а имя пода — в метку `statefulset.kubernetes.io/pod-name`.\n\nСтрогий порядок нужен не всем. Если копиям не важно, кто запустится первым, поле `podManagementPolicy: Parallel` разрешает создавать и удалять поды одновременно. Постоянные сетевые имена подов разберёт модуль о сети, а тома, которые переживают пересоздание пода, разберёт модуль о хранилище.',
      'In this task you saw three rules of a StatefulSet. Pods are created one at a time in ordinal order, and `db-1` does not appear until `db-0` is ready. A deleted pod comes back with the same ordinal, because the ordinal is part of its identity: the other copies find the pod on the network by it, and the pod gets its own volume by the same ordinal. When the replica count goes down, pods are deleted in reverse order, from the highest ordinal, and `db-0` stays last. The controller writes the pod’s ordinal into the label `apps.kubernetes.io/pod-index` and the pod’s name into `statefulset.kubernetes.io/pod-name`.\n\nNot everyone needs the strict order. If the copies do not care who starts first, `podManagementPolicy: Parallel` allows pods to be created and deleted at the same time. The networking module covers the pods’ stable network names, and the storage module covers volumes that survive a pod being recreated.'),
    text('update',
      'У StatefulSet выкладку новой версии называют обновлением, по имени поля `updateStrategy`, но устроена она так же, как выкладка Deployment. Обновляется StatefulSet тоже по порядку, но в обратную сторону: от старшего номера к младшему, по одному поду, и каждый следующий ждёт готовности предыдущего. ReplicaSet для версий у StatefulSet нет, историю шаблонов он хранит в объектах ControllerRevision, а каждому поду пишет в метку `controller-revision-hash`, по какой версии тот создан.\n\nДля базы данных полезна возможность обновить сначала одну копию и посмотреть, как она себя ведёт. Для этого в стратегии обновления есть граница `partition`: обновляются только поды с номером не меньше её значения, остальные остаются на прежней версии, даже если их пересоздать. Граница, поднятая до числа реплик, останавливает обновление совсем, а опущенная до нуля доводит его до конца. Стратегия `OnDelete` отдаёт решение человеку: новый шаблон получает только под, который удалили вручную.',
      'A StatefulSet also updates in order, but in the other direction: from the highest ordinal to the lowest, one pod at a time, each waiting for the previous one to be ready. A StatefulSet has no ReplicaSets for versions; it keeps the template history in ControllerRevision objects and writes into every pod’s label `controller-revision-hash` which version the pod was created from.\n\nFor a database it helps to update one copy first and see how it behaves. The update strategy has a `partition` boundary for that: only pods with an ordinal not less than its value are updated, and the rest stay on the previous version even if they are recreated. A boundary raised to the replica count stops the update altogether, and lowered to zero it finishes it. The `OnDelete` strategy leaves the decision to a person: only a pod deleted by hand gets the new template.'),
    term('try-partition', STS_UP, PARTITION_TASKS, bi(
      'StatefulSet `db` уже работает в трёх репликах версии 1.0. Выложите новую версию сначала на одну копию, а потом на все.',
      'The StatefulSet `db` is already running: three replicas of version 1.0. Roll out the new version to one copy first, then to all of them.',
    )),
    quiz('q-sts', 'deep.q.sts-delete', 'deep.q.sts-partition'),
    text('ds-idea',
      'Теперь второй контроллер. Представьте охрану в здании, где на каждом этаже должен сидеть один охранник. Сколько всего охранников, решает не начальник охраны, а число этажей: достроили этаж — появился охранник, закрыли этаж — охранник ушёл. [[deep.daemonset|DaemonSet]] устроен так же: числа реплик у него нет, он держит по одному поду на каждом подходящем узле. Так работают агенты, которые должны быть на каждой машине кластера: сборщики журналов, экспортёры метрик, сетевой плагин CNI, о котором шла речь в первом модуле, драйверы хранилища.',
      'Now the second controller. Picture security in a building where every floor must have one guard. How many guards there are is decided not by the head of security but by the number of floors: a floor is added, a guard appears; a floor is closed, its guard leaves. A [[deep.daemonset|DaemonSet]] works the same way: it has no replica count; it keeps one pod on every suitable node. This is how agents that must be on every machine of the cluster run: log collectors, metrics exporters, the CNI network plugin from module 1, storage drivers.'),
    term('try-ds', DS_LAB, DS_TASKS, bi(
      'Перед вами кластер из трёх узлов. В файле `agent.yaml` описан DaemonSet `agent`, контейнер которого ничего не делает и только ждёт: в настоящем агенте здесь был бы сборщик журналов.',
      'A cluster of three nodes. The file `agent.yaml` describes the DaemonSet `agent`, whose container does nothing but wait: a real agent would have a log collector here.',
    )),
    text('ds-how',
      'Чтобы под оказался именно на своём узле, контроллер DaemonSet прописывает каждому поду правило размещения, которое подходит только одному узлу: `nodeAffinity` с условием `matchFields` по имени узла. Сам под на узел ставит обычный планировщик, поэтому поды DaemonSet подчиняются тем же правилам, что и остальные, и о них пойдёт речь в следующих уроках. Ограничить набор узлов можно `nodeSelector` или node affinity в шаблоне, как вы сделали с меткой `logs=on`.\n\nОдно отличие всё же есть. Kubernetes ставит служебные запреты (taints) узлам, которые не готовы, выведены на обслуживание или которым не хватает памяти или диска, и обычные поды на такие узлы не попадают. Контроллер DaemonSet добавляет своим подам исключения для этих запретов, потому что агенты нужны и на больном узле: без сетевого модуля узел не выздоровеет, а без сборщика журналов никто не узнает, что с ним случилось. Что такое запреты и исключения из них, разберёт урок о планировщике.',
      'To put a pod on exactly its node, the DaemonSet controller gives every pod a placement rule that matches only one node: a `nodeAffinity` with a `matchFields` term on the node’s name. The ordinary scheduler places the pod, so DaemonSet pods obey the same rules as the rest, which the next lessons cover. You can narrow the set of nodes with a `nodeSelector` or node affinity in the template, as you did with the label `logs=on`.\n\nThere is one difference, though. Kubernetes taints nodes that are not ready, under maintenance or short of memory or disk, and ordinary pods do not land on them. The DaemonSet controller gives its pods tolerations for these taints, because agents are needed on a sick node too: without the network plugin the node will not recover, and without the log collector nobody learns what happened to it. The scheduler lesson covers what taints and tolerations are.'),
    ...more(...model('workloads', 'deep.d.workloads', bi(
      'Это справочная схема, которая сводит четыре контроллера модуля в одну картину: Deployment, StatefulSet, DaemonSet и CronJob с Job, о котором пойдёт речь в следующем уроке. У каждой колонки подписано, что контроллер обещает и какие метки пишет в свои поды.',
      'This is a reference diagram for those who want to put the module’s four controllers into one picture: Deployment, StatefulSet, DaemonSet, and CronJob with Job, which the next lesson covers. Every column says what the controller promises and which labels it writes into its pods. In a live session it can be skipped.',
    ), bi('Щёлкните по любому объекту, чтобы открыть карточку: что это, кто его создаёт и какой командой его увидеть.', 'Click any object to open its card: what it is, who creates it and which command shows it.'))),
    quiz('q-ds', 'deep.q.ds-cordon'),
    practice(),
  ],
};

