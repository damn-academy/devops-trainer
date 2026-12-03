// Presenter layer of lesson deep.netpol.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NETPOL_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1, note: bi('Двери со считывателями карт.', 'Doors with card readers.') },
  idea: { minutes: 3 },
  'try-netpol': {
    minutes: 11,
    note: bi(
      'В задании о разрешении для `shop` чаще всего выбирают клиента по метке `role: frontend`. Такая метка есть у клиентов во всех трёх пространствах имён, и проверка сообщит, что прошёл клиент не из `shop`.',
      'In the task on allowing `shop`, learners most often pick the client by the label `role: frontend`. Clients in all three namespaces carry this label, and the check reports that a client from outside `shop` got through.',
    ),
  },
  who: { minutes: 2 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi(
      'Покажите разницу между одним правилом с двумя условиями и двумя отдельными правилами, затем переключите плагин на flannel.',
      'Show the difference between one rule with two conditions and two separate rules, then switch the plugin to flannel.',
    ),
    skip: bi(
      'Если времени мало, покажите только варианты «никакой политики» и «запретить всё».',
      'When short of time, show only the variants with no policy and with everything denied.',
    ),
  },
  quiz: {
    minutes: 2,
    answer: bi(
      'Политики исполняет плагин сети, а flannel их не поддерживает: объект лежит в API, но правил по нему никто не пишет.',
      'The network plugin enforces policies, and flannel does not support them: the object sits in the API, but nobody writes rules from it.',
    ),
  },
  summary: { minutes: 1 },
};
