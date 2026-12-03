// deep.d.api-extension — two ways to add a kind to the Kubernetes API. On the
// left the request reaches kube-apiserver, where the aggregator looks up the
// APIService of the group: a group served Local goes to the built-in API or
// to apiextensions-apiserver, which serves custom resources from their CRD
// and keeps them in etcd; a group with a service goes through to an
// extension API server in a pod (metrics-server), which keeps its own data.
// The layer "conversion webhook" adds the webhook a CRD with two versions
// may call.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './api-extension.text';

const items: Item[] = [
  { id: 'kubectl', x: 20, y: 250, w: 170, h: 70, tone: 'process', mono: true },
  { id: 'apiserver', kind: 'group', x: 230, y: 20, w: 560, h: 540, tone: 'k8s' },
  { id: 'aggregator', x: 250, y: 70, w: 520, h: 70, tone: 'k8s' },
  { id: 'apiservices', x: 250, y: 150, w: 520, h: 60, tone: 'k8s', monoSub: true },
  { id: 'core', x: 250, y: 226, w: 240, h: 88, tone: 'k8s' },
  { id: 'extensions', x: 510, y: 226, w: 260, h: 88, tone: 'k8s' },
  { id: 'crd', kind: 'chip', x: 510, y: 326, w: 260, h: 40, tone: 'k8s', mono: true },
  { id: 'chain', x: 250, y: 384, w: 520, h: 70, tone: 'k8s' },
  { id: 'etcd', x: 250, y: 476, w: 520, h: 66, tone: 'store' },
  { id: 'extServer', x: 860, y: 70, w: 320, h: 90, tone: 'process' },
  { id: 'extData', x: 860, y: 200, w: 320, h: 66, tone: 'store', dashed: true },
  { id: 'webhook', x: 860, y: 324, w: 320, h: 90, tone: 'process', layer: 'webhook' },

  { id: 'eReq', kind: 'edge', from: 'kubectl', to: 'aggregator', via: [[105, 105]], fromAt: [105, 250], toAt: [250, 105], tone: 'process' },
  { id: 'eLocal', kind: 'edge', from: 'apiservices', to: 'extensions', fromAt: [640, 210], toAt: [640, 226], tone: 'k8s' },
  { id: 'eCore', kind: 'edge', from: 'apiservices', to: 'core', fromAt: [370, 210], toAt: [370, 226], tone: 'k8s' },
  { id: 'eProxy', kind: 'edge', from: 'aggregator', to: 'extServer', fromAt: [770, 105], toAt: [860, 105], tone: 'process' },
  { id: 'eOwn', kind: 'edge', from: 'extServer', to: 'extData', tone: 'store' },
  { id: 'eChain', kind: 'edge', from: 'extensions', to: 'chain', fromAt: [580, 366], toAt: [580, 384], tone: 'k8s' },
  { id: 'eCoreChain', kind: 'edge', from: 'core', to: 'chain', fromAt: [370, 314], toAt: [370, 384], tone: 'k8s' },
  { id: 'eStore', kind: 'edge', from: 'chain', to: 'etcd', tone: 'store' },
  { id: 'eConvert', kind: 'edge', from: 'crd', to: 'webhook', fromAt: [770, 346], toAt: [860, 369], tone: 'process', layer: 'webhook', arrow: 'both' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.api-extension',
  title: { ru: 'Два способа добавить вид в API', en: 'Two ways to add a kind to the API' },
  summary: {
    ru: 'Читайте слева направо. Запрос kubectl приходит в kube-apiserver, и первым его встречает агрегатор: по объекту APIService группы он решает, кто ответит. Группа с пометкой Local обслуживается внутри самого сервера, встроенным API или сервером расширений по описанию CRD, и хранится в etcd. Группа со ссылкой на сервис уходит к отдельному серверу API в поде, который хранит свои данные сам. Слой «Веб-хук преобразования» добавляет программу, которую сервер вызывает, когда CRD с двумя версиями просят отдать объект не в той версии, в которой он записан.',
    en: 'Read from left to right. A kubectl request arrives at kube-apiserver, and the aggregator meets it first: from the group’s APIService object it decides who answers. A group marked Local is served inside the server itself, by the built-in API or by the extensions server from a CRD, and is stored in etcd. A group that points to a service goes on to a separate API server in a pod, which keeps its own data. The “Conversion webhook” layer adds the program the server calls when a CRD with two versions is asked for an object in a version other than the one it was written in.',
  },
  width: 1200,
  height: 580,
  layers: [{ id: 'webhook', label: { ru: 'Веб-хук преобразования', en: 'Conversion webhook' } }],
  items,
  text,
  concepts: ['deep.crd', 'deep.api-aggregation', 'deep.conversion-webhook'],
};
