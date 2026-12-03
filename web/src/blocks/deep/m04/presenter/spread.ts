// Presenter layer of lesson deep.spread (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SPREAD_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 2 },
  'try-anti': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `pending`: `kubectl apply -f web.yaml`; `preferred`: `kubectl delete -f web.yaml`; `kubectl apply -f web-soft.yaml`; `kubectl rollout status deployment/web --timeout=180s`', 'The reference solution (any other with the same result counts too): `pending`: `kubectl apply -f web.yaml`; `preferred`: `kubectl delete -f web.yaml`; `kubectl apply -f web-soft.yaml`; `kubectl rollout status deployment/web --timeout=180s`'),
  },
  affinity: { minutes: 2 },
  spread: { minutes: 2 },
  'try-zones': {
    minutes: 11,
    note: bi('Задание `stuck` показывает неочевидное: узлы, закрытые командой cordon, продолжают считаться в перекосе. Дайте группе минуту на гипотезу, прежде чем открывать события пода.', 'The task `stuck` shows something unexpected: nodes closed with cordon still count in the skew. Give the group a minute for a guess before opening the pod’s events.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `zones`: `kubectl apply -f web.yaml`; `kubectl rollout status deployment/web --timeout=180s`; `stuck`: `kubectl scale deployment web --replicas=6`; `anyway`: `sed -i \'s/DoNotSchedule/ScheduleAnyway/\' web.yaml`; `kubectl apply -f web.yaml`; `kubectl scale deployment web --replicas=6`; `kubectl rollout status deployment/web --timeout=240s`', 'The reference solution (any other with the same result counts too): `zones`: `kubectl apply -f web.yaml`; `kubectl rollout status deployment/web --timeout=180s`; `stuck`: `kubectl scale deployment web --replicas=6`; `anyway`: `sed -i \'s/DoNotSchedule/ScheduleAnyway/\' web.yaml`; `kubectl apply -f web.yaml`; `kubectl scale deployment web --replicas=6`; `kubectl rollout status deployment/web --timeout=240s`'),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 6,
    skip: bi('Модель показывает ведущий на своём экране, а группа отвечает на вопрос-прогноз голосом.', 'The presenter shows the model on their own screen, and the group answers the prediction question aloud.'),
  },
  'q-spread': { minutes: 3 },
  practice: { minutes: 1 },
};
