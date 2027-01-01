// Lesson 19.4 «Клиент, сервер и веб» (csintro.web): the client and the
// server, HTTP as text over a TCP connection (RFC 9110), DNS turning a name
// into an address (RFC 1034); the scene «Открыть адрес» with a typo, a
// missing page and a stopped server; the station's terminal: dig, curl into
// a file and the status code of a missing page. The module closes with the
// transition to the networks course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Section } from '../../../core/types';
import { mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { NET, weatherLab } from './net';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m19.q4-resolve', bi('`curl http://wether.example/` напечатала `curl: (6) Could not resolve host: wether.example`. Где ошибка?', '`curl http://wether.example/` printed `curl: (6) Could not resolve host: wether.example`. Where is the mistake?'),
    options(
      [bi('Адрес для имени не нашёлся: скорее всего, в имени опечатка', 'No address was found for the name: most likely the name has a typo'), bi('curl не смог узнать адрес по имени, поэтому до сервера дело не дошло.', 'curl could not find the address by the name, so the server was never reached.')],
      [bi('Веб-сервер остановлен', 'The web server is stopped'), bi('Тогда адрес нашёлся бы, а не удалось бы соединение: «Couldn’t connect to server».', 'Then the address would be found and the connection would fail: “Couldn’t connect to server”.')],
      [bi('Такой страницы на сервере нет', 'There is no such page on the server'), bi('На отсутствующую страницу сервер ответил бы кодом 404, а здесь запрос даже не ушёл.', 'The server would answer a missing page with code 404, while here the request did not even leave.')],
    ), { concepts: ['csintro.dns'] }),
  mcq('csintro.m19.q4-refused', bi('`curl http://weather.example/` напечатала `Failed to connect to weather.example port 80 ... Couldn\'t connect to server`. Что проверить первым?', '`curl http://weather.example/` printed `Failed to connect to weather.example port 80 ... Couldn\'t connect to server`. What do you check first?'),
    options(
      [bi('Работает ли на сервере программа, которая ждёт соединений на порту 80', 'Whether the program waiting for connections on port 80 runs on the server'), bi('Имя превратилось в адрес, а соединение не установилось: часто это значит, что веб-сервер не запущен.', 'The name turned into an address, but the connection was not set up: often this means the web server is not running.')],
      [bi('Правильно ли написано имя', 'Whether the name is spelt correctly'), bi('Имя в порядке: curl знает, куда подключаться, иначе он сообщил бы, что не нашёл адрес.', 'The name is fine: curl knows where to connect, otherwise it would report that it found no address.')],
      [bi('Есть ли на сервере страница /', 'Whether the page / exists on the server'), bi('До страниц дело не дошло: соединения нет, и запрос не отправлен.', 'Pages were never reached: there is no connection, and the request was not sent.')],
    ), { concepts: ['csintro.client-server', 'csintro.http'] }),
  mcq('csintro.m19.q4-404', bi('`curl -i http://weather.example/tomorrow` вернула первую строку `HTTP/1.1 404 Not Found`. Что это значит?', '`curl -i http://weather.example/tomorrow` returned the first line `HTTP/1.1 404 Not Found`. What does it mean?'),
    options(
      [bi('Сеть и сервер в порядке, но страницы /tomorrow на сервере нет', 'The network and the server are fine, but there is no page /tomorrow on the server'), bi('Ответ пришёл от веб-сервера, значит, имя, путь по сети и соединение работают; ошибка в пути к странице.', 'The answer came from the web server, so the name, the path through the network and the connection work; the mistake is in the page’s path.')],
      [bi('Сервер недоступен по сети', 'The server cannot be reached over the network'), bi('Недоступный сервер вообще не прислал бы ответа с кодом.', 'An unreachable server would send no answer with a code at all.')],
      [bi('DNS не знает имени weather.example', 'DNS does not know the name weather.example'), bi('Тогда curl не нашёл бы адрес и не получил бы никакого ответа от сервера.', 'Then curl would not find the address and would get no answer from the server.')],
    ), { concepts: ['csintro.http'] }),
];

const LAB: Section = {
  id: 'lab',
  kind: 'terminal',
  step: 'practice',
  machine: 'sim',
  setup: weatherLab(),
  intro: bi(`Терминал метеостанции. DNS-сервер для имён зоны ${NET.name} работает по адресу ${NET.ns}, а веб-сервер с погодой — по адресу ${NET.server}.`, `The weather station’s terminal. The DNS server for names in the zone ${NET.name} runs at ${NET.ns}, and the weather web server at ${NET.server}.`),
  tasks: [
    {
      id: 'dig',
      prompt: bi(`Спросите DNS, какой адрес у имени ${NET.name}: команда \`dig +short ${NET.name}\` печатает только адрес из ответа. Запишите адрес в файл \`~/addr.txt\`.`, `Ask DNS which address the name ${NET.name} has: the command \`dig +short ${NET.name}\` prints only the address from the answer. Write the address into the file \`~/addr.txt\`.`),
      check: { when: `files['/root/addr.txt'].text~'${NET.server}'`, fail: [{ if: `files['/root/addr.txt'].text~'${NET.ns}'`, say: bi('Это адрес самого DNS-сервера, который отвечал на вопрос. Нужен адрес из ответа, то есть адрес веб-сервера.', 'This is the address of the DNS server itself, which answered the question. You need the address from the answer, that is, the web server’s address.') }] },
      chips: `dig +short ${NET.name} > ~/addr.txt`,
      concepts: ['csintro.dns'],
    },
    {
      id: 'save',
      prompt: bi(`Скачайте сводку погоды с адреса \`http://${NET.name}/today\` командой \`curl\` и сохраните её в файл \`~/today.txt\`.`, `Download the weather report from the address \`http://${NET.name}/today\` with the command \`curl\` and save it into the file \`~/today.txt\`.`),
      check: { when: "files['/root/today.txt'].text~'station 7'" },
      chips: `curl http://${NET.name}/today > ~/today.txt`,
      hints: { H1: bi('`curl` печатает тело ответа, а знак `>` записывает напечатанное в файл.', '`curl` prints the body of the answer, and the sign `>` writes what is printed into a file.') },
      concepts: ['csintro.http', 'csintro.client-server'],
    },
    {
      id: 'code',
      prompt: bi(`Узнайте, каким кодом сервер отвечает на запрос несуществующей страницы \`http://${NET.name}/missing\`: флаг \`-i\` показывает строку состояния и заголовки ответа. Запишите трёхзначный код в файл \`~/code.txt\`.`, `Find out with which code the server answers a request for the non-existent page \`http://${NET.name}/missing\`: the flag \`-i\` shows the status line and the headers of the answer. Write the three-digit code into the file \`~/code.txt\`.`),
      check: { when: "files['/root/code.txt'].text~'404'", fail: [{ if: "files['/root/code.txt'].text~'200'", say: bi('Код 200 сервер возвращает для страницы /today, которая существует. Запросите страницу /missing.', 'The server returns code 200 for the page /today, which exists. Request the page /missing.') }] },
      chips: `curl -i http://${NET.name}/missing`,
      concepts: ['csintro.http'],
    },
  ],
};

export const L4: Lesson = {
  id: 'csintro.web',
  block: 'csintro',
  title: bi('Клиент, сервер и веб', 'Client, server and the web'),
  summary: bi(
    'Вы вводите в браузере адрес, и через долю секунды видите страницу. Урок разбирает, что происходит за это время: как клиент узнаёт адрес сервера по имени, подключается к нему и о чём они говорят на языке HTTP. Вы посмотрите, на каком шаге ломается запрос с опечаткой, к отсутствующей странице и к остановленному серверу, и повторите всё сами в терминале станции.',
    'You type an address in a browser and see the page a fraction of a second later. The lesson takes apart what happens in that time: how the client finds the server’s address by name, connects to it and what they say to each other in HTTP. You will see at which step a request with a typo, a request for a missing page and a request to a stopped server break, and repeat it all yourself in the station’s terminal.'),
  introduces: ['csintro.client-server', 'csintro.http', 'csintro.dns'],
  uses: ['csintro.network', 'csintro.ip-address', 'csintro.protocol', 'csintro.tcp-reliability', 'csintro.protocol-layers', 'csintro.routing'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.rfc9110, R.rfc1034, R.manCurl], en: [R.rfc9110, R.rfc1034, R.manCurl] },
  sections: [
    text('hook',
      `Станция может не только отправлять сводки, но и забирать их: сводка за сегодня лежит на веб-сервере по адресу http://${NET.name}/today. Посмотрим, что происходит, когда программа открывает такой адрес.`,
      `The station can not only send reports but also fetch them: today’s report lies on the web server at http://${NET.name}/today. Let us see what happens when a program opens such an address.`,
      'hook'),
    text('web',
      'В вебе работает схема **клиента и сервера**: клиент, например браузер или программа `curl`, начинает разговор и просит страницу, а сервер ждёт соединений и отвечает. Сначала клиенту нужен IP-адрес сервера, а в адресе страницы записано имя, поэтому клиент спрашивает **DNS**, справочник интернета, который по имени находит адрес. Потом клиент открывает TCP-соединение с сервером и отправляет по нему запрос на языке **HTTP**: это обычный текст с методом, например GET, путём к странице и заголовками. Сервер отвечает строкой с кодом состояния, например 200, если всё в порядке, или 404, если страницы нет, затем заголовками и самим содержимым страницы.',
      'The web works by the scheme of **client and server**: the client, such as a browser or the program `curl`, starts the conversation and asks for a page, while the server waits for connections and answers. First the client needs the server’s IP address, while the page’s address has a name, so the client asks **DNS**, the directory of the internet that finds the address by the name. Then the client opens a TCP connection to the server and sends over it a request in **HTTP**: plain text with a method, such as GET, the path to the page and headers. The server answers with a line holding a status code, such as 200 if all is well or 404 if the page does not exist, then headers and the page’s contents.',
      'explain'),
    text('web-intro',
      'В модели станция уже запустила `curl` и спрашивает DNS-сервер об имени. Пройдите запрос до ответа, а потом сломайте его тремя способами и сравните, на каком шаге он останавливается.',
      'In the model the station has already run `curl` and is asking the DNS server about the name. Go through the request to the answer, then break it in three ways and compare at which step it stops.',
      'look'),
    { id: 'open', kind: 'explainer', step: 'look', explainer: 'csintro.open-url' },
    text('web-meaning',
      'По сообщению об ошибке видно, на каком шаге сломался запрос. «Could not resolve host» значит, что DNS не дал адреса, «Couldn’t connect to server» значит, что адрес есть, но на порту никто не ждёт соединений, а код 404 значит, что сеть и сервер работают, но страницы нет. Этот порядок проверки пригодится при любой неполадке с сайтом.',
      'The error message shows at which step the request broke. “Could not resolve host” means that DNS gave no address, “Couldn’t connect to server” means that there is an address but no one waits for connections on the port, and code 404 means that the network and the server work but the page does not exist. This order of checking will help with any trouble with a site.',
      'explain'),
    text('lab-intro',
      'Повторите шаги модели в терминале станции: узнайте адрес по имени, скачайте сводку и посмотрите, чем сервер отвечает на запрос несуществующей страницы.',
      'Repeat the model’s steps in the station’s terminal: find the address by the name, download the report and see what the server answers to a request for a page that does not exist.',
      'practice'),
    LAB,
    text('next',
      'В этом модуле сводка погоды прошла весь путь: от пакетов с адресами через таблицы маршрутизаторов и надёжную доставку TCP до запроса и ответа HTTP. Курс сетей разбирает каждый из этих уровней подробно, вместе с настройкой адресов, межсетевыми экранами и шифрованием. В следующем модуле мы вернёмся к самим программам и посмотрим, как устроены языки, на которых их пишут.',
      'In this module the weather report travelled the whole way: from packets with addresses through routers’ tables and TCP’s reliable delivery to an HTTP request and answer. The networks course studies each of these layers in detail, together with address setup, firewalls and encryption. In the next module we return to the programs themselves and see how the languages they are written in are built.',
      'explain'),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
