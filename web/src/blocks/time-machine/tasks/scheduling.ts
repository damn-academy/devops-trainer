// Task "scheduling": keep three copies of a web server on three different
// nodes, so that one failed node takes down one copy at most. Stops: a pod
// pinned to a host (v0.2), nodeSelector with one controller per node (v1.0),
// pod anti-affinity in an alpha annotation (v1.4), affinity as a pod spec
// field with taints and tolerations (v1.6), topologySpreadConstraints (v1.19).
// verified: false for the v1.0 and v1.4 stops and for the v1.5 error of the
// v1.6 stop: no builds of v1.0–v1.5 yet; the v1.5 message follows the format
// the v1.7 build printed for the same validation. The v1.19 error is recorded
// on the v1.7 build.

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskFile } from './types';

const nodes = ['node-1', 'node-2', 'node-3'];

/** A v1beta1 pod pinned to a host (field names: pkg/api/v1beta1/types.go of v0.2). */
/** v1.0: one ReplicationController per node, each pinned with nodeSelector on the node's hostname label. */
const perNodeControllers: TaskFile = {
  name: 'web.yaml',
  body: `apiVersion: v1
kind: List
items:
${nodes.map((n, i) => `- apiVersion: v1
  kind: ReplicationController
  metadata:
    name: web-${i + 1}
  spec:
    replicas: 1
    selector:
      app: web
      copy: "${i + 1}"
    template:
      metadata:
        labels:
          app: web
          copy: "${i + 1}"
      spec:
        nodeSelector:
          kubernetes.io/hostname: ${n}
        containers:
        - name: web
          image: nginx
`).join('')}`,
};

const antiAffinity = {
  podAntiAffinity: {
    requiredDuringSchedulingIgnoredDuringExecution: [
      { labelSelector: { matchExpressions: [{ key: 'app', operator: 'In', values: ['web'] }] }, topologyKey: 'kubernetes.io/hostname' },
    ],
  },
};

/** A Deployment of three copies; extra holds the pod-spec or annotation lines of the stop, indented for the template. */
const deployment = (apiVersion: string, o: { selector?: boolean; annotations?: string; spec?: string }): TaskFile => ({
  name: 'web.yaml',
  body: `apiVersion: ${apiVersion}
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
${o.selector ? `  selector:
    matchLabels:
      app: web
` : ''}  template:
    metadata:
      labels:
        app: web
${o.annotations ?? ''}    spec:
${o.spec ?? ''}      containers:
      - name: web
        image: nginx
`,
});

const affinityField = `      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchExpressions:
              - key: app
                operator: In
                values:
                - web
            topologyKey: kubernetes.io/hostname
`;

const spreadField = `      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: kubernetes.io/hostname
        whenUnsatisfiable: DoNotSchedule
        labelSelector:
          matchLabels:
            app: web
`;

const rcLabels = { replicationController: 'web' };
const threeOf = (labels: Record<string, string>): Goal => ({ id: 'three', text: bi('Работают три копии веб-сервера.', 'Three copies of the web server are running.'), check: { type: 'running', labels, count: 3 } });
const spreadOf = (labels: Record<string, string>): Goal => ({ id: 'spread', text: bi('Все три копии стоят на разных узлах.', 'All three copies sit on different nodes.'), check: { type: 'spread', labels, nodes: 3 } });
const recoversOf = (labels: Record<string, string>): Goal => ({ id: 'recovers', text: bi('После удаления одного пода снова работают три копии.', 'After one pod is deleted, three copies run again.'), check: { type: 'recovers', labels, count: 3 } });
const three: Goal = { id: 'three', text: bi('Работают три копии веб-сервера.', 'Three copies of the web server are running.'), check: { type: 'running', labels: { app: 'web' }, count: 3 } };
const spread: Goal = { id: 'spread', text: bi('Все три копии стоят на разных узлах.', 'All three copies sit on different nodes.'), check: { type: 'spread', labels: { app: 'web' }, nodes: 3 } };
const recovers: Goal = { id: 'recovers', text: bi('После удаления одного пода снова работают три копии.', 'After one pod is deleted, three copies run again.'), check: { type: 'recovers', labels: { app: 'web' }, count: 3 } };
const goals = [three, spread, recovers];
/** v1.19: what anti-affinity cannot do. Six copies on three nodes, two on each; three stays met when the copies grow. */
const sixGoals: Goal[] = [
  { ...three, check: { type: 'running', labels: { app: 'web' }, count: 3, atLeast: true } },
  spread,
  recovers,
  { id: 'six', after: 'recovers', text: bi('После масштабирования до шести копий на каждом узле стоят ровно две.', 'After scaling to six copies, every node holds exactly two.'), check: { type: 'spread', labels: { app: 'web' }, nodes: 3, maxPerNode: 2, count: 6 } },
];

const deleteOne = { cmd: 'kubectl delete pod {pod:app=web}', goal: 'recovers', note: bi('удаляет одну из копий: имя работающего пода подставится само', 'deletes one of the copies: the name of a running pod is filled in') };
const podsWide = { cmd: 'kubectl get pods -o wide', note: bi('показывает, на каком узле стоит каждая копия', 'shows the node of every copy') };

export const SCHEDULING: Task = {
  id: 'scheduling',
  title: bi('Разложить копии по разным узлам', 'Spread the copies over different nodes'),
  situation: bi(
    'Веб-сервер работает в трёх копиях, но скедулер однажды поставил две из них на один узел, и когда этот узел вышел из строя, сайт едва справился с нагрузкой. Нужно, чтобы каждая копия гарантированно стояла на своём узле, а не по случайности.',
    'The web server runs three copies, but once the scheduler put two of them on the same node, and when that node failed the site barely kept up with the load. Each copy must be guaranteed its own node, not get one by chance.',
  ),
  features: ['node-name-host', 'node-selector', 'node-affinity', 'pod-affinity', 'taints-tolerations', 'topology-spread-constraints'],
  stops: [
    {
      // verified: false — no v0.2 build yet; RandomFit, the cleared host and kubecfg -p are read from the v0.2 tree.
      version: 'v0.2',
      title: bi('Порт узла, который не могут занять две копии', 'A host port that two copies cannot share'),
      explain: bi(
        'В 2014 году скедулер RandomFit выбирает машину для пода случайно и знает только одно ограничение: два пода, которые занимают один и тот же порт узла (hostPort), не могут стоять на одной машине. Назначить под на машину самому нельзя: поле desiredState.host API-сервер при создании пода очищает, и машину всё равно выбирает скедулер. Поэтому копии разводили по машинам портом узла: kubecfg run с флагом -p 8080:80 создаёт контроллер репликации, у копий которого порт 8080 узла ведёт на порт 80 контейнера, и скедулер не может поставить две такие копии на одну машину.',
        'In 2014 the RandomFit scheduler picks a machine for a pod at random and knows only one constraint: two pods that take the same port of the node (hostPort) cannot sit on one machine. You cannot assign a pod to a machine yourself: the API server clears the desiredState.host field when the pod is created, and the scheduler picks the machine anyway. So copies were spread over machines with a host port: kubecfg run with the -p 8080:80 flag creates a replication controller whose copies map port 8080 of the node to port 80 of the container, and the scheduler cannot put two such copies on one machine.',
      ),
      files: [],
      commands: [
        { cmd: 'kubecfg -p 8080:80 run nginx 3 web', goal: 'three', note: bi('создаёт контроллер репликации web с тремя копиями, каждая из которых занимает порт 8080 своей машины', 'creates the replication controller web with three copies, each taking port 8080 of its machine') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и машины (Host), на которые их поставил скедулер', 'shows the pods and the machines (Host) the scheduler put them on') },
        { cmd: 'kubecfg delete pods/{pod:replicationController=web}', goal: 'recovers', note: bi('удаляет одну копию; контроллер создаёт замену, и скедулер ставит её на машину, где порт 8080 свободен', 'deletes one copy; the controller creates a replacement, and the scheduler puts it on the machine where port 8080 is free') },
      ],
      goals: [threeOf(rcLabels), spreadOf(rcLabels), recoversOf(rcLabels)],
      easier: bi(
        'Раньше службу раскладывали по машинам вручную. Здесь копии держит контроллер, а разносит их по машинам скедулер, но ценой занятого порта на каждой машине: четвёртая копия на трёх машинах не встанет никуда.',
        'Before, a service was placed on machines by hand. Here a controller keeps the copies and the scheduler spreads them, at the cost of a taken port on every machine: a fourth copy on three machines has nowhere to go.',
      ),
      docs: [
        { label: bi('Скедулер RandomFit в v0.2', 'The RandomFit scheduler in v0.2'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/scheduler/randomfit.go' },
        { label: bi('API-сервер v0.2 очищает desiredState.host', 'The v0.2 API server clears desiredState.host'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/registry/etcd/etcd.go' },
        { label: bi('Флаг -p утилиты kubecfg v0.2', 'The -p flag of kubecfg v0.2'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/cmd/kubecfg/kubecfg.go' },
      ],
    },
    {
      // verified: false — no v1.0 build yet.
      version: 'v1.0',
      title: bi('nodeSelector и контроллер на каждый узел', 'nodeSelector and a controller per node'),
      explain: bi(
        'В API v1 у пода есть поле nodeSelector: под ставится только на узел, метки которого совпадают с перечисленными. У каждого узла есть метка kubernetes.io/hostname с его именем, поэтому копию можно привязать к узлу. Чтобы копия при этом пересоздавалась, её держит отдельный ReplicationController с одной копией, и таких контроллеров три, по одному на узел. Селекторы контроллеров различаются меткой copy, иначе каждый контроллер считал бы своими поды соседей.',
        'In the v1 API a pod has the nodeSelector field: the pod goes only to a node whose labels match the listed ones. Every node carries the kubernetes.io/hostname label with its name, so a copy can be pinned to a node. To have the copy recreated as well, a separate ReplicationController with one copy keeps it, and there are three such controllers, one per node. Their selectors differ in the copy label, otherwise each controller would count its neighbours’ pods as its own.',
      ),
      files: [perNodeControllers],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'three', note: bi('создаёт три ReplicationController из одного списка', 'creates three ReplicationControllers from one list') },
        { cmd: 'kubectl get nodes -L kubernetes.io/hostname', note: bi('показывает метку kubernetes.io/hostname каждого узла отдельным столбцом', 'shows the kubernetes.io/hostname label of every node in a column of its own') },
        podsWide,
        deleteOne,
      ],
      goals,
      easier: bi(
        'Пропавшую копию пересоздаёт контроллер, причём на том же узле, потому что этого требует nodeSelector. Цена этого — три контроллера вместо одного, и при выходе узла из строя его копия не переедет на другой узел.',
        'A lost copy is recreated by its controller, on the same node, because nodeSelector requires it. The price is three controllers instead of one, and when a node fails its copy does not move to another node.',
      ),
      docs: [
        { label: bi('Поле nodeSelector в API v1 (v1.0)', 'The nodeSelector field of the v1 API (v1.0)'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/pkg/api/v1/types.go' },
        { label: bi('Метки в документации v1.0', 'Labels in the v1.0 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/labels.md' },
      ],
    },
    {
      // verified: false — no v1.4 build yet.
      version: 'v1.4',
      title: bi('Pod anti-affinity в альфа-аннотации', 'Pod anti-affinity in an alpha annotation'),
      explain: bi(
        'В v1.4 правила pod anti-affinity вошли в набор скедулера по умолчанию: под не ставится на узел, где уже работает под с указанными метками. Правило пока в альфа-версии, поэтому его пишут не полем, а аннотацией scheduler.alpha.kubernetes.io/affinity со строкой JSON в шаблоне пода. Ключ топологии kubernetes.io/hostname означает «не на тот же узел». Копии снова держит один Deployment.',
        'In v1.4 pod anti-affinity rules joined the scheduler’s default set: a pod does not go to a node that already runs a pod with the given labels. The rule is still alpha, so it is written not as a field but as the scheduler.alpha.kubernetes.io/affinity annotation holding a JSON string in the pod template. The topology key kubernetes.io/hostname means “not on the same node”. One Deployment keeps the copies again.',
      ),
      files: [deployment('extensions/v1beta1', { annotations: `      annotations:\n        scheduler.alpha.kubernetes.io/affinity: '${JSON.stringify(antiAffinity)}'\n` })],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'three', note: bi('создаёт Deployment с правилом anti-affinity в аннотации', 'creates the Deployment with the anti-affinity rule in an annotation') },
        podsWide,
        deleteOne,
      ],
      goals,
      easier: bi(
        'Копии снова держит один Deployment, а не три контроллера, и узлы в нём не названы по именам: правило говорит только «не рядом с другой копией», поэтому при выходе узла из строя копия может переехать на любой свободный узел.',
        'One Deployment instead of three controllers, and no node is named: the rule only says “not next to another copy”, so when a node fails its copy can move to any free node.',
      ),
      docs: [
        { label: bi('Размещение подов в документации v1.4', 'Assigning pods to nodes in the v1.4 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.4/docs/user-guide/node-selection/index.md' },
        { label: bi('Проект pod affinity (v1.4)', 'The pod affinity design (v1.4)'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.4.0/docs/design/podaffinity.md' },
      ],
    },
    {
      version: 'v1.6',
      title: bi('Поле affinity, taints и tolerations', 'The affinity field, taints and tolerations'),
      explain: bi(
        'В v1.6 правила affinity стали полем spec.affinity пода в бета-версии, а taints и tolerations — полями узла и пода. То же правило anti-affinity теперь проверяется схемой API, и опечатка в нём даёт ошибку при создании, а не пропускается. Командой kubectl taint узел помечают так, что обычные поды на него не встают: на него встанут только поды с подходящим toleration.',
        'In v1.6 affinity rules became the pod’s spec.affinity field, in beta, and taints and tolerations became node and pod fields. The same anti-affinity rule is now checked by the API schema, so a typo in it fails at creation instead of being ignored. kubectl taint marks a node so that it repels ordinary pods: only pods with a matching toleration go there.',
      ),
      files: [deployment('extensions/v1beta1', { spec: affinityField })],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'three', note: bi('создаёт Deployment с полем affinity', 'creates the Deployment with the affinity field') },
        podsWide,
        deleteOne,
        { cmd: 'kubectl taint nodes node-3 dedicated=db:NoSchedule', note: bi('помечает node-3 так, что поды без подходящего toleration на него не встают; если после этого удалить копию с node-3, замена останется в Pending, потому что правило запрещает ставить её рядом с другими копиями', 'taints node-3 so that pods without a matching toleration cannot run there; if the copy on node-3 is deleted afterwards, its replacement stays Pending, because the rule forbids putting it next to the other copies') },
        { cmd: 'kubectl taint nodes node-3 dedicated-', note: bi('снимает taint с node-3', 'removes the taint from node-3') },
      ],
      goals,
      failsBefore: {
        // verified: false — derived from the v1.7 build's message for the same client-side validation.
        version: 'v1.5',
        cmd: 'kubectl create -f ~/web.yaml',
        expect: 'found invalid field affinity for v1\\.PodSpec',
        explain: bi(
          'В v1.5 у пода нет поля affinity: правило записывали только аннотацией. kubectl сверяет манифест со схемой API этой версии и отказывается создавать Deployment с неизвестным полем.',
          'In v1.5 a pod has no affinity field: the rule could only be written as an annotation. kubectl checks the manifest against the API schema of that version and refuses to create a Deployment with an unknown field.',
        ),
      },
      easier: bi(
        'Правило стало обычным полем со схемой, которую проверяют kubectl и API-сервер, а taint узла хранится полем spec.taints, а не аннотацией.',
        'The rule became an ordinary field with a schema that kubectl and the API server check, and a node’s taint is stored in the spec.taints field rather than in an annotation.',
      ),
      docs: [
        { label: bi('Размещение подов в документации v1.6', 'Assigning pods to nodes in the v1.6 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.6/docs/concepts/configuration/assign-pod-node.md' },
        { label: bi('Список изменений v1.6', 'The v1.6 changelog'), url: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.6.md' },
      ],
    },
    {
      version: 'v1.19',
      title: bi('Равномерное распределение копий полем topologySpreadConstraints', 'Even spreading with topologySpreadConstraints'),
      explain: bi(
        'Anti-affinity запрещает две копии на одном узле, поэтому четвёртая копия на трёх узлах не встанет никуда. Поле topologySpreadConstraints, стабильное с v1.19, задаёт более мягкое условие: число копий на любых двух узлах различается не больше чем на значение maxSkew. Три копии на трёх узлах ложатся по одной, а шесть — по две. Поле появилось в v1.16 в альфа-версии и включалось отдельным переключателем функций (feature gate), в v1.18 перешло в бета-версию и стало включено по умолчанию, а в v1.19 стало стабильным.',
        'Anti-affinity forbids two copies on one node, so a fourth copy on three nodes has nowhere to go. The topologySpreadConstraints field, stable since v1.19, is gentler: the number of copies on any two nodes differs by at most maxSkew. Three copies on three nodes get one each, and six get two each. The field appeared in v1.16 as alpha behind a feature gate, went to beta and on by default in v1.18, and became stable in v1.19.',
      ),
      files: [deployment('apps/v1', { selector: true, spec: spreadField })],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'three', note: bi('создаёт Deployment с правилом равномерного распределения', 'creates the Deployment with the even spread rule') },
        podsWide,
        deleteOne,
        { cmd: 'kubectl scale deployment web --replicas=6', goal: 'six', note: bi('шесть копий ложатся по две на узел', 'six copies go two per node') },
      ],
      goals: sixGoals,
      failsBefore: {
        version: 'v1.7',
        cmd: 'kubectl create -f ~/web.yaml',
        files: [deployment('apps/v1beta1', { spec: spreadField })],
        expect: 'found invalid field topologySpreadConstraints for v1\\.PodSpec',
        explain: bi(
          'В v1.7 поля topologySpreadConstraints ещё нет, и kubectl отказывается создавать Deployment, потому что схема API этой версии не знает такого поля. Манифест для этого запуска переписан на группу apps/v1beta1, иначе v1.7 отклонила бы его раньше из-за apps/v1.',
          'v1.7 has no topologySpreadConstraints field yet, and kubectl refuses to create the Deployment because the API schema of that version does not know the field. The manifest for this run uses the apps/v1beta1 group, otherwise v1.7 would reject it earlier because of apps/v1.',
        ),
      },
      easier: bi(
        'Одно правило работает при любом числе копий и узлов, а ключ топологии можно сменить на зону, и тогда копии разойдутся по зонам так же.',
        'One rule works for any number of copies and nodes, and the topology key can be changed to a zone to spread the copies over zones the same way.',
      ),
      docs: [
        { label: bi('Pod Topology Spread Constraints в документации v1.19', 'Pod Topology Spread Constraints in the v1.19 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.19/content/en/docs/concepts/workloads/pods/pod-topology-spread-constraints.md' },
        { label: bi('KEP 895: pod topology spread', 'KEP 895: pod topology spread'), url: 'https://github.com/kubernetes/enhancements/tree/master/keps/sig-scheduling/895-pod-topology-spread' },
      ],
    },
  ],
};
