// Presenter layer of lesson deep.scheduling (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SCHEDULING_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('Банкет с распорядителем продолжает аналогию третьего модуля. Подчеркните в ней главное: распорядитель смотрит на то, сколько мест заявила компания, а не на то, сколько гости съели. Так и планировщик смотрит на запросы подов, а не на настоящую загрузку узлов, и это главное следствие урока.', 'The banquet host continues the analogy of module 3. Where it breaks: the host looks at the declared number of guests at a table, not at how much they ate. That is requests against real usage, the main point of the lesson.'),
  },
  'try-requests': {
    minutes: 8,
    note: bi('Прежде чем группа запустит `kubectl describe pod`, спросите, какое сообщение она ожидает увидеть в событиях.', 'Before the group runs `kubectl describe pod`, ask which message they expect to see in the events.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `why`: `kubectl describe pod big`; `fix`: `kubectl delete pod big`; `sed -i \'s/6Gi/64Mi/\' big.yaml`; `kubectl apply -f big.yaml`; `kubectl wait --for=condition=ready pod/big --timeout=120s`', 'The reference solution (any other with the same result counts too): `why`: `kubectl describe pod big`; `fix`: `kubectl delete pod big`; `sed -i \'s/6Gi/64Mi/\' big.yaml`; `kubectl apply -f big.yaml`; `kubectl wait --for=condition=ready pod/big --timeout=120s`'),
  },
  'filter-score': { minutes: 2 },
  requests: { minutes: 1 },
  'look-intro': { minutes: 1 },
  look: { minutes: 6 },
  'q-requests': { minutes: 2 },
  labels: { minutes: 2 },
  'fig-affinity': {
    minutes: 1,
    skip: bi('Схему можно показать без разбора.', 'The figure can be shown without going through it.'),
  },
  'try-labels': {
    minutes: 5,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `label`: `kubectl label node worker-2 disk=ssd`; `kubectl wait --for=condition=ready pod/fast --timeout=120s`', 'The reference solution (any other with the same result counts too): `label`: `kubectl label node worker-2 disk=ssd`; `kubectl wait --for=condition=ready pod/fast --timeout=120s`'),
  },
  taints: { minutes: 2 },
  'try-taints': {
    minutes: 8,
    note: bi('Вопрос зала: «Почему мой под с исключением для запрета встал не на GPU-узел?» Исключение только пускает под на узел с запретом и никуда его не притягивает, притягивает `nodeSelector` или node affinity. Подсказка к заданию нарочно предлагает исключение без поля `effect`: тогда поды `train` переживут смену эффекта на `NoExecute` в следующем задании.', 'A question from the room: “Why did my pod with a toleration not land on the GPU node?” A toleration only lets a pod onto a tainted node and does not pull it there; `nodeSelector` or node affinity does. The task hint deliberately suggests a toleration without the `effect` field: then the `train` pods survive the switch to `NoExecute` in the next task.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `dedicate`: `kubectl patch deployment train -p \'{"spec":{"template":{"spec":{"nodeSelector":{"gpu":"true"},"tolerations":[{"key":"gpu","operator":"Equal","value":"true"}]}}}}\'`; `kubectl rollout status deployment/train --timeout=180s`; `noexecute`: `kubectl taint node worker-2 gpu=true:NoSchedule-`; `kubectl taint node worker-2 gpu=true:NoExecute`; `kubectl rollout status deployment/web --timeout=180s`', 'The reference solution (any other with the same result counts too): `dedicate`: `kubectl patch deployment train -p \'{"spec":{"template":{"spec":{"nodeSelector":{"gpu":"true"},"tolerations":[{"key":"gpu","operator":"Equal","value":"true"}]}}}}\'`; `kubectl rollout status deployment/train --timeout=180s`; `noexecute`: `kubectl taint node worker-2 gpu=true:NoSchedule-`; `kubectl taint node worker-2 gpu=true:NoExecute`; `kubectl rollout status deployment/web --timeout=180s`'),
  },
  'q-taints': { minutes: 3 },
  'cycle-intro': { minutes: 1 },
  cycle: { minutes: 6 },
  practice: { minutes: 1 },
};
