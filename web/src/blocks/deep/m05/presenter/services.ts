// Presenter layer of lesson deep.services.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SERVICES_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 3, note: bi('График дежурств и операторы на этажах.', 'The duty roster and the operators on the floors.') },
  object: {
    minutes: 3,
    note: bi('Покажите на манифесте три поля: `selector`, `port` и `targetPort`. Поле `targetPort` ломают в модели и в домашней лабораторной.', 'Show the three fields on the manifest: `selector`, `port` and `targetPort`. The field `targetPort` is broken in the model and in the homework lab.'),
  },
  'try-expose': {
    minutes: 8,
    answer: bi('После `kubectl expose deployment web --port=80` у сервиса `web` есть ClusterIP из `10.43.0.0/16`, запрос из `client` получает «Hello from web-…» от одного из подов, а `kubectl get endpointslices` после масштабирования показывает пять адресов (три в строке и «+ 2 more»).', 'After `kubectl expose deployment web --port=80` Service `web` has a ClusterIP from `10.43.0.0/16`, a request from `client` gets “Hello from web-…” from one of the pods, and after scaling `kubectl get endpointslices` shows five addresses (three in the row and “+ 2 more”).'),
  },
  slices: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi('Покажите, как неготовый под остаётся в списке адресов с пометкой «не готов» и перестаёт получать запросы, и режим keep-alive.', 'Show how a pod that is not ready stays in the address list marked “not ready” and stops getting requests, and the keep-alive mode.'),
    skip: bi('Если времени мало, покажите модель без режима keep-alive.', 'When short of time, show the model without the keep-alive mode.'),
  },
  rules: { minutes: 2 },
  'try-rules': {
    minutes: 6,
    answer: bi(
      'У первого правила цепочки сервиса вероятность `0.33333`, потому что за сервисом три пода. Второе правило срабатывает с вероятностью `0.5`, а третье без условия.',
      'The first rule of the Service chain has the probability `0.33333` because the Service has three pods. The second rule fires with the probability `0.5`, and the third without a condition.',
    ),
  },
  'd-kube-proxy-intro': { minutes: 1 },
  'd-kube-proxy': {
    minutes: 3,
    note: bi('Пройдите схему от входа `PREROUTING` и `OUTPUT` до пода и свяжите каждую цепочку с той, что группа набирала руками в прошлом уроке.', 'Walk the diagram from the entry `PREROUTING` and `OUTPUT` to the pod and tie each chain to the one the group typed by hand in the previous lesson.'),
  },
  types: { minutes: 3 },
  'try-types': {
    minutes: 7,
    answer: bi(
      'Внешний адрес выдал `metallb-controller`, это видно по событию `IPAllocated` в событиях сервиса.',
      'The external address was handed out by `metallb-controller`, as the event `IPAllocated` among the Service’s events shows.',
    ),
  },
  quiz: {
    minutes: 3,
    answer: bi(
      'Неготовый под остаётся работать, но его адрес в EndpointSlice становится неготовым, и kube-proxy перестаёт слать на него трафик. `EXTERNAL-IP` висит в `<pending>`, потому что в кластере нет программы, которая выдаёт внешние адреса, например MetalLB.',
      'The pod that is not ready keeps running, but its address in the EndpointSlice turns not ready, and kube-proxy stops sending it traffic. `EXTERNAL-IP` stays `<pending>` because the cluster has no program that hands out external addresses, MetalLB for example.',
    ),
  },
  summary: { minutes: 1 },
};
