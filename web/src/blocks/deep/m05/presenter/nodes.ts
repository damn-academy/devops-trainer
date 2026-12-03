// Presenter layer of lesson deep.node-routes.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NODES_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 4, note: bi('Аналогия с почтой между домами и вторым конвертом.', 'The analogy of the post between buildings and the second envelope.') },
  'fig-lab': {
    minutes: 1,
    note: bi('Покажите на рисунке, что подсети подов двух узлов разные.', 'Show on the figure that the pod subnets of the two nodes differ.'),
  },
  lab: {
    minutes: 2,
    note: bi('Объясните, что узлы на машине урока — это пространства имён.', 'Explain that the nodes on the lesson machine are network namespaces.'),
  },
  'try-lost': {
    minutes: 3,
    answer: bi(
      'Ping заканчивается сообщением `Destination Net Unreachable` от моста `10.244.1.1`, то есть от самого узла `node1`: у узла нет маршрута к `10.244.2.0/24`.',
      'The ping ends with `Destination Net Unreachable` from the bridge `10.244.1.1`, that is from the node `node1` itself: the node has no route to `10.244.2.0/24`.',
    ),
  },
  routes: { minutes: 2 },
  'try-routes': {
    minutes: 7,
    answer: bi(
      'На проводе едут пакеты с адресами подов `10.244.1.2 > 10.244.2.2`. Ответ приходит с TTL 62, потому что пакет прошёл через два узла.',
      'The wire carries packets with the pod addresses `10.244.1.2 > 10.244.2.2`. The reply comes with TTL 62 because the packet passed two nodes.',
    ),
  },
  'quiz-subnets': {
    minutes: 2,
    answer: bi(
      'Пакеты перестанут доходить: маршрутизатор облака не знает подсетей подов.',
      'The packets stop arriving: the cloud’s router does not know the pod subnets.',
    ),
    skip: bi('Вопрос можно пропустить, если не хватает времени.', 'The question can be skipped when short of time.'),
  },
  vxlan: { minutes: 3 },
  'try-vxlan': {
    minutes: 9,
    note: bi(
      'Самый длинный шаг: восемь команд, их лучше набирать вместе с группой по подсказке.',
      'The longest step: eight commands, best typed together with the group from the hint.',
    ),
    answer: bi(
      'Снаружи стоят адреса узлов и порт 4789 с пометкой `vni 42`, а внутри лежит прежний пакет с адресами подов.',
      'Outside are the nodes’ addresses and port 4789 marked `vni 42`, and inside is the old packet with the pod addresses.',
    ),
  },
  'look-intro': { minutes: 2 },
  look: {
    minutes: 3,
    note: bi(
      'Сравните на модели два способа и включите переключатель «узлы в разных подсетях».',
      'Compare the two ways on the model and turn on the switch for nodes in different subnets.',
    ),
    skip: bi('Если времени мало, покажите модель только в режиме VXLAN.', 'When short of time, show the model in VXLAN mode only.'),
  },
  mtu: { minutes: 3 },
  'try-mtu': {
    minutes: 4,
    note: bi(
      'Зал спросит, почему соединения висят, если узел сам вернул «нужно дробление». Ответ: на машине урока узкое место на своём узле, а в жизни это сообщение режут межсетевые экраны и группы безопасности облака, и узкое место бывает дальше по пути.',
      'The room will ask why connections hang if the node itself sent back “fragmentation needed”. The answer: on the lesson machine the bottleneck is on the pod’s own node, while in real networks firewalls and cloud security groups drop that message, and the bottleneck may be further along the path.',
    ),
    answer: bi(
      'Узел отвечает `Frag needed and DF set (mtu = 1450)`. Туннель забирает 50 байт, поэтому его MTU равен 1450, и ping размером 1422 байта вместе с 28 байтами заголовков ICMP и IP даёт пакет ровно в 1450 байт. Эти 50 байт — внешние заголовки IP (20), UDP (8) и VXLAN (8) и заголовок Ethernet пода (14).',
      'The node replies `Frag needed and DF set (mtu = 1450)`. The tunnel takes 50 bytes, so its MTU is 1450, and a 1422-byte ping with 28 bytes of ICMP and IP headers makes a packet of exactly 1450 bytes. The 50 bytes are the outer IP (20), UDP (8) and VXLAN (8) headers and the pod’s Ethernet header (14).',
    ),
  },
  'quiz-mtu': {
    minutes: 2,
    answer: bi(
      'Начать со сравнения MTU пода и туннеля: под, вероятно, шлёт пакеты по 1500 байт, а в туннель помещается 1450.',
      'Start by comparing the pod’s MTU with the tunnel’s: the pod likely sends 1500-byte packets, and the tunnel fits 1450.',
    ),
  },
  summary: { minutes: 2 },
};
