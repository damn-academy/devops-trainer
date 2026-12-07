// Lesson 7 of module 4 «Обслуживание узла: cordon, drain и бюджет
// перебоев». Order: the idea (closing one floor of an office for repairs
// while at least two of three stay at reception), the first step with a PDB and a drain,
// the eviction API, the stuck drain, the paths by which pods leave a node
// as detail material.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import { mcq, more, options } from '../shared';
import { DRAIN_LAB, DRAIN_STUCK } from './setups';
import { live, model, nodeName, nodeObj, obj, podsOf, practice, printed, quiz, ready, term, text } from './shared';
import { M, srcs } from './sources';

const pdb = (f: Facts) => obj(f, 'PodDisruptionBudget', 'web');
const web = (f: Facts) => podsOf(f, 'web').filter(live);
const onW1 = (f: Facts) => web(f).filter((p) => p.spec?.nodeName === nodeName(f, 'worker-1'));
const cordoned = (f: Facts) => nodeObj(f, 'worker-1')?.spec?.unschedulable === true;
const agentOnW1 = (f: Facts) => podsOf(f, 'agent').some((p) => live(p) && p.spec?.nodeName === nodeName(f, 'worker-1'));
const drained = (f: Facts) => cordoned(f) && onW1(f).length === 0 && web(f).length === 3 && web(f).every(ready);
const allowsOne = (f: Facts) => pdb(f)?.spec?.maxUnavailable === 1 || (pdb(f)?.spec?.minAvailable !== undefined && pdb(f)!.spec.minAvailable <= 2);

const simOnly = (ts: Task[]): Task[] => ts.map((t) => ({ ...t, real: { simOnly: MAINT_WHY, onServer: { simOnly: MAINT_WHY } } }));
const MAINT_WHY = bi(
  'Задание рассчитано на три рабочих узла с одним подом web на каждом; на настоящем кластере раскладка подов зависит от числа его узлов, и на выбранном узле пода web может не оказаться, поэтому задание проверяется в симуляторе.',
  'The task assumes three workers with one web pod on each; on a real cluster the placement depends on how many nodes it has, and the chosen node may hold no web pod at all, so the task is checked in the simulator.',
);

export const DRAIN_TASKS: Task[] = simOnly([
  {
    id: 'pdb',
    prompt: bi('Разрешите сервису `web` терять при обслуживании не больше одного пода: создайте бюджет перебоев `web` с `maxUnavailable: 1` для подов с меткой `app=web`. Посмотрите столбец ALLOWED DISRUPTIONS в `kubectl get pdb`.', 'Allow the service `web` to lose at most one pod during maintenance: create the disruption budget `web` with `maxUnavailable: 1` for the pods labelled `app=web`. Look at the ALLOWED DISRUPTIONS column of `kubectl get pdb`.'),
    check: { when: (f) => pdb(f)?.spec?.maxUnavailable === 1 && pdb(f)?.spec?.selector?.matchLabels?.app === 'web' && pdb(f)?.status?.disruptionsAllowed === 1 },
    chips: 'kubectl create pdb web --selector=app=web --max-unavailable=1 && kubectl get pdb',
  },
  {
    id: 'drain',
    prompt: bi('Подготовьте узел worker-1 к обслуживанию командой `kubectl drain`. Поды DaemonSet `agent` с узла не выселяются, поэтому команде нужен флаг, который разрешает их пропустить.', 'Prepare worker-1 for maintenance with `kubectl drain`. The DaemonSet `agent`’s pods are not evicted from the node, so the command needs the flag that allows skipping them.'),
    check: {
      when: (f) => drained(f) && agentOnW1(f),
      fail: [{ if: (f) => /cannot delete DaemonSet-managed Pods/.test(printed(f)) && onW1(f).length > 0, say: bi('Команда отказалась работать из-за пода DaemonSet. Добавьте флаг `--ignore-daemonsets`.', 'The command refused because of the DaemonSet pod. Add the flag `--ignore-daemonsets`.') }],
    },
    chips: 'kubectl drain worker-1 --ignore-daemonsets && kubectl get pods -o wide',
  },
  {
    id: 'uncordon',
    prompt: bi('Обслуживание закончено. Снова откройте worker-1 для подов.', 'Maintenance is over. Uncordon worker-1.'),
    check: { when: (f) => !cordoned(f) && web(f).length === 3 && web(f).every(ready) },
    chips: 'kubectl uncordon worker-1 && kubectl get nodes',
  },
]);

export const STUCK_TASKS: Task[] = simOnly([
  {
    id: 'stuck',
    prompt: bi('У сервиса `web` уже есть бюджет перебоев. Запустите `kubectl drain worker-1 --ignore-daemonsets --timeout=30s` и прочитайте, что команда печатает.', 'The service `web` already has a disruption budget. Run `kubectl drain worker-1 --ignore-daemonsets --timeout=30s` and read what the command prints.'),
    check: { when: (f) => cordoned(f) && onW1(f).length === 1, stdout: /violate the pod's disruption budget/ },
    chips: 'kubectl get pdb && kubectl drain worker-1 --ignore-daemonsets --timeout=30s',
  },
  {
    id: 'fix',
    prompt: bi('Бюджет требует, чтобы все три пода всегда были готовы, и не разрешает ни одного выселения. Исправьте его так, чтобы при обслуживании мог отсутствовать один под, и доведите `drain` до конца.', 'The budget requires all three pods to be ready at all times and allows no eviction at all. Fix it so that one pod may be missing during maintenance, and finish the `drain`.'),
    check: {
      when: (f) => allowsOne(f) && drained(f),
      fail: [{ if: (f) => !pdb(f) && drained(f), say: bi('Узел освобождён, но бюджет удалён совсем, и при следующем обслуживании сервис ничто не защитит. Создайте бюджет заново с `maxUnavailable: 1`.', 'The node is drained, but the budget is gone altogether, and nothing protects the service at the next maintenance. Create the budget again with `maxUnavailable: 1`.') }],
    },
    chips: `kubectl patch pdb web --type=merge -p '{"spec":{"minAvailable":null,"maxUnavailable":1}}' && kubectl drain worker-1 --ignore-daemonsets`,
  },
]);

export const DRAIN_QUIZ: QuizItem[] = [
  mcq('deep.q.drain-delete', bi('Под защищён бюджетом перебоев, который сейчас не разрешает ни одного нарушения. Что ответит команда `kubectl delete pod web-1`?', 'A pod is covered by a disruption budget that allows no disruption right now. What does `kubectl delete pod web-1` answer?'),
    options(
      [bi('Удалит под, потому что обычное удаление бюджеты не проверяет.', 'It deletes the pod: a plain delete does not check budgets.'), bi('Бюджет проверяет только API выселения, которым пользуется `kubectl drain`.', 'Only the eviction API, which `kubectl drain` uses, checks budgets.')],
      [bi('Откажет с ошибкой 429.', 'It refuses with error 429.'), bi('Ответ 429 даёт API выселения, а `kubectl delete` к нему не обращается.', 'The 429 answer comes from the eviction API, and `kubectl delete` does not use it.')],
      [bi('Будет ждать, пока бюджет разрешит.', 'It waits until the budget allows.'), bi('Ждёт и повторяет попытки `kubectl drain`, а не `kubectl delete`.', 'It is `kubectl drain` that waits and retries, not `kubectl delete`.')],
    ), ['deep.eviction-api']),
  mcq('deep.q.drain-minavail', bi('У Deployment три реплики и бюджет `minAvailable: 3`. Что произойдёт при `kubectl drain` узла, где работает одна из них?', 'A Deployment has three replicas and a budget of `minAvailable: 3`. What happens on `kubectl drain` of a node running one of them?'),
    options(
      [bi('Команда будет бесконечно повторять попытку выселения, пока бюджет не поменяют.', 'The command retries the eviction forever until the budget is changed.'), bi('Бюджет разрешает ноль нарушений, а четвёртая реплика сама не появится.', 'The budget allows zero disruptions, and no fourth replica appears by itself.')],
      [bi('Deployment создаст четвёртую реплику, и выселение пройдёт.', 'The Deployment creates a fourth replica, and the eviction goes through.'), bi('Deployment держит три реплики и не знает о бюджете.', 'The Deployment keeps three replicas and knows nothing of the budget.')],
      [bi('Под удалится, но узел останется открытым для новых подов.', 'The pod is deleted, but the node stays schedulable.'), bi('Узел закрывается для новых подов первым шагом, ещё до выселений, а выселение запрещено бюджетом.', 'The node is cordoned as the first step, before any eviction, and the eviction is forbidden by the budget.')],
    ), ['deep.pdb']),
  mcq('deep.q.drain-failure', bi('От какого события бюджет перебоев не защищает?', 'Which event does a disruption budget not protect against?'),
    options(
      [bi('Отказ узла, на котором работали два пода из трёх.', 'The failure of a node that ran two of the three pods.'), bi('Бюджет действует только на плановые перебои, то есть на выселения через API.', 'The budget covers only planned disruptions, that is, evictions through the API.')],
      [bi('`kubectl drain` узла, на котором работают два пода из трёх.', '`kubectl drain` of a node running two of the three pods.'), bi('Команда drain выселяет поды через API выселения и соблюдает бюджет.', 'Drain evicts through the eviction API and respects the budget.')],
      [bi('Автомасштабировщик кластера удаляет недогруженный узел.', 'The cluster autoscaler removes an underused node.'), bi('Автомасштабировщик освобождает узел тем же API выселения и тоже соблюдает бюджет.', 'The autoscaler drains a node through the same eviction API and respects the budget too.')],
    ), ['deep.pdb']),
];

export const drain: Lesson = {
  id: 'deep.drain',
  block: 'deep',
  title: bi('Обслуживание узла: cordon, drain и бюджет перебоев', 'Node maintenance: cordon, drain and disruption budgets'),
  summary: bi(
    'Перед обслуживанием узел закрывают для новых подов, а его поды выселяют по одному через API выселения. Бюджет перебоев говорит, сколько подов приложения можно потерять одновременно, и выселение ждёт, пока замена не станет готовой.',
    'Before maintenance a node is cordoned, and its pods are evicted one by one through the eviction API. A disruption budget says how many of an application’s pods may be lost at once, and the eviction waits until the replacement is ready.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.taint', 'deep.daemonset', 'deep.deployment', 'deep.readiness', 'deep.grace-period', 'deep.selector'],
  tier: 'core',
  minutes: 50,
  sources: srcs([M.drain, M.disruptions, M.pdbTask, M.eviction]),
  sections: [
    text('hook',
      'Узлу нужно обновить ядро и перезагрузиться. Если просто выключить машину, поды на ней завершатся аварийно, а пересоздание займёт минуты, пока кластер не заметит пропажу узла. Если удалить поды вручную, может случиться, что две из трёх реплик сервиса работали на этом узле, и на время пересоздания сервис останется на одной. Для планового обслуживания в Kubernetes есть порядок, который учитывает и то и другое.',
      'A node needs a kernel update and a reboot. If you just switch the machine off, its pods end abnormally, and recreating them takes minutes until the cluster notices the node is gone. If you delete the pods by hand, it may happen that two of the service’s three replicas lived on this node, and while they are recreated the service runs on one. Kubernetes has a procedure for planned maintenance that takes care of both.',
      'hook'),
    text('idea',
      'Представьте ремонт одного этажа в офисе. Сначала на дверь вешают табличку «закрыто», чтобы туда никого больше не сажали, но те, кто уже работает, пока остаются. Потом сотрудников переселяют на другие этажи по одному. В офисе действует правило: на ресепшене всегда сидят не меньше двух из трёх дежурных. Поэтому одного дежурного с ремонтируемого этажа можно перевести сразу, а второго — только когда первый уже сел за стойку на другом этаже. Если бы правило требовало всех троих, ремонт не начался бы никогда: увести нельзя было бы ни одного.\n\nВ Kubernetes табличка «закрыто» — команда [[deep.cordon|`kubectl cordon`]], которая закрывает узел для новых подов. Переселение по одному — команда [[deep.drain|`kubectl drain`]]: она так же закрывает узел и выселяет поды через [[deep.eviction-api|API выселения]]. Правило ресепшена — [[deep.pdb|бюджет перебоев (PodDisruptionBudget)]], объект, который говорит, сколько подов приложения можно потерять одновременно. Пока выселение нарушило бы бюджет, API выселения его не выполняет, и `drain` ждёт.',
      'Picture renovating one floor of an office. First a “closed” sign goes on the door so that nobody else is seated there, while those already working stay for now. Then the staff move to other floors one by one. The office has a rule: at least two of the three on duty always sit at reception. So one of them can be moved off the floor being renovated at once, and a second one only once the first has sat down at the desk on another floor. If the rule demanded all three, the renovation would never start: not a single one could be moved.\n\nIn Kubernetes the “closed” sign is [[deep.cordon|`kubectl cordon`]], which marks a node unschedulable. Moving people one by one is [[deep.drain|`kubectl drain`]]: it cordons the node and evicts the pods through the [[deep.eviction-api|eviction API]]. The reception rule is a [[deep.pdb|PodDisruptionBudget]], an object that says how many of an application’s pods may be lost at once. While an eviction would break the budget, the eviction API does not carry it out, and `drain` waits.'),
    term('try-drain', DRAIN_LAB, DRAIN_TASKS, bi(
      'В кластере три рабочих узла. Deployment `web` из трёх реплик разложен по одной на узел, а DaemonSet `agent` держит по поду на каждом узле.',
      'Three workers. The Deployment `web` with three replicas has one on each node, and the DaemonSet `agent` keeps a pod on every node.',
    )),
    text('eviction',
      'Команда `kubectl drain` — это логика самой программы kubectl, у API-сервера такого действия нет. Сначала она делает то же, что `cordon`: ставит узлу `spec.unschedulable: true`, и новые поды на него не попадают. Потом для каждого пода на узле отправляет запрос в подресурс `pods/<имя>/eviction`. API-сервер находит бюджеты, которые выбирают этот под, и смотрит в их статусе поле `disruptionsAllowed`, которое считает контроллер бюджетов по числу готовых подов. Если число больше нуля, под удаляется с обычным сроком на завершение, контроллер создаёт замену на другом узле, а когда замена пройдёт проверку готовности, счётчик восстанавливается. Если число равно нулю, API-сервер отвечает ошибкой 429, и `drain` повторяет попытку каждые пять секунд.\n\nУ `drain` есть защитные отказы. Поды DaemonSet он не выселяет, потому что контроллер вернул бы их на тот же узел, и без флага `--ignore-daemonsets` отказывается работать совсем. Поды без контроллера он удаляет только с флагом `--force`, потому что их никто не создаст заново, а поды с томом `emptyDir` — только с `--delete-emptydir-data`, потому что данные такого тома пропадут вместе с подом.',
      '`kubectl drain` is logic of the kubectl program itself; the API server has no such action. First it does what `cordon` does: it sets `spec.unschedulable: true` on the node, and new pods do not land there. Then for every pod on the node it sends a request to the subresource `pods/<name>/eviction`. The API server finds the budgets that select the pod and looks at `disruptionsAllowed` in their status, which the disruption controller computes from the number of ready pods. If it is above zero, the pod is deleted with its usual grace period, the controller creates a replacement on another node, and once the replacement passes its readiness probe the counter recovers. If it is zero, the API server answers with error 429, and `drain` retries every five seconds.\n\n`drain` has protective refusals. It does not evict DaemonSet pods, because the controller would bring them back to the same node, and without `--ignore-daemonsets` it refuses to work at all. It deletes pods without a controller only with `--force`, because nobody will create them again, and pods with an `emptyDir` volume only with `--delete-emptydir-data`, because the data of such a volume is lost with the pod.'),
    ...model('look', 'deep.drain', bi(
      'В модели три узла, на каждом под `web` и под агента. Перед API-сервером стоит турникет бюджета со счётчиком «можно нарушить», а каждое выселение летит к нему конвертом. Турникет пропускает конверт, пока счётчик больше нуля, и отбивает его с настоящим ответом 429, когда счётчик на нуле. Под рисунком идёт вывод `kubectl drain`, как его печатает настоящая команда.',
      'The model has three nodes, each with a `web` pod and an agent pod. In front of the API server stands the budget’s turnstile with an “allowed disruptions” counter, and every eviction flies to it as an envelope. The turnstile lets an envelope through while the counter is above zero and bounces it with the real 429 answer when the counter is at zero. Under the drawing runs the output of `kubectl drain` as the real command prints it.',
    ), bi(
      'Нажмите «drain worker-1» и проследите, как счётчик падает до нуля и восстанавливается, когда замена становится готовой. Затем увеличьте задержку готовности новых подов и посмотрите, как растёт время обслуживания. В блоке «Сломать» есть бюджет, равный числу реплик, и кластер, где замене некуда встать: в обоих случаях drain застревает, но по разным причинам.',
      'Press “drain worker-1” and follow the counter dropping to zero and recovering once the replacement is ready. Then raise the readiness delay of new pods and see how the maintenance time grows. “Break it” has a budget equal to the replica count and a cluster where the replacement has nowhere to go: in both cases drain gets stuck, for different reasons.',
    )),
    text('budget',
      'Бюджет задают одним из двух полей. `minAvailable` говорит, сколько подов должно оставаться готовыми, `maxUnavailable` — сколько может отсутствовать; оба принимают число или процент. Для Deployment удобнее `maxUnavailable`: он остаётся верным при любом числе реплик, а `minAvailable`, равный числу реплик, не разрешает ни одного выселения, и обслуживание узла останавливается навсегда. Именно такой бюджет ждёт вас в следующем задании.\n\nБюджет защищает только от плановых, добровольных перебоев: выселений через API, которыми пользуются `drain`, автомасштабировщик кластера и системы обновления узлов. От отказа узла, выселения kubelet при нехватке памяти и обычного `kubectl delete pod` он не защищает, а вытеснение планировщиком учитывает его лишь по возможности. Выкладка Deployment бюджет тоже не смотрит: контроллер удаляет старые поды напрямую, а не через API выселения. От неё сервис защищают `maxUnavailable` и проверка готовности из первого урока.',
      'A budget is set with one of two fields. `minAvailable` says how many pods must stay ready, `maxUnavailable` how many may be missing; both take a number or a percentage. For a Deployment `maxUnavailable` is handier: it stays right with any replica count, while `minAvailable` equal to the replica count allows no eviction at all, and the node’s maintenance stops forever. That is exactly the budget waiting for you in the next task.\n\nA budget protects only against planned, voluntary disruptions: evictions through the API, used by `drain`, the cluster autoscaler and node upgrade tools. It does not protect against a node failure, a kubelet eviction under memory pressure or a plain `kubectl delete pod`, and scheduler preemption takes it into account only where possible. A Deployment rollout ignores the budget too: the controller deletes old pods directly, not through the eviction API. What protects the service from a rollout is `maxUnavailable` and the readiness probe from the first lesson.'),
    term('try-stuck', DRAIN_STUCK, STUCK_TASKS, bi(
      'Кластер тот же, но у сервиса `web` теперь бюджет `minAvailable: 3`.',
      'The same cluster, but the service `web` has a budget of `minAvailable: 3`.',
    )),
    quiz('q-drain', 'deep.q.drain-delete', 'deep.q.drain-minavail', 'deep.q.drain-failure'),
    ...more(...model('paths', 'deep.d.disruptions', bi(
      'Это справочная схема: все пути, которыми под может уйти с узла, рядом друг с другом. Для каждого пути отмечено, соблюдает ли он бюджет перебоев, даёт ли поду срок на завершение и создаёт ли контроллер замену. Путь «нехватка ресурсов на узле» разбирает следующий урок, поэтому схему можно открыть и после него.',
      'This is a reference diagram: every way a pod can leave its node, side by side. For each path it shows whether it respects disruption budgets, whether it gives the pod a grace period and whether the controller creates a replacement. The “node short of resources” path is covered in the next lesson, so the diagram can also be opened after it.',
    ), bi('Щёлкните по пути или по отметке на нём, чтобы открыть карточку с объяснением и командой, которой это видно.', 'Click a path or a mark on it to open a card with the explanation and the command that shows it.'))),
    practice(),
  ],
};
