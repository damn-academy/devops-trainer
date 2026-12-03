// Practice lesson of module 7: move a working namespace to the restricted
// level without stopping its application (see lab-common.ts).

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { lab } from './lab-common';
import { cluster, nsLabels, objs, step, text, PSA_REAL } from './shared';

export const API_DEPLOYMENT = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
      - name: api
        image: trainer/web:8080
`;

const PSA = 'pod-security.kubernetes.io';
type C = { securityContext?: { runAsNonRoot?: boolean; allowPrivilegeEscalation?: boolean; capabilities?: { drop?: string[] }; seccompProfile?: { type?: string } } };
/** Does a pod meet the four requirements of restricted (pod-level settings count for its containers)? */
export function restrictedReady(p: { spec?: { securityContext?: C['securityContext']; containers?: C[] } }): boolean {
  const pod = p.spec?.securityContext ?? {};
  return (p.spec?.containers ?? []).every((c) => {
    const s = c.securityContext ?? {};
    return (s.runAsNonRoot ?? pod.runAsNonRoot) === true && s.allowPrivilegeEscalation === false && (s.capabilities?.drop ?? []).includes('ALL') && ['RuntimeDefault', 'Localhost'].includes(s.seccompProfile?.type ?? pod.seccompProfile?.type ?? '');
  });
}
const apiPods = (f: Facts | undefined) => objs(f, 'Pod', 'shop').filter((p) => p.metadata?.labels?.app === 'api' && !p.metadata?.deletionTimestamp);

export const labRestricted = lab('deep.m07.lab-restricted', ['Лабораторная: поднять планку до restricted, не останавливая магазин', 'Lab: raise the bar to restricted without stopping the shop'], 30, ['deep.psa', 'deep.pss-levels', 'deep.capability', 'deep.seccomp', 'deep.no-new-privs'], ['pod-security', 'Три планки безопасности: Pod Security Admission', 'Three security bars: Pod Security Admission'], [
  text(
    'situation',
    'Служба безопасности просит перевести пространство имён `shop` на уровень restricted. В нём работает Deployment `api` из двух подов, и магазин не должен останавливаться: если поставить метку сразу, следующая выкладка не создаст ни одного пода. Сначала посмотрите, что не пройдёт, потом исправьте шаблон пода, дождитесь, пока новые поды заменят старые, и только тогда поднимите планку. Манифест Deployment лежит в файле `api.yaml`. Образ слушает порт 8080, поэтому ему не нужен root.',
    'The security team asks to move the namespace `shop` to the restricted level. The Deployment `api` with two pods runs there, and the shop must not stop: if the label is set right away, the next rollout will create no pods. First see what would not pass, then fix the pod template, wait until new pods replace the old ones, and only then raise the bar. The Deployment’s manifest is in `api.yaml`. The image listens on port 8080, so it needs no root.',
    'hook',
  ),
  step('lab', cluster({ namespaces: ['shop'], manifests: [API_DEPLOYMENT], files: { 'api.yaml': API_DEPLOYMENT } }), [
    {
      id: 'preview',
      prompt: bi('Вы узнали без изменения пространства имён, какие поды не прошли бы уровень restricted.', 'You found out, without changing the namespace, which pods would not pass the restricted level.'),
      check: { when: (f) => !nsLabels(f, 'shop')[`${PSA}/enforce`], stdout: /existing pods in namespace "shop" violate the new PodSecurity enforce level "restricted:latest"/ },
      chips: 'kubectl label --dry-run=server --overwrite namespace shop pod-security.kubernetes.io/enforce=restricted',
      concepts: ['deep.psa'],
      real: PSA_REAL(),
    },
    {
      id: 'template',
      prompt: bi('Оба пода `api` пересозданы по новому шаблону и проходят restricted: не root, `allowPrivilegeEscalation: false`, все полномочия сброшены, профиль seccomp `RuntimeDefault`. Оба готовы.', 'Both `api` pods are recreated from the new template and pass restricted: not root, `allowPrivilegeEscalation: false`, all capabilities dropped, the seccomp profile `RuntimeDefault`. Both are ready.'),
      check: {
        when: (f) => apiPods(f).length === 2 && apiPods(f).every(restrictedReady) && (f as unknown as { k8s: { pods: { ns: string; labels: Record<string, string>; ready: boolean }[] } }).k8s.pods.filter((p) => p.ns === 'shop' && p.labels.app === 'api' && p.ready).length === 2,
      },
      chips: `kubectl -n shop patch deployment api -p '{"spec":{"template":{"spec":{"securityContext":{"runAsNonRoot":true,"runAsUser":1000,"seccompProfile":{"type":"RuntimeDefault"}},"containers":[{"name":"api","securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]}}}]}}}}'; kubectl -n shop rollout status deployment api`,
      hints: {
        H1: bi('Требования те же, что у пода `web-restricted.yaml` из урока: `runAsNonRoot` и `runAsUser` вместе с `seccompProfile` в `securityContext` пода, `allowPrivilegeEscalation` и `capabilities.drop` в `securityContext` контейнера.', 'The requirements are those of the lesson’s `web-restricted.yaml` pod: `runAsNonRoot` and `runAsUser` with `seccompProfile` in the pod’s `securityContext`, `allowPrivilegeEscalation` and `capabilities.drop` in the container’s `securityContext`.'),
        H2: bi('Образ по умолчанию запускается от root, поэтому одного `runAsNonRoot: true` мало: kubelet откажется запускать контейнер. Задайте и номер пользователя, например `runAsUser: 1000`.', 'The image starts as root by default, so `runAsNonRoot: true` alone is not enough: the kubelet will refuse to start the container. Set a user number as well, for example `runAsUser: 1000`.'),
      },
      concepts: ['deep.pss-levels', 'deep.no-new-privs', 'deep.capability', 'deep.seccomp'],
      real: PSA_REAL(['trainer/web:8080']),
    },
    {
      id: 'enforce',
      prompt: bi('На `shop` стоит отказ на уровне restricted, и у `api` по-прежнему два готовых пода.', '`shop` has refusal at the restricted level, and `api` still has two ready pods.'),
      check: { when: (f) => nsLabels(f, 'shop')[`${PSA}/enforce`] === 'restricted' && (f as unknown as { k8s: { pods: { ns: string; labels: Record<string, string>; ready: boolean }[] } }).k8s.pods.filter((p) => p.ns === 'shop' && p.labels.app === 'api' && p.ready).length === 2 },
      chips: 'kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted',
      concepts: ['deep.psa'],
      real: PSA_REAL(['trainer/web:8080']),
    },
  ]),
  text(
    'after',
    'Порядок «посмотреть, исправить, дождаться, поднять» защищает от двух бед. Если поднять планку до исправления, работающие поды останутся, но следующая выкладка или перезапуск узла оставят Deployment без подов, и причину придётся искать в событиях `FailedCreate`. Если исправить шаблон, но не дождаться замены подов, проверка увидит старые поды. Для большого кластера между шагами ставят ещё один: `warn=restricted` на неделю, чтобы предупреждения показали всех, кого задела бы новая планка.',
    'The order “look, fix, wait, raise” protects from two troubles. If the bar is raised before the fix, the running pods stay, but the next rollout or a node restart leaves the Deployment without pods, and the cause has to be found in `FailedCreate` events. If the template is fixed but the replacement of pods is not awaited, the check sees the old pods. For a large cluster one more step goes in between: `warn=restricted` for a week, so the warnings show everyone the new bar would hit.',
    'review',
  ),
]);
