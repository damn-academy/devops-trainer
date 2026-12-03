// Presenter layer of lesson deep.netpol.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NETPOL_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 3, note: bi('Двери со считывателями карт.', 'Doors with card readers.') },
  'try-netpol': {
    minutes: 11,
    note: bi(
      'Первый манифест напишите на своём экране командой `cat > deny.yaml <<EOF`, чтобы группа увидела, как в симуляторе создают файл. В задании о разрешении для `shop` чаще всего выбирают клиента по метке `role: frontend`. Такая метка есть у клиентов во всех трёх пространствах имён, и проверка сообщит, что прошёл клиент не из `shop`.',
      'Write the first manifest on your own screen with `cat > deny.yaml <<EOF`, so that the group sees how a file is created in the simulator. In the task on allowing `shop`, learners most often pick the client by the label `role: frontend`. Clients in all three namespaces carry this label, and the check reports that a client from outside `shop` got through.',
    ),
  },
  rules: {
    minutes: 4,
    note: bi('Покажите на доске два варианта `from`: один элемент с двумя селекторами и два элемента, каждый со своим дефисом.', 'Show the two variants of `from` on the board: one element with two selectors and two elements, each with its own dash.'),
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
