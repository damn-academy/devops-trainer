// Practice lesson of module 3 (see lab-common.ts).

import { bi } from '../../../core/i18n';
import { lab, deployment } from './lab-common';
import { REAL_CP, SHARED_CP, cluster, simOnly, step, text } from './shared';

// ── Lab 3: the control plane accepts but nobody works ──

const SOLO = `apiVersion: v1
kind: Pod
metadata:
  name: solo
spec:
  containers:
    - name: web
      image: trainer/web:1.0
`;
const BROKEN = simOnly(
  'Управляющий слой во вкладке нельзя остановить по частям, поэтому эту лабораторную проверяет симулятор, где программы управляющего слоя останавливает команда `cluster stop`. ' + REAL_CP[0],
  'The control plane in the tab cannot be stopped piece by piece, so the simulator checks this lab; there the `cluster stop` command stops control-plane programs. ' + REAL_CP[1],
  SHARED_CP,
);

export const labBrokenCp = lab('deep.m03.lab-broken-cp', ['Лабораторная: кластер принимает, но не исполняет', 'Lab: the cluster accepts but does not carry out'], 25, ['deep.kcm', 'deep.scheduler', 'deep.replicaset', 'deep.deployment'], ['controllers', 'Термостаты: контроллеры и цикл согласования', 'Thermostats: controllers and the reconcile loop'], [
  text(
    'situation',
    'Утром команда магазина пожаловалась: Deployment `shop` применён, kubectl ответил `created`, а подов нет. Под `solo`, созданный вручную, висит в Pending. Выясните, какие программы управляющего слоя не работают, и верните кластер в строй. Состояние программ показывает команда `cluster status`, а запускает их `cluster start <имя>`. Эти команды есть только в симуляторе; как то же делают на настоящем кластере, сказано в пометке у задания.',
    'In the morning the shop team complained: the Deployment `shop` is applied, kubectl answered `created`, and there are no pods. The pod `solo`, created by hand, hangs in Pending. Find out which control-plane programs are not running and bring the cluster back into service. `cluster status` shows the programs’ state, and `cluster start <name>` starts them. These commands exist only in the simulator; the note at the task says how the same is done on a real cluster.',
    'hook',
  ),
  step('lab', cluster({ manifests: [deployment('shop', 2), SOLO], components: { 'controller-manager': false, scheduler: false } }), [
    {
      id: 'pods',
      prompt: bi('У Deployment `shop` появились набор реплик и два пода.', 'The Deployment `shop` has got a ReplicaSet and two pods.'),
      check: { when: 'k8s.objects[kind=ReplicaSet][metadata.labels.app=shop]#=1 && k8s.pods[labels.app=shop]#=2' },
      concepts: ['deep.kcm'],
      real: BROKEN,
    },
    {
      id: 'running',
      prompt: bi('Поды `shop` и под `solo` получили узлы и готовы.', 'The `shop` pods and the pod `solo` have got nodes and are ready.'),
      check: { when: "k8s.pods[labels.app=shop][ready=true]#=2 && k8s.pods[name=solo][ready=true]#=1 && k8s.pods[node='']#=0" },
      concepts: ['deep.scheduler'],
      real: BROKEN,
    },
  ]),
  text(
    'after',
    'Остановлены были две программы. Без kube-controller-manager Deployment лежит в etcd, но контроллер Deployment не заводит набор реплик, и подов нет. Без kube-scheduler поды существуют как объекты, но поле `nodeName` пустое, и ни один kubelet их не запускает. Запустив kube-controller-manager, вы получили поды в Pending, а запустив kube-scheduler, получили узлы и работающие контейнеры. Пустой `nodeName` без событий планировщика — главный признак того, что планировщик не работает.',
    'Two programs were stopped. Without kube-controller-manager the Deployment lies in etcd, but the Deployment controller makes no ReplicaSet, and there are no pods. Without kube-scheduler the pods exist as objects, but `nodeName` is empty, and no kubelet starts them. Starting kube-controller-manager gave you pods in Pending, and starting kube-scheduler gave them nodes and running containers. An empty `nodeName` without scheduler events is the main sign that the scheduler is not running.',
    'review',
  ),
]);
