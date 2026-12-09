// The exam of module 9 «Узлы и жизненный цикл кластера»: an on-call shift on
// a kubeadm cluster inherited from earlier administrators. Every task is a
// fresh cp-1 in the simulator with its scene planted by the scenario, and
// every task has a pool of variants that are different situations from the
// lessons' steps and the practice labs (a half-finished upgrade, another
// version pair, another snapshot and directory, renewed-but-not-restarted,
// an old kubeconfig, another kubelet mistake). Judged on facts: versions,
// abrupt reboots, the etcd member, the certificates, the node's condition.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, Task } from '../../../core/types';
import { allReady, apiWorks, brokenKubelet, deployment, find, k8s, node, nodeFacts, objects, ON_NODE } from './shared';

const DAY = 86_400_000;

const cordonedAny = (f: Facts | undefined) => objects(f).some((o) => o.kind === 'Node' && o.spec?.unschedulable);
const upgraded = (f: Facts | undefined, v: string, app: { ns: string; name: string; replicas: number }) =>
  nodeFacts(f)?.version === v &&
  (k8s(f).nodes ?? []).length === 3 &&
  (k8s(f).nodes ?? []).every((n) => n.version === v) &&
  allReady(f) &&
  (nodeFacts(f)?.abrupt ?? []).length === 0 &&
  deployment(f, app.ns, app.name)?.ready === app.replicas;

const UPGRADE_FAIL = [
  { if: (f: Facts) => (nodeFacts(f)?.abrupt ?? []).length > 0, say: bi('Узел перезагрузился с работающими подами приложения.', 'A node rebooted with application pods running.') },
  { if: (f: Facts) => cordonedAny(f), say: bi('Один из узлов остался закрытым для новых подов.', 'One of the nodes is still closed to new pods.') },
];

function task(id: string, prompt: Bi2, check: Task['check'], concepts: string[]): Task {
  return { id, prompt: bi(prompt[0], prompt[1]), check, concepts, real: ON_NODE };
}
type Bi2 = [string, string];

const SHOP = (name: string, replicas: number) => [`kubectl create namespace shop`, `kubectl create deployment ${name} --image=nginx:1.27 --replicas=${replicas} -n shop`];

const TASKS: ExamTask[] = [
  // ── the upgrade, critical ──
  {
    id: 'upgrade-finish',
    pool: 'upgrade',
    weight: 30,
    critical: true,
    kind: 'task',
    setup: node({ version: 'v1.37.3', kubelets: { 'cp-1': 'v1.36.7', 'worker-2': 'v1.36.7' }, watch: { ns: 'shop', name: 'orders' }, kubectl: [...SHOP('orders', 4), 'kubectl cordon worker-1'] }),
    task: task(
      'upgrade',
      [
        'Прежний администратор начал обновлять кластер до v1.37.3 и не закончил: control plane обновлён, worker-1 обновлён, но так и остался закрытым для подов, а cp-1 и worker-2 ещё на v1.36.7. Доведите обновление до конца так, чтобы приложение `orders` в `shop` работало всеми четырьмя подами и ни один узел не перезагрузился с подами приложения.',
        'The previous administrator started upgrading the cluster to v1.37.3 and did not finish: the control plane is upgraded, worker-1 is upgraded but still closed to pods, and cp-1 and worker-2 are still at v1.36.7. Finish the upgrade so that the `orders` application in `shop` runs all four pods and no node reboots with application pods on it.',
      ],
      { when: (f) => upgraded(f, 'v1.37.3', { ns: 'shop', name: 'orders', replicas: 4 }), fail: UPGRADE_FAIL },
      ['deep.kubeadm-upgrade', 'deep.version-skew'],
    ),
  },
  {
    id: 'upgrade-older',
    pool: 'upgrade',
    weight: 30,
    critical: true,
    kind: 'task',
    setup: node({ version: 'v1.35.11', kubeadm: 'v1.36.7', watch: { ns: 'shop', name: 'catalog' }, kubectl: SHOP('catalog', 3) }),
    task: task(
      'upgrade',
      [
        'Кластер работает на версии v1.35.11, и её поддержка скоро закончится. На cp-1 уже стоит kubeadm v1.36.7. Обновите весь кластер до v1.36.7 так, чтобы приложение `catalog` в `shop` работало всеми тремя подами и ни один узел не перезагрузился с подами приложения.',
        'The cluster runs v1.35.11, and its support ends soon. kubeadm v1.36.7 is already installed on cp-1. Upgrade the whole cluster to v1.36.7 so that the `catalog` application in `shop` runs all three pods and no node reboots with application pods on it.',
      ],
      { when: (f) => upgraded(f, 'v1.36.7', { ns: 'shop', name: 'catalog', replicas: 3 }), fail: UPGRADE_FAIL },
      ['deep.kubeadm-upgrade', 'deep.version-skew'],
    ),
  },
  // ── etcd restore, critical ──
  {
    id: 'etcd-payments',
    pool: 'etcd',
    weight: 25,
    critical: true,
    kind: 'task',
    setup: node({ version: 'v1.37.3', kubectl: ['kubectl create namespace payments', 'kubectl create deployment gateway --image=nginx:1.27 --replicas=2 -n payments', 'kubectl create secret generic psp-key --from-literal=key=k-123 -n payments'], snapshots: ['/root/backup/etcd-0300.db'], after: ['kubectl delete namespace payments'] }),
    task: task(
      'etcd',
      [
        'Пространство имён `payments` удалили по ошибке. Снимок etcd, снятый до этого, лежит в `/root/backup/etcd-0300.db`. Восстановите etcd из него в каталог `/var/lib/etcd-from-backup`, чтобы `payments` вернулось с приложением `gateway` и секретом `psp-key`, а кластер работал целиком, включая под etcd.',
        'The `payments` namespace was deleted by mistake. An etcd snapshot taken before that is at `/root/backup/etcd-0300.db`. Restore etcd from it into the directory `/var/lib/etcd-from-backup` so that `payments` comes back with the `gateway` application and the `psp-key` secret, and the whole cluster works, the etcd pod included.',
      ],
      {
        when: (f) => !!nodeFacts(f)?.restored && nodeFacts(f)?.dataDir === '/var/lib/etcd-from-backup' && !!find(f, 'Deployment', 'gateway', 'payments') && !!find(f, 'Secret', 'psp-key', 'payments') && apiWorks(f) && find(f, 'Pod', 'etcd-cp-1', 'kube-system')?.status?.phase === 'Running',
        fail: [
          { if: (f) => !nodeFacts(f)?.restored, say: bi('etcd работает на прежнем каталоге данных.', 'etcd runs on its old data directory.') },
          { if: (f) => find(f, 'Pod', 'etcd-cp-1', 'kube-system')?.status?.phase !== 'Running', say: bi('Данные восстановлены, но под etcd не в состоянии Running.', 'The data is restored, but the etcd pod is not Running.') },
        ],
      },
      ['deep.etcd-restore'],
    ),
  },
  {
    id: 'etcd-config',
    pool: 'etcd',
    weight: 25,
    critical: true,
    kind: 'task',
    setup: node({ version: 'v1.37.3', kubectl: ['kubectl create namespace web', 'kubectl create configmap site-config --from-literal=theme=dark -n web', 'kubectl create deployment frontend --image=nginx:1.27 --replicas=3 -n web'], snapshots: ['/var/backups/etcd-daily.db'], after: ['kubectl delete configmap site-config -n web', 'kubectl delete deployment frontend -n web'] }),
    task: task(
      'etcd',
      [
        'Скрипт очистки удалил в пространстве имён `web` Deployment `frontend` и ConfigMap `site-config`. Манифестов нигде нет, но есть утренний снимок etcd `/var/backups/etcd-daily.db`. Верните оба объекта восстановлением etcd из снимка так, чтобы кластер работал целиком, включая под etcd.',
        'A cleanup script deleted the Deployment `frontend` and the ConfigMap `site-config` in the `web` namespace. There are no manifests anywhere, but there is a morning etcd snapshot `/var/backups/etcd-daily.db`. Bring both objects back by restoring etcd from the snapshot so that the whole cluster works, the etcd pod included.',
      ],
      {
        when: (f) => !!nodeFacts(f)?.restored && !!find(f, 'Deployment', 'frontend', 'web') && !!find(f, 'ConfigMap', 'site-config', 'web') && apiWorks(f) && find(f, 'Pod', 'etcd-cp-1', 'kube-system')?.status?.phase === 'Running',
        fail: [{ if: (f) => !nodeFacts(f)?.restored, say: bi('etcd работает на прежнем каталоге данных.', 'etcd runs on its old data directory.') }],
      },
      ['deep.etcd-restore'],
    ),
  },
  // ── certificates ──
  {
    id: 'certs-not-restarted',
    pool: 'certs',
    weight: 20,
    kind: 'task',
    setup: node({ version: 'v1.37.3', age: 372, script: ['kubeadm certs renew all', 'cp /etc/kubernetes/admin.conf /root/.kube/config'] }),
    task: task(
      'certs',
      [
        'Ночью дежурный заметил, что кластер не отвечает, выполнил `kubeadm certs renew all`, скопировал новый `admin.conf` в `~/.kube/config` и ушёл спать. kubectl на cp-1 работает, но утром разработчики жалуются, что новые поды их приложений не появляются. Верните кластер в работу целиком.',
        'At night the on-call engineer noticed that the cluster did not answer, ran `kubeadm certs renew all`, copied the new `admin.conf` to `~/.kube/config` and went to sleep. kubectl on cp-1 works, but in the morning developers complain that new pods of their applications do not appear. Bring the whole cluster back.',
      ],
      { when: (f) => apiWorks(f) && !!nodeFacts(f)?.controllers, fail: [{ if: (f) => !nodeFacts(f)?.controllers, say: bi('controller-manager и scheduler входят с сертификатами, которые прочитали при запуске.', 'controller-manager and scheduler log in with the certificates they read at start.') }] },
      ['deep.cert-renewal'],
    ),
  },
  {
    id: 'certs-old-kubeconfig',
    pool: 'certs',
    weight: 20,
    kind: 'task',
    setup: node({
      version: 'v1.37.3',
      age: 375,
      script: ['kubeadm certs renew all', 'mkdir -p /etc/kubernetes/off', 'mv /etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/manifests/kube-controller-manager.yaml /etc/kubernetes/manifests/kube-scheduler.yaml /etc/kubernetes/off/', 'cluster ff 20s', 'mv /etc/kubernetes/off/kube-apiserver.yaml /etc/kubernetes/off/kube-controller-manager.yaml /etc/kubernetes/off/kube-scheduler.yaml /etc/kubernetes/manifests/', 'cluster ff 20s'],
    }),
    task: task(
      'certs',
      [
        'Сертификаты кластера истекли, коллега продлил их и перезапустил статические поды control plane, но kubectl на cp-1 у вас всё равно отвечает ошибкой. Верните работу kubectl.',
        'The cluster’s certificates expired, a colleague renewed them and restarted the control-plane static pods, but kubectl on cp-1 still answers you with an error. Bring kubectl back.',
      ],
      { when: (f) => apiWorks(f) && (nodeFacts(f)?.certs['admin.conf']?.notAfter ?? 0) - (nodeFacts(f)?.now ?? 0) > 300 * DAY },
      ['deep.cert-renewal'],
    ),
  },
  // ── a node that does not come back ──
  {
    id: 'node-ca',
    pool: 'node',
    weight: 15,
    kind: 'task',
    setup: node({ version: 'v1.37.3', kubeletConfig: brokenKubelet('ca') }),
    task: task(
      'node',
      [
        'После правки конфигурации kubelet и перезагрузки cp-1 стал NotReady. Найдите причину и верните узел в работу, чтобы все узлы кластера были Ready.',
        'After the kubelet configuration was edited and cp-1 rebooted, cp-1 became NotReady. Find the cause and bring the node back so that all nodes of the cluster are Ready.',
      ],
      { when: (f) => k8s(f).components?.['kubelet.cp-1'] === true && allReady(f) },
      ['deep.kubelet-config'],
    ),
  },
  {
    id: 'node-static',
    pool: 'node',
    weight: 15,
    kind: 'task',
    setup: node({ version: 'v1.37.3', kubeletConfig: brokenKubelet('static') }),
    task: task(
      'node',
      [
        'После правки конфигурации kubelet и перезагрузки cp-1 kubectl на нём отвечает, что не может соединиться с сервером, хотя kubelet работает. Найдите причину и верните кластер в работу.',
        'After the kubelet configuration was edited and cp-1 rebooted, kubectl there answers that it cannot connect to the server, although the kubelet runs. Find the cause and bring the cluster back.',
      ],
      { when: (f) => apiWorks(f) && allReady(f) && !!k8s(f).components?.scheduler && !!k8s(f).components?.['controller-manager'] },
      ['deep.kubelet-config'],
    ),
  },
  // ── beyond the lessons ──
  {
    id: 'tokens-forever',
    pool: 'beyond',
    weight: 10,
    beyond: true,
    kind: 'task',
    setup: node({ version: 'v1.37.3', tokens: [{ token: 'k7x2qa.9f8e7d6c5b4a3921', ttl: 0, description: 'ci runner' }, { token: 'p0m9n8.1a2b3c4d5e6f7a8b', ttl: 0 }, { token: 'h4k5l6.0f1e2d3c4b5a6978', ttl: 12 }] }),
    task: task(
      'tokens',
      [
        'Аудит нашёл в кластере токены начальной загрузки, которые никогда не истекают: по любому из них можно подключить к кластеру свою машину. Удалите все такие токены, не трогая токены со сроком.',
        'An audit found bootstrap tokens in the cluster that never expire: with any of them one can join a machine to the cluster. Delete all such tokens without touching the tokens that have a term.',
      ],
      {
        when: (f) => {
          const tokens = objects(f).filter((o) => o.kind === 'Secret' && o.type === 'bootstrap.kubernetes.io/token');
          return tokens.length === 1 && tokens.every((o) => !!o.data?.expiration);
        },
      },
      ['deep.bootstrap-token'],
    ),
  },
  {
    id: 'tokens-named',
    pool: 'beyond',
    weight: 10,
    beyond: true,
    kind: 'task',
    setup: node({ version: 'v1.37.3', tokens: [{ token: 'a1b2c3.d4e5f6a7b8c9d0e1', ttl: 0, description: 'old installer' }, { token: 'z9y8x7.w6v5u4t3s2r1q0p9', ttl: 6 }, { token: 'q1w2e3.r4t5y6u7i8o9p0a1', ttl: 0 }] }),
    task: task(
      'tokens',
      [
        'В кластере остались бессрочные токены начальной загрузки от старого установщика. Удалите все токены без срока, а токен со сроком оставьте.',
        'Permanent bootstrap tokens from an old installer remain in the cluster. Delete all tokens without a term and keep the token that has one.',
      ],
      {
        when: (f) => {
          const tokens = objects(f).filter((o) => o.kind === 'Secret' && o.type === 'bootstrap.kubernetes.io/token');
          return tokens.length === 1 && tokens.every((o) => !!o.data?.expiration);
        },
      },
      ['deep.bootstrap-token'],
    ),
  },
];

export const M09_EXAM: Exam = {
  id: 'deep.exam.m09',
  block: 'deep',
  title: bi('Экзамен модуля 9: дежурство по кластеру kubeadm', 'Module 9 exam: on call for a kubeadm cluster'),
  intro: bi(
    'Экзамен состоит из пяти задач, которые решаются от root на управляющем узле cp-1 кластера kubeadm в симуляторе. Засчитывается состояние кластера и узла: версии компонентов, данные etcd, сертификаты и условия узлов, а не набранные команды. Подсказок нет, справка команд открыта: `--help` у kubeadm, etcdctl, etcdutl и kubectl. Время перематывает команда тренажёра `cluster ff`, а работу на других узлах заменяет команда тренажёра `cluster upgrade-node`. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Пересдача открывается через сутки, и в ней будет другой вариант.',
    'Five tasks as root on the control-plane node cp-1 of a kubeadm cluster in the simulator. What counts is the state of the cluster and the node: component versions, etcd’s data, the certificates and the nodes’ conditions, not the commands you typed. There are no hints, and the commands’ help is open: `--help` of kubeadm, etcdctl, etcdutl and kubectl. The trainer command `cluster ff` moves time forward, and the trainer command `cluster upgrade-node` simulates the work on other nodes. The exam passes with 70 points of 100 and both required tasks solved. A retake opens after a day, and it has another variant.',
  ),
  story: bi(
    'Команде достался кластер kubeadm от прежних администраторов. Документации нет, обновления делали урывками, резервные копии etcd кто-то настроил, но никто их не проверял. Сегодня ваша смена, и в очереди пять заявок.',
    'The team inherited a kubeadm cluster from earlier administrators. There is no documentation, upgrades were done in bits, someone set up etcd backups but nobody ever checked them. Today is your shift, and there are five tickets in the queue.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['help', 'kubernetes.io'],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      prompt: bi('Руководитель спрашивает: «Почему нельзя сразу поставить на все узлы kubelet новой версии, а потом обновить control plane?»', 'The team lead asks: “Why can’t we put the new kubelet on all nodes first and upgrade the control plane after?”'),
      keyPoints: [
        bi('политика перекоса версий не разрешает kubelet быть новее API-сервера', 'the version skew policy does not allow a kubelet newer than the API server'),
        bi('новый kubelet может обратиться к полям и API, которых старый сервер не знает', 'a new kubelet may use fields and APIs the old server does not know'),
        bi('kubelet может отставать на три минорные версии, поэтому узлы обновляют после control plane и по одному', 'a kubelet may lag by three minor versions, so nodes are upgraded after the control plane and one at a time'),
      ],
    },
    {
      id: 'e2',
      prompt: bi('«У нас есть снимок etcd каждую ночь. Значит, база заказов в кластере тоже защищена?»', '“We have an etcd snapshot every night. So the orders database in the cluster is protected too?”'),
      keyPoints: [
        bi('снимок etcd содержит объекты API: Deployment, Service, PersistentVolumeClaim и другие', 'an etcd snapshot holds API objects: Deployments, Services, PersistentVolumeClaims and others'),
        bi('данные на томах в etcd не хранятся, и их резервные копии делают отдельно', 'the data on volumes is not stored in etcd, and its backups are made separately'),
        bi('снимок нужно проверять восстановлением, иначе неизвестно, можно ли из него восстановиться', 'a snapshot has to be checked by restoring it, otherwise nobody knows whether it can be restored from'),
      ],
    },
    {
      id: 'e3',
      prompt: bi('«Как сделать, чтобы сертификаты кластера больше никогда не истекали внезапно?»', '“How do we make sure the cluster’s certificates never expire by surprise again?”'),
      keyPoints: [
        bi('`kubeadm upgrade apply` продлевает сертификаты управляющего узла, и у кластера, который обновляют чаще раза в год, они не истекают; копию `admin.conf` в `~/.kube/config` после обновления заменяют вручную', '`kubeadm upgrade apply` renews the control-plane node’s certificates, so a cluster upgraded more often than once a year never reaches their expiry; the copy of `admin.conf` in `~/.kube/config` still has to be replaced by hand after each upgrade'),
        bi('сроки показывает `kubeadm certs check-expiration`, и за ними следят мониторингом', '`kubeadm certs check-expiration` shows the terms, and monitoring watches them'),
        bi('клиентский сертификат kubelet ротируется сам, пока работает API-сервер', 'the kubelet’s client certificate rotates itself while the API server works'),
      ],
    },
  ],
};
