// Presenter layer of lesson deep.rollout (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const ROLLOUT_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('Аналогия со сменой кассиров точна для двух правил, но в ней кассир уходит домой сам, а в Deployment старые поды убирает контроллер, и только когда новые стали доступны. Спросите зал, что будет, если обоим правилам поставить ноль. Ответ: API-сервер отклонит такой манифест, потому что выкладка не смогла бы сделать ни шага.', 'The cashier analogy fits the two rules, but in it a cashier goes home by themselves, while in a Deployment the controller removes old pods, and only once the new ones are available. Ask the room what happens if both rules are set to zero. The answer: the API server rejects such a manifest, because the rollout could not make a single step.'),
  },
  'try-template': {
    minutes: 11,
    answer: bi('Ответ на вопрос: после `kubectl scale` второй ReplicaSet не появляется, потому что число реплик не входит в шаблон пода. Эталонное решение (любое другое с тем же результатом тоже засчитывается): `apply`: `kubectl apply -f web.yaml`; `scale`: `kubectl scale deployment web --replicas=5`; `image`: `kubectl set image deployment/web web=trainer/web:1.1`; `kubectl rollout status deployment/web --timeout=180s`', 'The answer to the question: after `kubectl scale` no second ReplicaSet appears, because the replica count is not part of the pod template. The reference solution (any other with the same result counts too): `apply`: `kubectl apply -f web.yaml`; `scale`: `kubectl scale deployment web --replicas=5`; `image`: `kubectl set image deployment/web web=trainer/web:1.1`; `kubectl rollout status deployment/web --timeout=180s`'),
  },
  template: { minutes: 2 },
  bounds: { minutes: 2 },
  'fig-bounds': {
    minutes: 1,
    skip: bi('Можно пересказать в двух предложениях.', 'Can be retold in two sentences.'),
  },
  'q-round': { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 6,
    note: bi('Покажите на своём экране один прогон модели при `maxSurge: 1`, `maxUnavailable: 0`, затем попросите группу предсказать, что изменится при `maxUnavailable: 1`.', 'Show one run of the model on your screen with `maxSurge: 1`, `maxUnavailable: 0`, then ask the group to predict what changes with `maxUnavailable: 1`.'),
  },
  readiness: {
    minutes: 3,
    note: bi('Вопрос зала: «А если у пода нет проверки готовности?» Тогда под готов, как только запустился контейнер, и `maxUnavailable: 0` от сломанной версии не спасёт. Этот вопрос есть на экзамене модуля.', 'A question from the room: “What if the pod has no readiness probe?” Then the pod is ready as soon as its container starts, and `maxUnavailable: 0` does not save you from a broken version. This question is in the module exam.'),
  },
  'try-broken': {
    minutes: 11,
    note: bi('Пока кластер ждёт срока выкладки, спросите группу, сколько подов версии 1.1 сейчас отвечают пользователям и почему. Ответ: все четыре, потому что `maxUnavailable: 0`.', 'While the cluster waits for the rollout deadline, ask the group how many pods of version 1.1 are answering users now and why. The answer: all four, because of `maxUnavailable: 0`.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `broken`: `kubectl set image deployment/web web=trainer/web:2.0`; `deadline`: `kubectl set image deployment/web web=trainer/web:2.0`; `undo`: `kubectl rollout undo deployment/web`; `kubectl rollout status deployment/web --timeout=180s`', 'The reference solution (any other with the same result counts too): `broken`: `kubectl set image deployment/web web=trainer/web:2.0`; `deadline`: `kubectl set image deployment/web web=trainer/web:2.0`; `undo`: `kubectl rollout undo deployment/web`; `kubectl rollout status deployment/web --timeout=180s`'),
  },
  'broken-answer': { minutes: 1 },
  history: { minutes: 2 },
  'try-history': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `to-rev`: `kubectl rollout undo deployment/web --to-revision=1`; `kubectl rollout status deployment/web --timeout=180s`; `cause`: `kubectl annotate deployment/web kubernetes.io/change-cause="release 1.1" --overwrite`; `kubectl rollout history deployment/web`', 'The reference solution (any other with the same result counts too): `to-rev`: `kubectl rollout undo deployment/web --to-revision=1`; `kubectl rollout status deployment/web --timeout=180s`; `cause`: `kubectl annotate deployment/web kubernetes.io/change-cause="release 1.1" --overwrite`; `kubectl rollout history deployment/web`'),
    skip: bi('Задание можно оставить на практику модуля.', 'The task can be left for the module’s practice.'),
  },
  'after-history': { minutes: 1 },
  recreate: {
    minutes: 1,
    skip: bi('Можно пересказать в двух предложениях.', 'Can be retold in two sentences.'),
  },
  'q-rollout': { minutes: 5 },
  practice: { minutes: 1 },
};
