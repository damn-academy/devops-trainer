// Practice lessons of module 9, at the end of the module: one task each, on a
// fresh cp-1 of its own, with the starting state planted by the scenario and
// no command chips. Each links back to its theory lesson. The exam's variants
// are different situations (exam.ts), so that the exam does not repeat them.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { practiceLesson } from '../practice';
import { M, src } from './sources';
import { allReady, apiWorks, brokenKubelet, deployment, find, k8s, node, nodeFacts, objects, ON_NODE, step } from './shared';

const DAY = 86_400_000;

export const labNode: Lesson = practiceLesson({
  id: 'deep.m09.lab-node',
  title: bi('Лабораторная: узел не выходит на связь', 'Lab: a node that does not come back'),
  summary: bi('Коллега поправил конфигурацию kubelet на cp-1 и перезагрузил узел, после чего узел стал NotReady. Найдите причину по журналу службы и верните узел в работу.', 'A colleague edited the kubelet configuration on cp-1 and rebooted the node, after which the node became NotReady. Find the cause in the service’s journal and bring the node back.'),
  intro: bi(
    'Вчера вечером коллега поправил конфигурацию kubelet на управляющем узле cp-1 и перезагрузил машину. Сегодня cp-1 в состоянии NotReady, а поды, которые должны на нём работать, так и не запустились. Найдите, почему kubelet не запускается, и почините узел так, чтобы все три узла кластера снова были Ready.',
    'Last night a colleague edited the kubelet configuration on the control-plane node cp-1 and rebooted the machine. Today cp-1 is NotReady, and the pods that should run on it do not move anywhere. Find why the kubelet does not start, and repair the node so that all three nodes of the cluster are Ready again.',
  ),
  minutes: 15,
  sources: src([M.kubelet, M.kubeletConfig]),
  uses: ['deep.kubelet', 'deep.kubelet-config', 'deep.node-lifecycle', 'deep.cri', 'deep.containerd'],
  theory: { slug: 'node-anatomy', title: bi('Узел изнутри', 'The node from the inside') },
  sections: [
    step('lab', node({ version: 'v1.37.3', kubeletConfig: brokenKubelet('socket') }), [
      {
        id: 'cause',
        prompt: bi('Найдите в журнале службы kubelet строку с причиной, по которой служба завершается.', 'Find the line in the kubelet service’s journal that makes it exit.'),
        check: { stdout: /dial unix \/var\/run\/containerd\/containerd\.socket: connect: no such file or directory/ },
        hints: { H1: bi('Журнал службы systemd показывает `journalctl -u ИМЯ`.', '`journalctl -u NAME` shows a systemd service’s journal.') },
        concepts: ['deep.kubelet-config'],
        real: ON_NODE,
      },
      {
        id: 'fixed',
        prompt: bi('Исправьте конфигурацию и запустите kubelet так, чтобы все узлы снова были Ready.', 'Fix the configuration and start the kubelet so that all nodes are Ready again.'),
        check: {
          when: (f) => k8s(f).components?.['kubelet.cp-1'] === true && allReady(f),
          fail: [{ if: (f) => k8s(f).components?.['kubelet.cp-1'] !== true, say: bi('kubelet на cp-1 не работает. Он читает конфигурацию только при запуске, поэтому после правки файла службу перезапускают.', 'The kubelet on cp-1 is not running. It reads its configuration only at start, so the service is restarted after the file is fixed.') }],
        },
        concepts: ['deep.kubelet-config', 'deep.kubelet'],
        real: ON_NODE,
      },
    ]),
  ],
});

export const labUpgrade: Lesson = practiceLesson({
  id: 'deep.m09.lab-upgrade',
  title: bi('Лабораторная: обновление кластера без простоя', 'Lab: upgrading a cluster without downtime'),
  summary: bi('Обновите кластер kubeadm с v1.36.7 до v1.37.3 целиком, не остановив ни одного пода приложения перезагрузкой узла.', 'Upgrade a kubeadm cluster from v1.36.7 to v1.37.3 entirely without stopping a single application pod with a node reboot.'),
  intro: bi(
    'В кластере работает корзина интернет-магазина, Deployment `cart` в пространстве имён `shop`. На cp-1 уже стоит kubeadm v1.37.3. Обновите весь кластер до v1.37.3: control plane и kubelet на всех трёх узлах. Ни один узел не должен перезагрузиться, пока на нём работают поды приложения, а после обновления все узлы должны снова принимать поды.',
    'The cluster runs the cart of an online shop, the Deployment `cart` in the `shop` namespace. kubeadm v1.37.3 is already installed on cp-1. Upgrade the whole cluster to v1.37.3: the control plane and the kubelet on all three nodes. No node may reboot while application pods run on it, and after the upgrade all nodes must accept pods again.',
  ),
  minutes: 20,
  sources: src([M.kubeadmUpgrade, M.skew, M.drain]),
  uses: ['deep.kubeadm-upgrade', 'deep.version-skew', 'deep.drain', 'deep.pdb'],
  theory: { slug: 'cluster-upgrade', title: bi('Обновление кластера', 'Upgrading a cluster') },
  sections: [
    step('lab', node({ version: 'v1.36.7', kubeadm: 'v1.37.3', watch: { ns: 'shop', name: 'cart' }, kubectl: ['kubectl create namespace shop', 'kubectl create deployment cart --image=nginx:1.27 --replicas=3 -n shop'] }), [
      {
        id: 'control-plane',
        prompt: bi('Обновите control plane до v1.37.3.', 'Upgrade the control plane to v1.37.3.'),
        check: { when: (f) => nodeFacts(f)?.version === 'v1.37.3' },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
      {
        id: 'nodes',
        prompt: bi('Обновите kubelet на всех трёх узлах так, чтобы ни один узел не перезагрузился с подами приложения, и верните узлы в работу.', 'Upgrade the kubelet on all three nodes so that none reboots with application pods, and return the nodes to work.'),
        check: {
          when: (f) => (k8s(f).nodes ?? []).length === 3 && (k8s(f).nodes ?? []).every((n) => n.version === 'v1.37.3') && allReady(f) && (nodeFacts(f)?.abrupt ?? []).length === 0 && deployment(f, 'shop', 'cart')?.ready === 3,
          fail: [
            { if: (f) => (nodeFacts(f)?.abrupt ?? []).length > 0, say: bi('Узел перезагрузился с работающими подами приложения. Перед обновлением узел освобождают.', 'A node rebooted with application pods running. A node is emptied before its upgrade.') },
            { if: (f) => objects(f).some((o) => o.kind === 'Node' && o.spec?.unschedulable), say: bi('Один из узлов остался закрытым для новых подов.', 'One of the nodes is still closed to new pods.') },
          ],
        },
        concepts: ['deep.kubeadm-upgrade', 'deep.version-skew'],
        real: ON_NODE,
      },
    ]),
  ],
});

const BILLING = ['kubectl create namespace billing', 'kubectl create deployment invoices --image=nginx:1.27 --replicas=2 -n billing', 'kubectl create configmap tariffs --from-literal=base=10 -n billing'];

export const labEtcd: Lesson = practiceLesson({
  id: 'deep.m09.lab-etcd',
  title: bi('Лабораторная: вернуть удалённое пространство имён из снимка', 'Lab: bring a deleted namespace back from a snapshot'),
  summary: bi('Пространство имён `billing` удалено по ошибке. Восстановите etcd из ночного снимка и доведите кластер до рабочего состояния.', 'The `billing` namespace was deleted by mistake. Restore etcd from the nightly snapshot and bring the cluster back into working order.'),
  intro: bi(
    'Ночью на cp-1 сняли снимок etcd в `/var/backups/nightly.db`. Утром пространство имён `billing` с приложением `invoices` и ConfigMap `tariffs` удалили по ошибке. Восстановите etcd из снимка в новый каталог данных, чтобы `billing` вернулось, а кластер снова работал целиком, включая под etcd в `kube-system`.',
    'At night an etcd snapshot was taken on cp-1 into `/var/backups/nightly.db`. In the morning the `billing` namespace with the `invoices` application and the `tariffs` ConfigMap was deleted by mistake. Restore etcd from the snapshot into a new data directory so that `billing` comes back and the whole cluster works again, the etcd pod in `kube-system` included.',
  ),
  minutes: 20,
  sources: src([M.etcdOps, M.etcdRecovery]),
  uses: ['deep.etcd-snapshot', 'deep.etcd-restore', 'deep.etcd', 'deep.static-pod', 'deep.k8s-namespace'],
  theory: { slug: 'etcd-backup', title: bi('Снимок etcd и восстановление', 'An etcd snapshot and restore') },
  sections: [
    step('lab', node({ version: 'v1.37.3', kubectl: BILLING, snapshots: ['/var/backups/nightly.db'], after: ['kubectl delete namespace billing'] }), [
      {
        id: 'restored',
        prompt: bi('Верните пространство имён `billing` с его объектами из снимка.', 'Bring the `billing` namespace with its objects back from the snapshot.'),
        check: {
          when: (f) => !!nodeFacts(f)?.restored && !!find(f, 'Deployment', 'invoices', 'billing') && !!find(f, 'ConfigMap', 'tariffs', 'billing'),
          fail: [{ if: (f) => !nodeFacts(f)?.restored, say: bi('etcd работает на прежнем каталоге данных: снимок ещё не подключён.', 'etcd runs on its old data directory: the snapshot is not wired in yet.') }],
        },
        concepts: ['deep.etcd-restore'],
        real: ON_NODE,
      },
      {
        id: 'healthy',
        prompt: bi('Доведите восстановление до конца, чтобы под etcd в `kube-system` работал, а kubectl на cp-1 отвечал.', 'Finish the restore: the etcd pod in `kube-system` runs, and kubectl on cp-1 answers.'),
        check: { when: (f) => !!nodeFacts(f)?.restored && apiWorks(f) && find(f, 'Pod', 'etcd-cp-1', 'kube-system')?.status?.phase === 'Running' },
        concepts: ['deep.etcd-restore'],
        real: ON_NODE,
      },
    ]),
  ],
});

export const labCerts: Lesson = practiceLesson({
  id: 'deep.m09.lab-certs',
  title: bi('Лабораторная: кластер, который забыли обновить', 'Lab: the cluster nobody upgraded'),
  summary: bi('Кластеру год и две недели, его ни разу не обновляли, и kubectl перестал работать. Верните доступ к кластеру.', 'The cluster is a year and two weeks old, it was never upgraded, and kubectl stopped working. Get access to the cluster back.'),
  intro: bi(
    'Кластер kubeadm поставили год и две недели назад и с тех пор не трогали. Сегодня утром kubectl на cp-1 перестал работать. Верните кластер в рабочее состояние так, чтобы kubectl на cp-1 снова отвечал, controller-manager и scheduler работали с новыми сертификатами, а все сертификаты control plane действовали ещё почти год.',
    'The kubeadm cluster was installed a year and two weeks ago and left alone since. This morning kubectl on cp-1 stopped working. Bring the cluster back into working order so that kubectl on cp-1 answers again, controller-manager and scheduler run with the new certificates, and all the control plane’s certificates are good for almost another year.',
  ),
  minutes: 15,
  sources: src([M.kubeadmCerts, M.pki]),
  uses: ['deep.cluster-ca', 'deep.cert-renewal', 'deep.x509-client', 'deep.static-pod'],
  theory: { slug: 'cluster-certs', title: bi('Сертификаты кластера и их сроки', 'Cluster certificates and their terms') },
  sections: [
    step('lab', node({ version: 'v1.37.3', age: 380 }), [
      {
        id: 'access',
        prompt: bi('Верните работу kubectl на cp-1 и всего control plane так, чтобы все его сертификаты действовали ещё не меньше 300 дней.', 'Bring back kubectl on cp-1 and the whole control plane so that all its certificates are valid for at least 300 more days.'),
        check: {
          when: (f) => {
            const n = nodeFacts(f);
            return !!n && apiWorks(f) && n.controllers && ['apiserver', 'admin.conf', 'etcd-server', 'apiserver-etcd-client', 'apiserver-kubelet-client', 'controller-manager.conf', 'scheduler.conf', 'front-proxy-client'].every((k) => (n.certs[k]?.notAfter ?? 0) - n.now > 300 * DAY);
          },
          fail: [
            { if: (f) => !nodeFacts(f)?.certs.apiserver?.valid, say: bi('Сертификаты на диске всё ещё просрочены.', 'The certificates on disk are still expired.') },
            { if: (f) => !nodeFacts(f)?.admin, say: bi('Сервер работает, но kubectl входит со старым сертификатом из своей копии kubeconfig.', 'The server works, but kubectl logs in with the old certificate from its copy of the kubeconfig.') },
            { if: (f) => !nodeFacts(f)?.controllers, say: bi('kubectl работает, но controller-manager и scheduler по-прежнему входят с сертификатами, которые прочитали при запуске, и новые поды не появляются.', 'kubectl works, but controller-manager and scheduler still log in with the certificates they read at start, and no new pods appear.') },
          ],
        },
        concepts: ['deep.cert-renewal'],
        real: ON_NODE,
      },
    ]),
  ],
});

export const M09_LABS: Lesson[] = [labNode, labUpgrade, labEtcd, labCerts];
