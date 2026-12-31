// Lab c1.order-cluster «Заказать кластер» (module 9, lesson
// lab-order-cluster): the learner reads the tenant quota, fills in the
// Kubernetes application `front` and the group `front-workers`, watches the
// control plane, etcd and the worker machines appear among the tenant's
// pods, and at the end, without a ready command, reads the cluster's
// kubeconfig through tenantsecrets and lists its nodes.
// Sources: packages/apps/kubernetes (values.yaml, templates/cluster.yaml,
// etcd.yaml, NOTES.txt) and packages/apps/kubernetes-nodes (values.yaml,
// templates/_helpers.tpl) of v1.8.0; golden 09-access-levels.txt (secrets
// refused, tenantsecrets allowed); the tenant cluster model of E4.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { typedOk } from '../../c0/labs/common';
import { kubectlTyped, readsQuota } from '../../labs/cmd';
import { NS, app, ensureClusterQuota, frontUp, isTrue, readyRows, typedIn } from './clusters';

const FRONT_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ""                # впишите: имя кластера front
  namespace: tenant-academy
spec:
  version: ""             # впишите: версию v1.35
  controlPlane:
    replicas: ""          # впишите: два экземпляра control plane, число без кавычек
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ""                # fill in: the cluster name front
  namespace: tenant-academy
spec:
  version: ""             # fill in: version v1.35
  controlPlane:
    replicas: ""          # fill in: two control plane instances, a number without quotes
`);

// cozystack-basics clusterroles.yaml (v1.8.0): cozy:tenant:admin lists kuberneteses, not kubernetesnodeses; super-admin has apps.cozystack.io '*'.
const WORKERS_BLANK = bi(`# Группу узлов заказывает суперадминистратор тенанта (dana@example.org).
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ""                # впишите: имя группы, оно начинается с имени кластера: front-workers
  namespace: tenant-academy
spec:
  cluster: ""             # впишите: кластер, которому нужны узлы
  minReplicas: ""         # впишите: не меньше двух машин
  maxReplicas: ""         # впишите: не больше трёх машин
  instanceType: ""        # впишите: тип машины u1.medium
`, `# A node group is ordered by the tenant's super-admin (dana@example.org).
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ""                # fill in: the group name, which starts with the cluster name: front-workers
  namespace: tenant-academy
spec:
  cluster: ""             # fill in: the cluster that needs the nodes
  minReplicas: ""         # fill in: at least two machines
  maxReplicas: ""         # fill in: at most three machines
  instanceType: ""        # fill in: the machine type u1.medium
`);

const academyIds = ['academy-admin', 'academy-super-admin', 'academy-view'];

/** A kubeconfig of cluster front as Kamaji writes it into kubernetes-front-admin-kubeconfig (tenantk8s/contexts.ts clusterConfig): its server is the cluster's API. */
export const frontKubeconfigFile = (text: string): boolean => /^kind:\s*Config\s*$/m.test(text)
  && /^\s*server:\s*https:\/\/kubernetes-front\.tenant-academy\.\S+\s*$/m.test(text) && /^\s*token:\s*\S+/m.test(text);

const ordered = (c: CozyFacts): boolean => {
  const k = app(c, 'Kubernetes', 'front');
  const n = app(c, 'KubernetesNodes', 'front-workers');
  const cp = (k?.spec.controlPlane ?? {}) as { replicas?: number };
  const s = (n?.spec ?? {}) as { cluster?: string; minReplicas?: number; maxReplicas?: number; instanceType?: string };
  return !!k && !!n && Number(cp.replicas) === 2 && String(k.spec.version) === 'v1.35'
    && s.cluster === 'front' && Number(s.minReplicas) === 2 && Number(s.maxReplicas) === 3 && s.instanceType === 'u1.medium';
};

export const orderCluster: CozyLab = {
  id: 'c1.order-cluster',
  title: bi('Заказать кластер', 'Order a cluster'),
  intro: bi(
    'Фронтенду команды «Заказы» нужен свой кластер Kubernetes. От имени администратора тенанта academy вы проверите квоту тенанта и закажете кластер `front`, от имени суперадминистратора — его группу узлов `front-workers`, проследите, как в пространстве имён тенанта появляются control plane, etcd и машины узлов, а затем сами получите kubeconfig кластера и выведете его узлы.',
    'The Orders team’s frontend needs a Kubernetes cluster of its own. As the administrator of the academy tenant you will check the tenant quota and order the `front` cluster, and as the super-admin its node group `front-workers`, watch the control plane, etcd and the node machines appear in the tenant’s namespace, and then get the cluster’s kubeconfig yourself and list its nodes.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'front.yaml': FRONT_BLANK, 'front-workers.yaml': WORKERS_BLANK },
  async setup(s) {
    await ensureClusterQuota(s);
    if (s.reached.length) return;
    // A learner repeating the lab starts from an empty tenant: the group first, then the cluster.
    for (const [plural, name] of [['kubernetesnodeses', 'front-workers'], ['kubernetesnodeses', 'workers'], ['kuberneteses', 'front']]) {
      if ((await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', 'name'])).code === 0) {
        await s.kubectl(['delete', `${plural}.apps.cozystack.io`, name, '-n', NS, '--wait=false']);
        await s.until(bi(`удалено ${name}`, `${name} removed`), async () => (await s.kubectl(['get', `${plural}.apps.cozystack.io`, name, '-n', NS, '-o', 'name'])).code !== 0);
      }
    }
    delete s.files['front.kubeconfig'];
  },
  // golden 02-tenants.txt via the C0 lab «Тенант для команды»: the quota a tenant starts from.
  sample: {
    command: 'kubectl get resourcequota -n tenant-academy',
    output: 'NAME           REQUEST                                                                          LIMIT                                    AGE\ntenant-quota   requests.cpu: 0/800m, requests.memory: 0/17179869184, requests.storage: 0/60Gi   limits.cpu: 0/8, limits.memory: 0/16Gi   8s',
  },
  parts: [
    {
      id: 'order',
      title: bi('Квота и заказ', 'The quota and the order'),
      minutes: '0–12',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy. Кластер команды займёт квоту тенанта, поэтому начните с неё: команда `kubectl get resourcequota -n tenant-academy` выведет объект `tenant-quota`, и по нему видно, сколько процессора, памяти и хранилища тенант уже занял и сколько ему разрешено. Платформенная команда «Веллума» заранее увеличила квоту academy под кластер; запомните, сколько процессора свободно сейчас.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant. The tenant cluster will take up the tenant quota, so start with it: `kubectl get resourcequota -n tenant-academy` prints the `tenant-quota` object, which shows how much CPU, memory and storage the tenant already uses and how much it may use. Vellum’s platform team has raised the quota of academy for the cluster in advance; note how much CPU is free now.',
        ),
        bi(
          'В домашней папке лежат две заготовки. В `front.yaml` — приложение Kubernetes `front`: откройте файл командой `nano front.yaml`, впишите версию `v1.35` и два экземпляра control plane и отправьте его командой `kubectl apply -f front.yaml`. Вторая заготовка, `front-workers.yaml`, — группа узлов KubernetesNodes: её имя начинается с имени кластера, поэтому группа называется `front-workers`, а в поле `cluster` указан кластер `front`; группе нужно от двух до трёх машин типа `u1.medium`. Группы узлов заказывает только суперадминистратор тенанта, поэтому выберите в списке над консолью пользователя `dana@example.org`, отправьте второй файл командой `kubectl apply -f front-workers.yaml` и вернитесь к `erin@example.org`. Выведите оба приложения командой `kubectl get kuberneteses.apps.cozystack.io,kubernetesnodeses.apps.cozystack.io -n tenant-academy`.',
          'Your home directory has two drafts. `front.yaml` holds the Kubernetes application `front`: open it with `nano front.yaml`, fill in version `v1.35` and two control plane instances, and send it with `kubectl apply -f front.yaml`. The second draft, `front-workers.yaml`, is the KubernetesNodes node group: its name starts with the cluster name, so the group is called `front-workers`, and its `cluster` field names the `front` cluster; the group needs two to three machines of type `u1.medium`. Only the tenant’s super-admin orders node groups, so pick the `dana@example.org` user in the list above the console, send the second file with `kubectl apply -f front-workers.yaml` and switch back to `erin@example.org`. List both applications with `kubectl get kuberneteses.apps.cozystack.io,kubernetesnodeses.apps.cozystack.io -n tenant-academy`.',
        ),
      ],
      goals: [
        {
          id: 'quota',
          text: bi('Квота тенанта academy выведена', 'You listed the quota of the academy tenant'),
          hint: bi('Квота тенанта — объект ResourceQuota `tenant-quota` в пространстве имён `tenant-academy`: наберите `kubectl get resourcequota -n tenant-academy`.', 'The tenant quota is the `tenant-quota` ResourceQuota in the `tenant-academy` namespace: type `kubectl get resourcequota -n tenant-academy`.'),
          check: (f) => kubectlTyped(f.c, (k, t) => t.exit === 0 && readsQuota(k) && k.ns === 'tenant-academy', ['tenant-quota']).length > 0,
        },
        {
          id: 'ordered',
          text: bi('Заказаны кластер front с двумя экземплярами control plane и группа front-workers из 2–3 машин u1.medium', 'The `front` cluster with two control plane instances and the `front-workers` group of 2–3 `u1.medium` machines are ordered'),
          hint: bi(
            'Впишите значения в `front.yaml` и `front-workers.yaml`. Первый файл отправляет администратор тенанта, а второй — суперадминистратор `dana@example.org`: администратору тенанта API откажет в заказе группы узлов. Если группа узлов называется `workers` без префикса, её чарт не установится: условие Ready назовёт префикс `front-`, с которого должно начинаться имя. Удалите такую группу от имени суперадминистратора командой `kubectl delete kubernetesnodeses.apps.cozystack.io workers -n tenant-academy` и закажите `front-workers`.',
            'Fill in the values in `front.yaml` and `front-workers.yaml`. The tenant administrator sends the first file, and the super-admin `dana@example.org` sends the second: the API rejects a node group to a tenant administrator. If the group is named `workers` without the prefix, its chart does not install: the Ready condition names the prefix `front-` the name must start with. Delete that group as the super-admin with `kubectl delete kubernetesnodeses.apps.cozystack.io workers -n tenant-academy` and order `front-workers`.',
          ),
          check: (f) => ordered(f.c),
        },
      ],
    },
    {
      id: 'build',
      title: bi('Кластер собирается', 'The cluster is being built'),
      minutes: '12–25',
      body: [
        bi(
          'Пока кластер собирается, выведите поды тенанта командой `kubectl get pods -n tenant-academy`. Кластер `front` даёт в этом списке пять групп подов и под cluster-autoscaler, который добавляет и убирает машины группы. В подах control plane `kubernetes-front-…` работают kube-apiserver, controller-manager, скедулер и konnectivity, а участники etcd `kubernetes-front-etcd-…` хранят состояние кластера. Под `kubernetes-front-kccm-…` — это cloud controller manager, который связывает узлы кластера с виртуальными машинами платформы, а поды `kubernetes-front-kcsi-controller-…` создают тома для подов кластера в пространстве имён тенанта, поэтому эти тома тоже считаются в его квоте хранилища. Внутри подов `virt-launcher-kubernetes-front-workers-…` работают виртуальные машины узлов. Повторите команду через минуту, потому что машины появляются только после того, как заработал control plane.',
          'While the cluster is being built, list the tenant’s pods with `kubectl get pods -n tenant-academy`. The `front` cluster adds five groups of pods to this list, plus the cluster-autoscaler pod, which adds and removes the group’s machines. The control plane pods `kubernetes-front-…` run the kube-apiserver, the controller manager, the scheduler and konnectivity, and the etcd members `kubernetes-front-etcd-…` keep the cluster’s state. The `kubernetes-front-kccm-…` pod is the cloud controller manager, which ties the cluster’s nodes to the platform’s virtual machines, and the pods `kubernetes-front-kcsi-controller-…` create volumes for the cluster’s pods in the tenant’s namespace, so these volumes count against its storage quota too. The node machines run inside the pods `virt-launcher-kubernetes-front-workers-…`. Repeat the command a minute later, because the machines appear only once the control plane works.',
        ),
        bi(
          'Выведите квоту ещё раз и сравните занятый процессор с тем, что было до заказа: все эти поды считаются в квоте тенанта, как любые его поды. Дождитесь, пока приложение `front` станет Ready, командой `kubectl get kuberneteses.apps.cozystack.io -n tenant-academy -w`. Цель засчитывается, когда кластер готов и оба его узла в состоянии Ready.',
          'List the quota again and compare the CPU in use with what it was before the order: all these pods count against the tenant quota like any of its pods. Wait until the `front` application is Ready with `kubectl get kuberneteses.apps.cozystack.io -n tenant-academy -w`. The goal counts once the cluster is ready and both of its nodes are Ready.',
        ),
        bi(
          'Сборка кластера нагружает учебную платформу, которая работает в вашей вкладке браузера. Если на карточке одного из серверов над терминалом ненадолго появится NotReady, а в событиях тенанта строка `NodeNotReady`, значит, сервер учебной платформы не успел вовремя отметиться у control plane. Вы ничего не сломали: сервер сам вернётся в Ready, а поды на нём продолжат работать. Вашему тенанту это говорит то же, что и на настоящей платформе: на сервере с таким состоянием новые поды не запускаются, пока он не вернётся.',
          'Building the cluster loads the training platform that runs in your browser tab. If a server’s card above the terminal briefly shows NotReady and the tenant’s events show `NodeNotReady`, a server of the training platform did not report to the control plane in time. You broke nothing: the server returns to Ready by itself, and the pods on it keep running. For your tenant it means the same as on a real platform: no new pods start on a server in that state until it is back.',
        ),
      ],
      goals: [
        {
          id: 'pods',
          text: bi('В списке подов тенанта видны etcd и машины узлов кластера front', 'The tenant’s pod list shows the etcd members and the node machines of the `front` cluster'),
          hint: bi('Наберите `kubectl get pods -n tenant-academy`, когда машины узлов уже созданы: в списке должны быть `kubernetes-front-etcd-…` и `virt-launcher-…`.', 'Type `kubectl get pods -n tenant-academy` once the node machines are created: the list should show `kubernetes-front-etcd-…` and `virt-launcher-…`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+(pods?|po)\b/, ['kubernetes-front-etcd', 'virt-launcher']),
        },
        {
          id: 'ready',
          text: bi('Кластер front готов, оба узла в состоянии Ready', 'The `front` cluster is ready, both nodes are Ready'),
          hint: bi('Следите за приложением командой `kubectl get kuberneteses.apps.cozystack.io -n tenant-academy -w`. READY станет True раньше, как только платформа установит чарт кластера. WORKLOADS у `front` становится True, когда заработал control plane, а у `front-workers` — когда готовы диски и машины узлов; сами узлы входят в кластер ещё примерно через минуту. На установке Cozystack 1.8.0 с достаточной квотой оба узла стали Ready примерно через пять минут после заказа. При тесной квоте кластер не поднимается без заметной ошибки: подам участников etcd не хватает квоты запросов процессора (`requests.cpu`), и отказ виден только в журнале оператора etcd, а диск каждого узла загружается через временный том около 21 ГиБ, который тоже занимает квоту хранилища.', 'Watch the application with `kubectl get kuberneteses.apps.cozystack.io -n tenant-academy -w`. READY turns True earlier, as soon as the platform has installed the cluster’s chart. WORKLOADS of `front` turns True once the control plane runs, and that of `front-workers` once the disks and machines of the nodes are ready; the nodes themselves join the cluster about a minute later. On a Cozystack 1.8.0 installation with enough quota, both nodes were Ready about five minutes after the order. With a tight quota the cluster does not come up and shows no obvious error: the etcd member pods lack quota for CPU requests (`requests.cpu`), and the rejection shows only in the etcd operator’s log, while each node’s disk loads through a temporary volume of about 21 GiB that takes up storage quota too.'),
          check: (f) => isTrue(app(f.c, 'Kubernetes', 'front')) && frontUp(f.c),
        },
      ],
    },
    {
      id: 'access',
      title: bi('Доступ к своему кластеру', 'Access to your own cluster'),
      minutes: '25–35',
      body: [
        bi(
          'Команде нужен доступ к своему кластеру. Сохраните kubeconfig кластера `front` в файл `front.kubeconfig` в домашней папке и выведите узлы кластера `front`. Готовой команды здесь нет: вспомните, через какой объект администратор тенанта читает секреты приложений, как называется секрет с kubeconfig кластера и какой ключ в нём предлагает чарт. В секрете лежит несколько файлов kubeconfig, среди них `admin.conf` и `super-admin.conf`; подсказка, которую чарт печатает после установки, предлагает `super-admin.conf` как аварийный доступ, а подробнее о ключах рассказывает следующий урок. Помните, что команда kubectl без kubeconfig кластера уходит в кластер платформы. Этот файл — аварийный доступ с полными правами, общий для всех: в учебной среде он заменяет вход через OIDC, а на рабочей платформе людям вписывают в `oidc.users` их собственные учётные записи.',
          'The team needs access to its cluster. Save the kubeconfig of the `front` cluster to the `front.kubeconfig` file in the home directory and list the nodes of the `front` cluster. No command is given here: remember through which object a tenant administrator reads application secrets, what the secret with the cluster’s kubeconfig is called and which key in it the chart suggests. The secret holds several kubeconfig files, among them `admin.conf` and `super-admin.conf`; the note the chart prints after installation suggests `super-admin.conf` as the break-glass access, and the next lesson covers the keys in more detail. Keep in mind that kubectl without the cluster’s kubeconfig goes to the platform cluster. This file is the break-glass access with full permissions, shared by everyone: in the lab environment it stands in for OIDC sign-in, while on a working platform people are listed in `oidc.users` with their own accounts.',
        ),
      ],
      goals: [
        {
          id: 'kubeconfig',
          text: bi('kubeconfig кластера front сохранён в файл front.kubeconfig', 'The kubeconfig of the `front` cluster is saved to the `front.kubeconfig` file'),
          hint: bi(
            'Обычный `get secret` администратору тенанта запрещён, а секреты приложений он читает через tenantsecrets. Секрет называется по имени релиза кластера, `kubernetes-front-admin-kubeconfig`, нужный ключ назван в NOTES.txt чарта, а значение в нём закодировано в base64. Вывод команды можно направить в файл знаком `>`.',
            'A plain `get secret` is forbidden to a tenant administrator, and they read application secrets through tenantsecrets. The secret is named after the cluster’s release, `kubernetes-front-admin-kubeconfig`, the key you need is named in the chart’s NOTES.txt, and its value is base64-encoded. A command’s output goes to a file with `>`.',
          ),
          answer: bi(
            '`kubectl get tenantsecret kubernetes-front-admin-kubeconfig -n tenant-academy -o jsonpath=\'{.data.super-admin\\.conf}\' | base64 -d > front.kubeconfig`',
            '`kubectl get tenantsecret kubernetes-front-admin-kubeconfig -n tenant-academy -o jsonpath=\'{.data.super-admin\\.conf}\' | base64 -d > front.kubeconfig`',
          ),
          // Judged by what the file holds, whatever command wrote it: jsonpath and base64 -d, the go-template of the chart's NOTES.txt, or another key of the same secret.
          check: (f) => {
            const last = f.c.typed.filter((t) => t.exit === 0 && academyIds.includes(t.who) && t.wrote?.path === 'front.kubeconfig').at(-1);
            return !!last && frontKubeconfigFile(last.wrote!.content);
          },
        },
        {
          id: 'nodes',
          text: bi('Узлы кластера front выведены с его kubeconfig', 'You listed the nodes of the `front` cluster with its kubeconfig'),
          hint: bi(
            'Команда, которая выводит узлы, та же, что в любом кластере. Чтобы она ушла в кластер front, ей нужен файл, который вы только что сохранили: его можно передать флагом или переменной окружения. Имя кластера, куда ушла команда, видно в строке над терминалом.',
            'The command that lists nodes is the same as in any cluster. For it to go to the front cluster, it needs the file you just saved: pass it with a flag or an environment variable. The name of the cluster a command went to shows in the bar above the terminal.',
          ),
          answer: bi('`kubectl --kubeconfig front.kubeconfig get nodes`', '`kubectl --kubeconfig front.kubeconfig get nodes`'),
          check: (f) => frontUp(f.c) && !!typedIn(f.c, 'cluster', /\bget\s+(nodes?|no)\b/, (t) => t.exit === 0 && readyRows(t.out) >= 2),
        },
      ],
    },
  ],
};

