// Lab c1.front-cluster «Фронтенд в своём кластере» (module 9, lesson
// lab-front-cluster): Deployment `web` and Service `web` in cluster front,
// the pods spread over both nodes, a scale to three pods that leaves the
// tenant quota as it was (pods inside the cluster run on machines already
// counted), and at the end, without a ready command, `kubectl logs` in the
// team's cluster next to the refusal in the platform cluster, then back to
// two pods for module 10. Sources: golden 09-access-levels.txt (`get
// pods/log` refused to every tenant level); the tenant cluster model of E4
// (tenantk8s/commands.ts reads the pod's log buffer).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, TypedFact } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlCalls, readsQuota } from '../../labs/cmd';
import { deployment, ensureFront, front, frontUp, typedIn } from './clusters';

const WEB_BLANK = bi(`apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: ""            # впишите: два пода, число без кавычек
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: ""           # впишите: метку web, по которой Deployment узнаёт свои поды
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: ""               # впишите: метку подов, к которым Service ведёт запросы
  ports:
  - port: ""              # впишите: порт 80, число без кавычек
    targetPort: 80
`, `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: ""            # fill in: two pods, a number without quotes
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: ""           # fill in: the label web, by which the Deployment knows its pods
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: ""               # fill in: the label of the pods the Service sends requests to
  ports:
  - port: ""              # fill in: port 80, a number without quotes
    targetPort: 80
`);

/** The CPU columns of a `kubectl get resourcequota` printout: `requests.cpu: 4250m/24, … limits.cpu: 12/24` → used values. */
/** Also the Used column of `kubectl describe resourcequota` (`limits.cpu   5250m  6`). */
export function cpuUsed(out: string): string | undefined {
  const req = /requests\.cpu:\s*(\S+?)\//.exec(out)?.[1] ?? /^\s*requests\.cpu\s+(\S+)\s+\S+\s*$/m.exec(out)?.[1];
  const lim = /limits\.cpu:\s*(\S+?)\//.exec(out)?.[1] ?? /^\s*limits\.cpu\s+(\S+)\s+\S+\s*$/m.exec(out)?.[1];
  return req || lim ? `${req ?? ''}|${lim ?? ''}` : undefined;
}

/** Printouts of tenant academy's quota in the platform cluster, by get or describe, flags in any order. */
const quotaPrints = (c: CozyFacts): TypedFact[] => c.typed.filter((t) => t.exit === 0 && t.context === 'management'
  && kubectlCalls(t.line).some((k) => readsQuota(k) && k.ns === 'tenant-academy') && /tenant-quota/.test(t.out) && !!cpuUsed(t.out));

/** When the learner changed the number of pods of web in the front cluster (scale, patch, apply, edit). */
const webChanges = (c: CozyFacts): number[] => c.typed.filter((t) => t.exit === 0 && t.context !== 'management'
  && /deployment\.apps\/web (scaled|patched|configured|edited|replaced)/.test(t.out)).map((t) => t.at);

const web = (c: CozyFacts, replicas: number) => {
  const d = deployment(c, 'web');
  return !!d && d.replicas === replicas && d.ready === replicas;
};

export const frontCluster: CozyLab = {
  id: 'c1.front-cluster',
  title: bi('Фронтенд в своём кластере', 'The frontend in your own cluster'),
  intro: bi(
    'В кластере `front` команда работает так, как привыкла в любом кластере Kubernetes. Вы запустите в нём фронтенд `web` из двух подов и Service к нему, увеличите Deployment до трёх подов и проверите, изменилась ли от этого квота тенанта, а затем прочитаете журнал пода фронтенда и сравните это с тем, что тенанту разрешено в кластере платформы.',
    'In the `front` cluster the team works the way it is used to in any Kubernetes cluster. You will run the frontend `web` with two pods and a Service for it, scale the Deployment to three pods and check whether that changed the tenant quota, and then read the log of a frontend pod and compare it with what the tenant may do in the platform cluster.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'web.yaml': WEB_BLANK },
  async setup(s) {
    await ensureFront(s);
    if (s.reached.length) return;
    // The lab starts without the frontend, so that the learner deploys it.
    await s.clusterKubectl('front', ['delete', 'deployment,service', 'web', '-n', 'default', '--ignore-not-found']);
  },
  // golden 09-access-levels.txt: pods/log is refused to every level of the tenant.
  sample: {
    command: 'kubectl auth can-i get pods/log -n tenant-academy',
    output: 'no',
  },
  parts: [
    {
      id: 'deploy',
      title: bi('Фронтенд в кластере тенанта', 'The frontend in the tenant cluster'),
      minutes: '0–12',
      body: [
        bi(
          'Файл `front.kubeconfig` из прошлой лабораторной уже лежит в домашней папке, и команды с ним уходят в кластер `front`, где вы администратор. В заготовке `web.yaml` описаны Deployment `web` и Service `web`. Откройте её командой `nano web.yaml` и впишите два пода, метку `app: web`, по которой Deployment узнаёт свои поды, ту же метку в селекторе Service и порт 80. Запросы ресурсов (`resources.requests`) и проба готовности (`readinessProbe`) в заготовке уже есть: по запросам скедулер выбирает узел, а cluster-autoscaler понимает, что подам не хватает места, и Service отправляет запросы только подам, которые прошли пробу.',
          'The `front.kubeconfig` file from the previous lab is already in the home directory, and commands with it go to the `front` cluster, where you are an administrator. The draft `web.yaml` describes the `web` Deployment and the `web` Service. Open it with `nano web.yaml` and fill in two pods, the `app: web` label by which the Deployment knows its pods, the same label in the Service’s selector and port 80. The resource requests (`resources.requests`) and the readiness probe (`readinessProbe`) are already in the draft: the scheduler picks a node by the requests, the cluster autoscaler sees from them that pods have no room, and the Service sends requests only to pods that passed the probe.',
        ),
        bi(
          'Примените файл в кластере `front` командой `kubectl --kubeconfig front.kubeconfig apply -f web.yaml` и дождитесь, пока оба пода станут готовы: `kubectl --kubeconfig front.kubeconfig rollout status deployment/web`. Строка над терминалом показывает, в какой кластер ушла последняя команда. Без kubeconfig та же команда ушла бы в кластер платформы, где администратор тенанта не может создавать Deployment в пространстве имён `default`.',
          'Apply the file in the `front` cluster with `kubectl --kubeconfig front.kubeconfig apply -f web.yaml` and wait until both pods are ready: `kubectl --kubeconfig front.kubeconfig rollout status deployment/web`. The bar above the terminal shows which cluster the last command went to. Without the kubeconfig the same command would go to the platform cluster, where a tenant administrator may not create Deployments in the `default` namespace.',
        ),
      ],
      goals: [
        {
          id: 'deployed',
          text: bi('В кластере front работают Deployment web из двух готовых подов и Service web', 'The `web` Deployment with two ready pods and the `web` Service run in the `front` cluster'),
          hint: bi('Впишите значения в `web.yaml` и наберите `kubectl --kubeconfig front.kubeconfig apply -f web.yaml`.', 'Fill in the values in `web.yaml` and type `kubectl --kubeconfig front.kubeconfig apply -f web.yaml`.'),
          check: (f) => frontUp(f.c) && web(f.c, 2) && !!front(f.c)?.inside.services.some((x) => x.name === 'web' && x.ns === 'default'),
        },
      ],
    },
    {
      id: 'scale',
      title: bi('Три пода и квота', 'Three pods and the quota'),
      minutes: '12–25',
      body: [
        bi(
          'Выведите поды фронтенда вместе с узлами, на которых они работают: `kubectl --kubeconfig front.kubeconfig get pods -o wide`. Скедулер кластера `front` разложил их по двум узлам, то есть по двум машинам группы `front-workers`. Затем выведите квоту тенанта в кластере платформы командой `kubectl get resourcequota -n tenant-academy` и запомните, сколько процессора занято.',
          'List the frontend pods together with the nodes they run on: `kubectl --kubeconfig front.kubeconfig get pods -o wide`. The scheduler of the `front` cluster has placed them on two nodes, that is, on two machines of the `front-workers` group. Then list the tenant quota in the platform cluster with `kubectl get resourcequota -n tenant-academy` and note how much CPU is in use.',
        ),
        bi(
          'Увеличьте Deployment до трёх подов командой `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=3`, дождитесь, пока третий под станет готов, и снова выведите квоту тенанта. Цель засчитывается, когда вы вывели квоту до и после увеличения.',
          'Scale the Deployment to three pods with `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=3`, wait until the third pod is ready, and list the tenant quota again. The goal counts once you have listed the quota before and after the scale.',
        ),
      ],
      goals: [
        {
          id: 'spread',
          text: bi('Поды web выведены с узлами, и они работают на обоих узлах кластера', 'You listed the pods of `web` with their nodes, and they run on both nodes of the cluster'),
          hint: bi('Наберите `kubectl --kubeconfig front.kubeconfig get pods -o wide` и посмотрите на столбец NODE.', 'Type `kubectl --kubeconfig front.kubeconfig get pods -o wide` and look at the NODE column.'),
          check: (f) => {
            const nodes = (front(f.c)?.nodes ?? []).map((n) => n.name);
            return !!typedIn(f.c, 'cluster', /\bget\s+(pods?|po)\b.*-o\s*wide/, (t) => t.exit === 0 && nodes.filter((n) => t.out.split('\n').some((l) => /^web-/.test(l) && l.includes(n))).length >= 2);
          },
        },
        {
          id: 'scaled',
          text: bi('Deployment web увеличен до трёх готовых подов', 'The `web` Deployment is scaled to three ready pods'),
          hint: bi('Наберите `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=3`.', 'Type `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=3`.'),
          check: (f) => web(f.c, 3),
        },
        {
          id: 'quota-same',
          text: bi('Квота тенанта выведена до и после увеличения, и занятый процессор не изменился', 'You listed the tenant quota before and after the scale, and the CPU in use did not change'),
          hint: bi('Выведите квоту командой `kubectl get resourcequota -n tenant-academy` ещё раз после того, как третий под стал готов, и сравните с выводом до увеличения. Если до увеличения вы квоту не выводили, верните Deployment к двум подам командой `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=2`, выведите квоту, снова увеличьте Deployment до трёх подов и выведите квоту ещё раз.', 'List the quota with `kubectl get resourcequota -n tenant-academy` again after the third pod is ready, and compare it with the output before the scale. If you did not list the quota before the scale, bring the Deployment back to two pods with `kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=2`, list the quota, scale the Deployment to three pods again and list the quota once more.'),
          // «Before» and «after» are taken around any change of the number of pods, not only the first one that
          // reached three: a learner who scaled before listing the quota could never reach the goal again
          // without a clean platform (review round 24.12.2026, ПРА-9/1).
          check: (f) => {
            const at = f.done.get('scaled');
            if (at === undefined) return false;
            const prints = quotaPrints(f.c);
            return webChanges(f.c).some((ch) => {
              const before = prints.filter((t) => t.at < ch).at(-1);
              const after = prints.filter((t) => t.at > ch && t.at >= at).at(-1);
              return !!before && !!after && cpuUsed(before.out) === cpuUsed(after.out);
            });
          },
        },
      ],
    },
    {
      id: 'logs',
      title: bi('Журнал пода и граница с платформой', 'A pod’s log and the boundary with the platform'),
      minutes: '25–35',
      body: [
        bi(
          'Разработчик просит показать, что пишет фронтенд в журнал. Прочитайте журнал одного из подов `web` в кластере `front`, затем попробуйте прочитать журнал любого пода в пространстве имён `tenant-academy` кластера платформы и сравните ответы. После этого верните Deployment `web` к двум подам, потому что следующий модуль начинается с двух подов. Готовых команд здесь нет.',
          'A developer asks to see what the frontend writes to its log. Read the log of one of the pods of `web` in the `front` cluster, then try to read the log of any pod in the `tenant-academy` namespace of the platform cluster and compare the responses. After that, bring Deployment `web` back to two pods, because the next module starts with two. No commands are given here.',
        ),
      ],
      goals: [
        {
          id: 'logs',
          text: bi('Журнал пода web прочитан в кластере front', 'You read the log of a pod of `web` in the `front` cluster'),
          hint: bi('Журнал пода показывает kubectl, и важно, в какой кластер уходит команда. Имена подов `web` даст список подов кластера front.', 'kubectl shows a pod’s log, and what matters is which cluster the command goes to. The pod list of the front cluster gives the names of the `web` pods.'),
          answer: bi('`kubectl --kubeconfig front.kubeconfig logs deployment/web`', '`kubectl --kubeconfig front.kubeconfig logs deployment/web`'),
          check: (f) => !!typedIn(f.c, 'cluster', /\blogs\b/, (t) => t.at >= (f.since ?? 0) && t.exit === 0 && t.out.trim().length > 0 && /\bweb\b|web-/.test(t.line)),
        },
        {
          id: 'logs-refused',
          text: bi('Журнал пода в tenant-academy кластера платформы получил отказ', 'Reading a pod’s log in `tenant-academy` of the platform cluster was rejected'),
          hint: bi('Та же команда без kubeconfig кластера уходит в кластер платформы; укажите пространство имён тенанта и любой его под, например экземпляр базы.', 'The same command without the cluster’s kubeconfig goes to the platform cluster; name the tenant’s namespace and any of its pods, such as a database instance.'),
          check: (f) => !!typedIn(f.c, 'platform', /\blogs\b/, (t) => t.exit !== 0 && /forbidden/i.test(t.out) && /tenant-academy/.test(t.out + t.line)),
        },
        {
          id: 'back',
          text: bi('Deployment web снова из двух готовых подов', 'The `web` Deployment has two ready pods again'),
          hint: bi('Число подов задаёт поле `replicas` у Deployment; поменяйте его так же, как увеличивали, в кластере front.', 'The number of pods is the Deployment’s `replicas` field; change it the same way you scaled up, in the front cluster.'),
          check: (f) => f.done.has('scaled') && web(f.c, 2),
        },
      ],
    },
  ],
};
