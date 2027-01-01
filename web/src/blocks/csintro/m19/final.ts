// The final lesson of module 19 (csintro.m19.final): a quiz of five items on
// the whole module, among them putting packets in order in Python, whose
// output the learner predicts, and the placement tasks, whose key task is
// next_hop in Python.

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { NEXT_HOP } from './tasks';

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m19.qf-sort', bi('Пакеты пришли вразнобой, и программа собирает их по номерам. Что она напечатает?', 'The packets arrived out of order, and the program puts them together by number. What will it print?'),
    'packets = [(3, "rain"), (1, "wind "), (2, "3 m/s, ")]\npackets.sort()\nprint("".join(text for n, text in packets))\n',
    { options: options(
      ['wind 3 m/s, rain', bi('`sort` упорядочивает пары по первому элементу, номеру пакета, и куски склеиваются в исходном порядке.', '`sort` orders the pairs by their first element, the packet number, and the pieces are joined in the original order.')],
      ['rainwind 3 m/s, ', bi('Так вышло бы без `sort`, в порядке прихода.', 'This would come out without `sort`, in the order of arrival.')],
      ['3 m/s, rainwind ', bi('Пары сортируются по номеру, а не по тексту.', 'The pairs are sorted by number, not by text.')],
    ), concepts: ['csintro.packet'] }),
  mcq('csintro.m19.qf-diag', bi('Со станции не открывается сайт. `ping 192.0.2.1` получает ответы, а `traceroute -n 203.0.113.10` после первого шага печатает только звёздочки. Где неисправность?', 'A site does not open from the station. `ping 192.0.2.1` gets replies, while `traceroute -n 203.0.113.10` prints only stars after the first hop. Where is the fault?'),
    options(
      [bi('В сети за первым маршрутизатором: пакеты или ответы не проходят дальше него', 'In the network beyond the first router: packets or replies do not get past it'), bi('Станция и её шлюз работают, а путь дальше обрывается; DNS и HTTP здесь ни при чём, ведь traceroute идёт по адресу.', 'The station and its gateway work, while the path beyond breaks off; DNS and HTTP have nothing to do with it, since traceroute goes by the address.')],
      [bi('В DNS: имя сайта не находится', 'In DNS: the site’s name is not found'), bi('traceroute запущена с адресом, а не с именем, и DNS в ней не участвует.', 'traceroute was run with an address, not a name, and DNS takes no part in it.')],
      [bi('В программе веб-сервера', 'In the web server program'), bi('Если бы сеть работала, traceroute дошла бы до сервера, даже когда веб-сервер остановлен.', 'If the network worked, traceroute would reach the server even with the web server stopped.')],
    ), { concepts: ['csintro.routing'] }),
  mcq('csintro.m19.qf-tcp', bi('Почему программа на сервере получает сводку целиком и по порядку, хотя пакеты по сети теряются и приходят вразнобой?', 'Why does the server program get the report whole and in order, although packets get lost on the network and arrive out of order?'),
    options(
      [bi('TCP в ядре нумерует сегменты, подтверждает полученное, повторяет потерянное и отдаёт байты программе по порядку', 'TCP in the kernel numbers the segments, acknowledges what arrived, repeats what was lost and hands the bytes to the program in order'), bi('Это и есть надёжная доставка поверх IP, который ничего не обещает.', 'This is reliable delivery on top of IP, which promises nothing.')],
      [bi('Маршрутизаторы следят, чтобы пакеты не терялись', 'Routers make sure packets are not lost'), bi('Маршрутизаторы только передают пакеты дальше и могут их выбросить.', 'Routers only pass packets on and may drop them.')],
      [bi('IP-адрес гарантирует доставку', 'The IP address guarantees delivery'), bi('Адрес говорит, куда доставить, но не обещает, что пакет дойдёт.', 'The address says where to deliver, but does not promise that the packet arrives.')],
    ), { concepts: ['csintro.tcp-reliability', 'csintro.protocol-layers'] }),
  mcq('csintro.m19.qf-http', bi('Какая из ошибок говорит, что сеть и веб-сервер работают, а ошибка в адресе страницы?', 'Which of the errors says that the network and the web server work while the mistake is in the page’s address?'),
    options(
      ['HTTP/1.1 404 Not Found', bi('Код 404 прислал сам веб-сервер, значит, до него всё дошло.', 'The web server itself sent code 404, so everything reached it.')],
      ['curl: (6) Could not resolve host', bi('Здесь не нашёлся адрес по имени, и до сервера дело не дошло.', 'Here no address was found for the name, and the server was never reached.')],
      ["curl: (7) Couldn't connect to server", bi('Здесь не установилось соединение: на порту никто не ждёт или сервер недоступен.', 'Here no connection was set up: no one waits on the port or the server is unreachable.')],
    ), { concepts: ['csintro.http', 'csintro.dns'] }),
  {
    id: 'csintro.m19.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте вопрос с протоколом, который на него отвечает.', 'Match each question with the protocol that answers it.'),
    pairs: [
      { id: 'dns', left: bi('Какой адрес у имени weather.example?', 'Which address does the name weather.example have?'), right: bi('DNS', 'DNS') },
      { id: 'ip', left: bi('Куда доставить этот пакет?', 'Where should this packet be delivered?'), right: bi('IP', 'IP') },
      { id: 'tcp', left: bi('Все ли части дошли и в каком порядке их сложить?', 'Have all the parts arrived and in what order should they be put together?'), right: bi('TCP', 'TCP') },
      { id: 'http', left: bi('Какую страницу хочет клиент и есть ли она?', 'Which page does the client want and does it exist?'), right: bi('HTTP', 'HTTP') },
    ],
    concepts: ['csintro.protocol-layers', 'csintro.dns', 'csintro.http', 'csintro.tcp-reliability'],
  } as QuizItem,
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[1], id: 'csintro.m19.pl-diag-q' },
  { ...FINAL_QUIZ[2], id: 'csintro.m19.pl-tcp-q' },
  { ...FINAL_QUIZ[3], id: 'csintro.m19.pl-http-q' },
];

export const M19_PLACEMENT: PlacementTask[] = [
  placeCode({ ...NEXT_HOP, id: 'csintro-m19-pl-hop' }, { id: 'csintro.m19.pl-hop', level: 'intermediate', key: true, concepts: ['csintro.routing'] }),
  { id: 'csintro.m19.pl-diag', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.routing'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m19.pl-tcp', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.tcp-reliability'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m19.pl-http', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.http'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m19.final',
  block: 'csintro',
  title: bi('Итог модуля 19', 'Module 19 summary'),
  summary: bi('Квиз по всему модулю: собрать пакеты по номерам, найти, где обрывается путь, объяснить надёжную доставку, отличить ошибки DNS, соединения и HTTP и сопоставить вопросы с протоколами, которые на них отвечают.', 'A quiz on the whole module: put packets together by number, find where the path breaks off, explain reliable delivery, tell DNS, connection and HTTP errors apart and match questions with the protocols that answer them.'),
  introduces: [],
  uses: ['csintro.network', 'csintro.packet', 'csintro.protocol', 'csintro.ip-address', 'csintro.routing', 'csintro.tcp-reliability', 'csintro.protocol-layers', 'csintro.client-server', 'csintro.http', 'csintro.dns'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.rfc791, R.rfc9293, R.rfc9110, R.rfc1034], en: [R.rfc791, R.rfc9293, R.rfc9110, R.rfc1034] },
  sections: [
    text('recap',
      'Данные идут по сети пакетами с IP-адресами, и каждый маршрутизатор по своей таблице решает только, кому передать пакет дальше. Протокол IP ничего не обещает, поэтому поверх него TCP нумерует сегменты, подтверждает и повторяет их. Над TCP работает HTTP, на котором клиент просит у сервера страницу, а адрес сервера по имени клиент узнаёт у DNS.',
      'Data travels over a network in packets with IP addresses, and each router decides from its table only whom to pass a packet to next. The IP protocol promises nothing, so TCP on top of it numbers, acknowledges and repeats segments. Above TCP runs HTTP, in which a client asks a server for a page, and the client learns the server’s address by name from DNS.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
