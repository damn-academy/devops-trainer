// Presenter layer of lesson deep.net (session 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NET_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 3,
    note: bi(
      'Все задания урока идут на одной машине, и каждое опирается на предыдущее: если ученик перезагрузил машину, сеть придётся собрать заново с первого задания.',
      'All tasks of the lesson run on one machine, and each builds on the previous one: if a learner restarts the machine, the network has to be built again from the first task.',
    ),
  },
  'try-empty': {
    minutes: 7,
    note: bi('Сюда входит загрузка машины урока.', 'This includes booting the lesson machine.'),
    answer: bi(
      'В новом пространстве имён `red` есть только интерфейс `lo`, и он выключен (`DOWN`).',
      'The new namespace `red` has only the `lo` interface, and it is down (`DOWN`).',
    ),
  },
  veth: {
    minutes: 3,
    note: bi(
      'Образ кабеля стоит произнести вслух: один конец внутри контейнера, другой на хосте. Дальше весь урок держится на нём.',
      'Say the cable image aloud: one end inside the container, the other on the host. The rest of the lesson rests on it.',
    ),
  },
  bridge: {
    minutes: 3,
    note: bi(
      'Спросите, зачем мосту IP-адрес, если мост пересылает кадры и без него. Ответ прозвучит в вопросе после заданий, поэтому здесь его не давайте.',
      'Ask why the bridge needs an IP address when it forwards frames without one. The answer comes in the question after the tasks, so do not give it here.',
    ),
  },
  'd-netns-intro': { minutes: 1 },
  'd-netns': {
    minutes: 3,
    note: bi(
      'Покажите на схеме только левую половину с пространствами имён, кабелями и мостом. Правую колонку с пересылкой и NAT оставьте до порции о маршруте, к ней можно вернуться после заданий.',
      'Show only the left half of the diagram, with the namespaces, the cables and the bridge. Keep the right column with forwarding and NAT for the portion on routing; you can come back to it after the tasks.',
    ),
  },
  'try-wire': {
    minutes: 10,
    note: bi(
      'Самое долгое задание урока. Ученики чаще всего забывают включить второй конец кабеля на хосте (`ip link set veth-red-br up`) или маршрут по умолчанию внутри `red`; проверка называет оба случая.',
      'The longest task of the lesson. Learners most often forget to bring up the second end of the cable on the host (`ip link set veth-red-br up`) or the default route inside `red`; the check names both cases.',
    ),
    answer: bi(
      '`ip netns exec red ping -c 2 10.200.0.1` получает два ответа от моста.',
      '`ip netns exec red ping -c 2 10.200.0.1` gets two replies from the bridge.',
    ),
  },
  'try-blue': {
    minutes: 5,
    answer: bi(
      'После кабеля и адреса `10.200.0.3/24` в `blue` команда `ip netns exec red ping 10.200.0.3` получает ответы: два пространства имён связаны через мост.',
      'With the cable and the address `10.200.0.3/24` in `blue`, `ip netns exec red ping 10.200.0.3` gets replies: the two namespaces are connected through the bridge.',
    ),
  },
  'quiz-bridge': {
    minutes: 2,
    answer: bi(
      'С адресом хост становится участником сети контейнеров, и контейнеры указывают этот адрес как шлюз по умолчанию; кадры между портами мост пересылает и без адреса.',
      'With an address the host becomes a member of the containers’ network, and the containers name this address as their default gateway; the bridge forwards frames between its ports without an address too.',
    ),
  },
  route: {
    minutes: 5,
    note: bi(
      'Здесь три условия выхода наружу: пересылка, цепочка FORWARD и NAT. Напишите их на доске, задание и лабораторная проверяют все три.',
      'There are three conditions for getting out here: forwarding, the FORWARD chain and NAT. Write them on the board: the task and the lab check all three.',
    ),
  },
  'try-nat': {
    minutes: 6,
    answer: bi(
      'Нужны две вещи: `sysctl -w net.ipv4.ip_forward=1` и правило `iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE`. После этого `curl` из `red` получает страницу, и внешний сервер видит адрес хоста, а не `10.200.0.2`.',
      'Two things are needed: `sysctl -w net.ipv4.ip_forward=1` and the rule `iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE`. After that, `curl` from `red` gets the page, and the outside server sees the host’s address, not `10.200.0.2`.',
    ),
  },
  path: {
    minutes: 3,
    skip: bi(
      'Модель с конвертом ниже показывает тот же путь, поэтому эту порцию можно не читать, а сразу перейти к таблице инструментов.',
      'The envelope model below shows the same path, so you can skip reading this portion and go straight to the table of tools.',
    ),
  },
  tools: {
    minutes: 1,
    note: bi(
      'Таблицу удобно оставить на экране на время лабораторной о четырёх поломках: она даёт порядок проверки.',
      'The table is worth leaving on screen during the lab with the four breaks: it gives the order of checking.',
    ),
  },
  'fig-tools': { minutes: 3 },
  cni: {
    minutes: 3,
    skip: bi(
      'Скажите одной фразой, что в Kubernetes то же самое делает сетевой модуль CNI с мостом `cni0`.',
      'Say in one sentence that in Kubernetes a CNI network plugin does the same with the bridge `cni0`.',
    ),
  },
  'about-netfilter': { minutes: 4 },
  'd-netfilter-intro': { minutes: 1 },
  'd-netfilter': { minutes: 3 },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 6,
    note: bi(
      'Прежде чем включить поломку, спросите зал, на каком шаге остановится пакет и каким инструментом это увидеть, а потом нажмите «Проиграть» и сверьте ответ со схемой.',
      'Before turning on a fault, ask the room at which step the packet will stop and which tool would show it, then press “Play” and compare the answer with the diagram.',
    ),
  },
  'try-conntrack': {
    minutes: 4,
    answer: bi(
      'В выводе `conntrack -L` есть запись ICMP с `src=10.200.0.2` в исходном направлении и адресом хоста в обратном: так ядро помнит подмену и возвращает ответ в `red`.',
      'The output of `conntrack -L` has an ICMP entry with `src=10.200.0.2` in the original direction and the host’s address in the reply direction: this is how the kernel remembers the rewrite and sends the reply back into `red`.',
    ),
    skip: bi('Задание только для уровня «Опытный»; остальным оно не показывается.', 'The task is for the Experienced level only; others do not see it.'),
  },
  'try-netem': {
    minutes: 5,
    answer: bi(
      'Среднее время ответа становится около 100 мс вместо долей миллисекунды.',
      'The average reply time becomes about 100 ms instead of a fraction of a millisecond.',
    ),
  },
  'quiz-path': {
    minutes: 3,
    answer: bi(
      'Порядок: eth0 в `red`, второй конец пары veth на хосте, мост `br-lab`, маршрутизация и цепочка FORWARD, подмена адреса в POSTROUTING, внешний интерфейс хоста. Во втором вопросе не хватает правила MASQUERADE: пакеты уходят с частным адресом, и ответы на него не возвращаются.',
      'The order: eth0 in `red`, the second end of the veth pair on the host, the bridge `br-lab`, routing and the FORWARD chain, the address rewrite in POSTROUTING, the host’s outside interface. In the second question the MASQUERADE rule is missing: the packets leave with a private address, and replies to it do not come back.',
    ),
  },
  summary: { minutes: 2 },
};
