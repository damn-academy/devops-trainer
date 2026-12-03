// Presenter layer of lesson deep.service-dnat.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const SERVICE_DNAT_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 4,
    note: bi('Аналогия со справочной службой: номер, оператор и память оператора.', 'The analogy of a directory service: the number, the operator and the operator’s memory.'),
  },
  'fig-call': { minutes: 1 },
  'try-direct': {
    minutes: 3,
    answer: bi('Под `10.244.1.2` отвечает «hello from web-1», под `10.244.1.3` — «hello from web-2».', 'Pod `10.244.1.2` answers “hello from web-1”, pod `10.244.1.3` “hello from web-2”.'),
  },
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
    answer: bi('`curl -s http://10.0.0.11:30080` из пода `client` получает ответ одного из веб-подов: правило с `addrtype --dst-type LOCAL` узнало адрес узла и отправило пакет в `LAB-SVC-WEB`.', '`curl -s http://10.0.0.11:30080` from pod `client` gets an answer from one of the web pods: the rule with `addrtype --dst-type LOCAL` recognised the node’s address and sent the packet into `LAB-SVC-WEB`.'),
    skip: bi('Если времени мало, покажите этот шаг на своём экране.', 'When short of time, show this step on your own screen.'),
  },
  'quiz-ping': {
    minutes: 2,
    answer: bi(
      'Адреса сервиса нет ни на одном интерфейсе, а правила DNAT ловят только TCP или UDP на портах сервиса, поэтому ping никто не обрабатывает. Так в режиме iptables; в режиме IPVS адрес висит на интерфейсе `kube-ipvs0`, и узел отвечает на ping.',
      'No interface has the Service’s address, and the DNAT rules catch only TCP or UDP on the Service’s ports, so nobody handles the ping. That holds in iptables mode; in IPVS mode the address sits on the interface `kube-ipvs0`, and the node answers the ping.',
    ),
  },
  summary: { minutes: 2 },
};
