// Lesson 19.1 «Пакеты и адреса» (csintro.packets): a network, data cut into
// packets with addresses and numbers, the IP address, the protocol as an
// agreement on the format; the scene «Почта пакетов», the station's terminal
// on the weather network (ip addr, ping) and putting packets together in
// Python. Routers are not named yet: the scene calls them nodes, lesson 19.2
// names them.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Section } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { NET, weatherLab } from './net';
import { ASSEMBLE } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m19.q1-order', bi('Станция отправила сводку четырьмя пакетами, а сервер получил их в порядке 1, 3, 4, 2. Что ему делать?', 'The station sent the report in four packets, and the server got them in the order 1, 3, 4, 2. What should it do?'),
    options(
      [bi('Разложить пакеты по номерам и собрать сводку', 'Lay the packets out by number and put the report together'), bi('Каждый пакет идёт своей дорогой, поэтому порядок прихода может быть любым, а номера позволяют восстановить исходный.', 'Each packet goes its own way, so the order of arrival may be anything, and the numbers let the original order be restored.')],
      [bi('Выбросить всё и попросить сводку заново', 'Throw everything away and ask for the report again'), bi('Все пакеты пришли, и номера говорят, как их сложить: просить заново нечего.', 'All the packets arrived, and the numbers say how to put them together: there is nothing to ask for again.')],
      [bi('Склеить пакеты в порядке прихода', 'Join the packets in the order of arrival'), bi('Тогда кусок из пакета 2 окажется в конце, и сводка выйдет перепутанной.', 'Then the piece from packet 2 ends up at the end, and the report comes out jumbled.')],
    ), { concepts: ['csintro.packet'] }),
  mcq('csintro.m19.q1-ping', bi('`ping -c 3 203.0.113.10` напечатала `3 packets transmitted, 0 received, 100% packet loss`. Что из этого следует?', '`ping -c 3 203.0.113.10` printed `3 packets transmitted, 0 received, 100% packet loss`. What follows from this?'),
    options(
      [bi('Ни один ответ от 203.0.113.10 не вернулся, и где-то по пути пакеты или ответы теряются', 'No reply from 203.0.113.10 came back, and somewhere on the way the packets or the replies are lost'), bi('ping знает только, что ответа нет; где именно потерялся пакет, покажет следующий урок.', 'ping only knows that there is no reply; where exactly the packet was lost, the next lesson shows.')],
      [bi('У сервера нет адреса 203.0.113.10', 'The server does not have the address 203.0.113.10'), bi('Это одна из возможных причин, но не единственная: пакет мог потеряться и по дороге.', 'This is one possible cause, but not the only one: the packet could have been lost on the way too.')],
      [bi('Сводка погоды на сервере пуста', 'The weather report on the server is empty'), bi('ping не спрашивает сводку: он только проверяет, отвечает ли машина с этим адресом.', 'ping does not ask for the report: it only checks whether the machine with this address answers.')],
    ), { concepts: ['csintro.ip-address', 'csintro.protocol'] }),
  mcq('csintro.m19.q1-addr', bi('Вывод `ip addr` на станции содержит строку `inet 192.0.2.10/24`. Что в ней адрес станции?', 'The output of `ip addr` on the station has the line `inet 192.0.2.10/24`. What in it is the station’s address?'),
    options(
      ['192.0.2.10', bi('Это IP-адрес станции, а `/24` говорит, что первые три числа адреса — номер её сети.', 'This is the station’s IP address, and `/24` says that the first three numbers of the address are the number of its network.')],
      ['192.0.2.10/24', bi('`/24` не часть адреса: это длина номера сети в битах.', '`/24` is not part of the address: it is the length of the network number in bits.')],
      ['24', bi('24 — длина номера сети в битах, а не адрес.', '24 is the length of the network number in bits, not an address.')],
    ), { concepts: ['csintro.ip-address'] }),
];

const LAB: Section = {
  id: 'lab',
  kind: 'terminal',
  step: 'practice',
  machine: 'sim',
  setup: weatherLab(),
  intro: bi('Вы работаете в терминале метеостанции из модели. Станция и сервер погоды соединены настоящей по устройству, хотя и учебной сетью, и все команды здесь печатают то же, что печатали бы в Linux.', 'You work in the terminal of the weather station from the model. The station and the weather server are joined by a network that is built like a real one, although it is a training one, and all the commands here print what they would print in Linux.'),
  tasks: [
    {
      id: 'addr',
      prompt: bi('Узнайте IP-адрес станции командой `ip addr` и запишите его, без `/24`, в файл `~/ip.txt`.', 'Find the station’s IP address with the command `ip addr` and write it, without `/24`, into the file `~/ip.txt`.'),
      check: {
        when: `files['/root/ip.txt'].text~'${NET.station}'`,
        fail: [{ if: "files['/root/ip.txt'].text~'127.0.0.1'", say: bi('Адрес 127.0.0.1 принадлежит интерфейсу `lo`, через который машина разговаривает сама с собой. Адрес станции в сети записан у интерфейса `eth0`.', 'The address 127.0.0.1 belongs to the interface `lo`, through which the machine talks to itself. The station’s network address is listed under the interface `eth0`.') }],
      },
      chips: 'ip addr',
      hints: {
        H1: bi('Найдите в выводе интерфейс `eth0` и строку, которая начинается со слова `inet`.', 'Find the interface `eth0` in the output and the line that starts with the word `inet`.'),
        H2: bi('Записать адрес можно командой вида `echo 192.0.2.… > ~/ip.txt`, подставив число из вывода.', 'You can write the address with a command like `echo 192.0.2.… > ~/ip.txt`, putting in the number from the output.'),
      },
      concepts: ['csintro.ip-address'],
    },
    {
      id: 'ping',
      prompt: bi(`Проверьте, отвечает ли сервер погоды с адресом ${NET.server}: отправьте ему три пакета командой \`ping -c 3 ${NET.server}\` и посмотрите на итоговую строку.`, `Check whether the weather server with the address ${NET.server} answers: send it three packets with the command \`ping -c 3 ${NET.server}\` and look at the summary line.`),
      check: { stdout: /3 packets transmitted, 3 received/ },
      chips: `ping -c 3 ${NET.server}`,
      hints: { H1: bi('Флаг `-c 3` ограничивает число пакетов тремя; без него ping отправляет пакеты, пока её не остановят клавишами Ctrl+C.', 'The flag `-c 3` limits the number of packets to three; without it ping sends packets until it is stopped with Ctrl+C.') },
      concepts: ['csintro.packet'],
    },
  ],
};

export const L1: Lesson = {
  id: 'csintro.packets',
  block: 'csintro',
  title: bi('Пакеты и адреса', 'Packets and addresses'),
  summary: bi(
    'Метеостанция отправляет сводку погоды серверу в другом городе. Урок показывает, почему данные идут по сети не целиком, а пакетами с адресами и номерами, что такое IP-адрес и протокол. Вы посмотрите, как пакеты приходят вразнобой, узнаете адрес станции в её терминале, проверите связь с сервером и соберёте сводку из пакетов на Python.',
    'A weather station sends a weather report to a server in another city. The lesson shows why data travels over a network not whole but in packets with addresses and numbers, and what an IP address and a protocol are. You will see packets arrive out of order, find the station’s address in its terminal, check the connection to the server and put the report together from packets in Python.'),
  introduces: ['csintro.network', 'csintro.packet', 'csintro.protocol', 'csintro.ip-address'],
  uses: ['csintro.operating-system', 'csintro.kernel', 'csintro.byte', 'csintro.dictionary', 'csintro.tuple', 'csintro.binary'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.rfc791, R.rfc792, R.rfc5737], en: [R.rfc791, R.rfc792, R.rfc5737] },
  sections: [
    text('hook',
      'Метеостанция на окраине города каждые десять минут отправляет сводку погоды серверу, который стоит в другом городе. Между ними нет отдельного провода: сводка идёт через общую сеть, по которой одновременно передаются данные миллионов других машин.',
      'A weather station on the edge of town sends a weather report every ten minutes to a server in another city. There is no separate wire between them: the report goes through a shared network that carries the data of millions of other machines at the same time.',
      'hook'),
    text('packets',
      '**Сеть** — компьютеры, связанные линиями передачи и договорённостями о том, как пересылать друг другу данные. Чтобы общая линия не оказалась занятой одной длинной передачей, данные режут на **пакеты**: небольшие порции, на каждой из которых, как на конверте, написаны адрес отправителя, адрес получателя и служебные поля. Адрес машины в интернете называют **IP-адресом**; это четыре числа от 0 до 255, например 192.0.2.10. Каждый пакет сеть доставляет отдельно от остальных, а договорённость о том, как устроены пакеты и в каком порядке ими обмениваться, называют **протоколом**.',
      'A **network** is computers connected by links and by agreements on how to send each other data. So that a shared link is not taken by one long transfer, data is cut into **packets**: small pieces, each of which carries, like an envelope, the sender’s address, the receiver’s address and service fields. A machine’s address on the internet is called an **IP address**; it is four numbers from 0 to 255, such as 192.0.2.10. The network delivers each packet separately from the others, and an agreement on how packets are built and in what order they are exchanged is called a **protocol**.',
      'explain'),
    text('post-intro',
      'В модели станция уже разрезала сводку на пакеты. Нажимайте «Шаг вперёд» и следите, какой дорогой идёт каждый пакет и в каком порядке они приходят к серверу.',
      'In the model the station has already cut the report into packets. Press Step forward and watch which way each packet goes and in which order they reach the server.',
      'look'),
    { id: 'post', kind: 'explainer', step: 'look', explainer: 'csintro.post' },
    text('post-meaning',
      'Пакеты пришли не в том порядке, в каком ушли, потому что каждый шёл своей дорогой, а одна дорога была загружена. Сервер всё равно собрал сводку, потому что на каждом пакете был номер. Когда один пакет потерялся, остальные дошли, и по номерам стало видно, какого не хватает.',
      'The packets did not arrive in the order they left, because each went its own way and one way was busy. The server still put the report together, because each packet had a number. When one packet was lost, the others arrived, and the numbers showed which one was missing.',
      'explain'),
    text('lab-intro',
      `Теперь откройте терминал той же станции. Сначала узнайте её адрес, а потом проверьте, отвечает ли сервер: программа \`ping\` отправляет серверу маленькие пакеты по протоколу ICMP и ждёт на каждый ответа. Адреса 192.0.2.10 и ${NET.server} взяты из диапазонов, которые RFC 5737 отводит для примеров в документации, поэтому они не принадлежат ничьим настоящим машинам.`,
      `Now open the terminal of the same station. First find its address, then check whether the server answers: the program \`ping\` sends the server small packets over the ICMP protocol and waits for a reply to each. The addresses 192.0.2.10 and ${NET.server} come from ranges that RFC 5737 sets aside for examples in documentation, so they belong to no real machines.`,
      'practice'),
    LAB,
    text('asm-intro',
      'Напоследок сделайте работу сервера из модели на Python: соберите сводку из пакетов, которые пришли в любом порядке, и заметьте, если какого-то не хватает.',
      'Finally, do the server’s work from the model in Python: put the report together from packets that arrived in any order and notice if some packet is missing.',
      'practice'),
    code('asm', ASSEMBLE, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
