// Task "replicas": keep three copies of a web server running. The sample
// task of the engine, with three of the stops of data/tasks-stops.ts; the
// recorded errors come from the v1.6 and v1.16 builds (AUTHORING.md).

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

const goals = [
  { id: 'exists', text: bi('В кластере есть Deployment с именем web.', 'The cluster has a Deployment named web.'), check: { type: 'exists' as const, kind: 'Deployment', name: 'web' } },
  { id: 'three', text: bi('Работают не меньше трёх подов с меткой app=web.', 'At least three pods labelled app=web are running.'), check: { type: 'running' as const, labels: { app: 'web' }, count: 3, atLeast: true } },
  { id: 'spread', text: bi('Скедулер разложил копии хотя бы по двум узлам.', 'The scheduler placed the copies on at least two nodes.'), check: { type: 'spread' as const, labels: { app: 'web' }, nodes: 2 } },
  { id: 'scaled', text: bi('Число копий в Deployment увеличено до пяти.', 'The Deployment’s number of copies is raised to five.'), check: { type: 'field' as const, kind: 'Deployment', name: 'web', namespace: 'default', path: 'spec.replicas', equals: 5 } },
];

const commonCommands = [
  { cmd: 'kubectl get deployments', note: bi('показывает Deployment и сколько копий готово', 'shows the Deployment and how many copies are ready') },
  { cmd: 'kubectl get pods -o wide', note: bi('показывает поды и узлы, на которые их поставил скедулер', 'shows the pods and the nodes the scheduler put them on') },
  { cmd: 'kubectl scale deployment web --replicas=5', note: bi('меняет число копий, не трогая манифест', 'changes the number of copies without touching the manifest') },
];

export const REPLICAS: Task = {
  id: 'replicas',
  title: bi('Держать три копии веб-сервера', 'Keep three copies of a web server'),
  situation: bi(
    'Сайт команды работает на одном экземпляре nginx, и когда узел с ним выходит из строя, сайт недоступен, пока кто-нибудь не запустит его заново. Нужно, чтобы кластер сам держал три копии сервера на разных узлах и поднимал новую, если одна пропала.',
    'The team’s site runs on a single nginx instance, and when its node fails the site is down until someone starts it again. The cluster should keep three copies of the server on different nodes itself and start a new one when a copy disappears.',
  ),
  features: ['deployment', 'replicaset', 'kubectl-run-generators'],
  stops: [
    {
      version: 'v1.4',
      title: bi('Deployment в группе extensions/v1beta1', 'A Deployment in extensions/v1beta1'),
      explain: bi(
        'С v1.2 копии держит Deployment: он создаёт ReplicaSet, а ReplicaSet следит, чтобы работало заданное число подов. Объект пока в бета-версии и находится в группе extensions/v1beta1. В v1.4 появилась команда kubectl create deployment, но число копий она не принимает, поэтому три копии задают в манифесте, а потом меняют командой kubectl scale.',
        'Since v1.2 a Deployment keeps the copies: it creates a ReplicaSet, and the ReplicaSet makes sure the requested number of pods runs. The object is still in beta and lives in the extensions/v1beta1 group. v1.4 added the kubectl create deployment command, but it does not take a number of copies, so the three copies are set in a manifest and changed later with kubectl scale.',
      ),
      files: [deployment('extensions/v1beta1', false)],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', note: bi('создаёт Deployment из манифеста', 'creates the Deployment from the manifest') },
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
      title: bi('Только apps/v1', 'apps/v1 only'),
      explain: bi(
        'В v1.9 Deployment стал стабильным в группе apps/v1, где поле selector обязательно, а в v1.16 API-сервер перестал обслуживать Deployment в группах extensions/v1beta1, apps/v1beta1 и apps/v1beta2. Манифест прошлой остановки теперь отклоняется с ошибкой «the server could not find the requested resource», поэтому в манифесте стоит apiVersion: apps/v1 и явный selector, совпадающий с метками шаблона пода.',
        'In v1.9 Deployment became stable in the apps/v1 group, where the selector field is required, and in v1.16 the API server stopped serving Deployment from extensions/v1beta1, apps/v1beta1 and apps/v1beta2. The previous stop’s manifest is now rejected with “the server could not find the requested resource”, so the manifest says apiVersion: apps/v1 and has an explicit selector that matches the pod template’s labels.',
      ),
      files: [deployment('apps/v1', true)],
      commands: [
        { cmd: 'kubectl create -f ~/web.yaml', note: bi('создаёт Deployment из манифеста', 'creates the Deployment from the manifest') },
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
        { cmd: 'kubectl create deployment web --image=nginx --replicas=3', note: bi('создаёт Deployment с тремя копиями', 'creates a Deployment with three copies') },
        ...commonCommands,
      ],
      goals,
      failsBefore: {
        version: 'v1.16',
        cmd: 'kubectl create deployment web --image=nginx --replicas=3',
        expect: 'unknown flag: --replicas',
        explain: bi(
          'В v1.16 у команды kubectl create deployment нет флага --replicas, и kubectl отказывается её выполнять. Тогда Deployment создавали из манифеста или меняли число копий потом командой kubectl scale.',
          'In v1.16 kubectl create deployment has no --replicas flag, and kubectl refuses to run it. A Deployment was then created from a manifest, or its number of copies was changed afterwards with kubectl scale.',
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
