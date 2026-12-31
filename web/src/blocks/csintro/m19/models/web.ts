// csintro.web — «Открыть адрес» (plan, module 19, lesson 19.4). What
// happens when the station runs `curl http://weather.example/today`: the
// client asks the DNS server for the name's address, connects to the web
// server on port 80 over TCP, sends an HTTP request and gets the answer.
// Three machines of the lesson's terminal (net.ts): the station, the name
// server ns and the web server. The knobs choose the name (a typo gives no
// address) and the path (a missing page gives 404); the break stops the web
// server, and the connection is refused. Every message and every error is
// the one the lesson's terminal prints (tests/csintro-m19-net.test.ts).

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, envelope, line, mover, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { NET } from '../net';

type Who = 'station' | 'ns' | 'server';

export interface WebState {
  /** Where the envelope is and what it says. */
  at: Who;
  note: string[];
  bad: boolean;
  /** What curl has printed so far. */
  out: string;
  step: number;
}

export const NOT_RESOLVED = 'curl: (6) Could not resolve host: wether.example';
export const REFUSED = "curl: (7) Failed to connect to weather.example port 80 after 58 ms: Couldn't connect to server";

export function webFrames(p: Params, broken: Set<string>): Frame<WebState>[] {
  const name = String(p.name ?? NET.name);
  const path = String(p.path ?? '/today');
  const down = broken.has('down');
  const F: Frame<WebState>[] = [];
  const push = (at: Who, note: string[], caption: Bi, o: { bad?: boolean; out?: string; focus?: string } = {}) =>
    F.push({ id: `s${F.length}`, focus: o.focus ?? at, caption, state: { at, note, bad: !!o.bad, out: o.out ?? '', step: F.length } });
  push('station', [`A ${name}?`], fmt(bi('Вы запустили `curl http://{n}{p}`. Чтобы отправить запрос, нужен адрес сервера, а в команде только имя, поэтому curl сначала спрашивает DNS-сервер {ns}, какой адрес у имени {n}.', 'You ran `curl http://{n}{p}`. To send a request, the server’s address is needed, while the command has only a name, so curl first asks the DNS server {ns} which address the name {n} has.'), { n: name, p: path, ns: NET.ns }));
  if (name !== NET.name) {
    push('ns', ['REFUSED'], fmt(bi('DNS-сервер {ns} отвечает только за имена в зоне {z}, а имени {n} в ней нет, и он отказывает. Адреса нет, отправлять запрос некуда.', 'The DNS server {ns} answers only for names in the zone {z}, and the name {n} is not in it, so it refuses. There is no address, and there is nowhere to send the request.'), { ns: NET.ns, z: NET.name, n: name }), { bad: true });
    push('station', ['—'], bi('curl сообщает, что не смог узнать адрес имени, и завершается. Запрос к веб-серверу так и не ушёл.', 'curl reports that it could not find the name’s address and ends. The request to the web server never left.'), { bad: true, out: NOT_RESOLVED });
    return F;
  }
  push('ns', [`${NET.name} A ${NET.server}`], fmt(bi('DNS-сервер отвечает: у имени {n} адрес {a}. Теперь станция знает, куда отправлять пакеты.', 'The DNS server answers: the name {n} has the address {a}. Now the station knows where to send packets.'), { n: NET.name, a: NET.server }), { focus: 'ns' });
  push('server', [`TCP ${NET.station} → ${NET.server}:80`], fmt(bi('curl открывает TCP-соединение с адресом {a} на порт 80: по этому номеру сервер отличает веб-сервер от других программ, которые ждут соединений.', 'curl opens a TCP connection to the address {a} on port 80: by this number the server tells the web server from other programs waiting for connections.'), { a: NET.server }), { bad: down });
  if (down) {
    push('station', ['—'], bi('Веб-сервер остановлен, и на порту 80 никто не ждёт соединений. Ядро сервера отказывает в соединении, и curl сообщает, что не смог подключиться.', 'The web server is stopped, and no one waits for connections on port 80. The server’s kernel refuses the connection, and curl reports that it could not connect.'), { bad: true, out: REFUSED });
    return F;
  }
  push('server', [`GET ${path} HTTP/1.1`, `Host: ${NET.name}`], fmt(bi('Соединение установлено, и curl отправляет по нему HTTP-запрос: метод GET, путь {p} и имя сайта в заголовке Host. Это обычный текст, который сервер читает построчно.', 'The connection is set up, and curl sends an HTTP request over it: the method GET, the path {p} and the site name in the Host header. This is plain text that the server reads line by line.'), { p: path }));
  const found = path === '/today' || path === '/';
  push('station', found ? ['HTTP/1.1 200 OK', 'station 7: +4.5 C, …'] : ['HTTP/1.1 404 Not Found', 'not found'],
    found ? bi('Веб-сервер нашёл страницу и отвечает кодом 200, «всё в порядке», а за заголовками отправляет саму сводку погоды.', 'The web server found the page and answers with code 200, “all is well”, and after the headers sends the weather report itself.')
      : fmt(bi('Страницы {p} на сервере нет, и он отвечает кодом 404 «не найдено». Связь и сервер в порядке: ошибка в адресе страницы.', 'There is no page {p} on the server, and it answers with code 404, “not found”. The connection and the server are fine: the mistake is in the page’s address.'), { p: path }),
    { bad: !found, out: found ? NET.body.trim() : 'not found', focus: 'server' });
  return F;
}

export const webScene: Scene<WebState> = {
  id: 'csintro.open-url',
  title: bi('Открыть адрес', 'Opening an address'),
  summary: bi('Станция запрашивает сводку погоды по адресу http://weather.example/today. Посмотрите, как клиент узнаёт адрес сервера по имени, подключается к нему и получает ответ, и что происходит, если имя написано с ошибкой, страницы нет или сервер остановлен.', 'The station requests the weather report at http://weather.example/today. See how the client finds the server’s address by name, connects to it and gets the answer, and what happens if the name has a typo, the page is missing or the server is stopped.'),
  legend: [
    { cls: 'sw-env', text: bi('сообщение, которое идёт сейчас', 'the message going now') },
    { cls: 'sw-err', text: bi('отказ или ошибка', 'a refusal or an error') },
  ],
  knobs: [
    { id: 'name', label: bi('Имя сайта в адресе', 'The site name in the address'), kind: 'choice', default: NET.name, options: [{ id: NET.name, label: bi(NET.name, NET.name) }, { id: 'wether.example', label: bi('wether.example (с опечаткой)', 'wether.example (with a typo)') }] },
    { id: 'path', label: bi('Путь к странице', 'The path to the page'), kind: 'choice', default: '/today', options: [{ id: '/today', label: bi('/today', '/today') }, { id: '/missing', label: bi('/missing (такой страницы нет)', '/missing (no such page)') }] },
  ],
  breaks: [{ id: 'down', label: bi('Остановить веб-сервер', 'Stop the web server'), when: (p) => (p.name ?? NET.name) === NET.name }],
  breaksAfter: 'done',
  breaksLocked: bi('Остановить сервер можно после того, как сводка придёт.', 'The server can be stopped once the report has arrived.'),
  asks: [{
    id: 'typo',
    prompt: bi('В имени опечатка: wether.example. На каком шаге всё остановится?', 'The name has a typo: wether.example. At which step will everything stop?'),
    options: [
      { id: 'dns', text: bi('На вопросе к DNS: адреса у такого имени нет', 'At the question to DNS: such a name has no address') },
      { id: 'http', text: bi('Веб-сервер ответит 404', 'The web server will answer 404') },
      { id: 'tcp', text: bi('Соединение не установится', 'The connection will not be set up') },
    ],
    trigger: (c) => c.kind === 'param' && c.id === 'name' && c.value === 'wether.example',
    resolve: () => 'dns',
    why: bi('Без адреса нельзя отправить ни одного пакета веб-серверу, поэтому до соединения и запроса дело не доходит: curl сообщает «Could not resolve host».', 'Without an address not a single packet can be sent to the web server, so the connection and the request never happen: curl reports “Could not resolve host”.'),
  }],
  cards: {
    station: { title: bi('Станция и curl', 'The station and curl'), what: bi('Клиент: программа, которая начинает разговор и просит у сервера страницу.', 'The client: the program that starts the conversation and asks the server for a page.'), who: bi('Браузер делает то же самое, только показывает ответ красиво.', 'A browser does the same, only it shows the answer nicely.'), whoLabel: bi('Кто ещё так делает', 'Who else does this') },
    ns: { title: bi('DNS-сервер ns', 'The DNS server ns'), what: bi('Хранит таблицу «имя → адрес» для зоны weather.example и отвечает на вопросы о ней.', 'It keeps the table “name → address” for the zone weather.example and answers questions about it.'), who: bi('Спросить его можно командой `dig weather.example`.', 'You can ask it with the command `dig weather.example`.'), whoLabel: bi('Как спросить', 'How to ask') },
    server: { title: bi('Веб-сервер', 'The web server'), what: bi('Сервер: программа nginx, которая ждёт соединений на порту 80 и отвечает на HTTP-запросы.', 'The server: the program nginx, which waits for connections on port 80 and answers HTTP requests.'), who: bi('Его адрес 203.0.113.10.', 'Its address is 203.0.113.10.'), whoLabel: bi('Где он', 'Where it is') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 480 } : { w: 860, h: 320 }),
  run: (p, broken) => webFrames(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 860;
    const pos: Record<Who, [number, number]> = v.narrow
      ? { station: [14, 14], ns: [14, 200], server: [216, 200] }
      : { station: [14, 100], ns: [330, 14], server: [646, 100] };
    const bw = v.narrow ? 150 : 200, bh = 70;
    const TITLE: Record<Who, [Bi, string]> = { station: [bi('Станция, curl', 'Station, curl'), NET.station], ns: [bi('DNS-сервер ns', 'DNS server ns'), NET.ns], server: [bi('Веб-сервер', 'Web server'), `${NET.server}:80`] };
    const c = (w: Who): [number, number] => [pos[w][0] + bw / 2, pos[w][1] + bh / 2];
    g.append(line(c('station'), c('ns'), 'wire-thin'), line(c('station'), c('server'), 'wire-thin'));
    (Object.keys(pos) as Who[]).forEach((w) => {
      const [x, y] = pos[w];
      const cls = s.at === w ? (s.bad ? 'box-err' : 'box-warn') : 'box';
      g.append(el(w, webScene, '', rect(x, y, bw, bh, cls, 6), text(x + 10, y + 26, t(TITLE[w][0]), 'dx-big'), text(x + 10, y + 50, TITLE[w][1], 'dx-small dx-mono')));
    });
    const [ex, ey] = c(s.at);
    const ew = v.narrow ? 220 : 260;
    g.append(mover(undefined, [Math.min(Math.max(ex, ew / 2 + 4), W - ew / 2 - 4), ey + (v.narrow ? 70 : 76)], v, envelope(s.note, s.bad ? 'sw-err' : '', ew)));
    const ty = v.narrow ? 380 : 260;
    g.append(rect(14, ty, W - 28, 44, 'box', 4), text(24, ty + 18, '$ curl http://' + String(v.p.name ?? NET.name) + String(v.p.path ?? '/today'), 'dx-small dx-mono', v.narrow ? 46 : 110), text(24, ty + 36, s.out, 'dx-small dx-mono', v.narrow ? 46 : 110));
  },
  delta: (_a, _b, c) =>
    c.kind === 'param' ? bi('curl запущен заново с новым адресом.', 'curl was run again with the new address.')
    : c.kind === 'break' ? (c.on ? bi('Веб-сервер остановлен, и curl запущен заново.', 'The web server is stopped, and curl was run again.') : bi('Веб-сервер снова работает.', 'The web server runs again.'))
    : null,
  done: bi('Напишите имя с опечаткой, потом запросите страницу /missing, а потом остановите сервер. Сравните, на каком шаге останавливается каждая попытка и что печатает curl.', 'Use the name with a typo, then request the page /missing, then stop the server. Compare at which step each attempt stops and what curl prints.'),
};
