// deep.d.api-object — the anatomy of one API object, the Deployment shop:
// apiVersion and kind, metadata with the service fields, spec written by its
// author and status written by the controller. On the right, who writes which
// part. The layer "Address" shows how the same fields make up the request
// path /apis/apps/v1/namespaces/default/deployments/shop and the etcd key.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m03-api-object.text';

const items: Item[] = [
  { id: 'obj', kind: 'group', x: 20, y: 20, w: 620, h: 710, tone: 'k8s' },
  { id: 'apiVersion', kind: 'chip', x: 40, y: 70, w: 280, h: 50, mono: true, tone: 'k8s' },
  { id: 'kind', kind: 'chip', x: 340, y: 70, w: 280, h: 50, mono: true, tone: 'k8s' },
  { id: 'metadata', kind: 'group', x: 40, y: 140, w: 580, h: 262, tone: 'neutral' },
  { id: 'name', kind: 'chip', x: 60, y: 180, w: 260, h: 46, mono: true, tone: 'user' },
  { id: 'namespace', kind: 'chip', x: 340, y: 180, w: 260, h: 46, mono: true, tone: 'user' },
  { id: 'labels', kind: 'chip', x: 60, y: 236, w: 260, h: 46, mono: true, tone: 'user' },
  { id: 'uid', kind: 'chip', x: 340, y: 236, w: 260, h: 46, mono: true, tone: 'k8s' },
  { id: 'rv', kind: 'chip', x: 60, y: 292, w: 260, h: 46, mono: true, tone: 'store' },
  { id: 'owners', kind: 'chip', x: 340, y: 292, w: 260, h: 46, mono: true, tone: 'k8s' },
  { id: 'managed', kind: 'chip', x: 60, y: 348, w: 540, h: 44, mono: true, tone: 'k8s' },
  { id: 'spec', x: 40, y: 420, w: 580, h: 140, tone: 'user', align: 'left' },
  { id: 'status', x: 40, y: 575, w: 580, h: 140, tone: 'ok', align: 'left' },

  { id: 'you', x: 720, y: 445, w: 460, h: 90, tone: 'user', notLayer: 'url' },
  { id: 'apiserver', x: 720, y: 220, w: 460, h: 100, tone: 'k8s', notLayer: 'url' },
  { id: 'ctrl', x: 720, y: 600, w: 460, h: 90, tone: 'process', notLayer: 'url' },
  { id: 'w.spec', kind: 'edge', from: 'you', to: 'spec', tone: 'user', notLayer: 'url' },
  { id: 'w.meta', kind: 'edge', from: 'apiserver', to: 'uid', tone: 'k8s', notLayer: 'url' },
  { id: 'w.status', kind: 'edge', from: 'ctrl', to: 'status', tone: 'process', notLayer: 'url' },

  { id: 'u.path', kind: 'group', x: 700, y: 40, w: 480, h: 420, tone: 'neutral', layer: 'url' },
  { id: 'u.apis', kind: 'chip', x: 720, y: 85, w: 440, h: 50, mono: true, tone: 'neutral', layer: 'url' },
  { id: 'u.group', kind: 'chip', x: 720, y: 145, w: 440, h: 50, mono: true, tone: 'k8s', layer: 'url' },
  { id: 'u.version', kind: 'chip', x: 720, y: 205, w: 440, h: 50, mono: true, tone: 'k8s', layer: 'url' },
  { id: 'u.ns', kind: 'chip', x: 720, y: 265, w: 440, h: 50, mono: true, tone: 'user', layer: 'url' },
  { id: 'u.res', kind: 'chip', x: 720, y: 325, w: 440, h: 50, mono: true, tone: 'k8s', layer: 'url' },
  { id: 'u.name', kind: 'chip', x: 720, y: 385, w: 440, h: 50, mono: true, tone: 'user', layer: 'url' },
  { id: 'u.key', x: 700, y: 540, w: 480, h: 120, mono: true, tone: 'store', layer: 'url' },
  { id: 'l.group', kind: 'edge', from: 'apiVersion', to: 'u.group', tone: 'k8s', via: [[330, 95], [330, 130], [680, 130], [680, 170]], layer: 'url' },
  { id: 'l.ns', kind: 'edge', from: 'namespace', to: 'u.ns', tone: 'user', layer: 'url' },
  { id: 'l.kind', kind: 'edge', from: 'kind', to: 'u.res', tone: 'k8s', via: [[660, 95], [660, 350]], layer: 'url' },
  { id: 'l.key', kind: 'edge', from: 'u.path', to: 'u.key', tone: 'store', layer: 'url' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.api-object',
  title: { ru: 'Из чего состоит объект API', en: 'What an API object is made of' },
  summary: {
    ru: 'Слева Deployment shop в том виде, в каком его печатает kubectl get -o yaml: вид и версия схемы, служебные поля metadata, желаемое состояние spec и наблюдаемое status. Справа те, кто пишет каждую часть: вы, kube-apiserver и контроллер. Переключатель «Адрес» показывает, как из тех же полей складывается адрес запроса и ключ в etcd.',
    en: 'On the left is the Deployment shop as kubectl get -o yaml prints it: the kind and schema version, the metadata service fields, the desired state spec and the observed status. On the right are those who write each part: you, kube-apiserver and the controller. The “Address” switch shows how the same fields make up the request path and the etcd key.',
  },
  width: 1200,
  height: 750,
  layers: [{ id: 'url', label: { ru: 'Адрес: путь запроса и ключ etcd', en: 'Address: the request path and the etcd key' } }],
  items,
  text,
};
