// Presenter layer of lesson deep.pressure (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const PRESSURE_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('В шлюпке нет класса QoS: kubelet выбирает по превышению запроса и приоритету, а с классом порядок лишь обычно совпадает. Если спросят, кто пострадает без kubelet: ядро выберет процесс по `oom_score`, и это может оказаться любой контейнер узла.', 'The lifeboat has no QoS class: the kubelet picks by the excess over the request and by priority, and the order only usually matches the class. If asked who suffers without the kubelet: the kernel picks a process by `oom_score`, and that can be any container on the node.'),
  },
  'try-pressure': {
    minutes: 14,
    note: bi('На настоящем кластере это задание не воспроизводится, поэтому каждый ученик проходит его в симуляторе. Попросите группу до запуска `hog` назвать под, который kubelet выселит первым.', 'This task cannot be reproduced on a real cluster, so every learner runs it in the model. Before `hog` starts, ask the group to name the pod the kubelet will evict first.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `evict`: `kubectl apply -f hog.yaml`; `read`: `kubectl describe pods -l app=hog`; `limit`: `kubectl patch deployment hog --type=json -p \'[{"op":"add","path":"/spec/template/spec/containers/0/resources/limits","value":{"memory":"256Mi"}}]\'`; `cleanup`: `kubectl delete pods --field-selector=status.phase=Failed`', 'The reference solution (any other with the same result counts too): `evict`: `kubectl apply -f hog.yaml`; `read`: `kubectl describe pods -l app=hog`; `limit`: `kubectl patch deployment hog --type=json -p \'[{"op":"add","path":"/spec/template/spec/containers/0/resources/limits","value":{"memory":"256Mi"}}]\'`; `cleanup`: `kubectl delete pods --field-selector=status.phase=Failed`'),
  },
  after: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: { minutes: 6 },
  'q-pressure': { minutes: 3 },
  wrap: {
    minutes: 1,
    skip: bi('Итог можно сказать своими словами за минуту.', 'The summary can be said in your own words in a minute.'),
  },
  practice: { minutes: 1 },
};
