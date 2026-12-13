// Example manifests in each version's own API, written to ~ in the sandbox,
// and the first commands of the version. Shapes follow the tag's API types:
// v1beta1 (flat id/desiredState objects, JSON) until v0.18; v1 YAML from
// v0.19, when v1 became the default (cmd/kube-apiserver/app/server.go);
// Deployments from v1.2 (extensions/v1beta1) and apps/v1 from v1.9; Jobs in
// batch/v1 from v1.2.

import { bi, type Bi } from '../../core/i18n';
import { compareVersions } from '../../blocks/time-machine/data/versions';

export interface Example {
  name: string;
  text: string;
  /** What the file creates, for `ls` and the howto panel. */
  what: Bi;
}

const v1beta1Pod = JSON.stringify({
  kind: 'Pod', apiVersion: 'v1beta1', id: 'hello', labels: { app: 'hello' },
  desiredState: { manifest: { version: 'v1beta1', id: 'hello', containers: [{ name: 'hello', image: 'nginx', ports: [{ containerPort: 80 }] }] } },
}, null, 2);

const v1beta1Rc = JSON.stringify({
  kind: 'ReplicationController', apiVersion: 'v1beta1', id: 'web', labels: { app: 'web' },
  desiredState: {
    replicas: 3, replicaSelector: { app: 'web' },
    podTemplate: { labels: { app: 'web' }, desiredState: { manifest: { version: 'v1beta1', id: 'web', containers: [{ name: 'web', image: 'nginx', ports: [{ containerPort: 80 }] }] } } },
  },
}, null, 2);

const v1Pod = `apiVersion: v1
kind: Pod
metadata:
  name: hello
  labels:
    app: hello
spec:
  containers:
  - name: hello
    image: nginx
    ports:
    - containerPort: 80
`;

const v1Rc = `apiVersion: v1
kind: ReplicationController
metadata:
  name: web
spec:
  replicas: 3
  selector:
    app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx
`;

const deployment = (apiVersion: string) => `apiVersion: ${apiVersion}
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx
        resources:
          requests:
            cpu: 250m
            memory: 128Mi
`;

const job = `apiVersion: batch/v1
kind: Job
metadata:
  name: once
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: once
        image: busybox
        command: ["echo", "done"]
`;

export function examples(version: string): Example[] {
  const at = (v: string) => compareVersions(version, v);
  const pod = bi('один под с веб-сервером', 'one pod with a web server');
  const three = bi('три одинаковых пода под присмотром контроллера', 'three identical pods kept by a controller');
  if (at('v0.18') <= 0) return [{ name: 'pod.json', text: v1beta1Pod, what: pod }, { name: 'rc.json', text: v1beta1Rc, what: three }];
  if (at('v1.1') <= 0) return [{ name: 'pod.yaml', text: v1Pod, what: pod }, { name: 'rc.yaml', text: v1Rc, what: three }];
  const apps = at('v1.9') >= 0 ? 'apps/v1' : 'extensions/v1beta1';
  return [
    { name: 'pod.yaml', text: v1Pod, what: pod },
    { name: 'deployment.yaml', text: deployment(apps), what: bi('Deployment из трёх подов', 'a Deployment of three pods') },
    { name: 'job.yaml', text: job, what: bi('задание, которое один раз выполняется и завершается', 'a job that runs once and completes') },
  ];
}

export interface FirstCommand {
  line: string;
  why: Bi;
}

/** What to type first in a version: list the nodes, list the pods, create from a file. */
export function firstCommands(version: string): FirstCommand[] {
  const at = (v: string) => compareVersions(version, v);
  const files = examples(version);
  const many = files[1].name;
  if (at('v0.4') <= 0) {
    return [
      { line: 'kubecfg list minions', why: bi('показывает узлы, которые в 2014 году назывались миньонами', 'lists the nodes, called minions in 2014') },
      { line: 'kubecfg list pods', why: bi('показывает поды и узлы, на которые их назначил скедулер', 'lists the pods and the nodes the scheduler bound them to') },
      { line: `kubecfg -c ~/${files[0].name} create pods`, why: bi('создаёт под из файла', 'creates a pod from the file') },
      { line: `kubecfg -c ~/${many} create replicationControllers`, why: bi('создаёт контроллер, который держит три копии пода', 'creates a controller that keeps three copies of the pod') },
    ];
  }
  const nodes = at('v0.17') <= 0 ? 'minions' : 'nodes';
  return [
    { line: `kubectl get ${nodes}`, why: at('v0.17') <= 0 ? bi('показывает узлы, которые тогда ещё назывались миньонами', 'lists the nodes, still called minions then') : bi('показывает узлы кластера и их готовность', 'lists the nodes and whether they are ready') },
    { line: 'kubectl get pods', why: bi('показывает поды и узлы, на которые их назначил скедулер', 'lists the pods and the nodes the scheduler bound them to') },
    { line: `kubectl create -f ~/${files[0].name}`, why: bi('создаёт под из файла', 'creates a pod from the file') },
    { line: `kubectl create -f ~/${many}`, why: files[1].what },
  ];
}
