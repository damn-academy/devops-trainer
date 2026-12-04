// deep.d.operator — the parts of an operator built with controller-runtime
// and what each one touches: the informer watches the API server and fills
// the cache, the event handlers turn changes into keys in the work queue, a
// worker runs reconcile with a key, reconcile reads the cache and writes
// through the API server: the owned Deployment, the status of the Website,
// its finalizer, and the record in the DNS zone outside the cluster. The
// garbage collector of kube-controller-manager removes the Deployment after
// its owner. The layer "leader election" adds the Lease that lets only one
// copy of the operator work.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './operator.text';

const items: Item[] = [
  { id: 'api', x: 20, y: 20, w: 300, h: 80, tone: 'k8s' },
  { id: 'site', kind: 'group', x: 20, y: 130, w: 300, h: 250, tone: 'k8s' },
  { id: 'spec', kind: 'chip', x: 40, y: 175, w: 260, h: 40, tone: 'k8s', mono: true },
  { id: 'fin', kind: 'chip', x: 40, y: 225, w: 260, h: 40, tone: 'k8s', mono: true },
  { id: 'status', kind: 'chip', x: 40, y: 275, w: 260, h: 40, tone: 'k8s', mono: true },
  { id: 'gen', kind: 'chip', x: 40, y: 325, w: 260, h: 40, tone: 'k8s', mono: true },
  { id: 'deploy', x: 20, y: 420, w: 300, h: 76, tone: 'k8s', mono: true },
  { id: 'gc', x: 20, y: 530, w: 300, h: 70, tone: 'k8s' },

  { id: 'operator', kind: 'group', x: 400, y: 20, w: 780, h: 480, tone: 'process' },
  { id: 'informer', x: 430, y: 70, w: 330, h: 80, tone: 'process' },
  { id: 'cache', x: 820, y: 70, w: 330, h: 80, tone: 'store' },
  { id: 'handlers', x: 430, y: 190, w: 330, h: 80, tone: 'process' },
  { id: 'queue', x: 820, y: 190, w: 330, h: 80, tone: 'process', mono: true },
  { id: 'reconcile', x: 430, y: 320, w: 720, h: 150, tone: 'process' },
  { id: 'lease', x: 820, y: 530, w: 360, h: 70, tone: 'k8s', layer: 'leader', mono: true },
  { id: 'zone', x: 400, y: 530, w: 380, h: 70, tone: 'net', dashed: true },

  { id: 'eWatch', kind: 'edge', from: 'api', to: 'informer', fromAt: [320, 60], toAt: [430, 110], tone: 'k8s', arrow: 'end' },
  { id: 'eFill', kind: 'edge', from: 'informer', to: 'cache', tone: 'store' },
  { id: 'eEvent', kind: 'edge', from: 'informer', to: 'handlers', tone: 'process' },
  { id: 'eKey', kind: 'edge', from: 'handlers', to: 'queue', tone: 'process' },
  { id: 'eTake', kind: 'edge', from: 'queue', to: 'reconcile', fromAt: [985, 270], toAt: [985, 320], tone: 'process' },
  { id: 'eRead', kind: 'edge', from: 'cache', to: 'reconcile', fromAt: [1120, 150], via: [[1170, 150], [1170, 395]], toAt: [1150, 395], tone: 'store' },
  { id: 'eWrite', kind: 'edge', from: 'reconcile', to: 'site', fromAt: [430, 395], toAt: [320, 300], tone: 'process' },
  { id: 'eOwn', kind: 'edge', from: 'reconcile', to: 'deploy', fromAt: [430, 440], toAt: [320, 458], tone: 'process' },
  { id: 'eDns', kind: 'edge', from: 'reconcile', to: 'zone', fromAt: [590, 470], toAt: [590, 530], tone: 'net' },
  { id: 'eGc', kind: 'edge', from: 'gc', to: 'deploy', tone: 'k8s' },
  { id: 'eLease', kind: 'edge', from: 'reconcile', to: 'lease', fromAt: [1000, 470], toAt: [1000, 530], tone: 'k8s', layer: 'leader' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.operator',
  title: { ru: 'Устройство оператора на controller-runtime', en: 'An operator built with controller-runtime' },
  summary: {
    ru: 'Слева кластер: API-сервер, объект Website с его полями и Deployment, которым Website владеет. Справа оператор, и читать его стоит по кругу: информер подписан на изменения и держит копию объектов в кеше, обработчики событий превращают изменение в ключ объекта в очереди, рабочий берёт ключ и вызывает reconcile. Reconcile читает кеш, а пишет только через API-сервер: Deployment, status, finalizer и запись в зоне DNS снаружи кластера. Слой «Выбор лидера» показывает, как две копии оператора не работают одновременно.',
    en: 'On the left is the cluster: the API server, the Website object with its fields, and the Deployment the Website owns. On the right is the operator, best read as a loop: the informer watches for changes and keeps a copy of the objects in the cache, the event handlers turn a change into the object’s key in the queue, a worker takes the key and calls reconcile. Reconcile reads the cache but writes only through the API server: the Deployment, status, the finalizer and the record in the DNS zone outside the cluster. The “Leader election” layer shows how two copies of the operator avoid working at once.',
  },
  width: 1200,
  height: 620,
  layers: [{ id: 'leader', label: { ru: 'Выбор лидера', en: 'Leader election' } }],
  items,
  text,
  concepts: ['deep.operator', 'deep.informer', 'deep.work-queue', 'deep.controller-runtime', 'deep.finalizer', 'deep.condition'],
};
