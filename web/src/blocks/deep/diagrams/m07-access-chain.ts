// deep.d.access-chain — the way of one write request through kube-apiserver
// 1.37, in the order of DefaultBuildHandlerChain
// (staging/src/k8s.io/apiserver/pkg/server/config.go) and of the admission
// plugins (pkg/kubeapiserver/options/plugins.go): authentication, the audit
// stage RequestReceived, impersonation, authorization, mutating admission,
// the schema check, validating admission (ResourceQuota last), etcd, the
// answer and the audit stage ResponseComplete. The request runs along the top
// row left to right, comes down on the right and runs back along the middle
// row to etcd; the answer goes back to kubectl along the left edge.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m07-access-chain.text';

const items: Item[] = [
  { id: 'kubectl', x: 50, y: 110, w: 140, h: 100, tone: 'user' },

  { id: 'authn', kind: 'group', x: 210, y: 40, w: 260, h: 250, tone: 'sec' },
  { id: 'authn.x509', kind: 'chip', x: 225, y: 92, w: 230, h: 56, tone: 'sec' },
  { id: 'authn.token', kind: 'chip', x: 225, y: 158, w: 230, h: 56, tone: 'sec' },
  { id: 'authn.oidc', kind: 'chip', x: 225, y: 224, w: 230, h: 56, tone: 'sec' },

  { id: 'audit.received', x: 500, y: 110, w: 170, h: 100, tone: 'store', dashed: true },
  { id: 'impersonation', x: 700, y: 110, w: 170, h: 100, tone: 'user' },

  { id: 'authz', kind: 'group', x: 900, y: 40, w: 310, h: 250, tone: 'sec' },
  { id: 'authz.node', kind: 'chip', x: 915, y: 92, w: 280, h: 56, tone: 'sec' },
  { id: 'authz.rbac', kind: 'chip', x: 915, y: 158, w: 280, h: 56, tone: 'sec' },
  { id: 'authz.first', kind: 'note', x: 915, y: 224, w: 280, h: 56, tone: 'sec' },

  { id: 'mutating', kind: 'group', x: 900, y: 340, w: 310, h: 250, tone: 'k8s' },
  { id: 'mut.sa', kind: 'chip', x: 915, y: 392, w: 280, h: 56, tone: 'k8s' },
  { id: 'mut.map', kind: 'chip', x: 915, y: 458, w: 280, h: 56, tone: 'k8s' },
  { id: 'mut.webhook', kind: 'chip', x: 915, y: 524, w: 280, h: 56, tone: 'k8s', dashed: true },

  { id: 'schema', x: 700, y: 410, w: 170, h: 110, tone: 'k8s' },

  { id: 'validating', kind: 'group', x: 400, y: 340, w: 270, h: 316, tone: 'sec' },
  { id: 'val.psa', kind: 'chip', x: 415, y: 392, w: 240, h: 56, tone: 'sec' },
  { id: 'val.vap', kind: 'chip', x: 415, y: 458, w: 240, h: 56, tone: 'sec' },
  { id: 'val.webhook', kind: 'chip', x: 415, y: 524, w: 240, h: 56, tone: 'sec', dashed: true },
  { id: 'val.quota', kind: 'chip', x: 415, y: 590, w: 240, h: 56, tone: 'sec' },

  { id: 'etcd', x: 60, y: 410, w: 300, h: 110, tone: 'store' },
  { id: 'response', x: 60, y: 600, w: 300, h: 90, tone: 'user' },
  { id: 'audit.complete', x: 400, y: 700, w: 270, h: 80, tone: 'store', dashed: true },

  { id: 'e.send', kind: 'edge', from: 'kubectl', to: 'authn', tone: 'user', fromAt: [190, 160], toAt: [210, 160] },
  { id: 'e.identity', kind: 'edge', from: 'authn', to: 'audit.received', tone: 'sec', fromAt: [470, 160], toAt: [500, 160] },
  { id: 'e.imp', kind: 'edge', from: 'audit.received', to: 'impersonation', tone: 'store', fromAt: [670, 160], toAt: [700, 160] },
  { id: 'e.authz', kind: 'edge', from: 'impersonation', to: 'authz', tone: 'user', fromAt: [870, 160], toAt: [900, 160] },
  { id: 'e.admit', kind: 'edge', from: 'authz', to: 'mutating', tone: 'sec', fromAt: [1055, 290], toAt: [1055, 340] },
  { id: 'e.schema', kind: 'edge', from: 'mutating', to: 'schema', tone: 'k8s', fromAt: [900, 465], toAt: [870, 465] },
  { id: 'e.validate', kind: 'edge', from: 'schema', to: 'validating', tone: 'k8s', fromAt: [700, 465], toAt: [670, 465] },
  { id: 'e.store', kind: 'edge', from: 'validating', to: 'etcd', tone: 'sec', fromAt: [400, 465], toAt: [360, 465] },
  { id: 'e.answer', kind: 'edge', from: 'etcd', to: 'response', tone: 'store', fromAt: [210, 520], toAt: [210, 600] },
  { id: 'e.back', kind: 'edge', from: 'response', to: 'kubectl', tone: 'user', fromAt: [60, 645], via: [[32, 645], [32, 190]], toAt: [50, 190] },
  { id: 'e.complete', kind: 'edge', from: 'response', to: 'audit.complete', tone: 'store', dashed: true, fromAt: [360, 670], via: [[380, 670], [380, 740]], toAt: [400, 740] },
];

export const spec: DiagramSpec = {
  id: 'deep.d.access-chain',
  title: { ru: 'Путь запроса через API-сервер от документа до etcd', en: 'A request’s way through the API server, from the document to etcd' },
  summary: {
    ru: 'Схема собирает в одну цепочку всё, что модуль разбирал по частям, в том порядке, в каком kube-apiserver 1.37 проверяет запрос на запись. Читайте верхний ряд слева направо: сервер узнаёт отправителя, открывает запись аудита, применяет действие от чужого имени и проверяет права. Затем спуститесь справа и читайте средний ряд справа налево: изменяющие участки дописывают объект, схема проверяет поля, проверяющие участки решают, пускать ли объект, и только после этого он попадает в etcd. Ответ возвращается к kubectl по левому краю, и аудит закрывает запись. Пунктиром обведены части, которых может не быть.',
    en: 'The diagram puts everything the module took apart into one chain, in the order in which kube-apiserver 1.37 checks a write request. Read the top row left to right: the server finds out who sent the request, opens the audit entry, applies impersonation and checks the permissions. Then go down on the right and read the middle row right to left: mutating stages add to the object, the schema checks its fields, validating stages decide whether to admit it, and only then does it reach etcd. The answer goes back to kubectl along the left edge, and audit closes the entry. Dashed outlines mark parts that may be absent.',
  },
  width: 1240,
  height: 800,
  items,
  text,
};
