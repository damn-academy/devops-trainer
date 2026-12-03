// Presenter layer of lesson deep.gateway.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const GATEWAY_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1, note: bi('Ресепшен бизнес-центра.', 'The reception desk of a business centre.') },
  idea: { minutes: 3 },
  objects: { minutes: 3 },
  'look-intro': { minutes: 2 },
  look: {
    minutes: 7,
    note: bi(
      'Вопрос-прогноз о `allowedRoutes: Same` модель задаёт сама; дайте группе ответить до нажатия.',
      'The model asks the prediction question about `allowedRoutes: Same` itself; let the group answer before clicking.',
    ),
  },
  'quiz-roles': {
    minutes: 2,
    answer: bi(
      'Команда магазина создаёт в своём пространстве имён HTTPRoute, который ссылается на общий Gateway в `parentRefs`.',
      'The shop team creates an HTTPRoute in its own namespace that refers to the shared Gateway in `parentRefs`.',
    ),
  },
  'try-gateway': {
    minutes: 12,
    answer: bi(
      'Класс `traefik` исполняет контроллер `traefik.io/gateway-controller`, и класс принят (`ACCEPTED True`). Шлюз `traefik-gateway` стоит в пространстве имён `traefik` с адресом `192.168.56.240` и условием `PROGRAMMED True`. У маршрута коллеги условие `ResolvedRefs` ложно с причиной `BackendNotFound`: маршрут ведёт к сервису `shop-web`, а сервис называется `web`.',
      'The class `traefik` is run by the controller `traefik.io/gateway-controller`, and the class is accepted (`ACCEPTED True`). The gateway `traefik-gateway` sits in the namespace `traefik` with the address `192.168.56.240` and the condition `PROGRAMMED True`. The colleague’s route has `ResolvedRefs` false with the reason `BackendNotFound`: the route leads to the Service `shop-web`, and the Service is called `web`.',
    ),
  },
  'ingress-path': { minutes: 2 },
  path: {
    minutes: 4,
    skip: bi(
      'Модель можно пропустить: путь пакета до прокси уже знаком по урокам о сервисах.',
      'The model can be skipped: the packet’s path to the proxy is already familiar from the lessons on Services.',
    ),
  },
  'quiz-refs': {
    minutes: 3,
    answer: bi(
      'Шлюз ответит ошибкой 500: маршрут найден, а сервиса, куда он ведёт, нет.',
      'The gateway answers with error 500: the route was found, but the Service it leads to does not exist.',
    ),
  },
  summary: { minutes: 1 },
};
