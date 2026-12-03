// Presenter layer of lesson deep.services.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SERVICES_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1, note: bi('График дежурств и операторы на этажах.', 'The duty roster and the operators on the floors.') },
  idea: { minutes: 3 },
  'try-expose': { minutes: 9 },
  slices: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 5,
    note: bi('Покажите, как неготовый под пропадает из списка адресов, и режим keep-alive.', 'Show how a pod that is not ready drops out of the address list, and the keep-alive mode.'),
    skip: bi('Если времени мало, покажите модель без режима keep-alive.', 'When short of time, show the model without the keep-alive mode.'),
  },
  rules: { minutes: 2 },
  'try-rules': {
    minutes: 6,
    note: bi('После шага откройте схему kube-proxy из прошлого урока.', 'After the step, open the kube-proxy diagram from the previous lesson.'),
    answer: bi(
      'У первого правила цепочки сервиса вероятность `0.33333`, потому что за сервисом три пода. Второе правило срабатывает с вероятностью `0.5`, а третье без условия.',
      'The first rule of the Service chain has the probability `0.33333` because the Service has three pods. The second rule fires with the probability `0.5`, and the third without a condition.',
    ),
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
    minutes: 4,
    answer: bi(
      'Неготовый под остаётся работать, но его адрес в EndpointSlice становится неготовым, и kube-proxy перестаёт слать на него трафик. `EXTERNAL-IP` висит в `<pending>`, потому что в кластере нет программы, которая выдаёт внешние адреса, например MetalLB.',
      'The pod that is not ready keeps running, but its address in the EndpointSlice turns not ready, and kube-proxy stops sending it traffic. `EXTERNAL-IP` stays `<pending>` because the cluster has no program that hands out external addresses, MetalLB for example.',
    ),
  },
  summary: { minutes: 2 },
};
