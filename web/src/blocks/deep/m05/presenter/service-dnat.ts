// Presenter layer of lesson deep.service-dnat.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SERVICE_DNAT_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 1,
    note: bi('Аналогия со справочной службой: номер, оператор и память оператора.', 'The analogy of a directory service: the number, the operator and the operator’s memory.'),
  },
  idea: { minutes: 3 },
  'fig-call': { minutes: 1 },
  'try-direct': { minutes: 3 },
  chains: { minutes: 2 },
  'try-one': {
    minutes: 6,
    note: bi(
      'Обратите внимание группы, что адрес `10.96.0.10` не назначен ни одному интерфейсу, а запрос на него всё равно получает ответ.',
      'Draw the group’s attention to the fact that the address `10.96.0.10` is assigned to no interface, and a request to it still gets a reply.',
    ),
  },
  balance: { minutes: 2 },
  'try-balance': {
    minutes: 7,
    answer: bi(
      'У каждой записи conntrack две половины. Первая говорит, как соединение выглядело для клиента (`dst=10.96.0.10 dport=80`), вторая — от кого ждать ответ (`src=10.244.1.2 sport=8080` или тот же адрес с `.3`).',
      'Every conntrack entry has two halves. The first says how the connection looked to the client (`dst=10.96.0.10 dport=80`), the second whom to expect the reply from (`src=10.244.1.2 sport=8080`, or the same address with `.3`).',
    ),
  },
  'quiz-prob': {
    minutes: 2,
    answer: bi(
      'Верен ответ 1/2: после первого правила остаются два пода, и второе правило делит остаток пополам.',
      'The answer is 1/2: after the first rule two pods remain, and the second rule splits the rest in half.',
    ),
    skip: bi('Вопрос можно пропустить, если не хватает времени.', 'The question can be skipped when short of time.'),
  },
  bridge: { minutes: 2 },
  'try-pod': {
    minutes: 5,
    note: bi(
      'Ловушка с мостом: дайте группе увидеть зависший запрос и спросите, почему он зависает без сообщения об ошибке, прежде чем включать `br_netfilter`.',
      'The bridge trap: let the group see the hanging request and ask why it hangs without an error message before turning on `br_netfilter`.',
    ),
    answer: bi(
      'Ответ пода идёт через мост мимо conntrack и приходит клиенту с адресом пода вместо адреса сервиса, поэтому клиент его отбрасывает. Модуль `br_netfilter` пропускает кадры моста через iptables, и обратная замена адреса срабатывает.',
      'The pod’s reply goes through the bridge past conntrack and reaches the client with the pod’s address instead of the Service’s, so the client drops it. The module `br_netfilter` passes the bridge’s frames through iptables, and the reverse address rewrite takes place.',
    ),
  },
  nodeport: { minutes: 2 },
  'try-nodeport': {
    minutes: 3,
    skip: bi('Если времени мало, покажите этот шаг на своём экране.', 'When short of time, show this step on your own screen.'),
  },
  'quiz-ping': {
    minutes: 2,
    answer: bi(
      'Адреса сервиса нет ни на одном интерфейсе, а правила DNAT ловят только TCP или UDP на портах сервиса, поэтому ping никто не обрабатывает.',
      'No interface has the Service’s address, and the DNAT rules catch only TCP or UDP on the Service’s ports, so nobody handles the ping.',
    ),
  },
  'd-kube-proxy-intro': { minutes: 1 },
  'd-kube-proxy': {
    minutes: 2,
    note: bi('Схему достаточно показать: к ней возвращаются в конце следующего урока.', 'Showing the diagram is enough: the next lesson comes back to it at its end.'),
  },
  summary: { minutes: 1 },
};
