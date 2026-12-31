// The exam of module 19 (csintro.exam.m19): tasks in terminals of the
// weather network (net.ts) and a Python function in the widget
// csintro.exam-sys of module 17. Fix a broken network so that the station's
// ping reaches the server (critical, 30; pool of two: a wrong gateway on the
// station, a missing return route on r2), read curl's error and name the
// broken step (20; pool of two), download the report by name (20), the text
// a TCP receiver can already hand to the program (20, Python), and the name
// server of the zone from a DNS record the course did not show (beyond, 10).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, QuizItem } from '../../../core/types';
import { examTask, mcq, options } from '../shared';
import { codeEditor, sysTab } from '../m17/exam-widget';
import { received } from './l2-routing';
import { NET, PROBE_PING, weatherLab } from './net';
import { DELIVERED } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m19.e-diag-a', bi('Пользователь прислал вывод: `curl: (6) Could not resolve host: weathr.example`. На каком шаге сломался запрос?', 'A user sent the output: `curl: (6) Could not resolve host: weathr.example`. At which step did the request break?'),
    options(
      [bi('На вопросе к DNS: адрес для имени не нашёлся', 'At the question to DNS: no address was found for the name'), bi('curl не узнал адрес, поэтому не было ни соединения, ни запроса; в имени, похоже, опечатка.', 'curl did not learn the address, so there was neither a connection nor a request; the name seems to have a typo.')],
      [bi('На соединении с сервером', 'At the connection to the server'), bi('До соединения дело не дошло: без адреса подключаться некуда.', 'The connection was never reached: without an address there is nowhere to connect.')],
      [bi('На ответе сервера', 'At the server’s answer'), bi('Сервер ничего не получал: запрос не ушёл.', 'The server got nothing: the request did not leave.')],
    ), { concepts: ['csintro.dns'] }),
  mcq('csintro.exam.m19.e-diag-b', bi('Пользователь прислал вывод: `curl: (7) Failed to connect to weather.example port 80 after 58 ms: Couldn\'t connect to server`, а `ping 203.0.113.10` получает ответы. На каком шаге сломался запрос?', 'A user sent the output: `curl: (7) Failed to connect to weather.example port 80 after 58 ms: Couldn\'t connect to server`, while `ping 203.0.113.10` gets replies. At which step did the request break?'),
    options(
      [bi('На соединении: машина доступна, но на порту 80 никто не ждёт соединений', 'At the connection: the machine is reachable, but no one waits for connections on port 80'), bi('Имя дало адрес, ping показывает, что сеть до машины работает, значит, не запущен веб-сервер.', 'The name gave an address, ping shows that the network to the machine works, so the web server is not running.')],
      [bi('На вопросе к DNS', 'At the question to DNS'), bi('curl знает порт и пытается подключиться, значит, адрес он получил.', 'curl knows the port and tries to connect, so it got the address.')],
      [bi('В маршрутизации между станцией и сервером', 'In the routing between the station and the server'), bi('ping до сервера получает ответы, значит, путь туда и обратно есть.', 'ping to the server gets replies, so the way there and back exists.')],
    ), { concepts: ['csintro.client-server', 'csintro.http'] }),
];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });
const pingOk = (f: Facts) => received(f, 'ping') >= 3;

export const EXAM_M19: Exam = {
  id: 'csintro.exam.m19',
  block: 'csintro',
  title: bi('Экзамен модуля 19', 'Module 19 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы починить сеть, в которой не доходят пакеты, понять по сообщению об ошибке, на каком шаге сломался запрос к сайту, скачать страницу по имени и рассчитать, что получатель TCP уже может отдать программе. Задания с сетью решаются в терминалах учебной сети погоды и проверяются по её состоянию. Одно задание выходит за пределы курса: его вы решаете по справке. Задание с починкой сети обязательно: без него экзамен не засчитывается. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can fix a network in which packets do not arrive, tell from an error message at which step a request to a site broke, download a page by name and work out what a TCP receiver can already hand to the program. The network tasks are solved in terminals of the training weather network and checked by its state. One task goes beyond the course: you solve it from the help. The network repair task is required: without it the exam does not count. To pass you need 70 points out of 100.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'man7.org'],
  inTab: sysTab({ [DELIVERED.id]: codeEditor(DELIVERED) }),
  tasks: [
    {
      id: 'fix-gw', weight: 30, critical: true, pool: 'fix', kind: 'task',
      setup: weatherLab({ fault: 'station-wrong-gw' }, [PROBE_PING]),
      task: {
        id: 'fix-gw',
        prompt: bi(`Вы на метеостанции. Она видит машины своей сети 192.0.2.0/24, но ни одна машина за её пределами не отвечает, в том числе сервер ${NET.server}. Маршрутизатор сети станции работает по адресу ${NET.r1a}. Найдите неисправность и исправьте её; задание засчитывается, когда ping со станции до сервера получает ответы.`, `You are on the weather station. It sees the machines of its network 192.0.2.0/24, but no machine beyond it answers, the server ${NET.server} included. The router of the station’s network runs at ${NET.r1a}. Find the fault and fix it; the task passes when ping from the station to the server gets replies.`),
        check: { when: pingOk },
        concepts: ['csintro.routing'],
      },
    },
    {
      id: 'fix-back', weight: 30, critical: true, pool: 'fix', kind: 'task',
      setup: weatherLab({ local: 'r2', fault: 'r2-no-return' }, [PROBE_PING]),
      task: {
        id: 'fix-back',
        prompt: bi(`Вы на маршрутизаторе r2. Ping со станции ${NET.station} до сервера ${NET.server} не получает ответов, хотя запросы до сервера доходят. Соседний маршрутизатор r1 доступен по адресу ${NET.r1b}. Найдите неисправность и исправьте её; задание засчитывается, когда ping со станции до сервера получает ответы.`, `You are on the router r2. Ping from the station ${NET.station} to the server ${NET.server} gets no replies, although the requests reach the server. The neighbouring router r1 is reachable at ${NET.r1b}. Find the fault and fix it; the task passes when ping from the station to the server gets replies.`),
        check: { when: pingOk },
        concepts: ['csintro.routing'],
      },
    },
    quizTask('csintro.exam.m19.e-diag-a', 'diag', 20),
    quizTask('csintro.exam.m19.e-diag-b', 'diag', 20),
    {
      id: 'report', weight: 20, kind: 'task',
      setup: weatherLab(),
      task: {
        id: 'report',
        prompt: bi(`Скачайте на станции сводку погоды со страницы /today сайта ${NET.name}, обращаясь к сайту по имени, и сохраните её в файл \`~/report.txt\`.`, `On the station, download the weather report from the page /today of the site ${NET.name}, reaching the site by its name, and save it into the file \`~/report.txt\`.`),
        check: { when: "files['/root/report.txt'].text~'station 7'" },
        concepts: ['csintro.http', 'csintro.dns'],
      },
    },
    examTask(DELIVERED, { weight: 20, prompt: DELIVERED.prompt, concepts: ['csintro.tcp-reliability'] }),
    {
      id: 'ns', weight: 10, beyond: true, kind: 'task',
      setup: weatherLab(),
      task: {
        id: 'ns',
        prompt: bi(`Этого не было в курсе. Зона ${NET.name} в DNS называет свой сервер имён записью типа NS. Узнайте по справке \`man dig\`, как запросить запись нужного типа, найдите имя сервера имён зоны и запишите его в файл \`~/ns.txt\`.`, `This was not in the course. The zone ${NET.name} in DNS names its name server with a record of type NS. Find out from the help \`man dig\` how to ask for a record of a given type, find the name of the zone’s name server and write it into the file \`~/ns.txt\`.`),
        check: { when: "files['/root/ns.txt'].text~'ns.weather.example'" },
        solutionTokens: ['NS weather.example', '-t NS'],
        concepts: ['csintro.dns'],
      },
    },
  ],
  explain: [
    {
      id: 'csintro.m19.x-path',
      prompt: bi('Новичок спрашивает: «Что происходит между тем, как я ввёл адрес сайта, и тем, как увидел страницу?» Объясните по шагам.', 'A newcomer asks: “What happens between my typing a site’s address and seeing the page?” Explain step by step.'),
      keyPoints: [
        bi('Клиент спрашивает DNS и получает по имени сайта IP-адрес сервера.', 'The client asks DNS and gets the server’s IP address by the site’s name.'),
        bi('Пакеты идут к серверу через маршрутизаторы, и каждый по своей таблице выбирает только следующий шаг.', 'Packets go to the server through routers, and each chooses only the next hop from its table.'),
        bi('TCP устанавливает соединение, нумерует и подтверждает данные и повторяет потерянное.', 'TCP sets up a connection, numbers and acknowledges the data and repeats what was lost.'),
        bi('По соединению клиент отправляет HTTP-запрос с путём к странице, а сервер отвечает кодом состояния и содержимым.', 'Over the connection the client sends an HTTP request with the page’s path, and the server answers with a status code and the contents.'),
      ],
    },
  ],
};
