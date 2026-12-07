// Lesson 5 of module 4 «Поды относительно друг друга: affinity и
// распределение по зонам». Order: the idea (do not put all the eggs in one
// basket; colleagues at one table), the first step with required
// anti-affinity on two workers, preferred, then the spread by zones with
// the model deep.tetris.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, options } from '../shared';
import { SPREAD_ANTI, SPREAD_ZONES } from './setups';
import { live, model, obj, objs, podsOf, practice, quiz, ready, term, text } from './shared';
import { M, srcs } from './sources';

const web = (f: Facts) => podsOf(f, 'web').filter(live);
const anti = (f: Facts) => obj(f, 'Deployment', 'web')?.spec?.template?.spec?.affinity?.podAntiAffinity;
const spreadRule = (f: Facts): Obj | undefined => obj(f, 'Deployment', 'web')?.spec?.template?.spec?.topologySpreadConstraints?.[0];
const zoneOf = (f: Facts, p: Obj) => objs(f, 'Node', '').find((n) => n.metadata.name === p.spec?.nodeName)?.metadata?.labels?.['topology.kubernetes.io/zone'];
const perZone = (f: Facts) => {
  const m: Record<string, number> = {};
  for (const p of web(f).filter(ready)) {
    const z = zoneOf(f, p) ?? '?';
    m[z] = (m[z] ?? 0) + 1;
  }
  return m;
};

const NODES_WHY = bi(
  'Исход задания зависит от точного числа рабочих узлов и их зон. В симуляторе рабочих узлов два или четыре, и у них есть метки зон, а у настоящего кластера свои узлы, поэтому задание проверяется в симуляторе.',
  'The outcome of this task depends on the exact number of workers and their zones: the simulator has two or four with zone labels, while a real cluster has its own nodes, so the task is checked in the simulator.',
);
const NODE_COUNT_SIM_ONLY = NODES_WHY;

export const ANTI_TASKS: Task[] = [
  {
    id: 'pending',
    prompt: bi('Создайте Deployment `web` из файла `web.yaml`: три реплики, и никакие две не должны оказаться на одном узле. Сколько подов запустится на двух рабочих узлах? Причину, по которой оставшийся под не запустился, найдите в `kubectl describe pod`.', 'Create the Deployment `web` from `web.yaml`: three replicas, no two of which may share a node. How many pods start on two workers? Find the reason for the one left over in `kubectl describe pod`.'),
    check: {
      when: (f) => {
        const placed = web(f).filter((p) => p.spec?.nodeName);
        return web(f).length === 3 && placed.length === 2 && placed.every(ready) && new Set(placed.map((p) => p.spec.nodeName)).size === 2;
      },
    },
    chips: 'kubectl apply -f web.yaml && kubectl get pods -o wide',
    real: { simOnly: NODE_COUNT_SIM_ONLY, onServer: { simOnly: NODES_WHY } },
  },
  {
    id: 'preferred',
    prompt: bi('В файле `web-soft.yaml` то же правило записано как пожелание (`preferred…`). Сравните файлы и замените Deployment вторым: удалите его и создайте из `web-soft.yaml`. Теперь должны работать все три реплики.', 'In `web-soft.yaml` the same rule is written as a preference (`preferred…`). Compare the files and replace the Deployment with the second one: delete it and create it from `web-soft.yaml`. Now all three replicas must run.'),
    check: {
      when: (f) => !!anti(f)?.preferredDuringSchedulingIgnoredDuringExecution && !anti(f)?.requiredDuringSchedulingIgnoredDuringExecution && web(f).length === 3 && web(f).every(ready),
    },
    chips: 'diff web.yaml web-soft.yaml; kubectl delete -f web.yaml && kubectl apply -f web-soft.yaml',
    real: { simOnly: NODE_COUNT_SIM_ONLY, onServer: { simOnly: NODES_WHY } },
  },
];

export const ZONE_TASKS: Task[] = [
  {
    id: 'zones',
    prompt: bi('Посмотрите на узлы с их зонами (`kubectl get nodes -L topology.kubernetes.io/zone`) и создайте Deployment `web` из файла `web.yaml`. Как четыре реплики разошлись по зонам?', 'Look at the nodes with their zones (`kubectl get nodes -L topology.kubernetes.io/zone`) and create the Deployment `web` from `web.yaml`. How did the four replicas spread over the zones?'),
    check: { when: (f) => perZone(f)['zone-a'] === 2 && perZone(f)['zone-b'] === 2 },
    chips: 'kubectl get nodes -L topology.kubernetes.io/zone && kubectl apply -f web.yaml && kubectl get pods -o wide',
    real: { simOnly: NODE_COUNT_SIM_ONLY, onServer: { simOnly: NODES_WHY } },
  },
  {
    id: 'stuck',
    prompt: bi('Закройте для новых подов оба узла зоны zone-b, worker-3 и worker-4, командой `kubectl cordon` и увеличьте число реплик до шести. Сколько подов запустится и почему остальные ждут?', 'Cordon both nodes of zone zone-b, worker-3 and worker-4, with `kubectl cordon` and raise the replica count to six. How many pods start, and why do the others wait?'),
    check: {
      when: (f) => obj(f, 'Deployment', 'web')?.spec?.replicas === 6 && spreadRule(f)?.whenUnsatisfiable === 'DoNotSchedule' && web(f).filter((p) => !p.spec?.nodeName).length >= 1 && perZone(f)['zone-a'] === 3,
    },
    chips: 'kubectl cordon worker-3 && kubectl cordon worker-4 && kubectl scale deployment web --replicas=6 && kubectl get pods -o wide',
    real: { simOnly: NODE_COUNT_SIM_ONLY, onServer: { simOnly: NODES_WHY } },
  },
  {
    id: 'anyway',
    prompt: bi('Разрешите перекос, пока зона zone-b на обслуживании: поменяйте в правиле `whenUnsatisfiable` на `ScheduleAnyway`. Все шесть реплик должны заработать; помните, что `kubectl apply -f web.yaml` вернёт и число реплик из файла.', 'Allow the skew while zone zone-b is under maintenance: change `whenUnsatisfiable` in the rule to `ScheduleAnyway`. All six replicas must run; keep in mind that `kubectl apply -f web.yaml` also brings back the replica count from the file.'),
    check: {
      when: (f) => spreadRule(f)?.whenUnsatisfiable === 'ScheduleAnyway' && web(f).length === 6 && web(f).every(ready),
      fail: [{ if: (f) => spreadRule(f)?.whenUnsatisfiable === 'ScheduleAnyway' && obj(f, 'Deployment', 'web')?.spec?.replicas !== 6, say: bi('Правило поменялось, но вместе с ним из файла вернулось и прежнее число реплик. Увеличьте его снова до шести.', 'The rule changed, but the old replica count came back from the file with it. Raise it to six again.') }],
    },
    chips: `sed -i 's/DoNotSchedule/ScheduleAnyway/' web.yaml && kubectl apply -f web.yaml && kubectl scale deployment web --replicas=6`,
    real: { simOnly: NODE_COUNT_SIM_ONLY, onServer: { simOnly: NODES_WHY } },
  },
];

export const SPREAD_QUIZ: QuizItem[] = [
  mcq('deep.q.spread-anti', bi('У Deployment пять реплик и обязательное pod anti-affinity по ключу `kubernetes.io/hostname`. В кластере три рабочих узла. Что будет с репликами?', 'A Deployment has five replicas and a required pod anti-affinity on the key `kubernetes.io/hostname`. The cluster has three workers. What happens to the replicas?'),
    options(
      [bi('Три запустятся по одной на узел, две останутся в `Pending`.', 'Three start, one per node, and two stay `Pending`.'), bi('Обязательное правило работает как фильтр: узел, где уже есть реплика, отпадает.', 'A required rule works as a filter: a node that already has a replica drops out.')],
      [bi('Все пять запустятся, две встанут на узлы, где реплик меньше.', 'All five start; two go to the nodes with fewer replicas.'), bi('Так поведёт себя пожелание `preferred…` или правило распределения с `ScheduleAnyway`.', 'That is how a `preferred…` preference or a spread rule with `ScheduleAnyway` behaves.')],
      [bi('Ни одна не запустится, пока узлов не станет пять.', 'None start until there are five nodes.'), bi('Правило проверяется для каждого пода отдельно, и первые три место находят.', 'The rule is checked for every pod separately, and the first three find a place.')],
    ), ['deep.pod-affinity']),
  mcq('deep.q.spread-skew', bi('В кластере две зоны: в zone-a работают три пода `web`, а в zone-b один. Правило распределения задаёт `maxSkew: 1` по зоне и `DoNotSchedule`. Куда встанет следующий под?', 'Two zones: zone-a has three `web` pods, zone-b one. The rule: `maxSkew: 1` by zone, `DoNotSchedule`. Where does the next pod go?'),
    options(
      [bi('Только в zone-b.', 'Only to zone-b.'), bi('В zone-a перекос стал бы 4 − 1 = 3, а в zone-b он сократится до 3 − 2 = 1.', 'In zone-a the skew would become 4 − 1 = 3, and in zone-b it shrinks to 3 − 2 = 1.')],
      [bi('В любую зону: перекос уже нарушен, и правило больше не действует.', 'To any zone: the skew is already broken, and the rule no longer applies.'), bi('Правило проверяет каждый новый под и не пускает туда, где перекос вырастет.', 'The rule checks every new pod and keeps it from where the skew would grow.')],
      [bi('Никуда: правило уже нарушено, и под останется в `Pending`.', 'Nowhere: the rule is already broken, and the pod stays `Pending`.'), bi('Под в zone-b перекос уменьшает, и такое размещение разрешено.', 'A pod in zone-b reduces the skew, and such a placement is allowed.')],
    ), ['deep.topology-spread']),
];

export const spread: Lesson = {
  id: 'deep.spread',
  block: 'deep',
  title: bi('Как поды размещаются рядом и порознь: affinity и распределение по зонам', 'Placing pods together and apart: affinity and zone spreading'),
  summary: bi(
    'Pod affinity ставит под рядом с другими подами, anti-affinity — подальше от них, а правило распределения по топологии раскладывает реплики по зонам и узлам равномерно. Обязательные правила оставляют лишние поды в Pending, пожелания уступают, когда выполнить их нельзя.',
    'Pod affinity puts a pod next to other pods, anti-affinity keeps it away from them, and a topology spread constraint spreads replicas evenly over zones and nodes. Required rules leave extra pods Pending; preferences give way when they cannot be met.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.filter-score', 'deep.node-affinity', 'deep.deployment', 'deep.label', 'deep.selector'],
  tier: 'core',
  minutes: 45,
  sources: srcs([M.assign, M.spread]),
  sections: [
    text('hook',
      'Три реплики веб-сервера должны пережить отказ одного узла, и в манифесте их три. Но если планировщик поставил все три на один узел, потому что там было больше всего свободного места, то отказ этого узла выключит сервис целиком. Правила прошлого урока сравнивают под с узлами, а здесь нужно сравнить под с другими подами.',
      'Three replicas of a web server must survive the loss of one node, and the manifest has three. But if the scheduler put all three on one node because it had the most free room, the loss of that node turns the whole service off. The rules of the previous lesson compare a pod with nodes; here a pod has to be compared with other pods.',
      'hook'),
    text('idea',
      'Компания, которая отправляет руководителей на конференцию, не сажает их всех в один самолёт: если с самолётом что-то случится, компания останется без руководства. Это anti-affinity, правило «подальше от своих». Обратное правило, affinity, — «поближе к своим»: двое коллег, которые всю дорогу будут работать вместе, просят места рядом. Третье правило — равномерность: если самолётов два, лучше посадить в каждый половину делегации, чем всех в один, а одного в другой.\n\nВ Kubernetes эти три правила записываются в под. [[deep.pod-affinity|Pod affinity и anti-affinity]] говорят, рядом с какими подами (по их [[deep.label|меткам]]) ставить или не ставить этот под, а [[deep.topology-spread|распределение по топологии]] (`topologySpreadConstraints`) говорит, насколько неравномерно поды могут разойтись. Что значит «рядом», задаёт ключ топологии `topologyKey`, то есть метка узла: с ключом `kubernetes.io/hostname` «рядом» значит «на одном узле», с ключом `topology.kubernetes.io/zone` — «в одной зоне».',
      'A company sending its executives to a conference does not put them all on one plane: if something happens to the plane, the company is left without leadership. That is anti-affinity, the rule “away from your own”. The opposite rule, affinity, is “close to your own”: two colleagues who will work together all the way ask for seats side by side. The third rule is evenness: with two planes it is better to put half the delegation on each than all but one on one of them.\n\nIn Kubernetes these three rules are written into the pod. [[deep.pod-affinity|Pod affinity and anti-affinity]] say next to which pods (by their [[deep.label|labels]]) to put or not to put this pod, and [[deep.topology-spread|topology spread constraints]] (`topologySpreadConstraints`) say how unevenly the pods may spread. What “next to” means is set by the topology key `topologyKey`, a node label: with `kubernetes.io/hostname` “next to” means “on the same node”, with `topology.kubernetes.io/zone` “in the same zone”.'),
    term('try-anti', SPREAD_ANTI, ANTI_TASKS, bi(
      'В кластере два рабочих узла, а управляющий узел закрыт запретом. В файле `web.yaml` у Deployment `web` три реплики и обязательное правило: не ставить под на узел, где уже есть под с меткой `app: web`.',
      'Two workers; the control-plane node is tainted. In `web.yaml` the Deployment `web` has three replicas and a required rule: do not put a pod on a node that already has a pod labelled `app: web`.',
    )),
    text('affinity',
      'Обязательное правило `requiredDuringSchedulingIgnoredDuringExecution` работает как фильтр: узел, где уже есть под с подходящими метками, отпадает, и третья реплика на двух узлах остаётся в `Pending` с причиной `node(s) didn\'t match pod anti-affinity rules`. Пожелание `preferredDuringSchedulingIgnoredDuringExecution` с весом работает на этапе оценки: узлы с соседом получают меньше баллов, но не отпадают, поэтому реплики расходятся по узлам, пока это возможно, а потом встают куда получится. Поэтому в задании Deployment пришлось удалить и создать заново: обычная выкладка застряла бы, потому что старые поды с обязательным правилом не пускают новые поды с той же меткой на свои узлы.\n\nPod affinity записывается так же, в поле `podAffinity`, и обычно применяется, чтобы поставить кеш на тот же узел или в ту же зону, что и приложение, которое к нему обращается. Оба правила дорого обходятся планировщику в больших кластерах, потому что для каждого узла нужно перебрать поды на нём, поэтому для равномерного распределения есть отдельный, более дешёвый механизм.',
      'A required rule `requiredDuringSchedulingIgnoredDuringExecution` works as a filter: a node that already has a pod with matching labels drops out, and the third replica on two nodes stays `Pending` with the reason `node(s) didn\'t match pod anti-affinity rules`. A weighted preference `preferredDuringSchedulingIgnoredDuringExecution` works at scoring: nodes with a neighbour get fewer points but do not drop out, so replicas spread over the nodes while that is possible and then land wherever they can. That is why the task had you delete the Deployment and create it again: an ordinary rollout would get stuck, because the old pods with the required rule keep new pods with the same label off their nodes.\n\nPod affinity is written the same way, in `podAffinity`, and is usually used to put a cache on the same node or in the same zone as the application that calls it. Both rules are costly for the scheduler in large clusters, because for every node it has to go through the pods on it, so even spreading has a separate, cheaper mechanism.'),
    text('spread',
      'Правило распределения считает поды с указанными метками в каждом домене топологии, например в каждой зоне, и следит за перекосом — разницей между самым заполненным и самым пустым доменом. `maxSkew: 1` разрешает разницу не больше чем в один под. Если новый под увеличил бы перекос сверх этого, то при `whenUnsatisfiable: DoNotSchedule` домен отпадает при фильтрации, а при `ScheduleAnyway` правило становится пожеланием и только влияет на баллы. В отличие от anti-affinity, правило не запрещает нескольким подам стоять в одном домене: шесть реплик на две зоны разойдутся по три.\n\nДомены считаются по меткам всех узлов, которые подходят поду по `nodeSelector` и node affinity, в том числе закрытых командой cordon. Поэтому, когда зона на обслуживании, правило с `DoNotSchedule` не даёт сложить все реплики в оставшуюся зону и держит лишние в `Pending`. Это защищает от перекоса, когда зона вернётся, но мешает запустить реплики сейчас, и выбор между двумя вариантами — решение для каждого приложения. Поле `nodeTaintsPolicy: Honor` в правиле меняет подсчёт: узлы с запретами, для которых у пода нет исключения, в том числе закрытые командой cordon, из него выпадают.',
      'A spread constraint counts the pods with the given labels in every topology domain, for example every zone, and watches the skew, the difference between the fullest and the emptiest domain. `maxSkew: 1` allows a difference of at most one pod. If a new pod would grow the skew beyond that, then with `whenUnsatisfiable: DoNotSchedule` the domain drops out at filtering, and with `ScheduleAnyway` the rule becomes a preference and only affects the points. Unlike anti-affinity, the rule does not forbid several pods in one domain: six replicas over two zones go three and three.\n\nDomains are counted by the labels of all nodes that suit the pod by `nodeSelector` and node affinity, including cordoned nodes. So while a zone is under maintenance, a rule with `DoNotSchedule` does not let all replicas pile into the remaining zone and keeps the extra ones `Pending`. That protects against skew when the zone comes back but gets in the way of raising replicas now, and the choice between the two is a decision for every application. The field `nodeTaintsPolicy: Honor` in the rule changes the count: nodes with taints the pod does not tolerate, cordoned nodes among them, drop out of it.'),
    term('try-zones', SPREAD_ZONES, ZONE_TASKS, bi(
      'В этом кластере четыре рабочих узла в двух зонах: worker-1 и worker-2 в zone-a, worker-3 и worker-4 в zone-b. В файле `web.yaml` у Deployment `web` правило распределения по зоне с `maxSkew: 1` и `DoNotSchedule`.',
      'This cluster has four workers in two zones: worker-1 and worker-2 in zone-a, worker-3 and worker-4 in zone-b. In `web.yaml` the Deployment `web` has a zone spread constraint with `maxSkew: 1` and `DoNotSchedule`.',
    )),
    text('zones-answer',
      'Четыре реплики разошлись по две на зону, потому что правило держит перекос не больше одного пода. После cordon и увеличения до шести запустился один новый под: в zone-a стало три пода, а в zone-b осталось два. Следующий под в zone-a дал бы перекос 4 − 2 = 2, а узлы zone-b закрыты для новых подов, но по-прежнему считаются доменом, поэтому шестая реплика ждёт в `Pending`.',
      'The four replicas went two to each zone, because the rule keeps the skew at one pod at most. After the cordon and the scale to six, one new pod started: zone-a now has three pods against two in zone-b. The next pod in zone-a would make the skew 4 − 2 = 2, and the zone-b nodes are closed to new pods yet still count as a domain, so the sixth replica waits in `Pending`.',
      'review'),
    ...model('look', 'deep.tetris', bi(
      'В модели четыре узла в двух зонах показаны столбиками, а поды падают в них по одному, как фигуры в тетрисе. Высота каждого блока — запрос пода, а не его настоящее потребление, потому что планировщик видит только запросы. Перед каждым падением узлы, которые не подходят, бледнеют и показывают причину, а оставшиеся получают баллы. Под рисунком считается перекос по зонам. Модель упрощает две вещи: при равных баллах она всегда выбирает узел, который стоит левее, а настоящий планировщик выбирает случайно, и в ней нет распределения по зонам, которое кластер применяет ко всем подам по умолчанию, поэтому в терминале поды одного Deployment расходятся по узлам ровнее, чем здесь.',
      'In the model four nodes in two zones are columns, and pods fall into them one by one like tetris pieces. The height of every block is the pod’s request, not its real usage, because the scheduler sees only requests. Before each drop the nodes that do not fit fade and show the reason, and the rest get points. Under the drawing the skew by zone is counted. The model simplifies two things: on equal scores it always picks the node further left, while the real scheduler picks at random, and it lacks the default zone spread a cluster applies to every pod, so in the terminal the pods of one Deployment spread across nodes more evenly than here.',
    ), bi(
      'Пройдите шаги кнопкой «Шаг вперёд». Затем в группе «Правила размещения» включите обязательное anti-affinity и поставьте реплик больше, чем узлов; потом выключите его и включите распределение по зоне, переключая DoNotSchedule и ScheduleAnyway. В блоке «Сломать» есть под без запросов: посмотрите, как планировщик сложит такие поды на узел, который по запросам выглядит пустым.',
      'Go through the steps with “Step forward”. Then in the “Placement rules” group switch on required anti-affinity and set more replicas than nodes; then switch it off and switch on the zone spread, toggling DoNotSchedule and ScheduleAnyway. “Break it” has a pod without requests: see how the scheduler piles all such pods onto one node.',
    )),
    quiz('q-spread', 'deep.q.spread-anti', 'deep.q.spread-skew'),
    practice(),
  ],
};
