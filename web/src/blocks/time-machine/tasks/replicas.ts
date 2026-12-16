// Task "replicas": keep three copies of a web server running and get a new
// copy when one is lost. The sample task of the engine. Stops: kubecfg run of
// 2014 (v0.2), the v1 ReplicationController with kubectl run (v1.0), the
// Deployment (v1.4, v1.16) and the one-line kubectl create deployment (v1.19).
// Recorded errors: v0.4 sandbox shell (no kubectl), v1.6 and v1.16 builds
// (AUTHORING.md). The v1.0 stop is not yet run on a v1.0 build (verified: false).

import { bi } from '../../../core/i18n';
import type { Task, TaskFile } from './types';

const deployment = (apiVersion: string, selector: boolean): TaskFile => ({
  name: 'web.yaml',
  body: `apiVersion: ${apiVersion}
kind: Deployment
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 3
${selector ? `  selector:
    matchLabels:
      app: web
` : ''}  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx
`,
});

/** Deletes one copy: the page puts the name of a running pod in place of {pod:...}. */
const deleteOne = (cmd: string) => ({ cmd, goal: 'recovers', note: bi('удаляет одну из копий: имя работающего пода подставится само, а контроллер сразу создаст замену', 'deletes one of the copies: the name of a running pod is filled in, and the controller creates a replacement at once') });

const recovers = (labels: Record<string, string>) => ({ id: 'recovers', text: bi('После удаления одного пода снова работают три копии.', 'After one pod is deleted, three copies run again.'), check: { type: 'recovers' as const, labels, count: 3 } });

const goals = [
  { id: 'exists', text: bi('В кластере есть Deployment с именем web.', 'The cluster has a Deployment named web.'), check: { type: 'exists' as const, kind: 'Deployment', name: 'web' } },
  { id: 'three', text: bi('Работают не меньше трёх подов с меткой app=web.', 'At least three pods labelled app=web are running.'), check: { type: 'running' as const, labels: { app: 'web' }, count: 3, atLeast: true } },
  { id: 'spread', text: bi('Скедулер разложил копии хотя бы по двум узлам.', 'The scheduler placed the copies on at least two nodes.'), check: { type: 'spread' as const, labels: { app: 'web' }, nodes: 2 } },
  recovers({ app: 'web' }),
  { id: 'scaled', text: bi('Число копий в Deployment увеличено до пяти.', 'The Deployment is scaled to five copies.'), check: { type: 'field' as const, kind: 'Deployment', name: 'web', namespace: 'default', path: 'spec.replicas', equals: 5 } },
];

const commonCommands = [
  { cmd: 'kubectl get deployments', note: bi('показывает Deployment и сколько копий готово', 'shows the Deployment and how many copies are ready') },
  { cmd: 'kubectl get pods -o wide', note: bi('показывает поды и узлы, на которые их поставил скедулер', 'shows the pods and the nodes the scheduler put them on') },
  deleteOne('kubectl delete pod {pod:app=web}'),
  { cmd: 'kubectl scale deployment web --replicas=5', goal: 'scaled', note: bi('меняет число копий, не трогая манифест', 'changes the number of copies without touching the manifest') },
];

/** The 2014 stop: kubecfg run labels the pods replicationController=<name> (pkg/kubecfg/kubecfg.go, v0.2 and v0.4). */
const rcLabels = { replicationController: 'web' };
const goals2014 = [
  { id: 'exists', text: bi('В кластере есть контроллер репликации web.', 'The cluster has a replication controller named web.'), check: { type: 'exists' as const, kind: 'ReplicationController', name: 'web' } },
  { id: 'three', text: bi('Работают не меньше трёх подов контроллера web.', 'At least three pods of the web controller are running.'), check: { type: 'running' as const, labels: rcLabels, count: 3, atLeast: true } },
  { id: 'spread', text: bi('Скедулер разложил копии хотя бы по двум узлам.', 'The scheduler placed the copies on at least two nodes.'), check: { type: 'spread' as const, labels: rcLabels, nodes: 2 } },
  recovers(rcLabels),
  { id: 'scaled', text: bi('Число копий в контроллере увеличено до пяти.', 'The controller is scaled to five copies.'), check: { type: 'field' as const, kind: 'ReplicationController', name: 'web', path: 'desiredState.replicas', equals: 5 } },
];

/** kubectl run of v1.0 labels the pods run=<name> (the run/v1 generator, pkg/kubectl/run.go of v1.0.0). */
const runLabels = { run: 'web' };
const goals2015 = [
  { id: 'exists', text: bi('В кластере есть ReplicationController с именем web.', 'The cluster has a ReplicationController named web.'), check: { type: 'exists' as const, kind: 'ReplicationController', name: 'web' } },
  { id: 'three', text: bi('Работают не меньше трёх подов с меткой run=web.', 'At least three pods labelled run=web are running.'), check: { type: 'running' as const, labels: runLabels, count: 3, atLeast: true } },
  { id: 'spread', text: bi('Скедулер разложил копии хотя бы по двум узлам.', 'The scheduler placed the copies on at least two nodes.'), check: { type: 'spread' as const, labels: runLabels, nodes: 2 } },
  recovers(runLabels),
  { id: 'scaled', text: bi('Число копий в ReplicationController увеличено до пяти.', 'The ReplicationController is scaled to five copies.'), check: { type: 'field' as const, kind: 'ReplicationController', name: 'web', namespace: 'default', path: 'spec.replicas', equals: 5 } },
];

export const REPLICAS: Task = {
  id: 'replicas',
  title: bi('Держать три копии веб-сервера', 'Keep three copies of a web server'),
  situation: bi(
    'Сайт команды работает на одном экземпляре nginx, и когда узел с ним выходит из строя, сайт недоступен, пока кто-нибудь не запустит его заново. Нужно, чтобы кластер сам держал три копии сервера на разных узлах и запускал новую копию, если одна пропала.',
    'The team’s site runs on a single nginx instance, and when its node fails the site is down until someone starts it again. The cluster itself should keep three copies of the server on different nodes and start a new one when a copy disappears.',
  ),
  features: ['replication-controller', 'kubecfg', 'deployment', 'replicaset', 'kubectl-run-generators'],
  stops: [
    {
      version: 'v0.2',
      title: bi('Контроллер репликации от kubecfg run', 'A replication controller from kubecfg run'),
      explain: bi(
        'В 2014 году копии пода держит контроллер репликации, объект replicationControllers в API v1beta1. Контроллер считает поды, у которых есть его метки, сравнивает их число с заданным и создаёт недостающие. Утилита kubecfg создаёт такой контроллер одной командой kubecfg run: ей передают образ, число копий и имя, а метку replicationController=web подам она ставит сама. Число копий потом меняет команда kubecfg resize.',
        'In 2014 a replication controller, the replicationControllers object of the v1beta1 API, keeps the copies of a pod. The controller compares the number of pods carrying its labels with the requested number and creates the missing ones. The kubecfg tool creates such a controller with one command, kubecfg run, which takes the image, the number of copies and the name, and labels the pods replicationController=web itself. kubecfg resize changes the number of copies later.',
      ),
      files: [],
      commands: [
        { cmd: 'kubecfg run nginx 3 web', goal: 'exists', note: bi('создаёт контроллер репликации web с тремя копиями образа nginx', 'creates the replication controller web with three copies of the nginx image') },
        { cmd: 'kubecfg list replicationControllers', note: bi('показывает контроллеры, их селекторы и число копий', 'shows the controllers, their selectors and the number of copies') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и машины (Host), на которые их поставил скедулер', 'shows the pods and the machines (Host) the scheduler put them on') },
        deleteOne('kubecfg delete pods/{pod:replicationController=web}'),
        { cmd: 'kubecfg resize web 5', goal: 'scaled', note: bi('меняет число копий в контроллере', 'changes the number of copies in the controller') },
      ],
      goals: goals2014,
      easier: bi(
        'До Kubernetes копии службы запускали по одной на каждой машине и перезапускали вручную или скриптом. Контроллер репликации делает это сам: он замечает пропавший под и создаёт новый, а на какую машину его поставить, решает скедулер.',
        'Before Kubernetes the copies of a service were started one per machine and restarted by hand or by a script. A replication controller does it itself: it notices a missing pod and creates a new one, and the scheduler decides which machine gets it.',
      ),
      docs: [
        { label: bi('Команды kubecfg в v0.2', 'The kubecfg commands in v0.2'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/cmd/kubecfg/kubecfg.go' },
        { label: bi('Как kubecfg run создаёт контроллер (v0.2)', 'How kubecfg run creates the controller (v0.2)'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/pkg/kubecfg/kubecfg.go' },
        { label: bi('Поды и метки в документации v0.2', 'Pods and labels in the v0.2 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v0.2/docs/labels.md' },
      ],
    },
    {
      // verified: false — no v1.0 build yet; the coordinator runs this stop on v1.0 once build-legacy has it.
      version: 'v1.0',
      title: bi('ReplicationController в API v1 и kubectl run', 'A v1 ReplicationController and kubectl run'),
      explain: bi(
        'К v1.0 на смену kubecfg пришла утилита kubectl, а контроллер репликации стал объектом ReplicationController стабильного API v1, где число копий лежит в spec.replicas. Команда kubectl run создаёт ReplicationController одной строкой: имя, образ и число копий передаются флагами, а метку run=web подам ставит генератор run/v1. Число копий меняет команда kubectl scale.',
        'By v1.0 kubectl had replaced kubecfg, and the replication controller had become the ReplicationController object of the stable v1 API, which keeps the number of copies in spec.replicas. kubectl run creates a ReplicationController in one line: the name, the image and the number of copies are flags, and the run/v1 generator labels the pods run=web. kubectl scale changes the number of copies.',
      ),
      files: [],
      commands: [
        { cmd: 'kubectl run web --image=nginx --replicas=3', goal: 'exists', note: bi('создаёт ReplicationController web с тремя копиями', 'creates the ReplicationController web with three copies') },
        { cmd: 'kubectl get rc', note: bi('показывает ReplicationController и его селектор run=web', 'shows the ReplicationController and its selector run=web') },
        { cmd: 'kubectl get pods -o wide', note: bi('показывает поды и узлы, на которые их поставил скедулер', 'shows the pods and the nodes the scheduler put them on') },
        deleteOne('kubectl delete pod {pod:run=web}'),
        { cmd: 'kubectl scale rc web --replicas=5', goal: 'scaled', note: bi('меняет число копий, не трогая манифест', 'changes the number of copies without touching the manifest') },
      ],
      goals: goals2015,
      failsBefore: {
        version: 'v0.4',
        cmd: 'kubectl run web --image=nginx --replicas=3',
        expect: 'kubectl: command not found\\. Kubernetes v0\\.4 ships kubecfg',
        explain: bi(
          'В v0.4 утилиты kubectl ещё нет: она появилась в v0.5, а до того с кластером работали через kubecfg. Песочница v0.4 отвечает, что такой команды нет.',
          'v0.4 has no kubectl yet: it appeared in v0.5, and until then the cluster was managed with kubecfg. The v0.4 sandbox answers that there is no such command.',
        ),
      },
      easier: bi(
        'Объект и команда больше не меняются от версии к версии: API v1 обещает совместимость, и манифест ReplicationController из v1.0 принимают и нынешние версии.',
        'The object and the command stop changing from release to release: the v1 API promises compatibility, and today’s versions still accept a ReplicationController manifest from v1.0.',
      ),
      docs: [
        { label: bi('ReplicationController в документации v1.0', 'ReplicationController in the v1.0 docs'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/replication-controller.md' },
        { label: bi('Команда kubectl run в v1.0', 'The kubectl run command in v1.0'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/kubectl_run.md' },
        { label: bi('Команда kubectl scale в v1.0', 'The kubectl scale command in v1.0'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.0.0/docs/kubectl_scale.md' },
      ],
    },
    {
      version: 'v1.4',
      title: bi('Deployment в группе extensions/v1beta1', 'A Deployment in extensions/v1beta1'),
      explain: bi(
        'С v1.2 копии держит Deployment: он создаёт ReplicaSet, а ReplicaSet следит, чтобы работало заданное число подов. Объект пока в бета-версии и находится в группе extensions/v1beta1. В v1.4 появилась команда kubectl create deployment, но число копий она не принимает, поэтому три копии задают в манифесте, а потом меняют командой kubectl scale.',
        'Since v1.2 a Deployment keeps the copies: it creates a ReplicaSet, and the ReplicaSet makes sure the requested number of pods runs. The object is still in beta and lives in the extensions/v1beta1 group. v1.4 added the kubectl create deployment command, but it does not take a number of copies, so the three copies are set in a manifest and changed later with kubectl scale.',
      ),
      files: [deployment('extensions/v1beta1', false)],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'exists', note: bi('создаёт Deployment из манифеста', 'creates the Deployment from the manifest') },
        ...commonCommands,
      ],
      goals,
      easier: bi(
        'По сравнению с контроллером репликации Deployment сам ведёт выкатку новой версии на стороне сервера: он создаёт новый ReplicaSet и переносит на него копии, а клиенту не нужно заменять поды по одному.',
        'Compared with a replication controller, a Deployment rolls out a new version on the server side: it creates a new ReplicaSet and moves the copies onto it, so the client no longer replaces pods one by one.',
      ),
      docs: [
        { label: bi('Deployments в документации v1.4', 'Deployments in the v1.4 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.4/docs/user-guide/deployments.md' },
        { label: bi('Команда kubectl scale в v1.4', 'The kubectl scale command in v1.4'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.4.0/pkg/kubectl/cmd/scale.go' },
      ],
    },
    {
      version: 'v1.16',
      title: bi('Deployment остался только в группе apps/v1', 'Deployment only in apps/v1'),
      explain: bi(
        'Поле apiVersion состоит из группы API и версии объекта в ней: extensions/v1beta1 — группа extensions, бета-версия v1beta1, которую разработчики Kubernetes вправе изменить или убрать, а apps/v1 — группа apps, стабильная версия v1. В v1.9 Deployment стал стабильным в группе apps/v1, где поле selector обязательно, а в v1.16 API-сервер перестал обслуживать Deployment в группах extensions/v1beta1, apps/v1beta1 и apps/v1beta2. Теперь kubectl отклоняет манифест прошлой остановки с ошибкой «no matches for kind "Deployment" in version "extensions/v1beta1"», поэтому в манифесте стоит apiVersion: apps/v1 и явный selector, совпадающий с метками шаблона пода.',
        'The apiVersion field names an API group and the object’s version in it: extensions/v1beta1 is the extensions group in its beta version v1beta1, which the Kubernetes developers may change or remove, and apps/v1 is the apps group in its stable version v1. In v1.9 Deployment became stable in the apps/v1 group, where the selector field is required, and in v1.16 the API server stopped serving Deployment from extensions/v1beta1, apps/v1beta1 and apps/v1beta2. Now kubectl rejects the previous stop’s manifest with “no matches for kind "Deployment" in version "extensions/v1beta1"”, so the manifest says apiVersion: apps/v1 and has an explicit selector that matches the pod template’s labels.',
      ),
      files: [deployment('apps/v1', true), { ...deployment('extensions/v1beta1', false), name: 'web-v1.4.yaml' }],
      commands: [
        { cmd: 'kubectl create -f ~/web-v1.4.yaml', note: bi('пробует манифест прошлой остановки: v1.16 его уже не принимает', 'tries the previous stop’s manifest: v1.16 no longer accepts it') },
        { cmd: 'kubectl create -f ~/web.yaml', goal: 'exists', note: bi('создаёт Deployment из манифеста', 'creates the Deployment from the manifest') },
        ...commonCommands,
      ],
      goals,
      failsBefore: {
        version: 'v1.6',
        cmd: 'kubectl create -f ~/web.yaml',
        expect: 'no kind "Deployment" is registered for version "apps/v1"',
        explain: bi(
          'В v1.6 группы apps/v1 ещё нет: она появилась только в v1.9. API-сервер v1.6 отвечает, что не знает объекта Deployment в версии apps/v1, и ничего не создаёт.',
          'v1.6 has no apps/v1 group yet: it appeared only in v1.9. The v1.6 API server answers that it does not know a Deployment in version apps/v1 and creates nothing.',
        ),
      },
      easier: bi(
        'Группа объекта больше не меняется: манифест в apps/v1 принимают все версии начиная с v1.9, включая нынешнюю.',
        'The object’s group no longer changes: every version from v1.9 on, the current one included, accepts the apps/v1 manifest.',
      ),
      docs: [
        { label: bi('Какие API убраны в v1.16', 'APIs removed in v1.16'), url: 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/#deployment-v116' },
        { label: bi('Deployments в документации v1.16', 'Deployments in the v1.16 docs'), url: 'https://github.com/kubernetes/website/blob/release-1.16/content/en/docs/concepts/workloads/controllers/deployment.md' },
      ],
    },
    {
      version: 'v1.19',
      title: bi('Три копии одной командой', 'Three copies in one command'),
      explain: bi(
        'В v1.19 команда kubectl create deployment получила флаг --replicas, и Deployment с тремя копиями создаётся одной строкой без манифеста. Метку app=web подам ставит сама команда: она берёт её из имени Deployment.',
        'In v1.19 the kubectl create deployment command got the --replicas flag, so a Deployment with three copies is created in one line without a manifest. The command labels the pods app=web itself, taking the label from the Deployment’s name.',
      ),
      files: [],
      commands: [
        { cmd: 'kubectl create deployment web --image=nginx --replicas=3', goal: 'exists', note: bi('создаёт Deployment с тремя копиями', 'creates a Deployment with three copies') },
        ...commonCommands,
      ],
      goals,
      failsBefore: {
        version: 'v1.16',
        cmd: 'kubectl create deployment web --image=nginx --replicas=3',
        expect: 'unknown flag: --replicas',
        explain: bi(
          'В v1.16 у команды kubectl create deployment нет флага --replicas, и kubectl отказывается её выполнять. Поэтому Deployment с тремя копиями создавали из манифеста или создавали командой с одной копией, а потом увеличивали число копий командой kubectl scale.',
          'In v1.16 kubectl create deployment has no --replicas flag, and kubectl refuses to run it. So a Deployment with three copies was created from a manifest, or created with one copy and then scaled with kubectl scale.',
        ),
      },
      easier: bi(
        'Для типового Deployment манифест больше не нужен: имя, образ и число копий задаются в одной команде.',
        'A typical Deployment no longer needs a manifest: the name, the image and the number of copies fit in one command.',
      ),
      docs: [
        { label: bi('Список изменений v1.19', 'The v1.19 changelog'), url: 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.19.md' },
        { label: bi('Команда kubectl create deployment в v1.19', 'The kubectl create deployment command in v1.19'), url: 'https://github.com/kubernetes/kubernetes/blob/v1.19.0/staging/src/k8s.io/kubectl/pkg/cmd/create/create_deployment.go' },
      ],
    },
  ],
};
