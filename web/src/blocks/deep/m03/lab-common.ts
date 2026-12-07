// Helpers of the practice lessons of module 3: a Deployment manifest, the
// pod uids that tell a recreated pod from a kept one, and the frame of a
// practice lesson (the situation, the link back to its theory lesson, the
// cluster, the review).

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import { theory } from '../practice';
import { M, src } from './sources';

export const deployment = (name: string, replicas: number, labels: Record<string, string> = { app: name }) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${name}
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
${Object.entries(labels).map(([k, v]) => `      ${k}: ${v}`).join('\n')}
  template:
    metadata:
      labels:
${Object.entries(labels).map(([k, v]) => `        ${k}: ${v}`).join('\n')}
    spec:
      containers:
        - name: web
          image: trainer/web:1.0
`;

export const k8s = (f: Facts) => (f as unknown as { k8s?: K8sFacts }).k8s;
/** The uids of the pods of an app, sorted: the same string means no pod was recreated. */
export const podUids = (f: Facts | undefined, app: string) => (f ? (k8s(f)?.pods ?? []).filter((p) => p.labels.app === app).map((p) => p.uid).sort().join() : '');

export const IMG = { images: ['trainer/web:1.0'] };

/** A practice lesson of module 3; `back` is the theory lesson it practises, linked right after the situation. */
export const lab = (id: string, title: [string, string], minutes: number, uses: string[], back: [string, string, string], sections: Lesson['sections']): Lesson => ({
  id,
  block: 'deep',
  title: bi(title[0], title[1]),
  introduces: [],
  uses,
  tier: 'core',
  minutes,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.owners, M.gc, M.controllers, M.leases, M.ssa, M.apiConcepts]),
  sections: [sections[0], theory(back[0], bi(back[1], back[2])), ...sections.slice(1)],
});
