// Presenter layer of lesson deep.spread (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SPREAD_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 2,
    note: bi('Руководители в разных самолётах объясняют anti-affinity. Для распределения по зонам добавьте, что это правило не запрещает лететь вместе, а следит, чтобы самолёты были заполнены почти поровну.', 'Managers on different planes explain anti-affinity. For zone spreading add that this rule does not forbid flying together but keeps the planes filled almost evenly.'),
  },
  'try-anti': {
    minutes: 8,
    answer: bi('Ответ на вопрос: запускаются два пода, по одному на узел, а третий ждёт в `Pending` с причиной `node(s) didn\'t match pod anti-affinity rules`. Эталонное решение (любое другое с тем же результатом тоже засчитывается): `pending`: `kubectl apply -f web.yaml`; `preferred`: `kubectl delete -f web.yaml`; `kubectl apply -f web-soft.yaml`; `kubectl rollout status deployment/web --timeout=180s`', 'The answer to the question: two pods start, one per node, and the third waits in `Pending` with the reason `node(s) didn\'t match pod anti-affinity rules`. The reference solution (any other with the same result counts too): `pending`: `kubectl apply -f web.yaml`; `preferred`: `kubectl delete -f web.yaml`; `kubectl apply -f web-soft.yaml`; `kubectl rollout status deployment/web --timeout=180s`'),
  },
  affinity: { minutes: 2 },
  spread: { minutes: 2 },
  'try-zones': {
    minutes: 11,
    note: bi('Задание `stuck` показывает неочевидное: узлы, закрытые командой cordon, продолжают считаться в перекосе. Дайте группе минуту на гипотезу, прежде чем открывать события пода.', 'The task `stuck` shows something unexpected: nodes closed with cordon still count in the skew. Give the group a minute for a guess before opening the pod’s events.'),
    answer: bi('Ответ на вопросы: четыре реплики расходятся по две на зону; после cordon и увеличения до шести запускается один под в zone-a, а шестой ждёт, потому что ещё один под в zone-a дал бы перекос 4 − 2. Эталонное решение (любое другое с тем же результатом тоже засчитывается): `zones`: `kubectl apply -f web.yaml`; `kubectl rollout status deployment/web --timeout=180s`; `stuck`: `kubectl scale deployment web --replicas=6`; `anyway`: `sed -i \'s/DoNotSchedule/ScheduleAnyway/\' web.yaml`; `kubectl apply -f web.yaml`; `kubectl scale deployment web --replicas=6`; `kubectl rollout status deployment/web --timeout=240s`', 'The answers to the questions: the four replicas go two to each zone; after the cordon and the scale to six one pod starts in zone-a, and the sixth waits, because another pod in zone-a would make the skew 4 − 2. The reference solution (any other with the same result counts too): `zones`: `kubectl apply -f web.yaml`; `kubectl rollout status deployment/web --timeout=180s`; `stuck`: `kubectl scale deployment web --replicas=6`; `anyway`: `sed -i \'s/DoNotSchedule/ScheduleAnyway/\' web.yaml`; `kubectl apply -f web.yaml`; `kubectl scale deployment web --replicas=6`; `kubectl rollout status deployment/web --timeout=240s`'),
  },
  'zones-answer': { minutes: 1 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 6,
    skip: bi('Модель показывает ведущий на своём экране, а группа отвечает на вопрос-прогноз голосом.', 'The presenter shows the model on their own screen, and the group answers the prediction question aloud.'),
  },
  'q-spread': { minutes: 3 },
  practice: { minutes: 1 },
};
